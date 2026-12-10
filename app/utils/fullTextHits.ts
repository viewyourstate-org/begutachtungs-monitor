/**
 * A full-text hit as the list knows its row (10.12.2026): the row itself,
 * where it stands, whether it is open and which ministry it names — each by
 * the rule the list applies to that kind, so the filters cut a hit as they
 * cut its row (`useFullTextSearch`).
 */
import type { BegutSearchEntry, DraftStation } from '#shared/types'
import { lawRow, meRow, risRow } from '#shared/utils/draftOrder'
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

/** Where a hit's row stands, by the station tabs' rule for that kind; a Vorlage the search names only is „Parlament", where every arrived Vorlage stands. */
export function hitStation(entry: BegutSearchEntry): DraftStation {
  switch (entry.kind) {
    case 'draft': return entry.draft.chain?.station ?? 'begutachtung'
    case 'ris': return entry.consultation.outcome?.state === 'kundgemacht' ? 'bgbl' : 'begutachtung'
    case 'law': return 'bgbl'
    case 'vorlage': return 'parlament'
  }
}

/** Whether a hit's row is open for Stellungnahmen; null where the search cannot tell (a Vorlage), which no status filter admits. */
export function hitOpen(entry: BegutSearchEntry): boolean | null {
  switch (entry.kind) {
    case 'draft': return entry.draft.active
    case 'ris': return entry.consultation.active
    case 'law': return false
    case 'vorlage': return null
  }
}

/** The ministry a hit's row names; null for a law or a Vorlage, which a Ministerium filter therefore cuts, as it cuts their rows. */
export function hitMinistry(entry: BegutSearchEntry): string | null {
  if (entry.kind === 'draft') return entry.draft.ministryCode
  if (entry.kind === 'ris') return entry.consultation.ministryCode
  return null
}
