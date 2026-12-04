import { describe, expect, it } from 'vitest'
import { gesetzestextLink, plainLawText, sharedShingles, sharesOf, shinglesOf } from '../server/utils/lawtext/textMatch'
import { matchRoutes, type RouteDraft, type RouteMotion } from '../server/utils/parliament/routeMatch'
import { antragRouteCitation, motionUrl, committeeRouteCitation, draftTookAntragRoute, routeWordDe } from '../shared/utils/motionPath'
import type { MotionPath } from '../shared/types'

/* A text of `n` distinct words from one vocabulary, so two texts share
 * exactly the runs they share by construction. */
const words = (from: number, n: number, tag = 'w'): string => Array.from({ length: n }, (_, i) => `${tag}${from + i}`).join(' ')
const shingles = (text: string) => shinglesOf(plainLawText(text))

const draft = (inr: number, text: string, over: Partial<RouteDraft> = {}): RouteDraft =>
  ({ inr, start: '2026-06-24', deadline: '2026-08-05', hasVorlage: false, shingles: shingles(text), ...over })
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
    expect(sharesOf(a, b)).toEqual({ aInB: 46 / 96, bInA: 46 / 96 })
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
    expect(paths[123]).toMatchObject({ motion: { citation: '1162/A', inr: 1162 }, duringFrist: false })
    expect(paths[123]!.draftShare).toBe(0.82)
    expect(paths[123]!.motionShare).toBe(0.77)
    expect(paths[123]!.route).toBeUndefined()
  })
  it('names a committee’s motion as such', () => {
    const { paths } = matchRoutes([draft(129, words(0, 400))], [motion(684, words(0, 300), { route: 'ausschussantrag', citation: '684 d.B.' })])
    expect(paths[129]).toMatchObject({ route: 'ausschussantrag', motion: { citation: '684 d.B.' } })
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
    expect(paths[1]!.motion.inr).toBe(11)
    expect(paths[2]).toBeUndefined()
  })
  it('gives a motion whose best draft became a Vorlage to no draft, not to the next-best one', () => {
    const drafts = [draft(1, words(0, 400), { hasVorlage: true }), draft(2, `${words(0, 260)} ${words(8000, 140)}`)]
    const { paths, partial } = matchRoutes(drafts, [motion(10, words(0, 400))])
    expect(paths).toEqual({})
    expect(partial).toEqual({ initiativantrag: [], ausschussantrag: [] })
    // Without the draft that became a Vorlage, the next-best one would have taken it.
    expect(matchRoutes([drafts[1]!], [motion(10, words(0, 400))]).paths[2]?.motion.inr).toBe(10)
  })
  it('keeps the motion that lost a draft to another as partial, so its law is no law „ohne Begutachtung“', () => {
    const { paths, partial } = matchRoutes(
      [draft(1, words(0, 400))],
      [motion(10, words(0, 300)), motion(11, words(0, 400)), motion(12, words(0, 280), { route: 'ausschussantrag', citation: '12 d.B.' })],
    )
    expect(paths[1]!.motion.inr).toBe(11)
    expect(partial).toEqual({ initiativantrag: [10], ausschussantrag: [12] })
  })
})

describe('the route in words', () => {
  const committee = { motion: { inr: 684 }, route: 'ausschussantrag' } as unknown as MotionPath
  const antrag = { motion: { inr: 1162 }, draftShare: 0.83 } as unknown as MotionPath
  it('names the route and links its item', () => {
    expect(routeWordDe(antrag)).toBe('Initiativantrag')
    expect(routeWordDe(committee)).toBe('Ausschussantrag')
    expect(motionUrl('XXVIII', antrag)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/A/1162')
    expect(motionUrl('XXVIII', committee)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/I/684')
  })
  it('keeps the option „als Initiativantrag eingebracht" to Initiativanträge', () => {
    const row = (motionRoute?: 'ausschussantrag') => ({ active: false, chain: { motionCitation: motionRoute ? '684 d.B.' : '1162/A', ...(motionRoute ? { motionRoute } : {}) } })
    expect(antragRouteCitation(row())).toBe('1162/A')
    expect(antragRouteCitation(row('ausschussantrag'))).toBeNull()
    expect(committeeRouteCitation(row('ausschussantrag'))).toBe('684 d.B.')
    expect(committeeRouteCitation(row())).toBeNull()
    expect(draftTookAntragRoute({ active: false, motionPath: { ...committee, draftShare: 0.63 }, enactment: null })).toBe(false)
    expect(draftTookAntragRoute({ active: false, motionPath: antrag, enactment: null })).toBe(true)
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
    expect(found.map((f) => f.title)).toEqual(['nur 0 % der belegten Paare über der Schwelle', 'Schwelle 1.36 über dem Boden 0.25'])
  })
  it('fires where false pairs lift the threshold above the server’s floor, and on nothing to calibrate on', () => {
    const lifted = { ...report({ noiseMax: 0.15 }), method: { shingle: 5, sketchMod: 1, threshold: 0.45 } }
    expect(calibrationFindings(lifted).map((f) => f.title)).toEqual(['Schwelle 0.45 über dem Boden 0.25'])
    expect(calibrationFindings(report({ truePairs: 0, recall: 0 })).map((f) => f.title)).toEqual(['keine belegten Paare'])
  })
})
