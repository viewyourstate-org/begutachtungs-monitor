import { PARLIAMENT_TIME_DE, type MoverLawView, type ParliamentTimeRowView } from '#shared/utils/bedingungenGesetze'
import { moversNoteDe } from '#shared/utils/clubs'
import { lawRowIdentity, type EntryView } from './entryView'

/*
 * The laws behind `/zahlen`'s two figures of the laws one by one, as rows of
 * the list (06.12.2026, maintainer: a law is a law; a `dl` of their own
 * until then). A file of its own: `entryView.ts` is in every list's bundle,
 * and this reads the record's module.
 *
 * Title, kind, citation and target are the list's row of a law
 * (`lawRowIdentity`, as `viewOfLaw`), a motion of the Bundesrat named by
 * who moved it. The list states the law's Bundesgesetzblatt in the Stand
 * („Kundgemacht", the Fundstelle under it). The time fold's Stand holds
 * the two days, so its Fundstelle stands in zone 2 after the item; the
 * Klubs' fold's Stand holds the class, with the Fundstelle under it as in
 * the list, and its zone 2 says who moved the law. No „Neu" chip: the
 * record carries no day of the Kundmachung, and a count of a period marks
 * nothing new.
 */

/** A law of „Wie viel Zeit blieb im Parlament?": its days in the count, the two days that make them as the Stand. */
export function viewOfTimeLaw(t: ParliamentTimeRowView): EntryView {
  return {
    key: `zeit-${t.nummer}`,
    ...lawRowIdentity(t),
    note: t.nummer,
    newLabel: null,
    participation: { kind: 'count', count: t.days, one: PARLIAMENT_TIME_DE.one, many: PARLIAMENT_TIME_DE.many },
    state: {
      label: `${PARLIAMENT_TIME_DE.arrived} ${t.arrived}`,
      detail: `${PARLIAMENT_TIME_DE.decided} ${t.decided}`,
      tone: 'inactive',
      actionable: false,
    },
  }
}

/**
 * A law of „Anträge im Nationalrat, nach Klubs": in zone 2, where section
 * 3's rows name their ministry, the Klubs that moved it by their act,
 * „eingebracht von NEOS, ÖVP und SPÖ" (`moversNoteDe`; the bare names until
 * 06.12.2026 read as who passed the law). A committee's or the Bundesrat's
 * motion has no note: its kind word says who moved it (06.12.2026,
 * maintainer: one list, as the drafts of section 3; one box per row of the
 * table until then, each with its own head). Its class in section 1's words
 * is the Stand, the Fundstelle under it, as the list states a law's
 * Kundmachung. No count, and the fold draws no count column
 * (`EntryList`'s `countColumn` null).
 */
export function viewOfMoverLaw(l: MoverLawView, klubs: readonly string[]): EntryView {
  return {
    key: `klubs-${l.nummer}`,
    ...lawRowIdentity(l),
    note: moversNoteDe(klubs),
    newLabel: null,
    // Its Stellungnahmen exist at Parliament; this fold does not count them (`unasked`, as the list's row).
    participation: { kind: 'unasked' },
    state: { label: l.classLabel, detail: l.nummer, tone: 'inactive', actionable: false },
  }
}
