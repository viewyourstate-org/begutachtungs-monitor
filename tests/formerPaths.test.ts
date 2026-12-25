import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { anliegenArtOf } from '../app/utils/anliegenView'
import siteChanges from '../shared/data/site-changes.json'
import type { LandCode, ProcedureItemKind } from '../shared/types'
import { ANLIEGEN_KINDS, anliegenPath, anliegenRootOf } from '../shared/utils/anliegen'
import { draftFiltersFromQuery } from '../shared/utils/draftList/filters'
import { euActPath, euCitizensInitiativePath, euInitiativePath, euProposalPath } from '../shared/utils/eu'
import { listOfShortenedPath, successorPath } from '../shared/utils/formerPaths'
import { LAND_CODES, LAND_SLUG, landDraftPath, landLawPath } from '../shared/utils/laender'
import { LAND_ANTRAEGE_FOLLOWED, landAntragPath } from '../shared/utils/landAntraege'
import { bundPagePath } from '../shared/utils/pagePaths'
import { draftPath, itemPath, risDraftPath } from '../shared/utils/procedureRoot'
import { isSitePage, SITE_PAGE_TEMPLATES } from '../shared/utils/sitePages'

/**
 * Every address the site has given up, and where it leads now
 * (`shared/utils/formerPaths.ts`, 25.12.2026). What costs if it breaks: a
 * link in a newsletter, a bookmark, a search result that ends in a 404 or
 * walks a chain. The addresses were live from August 2026 on, so nobody can
 * ask who holds one.
 */

const ROOT = join(import.meta.dirname, '..')
const RIS = 'BEGUT_COO_2026_100_2_1234567'

/** One Land draft's number per Land, as `pageNumbers.ts` writes them. */
const LAND_NUMBER: Readonly<Record<LandCode, string>> = {
  bgld: '0123456789abcdef0123456789abcdef',
  ktn: '113253-2025-38',
  noe: 'NOe_KJHG_Aenderung1',
  ooe: '2026-16124',
  sbg: '35442',
  stmk: '18-0123abcd-0123-abcd-0123-0123456789ab',
  t: '2026-722',
  vbg: '34682067',
  w: '2026009',
}

/** The table of the move, one row per kind of page: what it was → what it is. */
const MOVED: readonly (readonly [string, string])[] = [
  ['/entwuerfe/XXVIII/88', '/bund/entwuerfe/XXVIII/88'],
  [`/entwuerfe/${RIS}`, `/bund/entwuerfe/${RIS}`],
  ['/entwuerfe/XXVIII/vorlage/589', '/bund/vorlagen/XXVIII/589'],
  ['/entwuerfe/XXVIII/antrag/372', '/bund/antraege/XXVIII/372'],
  ['/entwuerfe/XXVIII/ausschussantrag/14', '/bund/ausschussantraege/XXVIII/14'],
  ['/entwuerfe/XXVII/bundesratsantrag/389', '/bund/bundesratsantraege/XXVII/389'],
  ['/entwuerfe/XXVIII/staatsvertrag/119', '/bund/staatsvertraege/XXVIII/119'],
  ['/bundesrecht/2026/57', '/bund/gesetze/2026/57'],
  ['/anliegen/XXVIII/petition/21', '/bund/petitionen/XXVIII/21'],
  ['/anliegen/XXVIII/buergerinitiative/5', '/bund/buergerinitiativen/XXVIII/5'],
  ['/anliegen/XXVIII/volksbegehren/98', '/bund/volksbegehren/XXVIII/98'],
  ['/anliegen/BR/petition-bundesrat/3', '/bund/bundesratspetitionen/3'],
  ...LAND_CODES.map((land) => [`/entwuerfe/${LAND_SLUG[land]}/${LAND_NUMBER[land]}`, `/laender/${LAND_SLUG[land]}/entwuerfe/${LAND_NUMBER[land]}`] as const),
  ['/entwuerfe/steiermark/antrag/xix-1784-1', '/laender/steiermark/antraege/xix-1784-1'],
  ['/entwuerfe/salzburg/lgbl/2026/57', '/laender/salzburg/gesetze/2026/57'],
  ['/eu-recht/richtlinie/2024/1069', '/eu/richtlinien/2024/1069'],
  ['/eu-recht/verordnung/2022/2554', '/eu/verordnungen/2022/2554'],
  ['/eu-recht/beschluss/2023/2749', '/eu/beschluesse/2023/2749'],
  ['/eu-recht/rahmenbeschluss/2008/913', '/eu/rahmenbeschluesse/2008/913'],
  ['/eu-recht/vorschlag/2026/780', '/eu/vorschlaege/2026/780'],
  ['/eu-recht/initiative/13192', '/eu/initiativen/13192'],
  ['/eu-recht/buergerinitiative/2022/2', '/eu/buergerinitiativen/2022/2'],
]

/** Pages with a calendar file of their one deadline: the drafts. */
const CALENDARS = MOVED.filter(([, to]) => /^\/bund\/entwuerfe\/|^\/laender\/[a-z]+\/entwuerfe\//.test(to)).map(([from, to]) => [`${from}/frist.ics`, `${to}/frist.ics`] as const)

/** The lists and pages that moved before, redirect rules in `nuxt.config.ts` until 25.12.2026. */
const MOVED_BEFORE: readonly (readonly [string, string])[] = [
  ['/entwuerfe', '/bund/entwuerfe'],
  ['/begutachtungen', '/bund/entwuerfe'],
  ['/begutachtungen/XXVIII/88', '/bund/entwuerfe/XXVIII/88'],
  ['/begutachtungen/salzburg/35442/frist.ics', '/laender/salzburg/entwuerfe/35442/frist.ics'],
  ['/weitere-entwuerfe', '/bund/entwuerfe?norm=verordnung'],
  [`/weitere-entwuerfe/${RIS}`, `/bund/entwuerfe/${RIS}`],
  ['/anliegen', '/bund/anliegen'],
  ['/eu-recht/wege', '/wege'],
  ['/so-funktionierts', '/wege'],
  ['/datenlage', '/vision/aenderungen'],
  ['/live', '/workshop'],
]

/** A present address whose end was cut off, and the list it leads to. */
const SHORTENED: readonly (readonly [string, string])[] = [
  ['/bund/vorlagen', '/bund/entwuerfe'],
  ['/bund/vorlagen/XXVIII', '/bund/entwuerfe?gp=XXVIII'],
  ['/bund/antraege', '/bund/entwuerfe?wer=klubs'],
  ['/bund/antraege/XXVIII', '/bund/entwuerfe?wer=klubs&gp=XXVIII'],
  ['/bund/ausschussantraege', '/bund/entwuerfe?wer=ausschuesse'],
  ['/bund/bundesratsantraege', '/bund/entwuerfe'],
  ['/bund/staatsvertraege', '/bund/entwuerfe?norm=staatsvertrag'],
  ['/bund/gesetze', '/bund/entwuerfe?station=bgbl&norm=gesetz'],
  ['/bund/gesetze/2026', '/bund/entwuerfe?station=bgbl&norm=gesetz'],
  ['/bund/petitionen', '/bund/anliegen?art=petition'],
  ['/bund/petitionen/XXVIII', '/bund/anliegen?art=petition&gp=XXVIII'],
  ['/bund/buergerinitiativen', '/bund/anliegen?art=buergerinitiative'],
  ['/bund/volksbegehren', '/bund/anliegen?art=volksbegehren'],
  ['/bund/bundesratspetitionen', '/bund/anliegen?art=petition-bundesrat'],
  ['/laender/salzburg/entwuerfe', '/laender/salzburg'],
  ['/laender/salzburg/antraege', '/laender/salzburg'],
  ['/laender/salzburg/gesetze', '/laender/salzburg'],
  ['/laender/salzburg/gesetze/2026', '/laender/salzburg'],
  ['/eu/richtlinien', '/eu-recht'],
  ['/eu/verordnungen/2022', '/eu-recht'],
  ['/eu/beschluesse', '/eu-recht'],
  ['/eu/rahmenbeschluesse', '/eu-recht'],
  ['/eu/vorschlaege', '/eu/vorhaben'],
  ['/eu/initiativen', '/eu/vorhaben'],
  ['/eu/buergerinitiativen', '/eu/anliegen'],
]

const FORMER = [...MOVED, ...CALENDARS, ...MOVED_BEFORE]
const EVERY = [...FORMER, ...SHORTENED]

describe('successorPath', () => {
  it('leads every page of one thing to its address below the level', () => {
    for (const [from, to] of MOVED) expect(successorPath(from), from).toBe(to)
  })

  it('takes a draft\'s calendar file along, and no other page\'s, which never had one', () => {
    expect(CALENDARS.length).toBe(2 + LAND_CODES.length)
    for (const [from, to] of CALENDARS) expect(successorPath(from), from).toBe(to)
    expect(successorPath('/entwuerfe/XXVIII/vorlage/589/frist.ics')).toBeNull()
    expect(successorPath('/bundesrecht/2026/57/frist.ics')).toBeNull()
  })

  it('keeps every move there was before, in one step', () => {
    for (const [from, to] of MOVED_BEFORE) expect(successorPath(from), from).toBe(to)
  })

  it('writes the address the way its page does, so no second redirect puts it right', () => {
    for (const [from, to] of [
      ['/entwuerfe/xxviii/88', '/bund/entwuerfe/XXVIII/88'],
      ['/entwuerfe/XXVIII/088', '/bund/entwuerfe/XXVIII/88'],
      ['/entwuerfe/XXVIII/88/', '/bund/entwuerfe/XXVIII/88'],
      ['/Entwuerfe/XXVIII/Vorlage/0589/', '/bund/vorlagen/XXVIII/589'],
      ['/entwuerfe/Salzburg/35442', '/laender/salzburg/entwuerfe/35442'],
      ['/entwuerfe/tirol/LGBl/2024/3', '/laender/tirol/gesetze/2024/3'],
      ['/anliegen/br/Petition-Bundesrat/3', '/bund/bundesratspetitionen/3'],
      ['/anliegen/xxviii/petition/021', '/bund/petitionen/XXVIII/21'],
      ['/eu-recht/vorschlag/2026/0780', '/eu/vorschlaege/2026/780'],
      ['/eu-recht/buergerinitiative/2022/000002', '/eu/buergerinitiativen/2022/2'],
      ['/eu-recht/Richtlinie/2009/0043', '/eu/richtlinien/2009/43'],
      ['/entwuerfe/niederoesterreich/NOe%5FKJHG%5FAenderung1', '/laender/niederoesterreich/entwuerfe/NOe_KJHG_Aenderung1'],
    ] as const) expect(successorPath(from), from).toBe(to)
  })

  it('names nothing for an address that never was one: the ordinary 404 answers it', () => {
    for (const path of [
      '/entwuerfe/quatsch/1', '/entwuerfe/quatsch', '/entwuerfe/XXVIII', '/entwuerfe/XXVIII/me/88', '/entwuerfe/XXVIII/vorlage', '/entwuerfe/XXVIII/vorlage/0',
      '/entwuerfe/XXVIII/vorlage/12/x', '/entwuerfe/salzburg', '/entwuerfe/salzburg/quatsch', '/entwuerfe/salzburg/lgbl/2026', '/entwuerfe/salzburg/lgbl/1026/5',
      '/entwuerfe/frist.ics', '/entwuerfe/XXVIII/frist.ics',
      // Motions have a page in seven Länder.
      '/entwuerfe/tirol/antrag/xix-1784-1', '/entwuerfe/steiermark/antrag/xix--1',
      '/bundesrecht', '/bundesrecht/2026', '/bundesrecht/2026/057', '/anliegen/XXVIII', '/anliegen/XXVIII/quatsch/5', '/anliegen/BR/petition/3', '/anliegen/XXVIII/petition-bundesrat/3',
      '/eu-recht/quatsch', '/eu-recht/vorschlag/2026', '/eu-recht/vorschlag/2026/quatsch', '/eu-recht/initiative/quatsch', '/eu-recht/richtlinie/24/1069', '/eu-recht/buergerinitiative/1999/2',
      '/datenlage/x', '/live/x', '/so-funktionierts/x',
      '', 'entwuerfe', '//entwuerfe/XXVIII/88', '/entwuerfe//88', '/entwuerfe/%E0%A4%A', '/constructor', '/__proto__/x',
      // One part that decodes into two names no page.
      '/entwuerfe/XXVIII%2F88',
    ]) expect(successorPath(path), path).toBeNull()
  })

  it('names none for a present address, a shortened one included', () => {
    for (const [from] of SHORTENED) expect(successorPath(from), from).toBeNull()
  })
})

describe('listOfShortenedPath', () => {
  it('leads a present address without its end to the list of its kind', () => {
    for (const [from, to] of SHORTENED) expect(listOfShortenedPath(from), from).toBe(to)
    expect(listOfShortenedPath('/bund/Petitionen/xxviii/')).toBe('/bund/anliegen?art=petition&gp=XXVIII')
  })

  it('names filters the lists read: a renamed one would show the whole list', () => {
    const filters = (path: string) => draftFiltersFromQuery(Object.fromEntries(new URLSearchParams(listOfShortenedPath(path)!.split('?')[1])))
    expect(filters('/bund/antraege/XXVIII')).toMatchObject({ weg: ['klubs'], gp: 'XXVIII' })
    expect(filters('/bund/ausschussantraege')).toMatchObject({ weg: ['ausschuesse'] })
    expect(filters('/bund/staatsvertraege')).toMatchObject({ norm: 'staatsvertrag' })
    expect(filters('/bund/gesetze')).toMatchObject({ stations: ['bgbl'], norm: 'gesetz' })
    for (const kind of ANLIEGEN_KINDS) {
      const query = new URLSearchParams(listOfShortenedPath(bundPagePath(kind))!.split('?')[1])
      expect(anliegenArtOf(query.get('art')), kind).toBe(kind)
    }
  })

  it('names none where no list holds the kind, and none for a page', () => {
    // `/bund/entwuerfe` is a list itself, and `/bund/entwuerfe/<GP>` the 404 `/entwuerfe/<GP>` was.
    for (const path of [
      '/', '/bund', '/bund/entwuerfe', '/bund/entwuerfe/XXVIII', '/bund/anliegen', '/bund/petitionen/XXVIII/3', '/bund/vorlagen/quatsch', '/bund/quatsch', '/bund/gesetze/XXVIII',
      '/laender', '/laender/alle', '/laender/salzburg', '/laender/quatsch/entwuerfe', '/laender/salzburg/quatsch', '/laender/salzburg/entwuerfe/2026/x',
      '/eu', '/eu/anliegen', '/eu/quatsch', '/eu/initiativen/2024', '/entwuerfe', '', 'bund/petitionen', '//bund/petitionen', '/bund/petitionen/%E0%A4%A',
    ]) expect(listOfShortenedPath(path), path).toBeNull()
  })
})

describe('what an old or a shortened address leads to', () => {
  /** `app/pages/bund/entwuerfe/[gp]/[inr].vue` or `server/routes/….get.ts` as a pattern for the addresses it answers. */
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))
  const calendars = files(join(ROOT, 'server/routes')).filter((f) => f.endsWith('frist.ics.get.ts')).map((f) => {
    const route = relative(join(ROOT, 'server/routes'), f).split(sep).join('/').replace(/\.get\.ts$/, '')
    return new RegExp(`^/${route.replace(/\./g, '\\.').replace(/\[[a-z]+\]/g, '[^/]+')}$`)
  })

  it('exists: a page of the site or a calendar route', () => {
    expect(calendars.length).toBe(3)
    for (const [from, to] of EVERY) {
      const path = to.split('?')[0]!
      if (path.endsWith('/frist.ics')) {
        expect(calendars.some((c) => c.test(path)), `${from} → ${to}`).toBe(true)
        continue
      }
      const template = SITE_PAGE_TEMPLATES.some((t) => new RegExp(`^${t.replace(/\[[a-z]+\]/g, '[^/]+')}$`).test(path))
      expect(template, `${from} → ${to}`).toBe(true)
      // Niederösterreich names its drafts in words, so `isSitePage` takes none (`sitePages.ts`).
      if (!path.startsWith('/laender/niederoesterreich/entwuerfe/')) expect(isSitePage(path), to).toBe(true)
    }
  })

  it('has not gone away itself: one step, never a chain', () => {
    for (const [from, to] of EVERY) {
      expect(successorPath(to.split('?')[0]!), `${from} → ${to}`).toBeNull()
      expect(listOfShortenedPath(to.split('?')[0]!), `${from} → ${to}`).toBeNull()
    }
  })

  it('is no page file any more', () => {
    for (const folder of ['entwuerfe', 'bundesrecht', 'anliegen']) {
      expect(existsSync(join(ROOT, 'app/pages', folder)), folder).toBe(false)
      expect(existsSync(join(ROOT, 'server/routes', folder)), folder).toBe(false)
    }
    expect(readdirSync(join(ROOT, 'app/pages/eu-recht'))).toEqual(['index.vue'])
  })

  it('is written nowhere else: no path rule is left in the config', () => {
    const rules = readFileSync(join(ROOT, 'nuxt.config.ts'), 'utf8').match(/'[^']+': \{ redirect:/g)
    expect(rules).toEqual(["'/api/ohne-begutachtung': { redirect:"])
  })
})

describe('the links of today', () => {
  it('point at no address that has gone away, whichever helper builds them', () => {
    const items: ProcedureItemKind[] = ['regierungsvorlage', 'initiativantrag', 'ausschussantrag', 'bundesratsantrag', 'staatsvertrag']
    const built = [
      draftPath('XXVIII', 88),
      risDraftPath(RIS),
      ...items.map((kind) => itemPath('XXVIII', kind, 12)),
      bundPagePath('gesetz', 2026, 57),
      ...ANLIEGEN_KINDS.map((kind) => anliegenPath(anliegenRootOf(kind === 'petition-bundesrat' ? 'BR' : 'XXVIII', kind, '3')!)),
      ...LAND_CODES.flatMap((land) => [landDraftPath(land, `${land}-${LAND_NUMBER[land]}`), landLawPath(land, { year: 2026, number: 57 })]),
      ...LAND_ANTRAEGE_FOLLOWED.map((land) => landAntragPath(land, 'xix-1784-1')),
      ...['32024L1069', '32022R2554', '32023D2749', '32008F0913'].map((celex) => euActPath(celex)!),
      euInitiativePath(13192)!, euProposalPath(2026, 780)!, euCitizensInitiativePath(2022, 2)!,
    ]
    expect(new Set(built).size).toBe(built.length)
    for (const path of built) {
      expect(successorPath(path) ?? listOfShortenedPath(path), path).toBeNull()
      if (!path.startsWith('/laender/niederoesterreich/entwuerfe/')) expect(isSitePage(path), path).toBe(true)
    }
  })

  it('nor does a page „Feedback" names as changed (`site-changes.json`)', () => {
    const where = JSON.stringify(siteChanges).match(/"where":"[^"]+"/g)?.map((m) => m.slice(9, -1)) ?? []
    expect(where.length).toBeGreaterThan(0)
    for (const path of where) expect(successorPath(path.split(/[?#]/)[0]!), path).toBeNull()
  })
})
