import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandLaw, LandLawRoute } from '../shared/types'
import type { LandAntragRead } from '../server/utils/laender/antraege/common'
import {
  fillMarks, landOfHost, median, paceMsOf, pickSamples, rawKeyOf, reasonKey, spanOf, tieMotions, uniqueLaws, vbgFiledPdfOf,
} from '../scripts/lib/landAntragFuellung'

/**
 * The pure parts of `corpus/landAntragFuellung.ts` (19.12.2026): the tie of
 * a motion to its law, never by title and never to two; the fill's
 * thresholds as `antragFuellung.ts` counts them; the samples a person reads.
 */
const motion = (id: string, extra: Partial<LandAntragRead> = {}): LandAntragRead => ({
  land: 'bgld', id, number: id, period: 'XXIII. GP', title: `Gesetz ${id}`, date: '2025-03-01', clubs: null,
  state: 'promulgated', stateLabel: '', stateDate: '', committee: null, url: `https://example.invalid/${id}`,
  lgbl: null, textUrl: null, decidedTextUrl: null, ...extra,
})
const law = (number: number, route: LandLawRoute | null, extra: Partial<LandLaw> = {}): LandLaw => ({
  land: 'bgld', nr: `LGBl. Nr. ${number}/2025`, year: 2025, number, typ: 'Landesgesetz', title: 'Gesetz', shortTitle: null,
  date: '2025-06-01', decidedAt: '2025-05-20', url: null, route, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: null, ...extra,
})
const byNumber = { idOfRoute: (r: LandLawRoute) => (r.kind === 'antrag' && r.number ? `m${r.number}` : null) }

describe('tieMotions', () => {
  it('ties by the route, by a key one motion carries, and by the Landesgesetzblatt', () => {
    const motions = [motion('m1'), motion('m2', { joinKeys: ['report:xxiii:77'] }), motion('m3', { lgbl: { number: 3, year: 2025 } })]
    const reader = { ...byNumber, routeKeys: (r: LandLawRoute) => (r.report ? [`report:xxiii:${r.report}`] : []) }
    const { ties, conflicts } = tieMotions(motions, [
      law(1, { kind: 'antrag', number: '1', url: null }),
      law(2, { kind: 'antrag', number: '0999', url: null, report: '77', period: 'XXIII.' }),
      law(3, null),
    ], reader)
    expect(conflicts).toEqual([])
    expect(ties.get('m1')?.map((t) => [t.law.number, t.by])).toEqual([[1, ['route']]])
    expect(ties.get('m2')?.map((t) => [t.law.number, t.by])).toEqual([[2, ['routeKey']]])
    expect(ties.get('m3')?.map((t) => [t.law.number, t.by])).toEqual([[3, ['lgbl']]])
  })

  it('names both signals where they agree', () => {
    const { ties } = tieMotions([motion('m5', { lgbl: { number: 5, year: 2025 } })], [law(5, { kind: 'antrag', number: '5', url: null })], byNumber)
    expect(ties.get('m5')?.[0]?.by).toEqual(['route', 'lgbl'])
  })

  it('ties nothing where the signals name two motions', () => {
    const motions = [motion('m6'), motion('m7', { lgbl: { number: 6, year: 2025 } })]
    const { ties, conflicts } = tieMotions(motions, [law(6, { kind: 'antrag', number: '6', url: null })], byNumber)
    expect(ties.size).toBe(0)
    expect(conflicts.map((c) => c.motions)).toEqual([['m6', 'm7']])
  })

  it('ties nothing by a key two motions carry, nor by a Landesgesetzblatt two motions name', () => {
    const motions = [
      motion('a', { joinKeys: ['k'], lgbl: { number: 8, year: 2025 } }),
      motion('b', { joinKeys: ['k'], lgbl: { number: 8, year: 2025 } }),
    ]
    const { ties, conflicts } = tieMotions(motions, [law(8, { kind: 'antrag', number: null, url: null })], { idOfRoute: () => null, routeKeys: () => ['k'] })
    expect(ties.size).toBe(0)
    expect(conflicts).toEqual([])
  })

  it('never ties by title, and not to a route id no motion read holds', () => {
    const { ties } = tieMotions([motion('m9', { title: 'Gesetz X' })], [law(9, { kind: 'antrag', number: '10', url: null }, { title: 'Gesetz X' })], byNumber)
    expect(ties.size).toBe(0)
  })

  it('hands the law’s dates to the reader, an unknown Beschluss as empty', () => {
    const seen: unknown[] = []
    tieMotions([], [law(1, { kind: 'antrag', number: '1', url: null }, { decidedAt: null })], { idOfRoute: (_r, d) => (seen.push(d), null) })
    expect(seen).toEqual([{ decidedAt: '', date: '2025-06-01' }])
  })
})

describe('uniqueLaws and spanOf', () => {
  it('keeps the first of a Landesgesetzblatt both periods’ answers hold', () => {
    const a = law(1, null, { title: 'first' })
    expect(uniqueLaws([a, law(1, null, { title: 'second' }), law(2, null)]).map((l) => l.title)).toEqual(['first', 'Gesetz'])
  })
  it('places a motion by its day', () => {
    expect(spanOf({ date: '2024-10-24' }, '2024-10-24')).toBe('in')
    expect(spanOf({ date: '2024-10-23' }, '2024-10-24')).toBe('before')
    expect(spanOf({ date: '' }, '2024-10-24')).toBe('undated')
  })
})

describe('the fill', () => {
  it('counts as antragFuellung does: ≥ 1, ≥ 5, at least as many inserted as filed', () => {
    expect(fillMarks({ filed: 2, inserted: 0 })).toEqual({ any: false, five: false, doubled: false })
    expect(fillMarks({ filed: 2, inserted: 2 })).toEqual({ any: true, five: false, doubled: true })
    expect(fillMarks({ filed: 10, inserted: 5 })).toEqual({ any: true, five: true, doubled: false })
    expect(fillMarks({ filed: 0, inserted: 3 }).doubled).toBe(false)
  })
  it('takes the median', () => {
    expect(median([])).toBeNull()
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
  it('picks the most filled first, then the longest with nothing inserted', () => {
    const rows = [
      { id: 'a', filed: 2, inserted: 0 }, { id: 'b', filed: 9, inserted: 0 }, { id: 'c', filed: 4, inserted: 0 },
      { id: 'd', filed: 1, inserted: 7 }, { id: 'e', filed: 3, inserted: 1 }, { id: 'f', filed: 5, inserted: 7 },
      { id: 'g', filed: 1, inserted: 2 }, { id: 'h', filed: 1, inserted: 3 },
    ]
    expect(pickSamples(rows).map((s) => `${s.klass}:${s.row.id}`)).toEqual(['gefüllt:f', 'gefüllt:d', 'gefüllt:h', 'nichts eingefügt:b', 'nichts eingefügt:c'])
    expect(pickSamples([{ filed: 1, inserted: 0 }])).toHaveLength(1)
  })
})

describe('traffic and reasons', () => {
  it('paces Steiermark at ten seconds and every other host at five', () => {
    expect(paceMsOf('pallast2.stmk.gv.at')).toBe(10_000)
    expect(paceMsOf('www.wien.gv.at')).toBe(5_000)
    expect(paceMsOf('data.bka.gv.at')).toBe(5_000)
  })
  it('knows each Land by its hosts', () => {
    expect(landOfHost('ltmobil.bgld-landtag.at')).toBe('bgld')
    expect(landOfHost('www.salzburg.gv.at')).toBe('sbg')
    expect(landOfHost('data.bka.gv.at')).toBeNull()
  })
  it('keys a request by method, address and body', () => {
    const k = rawKeyOf('GET', 'https://x.invalid/a', '')
    expect(k).toMatch(/^[0-9a-f]{32}$/)
    expect(rawKeyOf('get', 'https://x.invalid/a', '')).toBe(k)
    expect(rawKeyOf('POST', 'https://x.invalid/a', 'p=2')).not.toBe(rawKeyOf('POST', 'https://x.invalid/a', 'p=3'))
  })
  it('groups a reason without its numbers, names and addresses', () => {
    expect(reasonKey('In „Initiativantrag 12/2025“ fand der Monitor keinen Gesetzestext')).toBe(reasonKey('In „Initiativantrag 99/2026“ fand der Monitor keinen Gesetzestext'))
    expect(reasonKey('nicht gelesen: https://a.invalid/1.pdf HTTP 404')).toBe('nicht gelesen: <url> HTTP n')
  })
})

describe('vbgFiledPdfOf: Vorarlberg\'s motion text, for the measurement only', () => {
  it('takes the PDF the recorded page links on agi-imc.de under /VLR/', () => {
    const html = readFileSync('tests/fixtures/landtag-antraege/vbg/59CCD809DCD6B751C125875F004C5063.html', 'utf8')
    const url = vbgFiledPdfOf(html)!
    expect(new URL(url).hostname).toBe('agi-imc.de')
    expect(new URL(url).pathname).toMatch(/^\/VLR\/vlr_gov\.nsf\/0\/59CCD809DCD6B751C125875F004C5063\/\$FILE\/.+\.pdf$/)
  })

  it('refuses every other host, path, scheme or port', () => {
    const page = (href: string) => `<a href=javascript:OpenPDF("${href}")>PDF</a>`
    expect(vbgFiledPdfOf(page('https://www.agi-imc.de/VLR/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf(page('https://agi-imc.de/OTHER/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf(page('https://agi-imc.de/VLR/../OTHER/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf(page('http://agi-imc.de/VLR/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf(page('https://agi-imc.de:8443/VLR/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf(page('https://agi-imc.de.example/VLR/a.pdf'))).toBeNull()
    expect(vbgFiledPdfOf('<p>kein PDF</p>')).toBeNull()
  })
})
