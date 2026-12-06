/**
 * The Regierungsvorlagen of `/zahlen` as rows of the drafts list
 * (06.12.2026): the passages of „Die Stellen im Wortlaut" and the Vorlagen
 * of several ministries under „Nach Ministerium" name the item as the
 * list's row of a Vorlage does (`viewOfVorlage`), their ministries where
 * the list names a draft's, their class in the grey line.
 */
import { describe, expect, it } from 'vitest'
import type { OpenVorlage } from '../shared/types'
import { BEDINGUNGEN, accountExampleView, sharedViews } from '../shared/utils/bedingungen'
import { viewOfVorlage, type EntryView } from '../app/utils/entryView'
import { viewOfAccountExample, viewOfSharedVorlage } from '../app/utils/accountExampleRow'

/** What every row of a Vorlage says about the item, whatever the list. */
const IDENTITY = ['title', 'titleFull', 'kindLabel', 'citation', 'aliases', 'topics', 'eu'] as const
const identity = (v: Pick<EntryView, (typeof IDENTITY)[number]>) => Object.fromEntries(IDENTITY.map((k) => [k, v[k]]))

/** The list's own row of the same Vorlage, out of a draft. */
function listRow(citation: string, title: string): EntryView {
  const v: OpenVorlage = {
    kind: 'regierungsvorlage',
    citation,
    title,
    date: '2025-04-01',
    parliamentUrl: `https://www.parlament.gv.at/gegenstand/XXVIII/I/${Number.parseInt(citation, 10)}`,
    statementCount: 0,
    consultation: { kind: 'draft', gp: 'XXVIII', inr: 15 },
  }
  return viewOfVorlage(v)
}

describe('the Vorlagen of several ministries as rows of the list', () => {
  const shared = sharedViews()
  const rows = shared.map(viewOfSharedVorlage)

  it('name the Vorlage as the list\'s row of a Vorlage does', () => {
    for (const [i, row] of rows.entries()) expect(identity(row)).toEqual(identity(listRow(shared[i]!.citation, shared[i]!.title)))
    expect(rows.map((r) => [r.kindLabel, r.citation])).toEqual([
      ['Regierungsvorlage', '69 und Zu 69 d.B.'],
      ['Regierungsvorlage', '129 d.B.'],
      ['Regierungsvorlage', '473 d.B.'],
      ['Regierungsvorlage', '740 d.B.'],
    ])
  })

  it('place the ministries where the list names a draft\'s, the class in the grey line, and lead where the citation led', () => {
    const [first] = rows
    expect(first!.ministry).toEqual({ code: 'BMASGPK', name: 'Bundesministerium für Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz' })
    expect(first!.coMinistries).toEqual([{ code: 'BMF', name: 'Bundesministerium für Finanzen' }])
    expect(rows.map((r) => r.note)).toEqual(shared.map((s) => s.classLabel))
    expect(rows.map((r) => r.to)).toEqual(shared.map((s) => s.path))
    expect(rows.map((r) => r.href)).toEqual([null, null, null, null])
  })

  it('carry no count and no Stand, and keys of their own beside the passages\' rows', () => {
    for (const r of rows) {
      expect(r.participation).toEqual({ kind: 'unasked' })
      expect(r.state).toBeNull()
      expect(r.newLabel).toBeNull()
    }
    const passageKeys = new Set(BEDINGUNGEN.accounts.examples.map((e) => viewOfAccountExample(accountExampleView(e)).key))
    for (const r of rows) expect(passageKeys.has(r.key)).toBe(false)
  })
})

describe('the passages\' Vorlagen as rows of the list', () => {
  it('name the Vorlage as the list\'s row of a Vorlage does, and keep their ministries and note', () => {
    const e = accountExampleView(BEDINGUNGEN.accounts.examples[0]!)
    const row = viewOfAccountExample(e)
    expect(identity(row)).toEqual(identity(listRow(e.citation, e.title)))
    expect([row.key, row.to, row.note, row.ministry?.code]).toEqual([e.citation, e.path, e.note, e.ministries[0]!.code])
  })
})
