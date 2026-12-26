/**
 * What the pages say of the entries a Land's list names without the number
 * the monitor carries a draft under (`LandSourceState.withoutNumber`,
 * 23.12.2026: Tirol's list gave a running draft without its link into the
 * Landtagsevidenz). Such an entry has no row and no page, so each place that
 * shows the Land's rows or counts them names it: a list and its feed by
 * title and Frist, the choice „Land" and the homepage in short, the
 * calendar in an event at its Frist, and no sentence there says that none is
 * open. Decided and worded with the maintainer.
 *
 * „Nicht im Monitor", not „Nicht veröffentlicht": that the monitor carries a
 * Tirol draft under its Landtag number is a rule of ours, for every such
 * entry, and the number may well stand in the Landtagsevidenz, which the
 * monitor does not read.
 *
 * Rejected: a provisional page under title and Fassung. Its address would
 * change once the number comes, and the draft would stand twice in the feed.
 */
import type { LandCode, LandEntryWithoutNumber, LandSourceState } from '../types'
import { formatDateDe, formatNumberDe, fristEndedDe } from './format'
import { gapDe } from './gaps'
import { LAND_NAME } from './laender'
import { landLookUpParts, type ListGapPart, oneLandGenitiveDe } from './draftList/notes'

/** The number a Tirol draft is carried under, as the site calls a Land's file number elsewhere („Geschäftszahl des Entwurfs"; maintainer, 23.12.2026). */
const NUMBER_DE = 'Geschäftszahl des Landtags'

/** Per Land that read, how many entries its list names without a number: what the choice „Land" and the homepage say. */
export function withoutNumberCounts(sources: readonly LandSourceState[]): { land: LandCode; n: number }[] {
  return sources.flatMap((s) => (s.state === 'ok' && s.withoutNumber?.length ? [{ land: s.land, n: s.withoutNumber.length }] : []))
}

/**
 * On a list and in its feed: each entry by its title and Frist, as a row
 * words it (running or ended), and why it has no row. Without the lead
 * word and the way to the Land's list.
 */
function withoutNumberListDe(land: LandCode, entries: readonly LandEntryWithoutNumber[]): string {
  const named = entries.map((e) => `„${e.title}“, ${e.active ? `Frist bis ${formatDateDe(e.deadline)}` : fristEndedDe(e.deadline)}`).join('; ')
  return `${named}. ${withoutNumberReasonDe(land, entries.length)}`
}

/** Why `n` entries have no row, as a sentence without its full stop. */
function withoutNumberReasonDe(land: LandCode, n: number): string {
  const one = n === 1
  return `Die Liste ${oneLandGenitiveDe(land)} nennt für ${one ? 'diesen Entwurf' : 'diese Entwürfe'} noch keine ${NUMBER_DE}, und erst mit ihr nimmt ${one ? 'ihn' : 'sie'} der Monitor auf`
}

/** In the calendar, an event of its own at the entry's Frist, which its title already names: why it has no page. */
export function withoutNumberCalendarDe(land: LandCode): string {
  return gapDe('outOfScope', `${withoutNumberReasonDe(land, 1)}.`)
}

/**
 * The list's sentence as a gap's parts, with the way to the Land's list
 * where the answer gives one. Under a control that asks for what the
 * Land's list does not say it adds that nobody knows it: a station, of an
 * entry whose Frist is over (`wayUnknown`), and „Setzt EU-Recht um"
 * (`euUnknown`). Named without it, the entry would read as one that stands
 * at that station, or that carries out EU law.
 */
export function withoutNumberListParts(o: { land: LandCode; entries: readonly LandEntryWithoutNumber[]; listUrl?: string | null; wayUnknown: boolean; euUnknown: boolean }): ListGapPart[] {
  const one = o.entries.length === 1
  const way = !o.wayUnknown
    ? ''
    : one
      ? '. Wie weit er nach der Frist kam, ist nicht bekannt'
      : o.entries.every((e) => !e.active)
        ? '. Wie weit sie nach der Frist kamen, ist nicht bekannt'
        : '. Wie weit ein Entwurf nach seiner Frist kam, ist nicht bekannt'
  const eu = o.euUnknown ? `. Ob ${one ? 'er EU-Recht umsetzt' : 'sie EU-Recht umsetzen'}, ist nicht bekannt` : ''
  return landLookUpParts(`${withoutNumberListDe(o.land, o.entries)}${way}${eu}`, o.listUrl)
}

/** In a Land's own feed, whose description holds no link: the list's sentence, whole. */
export function withoutNumberFeedDe(land: LandCode, entries: readonly LandEntryWithoutNumber[]): string {
  return gapDe('outOfScope', `${withoutNumberListDe(land, entries)}.`)
}

/**
 * Under the choice „Land", whose counts are the running drafts: the
 * Land's running entries its count leaves out. Without the lead word and
 * the way to the Land's list.
 */
export function withoutNumberChoiceDe(land: LandCode, n: number): string {
  return n === 1
    ? `ein laufender Entwurf in ${LAND_NAME[land]}, für den die Liste des Landes noch keine ${NUMBER_DE} nennt`
    : `${formatNumberDe(n)} laufende Entwürfe in ${LAND_NAME[land]}, für die die Liste des Landes noch keine ${NUMBER_DE} nennt`
}

/**
 * In the homepage's notes under the Länder's total: what the list does not
 * name, never that the draft has no number, which the Landtag may well
 * have given (maintainer, 23.12.2026).
 */
export function withoutNumberHomeDe(land: LandCode, n: number): string {
  const one = n === 1
  return gapDe('outOfScope', `${one ? 'ein Entwurf' : `${formatNumberDe(n)} Entwürfe`} in ${LAND_NAME[land]}, für ${one ? 'den' : 'die'} die Liste des Landes noch keine ${NUMBER_DE} nennt.`)
}
