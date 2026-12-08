/**
 * The Parlamentskorrespondenz's articles of a record and the step each is
 * placed at (`assignArticles`, 08.12.2026): Parliament's own phase first,
 * then the title, then the day, else unplaced.
 *
 * Fixtures: `tests/fixtures/debatte/` (README).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { articleUrlOf, assignArticles, reduceCorrespondence, type RawCorrespondencePhase } from '../server/utils/parliament/correspondence'

type Content = Parameters<typeof assignArticles>[0]

function content(name: string): NonNullable<Content> {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: NonNullable<Content> }).content
}

const P = 'https://www.parlament.gv.at'

/** A record of the given phases (name, first and last day, articles placed there) and the item's articles. */
function record(phases: [string, string, string, string[]][], articles: [string, string][]): NonNullable<Content> {
  const url = (i: number) => `/aktuelles/pk/jahr_2025/pk${i}#X`
  return {
    correspondence: articles.map(([date, title], i) => ({ additional: false, date, title, url: url(i) })),
    phase: phases.map(([name, from, to, placed]): RawCorrespondencePhase => ({
      name,
      stages: [{ date: from }, { date: to }],
      correspondence: placed.map((t) => ({ title: t, date: from, url: url(articles.findIndex(([, title]) => title === t)) })),
    })),
  }
}

describe('assignArticles', () => {
  // 1042 d.B. XXVII: three placed by Parliament, the arrival by its title.
  it('places each article of 1042 d.B. XXVII at its step', () => {
    expect(assignArticles(content('XXVII-I-1042')).map((a) => [a.date, a.step, a.placedBy])).toEqual([
      ['2021-09-27', 'einlangen-nr', 'monitor'],
      ['2021-10-05', 'ausschuss-nr', 'parlament'],
      ['2021-10-14', 'plenum-nr', 'parlament'],
      ['2021-10-21', 'plenum-br', 'parlament'],
    ])
  })

  // The title can be about another item of the same article; the anchor leads to this one's section.
  it('keeps the title as written and the link with its anchor', () => {
    const br = assignArticles(content('XXVII-I-1042'))[3]!
    expect(br.title).toBe('Bundesrat gibt grünes Licht für umfassende Novelle zum Telekommunikationsgesetz')
    expect(br.url).toBe(`${P}/aktuelles/pk/jahr_2021/pk1169#XXVII_I_01042`)
  })

  // 530 d.B. XXVIII: „Ab Oktober in Kraft" comes after the procedure and names no step.
  it('leaves an article after the procedure unplaced (530 d.B. XXVIII)', () => {
    const last = assignArticles(content('XXVIII-I-530')).at(-1)!
    expect(last.title.startsWith('Ab Oktober in Kraft')).toBe(true)
    expect([last.step, last.placedBy]).toEqual([null, null])
  })

  // The first word that names a step decides, where the record has that step.
  it('places by the first step word of the title', () => {
    const r = record(
      [['Ausschussberatungen NR', '01.01.2025', '10.01.2025', []], ['Plenarberatungen NR', '20.01.2025', '21.01.2025', []], ['Plenarberatungen BR', '30.01.2025', '30.01.2025', []]],
      [
        ['15.03.2025', 'Bundesrat billigt Hilfspaket für Gemeinden'],
        ['15.03.2025', 'Hilfspaket passiert trotz Kritik den Nationalrat und den Bundesrat'],
        ['15.03.2025', 'Volksanwaltschaft zu Gast im Petitionsausschuss'],
        ['15.03.2025', 'VORLAGEN: WIRTSCHAFT'],
      ],
    )
    expect(assignArticles(r).map((a) => [a.step, a.placedBy])).toEqual([
      ['plenum-br', 'monitor'],
      ['plenum-nr', 'monitor'],
      ['ausschuss-nr', 'monitor'],
      // An arrival's title, but the record has no arrival: then the day decides, and it falls in no span.
      [null, null],
    ])
  })

  // „EU-Ausschuss des Bundesrates": the first step word is „Ausschuss", but the committee is the Bundesrat's.
  it('places a title naming the Bundesrat’s committee at the Bundesrat', () => {
    const r = record(
      [['Ausschussberatungen NR', '01.01.2025', '10.01.2025', []], ['Plenarberatungen NR', '20.01.2025', '21.01.2025', []], ['Ausschussberatungen BR', '28.01.2025', '28.01.2025', []], ['Plenarberatungen BR', '30.01.2025', '30.01.2025', []]],
      [
        ['28.01.2025', 'EU-Ausschuss des Bundesrates: Kritik an Lieferkettengesetz'],
        ['15.03.2025', 'Ausschuss des Bundesrats billigt Hilfspaket'],
        ['15.03.2025', 'Finanzausschuss des Nationalrates billigt Hilfspaket'],
      ],
    )
    expect(assignArticles(r).map((a) => a.step)).toEqual(['ausschuss-br', 'plenum-br', 'ausschuss-nr'])
  })

  // A step word whose step the record lacks says nothing; the day decides, where it falls in one span only.
  it('places by the day where it falls in exactly one step', () => {
    const r = record(
      [['Ausschussberatungen NR', '01.01.2025', '10.01.2025', []], ['Plenarberatungen NR', '10.01.2025', '20.01.2025', []]],
      [['05.01.2025', 'Bundesrat: ein Thema'], ['15.01.2025', 'Ein Titel'], ['10.01.2025', 'Ein Titel am Tag zweier Schritte']],
    )
    expect(assignArticles(r).map((a) => a.step)).toEqual(['ausschuss-nr', 'plenum-nr', null])
  })

  // Parliament's placing wins over every rule.
  it('takes Parliament’s phase first', () => {
    const r = record([['Plenarberatungen BR', '01.01.2025', '01.01.2025', ['Nationalrat: ein Titel']]], [['01.06.2025', 'Nationalrat: ein Titel']])
    expect(assignArticles(r).map((a) => [a.step, a.placedBy])).toEqual([['plenum-br', 'parlament']])
  })

  // `additional` is false on every link in the caches; an article is shown whatever it says.
  it('reads no meaning into `additional`', () => {
    const r = { correspondence: [{ additional: true, title: 'Ein Titel', date: '01.01.2025', url: '/aktuelles/pk/jahr_2025/pk1#X' }] }
    expect(assignArticles(r)).toHaveLength(1)
  })

  it('keeps no entry without a link on the Korrespondenz’s path or without a title', () => {
    expect(articleUrlOf('/aktuelles/pk/jahr_2021/pk1022#XXVII_I_01042')).toBe(`${P}/aktuelles/pk/jahr_2021/pk1022#XXVII_I_01042`)
    expect(articleUrlOf('/gegenstand/XXVII/I/1042')).toBeNull()
    expect(articleUrlOf('https://example.org/aktuelles/pk/x')).toBeNull()
    expect(assignArticles({ correspondence: [{ title: '', date: '01.01.2025', url: '/aktuelles/pk/a' }, { title: 'T', date: '01.01.2025', url: 'javascript:x' }] })).toEqual([])
  })

  // The list as the Anliegen's cache keeps it places the same.
  it('places the same from the reduced list', () => {
    const raw = content('XXVIII-I-530')
    const reduced = { correspondence: reduceCorrespondence(raw.correspondence), phase: (raw.phase ?? []).map((p) => ({ ...p, correspondence: reduceCorrespondence(p.correspondence) })) }
    expect(assignArticles(reduced)).toEqual(assignArticles(raw))
  })
})
