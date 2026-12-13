import { describe, expect, it } from 'vitest'
import { aboSchluessel } from '../server/utils/zaehlung/abos'
import { abonnentenLautDienst } from '../server/utils/zaehlung/bots'
import { ABOS_HOECHSTENS, erfasse, leererTag, lies, serialisiere, verbinde } from '../server/utils/zaehlung/tag'
import { fasseZusammen } from '../server/utils/zaehlung/zugriffe'

/**
 * The count of feed and calendar fetches per subscription (13.12.2026).
 * What costs the most if it breaks: free text from an address or a user
 * agent reaching the day file or the page, or the days before the split
 * read as „nothing subscribed".
 */
describe('aboSchluessel', () => {
  it('reads the address as the routes do', () => {
    expect(aboSchluessel('feed', {})).toBe('feed:bund')
    expect(aboSchluessel('kalender', { quelle: 'bund' })).toBe('kalender:bund')
    expect(aboSchluessel('feed', { ressort: 'bmj' })).toBe('feed:bund/BMJ')
    expect(aboSchluessel('kalender', { quelle: 'bund', ressort: 'BMKÖS' })).toBe('kalender:bund/BMKÖS')
    expect(aboSchluessel('feed', { quelle: 'parlament' })).toBe('feed:parlament')
    expect(aboSchluessel('feed', { quelle: 'parlament', art: 'antraege' })).toBe('feed:parlament/antraege')
    expect(aboSchluessel('feed', { quelle: 't' })).toBe('feed:t')
    expect(aboSchluessel('kalender', { quelle: ['sbg', 'w'] })).toBe('kalender:sbg')
    // `?art=` outside Parliament is ignored by the route, so here too.
    expect(aboSchluessel('feed', { quelle: 'w', art: 'antraege' })).toBe('feed:w')
  })

  it('names no key for options no route answers', () => {
    expect(aboSchluessel('feed', { quelle: 'xx' })).toBeNull()
    expect(aboSchluessel('feed', { ressort: 'BM J' })).toBeNull()
    expect(aboSchluessel('feed', { quelle: 't', ressort: 'BMJ' })).toBeNull()
    expect(aboSchluessel('kalender', { quelle: 'parlament' })).toBeNull()
    expect(aboSchluessel('feed', { quelle: 'parlament', art: 'alles' })).toBeNull()
  })
})

describe('abonnentenLautDienst', () => {
  it('reads the figure listed services state, and nothing else', () => {
    expect(abonnentenLautDienst('Feedly/1.0 (+http://www.feedly.com/fetcher.html; 12 subscribers; like FeedFetcher-Google)'))
      .toEqual({ dienst: 'feedly', anzahl: 12 })
    expect(abonnentenLautDienst('Mozilla/5.0 (compatible; Inoreader/1.0; https://www.inoreader.com; 1 subscriber)'))
      .toEqual({ dienst: 'inoreader', anzahl: 1 })
    expect(abonnentenLautDienst('NewsBlur Feed Fetcher - 3 subscribers - https://www.newsblur.com/site/1/x'))
      .toEqual({ dienst: 'newsblur', anzahl: 3 })
    expect(abonnentenLautDienst('Feedly/1.0 (+http://www.feedly.com/fetcher.html)')).toBeNull()
    expect(abonnentenLautDienst('SomeReader/2.0 (40 subscribers)')).toBeNull()
    expect(abonnentenLautDienst('Mozilla/5.0 (Macintosh) Safari/605.1.15')).toBeNull()
    expect(abonnentenLautDienst(undefined)).toBeNull()
  })
})

describe('the day aggregate by subscription', () => {
  it('counts a fetch under its subscription, and a service\'s largest figure of the day', () => {
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:t' })
    erfasse(d, { klasse: 'feed', bot: true, herkunft: null, abo: 'feed:t', abonnenten: { dienst: 'feedly', anzahl: 4 } })
    erfasse(d, { klasse: 'feed', bot: true, herkunft: null, abo: 'feed:t', abonnenten: { dienst: 'feedly', anzahl: 3 } })
    erfasse(d, { klasse: 'kalender', bot: false, herkunft: null, abo: null })
    expect(d.abos).toEqual({ 'feed:t': { aufrufe: 1, bots: 2 } })
    expect(d.abonnenten).toEqual({ 'feed:t@feedly': 4 })
    expect(d.seiten.kalender).toEqual({ aufrufe: 1, bots: 0 })
    expect(lies(serialisiere(d))).toEqual(d)
  })

  it('folds keys past the cap into „<klasse>:andere“', () => {
    const d = leererTag('2026-12-14')
    for (let i = 0; i < ABOS_HOECHSTENS + 3; i++) erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: `feed:bund/B${String.fromCharCode(65 + (i % 26))}${i}` })
    expect(Object.keys(d.abos!)).toHaveLength(ABOS_HOECHSTENS + 1)
    expect(d.abos!['feed:andere']).toEqual({ aufrufe: 3, bots: 0 })
  })

  it('reads a file from before the split as not split, and a day stays so only while neither half was split', () => {
    const alt = JSON.stringify({ tag: '2026-12-12', seiten: { feed: { aufrufe: 9, bots: 0 } }, laender: {}, herkunft: {}, stand: null })
    const d = lies(alt)!
    expect(d.abos).toBeNull()
    expect(d.abonnenten).toEqual({})
    expect(verbinde(d, { ...d }).abos).toBeNull()
    const neu = leererTag('2026-12-12')
    erfasse(neu, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:bund' })
    expect(verbinde(d, neu).abos).toEqual({ 'feed:bund': { aufrufe: 1, bots: 0 } })
    expect(lies(JSON.stringify({ ...neu, abonnenten: { 'feed:bund@feedly': 'viele' } }))).toBeNull()
  })
})

describe('fasseZusammen by subscription', () => {
  const MINISTERIEN = new Map([['BMJ', 'Bundesministerium für Justiz']])

  function vorher(t: string) {
    const d = lies(JSON.stringify({ tag: t, seiten: { feed: { aufrufe: 50, bots: 0 } }, laender: {}, herkunft: {}, stand: null }))!
    return d
  }

  it('leaves out the day the split began, and names only offered ministries', () => {
    const begonnen = leererTag('2026-12-13')
    erfasse(begonnen, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:bund' })
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:bund/BMJ' })
    erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:bund/BMJ' })
    erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:bund/ERFUNDEN' })
    erfasse(d, { klasse: 'kalender', bot: false, herkunft: null, abo: 'kalender:sbg' })
    const p = fasseZusammen([vorher('2026-12-11'), vorher('2026-12-12'), begonnen, d], new Date('2026-12-14T12:00:00Z'), MINISTERIEN)
    expect(p.nachQuelle.seit).toBe('2026-12-14')
    expect(p.nachQuelle.ministerienLesbar).toBe(true)
    expect(p.nachQuelle.zeilen).toEqual([
      { art: 'feed', quelle: 'bund', teil: 'Bundesministerium für Justiz', aufrufe: 2, abonnenten: null },
      { art: 'feed', quelle: 'andere', teil: null, aufrufe: 1, abonnenten: null },
      { art: 'kalender', quelle: 'sbg', teil: null, aufrufe: 1, abonnenten: null },
    ])
    expect(JSON.stringify(p)).not.toContain('ERFUNDEN')
    // The totals run on unbroken.
    expect(p.gesamt.feedKalender).toBe(50 + 1 + 4)
  })

  it('keeps the first split day when counting began with it', () => {
    const erster = leererTag('2026-12-13')
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'feed', bot: false, herkunft: null, abo: 'feed:w' })
    const p = fasseZusammen([erster, d], new Date('2026-12-14T12:00:00Z'))
    expect(p.nachQuelle.seit).toBe('2026-12-14')
    expect(p.nachQuelle.zeilen).toEqual([{ art: 'feed', quelle: 'w', teil: null, aufrufe: 1, abonnenten: null }])
  })

  it('sums each service\'s newest figure of the last seven days, and shows a row with a figure alone', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-10', '2026-12-12'].map((t) => leererTag(t))
    days[1]!.abonnenten['feed:bund@newsblur'] = 30 // older than seven days
    days[2]!.abonnenten['feed:bund@feedly'] = 5
    days[3]!.abonnenten['feed:bund@feedly'] = 7
    days[3]!.abonnenten['feed:bund@inoreader'] = 2
    const p = fasseZusammen(days, new Date('2026-12-14T12:00:00Z'), null)
    expect(p.nachQuelle.ministerienLesbar).toBe(false)
    expect(p.nachQuelle.zeilen).toEqual([{ art: 'feed', quelle: 'bund', teil: null, aufrufe: 0, abonnenten: 9 }])
  })

  it('has no split before its first full day', () => {
    const p = fasseZusammen([vorher('2026-12-11'), vorher('2026-12-12'), leererTag('2026-12-13')], new Date('2026-12-13T12:00:00Z'))
    expect(p.nachQuelle).toEqual({ seit: null, zeilen: [], ministerienLesbar: true })
  })
})
