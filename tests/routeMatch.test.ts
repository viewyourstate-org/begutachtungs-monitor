import { describe, expect, it } from 'vitest'
import { containmentOf, gesetzestextLink, plainLawText, sharedShingles, shinglesOf } from '../server/utils/lawtext/textMatch'
import { matchRoutes, type RouteDraft, type RouteMotion } from '../server/utils/parliament/routeMatch'
import { antragRouteCitation, antragUrl, committeeRouteCitation, draftTookAntragRoute, routeWordDe } from '../shared/utils/antragPath'
import type { AntragPath } from '../shared/types'

/* A text of `n` distinct words from one vocabulary, so two texts share
 * exactly the runs they share by construction. */
const words = (from: number, n: number, tag = 'w'): string => Array.from({ length: n }, (_, i) => `${tag}${from + i}`).join(' ')
const shingles = (text: string) => shinglesOf(plainLawText(text))

const draft = (inr: number, text: string, over: Partial<RouteDraft> = {}): RouteDraft =>
  ({ inr, start: '2026-06-24', deadline: '2026-08-05', shingles: shingles(text), ...over })
const motion = (inr: number, text: string, over: Partial<RouteMotion> = {}): RouteMotion => ({
  route: 'initiativantrag',
  inr,
  citation: `${inr}/A`,
  title: 'Gesetz, Änderung',
  einlangen: '2026-10-15',
  bgblNumber: 'Bundesgesetzblatt I Nr. 106/2026',
  shingles: shingles(text),
  ...over,
})

describe('the wording measure (textMatch)', () => {
  it('reads a Gesetzestext as words, Paragraph signs and numbers', () => {
    expect(plainLawText('<p>§&nbsp;5 Abs.&#160;1 lautet:</p><script>x()</script> „Förderung“ 2026')).toBe('§ 5 abs 1 lautet förderung 2026')
  })
  it('counts shared runs of five words both ways', () => {
    const a = shingles(words(0, 100))
    const b = shingles(words(50, 100))
    expect(sharedShingles(a, b)).toBe(46)
    expect(containmentOf(a, b)).toBeCloseTo(46 / 96)
  })
  it('leaves the formulae out', () => {
    const all = shingles(words(0, 10))
    expect(shinglesOf(words(0, 10), new Set([all[0]!])).length).toBe(all.length - 1)
  })
  it('finds the Gesetzestext as HTML, the motion’s working document too', () => {
    expect(gesetzestextLink([
      { title: 'Erläuterungen', documents: [{ type: 'HTML', link: '/e.html' }] },
      { title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [{ type: 'PDF', link: '/g.pdf' }, { type: 'HTML', link: '/g.html' }] },
    ])).toBe('/g.html')
    expect(gesetzestextLink([{ title: 'Erläuterungen', documents: [{ type: 'HTML', link: '/e.html' }] }])).toBeNull()
  })
})

describe('the motion routes (routeMatch)', () => {
  it('names the motion that carries a draft, with both shares', () => {
    const { paths } = matchRoutes([draft(123, words(0, 400))], [motion(1162, `${words(0, 330)} ${words(1000, 100)}`)])
    expect(paths[123]).toMatchObject({ antrag: { citation: '1162/A', inr: 1162 }, duringFrist: false })
    expect(paths[123]!.draftShare).toBe(0.82)
    expect(paths[123]!.antragShare).toBe(0.77)
    expect(paths[123]!.route).toBeUndefined()
  })
  it('names a committee’s motion as such', () => {
    const { paths } = matchRoutes([draft(129, words(0, 400))], [motion(684, words(0, 300), { route: 'ausschussantrag', citation: '684 d.B.' })])
    expect(paths[129]).toMatchObject({ route: 'ausschussantrag', antrag: { citation: '684 d.B.' } })
  })
  it('keeps a match between the floor and „belegt" as partial only', () => {
    const { paths, partial } = matchRoutes([draft(6, words(0, 1000))], [motion(72, `${words(0, 120)} ${words(5000, 280)}`)])
    expect(paths).toEqual({})
    expect(partial.initiativantrag).toEqual([72])
  })
  it('judges no text too short, and nothing below the floor', () => {
    expect(matchRoutes([draft(1, words(0, 400))], [motion(2, words(0, 40))]).paths).toEqual({})
    expect(matchRoutes([draft(1, words(0, 400))], [motion(2, `${words(0, 50)} ${words(9000, 400)}`)])).toEqual({ paths: {}, partial: { initiativantrag: [], ausschussantrag: [] } })
  })
  it('holds a motion only against drafts whose Begutachtung began before it arrived', () => {
    expect(matchRoutes([draft(1, words(0, 400), { start: '2026-11-01' })], [motion(2, words(0, 400))]).paths).toEqual({})
  })
  it('marks a motion filed while the Frist ran', () => {
    expect(matchRoutes([draft(1, words(0, 400))], [motion(2, words(0, 400), { einlangen: '2026-08-01' })]).paths[1]!.duringFrist).toBe(true)
  })
  it('gives a draft the motion that carries more of it, and a motion its best draft', () => {
    const { paths } = matchRoutes(
      [draft(1, words(0, 400)), draft(2, `${words(0, 300)} ${words(7000, 100)}`)],
      [motion(10, words(0, 300)), motion(11, words(0, 400))],
    )
    expect(paths[1]!.antrag.inr).toBe(11)
    expect(paths[2]).toBeUndefined()
  })
})

describe('the route in words', () => {
  const committee = { antrag: { inr: 684 }, route: 'ausschussantrag' } as unknown as AntragPath
  const antrag = { antrag: { inr: 1162 }, draftShare: 0.83 } as unknown as AntragPath
  it('names the route and links its item', () => {
    expect(routeWordDe(antrag)).toBe('Initiativantrag')
    expect(routeWordDe(committee)).toBe('Ausschussantrag')
    expect(antragUrl('XXVIII', antrag)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/A/1162')
    expect(antragUrl('XXVIII', committee)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/I/684')
  })
  it('keeps the option „als Initiativantrag eingebracht" to Initiativanträge', () => {
    const row = (antragRoute?: 'ausschussantrag') => ({ active: false, chain: { antragCitation: antragRoute ? '684 d.B.' : '1162/A', ...(antragRoute ? { antragRoute } : {}) } })
    expect(antragRouteCitation(row())).toBe('1162/A')
    expect(antragRouteCitation(row('ausschussantrag'))).toBeNull()
    expect(committeeRouteCitation(row('ausschussantrag'))).toBe('684 d.B.')
    expect(committeeRouteCitation(row())).toBeNull()
    expect(draftTookAntragRoute({ active: false, antragPath: { ...committee, draftShare: 0.63 }, enactment: null })).toBe(false)
    expect(draftTookAntragRoute({ active: false, antragPath: antrag, enactment: null })).toBe(true)
  })
})

describe('the weekly calibration alarm (scripts/lib/routeCalibration.ts)', async () => {
  const { calibrationFindings } = await import('../scripts/lib/routeCalibration')
  const report = (over: Record<string, number>) => ({
    gp: 'XXVIII',
    method: { shingle: 5, sketchMod: 1, threshold: 0.25 },
    calibration: { measure: 'containment', truePairs: 109, trueP05: 0.55, trueMedian: 0.83, asymPairs: 103, asymP05: 0, asymRecall: 0.78, noisePairs: 110, noiseP95: 0.01, noiseMax: 0.03, recall: 0.99, falsePositives: 0, ...over },
  })
  it('is silent while the documented pairs clear the threshold and no false pair does', () => {
    expect(calibrationFindings(report({}))).toEqual([])
  })
  it('fires as on 04.12.2026, when one false pair lifted the threshold past every true one', () => {
    const found = calibrationFindings({ ...report({ recall: 0, noiseMax: 0.4533 }), method: { shingle: 5, sketchMod: 1, threshold: 1.36 } })
    expect(found.map((f) => f.title)).toEqual(['nur 0 % der belegten Paare über der Schwelle'])
  })
  it('fires on a false pair over the threshold, and on nothing to calibrate on', () => {
    expect(calibrationFindings(report({ falsePositives: 2 })).map((f) => f.title)).toEqual(['2 falsche Paare über der Schwelle'])
    expect(calibrationFindings(report({ truePairs: 0, recall: 0 })).map((f) => f.title)).toEqual(['keine belegten Paare'])
  })
})
