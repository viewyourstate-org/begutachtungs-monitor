/**
 * The sub-sections of „Im Parlament" (`app/utils/parliamentParts.ts`,
 * 08.12.2026, maintainer): one per step that happened and has something to
 * say, each with its facts, its debates, the comparison of the text it
 * changed and its articles; no empty one, no „ausstehend"; „Im Nationalrat",
 * never „Im Plenum".
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { assignArticles } from '../server/utils/parliament/correspondence'
import { readDebates } from '../server/utils/parliament/debates'
import type { RawVerlaufPhase } from '../server/utils/parliament/phases'
import { PARLIAMENT_PARTS_DE, parliamentParts, type ParliamentPartsInput } from '../app/utils/parliamentParts'

function content(name: string) {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: { phase: RawVerlaufPhase[]; correspondence: [] } }).content
}

const NONE: ParliamentPartsInput = {
  committeeReport: null,
  plenaryAmendments: null,
  vote: null,
  bundesratObjection: null,
  bundesratDecisions: null,
}

const BOTH = { parliamentTexts: ['ausschuss', 'plenum'] as const, showDiff: true }

describe('the sub-sections of „Im Parlament"', () => {
  it('makes no sub-section of nothing: a step not reached has none', () => {
    expect(parliamentParts(NONE, { parliamentTexts: [], showDiff: false })).toEqual({ parts: [], unplaced: null })
  })

  // A Vorlage changed in committee and in plenary, objected to and decided anew.
  it('puts each step\'s facts and comparison in its own sub-section, in the procedure\'s order', () => {
    const view = parliamentParts({
      committeeReport: { label: '489 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVII/I/489' },
      plenaryAmendments: { session: { label: '35. Sitzung des Nationalrates', url: 'https://example.test/s' }, amendments: [{ label: 'AA-19', url: 'https://example.test/aa', moverClubs: ['ÖVP', 'GRÜNE'] }] },
      vote: { infavor: ['ÖVP', 'GRÜNE'], against: ['SPÖ', 'FPÖ', 'NEOS'], passed: true },
      bundesratObjection: { date: '2020-12-17', ebr: { citation: '616 d.B.', url: 'https://example.test/ebr' }, outcome: 'new-decision', decidedAt: '2021-01-20' },
      bundesratDecisions: null,
    }, BOTH)
    expect(view.parts.map((p) => [p.id, p.heading])).toEqual([
      ['parlament-ausschuss', 'Im Ausschuss'],
      ['parlament-nationalrat', 'Im Nationalrat'],
      ['parlament-bundesrat', 'Im Bundesrat'],
    ])
    const [ausschuss, nationalrat, bundesrat] = view.parts
    expect(ausschuss!.facts.map((f) => f.title)).toEqual([PARLIAMENT_PARTS_DE.report])
    expect(nationalrat!.facts.map((f) => f.title)).toEqual(['Abänderungsanträge', 'Dritte Lesung'])
    expect(nationalrat!.facts[0]!.text).toBe('Angenommen: Abänderungsantrag AA-19 von ÖVP und GRÜNE, 35. Sitzung des Nationalrates')
    expect(bundesrat!.facts[0]).toMatchObject({ key: 'beschluss', title: 'Beschluss' })
    // The Einspruch's own item linked between the sentence's two halves.
    expect(bundesrat!.facts[0]!.parts?.map((p) => p.href ?? null)).toEqual([null, 'https://example.test/ebr', null])
    expect(bundesrat!.facts[0]!.parts?.map((p) => p.text).join('')).toBe(bundesrat!.facts[0]!.text)
    // One comparison per step, each exactly its pair; the note on the text changed after the Einspruch over the last only.
    expect(view.parts.map((p) => [p.comparison, p.changedAfterObjection])).toEqual([
      ['ausschuss', false],
      ['nationalrat', true],
      [null, false],
    ])
  })

  it('never names the plenary „Im Plenum"', () => {
    expect(Object.values(PARLIAMENT_PARTS_DE.heading)).not.toContain('Im Plenum')
    expect(JSON.stringify(PARLIAMENT_PARTS_DE)).not.toMatch(/Plenum/)
  })

  // Where the committee published no text, the plenary's step starts at the first text and stands under „Im Nationalrat".
  it('puts a lone plenary text\'s comparison under „Im Nationalrat", and the note there', () => {
    const view = parliamentParts({ ...NONE, bundesratObjection: { date: null, ebr: null, outcome: 'new-decision', decidedAt: null } }, { parliamentTexts: ['plenum'], showDiff: true })
    expect(view.parts.map((p) => [p.key, p.comparison, p.changedAfterObjection])).toEqual([
      ['nationalrat', 'nationalrat', true],
      // The Einspruch's sentence, without a link where its item's number is not known.
      ['bundesrat', null, false],
    ])
    expect(view.parts[1]!.facts[0]!.parts).toBeUndefined()
  })

  // A committee text only: its comparison carries the note.
  it('puts the note over the committee\'s comparison where it is the last', () => {
    const view = parliamentParts({ ...NONE, bundesratObjection: { date: null, ebr: null, outcome: 'new-decision', decidedAt: null } }, { parliamentTexts: ['ausschuss'], showDiff: true })
    expect(view.parts.find((p) => p.key === 'ausschuss')).toMatchObject({ comparison: 'ausschuss', changedAfterObjection: true })
  })

  // The committee's vote after its report; the plenary's stays under „Im Nationalrat" (26.12.2026).
  it('puts the committee\'s vote under „Im Ausschuss", or why it is not known', () => {
    const committeeReport = { label: '258 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVII/I/258' }
    const vote = { infavor: ['ÖVP', 'GRÜNE'], against: ['SPÖ'], passed: true }
    const facts = (committeeVote: ParliamentPartsInput['committeeVote']) =>
      parliamentParts({ ...NONE, committeeReport, committeeVote, vote }, { parliamentTexts: [], showDiff: false }).parts.map((p) => p.facts)
    const shown = facts({ votes: [{ infavor: ['ÖVP', 'SPÖ', 'GRÜNE'], against: [] }], refused: false })
    expect(shown[0]).toEqual([{ key: 'bericht', title: 'Bericht' }, { key: 'abstimmung', title: 'Abstimmung', text: 'alle Klubs dafür.' }])
    expect(shown[1]).toEqual([{ key: 'dritte-lesung', title: 'Dritte Lesung', text: 'ÖVP und GRÜNE dafür, SPÖ dagegen.' }])
    expect(facts({ votes: null, unread: 'contradiction' })[0]![1]).toMatchObject({ key: 'abstimmung', gap: { kind: 'unreadable' } })
    // No vote to tell of: no row, and no sentence of absence.
    expect(facts(null)[0]!.map((f) => f.key)).toEqual(['bericht'])
  })

  // Without a third reading: a treaty's Genehmigung, the vote on a report that refuses a motion (26.12.2026).
  it('puts the Nationalrat\'s one vote under „Im Nationalrat" where it held no third reading', () => {
    const facts = (plenaryDecision: ParliamentPartsInput['plenaryDecision']) =>
      parliamentParts({ ...NONE, plenaryDecision }, { parliamentTexts: [], showDiff: false }).parts.map((p) => [p.key, p.facts])
    const vote = { infavor: ['ÖVP', 'GRÜNE'], against: ['SPÖ'] }
    expect(facts({ kind: 'genehmigung', vote })).toEqual([['nationalrat', [{ key: 'entscheidung', title: 'Genehmigung', text: 'ÖVP und GRÜNE dafür, SPÖ dagegen.' }]]])
    expect(facts({ kind: 'ablehnender-bericht', vote })).toEqual([['nationalrat', [{ key: 'entscheidung', title: 'Abstimmung', text: 'Den ablehnenden Bericht des Ausschusses zur Kenntnis genommen: ÖVP und GRÜNE dafür, SPÖ dagegen.' }]]])
    expect(facts({ kind: 'genehmigung', vote: null })).toMatchObject([['nationalrat', [{ title: 'Genehmigung', gap: { kind: 'unreadable' } }]]])
  })

  // A treaty is not compared (`showDiff` false): its steps keep their facts, without a comparison.
  it('shows no comparison where the page compares none', () => {
    const view = parliamentParts({ ...NONE, vote: { einstimmig: true, passed: true } }, { parliamentTexts: ['ausschuss', 'plenum'], showDiff: false })
    expect(view.parts.map((p) => [p.key, p.comparison])).toEqual([['nationalrat', null]])
    expect(view.parts[0]!.facts).toEqual([{ key: 'dritte-lesung', title: 'Dritte Lesung', text: 'einstimmig.' }])
  })

  it('names the Bundesrat\'s decision and its vote where no Einspruch stands', () => {
    const view = parliamentParts({ ...NONE, bundesratDecisions: [{ kind: 'kein-einspruch', date: '2021-12-16', vote: { infavor: ['ÖVP', 'GRÜNE'], against: ['FPÖ'] } }] }, { parliamentTexts: [], showDiff: false })
    expect(view.parts.map((p) => p.key)).toEqual(['bundesrat'])
    expect(view.parts[0]!.facts[0]!.text).toBe('Kein Einspruch, ÖVP und GRÜNE dafür, FPÖ dagegen.')
  })

  // 1042 d.B. XXVII: the arrival and the committee's article under „Im Ausschuss", each chamber's debate at its step.
  it('places the debates and articles at their steps, and makes a step of them alone (1042 d.B. XXVII)', () => {
    const c = content('XXVII-I-1042')
    const view = parliamentParts({ ...NONE, debates: readDebates(c.phase), articles: assignArticles(c) }, { parliamentTexts: [], showDiff: false })
    expect(view.parts.map((p) => [p.key, p.record.debates.length, p.record.articles.length, p.facts.length])).toEqual([
      ['ausschuss', 0, 2, 0],
      ['nationalrat', 1, 1, 0],
      ['bundesrat', 1, 1, 0],
    ])
    expect(view.unplaced).toBeNull()
  })

  // An article placed at no step closes the record under „Weitere Meldungen".
  it('keeps an unplaced article for „Weitere Meldungen" (530 d.B. XXVIII)', () => {
    const c = content('XXVIII-I-530')
    const view = parliamentParts({ ...NONE, debates: [], articles: assignArticles(c) }, { parliamentTexts: [], showDiff: false })
    expect(view.unplaced?.articles.map((a) => a.date)).toContain('2026-09-29')
  })
})
