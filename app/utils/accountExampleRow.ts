import type { AccountExampleView } from '#shared/utils/bedingungen'
import type { EntryRow } from './entryView'

/** A Vorlage of `/zahlen`'s „Die Stellen im Wortlaut" as a row of the drafts list; its passage stands below the row. */
export function viewOfAccountExample(e: AccountExampleView): EntryRow {
  const [ministry = null, ...coMinistries] = e.ministries
  return {
    key: e.citation,
    to: e.path,
    href: null,
    title: e.title,
    titleFull: e.title,
    kindLabel: 'Regierungsvorlage',
    citation: e.citation,
    ministry,
    coMinistries,
    aliases: [],
    topics: [],
    note: e.note,
    eu: null,
    newLabel: null,
    participation: { kind: 'unasked' },
    state: null,
  }
}
