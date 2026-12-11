/**
 * A full-text hit as the list knows its row (10.12.2026): the row itself,
 * and whether the list's filters would show it.
 *
 * A hit whose row the list shows needs none of this: it lends its evidence
 * to that row, which the list's own predicates have already let through
 * (`useFullTextSearch`, split first). The rules here are for the rest, the
 * hits that stand as rows of their own below the list, and they are the
 * list's rules, not a second set: `canParticipate` and `draftMinistryCodes`
 * are the server's for its drafts, a RIS record stands under „Begutachtung"
 * and, once promulgated, under „Bundesgesetzblatt" too (`risList.ts`), and a
 * Vorlage where its list-101 status puts it, open by its own record
 * (`SearchVorlage`). A parallel set cut hits whose rows stood in the list
 * (branch review, 10.12.2026).
 */
import type { BegutSearchEntry, BegutSearchResponse, DraftStation, DraftStatus } from '#shared/types'
import { lawRow, meRow, risRow } from '#shared/utils/draftOrder'
import { canParticipate, draftMinistryCodes } from '#shared/utils/draftStations'
import { type EntryView, viewOfRow, viewOfSearchVorlage } from './entryView'

/** A hit's row, as the list draws that kind. */
export function viewOfHit(entry: BegutSearchEntry): EntryView {
  switch (entry.kind) {
    case 'draft': return viewOfRow(meRow(entry.draft))
    case 'ris': return viewOfRow(risRow(entry.consultation))
    case 'law': return viewOfRow(lawRow(entry.law))
    case 'vorlage': return viewOfSearchVorlage(entry.vorlage)
  }
}

/**
 * The station tabs a hit's row stands under; null where the list does not
 * filter that kind by station (a draft while the station map is not at hand
 * stands under every tab, `filterDraftList`'s `stationsUsable`). A draft
 * whose Frist still runs stands under „Begutachtung" too, whatever came
 * after (`draftList.ts`, `atStation`).
 */
export function hitStations(entry: BegutSearchEntry, chainsKnown: boolean): DraftStation[] | null {
  switch (entry.kind) {
    case 'draft': return chainsKnown ? draftHitStations(entry.draft) : null
    case 'ris': return entry.consultation.outcome?.state === 'kundgemacht' ? ['begutachtung', 'bgbl'] : ['begutachtung']
    case 'law': return ['bgbl']
    case 'vorlage': return [entry.vorlage.station]
  }
}

function draftHitStations(draft: Extract<BegutSearchEntry, { kind: 'draft' }>['draft']): DraftStation[] {
  const reached = draft.chain?.station ?? 'begutachtung'
  return draft.active && reached !== 'begutachtung' ? [reached, 'begutachtung'] : [reached]
}

/** Whether a hit's row is open for Stellungnahmen; null where its record did not say, which no status filter admits. */
export function hitOpen(entry: BegutSearchEntry): boolean | null {
  switch (entry.kind) {
    case 'draft': return canParticipate(entry.draft)
    case 'ris': return entry.consultation.active
    case 'law': return false
    case 'vorlage': return entry.vorlage.open
  }
}

/** The ministries a hit's row names, upper-cased; none for a law or a Vorlage, which a Ministerium filter therefore cuts, as it cuts their rows. */
export function hitMinistries(entry: BegutSearchEntry): string[] {
  if (entry.kind === 'draft') return draftMinistryCodes(entry.draft)
  if (entry.kind === 'ris') return [entry.consultation.ministryCode.toUpperCase()]
  return []
}

/** Status, station and Ministerium, by the list's rule for the hit's kind. Art is `choiceAdmitsSearchHit`'s. */
export function hitPassesFilters(
  entry: BegutSearchEntry,
  filters: { status: DraftStatus; stations: readonly DraftStation[]; ministry: string },
  chainsKnown: boolean,
): boolean {
  const open = hitOpen(entry)
  if (filters.status === 'open' && open !== true) return false
  if (filters.status === 'closed' && open !== false) return false
  const stations = hitStations(entry, chainsKnown)
  if (filters.stations.length && stations && !stations.some((s) => filters.stations.includes(s))) return false
  if (filters.ministry && !hitMinistries(entry).includes(filters.ministry.toUpperCase())) return false
  return true
}

/**
 * Whether the full text searched every part it searches (11.12.2026): only
 * then may an empty answer say „kommt nicht vor". Otherwise the gap lines
 * (`FullTextGapNotes`) say what is missing.
 */
export function fullTextComplete(r: Pick<BegutSearchResponse, 'vorlagenUnread' | 'vorlagenUnplaced' | 'vorlagenUnjoined' | 'truncated'>): boolean {
  return !r.vorlagenUnread && !r.truncated && !r.vorlagenUnjoined && !r.vorlagenUnplaced
}
