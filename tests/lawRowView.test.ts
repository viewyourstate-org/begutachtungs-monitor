/**
 * The laws behind `/zahlen`'s two figures of the laws one by one as rows of
 * the list (06.12.2026): a law looks there as the list `/entwuerfe` shows it
 * „ohne Begutachtung" (`viewOfLaw`), and the figure's own facts stand in the
 * count and the Stand.
 */
import { describe, expect, it } from 'vitest'
import type { LawWithoutBegutachtung } from '../shared/types'
import { BEDINGUNGEN_GESETZE, MOVERS_DE, moverRows, parliamentTimeRowViews, type BedingungenGesetzeRecord } from '../shared/utils/bedingungenGesetze'
import { itemPageKindOf } from '../shared/utils/pagePaths'
import { itypOfItemKind } from '../shared/utils/procedureRoot'
import { viewOfLaw, type EntryView } from '../app/utils/entryView'
import { noRvReasonDe } from '../app/utils/itemKind'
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
    expect([row.kindLabel, row.citation, row.to]).toEqual(['Initiativantrag', '3/A', '/bund/antraege/XXVIII/3'])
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
  const row = viewOfMoverLaw(law, committee.klubs)

  it('names and links the law as the list does, its class as the Stand with the Fundstelle under it, no count', () => {
    const list = listRow(law.nummer, law.title, { ...law.item, parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/14' })
    expect(identity(row)).toEqual(identity(list))
    expect([row.kindLabel, row.citation, row.to]).toEqual(['Ausschussantrag', '14 d.B.', '/bund/ausschussantraege/XXVIII/14'])
    // A committee's motion names no Klubs: its kind word says who moved it.
    expect(row.note).toBeNull()
    expect(row.participation).toEqual({ kind: 'unasked' })
    expect(row.state).toEqual({ label: law.classLabel, detail: law.nummer, tone: 'inactive', actionable: false })
    expect(row.newLabel).toBeNull()
  })

  /* 06.12.2026: the bare names read as who passed the law (`docs/decisions/framing.md`, „A Klub is named … for the act the source records it doing"). */
  it('names the Klubs in zone 2 by their act, never bare', () => {
    const big = moverRows().find((m) => m.key === 'NEOS, ÖVP, SPÖ')!
    expect(viewOfMoverLaw(big.items[0]!, big.klubs).note).toBe('eingebracht von NEOS, ÖVP und SPÖ')
    const one = moverRows().find((m) => m.key === 'GRÜNE')!
    expect(viewOfMoverLaw(one.items[0]!, one.klubs).note).toBe('eingebracht von GRÜNE')
  })

  it('gives every row of the one list its own key, in the table\'s order', () => {
    const rows = moverRows().flatMap((m) => m.items.map((l) => viewOfMoverLaw(l, m.klubs)))
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length)
    expect([...new Set(rows.map((r) => r.note))]).toEqual([...moverRows().filter((m) => m.klubs.length).map((m) => `eingebracht von ${m.name}`), null])
  })
})

/*
 * A MOTION OF THE BUNDESRAT BY WHO MOVED IT (06.12.2026). The record has
 * none in GP XXVIII; before the fix the variant was dropped between the
 * record and the row, and a third's motion read „Gesetzesantrag des
 * Bundesrates" under „Antrag des Bundesrates".
 */
describe('a law from a motion of the Bundesrat', () => {
  const clone = (): BedingungenGesetzeRecord => JSON.parse(JSON.stringify(BEDINGUNGEN_GESETZE)) as BedingungenGesetzeRecord
  const motion = (inr: number, variant?: 'bundesrat' | 'drittel') => ({ nummer: `BGBl. I Nr. ${inr}/2025`, title: `Gesetz ${inr}`, route: 'bundesratsantrag' as const, citation: `${inr} d.B.`, inr, kind: 'unknown' as const, reason: 'no-item' as const, ...(variant ? { variant } : {}) })
  const x = clone()
  x.movers.bundesratsantrag = [motion(901, 'drittel'), motion(902, 'bundesrat'), motion(903, 'drittel'), motion(904)]
  const rows = moverRows(x).filter((m) => m.key.startsWith('bundesratsantrag'))

  it('stands in a row named after who moved it, in the words of a motion\'s rail', () => {
    expect(rows.map((m) => [m.key, m.name, m.items.map((l) => l.item.citation)])).toEqual([
      ['bundesratsantrag-bundesrat', 'Antrag des Bundesrates', ['902 d.B.']],
      ['bundesratsantrag-drittel', 'Antrag von Mitgliedern des Bundesrates', ['901 d.B.', '903 d.B.']],
      ['bundesratsantrag', 'Antrag aus dem Bundesrat', ['904 d.B.']],
    ])
    expect(rows.map((m) => m.name)).toEqual([
      noRvReasonDe({ itemKind: 'bundesratsantrag', variant: 'bundesrat' }),
      noRvReasonDe({ itemKind: 'bundesratsantrag', variant: 'drittel' }),
      noRvReasonDe({ itemKind: 'bundesratsantrag' }),
    ])
    expect(rows.map((m) => m.reason)).toEqual([MOVERS_DE.bundesratsantrag.bundesrat.reason, MOVERS_DE.bundesratsantrag.drittel.reason, MOVERS_DE.bundesratsantrag.unknown.reason])
  })

  it('names the law by who moved it in its row of the fold, with no Klubs', () => {
    const third = viewOfMoverLaw(rows[1]!.items[0]!, rows[1]!.klubs)
    expect([third.kindLabel, third.note, third.to]).toEqual(['Gesetzesantrag von Mitgliedern des Bundesrates', null, '/bund/bundesratsantraege/XXVIII/901'])
    expect(viewOfMoverLaw(rows[0]!.items[0]!, rows[0]!.klubs).kindLabel).toBe('Gesetzesantrag des Bundesrates')
  })

  it('names the law by who moved it in the time fold too', () => {
    const y = clone()
    y.parliamentTime.rows = [{ ...motion(901, 'drittel'), arrivedOn: '2025-01-01', decidedOn: '2025-01-15', decidedFrom: 'ris', days: 14 }]
    expect(parliamentTimeRowViews(y).map(viewOfTimeLaw).map((r) => r.kindLabel)).toEqual(['Gesetzesantrag von Mitgliedern des Bundesrates'])
  })
})

describe('the rows of both folds', () => {
  it('link every law to a page the item route accepts, by its kind', () => {
    const rows = [...parliamentTimeRowViews().map(viewOfTimeLaw), ...moverRows().flatMap((m) => m.items.map((l) => viewOfMoverLaw(l, m.klubs)))]
    expect(rows).toHaveLength(62 + 67 + 15)
    for (const r of rows) {
      const [, level, word, gp, inr] = r.to!.split('/')
      expect(level).toBe('bund')
      expect([gp, inr]).toEqual([BEDINGUNGEN_GESETZE.gp, String(Number.parseInt(r.citation!, 10))])
      // The words `app/pages/bund/[kind]/[gp]/[inr].vue` validates (`itemPageKindOf`).
      expect(itypOfItemKind(itemPageKindOf(word!)!)).toBe(r.citation!.endsWith('/A') ? 'A' : 'I')
    }
  })
})
