import { describe, expect, it } from 'vitest'
import { programmArt } from '../server/utils/zaehlung/bots'
import { erfasse, leererTag, lies, serialisiere, verbinde } from '../server/utils/zaehlung/tag'
import { fasseZusammen } from '../server/utils/zaehlung/zugriffe'
import { PROGRAMM_ANBIETER_DE, PROGRAMM_ARTEN, programmNameDe, type ProgrammSchluessel } from '../shared/utils/programme'

/**
 * The count of program requests by kind of program (15.12.2026). What costs
 * the most if it breaks: a reader's browser moved into the program column,
 * text from a user agent reaching the day file, or the days before the
 * split read as „no program came".
 */
describe('programmArt', () => {
  it('names the kind, and the provider where one is named', () => {
    for (const [ua, key] of [
      ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'suchmaschine/google'],
      ['Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'suchmaschine/bing'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)', 'suchmaschine/apple'],
      ['Mozilla/5.0 (compatible; Yahoo! Slurp; http://help.yahoo.com/help/us/ysearch/slurp)', 'suchmaschine/yahoo'],
      ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'ki-crawler/chatgpt'],
      ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0)', 'ki-crawler/claude'],
      ['CCBot/2.0 (https://commoncrawl.org/faq/)', 'ki-crawler/commoncrawl'],
      ['FeedFetcher-Google; (+http://www.google.com/feedfetcher.html)', 'feeddienst/google'],
      ['Mediapartners-Google', 'sonstige'],
      ['Mozilla/5.0 (compatible; Google-NotebookLM)', 'ki-abruf/google'],
      ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)', 'ki-abruf/perplexity'],
      ['meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', 'ki-crawler/meta'],
      ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', 'ki-abruf/chatgpt'],
      ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0)', 'ki-abruf/claude'],
      ['Feedly/1.0 (+http://www.feedly.com/fetcher.html; 12 subscribers; like FeedFetcher-Google)', 'feeddienst/feedly'],
      ['Mozilla/5.0 (compatible; Inoreader/1.0; https://www.inoreader.com; 1 subscriber)', 'feeddienst/inoreader'],
      ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'vorschau'],
      ['WhatsApp/2.23.20.0', 'vorschau'],
      ['Mastodon/4.3.0 (http.rb/5.2.0; +https://chaos.social/)', 'vorschau'],
      ['Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)', 'seo'],
      ['Mozilla/5.0 (compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)', 'messung'],
      ['Chrome-Lighthouse', 'messung'],
      ['python-requests/2.31.0', 'skript'],
      ['curl/8.4.0', 'skript'],
      ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36', 'skript'],
      ['ia_archiver (+http://www.alexa.com/site/help/webmasters)', 'sonstige'],
      ['SomeNewBot/1.0', 'sonstige'],
      ['', 'ohne-kennung'],
      ['   ', 'ohne-kennung'],
    ] as const) expect(programmArt(ua), ua).toBe(key)
    expect(programmArt(undefined)).toBe('ohne-kennung')
  })

  it('leaves browsers, in-app browsers and calendar apps among the readers', () => {
    for (const ua of [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [Pinterest/iOS]',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Bluesky',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 YaBrowser/24.1',
      'iOS/18.0 (22A3354) dataaccessd/1.0',
      'NetNewsWire (RSS Reader; https://netnewswire.com/)',
    ]) {
      expect(programmArt(ua), ua).toBeNull()
      expect(programmArt(ua), ua).toBeNull()
    }
  })

  it('writes only keys of the closed lists, each with a name', () => {
    const keys = [
      'Googlebot', 'GPTBot', 'ChatGPT-User', 'Feedly', 'Bytespider', 'PerplexityBot', 'DuckAssistBot', 'DuckDuckBot',
      'PetalBot', 'SeznamBot', 'MojeekBot', 'Amazonbot', 'cohere-ai', 'Diffbot', 'AI2Bot', 'YouBot', 'Timpibot',
      'MistralAI-User', 'Perplexity-User', 'meta-externalfetcher', 'Qwantbot', 'EcosiaBot', 'YandexBot', 'Baiduspider',
      'TheOldReader', 'Feedbin', 'NewsBlur', 'BazQux', 'Twitterbot', 'curl/8', 'x-bot',
    ].map((ua) => programmArt(`${ua}/1.0`)!)
    for (const key of keys) {
      const [art, anbieter] = key.split('/') as [string, string | undefined]
      expect(PROGRAMM_ARTEN, key).toContain(art)
      if (anbieter) expect(PROGRAMM_ANBIETER_DE[anbieter], key).toBeDefined()
    }
    expect(programmNameDe('ki-crawler', 'chatgpt')).toBe('KI-Crawler: OpenAI')
    expect(programmNameDe('ki-crawler', 'verschwunden')).toBe('KI-Crawler')
    expect(programmNameDe('vorschau', null)).toBe('Linkvorschau in Messengern und sozialen Netzwerken')
  })
})

describe('the day file split by program', () => {
  it('counts programs by kind and never a reader', () => {
    const d = leererTag('2026-12-14')
    erfasse(d, { klasse: 'start', programm: 'suchmaschine/google', herkunft: null })
    erfasse(d, { klasse: 'start', programm: 'suchmaschine/google', herkunft: null })
    erfasse(d, { klasse: 'start', programm: 'vorschau', herkunft: null })
    erfasse(d, { klasse: 'start', programm: null, herkunft: null })
    expect(d.programme).toEqual({ 'suchmaschine/google': 2, vorschau: 1 })
    expect(lies(serialisiere(d))).toEqual(d)
    expect(lies(JSON.stringify({ ...d, programme: { vorschau: 'viele' } }))).toBeNull()
  })

  it('reads a day from before the split as not split, also when written back', () => {
    const alt = lies(JSON.stringify({ tag: '2026-12-13', seiten: { start: { aufrufe: 3, bots: 9 } }, laender: {}, herkunft: {}, stand: null }))!
    expect(alt.programme).toBeNull()
    expect(lies(serialisiere(alt))).toEqual(alt)
    expect(verbinde(alt, { ...alt }).programme).toBeNull()
    const neu = leererTag('2026-12-13')
    erfasse(neu, { klasse: 'start', programm: 'skript', herkunft: null })
    expect(verbinde(alt, neu).programme).toEqual({ skript: 1 })
  })
})

describe('fasseZusammen by program', () => {
  const vorher = (t: string) => lies(JSON.stringify({ tag: t, seiten: { start: { aufrufe: 5, bots: 40 } }, laender: {}, herkunft: {}, stand: null }))!
  /** A day the release before began and this one finished: the file as found, plus what was counted since. */
  const halb = (t: string) => {
    const neu = leererTag(t)
    erfasse(neu, { klasse: 'start', programm: 'skript', herkunft: null })
    return verbinde(vorher(t), neu)
  }
  const ganz = (t: string, programme: readonly ProgrammSchluessel[]) => {
    const d = leererTag(t)
    for (const p of programme) erfasse(d, { klasse: 'start', programm: p, herkunft: null })
    return d
  }

  it('leaves out the day the split began, ranks by count and puts the buckets last', () => {
    const d = ganz('2026-12-14', ['ki-crawler/chatgpt', 'suchmaschine/google', 'suchmaschine/google', 'vorschau', 'ohne-kennung', 'ohne-kennung', 'ohne-kennung'])
    // Keys a later release no longer knows: still counted, never shown by their code.
    d.programme!['ehemals/weg'] = 2
    d.programme!['ki-crawler/verschwunden'] = 1
    d.seiten.start!.bots += 3
    const p = fasseZusammen([vorher('2026-12-11'), vorher('2026-12-12'), halb('2026-12-13'), d], new Date('2026-12-14T12:00:00Z'), null)
    expect(p.nachProgramm.seit).toBe('2026-12-14')
    expect(p.nachProgramm.zeilen).toEqual([
      { art: 'suchmaschine', anbieter: 'google', aufrufe: 2 },
      { art: 'ki-crawler', anbieter: 'chatgpt', aufrufe: 1 },
      { art: 'ki-crawler', anbieter: null, aufrufe: 1 },
      { art: 'vorschau', anbieter: null, aufrufe: 1 },
      { art: 'ohne-kennung', anbieter: null, aufrufe: 3 },
      { art: 'sonstige', anbieter: null, aufrufe: 2 },
    ])
    // The rows add up to the program column of the days they cover.
    expect(p.nachProgramm.zeilen.reduce((s, r) => s + r.aufrufe, 0)).toBe(p.tage.find((t) => t.tag === '2026-12-14')!.bots)
  })

  it('leaves out a day a rollback cut short, and keeps the full days around it', () => {
    const p = fasseZusammen(
      [vorher('2026-12-09'), ganz('2026-12-10', ['vorschau']), halb('2026-12-11'), ganz('2026-12-12', ['vorschau', 'vorschau'])],
      new Date('2026-12-12T12:00:00Z'),
      null,
    )
    expect(p.nachProgramm).toEqual({ seit: '2026-12-10', zeilen: [{ art: 'vorschau', anbieter: null, aufrufe: 3 }] })
  })

  it('has no split before its first full day', () => {
    const p = fasseZusammen([vorher('2026-12-12'), vorher('2026-12-13'), halb('2026-12-14')], new Date('2026-12-14T12:00:00Z'), null)
    expect(p.nachProgramm).toEqual({ seit: null, zeilen: [] })
  })
})
