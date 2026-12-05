import { describe, expect, it } from 'vitest'
import { FLOOR_SHARE, SHARED_PASSAGE, gesetzestextLink, longestSharedPassage, plainLawText, sharedShingles, sharesOf, shingleSequence, shinglesOf, withoutAmendmentFrame } from '../server/utils/lawtext/textMatch'
import { matchRoutes, type RouteDraft, type RouteMotion } from '../server/utils/parliament/routeMatch'
import { antragRouteCitation, motionUrl, committeeRouteCitation, draftTookAntragRoute, routeWordDe } from '../shared/utils/motionPath'
import type { MotionPath } from '../shared/types'
import type { MeAntragReport } from '../scripts/lib/skippedReport'

/* A text of `n` distinct words from one vocabulary, so two texts share
 * exactly the runs they share by construction. */
const words = (from: number, n: number, tag = 'w'): string => Array.from({ length: n }, (_, i) => `${tag}${from + i}`).join(' ')
const shingles = (text: string) => shinglesOf(plainLawText(text))

const draft = (inr: number, text: string, over: Partial<RouteDraft> = {}): RouteDraft =>
  ({ inr, start: '2026-06-24', deadline: '2026-08-05', hasVorlage: false, shingles: shingles(text), shinglesWithFormulae: shingles(text), ...over })
const motion = (inr: number, text: string, over: Partial<RouteMotion> = {}): RouteMotion => ({
  route: 'initiativantrag',
  inr,
  citation: `${inr}/A`,
  title: 'Gesetz, Änderung',
  einlangen: '2026-10-15',
  bgblNumber: 'Bundesgesetzblatt I Nr. 106/2026',
  shingles: shingles(text),
  sequence: shingleSequence(plainLawText(text)),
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
  it('reads the longest passage both texts share, in words', () => {
    expect(longestSharedPassage(shingleSequence(`${words(0, 30)} ${words(500, 70)} x`), shingles(words(500, 200)))).toBe(70)
    expect(longestSharedPassage(shingleSequence(words(0, 30)), shingles(words(100, 30)))).toBe(0)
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

/* The frame of an amendment, as Parliament's HTML reads after
 * `plainLawText`: entities removed, so „geändert" is „ge ndert". The
 * wording is 1020/A and 763/A XXVIII's, the Mineralölsteuergesetz's. */
const MINST = 'das bundesgesetz ber eine verbrauchsteuer auf mineral l kraftstoffe und heizstoffe mineral lsteuergesetz 2022 minstg 2022'
const frameOf = (last: string) =>
  `1020 a xxviii gp initiativantrag gesetzestext arbeitsdokument parldion bundesgesetz mit dem ${MINST.slice(4)} ge ndert wird ` +
  `der nationalrat hat beschlossen nderung des mineral lsteuergesetzes 2022 ${MINST} bgbl nr 630 1994 zuletzt ge ndert durch das bundesgesetz ${last} wird wie folgt ge ndert`

describe('the frame of an amendment (withoutAmendmentFrame)', () => {
  it('cuts the title and the law’s citation, and keeps the instructions', () => {
    expect(withoutAmendmentFrame(`${frameOf('bgbl i nr 12 2026')} 1 dem 63 wird folgender abs 12 angef gt`))
      .toBe('1 dem 63 wird folgender abs 12 angef gt')
  })
  it('cuts the frame of every Artikel of a Sammelnovelle', () => {
    const text = `${frameOf('bgbl i nr 12 2026')} 1 in 2 wird die zahl 5 durch 6 ersetzt ` +
      'artikel 2 nderung des allgemeinen sozialversicherungsgesetzes das allgemeine sozialversicherungsgesetz bgbl nr 189 1955 zuletzt ge ndert durch das bundesgesetz bgbl i nr 77 2025 wird wie folgt ge ndert 1 7 entf llt'
    expect(withoutAmendmentFrame(text)).toBe('1 in 2 wird die zahl 5 durch 6 ersetzt 1 7 entf llt')
  })
  it('cuts the frame of a Novelle of one Artikel, which opens without „Änderung des"', () => {
    const text = 'bundesgesetz mit dem das lebenshaltungs und wohnkosten ausgleichs gesetz ge ndert wird der nationalrat hat beschlossen ' +
      'das lebenshaltungs und wohnkosten ausgleichs gesetz lwa g bgbl i nr 93 2022 zuletzt ge ndert durch das bundesgesetz bgbl i nr 25 2025 wird wie folgt ge ndert 1 1 samt berschrift lautet'
    expect(withoutAmendmentFrame(text)).toBe('1 1 samt berschrift lautet')
  })
  it('cuts a title that ends in „wolle beschließen", as 208/ME XXVII and the motions word it', () => {
    const text = 'entwurf bundesgesetz mit dem das gesundheits und krankenpflegegesetz ge ndert wird gukg novelle 2022 der nationalrat wolle beschlie en ' +
      'das gesundheits und krankenpflegegesetz bgbl i nr 108 1997 zuletzt ge ndert durch das bundesgesetz bgbl i nr xx 2022 wird wie folgt ge ndert 1 in 83 abs 4 wird z 2a eingef gt'
    expect(withoutAmendmentFrame(text)).toBe('1 in 83 abs 4 wird z 2a eingef gt')
  })
  it('cuts nothing from the start of a text whose title it did not cut, a slice of a law', () => {
    const slice = `${words(0, 30)} gesetz bgbl i nr 5 2020 wird wie folgt ge ndert ${words(100, 30)}`
    expect(withoutAmendmentFrame(slice)).toBe(slice)
  })
  it('takes „Abänderung des" and „Veränderung der" for no frame', () => {
    // Beyond the reach of the title, where only a heading can start a frame.
    const text = `${MINST.slice(4)} der nationalrat hat beschlossen ${words(0, 150)} die ab nderung des vertrags bgbl iii nr 3 2020 wird wie folgt ge ndert ${words(500, 20)}`
    expect(withoutAmendmentFrame(text)).toContain('die ab nderung des vertrags bgbl iii nr 3 2020 wird wie folgt ge ndert')
    expect(withoutAmendmentFrame(text.replace('die ab nderung', 'die ver nderung'))).toContain('ver nderung des vertrags')
    // The heading itself still starts one.
    expect(withoutAmendmentFrame(text.replace('die ab nderung', 'artikel 2 nderung'))).not.toContain('nderung des vertrags')
  })
  it('keeps a span that holds an amending instruction: that is what the law says', () => {
    const text = 'artikel 1 nderung des testgesetzes 1 2 lautet die bgbl i nr 1 2020 genannte frist wird wie folgt ge ndert'
    expect(withoutAmendmentFrame(text)).toBe(text)
  })
  it('lets two Novellen to one law that share only the frame share nothing, as 413/A and 38/ME XXVIII did at 0,28', () => {
    const a = shinglesOf(`${frameOf('bgbl i nr 12 2026')} ${words(0, 60, 'a')}`)
    const b = shinglesOf(`${frameOf('bgbl i nr 72 2024')} ${words(0, 60, 'b')}`)
    expect(sharesOf(a, b).aInB).toBeLessThan(FLOOR_SHARE / 10)
    // Without the cut the frame alone carries the pair above the floor.
    const plainShingles = (t: string) => { const w = t.split(' '); return new Set(w.slice(0, -4).map((_, i) => w.slice(i, i + 5).join(' '))) }
    const pa = plainShingles(`${frameOf('bgbl i nr 12 2026')} ${words(0, 60, 'a')}`)
    const pb = plainShingles(`${frameOf('bgbl i nr 72 2024')} ${words(0, 60, 'b')}`)
    expect([...pa].filter((x) => pb.has(x)).length / pa.size).toBeGreaterThan(FLOOR_SHARE)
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
  it('names no route where the share is high but no provision is shared, as for a law passed every year on one template', () => {
    /* The IFI-Beitragsgesetz 2023 against that of 2021 (XXVII): the same
     * sentences, new amounts between them, 0,60 of the shorter text. */
    const chunks = [0, 100, 200, 300, 400]
    const thisYear = chunks.map((c, i) => `${words(c, 40)} ${words(9000 + i * 10, 10, 'neu')}`).join(' ')
    const lastYear = chunks.map((c, i) => `${words(c, 40)} ${words(9000 + i * 10, 10, 'alt')}`).join(' ')
    const { paths, partial } = matchRoutes([draft(287, lastYear)], [motion(2199, thisYear)])
    expect(sharesOf(shingles(thisYear), shingles(lastYear)).aInB).toBeGreaterThan(0.6)
    expect(longestSharedPassage(shingleSequence(thisYear), shingles(lastYear))).toBeLessThan(SHARED_PASSAGE)
    expect(paths).toEqual({})
    expect(partial.initiativantrag).toEqual([2199])
  })
  it('gives the route to the draft that is „belegt", though a template sibling scores higher', () => {
    // Last year's yearly law shares sentences but no passage of 50 words; this year's own draft shares one.
    const chunks = [0, 100, 200, 300, 400]
    const lastYear = chunks.map((c, i) => `${words(c, 40)} ${words(9000 + i * 10, 10, 'alt')}`).join(' ')
    const ownDraft = `${words(0, 60)} ${words(8000, 40)}`
    const thisYear = chunks.map((c, i) => `${words(c, 40)} ${words(9000 + i * 10, 10, 'neu')}`).join(' ')
    const m = motion(30, `${thisYear} ${words(0, 60)}`)
    const scores = [lastYear, ownDraft].map((t) => { const s = sharesOf(m.shingles, shingles(t)); return Math.max(s.aInB, s.bInA) })
    expect(scores[0]).toBeGreaterThan(scores[1]!)
    const { paths, partial } = matchRoutes([draft(1, lastYear), draft(2, ownDraft)], [m])
    expect(Object.keys(paths)).toEqual(['2'])
    expect(partial.initiativantrag).toEqual([])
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
  it('gives a motion that joins two drafts to both, as 2586/A XXVII carries 198 and 200/ME', () => {
    const tierschutz = draft(198, words(0, 400))
    const tiertransport = draft(200, words(5000, 300))
    const { paths, partial } = matchRoutes([tierschutz, tiertransport], [motion(2586, `${words(0, 400)} ${words(5000, 300)}`)])
    expect(paths[198]!.motion.inr).toBe(2586)
    expect(paths[200]!.motion.inr).toBe(2586)
    expect(partial).toEqual({ initiativantrag: [], ausschussantrag: [] })
  })
  it('gives two versions of one text no second route: the draft sent out again shares too much with the first', () => {
    const { paths } = matchRoutes([draft(1, words(0, 400)), draft(2, `${words(0, 380)} ${words(7000, 20)}`)], [motion(10, words(0, 400))])
    expect(Object.keys(paths)).toEqual(['1'])
  })
  it('gives the second draft its route where the first became a Vorlage', () => {
    const { paths } = matchRoutes(
      [draft(1, words(0, 400), { hasVorlage: true }), draft(2, words(5000, 300))],
      [motion(10, `${words(0, 400)} ${words(5000, 300)}`)],
    )
    expect(Object.keys(paths)).toEqual(['2'])
  })
  it('keeps a motion that lost one draft but holds another out of the doubts', () => {
    const { paths, partial } = matchRoutes(
      [draft(1, words(0, 400)), draft(2, words(5000, 300))],
      // 10 carries three quarters of draft 1, 11 all of it.
      [motion(10, `${words(0, 300)} ${words(5000, 300)}`), motion(11, words(0, 400))],
    )
    expect(paths[1]!.motion.inr).toBe(11)
    expect(paths[2]!.motion.inr).toBe(10)
    expect(partial.initiativantrag).toEqual([])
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
    calibration: { measure: 'containment', truePairs: 109, trueP05: 0.55, trueMedian: 0.83, asymPairs: 103, asymP05: 0, asymRecall: 0.78, noisePairs: 110, noiseP95: 0.01, noiseMax: 0.03, recall: 0.99, strongRecall: 0.94, falsePositives: 0, ...over } as MeAntragReport['calibration'],
  })
  it('is silent while the documented pairs reach the floor and „belegt", and no foreign pair reads as a route', () => {
    expect(calibrationFindings(report({}))).toEqual([])
    // GP XXVIII on 05.12.2026: the IFI-Beitragsgesetz 2026 against 2025 at 0,42, a doubt, no alarm.
    expect(calibrationFindings(report({ noiseMax: 0.4188, falsePositives: 3 }))).toEqual([])
  })
  it('does not fire on a sample’s luck, as issue #26 did at 0,0848', () => {
    expect(calibrationFindings(report({ noiseMax: 0.0848 }))).toEqual([])
  })
  it('fires where a foreign pair would read as a route, naming it', () => {
    const r = report({})
    const found = calibrationFindings({ ...r, calibration: { ...r.calibration, falseRoutes: [{ me: '287', rv: '891', score: 0.638, run: 57 }] } })
    expect(found.map((f) => f.title)).toEqual(['ein fremdes Paar als Weg lesbar'])
    expect(found[0]!.text).toContain('287/ME gegen 891 d.B.')
  })
  it('names a foreign pair a person has judged no more, so the issue can close', () => {
    const r = report({})
    const withPair = { ...r, calibration: { ...r.calibration, falseRoutes: [{ me: '287', rv: '891', score: 0.638, run: 57 }] } }
    const judged = [{ gp: 'XXVIII', me: '287', rv: '891', why: 'read 05.12.2026: a shared provision' }]
    expect(calibrationFindings(withPair, judged)).toEqual([])
    expect(calibrationFindings({ ...withPair, gp: 'XXVII' }, judged)).toHaveLength(1)
  })
  it('fires where too few documented pairs reach „belegt"', () => {
    expect(calibrationFindings(report({ strongRecall: 0.5 })).map((f) => f.title)).toEqual(['nur 50 % der belegten Paare „belegt“'])
  })
  it('fires as on 04.12.2026, when the measure found no true pair, and on nothing to calibrate on', () => {
    expect(calibrationFindings(report({ recall: 0 })).map((f) => f.title)).toEqual(['nur 0 % der belegten Paare über dem Boden'])
    expect(calibrationFindings(report({ truePairs: 0, recall: 0 })).map((f) => f.title)).toEqual(['keine belegten Paare'])
  })
})
