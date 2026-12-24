import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_NAME } from '../shared/utils/laender'
import { BUND_DRAFTS_PATH, SITE_LEVEL_LABEL_DE, SITE_LEVEL_PATH, SITE_LEVELS } from '../shared/utils/levelPaths'
import { WEGE_NAME_STEM_DE } from '../shared/utils/pageNames'
import {
  HOME_DE,
  HOME_MORE_LINKS,
  HOME_TILES,
  HOME_VISION,
  homeBundStatus,
  homeEuStatus,
  homeLaenderStatus,
  homeTopicRedirect,
} from '../app/utils/home'
import { BUND_RIS_GAP_DE, bundOpenTotal, laenderOpenCountOf, laenderOpenTotal, previewTotal, type LaenderOpenCount, type LevelCount } from '../app/utils/levelPages'
import { SITE_NAV } from '../app/utils/siteNav'

/* The homepage (11.12.2026, „H"): search first, a tile per level, the door
 * to `/vision`, one quiet line, and the number a level's tile states is the one its page
 * states. */

describe('the tiles and the quiet line', () => {
  it('follow the header\'s levels, in its order, by its words and addresses', () => {
    expect(HOME_TILES.map((t) => [t.id, t.label, t.href])).toEqual(SITE_NAV.slice(0, 3).map((i) => [i.id, i.label, i.to]))
    expect(HOME_TILES.map((t) => [t.label, t.href])).toEqual(SITE_LEVELS.map((l) => [SITE_LEVEL_LABEL_DE[l], SITE_LEVEL_PATH[l]]))
  })

  it('say under each level what is behind it, in the approved words', () => {
    expect(HOME_TILES.map((t) => t.note)).toEqual([
      'Vorhaben der Kommission, Bürgerinitiativen, EU-Recht in Österreich',
      'Gesetze für ganz Österreich: Entwürfe der Ministerien und was aus ihnen wurde',
      'Gesetze für ein Land: Entwürfe der Länder und was aus ihnen wurde',
    ])
  })

  it('name /wege as the levels\' pages do, and /zahlen by its title in the Daten registry', () => {
    expect(HOME_MORE_LINKS).toEqual([{ label: WEGE_NAME_STEM_DE, href: '/wege' }, { label: 'Begutachtung im Bund in Zahlen', href: '/zahlen' }])
    expect(WEGE_NAME_STEM_DE).toBe('Wege der Gesetzgebung')
  })

  it('lead to what the monitor aims at, by the page\'s own name, without a count and without naming a Land (23.12.2026)', () => {
    expect(HOME_VISION).toEqual({
      label: 'Vision für die österreichische Gesetzgebung',
      href: '/vision',
      note: 'Den Weg jedes Gesetzes verfolgen können: was Bund und Länder dazu heute veröffentlichen, was fehlt und wer es ändern kann',
    })
    expect(HOME_VISION.note).not.toMatch(/\d/)
    for (const name of Object.values(LAND_NAME)) expect(HOME_VISION.note).not.toContain(name)
  })

  it('write no host name and spell „Paragraph", never „Paragraf"', () => {
    for (const l of [...HOME_TILES, HOME_VISION, ...HOME_MORE_LINKS]) expect(l.href.startsWith('/'), l.label).toBe(true)
    expect(JSON.stringify(HOME_DE)).not.toMatch(/Paragraf|https?:/)
  })

  it('keep the head: the product name at the head of the title, the h1 in two lines without a full stop, one lede sentence', () => {
    expect(HOME_DE.title.startsWith('Begutachtungs-Monitor')).toBe(true)
    expect(HOME_DE.ogTitle.startsWith('Begutachtungs-Monitor')).toBe(true)
    expect(HOME_DE.h1).toEqual({ promise: 'Wo Sie bei Gesetzen mitreden können', more: 'Und was daraus wird' })
    expect(HOME_DE.lede).toBe('Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.')
  })
})

describe('the EU\'s tile', () => {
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

describe('the Bund\'s tile', () => {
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

describe('the Länder\'s tile', () => {
  const ok = (open: number, unread: LaenderOpenCount['unread'] = [], withoutNumber: LaenderOpenCount['withoutNumber'] = []): LaenderOpenCount => ({ open, unread, withoutNumber })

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

  it('names the running entries a Land\'s list gives without their number, which the number leaves out (23.12.2026)', () => {
    expect(homeLaenderStatus('ready', ok(20, [], [{ land: 't', n: 1 }]))).toMatchObject({ text: '20 Entwürfe in Begutachtung', notes: [`${GAP_LEAD_DE.outOfScope}: ein Entwurf in Tirol, für den die Liste des Landes noch keine Geschäftszahl des Landtags nennt.`] })
    expect(homeLaenderStatus('ready', ok(20, [], [{ land: 't', n: 2 }]))).toMatchObject({ notes: [`${GAP_LEAD_DE.outOfScope}: 2 Entwürfe in Tirol, für die die Liste des Landes noch keine Geschäftszahl des Landtags nennt.`] })
    const entry = { kind: 'gesetz' as const, title: 'Gesetz', startedAt: '2026-12-22', deadline: '2027-01-25', active: true }
    const count = laenderOpenCountOf({ items: [], sources: [{ land: 't', state: 'ok', listUrl: '', withoutNumber: [entry] }, { land: 'w', state: 'ok', listUrl: '' }] })
    expect(count.withoutNumber).toEqual([{ land: 't', n: 1 }])
  })

  it('says none in words true for what was read, and a failure where no Land could be read', () => {
    expect(homeLaenderStatus('ready', ok(0))).toMatchObject({ text: 'Derzeit ist in keinem Land eine Begutachtung offen.', open: false })
    expect(homeLaenderStatus('ready', ok(0, [{ land: 'sbg', state: 'unavailable', listUrl: '' }]))).toMatchObject({ text: 'In den übrigen Ländern ist derzeit keine Begutachtung offen.' })
    const none = ['bgld', 'ktn', 'noe', 'ooe', 'sbg', 'stmk', 't', 'vbg', 'w'].map((land) => ({ land, state: 'unavailable', listUrl: '' })) as LaenderOpenCount['unread']
    expect(homeLaenderStatus('ready', ok(0, none)).kind).toBe('failed')
    // Tirol's one running entry has no Landtag number and so no row: not „in keinem Land" (23.12.2026).
    expect(homeLaenderStatus('ready', ok(0, [], [{ land: 't', n: 1 }]))).toMatchObject({
      text: 'In den übrigen Ländern ist derzeit keine Begutachtung offen.',
      notes: [`${GAP_LEAD_DE.outOfScope}: ein Entwurf in Tirol, für den die Liste des Landes noch keine Geschäftszahl des Landtags nennt.`],
      open: false,
    })
  })
})

describe('the number rule across the two pages', () => {
  /* The levels' pages read their heading's number through these functions too. */
  it('gives the level pages\' headings and the tiles one source each', () => {
    const bund = readFileSync('app/pages/bund/index.vue', 'utf8')
    const laender = readFileSync('app/pages/laender/index.vue', 'utf8')
    const eu = readFileSync('app/pages/eu/index.vue', 'utf8')
    expect(bund).toMatch(/bundOpenTotal\(/)
    // `/laender` keeps the count `laenderOpenCountOf` gives (`laenderPagePreviewOf`, `tests/levelPages.test.ts`).
    expect(laender).toMatch(/laenderPagePreviewOf\b/)
    expect(laender).toMatch(/laenderOpenTotal\(/)
    expect(eu).toMatch(/fensterPreview/)
    expect(previewTotal('ready', { rows: [], total: 39, empty: null, notes: [] })).toBe(39)
  })

  it('waits for each count as long as the level\'s page waits for it (11.12.2026)', () => {
    for (const file of ['app/pages/index.vue', 'app/pages/bund/index.vue', 'app/pages/laender/index.vue', 'app/pages/eu/index.vue']) {
      const page = readFileSync(file, 'utf8')
      const budgets = [...page.matchAll(/timeout: ([^,\n]+)/g)].map((m) => m[1])
      expect(budgets.length, file).toBeGreaterThan(0)
      for (const budget of budgets) expect(budget, file).toMatch(/^LEVEL_BUDGET_MS\['\/api\//)
    }
  })

  it('keeps no list in the homepage\'s payload: every count is late and transformed to its count', () => {
    const page = readFileSync('app/pages/index.vue', 'utf8')
    expect(page).not.toMatch(/\buseFetch\b/)
    const fetches = [...page.matchAll(/useLateFetch</g)].length
    expect(fetches).toBe(4)
    expect([...page.matchAll(/transform: /g)].length).toBe(fetches)
    for (const key of page.matchAll(/key: '([^']+)'/g)) expect(key[1]).toBe('home')
    // No row of a list on the homepage since its tiles (11.12.2026): the boxes stay on the levels' pages.
    expect(page).not.toMatch(/<(BundOpenBox|LaenderOpenBox|EuPreviewBox|DoorRow)\b|rows:/)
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
