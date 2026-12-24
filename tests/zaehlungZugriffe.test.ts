import { describe, expect, it } from 'vitest'
import { HERKUNFT_MINDESTENS, fasseZusammen } from '../server/utils/zaehlung/zugriffe'
import { KLASSEN, KLASSE_VORHER } from '../server/utils/zaehlung/klassen'
import { ANDERE, erfasse, leererTag } from '../server/utils/zaehlung/tag'

const tag = leererTag

/** The day counting began: always left out, so every case puts one in front. */
function start(t: string) {
  const d = tag(t)
  erfasse(d, { klasse: 'ueber', programm: null, herkunft: 'start.example' })
  d.herkunft['start.example'] = HERKUNFT_MINDESTENS
  d.stand = '2099-01-01T00:00:00.000Z'
  return d
}

/** The public summary behind /zugriffe. */
describe('fasseZusammen', () => {
  it('sums the window and the totals, newest day first, hosts ranked without „andere“', () => {
    const d1 = tag('2026-10-28')
    erfasse(d1, { klasse: 'entwurf-bund', programm: null, herkunft: 'a.example' })
    erfasse(d1, { klasse: 'feed', programm: null, herkunft: null })
    erfasse(d1, { klasse: 'start', programm: 'sonstige', herkunft: null })
    const d2 = tag('2026-10-30')
    erfasse(d2, { klasse: 'entwurf-land', land: 'sbg', programm: null, herkunft: 'b.example' })
    erfasse(d2, { klasse: 'frist-kalender', programm: null, herkunft: 'b.example' })
    d2.herkunft[ANDERE] = 9
    // Over the window, b reaches the minimum, a stays one short of it.
    d1.herkunft['a.example'] = HERKUNFT_MINDESTENS - 1
    d1.herkunft['b.example'] = HERKUNFT_MINDESTENS - 2
    d2.stand = '2026-10-30T12:00:00.000Z'
    const s = fasseZusammen([d2, start('2026-10-27'), d1], new Date('2026-10-30T15:00:00Z'), new Map())
    expect(s.seit).toBe('2026-10-28')
    expect(s.gesamt).toEqual({ seiten: 2, feedKalender: 2, bots: 1 })
    expect(s.tage).toEqual([
      { tag: '2026-10-30', seiten: 1, feedKalender: 1, bots: 0 },
      { tag: '2026-10-29', seiten: 0, feedKalender: 0, bots: 0 },
      { tag: '2026-10-28', seiten: 1, feedKalender: 1, bots: 1 },
    ])
    // Every page class, most views first, ties in KLASSEN order; bots never.
    expect(s.nachSeite.map((r) => r.klasse)).toEqual([
      'entwurf-bund', 'entwurf-land', 'start', 'ebene-eu', 'ebene-bund', 'ebene-laender', 'entwuerfe', 'entwuerfe-laender', 'vorlage-bund', 'grundsatzgesetz', 'landesgesetz', 'anliegen', 'anliegen-gegenstand', 'eu-recht', 'eu-vorhaben', 'eu-anliegen', 'eu-initiative', 'eu-vorschlag', 'eu-buergerinitiative', 'wege', 'eu-wege', 'vision', 'vision-luecken', 'vision-aenderungen', 'datenlage', 'genauigkeit', 'zahlen', 'rechtslage', 'daten', 'quellen', 'suche', 'abonnieren', 'workshop', 'so-funktionierts',
      'ueber', 'impressum', 'datenschutz', 'zugriffe', 'feedback', 'sonstige',
    ])
    expect(s.nachSeite.filter((r) => r.aufrufe)).toMatchObject([
      { klasse: 'entwurf-bund', aufrufe: 1 }, { klasse: 'entwurf-land', aufrufe: 1 },
    ])
    expect(s.nachAbo).toEqual([
      { klasse: 'feed', aufrufe: 1 }, { klasse: 'frist-kalender', aufrufe: 1 }, { klasse: 'kalender', aufrufe: 0 },
    ])
    expect(s.herkunft).toEqual([{ host: 'b.example', aufrufe: HERKUNFT_MINDESTENS }])
    expect(s.stand).toBe('2026-10-30T12:00:00.000Z')
  })

  it('counts days stored under a renamed class with the page it is today', () => {
    const before = tag('2026-11-29')
    before.seiten.statistik = { aufrufe: 3, bots: 0 }
    const after = tag('2026-11-30')
    erfasse(after, { klasse: 'zugriffe', programm: null, herkunft: null })
    const s = fasseZusammen([start('2026-11-28'), before, after], new Date('2026-11-30T15:00:00Z'), new Map())
    expect(s.nachSeite.find((r) => r.klasse === 'zugriffe')).toEqual({ klasse: 'zugriffe', aufrufe: 4 })
    // An old key is never a class again: its views would join the renamed page's.
    expect(Object.keys(KLASSE_VORHER).filter((k) => (KLASSEN as readonly string[]).includes(k))).toEqual([])
  })

  it('answers an empty directory with nothing counted', () => {
    const s = fasseZusammen([], new Date('2026-10-30T15:00:00Z'), new Map())
    expect(s).toMatchObject({
      seit: null, gesamt: { seiten: 0, feedKalender: 0, bots: 0 }, tage: [], herkunft: [], stand: null,
    })
    expect([...s.nachSeite, ...s.nachAbo].every((r) => r.aufrufe === 0)).toBe(true)
  })

  it('leaves the day counting began out of every figure', () => {
    const erst = start('2026-10-29')
    const s = fasseZusammen([erst], new Date('2026-10-29T15:00:00Z'), new Map())
    expect(s).toMatchObject({
      seit: null, gesamt: { seiten: 0, feedKalender: 0, bots: 0 }, tage: [], herkunft: [], stand: null,
    })
    const d = tag('2026-10-30')
    erfasse(d, { klasse: 'start', programm: null, herkunft: null })
    const t = fasseZusammen([d, erst], new Date('2026-10-30T15:00:00Z'), new Map())
    expect(t.seit).toBe('2026-10-30')
    expect(t.gesamt.seiten).toBe(1)
    expect(t.tage).toHaveLength(1)
    expect(t.nachSeite.find((r) => r.klasse === 'ueber')!.aufrufe).toBe(0)
    expect(t.herkunft).toEqual([])
  })

  it('keeps „Andere Seiten“ last however many views it has', () => {
    const d = tag('2026-10-30')
    for (let i = 0; i < 3; i++) erfasse(d, { klasse: 'sonstige', programm: null, herkunft: null })
    erfasse(d, { klasse: 'ueber', programm: null, herkunft: null })
    const s = fasseZusammen([start('2026-10-29'), d], new Date('2026-10-30T15:00:00Z'), new Map())
    expect(s.nachSeite[0]).toEqual({ klasse: 'ueber', aufrufe: 1 })
    expect(s.nachSeite.at(-1)).toEqual({ klasse: 'sonstige', aufrufe: 3 })
  })

  it('reaches back to the first counted day, in the per-page sums too, days between as zero', () => {
    const alt = tag('2026-09-01')
    erfasse(alt, { klasse: 'ueber', programm: null, herkunft: null })
    const neu = tag('2026-10-30')
    erfasse(neu, { klasse: 'ueber', programm: null, herkunft: null })
    const s = fasseZusammen([start('2026-08-31'), alt, neu], new Date('2026-10-30T15:00:00Z'), new Map())
    expect(s.gesamt.seiten).toBe(2)
    expect(s.nachSeite.find((r) => r.klasse === 'ueber')).toEqual({ klasse: 'ueber', aufrufe: 2 })
    expect(s.tage).toHaveLength(60)
    expect(s.tage.at(-1)).toEqual({ tag: '2026-09-01', seiten: 1, feedKalender: 0, bots: 0 })
    expect(s.tage.slice(1, -1).every((r) => r.seiten === 0)).toBe(true)
  })

  it('splits the Länder\'s draft pages by Land under their row, adding up to it, readers only', () => {
    const d1 = tag('2026-12-01')
    erfasse(d1, { klasse: 'entwurf-land', land: 't', programm: null, herkunft: null })
    erfasse(d1, { klasse: 'entwurf-land', land: 'w', programm: null, herkunft: null })
    erfasse(d1, { klasse: 'entwurf-land', land: 'w', programm: 'sonstige', herkunft: null })
    const d2 = tag('2026-12-02')
    erfasse(d2, { klasse: 'entwurf-land', land: 't', programm: null, herkunft: null })
    // The first day is left out here too.
    const first = start('2026-11-30')
    erfasse(first, { klasse: 'entwurf-land', land: 'bgld', programm: null, herkunft: null })
    const s = fasseZusammen([first, d1, d2], new Date('2026-12-02T15:00:00Z'), new Map())
    const row = s.nachSeite.find((r) => r.klasse === 'entwurf-land')!
    expect(row.aufrufe).toBe(3)
    // Every Land, most first, ties in LAND_CODES order.
    expect(row.laender).toEqual([
      { land: 't', aufrufe: 2 }, { land: 'w', aufrufe: 1 },
      ...['bgld', 'ktn', 'noe', 'ooe', 'sbg', 'stmk', 'vbg'].map((land) => ({ land, aufrufe: 0 })),
    ])
    expect(row.laender!.reduce((n, l) => n + l.aufrufe, 0)).toBe(row.aufrufe)
    // No other row is split.
    expect(s.nachSeite.filter((r) => r.laender).map((r) => r.klasse)).toEqual(['entwurf-land'])
  })
})
