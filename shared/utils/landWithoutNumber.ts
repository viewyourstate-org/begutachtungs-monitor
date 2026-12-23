/**
 * What the pages say of the entries a Land's list names without the number
 * the monitor carries a draft under (`LandSourceState.withoutNumber`,
 * 23.12.2026: Tirol's list gave a running draft without its link into the
 * Landtagsevidenz). Such an entry has no row and no page, so each place that
 * shows the Land's rows or counts them names it: a list and its feed by
 * title and Frist, the choice „Land" and the homepage in short. Worded with
 * the maintainer, 23.12.2026.
 *
 * „Nicht im Monitor", not „Nicht veröffentlicht": that the monitor carries a
 * Tirol draft under its Landtag number is a rule of ours, for every such
 * entry, and the number may well stand in the Landtagsevidenz, which the
 * monitor does not read.
 */
import type { LandCode, LandEntryWithoutNumber } from '../types'
import { formatDateDe, formatNumberDe } from './format'
import { gapDe } from './gaps'
import { LAND_NAME } from './laender'
import { type ListGapPart, oneLandGenitiveDe } from './draftList/notes'

/** The way to the Land's own list, after the sentence's dash. */
export const WITHOUT_NUMBER_LOOK_UP_DE = 'beim Land nachsehen'

const NUMBER_DE = 'Nummer des Landtags'

/**
 * On a list and in its feed: each entry by its title and Frist, and why it
 * has no row. Without the lead word and the way to the Land's list.
 */
export function withoutNumberListDe(land: LandCode, entries: readonly LandEntryWithoutNumber[]): string {
  const named = entries.map((e) => `„${e.title}“, Frist bis ${formatDateDe(e.deadline)}`).join('; ')
  const one = entries.length === 1
  return `${named}. Die Liste ${oneLandGenitiveDe(land)} nennt für ${one ? 'diesen Entwurf' : 'diese Entwürfe'} noch keine ${NUMBER_DE}, und erst mit ihr nimmt ${one ? 'ihn' : 'sie'} der Monitor auf`
}

/** The list's sentence as a gap's parts, with the way to the Land's list where the answer gives one (as `unreadableLandParts`). */
export function withoutNumberListParts(land: LandCode, entries: readonly LandEntryWithoutNumber[], listUrl: string | null | undefined): ListGapPart[] {
  const text = withoutNumberListDe(land, entries)
  return listUrl
    ? [{ text: `${text} – ` }, { text: WITHOUT_NUMBER_LOOK_UP_DE, link: { href: listUrl, external: true } }, { text: '.' }]
    : [{ text: `${text}.` }]
}

/** In a Land's own feed, whose description holds no link: the list's sentence, whole. */
export function withoutNumberFeedDe(land: LandCode, entries: readonly LandEntryWithoutNumber[]): string {
  return gapDe('outOfScope', `${withoutNumberListDe(land, entries)}.`)
}

/**
 * Under the choice „Land", whose numbers count the running drafts: the
 * Land's running entries its number leaves out. Without the lead word and
 * the way to the Land's list.
 */
export function withoutNumberChoiceDe(land: LandCode, n: number): string {
  return n === 1
    ? `ein laufender Entwurf in ${LAND_NAME[land]}, für den die Liste des Landes noch keine ${NUMBER_DE} nennt`
    : `${formatNumberDe(n)} laufende Entwürfe in ${LAND_NAME[land]}, für die die Liste des Landes noch keine ${NUMBER_DE} nennt`
}

/** In the homepage's notes under the Länder's number, as short as „Nicht lesbar: Tirol." (`unreadLandDe`). */
export function withoutNumberHomeDe(land: LandCode, n: number): string {
  return gapDe('outOfScope', `${n === 1 ? 'ein Entwurf' : `${formatNumberDe(n)} Entwürfe`} in ${LAND_NAME[land]} ohne ${NUMBER_DE}.`)
}
