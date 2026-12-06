/**
 * The laws behind `/zahlen`'s two figures of the laws one by one as rows of
 * the list (06.12.2026): a law looks there as the list `/entwuerfe` shows it
 * „ohne Begutachtung" (`viewOfLaw`), and the figure's own facts stand in the
 * count and the Stand.
 */
import { describe, expect, it } from 'vitest'
import type { LawWithoutBegutachtung } from '../shared/types'
import { BEDINGUNGEN_GESETZE, moverRows, parliamentTimeRowViews } from '../shared/utils/bedingungenGesetze'
import { itypOfKind } from '../shared/utils/procedureRoot'
import { viewOfLaw, type EntryView } from '../app/utils/entryView'
import { viewOfMoverLaw, viewOfTimeLaw } from '../app/utils/lawRowView'

/** What every row of a law says about it, whatever the list: title, item, target. */
const IDENTITY = ['to', 'href', 'title', 'titleFull', 'kindLabel', 'citation', 'ministry', 'coMinistries', 'aliases', 'topics', 'eu'] as const
const identity = (v: EntryView) => Object.fromEntries(IDENTITY.map((k) => [k, v[k]]))

/** The list's own row for the same law. */
function listRow(nummer: string, title: string, item: LawWithoutBegutachtung['item']) {
  return viewOfLaw({ bgblNumber: nummer, bgblDate: '2024-11-29', item, title, decidedAt: null, consultation: 'none', committee: null })
}

describe('the laws of „Wie viel Zeit blieb im Parlament?" as rows of the list', () => {
  const t = parliamentTimeRowViews().find((r) => r.nummer === 'BGBl. I Nr. 150/2024')!
  const row = viewOfTimeLaw(t)

  it('names and links the law as the list\'s row of a law without a Begutachtung does', () => {
    const list = listRow(t.nummer, t.title, { ...t.item, parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/3' })
    expect(identity(row)).toEqual(identity(list))
    expect([row.kindLabel, row.citation, row.to]).toEqual(['Initiativantrag', '3/A', '/entwuerfe/XXVIII/antrag/3'])
  })

  it('carries the days in the count and the two days as the Stand, the Fundstelle beside the item', () => {
    expect(row.note).toBe('BGBl. I Nr. 150/2024')
    expect(row.participation).toEqual({ kind: 'count', count: 27, one: 'Tag', many: 'Tage' })
    expect(row.state).toEqual({ label: 'eingelangt 24.10.2024', detail: 'im Nationalrat beschlossen 20.11.2024', tone: 'inactive', actionable: false })
    // A count of a period marks nothing as new.
    expect(row.newLabel).toBeNull()
  })

  it('keeps the chart\'s order, by the days', () => {
    const days = parliamentTimeRowViews().map(viewOfTimeLaw).map((r) => (r.participation.kind === 'count' ? r.participation.count : -1))
    expect(days).toEqual([...days].sort((a, b) => a - b))
    expect(days[0]).toBe(2)
  })
})

describe('the laws of „Anträge im Nationalrat, nach Klubs" as rows of the list', () => {
  const committee = moverRows().find((m) => m.key === 'ausschussantrag')!
  const law = committee.items[0]!
  const row = viewOfMoverLaw(law, committee.name)

  it('names and links the law as the list does, its Klubs in zone 2, its class as the Stand with the Fundstelle under it, no count', () => {
    const list = listRow(law.nummer, law.title, { ...law.item, parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/14' })
    expect(identity(row)).toEqual(identity(list))
    expect([row.kindLabel, row.citation, row.to]).toEqual(['Ausschussantrag', '14 d.B.', '/entwuerfe/XXVIII/ausschussantrag/14'])
    expect(row.note).toBe(committee.name)
    expect(row.participation).toEqual({ kind: 'unasked' })
    expect(row.state).toEqual({ label: law.classLabel, detail: law.nummer, tone: 'inactive', actionable: false })
    expect(row.newLabel).toBeNull()
  })

  it('gives every row of the one list its own key, in the table\'s order', () => {
    const rows = moverRows().flatMap((m) => m.items.map((l) => viewOfMoverLaw(l, m.name)))
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length)
    expect([...new Set(rows.map((r) => r.note))]).toEqual(moverRows().map((m) => m.name))
  })
})

describe('the rows of both folds', () => {
  it('link every law to a page the item route accepts, by its kind', () => {
    const rows = [...parliamentTimeRowViews().map(viewOfTimeLaw), ...moverRows().flatMap((m) => m.items.map((l) => viewOfMoverLaw(l, m.name)))]
    expect(rows).toHaveLength(62 + 67 + 15)
    for (const r of rows) {
      const [, , gp, segment, inr] = r.to!.split('/')
      expect([gp, inr]).toEqual([BEDINGUNGEN_GESETZE.gp, String(Number.parseInt(r.citation!, 10))])
      // The segments `app/pages/entwuerfe/[gp]/[kind]/[inr].vue` validates (`itypOfKind`).
      expect(itypOfKind(segment!)).toBe(r.citation!.endsWith('/A') ? 'A' : 'I')
    }
  })
})
