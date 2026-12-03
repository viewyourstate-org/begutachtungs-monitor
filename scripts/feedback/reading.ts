/**
 * One reading of „Feedback zum Monitor" (03.12.2026): every waiting entry
 * at once, a proposal per entry from the local model, a decision per entry
 * by a person, and one step at the end that carries the decisions out. The
 * reading app (`app/`) shows it and hands in the clicks; everything that
 * decides is here or in `entriesFile.ts`. It replaces the terminal session
 * of 30.11.2026, which read one entry at a time.
 *
 * WHY EVERY DECISION WAITS FOR THE END (03.12.2026, maintainer). A click
 * changes only what the app shows: the file and the server stay as they
 * are until `apply`. So every decision, the one-click drop included, can
 * be changed until one deliberate step, and a crash or a closed window
 * leaves every original on the server, the safe side. The price: a crash
 * loses the reading's work, and it is read again. The terminal carried
 * each decision out at once; with every entry on one screen, a click lands
 * on the wrong card more easily than a key on the wrong line.
 *
 * THE ORDER THAT KEEPS THE PROMISE. In `apply`, per entry: the decision
 * goes into the local entries file first (write, then rename), and only
 * then is the original deleted. A crash in between leaves the entry on the
 * server and the rewrite in the file: it shows up again, and the reader is
 * told so when a delete fails. The other order could lose an entry nobody
 * kept.
 *
 * The original text is held in memory and handed to the app's window,
 * nothing else: it is not logged and not written, and after `apply` it is
 * gone from memory too. What the window may keep of it is
 * `app/chrome.ts`'s question.
 *
 * THE PAGE AND THE CLAIM ARE THE SENDER'S TOO (02.12.2026). An entry's page
 * and its „Betrifft" stand above the original as the site's own facts only
 * where they are (`publishedParts`): an address of a page, a claim a credit
 * line can send. Anything else was typed into a request by hand, or comes
 * from an address that cannot be checked (a missing page, a draft of
 * Niederösterreich, whose numbers are words). It is shown inside the
 * original, marked as not published, and neither the model nor the file
 * gets it.
 */
import { readFileSync } from 'node:fs'
import { addExpired, applyDecision, parseEntriesFile, publishedParts, writeEntriesFile, type Decision } from './entriesFile'
import type { Inbox } from './inbox'
import { checkRewrite, isNoConcern, type RewriteInput, type RewriteWarning } from './rewrite'
import type { ApplyResult, ModelStatus, Proposal, ReadingEntry, ReadingSnapshot, Staged, StageRefusal } from './types'
import { normaliseSiteFeedbackText } from '../../server/utils/siteFeedback/rules'
import type { StoredSiteFeedback } from '../../shared/utils/siteFeedback'
import type { SiteFeedbackEntriesFile } from '../../shared/utils/siteFeedbackData'

/** Why a decision was not taken; the app says it in words. */
export class StageRefused extends Error {
  constructor(readonly reason: StageRefusal) {
    super(`Entscheidung nicht übernommen: ${reason}`)
  }
}

export interface ReadingDeps {
  inbox: Inbox
  dataPath: string
  /** Null: no model, every rewrite by hand. */
  model: string | null
  checkModel: () => Promise<ModelStatus>
  rewrite: (entry: RewriteInput) => Promise<string>
  now: () => Date
}

export interface Reading {
  snapshot: () => ReadingSnapshot
  /** Called after every change; returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void
  /**
   * Queues entries for the model, one after another. Without names: every
   * entry that is not dropped and has no proposal yet. With names: those,
   * also where a proposal stands (a new one differs, because the markers'
   * random word changes the request).
   */
  propose: (names?: readonly string[]) => Promise<void>
  /** A decision, or null to take it back. Returns what is staged; throws `StageRefused`. */
  stage: (name: string, staged: Staged | null) => Staged | null
  /** The text as it would be kept, and what looks wrong in it. */
  check: (name: string, text: string) => { text: string; warnings: RewriteWarning[] }
  /** Carries out every decision, once. */
  apply: () => Promise<ApplyResult>
  /** Resolves when the model's queue is empty. */
  idle: () => Promise<void>
}

/**
 * What an entry may put on the screen and into the file: no escape
 * sequences (they could move a terminal's cursor; on a page they are
 * noise around what the text says), no control characters but the
 * newline, no bidi controls (they can show text in another order than it
 * is stored).
 */
// Matching control characters is the point of this function.
/* eslint-disable no-control-regex */
export function cleanText(s: string, { singleLine = false } = {}): string {
  const out = s
    .replace(/\r\n?/g, '\n')
    // OSC … BEL/ST, DCS/SOS/PM/APC … ST, CSI … final byte, then any lone ESC pair.
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)?/g, '')
    .replace(/\x1b[PX^_][^\x1b]*(?:\x1b\\)?/g, '')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\x1b./g, '')
    .replace(/\t/g, ' ')
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, '')
    .replace(/[؜‎‏‪-‮⁦-⁩]/g, '')
  return singleLine ? out.replace(/\n+/g, ' ').trim() : out
}
/* eslint-enable no-control-regex */

/**
 * A rewrite as it may be kept: one line, cleaned, and through the
 * endpoint's cleaner like the entry itself (01.12.2026). This is the text
 * that is published, whether the model proposed it or the reader typed or
 * pasted it, so no invisible character rides along into the repository.
 */
export function publishable(text: string): string {
  return normaliseSiteFeedbackText(cleanText(text, { singleLine: true }))
}

/**
 * The entry as it is shown, handed to the model and, when kept, published:
 * cleaned, then through the endpoint's own cleaner (01.12.2026). An entry
 * stored by an older version of the endpoint, or put into the inbox by
 * hand, has not been through today's, and the tag characters it might
 * carry are read by the model while the screen shows nothing.
 */
export function shown(entry: StoredSiteFeedback): StoredSiteFeedback {
  const clean = (s: string, singleLine = false) => normaliseSiteFeedbackText(cleanText(s, { singleLine }))
  const claim = entry.claim ? clean(entry.claim, true) : ''
  return { ...entry, page: clean(entry.page, true), ...(claim ? { claim } : { claim: undefined }), text: clean(entry.text) }
}

function reason(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

interface Held {
  view: ReadingEntry
  stored: StoredSiteFeedback
}

export async function openReading(deps: ReadingDeps): Promise<Reading> {
  const { inbox } = deps
  // Read once here so a broken file stops the reading before anything is
  // shown; `apply` reads it again.
  parseEntriesFile(readFileSync(deps.dataPath, 'utf8'))

  const names = await inbox.list()
  const expired = await inbox.readExpired()
  const held: Held[] = []
  const unreadable: { name: string; why: string }[] = []
  for (const name of names) {
    let stored: StoredSiteFeedback
    try {
      stored = shown(await inbox.read(name))
    } catch (err) {
      unreadable.push({ name, why: reason(err) })
      continue
    }
    const own = publishedParts(stored)
    held.push({
      stored,
      view: {
        name,
        n: held.length + 1,
        at: stored.at,
        ...own,
        ...(own.page ? {} : { senderPage: stored.page }),
        ...(stored.claim && !own.claim ? { senderClaim: stored.claim } : {}),
        text: stored.text,
        proposal: { state: 'none' },
        staged: null,
      },
    })
  }

  let model: ReadingSnapshot['model'] = deps.model ? { name: deps.model, status: await deps.checkModel() } : null
  let phase: ReadingSnapshot['phase'] = 'open'
  let result: ApplyResult | null = null
  const listeners = new Set<() => void>()
  const changed = () => {
    for (const l of listeners) l()
  }
  const byName = new Map(held.map((h) => [h.view.name, h]))
  const find = (name: string): Held => {
    const h = byName.get(name)
    if (!h) throw new StageRefused('unknown')
    return h
  }

  const queue: string[] = []
  let worker: Promise<void> | null = null

  async function work(): Promise<void> {
    while (queue.length && phase === 'open' && model?.status === 'ok') {
      const h = byName.get(queue.shift()!)
      if (!h || h.view.proposal.state !== 'queued') continue
      h.view.proposal = { state: 'working' }
      changed()
      let next: Proposal
      try {
        const proposal = publishable(await deps.rewrite({ text: h.stored.text, ...publishedParts(h.stored) }))
        next = { state: 'ready', text: proposal, warnings: checkRewrite(h.stored.text, proposal) }
      } catch (err) {
        next = { state: 'failed', why: reason(err) }
      }
      if (phase !== 'open') return
      h.view.proposal = next
      changed()
    }
  }

  /**
   * One worker at a time. It looks at the queue once more as it ends: a
   * request that queued entries between the loop's last look and its end
   * would otherwise leave them waiting for good.
   */
  function startWorker(): void {
    if (worker) return
    worker = work().finally(() => {
      worker = null
      if (queue.length && phase === 'open' && model?.status === 'ok') startWorker()
    })
  }

  function snapshot(): ReadingSnapshot {
    return {
      where: inbox.where,
      model: model ? { ...model } : null,
      expired,
      entries: held.map((h) => ({ ...h.view })),
      unreadable: [...unreadable],
      phase,
      result,
    }
  }

  return {
    snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    propose: async (wanted) => {
      if (phase !== 'open' || !model) return
      if (model.status !== 'ok') {
        // Ollama may have come up since the reading opened.
        model = { ...model, status: await deps.checkModel() }
        changed()
        if (model.status !== 'ok') return
      }
      const pick = wanted
        ? held.filter((h) => wanted.includes(h.view.name))
        : held.filter((h) => h.view.proposal.state === 'none' || h.view.proposal.state === 'failed')
      for (const h of pick) {
        if (h.view.staged?.kind === 'drop' || h.view.proposal.state === 'queued' || h.view.proposal.state === 'working') continue
        h.view.proposal = { state: 'queued' }
        queue.push(h.view.name)
      }
      changed()
      startWorker()
    },

    stage: (name, staged) => {
      if (phase !== 'open') throw new StageRefused('closed')
      const h = find(name)
      let next: Staged | null = staged
      if (staged?.kind === 'keep') {
        const text = publishable(staged.text)
        if (!text) throw new StageRefused('empty')
        if (isNoConcern(text)) throw new StageRefused('no-concern')
        next = { kind: 'keep', text }
      }
      if (next?.kind === 'drop' && h.view.proposal.state === 'queued') {
        const at = queue.indexOf(name)
        if (at >= 0) queue.splice(at, 1)
        h.view.proposal = { state: 'none' }
      }
      h.view.staged = next
      changed()
      return next
    },

    check: (name, text) => {
      const h = find(name)
      const cleaned = publishable(text)
      return { text: cleaned, warnings: checkRewrite(h.stored.text, cleaned) }
    },

    apply: async () => {
      if (phase !== 'open') throw new StageRefused('closed')
      phase = 'applying'
      queue.length = 0
      changed()

      let file: SiteFeedbackEntriesFile = parseEntriesFile(readFileSync(deps.dataPath, 'utf8'))
      const done: ApplyResult = { kept: [], dropped: 0, left: 0, notDeleted: [], writeFailed: null, expired: null }
      const decided = held.filter((h) => h.view.staged)
      done.left = held.length - decided.length
      for (const [i, h] of decided.entries()) {
        const decision: Decision = h.view.staged!
        const step = applyDecision(file, h.stored, decision)
        try {
          writeEntriesFile(deps.dataPath, step.file)
        } catch (err) {
          done.writeFailed = { name: h.view.name, why: reason(err), notApplied: decided.length - i }
          break
        }
        file = step.file
        if (decision.kind === 'keep') done.kept.push({ name: h.view.name, id: step.id!, text: decision.text })
        else done.dropped++
        try {
          await inbox.remove(h.view.name)
        } catch (err) {
          done.notDeleted.push({ name: h.view.name, id: step.id ?? null, why: reason(err) })
        }
      }

      // The server's count goes into the file only when the file takes
      // writes; otherwise it stays on the server and is counted next time.
      if (expired > 0 && !done.writeFailed) {
        const month = deps.now().toISOString().slice(0, 7)
        done.expired = { count: expired, month, failed: null, resetFailed: null }
        try {
          writeEntriesFile(deps.dataPath, addExpired(file, month, expired))
        } catch (err) {
          done.expired.failed = reason(err)
        }
        if (!done.expired.failed) {
          try {
            await inbox.takeExpired(expired)
          } catch (err) {
            done.expired.resetFailed = reason(err)
          }
        }
      }

      // The originals leave memory with the step that deleted them.
      held.length = 0
      byName.clear()
      phase = 'applied'
      result = done
      changed()
      return done
    },

    idle: async () => {
      while (worker) await worker
    },
  }
}
