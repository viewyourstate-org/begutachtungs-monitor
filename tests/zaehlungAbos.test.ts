import { describe, expect, it } from 'vitest'
import { aboSchluessel } from '../server/utils/zaehlung/abos'
import { abonnentenLautDienst, programmArt } from '../server/utils/zaehlung/bots'
import { ANGABEN_HOECHSTENS, angabeDesTages, erfasse, leererTag, lies, serialisiere, verbinde } from '../server/utils/zaehlung/tag'
import { fasseZusammen } from '../server/utils/zaehlung/zugriffe'

/**
 * The count of feed and calendar fetches per subscription (13.12.2026).
 * What costs the most if it breaks: free text from an address or a user
 * agent reaching the day file or the page, one forged user agent setting
 * the published figure, or the days before the split read as „nothing
 * subscribed". That the routes name the key is held in jointDrafts.test.ts,
 * which executes them.
 */
describe('aboSchluessel', () => {
  it('names the source, and a ministry\'s code only when the route found the ministry', () => {
    expect(aboSchluessel('feed', { quelle: 'bund' })).toBe('feed:bund')
    expect(aboSchluessel('kalender', { quelle: 'bund', ressort: { code: 'bmkös', bekannt: true } })).toBe('kalender:bund/BMKÖS')
    expect(aboSchluessel('feed', { quelle: 'bund', ressort: { code: 'Mustermann', bekannt: false } })).toBe('feed:bund/andere')
    expect(aboSchluessel('feed', { quelle: 'parlament' })).toBe('feed:parlament')
    expect(aboSchluessel('feed', { quelle: 'parlament', art: 'antraege' })).toBe('feed:parlament/antraege')
    expect(aboSchluessel('kalender', { quelle: 't' })).toBe('kalender:t')
  })
})

const UA = {
  feedly: 'Feedly/1.0 (+http://www.feedly.com/fetcher.html; 12 subscribers; like FeedFetcher-Google)',
  inoreader: 'Mozilla/5.0 (compatible; Inoreader/1.0; https://www.inoreader.com; 1 subscriber)',
  newsblur: 'NewsBlur Feed Fetcher - 3 subscribers - https://www.newsblur.com/site/1/x',
  feedbin: 'Feedbin feed-id:1234 - 7 subscribers',
  theoldreader: 'Mozilla/5.0 (compatible; theoldreader.com; 2 subscribers; feed-id=abc)',
}

describe('abonnentenLautDienst', () => {
  it('reads the figure listed services state, and nothing else', () => {
    expect(abonnentenLautDienst(UA.feedly)).toEqual({ dienst: 'feedly', anzahl: 12 })
    expect(abonnentenLautDienst(UA.inoreader)).toEqual({ dienst: 'inoreader', anzahl: 1 })
    expect(abonnentenLautDienst(UA.newsblur)).toEqual({ dienst: 'newsblur', anzahl: 3 })
    expect(abonnentenLautDienst(UA.feedbin)).toEqual({ dienst: 'feedbin', anzahl: 7 })
    expect(abonnentenLautDienst(UA.theoldreader)).toEqual({ dienst: 'theoldreader', anzahl: 2 })
    expect(abonnentenLautDienst('Feedly/1.0 (+http://www.feedly.com/fetcher.html)')).toBeNull()
    expect(abonnentenLautDienst('SomeReader/2.0 (40 subscribers)')).toBeNull()
    expect(abonnentenLautDienst('Mozilla/5.0 (Macintosh) Safari/605.1.15')).toBeNull()
    expect(abonnentenLautDienst(undefined)).toBeNull()
  })

  it('counts every listed service as a program, as the page says, whatever its user agent', () => {
    for (const [dienst, ua] of Object.entries(UA)) expect(programmArt(ua), dienst).not.toBeNull()
    expect(programmArt('NetNewsWire (RSS Reader; https://netnewswire.com/)')).toBeNull()
  })
})

describe('the day aggregate by subscription', () => {
  it('counts a fetch under its subscription, and keeps every statement of a service', () => {
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:t' })
    erfasse(d, { klasse: 'feed', programm: 'sonstige', herkunft: null, abo: 'feed:t', abonnenten: { dienst: 'feedly', anzahl: 4 } })
    erfasse(d, { klasse: 'feed', programm: 'sonstige', herkunft: null, abo: 'feed:t', abonnenten: { dienst: 'feedly', anzahl: 3 } })
    erfasse(d, { klasse: 'kalender', programm: null, herkunft: null, abo: null })
    expect(d.abos).toEqual({ 'feed:t': { aufrufe: 1, bots: 2 } })
    expect(d.abonnenten).toEqual({ 'feed:t@feedly': [4, 3] })
    expect(d.seiten.kalender).toEqual({ aufrufe: 1, bots: 0 })
    expect(lies(serialisiere(d))).toEqual(d)
  })

  it('keeps at most ANGABEN_HOECHSTENS statements a day, across a restart too', () => {
    const a = leererTag('2026-12-14')
    const b = leererTag('2026-12-14')
    for (let i = 0; i < ANGABEN_HOECHSTENS; i++) erfasse(a, { klasse: 'feed', programm: 'sonstige', herkunft: null, abo: 'feed:bund', abonnenten: { dienst: 'feedly', anzahl: 5 } })
    erfasse(b, { klasse: 'feed', programm: 'sonstige', herkunft: null, abo: 'feed:bund', abonnenten: { dienst: 'feedly', anzahl: 6 } })
    expect(verbinde(a, b).abonnenten['feed:bund@feedly']).toHaveLength(ANGABEN_HOECHSTENS)
  })

  it('takes the median, so a forged statement does not set the figure', () => {
    expect(angabeDesTages([])).toBeNull()
    expect(angabeDesTages([12, 12, 9_999_999, 12, 13])).toBe(12)
    expect(angabeDesTages([3, 9])).toBe(3)
  })

  it('reads a day from before the split as not split, also when written back', () => {
    const alt = lies(JSON.stringify({ tag: '2026-12-12', seiten: { feed: { aufrufe: 9, bots: 0 } }, laender: {}, herkunft: {}, stand: null }))!
    expect(alt.abos).toBeNull()
    expect(alt.abonnenten).toEqual({})
    expect(lies(serialisiere(alt))).toEqual(alt)
    expect(verbinde(alt, { ...alt }).abos).toBeNull()
    const neu = leererTag('2026-12-12')
    erfasse(neu, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund' })
    expect(verbinde(alt, neu).abos).toEqual({ 'feed:bund': { aufrufe: 1, bots: 0 } })
    expect(lies(JSON.stringify({ ...neu, abonnenten: { 'feed:bund@feedly': ['viele'] } }))).toBeNull()
    expect(lies(JSON.stringify({ ...neu, abonnenten: { 'feed:bund@feedly': 4 } }))).toBeNull()
  })
})

describe('fasseZusammen by subscription', () => {
  const MINISTERIEN = new Map([['BMJ', 'Bundesministerium für Justiz']])
  const vorher = (t: string) => lies(JSON.stringify({ tag: t, seiten: { feed: { aufrufe: 50, bots: 0 } }, laender: {}, herkunft: {}, stand: null }))!

  it('leaves out the day the split began, and names a ministry where /abonnieren does', () => {
    const begonnen = leererTag('2026-12-13')
    erfasse(begonnen, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund' })
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund/BMJ' })
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund/BMJ' })
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund/BMK' })
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund/andere' })
    erfasse(d, { klasse: 'kalender', programm: 'sonstige', herkunft: null, abo: 'kalender:sbg' })
    const p = fasseZusammen([vorher('2026-12-11'), vorher('2026-12-12'), begonnen, d], new Date('2026-12-14T12:00:00Z'), MINISTERIEN)
    expect(p.nachQuelle.seit).toBe('2026-12-14')
    expect(p.nachQuelle.ministerienLesbar).toBe(true)
    expect(p.nachQuelle.zeilen).toEqual([
      { art: 'feed', quelle: 'bund', teil: 'BMJ', ministerium: 'Bundesministerium für Justiz', aufrufe: 2, bots: 0, abonnenten: null },
      { art: 'feed', quelle: 'bund', teil: 'BMK', ministerium: null, aufrufe: 1, bots: 0, abonnenten: null },
      { art: 'feed', quelle: 'bund', teil: 'andere', ministerium: null, aufrufe: 1, bots: 0, abonnenten: null },
      // Fetched by programs alone: listed, not dropped.
      { art: 'kalender', quelle: 'sbg', teil: null, ministerium: null, aufrufe: 0, bots: 1, abonnenten: null },
    ])
    // The totals run on unbroken.
    expect(p.gesamt.feedKalender).toBe(50 + 1 + 4)
  })

  it('keeps the first split day when counting began with it', () => {
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:w' })
    const p = fasseZusammen([leererTag('2026-12-13'), d], new Date('2026-12-14T12:00:00Z'), MINISTERIEN)
    expect(p.nachQuelle.seit).toBe('2026-12-14')
    expect(p.nachQuelle.zeilen.map((r) => r.quelle)).toEqual(['w'])
  })

  it('sums each service\'s median of its newest day within seven days', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-10', '2026-12-12'].map((t) => leererTag(t))
    days[1]!.abonnenten['feed:bund@newsblur'] = [30] // older than seven days
    days[2]!.abonnenten['feed:bund@feedly'] = [5]
    days[3]!.abonnenten['feed:bund@feedly'] = [7, 7, 9_999_999]
    days[3]!.abonnenten['feed:bund@inoreader'] = [2]
    const p = fasseZusammen(days, new Date('2026-12-14T12:00:00Z'), null)
    expect(p.nachQuelle.ministerienLesbar).toBe(false)
    expect(p.nachQuelle.zeilen).toEqual([{ art: 'feed', quelle: 'bund', teil: null, ministerium: null, aufrufe: 0, bots: 0, abonnenten: 9 }])
  })

  it('has no split before its first full day', () => {
    const p = fasseZusammen([vorher('2026-12-11'), vorher('2026-12-12'), leererTag('2026-12-13')], new Date('2026-12-13T12:00:00Z'), MINISTERIEN)
    expect(p.nachQuelle).toEqual({ seit: null, zeilen: [], ministerienLesbar: true })
  })
})
