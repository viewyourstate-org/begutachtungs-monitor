import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { DATEN_PATH } from '../shared/utils/daten'
import { BUND_DRAFTS_PATH, SITE_LEVEL_LABEL_DE, SITE_LEVEL_PATH, SITE_LEVELS } from '../shared/utils/levelPaths'
import { HOME_DE, HOME_ROWS, homeBundStatus, homeEuStatus, homeLaenderStatus, homeTopicRedirect } from '../app/utils/home'
import { BUND_RIS_GAP_DE, bundOpenTotal, laenderOpenTotal, previewTotal, type LaenderOpenCount, type LevelCount } from '../app/utils/levelPages'
import { SITE_NAV } from '../app/utils/siteNav'

/* The homepage (10.12.2026): the header explained, a row per item, and the
 * number a level's row states is the one its page states. */

describe('the rows', () => {
  it('follow the header\'s items, in its order, by its words and addresses', () => {
    expect(HOME_ROWS.map((r) => [r.id, r.label, r.href])).toEqual(SITE_NAV.map((i) => [i.id, i.label, i.to]))
    expect(HOME_ROWS.slice(0, 3).map((r) => [r.label, r.href])).toEqual(SITE_LEVELS.map((l) => [SITE_LEVEL_LABEL_DE[l], SITE_LEVEL_PATH[l]]))
    expect(HOME_ROWS.slice(3).map((r) => [r.label, r.href])).toEqual([['Wege', '/wege'], ['Daten', DATEN_PATH]])
  })

  it('say under each what is behind it, in the approved words', () => {
    expect(HOME_ROWS.map((r) => r.note)).toEqual([
      'Viele Regeln beginnen in der EU. Woran man sich dort gerade beteiligen kann, welche Bürgerinitiativen Unterschriften sammeln – und was Österreich davon umzusetzen hat.',
      'Gesetze und Verordnungen für ganz Österreich: die Entwürfe der Ministerien, zu denen man Stellung nehmen kann, was das Parlament daraus macht – und die Anliegen der Bevölkerung an das Parlament.',
      'Die Entwürfe der neun Länder: alle zusammen oder Land für Land, mit dem, was gerade in Begutachtung ist.',
      'Welche Stationen ein Gesetz durchläuft, bis es gilt – in der EU, im Bund und in den Ländern – und an welchen man sich beteiligen kann.',
      'Was der Monitor liest, wie vollständig und wie genau – in Zahlen, und als Daten zum Weiterverwenden.',
    ])
  })

  it('write no host name and spell „Paragraph", never „Paragraf"', () => {
    for (const r of HOME_ROWS) expect(r.href.startsWith('/'), r.id).toBe(true)
    expect(JSON.stringify(HOME_DE)).not.toMatch(/Paragraf|https?:/)
  })

  it('keep the head: the product name at the head of the title, the lede\'s three sentences', () => {
    expect(HOME_DE.title.startsWith('Begutachtungs-Monitor')).toBe(true)
    expect(HOME_DE.ogTitle.startsWith('Begutachtungs-Monitor')).toBe(true)
    expect(HOME_DE.lede).toEqual([
      'Bei Gesetzen von EU, Bund und Ländern: wo Sie jetzt mitreden können.',
      'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
      'Und was danach aus jedem Entwurf wurde – Regierungsvorlage, Beschluss, Gesetzblatt –, soweit Bund und Länder es veröffentlichen.',
    ])
  })
})

describe('the EU\'s row', () => {
  const count = (total: number, notes: string[] = [], empty: string | null = total ? null : 'Derzeit keine offene Frist'): LevelCount => ({ total, empty, notes })

  it('states the number „Vorhaben der EU" states, once answered', () => {
    expect(homeEuStatus('ready', count(39))).toEqual({ kind: 'answered', text: '39 offene Fristen', notes: [], open: true })
    expect(homeEuStatus('ready', count(1))).toMatchObject({ text: '1 offene Frist' })
  })

  it('stands in its loading words while on its way, and says a failure or an unread portal as a gap', () => {
    expect(homeEuStatus('loading', null)).toEqual({ kind: 'loading', text: 'Die offenen Fristen der Kommission werden noch geladen.' })
    expect(homeEuStatus('failed', null)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Fristen der Kommission.` })
    expect(homeEuStatus('ready', 'unread').kind).toBe('failed')
  })

  it('says none in words, and carries the list\'s note beside the number', () => {
    expect(homeEuStatus('ready', count(0))).toEqual({ kind: 'answered', text: 'Derzeit keine offene Frist', notes: [], open: false })
    expect(homeEuStatus('ready', count(3, ['n']))).toMatchObject({ notes: ['n'] })
  })
})

describe('the Bund\'s row', () => {
  it('states the number of „Alle N offenen Entwürfe" on /bund, by the same function', () => {
    expect(homeBundStatus('ready', 'ready', 10, 6)).toEqual({ kind: 'answered', text: '16 Entwürfe in Begutachtung', notes: [], open: true })
    expect(bundOpenTotal('ready', 'ready', 10, 6)).toBe(16)
    expect(homeBundStatus('ready', 'ready', 1, 0)).toMatchObject({ text: '1 Entwurf in Begutachtung' })
  })

  it('waits for the RIS half, and for the Ministerialentwürfe, which carry it', () => {
    expect(homeBundStatus('ready', 'loading', 10, 0)).toEqual({ kind: 'loading', text: 'Die offenen Entwürfe werden noch geladen.' })
    expect(homeBundStatus('loading', 'ready', 0, 6).kind).toBe('loading')
    expect(homeBundStatus('failed', 'ready', 0, 6)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Entwürfe.` })
  })

  it('keeps the Ministerialentwürfe\'s number where the RIS half failed, and says the gap beside it, never a zero', () => {
    expect(homeBundStatus('ready', 'failed', 10, 0)).toEqual({ kind: 'answered', text: '10 Entwürfe in Begutachtung', notes: [BUND_RIS_GAP_DE], open: true })
    expect(homeBundStatus('ready', 'failed', 0, 0)).toEqual({ kind: 'answered', text: null, notes: [BUND_RIS_GAP_DE], open: false })
  })

  it('says a true zero in the page\'s words', () => {
    expect(homeBundStatus('ready', 'ready', 0, 0)).toEqual({ kind: 'answered', text: 'Derzeit ist beim Bund keine Begutachtung offen', notes: [], open: false })
  })
})

describe('the Länder\'s row', () => {
  const ok = (open: number, unread: LaenderOpenCount['unread'] = []): LaenderOpenCount => ({ open, unread })

  it('states the number of „Alle N offenen Entwürfe" on /laender, once answered', () => {
    expect(homeLaenderStatus('ready', ok(25))).toEqual({ kind: 'answered', text: '25 Entwürfe in Begutachtung', notes: [], open: true })
    expect(laenderOpenTotal('ready', 25)).toBe(25)
    expect(homeLaenderStatus('loading', null)).toEqual({ kind: 'loading', text: 'Die offenen Entwürfe der Länder werden noch geladen.' })
    expect(homeLaenderStatus('failed', null)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Entwürfe der Länder.` })
  })

  it('names each Land that could not be read beside the number', () => {
    const s = homeLaenderStatus('ready', ok(20, [{ land: 'sbg', state: 'unavailable', listUrl: '' }, { land: 'ktn', state: 'unreadable', listUrl: '' }]))
    expect(s).toEqual({
      kind: 'answered',
      text: '20 Entwürfe in Begutachtung',
      notes: [`${GAP_LEAD_DE.unavailable}: Salzburg.`, `${GAP_LEAD_DE.unreadable}: Kärnten.`],
      open: true,
    })
  })

  it('says none in words true for what was read, and a failure where no Land could be read', () => {
    expect(homeLaenderStatus('ready', ok(0))).toMatchObject({ text: 'Derzeit ist in keinem Land eine Begutachtung offen.', open: false })
    expect(homeLaenderStatus('ready', ok(0, [{ land: 'sbg', state: 'unavailable', listUrl: '' }]))).toMatchObject({ text: 'In den übrigen Ländern ist derzeit keine Begutachtung offen.' })
    const none = ['bgld', 'ktn', 'noe', 'ooe', 'sbg', 'stmk', 't', 'vbg', 'w'].map((land) => ({ land, state: 'unavailable', listUrl: '' })) as LaenderOpenCount['unread']
    expect(homeLaenderStatus('ready', ok(0, none)).kind).toBe('failed')
  })
})

describe('the number rule across the two pages', () => {
  /* The levels' pages read their heading's number through these functions too. */
  it('gives the level pages\' headings and the rows one source each', () => {
    const bund = readFileSync('app/pages/bund/index.vue', 'utf8')
    const laender = readFileSync('app/pages/laender/index.vue', 'utf8')
    const eu = readFileSync('app/pages/eu/index.vue', 'utf8')
    expect(bund).toMatch(/bundOpenTotal\(/)
    expect(laender).toMatch(/laenderOpenCountOf\(/)
    expect(laender).toMatch(/laenderOpenTotal\(/)
    expect(eu).toMatch(/fensterPreview/)
    expect(previewTotal('ready', { rows: [], total: 39, empty: null, notes: [] })).toBe(39)
  })

  it('keeps no list in the homepage\'s payload: every count is late and transformed', () => {
    const page = readFileSync('app/pages/index.vue', 'utf8')
    expect(page).not.toMatch(/\buseFetch\b/)
    const fetches = [...page.matchAll(/useLateFetch</g)].length
    expect(fetches).toBe(4)
    expect([...page.matchAll(/transform: /g)].length).toBe(fetches)
    for (const key of page.matchAll(/key: '([^']+)'/g)) expect(key[1]).toBe('home')
  })
})

describe('an old address of the homepage', () => {
  it('sends the Bund box under topics on to the list it led to, with its topics', () => {
    expect(homeTopicRedirect('Bildung')).toEqual({ path: BUND_DRAFTS_PATH, query: { status: 'open', station: 'begutachtung', thema: 'Bildung' } })
    expect(homeTopicRedirect(['Bildung', 'Soziales'])).toMatchObject({ query: { thema: ['Bildung', 'Soziales'] } })
    expect(homeTopicRedirect(undefined)).toBeNull()
    expect(homeTopicRedirect('')).toBeNull()
  })
})
