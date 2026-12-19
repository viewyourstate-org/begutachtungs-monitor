/**
 * What the Landtag motions' service answers for what its reads came back
 * with (19.12.2026): pure, so the mapping from a read's outcome to a Land's
 * source, its reasons and a motion page's status is tested on its own
 * (`tests/landAntraegeOutcome.test.ts`); the service (`antraegeService.ts`)
 * does the reading, the caching and the waiting.
 *
 * Deliberately free of Nitro globals.
 */
import type { LandAntraegeReason, LandAntraegeSource, LandAntragJoin, LandCode } from '#shared/types'
import { landAntraegeInWindow } from '#shared/utils/landAntraege'
import type { DateWindow } from '#shared/utils/periodCalendar'
import type { Settled } from '../../http/budget'
import { landSourceStateOf } from '../gate'
import { publicAntrag, type AntragPeriodRead, type LandAntragRead } from './common'

/** One Land's answer before the join: its source, the periods read whole, and what it does not show. */
export interface LandOutcome {
  source: LandAntraegeSource
  /** The periods read, each whole: the join runs over these, so the list and a motion's page tie alike. */
  periods: AntragPeriodRead[]
  /** The motions of `periods` in the window, as the reader returned them. */
  inWindow: LandAntragRead[]
  reasons: LandAntraegeReason[]
}

/**
 * A Land's source for a window from the outcome of its period reads
 * (`null`: the window holds no period the reader follows):
 *
 * - no period followed → `notFollowed`;
 * - still reading past the budget → `pending` (the read fills the cache);
 * - failed → `unreadable` where the register answered and an entry could
 *   not be read (`LandEntryError`), else `unavailable` (`landSourceStateOf`);
 * - answered → `ok`, cut to the window.
 *
 * Whatever the state, a window that reaches before the reader's first
 * period (`floorFrom`) says so (`beforeFloor`), and an answer whose period
 * was read whole only from a day (`completeFrom`) says so where the window
 * reaches before that day (`olderForm`).
 */
export function sourceOfOutcome(land: LandCode, window: DateWindow, read: Settled<AntragPeriodRead[]> | null, floorFrom: string | null): LandOutcome {
  const reasons: LandAntraegeReason[] = floorFrom ? [{ kind: 'beforeFloor', from: floorFrom }] : []
  const none = (state: LandAntraegeSource['state']): LandOutcome => ({ source: { land, state, items: [] }, periods: [], inWindow: [], reasons })
  if (read === null) return none('notFollowed')
  if (read.state === 'pending') return none('pending')
  if (read.state === 'failed') return none(landSourceStateOf({ status: 'rejected', reason: read.error }) === 'unreadable' ? 'unreadable' : 'unavailable')
  const completeFrom = read.value.map((p) => p.completeFrom).filter((d): d is string => d !== null).sort().at(-1) ?? null
  if (completeFrom && window.from < completeFrom) reasons.push({ kind: 'olderForm', from: completeFrom })
  const inWindow = landAntraegeInWindow(read.value.flatMap((p) => p.items), window)
  return { source: { land, state: 'ok', items: inWindow.map(publicAntrag) }, periods: read.value, inWindow, reasons }
}

/**
 * The answer with its joins (`join.ts`, made per period read whole):
 *
 * - `joins` null, RIS's index of the Land's laws not read: nothing is
 *   tied, and the answer says so (`joinsUnread`), never silently;
 * - `draftsAnswered` false, the drafts' join (`landJoins`) not in within
 *   its budget: whether a law is a draft's is not known, and a motion
 *   tied to a law would stand as a row of its own beside that draft's row.
 *   The motions tied to a law are left out of this answer: they are the
 *   law's facts, not rows of their own, and the next answer, with the
 *   drafts warm, carries them. The smallest fix that keeps no row twice;
 *   the endpoint is not cached, so nothing keeps the shorter answer.
 *
 * Only the joins of the motions in the window go out.
 */
export function withJoins(
  outcome: LandOutcome,
  joins: Record<string, LandAntragJoin> | null,
  draftsAnswered: boolean,
): { source: LandAntraegeSource; joins: Record<string, LandAntragJoin>; reasons: LandAntraegeReason[] } {
  if (outcome.source.state !== 'ok') return { source: outcome.source, joins: {}, reasons: outcome.reasons }
  if (joins === null) return { source: outcome.source, joins: {}, reasons: [...outcome.reasons, { kind: 'joinsUnread' }] }
  const kept = draftsAnswered ? outcome.inWindow : outcome.inWindow.filter((a) => !joins[a.id])
  const out: Record<string, LandAntragJoin> = {}
  for (const a of kept) if (joins[a.id]) out[a.id] = joins[a.id]!
  return { source: { ...outcome.source, items: kept.map(publicAntrag) }, joins: out, reasons: outcome.reasons }
}

/**
 * A failed read held per key (a Land's period) for `ms`: while it holds,
 * `run` answers with the held error and does not read, so a read that
 * throws late is not restarted from its first request by the next
 * visitor. A success clears it. An error `ownPause` claims (the 403's
 * `LandSiteBlockedError`, which the pacer holds two hours on its own) is
 * not held here as well. Bounded by its keys: the service passes only a
 * Land with a reader and a period of its calendar.
 */
export class FailureHold {
  private readonly held = new Map<string, { until: number; error: unknown }>()

  constructor(
    private readonly ms: number,
    private readonly ownPause: (error: unknown) => boolean = () => false,
    private readonly now: () => number = Date.now,
  ) {}

  async run<T>(key: string, read: () => Promise<T>): Promise<T> {
    const held = this.held.get(key)
    if (held && held.until > this.now()) throw held.error
    try {
      const out = await read()
      this.held.delete(key)
      return out
    } catch (error) {
      if (!this.ownPause(error)) this.held.set(key, { until: this.now() + this.ms, error })
      throw error
    }
  }

  /** How many keys it holds an entry for, expired or not. */
  get size(): number {
    return this.held.size
  }
}

/** What a motion's page answers from its candidate periods' reads. */
export type PageOutcome = { found: LandAntragRead; period: AntragPeriodRead } | { status: 404 | 502 | 503 }

/**
 * A motion's page from the reads of the periods its id may stand in (all
 * read in parallel within the page's budget), in this order: the motion
 * found in a period read; else 503 where a period's read is still on its way
 * or failed without an answer („Gerade nicht abrufbar"), since the motion
 * may stand there; else 502 where a register answered and could not be read
 * („Nicht lesbar"); else 404, every candidate read and none holds it.
 */
export function pageOutcome(id: string, reads: readonly Settled<AntragPeriodRead>[]): PageOutcome {
  for (const r of reads) {
    if (r.state !== 'answered') continue
    const found = r.value.items.find((a) => a.id === id)
    if (found) return { found, period: r.value }
  }
  const failed = (kind: 'unreadable' | 'unavailable') => (r: Settled<AntragPeriodRead>) => r.state === 'failed' && landSourceStateOf({ status: 'rejected', reason: r.error }) === kind
  if (reads.some((r) => r.state === 'pending') || reads.some(failed('unavailable'))) return { status: 503 }
  if (reads.some(failed('unreadable'))) return { status: 502 }
  return { status: 404 }
}
