import type { AccountExampleView, SharedItemView } from '#shared/utils/bedingungen'
import { vorlageRowIdentity, type EntryRow } from './entryView'

/*
 * The Regierungsvorlagen of `/zahlen` as rows of the drafts list: the
 * passages of „Die Stellen im Wortlaut" and, since 06.12.2026 (maintainer;
 * a `dl` of their own until then), the Vorlagen of several ministries under
 * „Nach Ministerium". Title, kind and citation are the list's row of a
 * Vorlage (`vorlageRowIdentity`, as `viewOfVorlage`); the ministries stand
 * where the list names a draft's, the class in the grey line. No count and
 * no Stand: the rows have no right-hand columns.
 */
function zahlenVorlageRow(key: string, v: { citation: string; path: string | null; title: string; ministries: { code: string; name: string }[]; note: string }): EntryRow {
  const [ministry = null, ...coMinistries] = v.ministries
  return {
    key,
    to: v.path,
    href: null,
    ...vorlageRowIdentity({ title: v.title, citation: v.citation, kind: 'regierungsvorlage' }),
    ministry,
    coMinistries,
    note: v.note,
    newLabel: null,
    participation: { kind: 'unasked' },
    state: null,
  }
}

/** A Vorlage of „Die Stellen im Wortlaut"; its passage stands below the row. */
export function viewOfAccountExample(e: AccountExampleView): EntryRow {
  return zahlenVorlageRow(e.citation, e)
}

/** A Vorlage of several ministries, in no ministry's row: its ministries in zone 2, its class as the note. */
export function viewOfSharedVorlage(s: SharedItemView): EntryRow {
  return zahlenVorlageRow(`geteilt-${s.citation}`, { ...s, note: s.classLabel })
}
