/**
 * The debates and the Parlamentskorrespondenz's articles on an Anliegen's
 * page (08.12.2026): kept in the reduced record through the `/person/`
 * gate and nothing else, and shown at the step where they happened.
 *
 * Fixtures: `tests/fixtures/debatte/XXVIII-I-98.json` and
 * `XXVIII-BI-5.json`, the anonymised Anliegen fixtures of the same items
 * with the speakers' tables, the debate's protocol pages and the articles
 * of the real records added (README).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenDetail, AnliegenRoot } from '../shared/types'
import { assembleAnliegenDetail, readAnliegenCourse, reduceAnliegenContent, type AnliegenContent } from '../server/utils/parliament/anliegen'
import { anliegenRail, anliegenSections, anliegenView } from '../app/utils/anliegenView'

function content(name: string): AnliegenContent {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content
}

function detail(root: AnliegenRoot, c: AnliegenContent): AnliegenDetail {
  return assembleAnliegenDetail(root, c, { statements: null, support: null })
}

const VB: AnliegenRoot = { gp: 'XXVIII', kind: 'volksbegehren', inr: 98 }
const BI: AnliegenRoot = { gp: 'XXVIII', kind: 'buergerinitiative', inr: 5 }

/** Each section as its heading and the keys of its rows. */
function rowKeys(d: AnliegenDetail): Record<string, string[]> {
  return Object.fromEntries(anliegenSections(d).map((s) => [s.id, s.rows.map((r) => r.key)]))
}

describe('the reduced record keeps the speeches and the articles', () => {
  // The cache reads to the same debates, articles and course as Parliament's record.
  it.each([['XXVIII-I-98', VB], ['XXVIII-BI-5', BI]] as const)('reads the same page from the reduced record (%s)', (name, root) => {
    const raw = content(name)
    const reduced = reduceAnliegenContent(raw)!
    const fromRaw = detail(root, raw)
    const fromReduced = detail(root, reduced)
    expect(fromReduced.debates).toEqual(fromRaw.debates)
    expect(fromReduced.articles).toEqual(fromRaw.articles)
    expect(readAnliegenCourse(reduced, root.kind)).toEqual(fromRaw.course)
    expect(fromRaw.debates.length).toBeGreaterThan(0)
    expect(fromRaw.debates.every((d) => d.speeches.every((s) => s.name && s.personUrl))).toBe(true)
  })
})

describe('at the step where it happened', () => {
  // 98 d.B. XXVIII, a Volksbegehren: its erste Lesung becomes a section by its debate.
  it('gives the Volksbegehren’s erste Lesung a section with its debate (98 d.B. XXVIII)', () => {
    const d = detail(VB, content('XXVIII-I-98'))
    expect(d.debates.map((x) => [x.step, x.date, x.speeches.length])).toEqual([
      ['erste-lesung-nr', '2025-07-11', 8],
      ['plenum-nr', '2025-09-24', 8],
    ])
    const keys = rowKeys(d)
    expect(keys['erste-lesung']).toEqual(['debatte', 'meldungen'])
    expect(keys.nationalrat).toContain('debatte')
    expect(keys.nationalrat).toContain('meldungen')
    // The rail links the section where it renders.
    expect(anliegenRail(d).find((r) => r.id === 'erste-lesung')?.href).toBe('#erste-lesung')
    // The arrival's article stands with the Einlangen, placed by the monitor.
    const arrival = anliegenSections(d).find((s) => s.id === 'eingebracht')!.rows.find((r) => r.key === 'meldungen')
    expect(arrival?.articles?.map((a) => [a.title, a.placedBy])).toEqual([
      ['Nationalrat beschließt Novelle zum Universitätsgesetz', 'parlament'],
      ['Neu im Verfassungsausschuss', 'monitor'],
    ])
  })

  // 5/BI XXVIII: the plenary's debate on the Sammelbericht at the Nationalrat's step.
  it('puts the plenary’s debate at the Nationalrat’s step (5/BI XXVIII)', () => {
    const d = detail(BI, content('XXVIII-BI-5'))
    const keys = rowKeys(d)
    expect(keys.nationalrat).toContain('debatte')
    expect(keys.ausschuss).toContain('meldungen')
    // Each section knows what it shows, for its credit line.
    const nr = anliegenSections(d).find((s) => s.id === 'nationalrat')!
    expect(nr.record.debates).toHaveLength(1)
    expect(nr.record.articles).toEqual([])
  })

  // Not yet debated: no row, no section, no sentence.
  it('says nothing where no debate was held', () => {
    const c = content('XXVIII-BI-5')
    const quiet: AnliegenContent = { ...c, correspondence: null, phase: (c.phase ?? []).map((p) => ({ ...p, correspondence: null, stages: (p.stages ?? []).map(({ date, text }) => ({ date, text })) })) }
    const d = detail(BI, quiet)
    expect([d.debates, d.articles]).toEqual([[], []])
    const rows = Object.values(rowKeys(d)).flat()
    expect(rows).not.toContain('debatte')
    expect(rows).not.toContain('meldungen')
    expect(JSON.stringify(anliegenView(d))).not.toMatch(/Debatte|Wortmeldung/)
  })

  // An article no step of the item takes stands at the end of the last section.
  it('lists an article without a step at the end of the last section', () => {
    const c = content('XXVIII-BI-5')
    const extra: AnliegenContent = { ...c, correspondence: [...(c.correspondence ?? []), { additional: false, title: 'Ab Oktober in Kraft: vieles', date: '29.09.2026', url: '/aktuelles/pk/jahr_2026/pk1#X' }] }
    const sections = anliegenSections(detail(BI, extra))
    const last = sections.at(-1)!.rows.at(-1)!
    expect([last.key, last.title, last.articles?.map((a) => a.title)]).toEqual(['weitere-meldungen', 'Weitere Meldungen', ['Ab Oktober in Kraft: vieles']])
  })
})
