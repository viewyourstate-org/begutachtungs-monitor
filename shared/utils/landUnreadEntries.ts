/**
 * What a list and its feed say of the entries whose own page did not read
 * while the Land's others stand (`LandSourceState.unreadEntries`,
 * 26.12.2026: Vorarlberg's page per Gesetzesvorhaben). „Fehlen kann", since
 * the page alone says whether the entry has a draft at all.
 */
import type { LandCode, LandSourceState, LandUnreadEntry } from '../types'
import { formatNumberDe } from './format'
import { gapDe } from './gaps'
import { LAND_NAME } from './laender'
import { type ListGapPart, listGapOf, type ListGap } from './draftList/notes'

/**
 * The Länder a read did not bring whole: not read at all, or with entries
 * whose own page did not read. What says of a Land that it has none asks
 * this, never `state` alone.
 */
export const landsNotWhole = (sources: readonly Pick<LandSourceState, 'land' | 'state' | 'unreadEntries'>[]): LandCode[] =>
  sources.filter((s) => s.state !== 'ok' || s.unreadEntries?.length).map((s) => s.land)

/** Up to this many entries are named by their titles; more are counted. */
const NAMED = 3

/** One state's entries as a gap's parts, without the lead word: each title the link to the Land's page of it. */
function unreadEntriesParts(land: LandCode, entries: readonly LandUnreadEntry[]): ListGapPart[] {
  const where = `in ${LAND_NAME[land]}`
  const rest = `${where}, ${entries.length === 1 ? 'dessen Entwurf deshalb fehlen kann' : 'deren Entwürfe deshalb fehlen können'}.`
  if (entries.length > NAMED) return [{ text: `die Seiten von ${formatNumberDe(entries.length)} Gesetzesvorhaben ${rest}` }]
  return [
    { text: entries.length === 1 ? 'die Seite des Gesetzesvorhabens „' : 'die Seiten der Gesetzesvorhaben „' },
    ...entries.flatMap((e, i): ListGapPart[] => [
      ...(i ? [{ text: i === entries.length - 1 ? '“ und „' : '“, „' }] : []),
      { text: e.title, link: { href: e.url, external: true } },
    ]),
    { text: `“ ${rest}` },
  ]
}

/** A gap per state: a page that did not answer is no page we could not read. */
export function landUnreadEntryGaps(land: LandCode, entries: readonly LandUnreadEntry[]): ListGap[] {
  return (['unavailable', 'unreadable'] as const).flatMap((state) => {
    const of = entries.filter((e) => e.state === state)
    return of.length ? [listGapOf(`land-${land}-${state}-entries`, state, unreadEntriesParts(land, of))] : []
  })
}

/** In a Land's own feed, whose description holds no link. */
export function unreadEntriesFeedDe(land: LandCode, entries: readonly LandUnreadEntry[]): string | null {
  return landUnreadEntryGaps(land, entries).map((g) => gapDe(g.kind!, g.parts.map((p) => p.text).join(''))).join(' ') || null
}
