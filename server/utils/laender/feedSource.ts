/**
 * Which source a feed or calendar is for (25.10.2026): `?quelle=` names the
 * Bund or one Land, as the list's chips do (`SOURCE_CODES`), or `parlament`
 * (23.11.2026), the items taking Stellungnahmen in Parliament — a feed only,
 * since they publish no Frist. Without it, the Bund — the feed every
 * subscriber had before the Länder, unchanged. Never two together: a
 * subscriber follows one source, and a Land's drafts in the Bund's feed would
 * arrive unasked in every existing subscription.
 *
 * Also the Land's drafts of the current period, as the list shows them
 * („Alle"), plus any whose Frist still runs from before it: a feed announces
 * what arrived, a calendar keeps every Frist.
 */
import type { H3Event } from 'h3'
import type { LandCode, LandConsultation, LandSourceState } from '#shared/types'
import { type FeedEntry, landWithoutNumberEntry } from '../feeds'
import { LAND_CODES, LAND_LAW_DRAFTS_CLOSED, landDraftsClosedGapDe } from '#shared/utils/laender'
import { gapDe } from '#shared/utils/gaps'
import { unreadEntriesFeedDe } from '#shared/utils/landUnreadEntries'
import { withoutNumberFeedDe } from '#shared/utils/landWithoutNumber'
import { gpWindow } from '#shared/utils/gp'
import { firstQueryValue } from '#shared/utils/queryParams'

export type FeedSource = 'bund' | 'parlament' | LandCode

export function feedSourceOf(event: H3Event): FeedSource {
  const value = firstQueryValue(getQuery(event).quelle)
  if (value === undefined || value === 'bund') return 'bund'
  if (value === 'parlament') return 'parlament'
  if ((LAND_CODES as readonly string[]).includes(value)) return value as LandCode
  throw createError({ statusCode: 404, statusMessage: 'Unbekannte Quelle' })
}

/**
 * A Land's drafts for its calendar, and the entries its list names without
 * the Landtag's number as events of their own (23.12.2026): a subscriber
 * keeps the Frist while the number is missing. `gap`: a Land whose drafts
 * are not read has no event, and the calendar says why (`notReadGap`);
 * one whose Gesetzesentwürfe alone are not (Tirol) says that beside its
 * Verordnungen (`lawDraftsGap`). A draft whose own page did not read, or
 * whose archive did not, has no event either, and the gap names it: its
 * Frist is over, and it returns with the next read. An error instead would
 * hold back the running ones for it.
 */
export async function landFeedItems(land: LandCode, gp: string): Promise<{ items: LandConsultation[]; withoutNumber: FeedEntry[]; gap: string | null }> {
  const window = gpWindow(gp)
  if (!window) return { items: [], withoutNumber: [], gap: null }
  // Loaded here, not at the top: the Bund's feed must not pull in the Länder readers (and the route tests run without Nitro).
  const { readLaenderInWindow } = await import('./sources')
  const { items, sources } = await readLaenderInWindow(window, 'all', [land], true)
  const source = sources[0]
  if (source?.state === 'outOfScope') return { items: [], withoutNumber: [], gap: landDraftsClosedGapDe(land) }
  // A Land that cannot be read is an error, never an empty feed: a reader would take „nothing new" for an answer.
  if (source?.state !== 'ok') throw createError({ statusCode: 503, statusMessage: 'Gerade nicht abrufbar' })
  return {
    items,
    withoutNumber: (source.withoutNumber ?? []).map((e) => landWithoutNumberEntry(land, e, source.listUrl)),
    gap: lawDraftsGap(land) ?? (source.unreadEntries?.length ? unreadEntriesFeedDe(land, source.unreadEntries) : null),
  }
}

/** What is missing of a Land whose Gesetzesentwürfe alone are not read, beside its Verordnungen; null for every other. */
const lawDraftsGap = (land: LandCode): string | null => (LAND_LAW_DRAFTS_CLOSED.includes(land) ? landDraftsClosedGapDe(land) : null)

/** The gap a Land's RSS feed names while only its running drafts could be read. */
export const LAND_FEED_RUNNING_ONLY_GAP = gapDe('unavailable', 'die abgeschlossenen Entwürfe dieses Landes. Der Feed nennt derzeit nur die laufenden.')

/**
 * A Land's drafts for its RSS feed. Steiermark's whole list waits for a cold
 * read of some 210 archive pages, and its running drafts need none of them
 * (23.11.2026): while the whole list cannot be read, the feed carries the
 * running ones and says so. A feed may do that, since a reader keeps what it
 * has seen; a calendar may not (`landFeedItems` stays a 503 there), since
 * its app would delete every event missing from the answer. With nothing
 * running to show, it stays an error: an empty feed would read as „nothing new".
 */
export async function landRssItems(land: LandCode, gp: string): Promise<{ items: LandConsultation[]; gap: string | null }> {
  const window = gpWindow(gp)
  if (!window) return { items: [], gap: null }
  const { readLaenderInWindow } = await import('./sources')
  const whole = await readLaenderInWindow(window, 'all', [land], true)
  if (whole.sources[0]?.state === 'outOfScope') return { items: [], gap: landDraftsClosedGapDe(land) }
  if (whole.sources[0]?.state === 'ok') return { items: whole.items, gap: lawDraftsGap(land) ?? entryGaps(land, whole.sources[0]) }
  const running = await readLaenderInWindow(window, 'open', [land], true)
  if (running.sources[0]?.state !== 'ok' || !running.items.length) {
    throw createError({ statusCode: 503, statusMessage: 'Gerade nicht abrufbar' })
  }
  return { items: running.items, gap: [LAND_FEED_RUNNING_ONLY_GAP, entryGaps(land, running.sources[0])].filter(Boolean).join(' ') }
}

/** The entries the Land's list names without a number (23.12.2026), and those whose page did not read (26.12.2026): no item of the feed, so its description names them. */
function entryGaps(land: LandCode, source: LandSourceState): string | null {
  return [
    source.withoutNumber?.length ? withoutNumberFeedDe(land, source.withoutNumber) : null,
    source.unreadEntries?.length ? unreadEntriesFeedDe(land, source.unreadEntries) : null,
  ].filter(Boolean).join(' ') || null
}
