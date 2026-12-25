import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalisedPath } from '../server/utils/http/rateLimit'
import { programmArt } from '../server/utils/zaehlung/bots'
import { herkunftHost, siteHosts } from '../server/utils/zaehlung/herkunft'
import { klassifiziere } from '../server/utils/zaehlung/klassen'
import { createZaehlung, ladeAlleTage, ladeTag, zaehlVerzeichnis } from '../server/utils/zaehlung/speicher'
import {
  ANDERE,
  HERKUNFT_HOECHSTENS,
  erfasse,
  leererTag,
  lies,
  serialisiere,
  verbinde,
  type Tagesstand,
} from '../server/utils/zaehlung/tag'

/**
 * The page-view count. What costs the most if
 * it breaks: something personal reaching the file — a referrer's path, an
 * IP-literal host — or the prewarm's pages inflating the count. The second
 * is the plugin's job and is checked on a production build; these hold the
 * pure rules under it.
 */
const HTML = 'text/html;charset=utf-8'

function k(path: string, contentType: string | null = HTML) {
  return klassifiziere(normalisedPath(path), contentType)
}

describe('klassifiziere', () => {
  it('names every page of app/pages and server/routes', () => {
    expect(k('/')).toEqual({ klasse: 'start' })
    // The levels' own pages, a class each (10.12.2026).
    expect(k('/eu')).toEqual({ klasse: 'ebene-eu' })
    expect(k('/bund')).toEqual({ klasse: 'ebene-bund' })
    expect(k('/bund/?status=open')).toEqual({ klasse: 'ebene-bund' })
    expect(k('/laender')).toEqual({ klasse: 'ebene-laender' })
    // The Bund's list keeps the key of the list it was at `/entwuerfe` (10.12.2026).
    expect(k('/bund/entwuerfe')).toEqual({ klasse: 'entwuerfe' })
    expect(k('/bund/entwuerfe/?status=open')).toEqual({ klasse: 'entwuerfe' })
    // The Länder's list and each Land's, one class without a Land code.
    expect(k('/laender/alle')).toEqual({ klasse: 'entwuerfe-laender' })
    expect(k('/laender/salzburg')).toEqual({ klasse: 'entwuerfe-laender' })
    expect(k('/laender/Wien/?art=gesetz')).toEqual({ klasse: 'entwuerfe-laender' })
    expect(k('/bund/entwuerfe/XXVIII/88')).toEqual({ klasse: 'entwurf-bund' })
    expect(k('/bund/entwuerfe/BEGUT_COO_2026_100_2_1234567')).toEqual({ klasse: 'entwurf-bund' })
    expect(k('/wege')).toEqual({ klasse: 'wege' })
    // The EU's ways, a page of their own from 16.11.2026 to 10.12.2026; now a 301, never counted, and no longer its class.
    expect(k('/eu-recht/wege')?.klasse).not.toBe('eu-wege')
    expect(k('/vision')).toEqual({ klasse: 'vision' })
    expect(k('/vision/luecken')).toEqual({ klasse: 'vision-luecken' })
    expect(k('/vision/aenderungen')).toEqual({ klasse: 'vision-aenderungen' })
    // A 301 since 23.12.2026; its class stays for the days before.
    expect(k('/datenlage')?.klasse).not.toBe('datenlage')
    expect(k('/genauigkeit')).toEqual({ klasse: 'genauigkeit' })
    expect(k('/zahlen')).toEqual({ klasse: 'zahlen' })
    expect(k('/quellen')).toEqual({ klasse: 'quellen' })
    // The path alone: the search term never reaches the count.
    expect(k('/suche')).toEqual({ klasse: 'suche' })
    expect(k('/abonnieren')).toEqual({ klasse: 'abonnieren' })
    expect(k('/workshop')).toEqual({ klasse: 'workshop' })
    expect(k('/workshop.ics', 'text/calendar;charset=utf-8')).toBeNull()
    expect(k('/ueber')).toEqual({ klasse: 'ueber' })
    expect(k('/impressum')).toEqual({ klasse: 'impressum' })
    expect(k('/datenschutz')).toEqual({ klasse: 'datenschutz' })
    expect(k('/zugriffe')).toEqual({ klasse: 'zugriffe' })
    expect(k('/feedback')).toEqual({ klasse: 'feedback' })
    // „EU-Recht in Österreich“ keeps its address and its key, with every act's
    // page; the Commission's windows on `/eu/vorhaben` are a page of their own (10.12.2026).
    expect(k('/eu-recht')).toEqual({ klasse: 'eu-recht' })
    expect(k('/eu/vorhaben')).toEqual({ klasse: 'eu-vorhaben' })
    expect(k('/eu/richtlinien/2024/1069')).toEqual({ klasse: 'eu-recht' })
    expect(k('/eu/anliegen')).toEqual({ klasse: 'eu-anliegen' })
    expect(k('/eu/initiativen/18953')).toEqual({ klasse: 'eu-initiative' })
    expect(k('/eu/vorschlaege/2026/780')).toEqual({ klasse: 'eu-vorschlag' })
    expect(k('/eu/buergerinitiativen/2022/2')).toEqual({ klasse: 'eu-buergerinitiative' })
    expect(k('/feed.xml', 'application/rss+xml')).toEqual({ klasse: 'feed' })
    expect(k('/kalender.ics', 'text/calendar')).toEqual({ klasse: 'kalender' })
    expect(k('/bund/entwuerfe/XXVIII/88/frist.ics', 'text/calendar')).toEqual({ klasse: 'frist-kalender' })
    expect(k('/laender/salzburg/entwuerfe/2026001/frist.ics', 'text/calendar')).toEqual({ klasse: 'frist-kalender' })
    expect(k('/bund/entwuerfe/BEGUT_X/frist.ics', 'text/calendar')).toEqual({ klasse: 'frist-kalender' })
  })

  it('names no page class for the old list addresses, which answer a 301 that is never counted (10.12.2026)', () => {
    // Only the page a 301 lands on is counted; an HTML answer here would be a page the router lost.
    for (const path of ['/entwuerfe', '/anliegen']) {
      expect(k(path, null), path).toBeNull()
      expect(k(path), path).toEqual({ klasse: 'sonstige' })
    }
  })

  it('names no page class for a former address of one page, which answers a 301 too (25.12.2026)', () => {
    for (const path of ['/entwuerfe/XXVIII/88', '/entwuerfe/XXVIII/vorlage/589', '/entwuerfe/wien/2026012', '/entwuerfe/tirol/lgbl/2024/3', '/bundesrecht/2026/5', '/anliegen/XXVIII/petition/21', '/eu-recht/richtlinie/2024/1069', '/eu-recht/initiative/18953']) {
      expect(k(path, null), path).toBeNull()
      expect(k(path), path).toEqual({ klasse: 'sonstige' })
    }
  })

  it('counts every item page /bund/<kind>/<gp>/<nr> as vorlage-bund, whatever the kind', () => {
    expect(k('/bund/vorlagen/XXVIII/589')).toEqual({ klasse: 'vorlage-bund' })
    expect(k('/bund/antraege/XXVIII/372')).toEqual({ klasse: 'vorlage-bund' })
    expect(k('/bund/ausschussantraege/XXVIII/14')).toEqual({ klasse: 'vorlage-bund' })
    expect(k('/bund/staatsvertraege/XXVIII/119')).toEqual({ klasse: 'vorlage-bund' })
    expect(k('/bund/bundesratsantraege/XXVIII/3')).toEqual({ klasse: 'vorlage-bund' })
    expect(k('/bund/Vorlagen/XXVIII/589/')).toEqual({ klasse: 'vorlage-bund' })
    // A Landtag motion counts here since 19.12.2026, when its address too read „…/antrag/<nr>“.
    expect(k('/laender/steiermark/antraege/xix-1784-1')).toEqual({ klasse: 'vorlage-bund' })
    // A word or a depth the router does not know is no page of a class.
    expect(k('/bund/vorlage/XXVIII/589')).toEqual({ klasse: 'sonstige' })
    expect(k('/bund/entwuerfe/XXVIII/me/88')).toEqual({ klasse: 'sonstige' })
    expect(k('/bund/vorlagen/XXVIII')).toEqual({ klasse: 'sonstige' })
    expect(k('/bund/entwuerfe/XXVIII/88/frist.ics', 'text/calendar')).toEqual({ klasse: 'frist-kalender' })
  })

  it('counts a Grundsatzgesetz\'s page and a Landesgesetz\'s page each under a class of its own (11.12.2026)', () => {
    expect(k('/bund/gesetze/2026/5')).toEqual({ klasse: 'grundsatzgesetz' })
    expect(k('/bund/gesetze/2026/5/')).toEqual({ klasse: 'grundsatzgesetz' })
    expect(k('/laender/salzburg/gesetze/2026/57')).toEqual({ klasse: 'landesgesetz' })
    expect(k('/laender/Tirol/Gesetze/2024/3')).toEqual({ klasse: 'landesgesetz' })
    // Another depth, or a slug that names no Land, stays where it was.
    expect(k('/bund/gesetze/2026')).toEqual({ klasse: 'sonstige' })
    expect(k('/laender/nirgendwo/gesetze/2026/57')).toEqual({ klasse: 'sonstige' })
  })

  it('counts the list of Anliegen as anliegen, and every item page as anliegen-gegenstand, whatever the kind', () => {
    expect(k('/bund/anliegen')).toEqual({ klasse: 'anliegen' })
    expect(k('/bund/anliegen/?art=petition')).toEqual({ klasse: 'anliegen' })
    expect(k('/bund/petitionen/XXVIII/21')).toEqual({ klasse: 'anliegen-gegenstand' })
    expect(k('/bund/buergerinitiativen/XXVIII/5')).toEqual({ klasse: 'anliegen-gegenstand' })
    expect(k('/bund/volksbegehren/XXVIII/98')).toEqual({ klasse: 'anliegen-gegenstand' })
    expect(k('/bund/bundesratspetitionen/56')).toEqual({ klasse: 'anliegen-gegenstand' })
    expect(k('/bund/Petitionen/XXVIII/21/')).toEqual({ klasse: 'anliegen-gegenstand' })
    // A kind the router does not know, or a path of another depth, stays where it was.
    expect(k('/bund/anliegen/XXVIII/98')).toEqual({ klasse: 'sonstige' })
    expect(k('/bund/petitionen/XXVIII')).toEqual({ klasse: 'sonstige' })
    expect(k('/bund/bundesratspetitionen/BR/56')).toEqual({ klasse: 'sonstige' })
    expect(k('/api/anliegen?gp=XXVIII')).toBeNull()
  })

  it('gives each of the nine Länder its code', () => {
    expect(k('/laender/burgenland/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'bgld' })
    expect(k('/laender/kaernten/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'ktn' })
    expect(k('/laender/niederoesterreich/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'noe' })
    expect(k('/laender/oberoesterreich/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'ooe' })
    expect(k('/laender/salzburg/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'sbg' })
    expect(k('/laender/steiermark/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'stmk' })
    expect(k('/laender/tirol/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 't' })
    expect(k('/laender/vorarlberg/entwuerfe/12')).toEqual({ klasse: 'entwurf-land', land: 'vbg' })
    expect(k('/laender/Wien/entwuerfe/12/')).toEqual({ klasse: 'entwurf-land', land: 'w' })
  })

  it('counts nothing that is not a page', () => {
    for (const path of [
      '/api/drafts',
      '/api/zugriffe',
      '/api',
      '/_nuxt/entry.abc123.js',
      '/__nuxt_error?statusCode=404',
      '/_ipx/w_200/og.png',
      '/fonts/SourceSerif4-Semibold.woff2',
      '/favicon.ico',
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/robots.txt',
      '/og.png',
      '/sitemap.xml',
      '/entwuerfe/_payload.json',
      '/irgendwas.css',
    ]) expect(k(path), path).toBeNull()
  })

  it('counts another address only when it answered with HTML', () => {
    expect(k('/neue-seite')).toEqual({ klasse: 'sonstige' })
    expect(k('/neue-seite', 'application/json')).toBeNull()
    expect(k('/neue-seite', null)).toBeNull()
  })
})

describe('programmArt', () => {
  it('knows crawlers, previews, scripts and monitors', () => {
    for (const ua of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (compatible; Yahoo! Slurp; http://help.yahoo.com/help/us/ysearch/slurp)',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'WhatsApp/2.23.20.0',
      'Mastodon/4.3.0 (http.rb/5.2.0; +https://chaos.social/)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36',
      'python-requests/2.31.0',
      'curl/8.4.0',
      'Wget/1.21.4',
      'Go-http-client/2.0',
      'Feedly/1.0 (+http://www.feedly.com/fetcher.html; 3 subscribers)',
      'Mozilla/5.0 (compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)',
      'Chrome-Lighthouse',
      '',
    ]) expect(programmArt(ua), ua).not.toBeNull()
    expect(programmArt(undefined)).not.toBeNull()
  })

  it('leaves browsers and calendar apps alone', () => {
    for (const ua of [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      'iOS/18.0 (22A3354) dataaccessd/1.0',
    ]) expect(programmArt(ua), ua).toBeNull()
  })
})

describe('herkunftHost', () => {
  const SITE = siteHosts('https://begutachtungs-monitor.at')

  it('keeps the host and nothing else', () => {
    expect(herkunftHost('https://www.parlament.gv.at/x?y=1#z', SITE)).toBe('www.parlament.gv.at')
    expect(herkunftHost('https://WWW.Google.AT:8443/search?q=geheim', SITE)).toBe('www.google.at')
    expect(herkunftHost('http://example.org./pfad', SITE)).toBe('example.org')
    expect(herkunftHost('https://xn--mnchen-3ya.de/', SITE)).toBe('xn--mnchen-3ya.de')
  })

  it('drops this site, local hosts, IP literals and other schemes', () => {
    expect(herkunftHost('https://begutachtungs-monitor.at/entwuerfe', SITE)).toBeNull()
    expect(herkunftHost('https://www.begutachtungs-monitor.at/', SITE)).toBeNull()
    expect(herkunftHost('http://localhost:3000/', SITE)).toBeNull()
    expect(herkunftHost('http://127.0.0.1:3000/', SITE)).toBeNull()
    expect(herkunftHost('http://192.168.1.20/', SITE)).toBeNull()
    expect(herkunftHost('http://[2001:db8::1]/', SITE)).toBeNull()
    expect(herkunftHost('android-app://com.google.android.gm/', SITE)).toBeNull()
    expect(herkunftHost('file:///home/x.html', SITE)).toBeNull()
  })

  it('knows the site by its configured address, so a move needs no change', () => {
    expect(herkunftHost('https://viewyourstate.org/at/entwuerfe', siteHosts('https://viewyourstate.org/at'))).toBeNull()
    expect(herkunftHost('https://www.viewyourstate.org/', siteHosts('https://viewyourstate.org/at'))).toBeNull()
    expect(herkunftHost('https://viewyourstate.org/', siteHosts('https://www.viewyourstate.org'))).toBeNull()
    expect(herkunftHost('https://viewyourstate.org/', siteHosts('https://viewyourstate.org./at'))).toBeNull()
  })

  it('knows the hosts the site had before, which a tab opened before the move still names (25.12.2026)', () => {
    const moved = siteHosts('https://neu.example', 'alt.example, noch-aelter.example')
    for (const host of ['neu.example', 'www.neu.example', 'alt.example', 'www.alt.example', 'noch-aelter.example']) {
      expect(herkunftHost(`https://${host}/`, moved), host).toBeNull()
    }
    expect(herkunftHost('https://nicht-alt.example/', moved)).toBe('nicht-alt.example')
    expect(herkunftHost('https://alt.example/', siteHosts('https://neu.example', ''))).toBe('alt.example')
  })

  it('still counts when the configured address is unreadable', () => {
    expect([...siteHosts('viewyourstate.org/at')]).toEqual([])
    expect([...siteHosts('')]).toEqual([])
    expect(herkunftHost('http://localhost:3000/', siteHosts(''))).toBeNull()
    expect(herkunftHost('https://www.parlament.gv.at/', siteHosts(''))).toBe('www.parlament.gv.at')
  })

  it('drops what is not a URL, and over-long names', () => {
    expect(herkunftHost(undefined, SITE)).toBeNull()
    expect(herkunftHost('', SITE)).toBeNull()
    expect(herkunftHost('nicht eine url', SITE)).toBeNull()
    expect(herkunftHost('https://', SITE)).toBeNull()
    expect(herkunftHost(`https://${'a'.repeat(95)}.example/`, SITE)).toBeNull()
  })
})

function tag(t = '2026-10-30'): Tagesstand {
  return leererTag(t)
}

describe('the day aggregate', () => {
  it('counts readers and bots apart, Länder twice, referrers for readers only', () => {
    const d = tag()
    erfasse(d, { klasse: 'entwurf-land', land: 'sbg', programm: null, herkunft: 'www.parlament.gv.at' })
    erfasse(d, { klasse: 'entwurf-land', land: 'sbg', programm: 'sonstige', herkunft: 'www.parlament.gv.at' })
    erfasse(d, { klasse: 'start', programm: null, herkunft: null })
    expect(d.seiten).toEqual({ 'entwurf-land': { aufrufe: 1, bots: 1 }, start: { aufrufe: 1, bots: 0 } })
    expect(d.laender).toEqual({ sbg: { aufrufe: 1, bots: 1 } })
    expect(d.herkunft).toEqual({ 'www.parlament.gv.at': 1 })
  })

  it('folds hosts past the cap into „andere“', () => {
    const d = tag()
    for (let i = 0; i < HERKUNFT_HOECHSTENS + 5; i++) erfasse(d, { klasse: 'start', programm: null, herkunft: `h${i}.example` })
    erfasse(d, { klasse: 'start', programm: null, herkunft: 'h0.example' })
    expect(Object.keys(d.herkunft)).toHaveLength(HERKUNFT_HOECHSTENS + 1)
    expect(d.herkunft[ANDERE]).toBe(5)
    expect(d.herkunft['h0.example']).toBe(2)
  })

  it('merges two aggregates of a day, the cap over the sum, the larger hosts kept', () => {
    const a = tag()
    const b = tag()
    for (let i = 0; i < HERKUNFT_HOECHSTENS; i++) erfasse(a, { klasse: 'start', programm: null, herkunft: `a${i}.example` })
    erfasse(a, { klasse: 'entwurf-land', land: 'w', programm: null, herkunft: null })
    erfasse(b, { klasse: 'entwurf-land', land: 'w', programm: 'sonstige', herkunft: null })
    for (let i = 0; i < 3; i++) erfasse(b, { klasse: 'feed', programm: null, herkunft: 'gross.example' })
    a.stand = '2026-10-30T10:00:00.000Z'
    b.stand = '2026-10-30T11:00:00.000Z'
    const m = verbinde(a, b)
    expect(m.seiten.start).toEqual({ aufrufe: HERKUNFT_HOECHSTENS, bots: 0 })
    expect(m.seiten['entwurf-land']).toEqual({ aufrufe: 1, bots: 1 })
    expect(m.seiten.feed).toEqual({ aufrufe: 3, bots: 0 })
    expect(m.laender.w).toEqual({ aufrufe: 1, bots: 1 })
    expect(Object.keys(m.herkunft)).toHaveLength(HERKUNFT_HOECHSTENS + 1)
    expect(m.herkunft['gross.example']).toBe(3)
    expect(m.herkunft[ANDERE]).toBe(1)
    expect(m.stand).toBe('2026-10-30T11:00:00.000Z')
    // Pure: neither input changed.
    expect(a.seiten.feed).toBeUndefined()
  })

  it('counts a host named like an Object.prototype key as a host, and keeps the file readable', () => {
    // `http://constructor/` passes herkunftHost; a plain-object lookup read
    // Object's own constructor and stored a string the file reader refuses.
    expect(herkunftHost('http://constructor/', siteHosts('https://begutachtungs-monitor.at'))).toBe('constructor')
    const d = tag()
    erfasse(d, { klasse: 'start', programm: null, herkunft: 'constructor' })
    erfasse(d, { klasse: 'start', programm: null, herkunft: 'constructor' })
    expect(d.herkunft.constructor).toBe(2)
    expect(lies(serialisiere(d))).toEqual(d)
    expect(verbinde(d, tag()).herkunft.constructor).toBe(2)
  })

  it('round-trips through its file form, and refuses a corrupt one', () => {
    const d = tag()
    erfasse(d, { klasse: 'entwurf-bund', programm: null, herkunft: 'derstandard.at' })
    erfasse(d, { klasse: 'entwurf-land', land: 't', programm: 'sonstige', herkunft: null })
    d.stand = '2026-10-30T12:05:00.000Z'
    expect(lies(serialisiere(d))).toEqual(d)
    expect(lies('{')).toBeNull()
    expect(lies('[]')).toBeNull()
    expect(lies(JSON.stringify({ ...d, tag: '30.10.2026' }))).toBeNull()
    expect(lies(JSON.stringify({ ...d, seiten: { start: { aufrufe: -1, bots: 0 } } }))).toBeNull()
    expect(lies(JSON.stringify({ ...d, herkunft: { x: 'viele' } }))).toBeNull()
  })
})

describe('the store', () => {
  it('resolves its directory like the last-good store', () => {
    expect(zaehlVerzeichnis({ BM_STATE_DIR: '/x' }, '/app')).toBe('/x/zaehlung')
    expect(zaehlVerzeichnis({ STATE_DIRECTORY: '/var/lib/bm:/var/lib/bm/reports' }, '/app')).toBe('/var/lib/bm/zaehlung')
    expect(zaehlVerzeichnis({}, '/app')).toBe('/app/.data/zaehlung')
  })

  it('adds to the file a previous process left, and writes whole files only', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bm-zaehlung-'))
    const at = new Date('2026-10-30T09:00:00Z')
    const first = createZaehlung(dir, { now: () => at })
    first.erfasse({ klasse: 'start', programm: null, herkunft: 'www.parlament.gv.at' })
    first.erfasse({ klasse: 'start', programm: 'sonstige', herkunft: null })
    await first.schreibe()

    // A restart: the new process finds the file and counts on top of it.
    const second = createZaehlung(dir, { now: () => at })
    second.erfasse({ klasse: 'start', programm: null, herkunft: 'www.parlament.gv.at' })
    await second.schreibe()
    // A second write of the same counts must not add them twice.
    second.erfasse({ klasse: 'ueber', programm: null, herkunft: null })
    await second.schreibe()

    const stored = await ladeTag(dir, '2026-10-30')
    expect(stored?.seiten).toEqual({ start: { aufrufe: 2, bots: 1 }, ueber: { aufrufe: 1, bots: 0 } })
    expect(stored?.herkunft).toEqual({ 'www.parlament.gv.at': 2 })
    expect(stored?.stand).toBe(at.toISOString())
    expect((await readdir(dir)).filter((f) => f.endsWith('.tmp'))).toEqual([])
  })

  it('writes the old day when the day changes, and starts the new one empty', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bm-zaehlung-'))
    let at = new Date('2026-10-30T23:59:00Z')
    const z = createZaehlung(dir, { now: () => at })
    z.erfasse({ klasse: 'start', programm: null, herkunft: null })
    at = new Date('2026-10-31T00:01:00Z')
    z.erfasse({ klasse: 'feed', programm: null, herkunft: null })
    await z.schreibe()
    expect((await ladeTag(dir, '2026-10-30'))?.seiten).toEqual({ start: { aufrufe: 1, bots: 0 } })
    expect((await ladeTag(dir, '2026-10-31'))?.seiten).toEqual({ feed: { aufrufe: 1, bots: 0 } })
  })

  it('skips corrupt and foreign files when reading all days', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bm-zaehlung-'))
    const z = createZaehlung(dir, { now: () => new Date('2026-10-29T08:00:00Z') })
    z.erfasse({ klasse: 'start', programm: null, herkunft: null })
    await z.schreibe()
    await writeFile(join(dir, '2026-10-30.json'), '{ kaputt')
    await writeFile(join(dir, 'notizen.json'), '{}')
    await writeFile(join(dir, '2026-10-31.json'), JSON.stringify(leererTag('2026-10-01')))
    const days = await ladeAlleTage(dir)
    expect(days.map((d) => d.tag)).toEqual(['2026-10-29'])
    expect(JSON.parse(await readFile(join(dir, '2026-10-29.json'), 'utf8')).tag).toBe('2026-10-29')
  })
})
