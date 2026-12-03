import { EARLY_ROW_DE, type earlyRowView } from '#shared/utils/bedingungen'
import type { EntryView } from './entryView'

/* A file of its own: `entryView.ts` is in every list's bundle, and this reads the record's module. */

/** One of `/zahlen`'s early drafts: the count is of the Stellungnahmen dated after the Vorlage, the Stand its two dates. */
export function viewOfEarlyRow(row: ReturnType<typeof earlyRowView>): EntryView {
  return {
    key: `early-${row.key}`,
    to: row.path,
    href: null,
    title: row.title,
    titleFull: row.title,
    kindLabel: 'Ministerialentwurf',
    citation: row.citation,
    ministry: { code: row.ministryCode ?? row.ministry, name: row.ministryName },
    coMinistries: [],
    aliases: [],
    topics: [],
    note: null,
    eu: null,
    newLabel: null,
    participation: { kind: 'count', count: row.statements, one: EARLY_ROW_DE.one, many: EARLY_ROW_DE.many },
    state: {
      label: `${EARLY_ROW_DE.tabled} ${row.rvDate}`,
      detail: `${EARLY_ROW_DE.fristEnd} ${row.fristEnd}`,
      tone: 'inactive',
      actionable: false,
    },
  }
}
