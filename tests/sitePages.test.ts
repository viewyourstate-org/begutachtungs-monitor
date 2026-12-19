import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RIS_ID_RE } from '../shared/utils/risConsultations'
import { isSitePage, RIS_ISSUED_ID_RE, SITE_PAGE_TEMPLATES } from '../shared/utils/sitePages'
import { MOVED_PAGES, movedPageSuccessor } from '../shared/utils/movedPages'

/**
 * Which addresses are pages of this site (`shared/utils/sitePages.ts`,
 * 02.12.2026). An entry of „Feedback zum Monitor" is published with the
 * page it was written on only when this says so, so two things cost: a
 * path that carries somebody's words and passes, and a page of the site
 * the list forgot.
 */

const PAGES_DIR = join(import.meta.dirname, '..', 'app', 'pages')
const SOURCE = readFileSync(join(import.meta.dirname, '..', 'shared', 'utils', 'sitePages.ts'), 'utf8')

function pageFiles(dir = PAGES_DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    return e.isDirectory() ? pageFiles(path) : e.name.endsWith('.vue') ? [path] : []
  })
}

/** `app/pages/entwuerfe/[gp]/[inr].vue` → `/entwuerfe/[gp]/[inr]`; `index.vue` is its folder. */
function templateOf(file: string): string {
  const parts = relative(PAGES_DIR, file).replace(/\.vue$/, '').split(sep)
  if (parts.at(-1) === 'index') parts.pop()
  return `/${parts.join('/')}`
}

describe('the list of pages', () => {
  it('is the files under app/pages, no more and no fewer', () => {
    expect([...SITE_PAGE_TEMPLATES].sort()).toEqual(pageFiles().map(templateOf).sort())
  })

  it('knows only the two ways a route part is written here: a word, or one name in brackets', () => {
    // An optional or catch-all part (`[[x]]`, `[...x]`) would need a rule of its own in `isSitePage`.
    for (const template of SITE_PAGE_TEMPLATES) {
      for (const part of template.split('/').slice(1)) expect(part, template).toMatch(/^(?:[a-z-]+|\[[a-z]+\])?$/)
    }
  })

  it('holds every regex a page writes into its `validate`, so a changed format fails here', () => {
    const NOT_TAKEN = templateOf(join(PAGES_DIR, 'entwuerfe', 'niederoesterreich', '[id].vue'))
    let found = 0
    for (const file of pageFiles()) {
      if (templateOf(file) === NOT_TAKEN) continue
      const line = readFileSync(file, 'utf8').split('\n').find((l) => l.includes('validate: (route) =>')) ?? ''
      for (const literal of line.match(/\/\^.+?\$\/(?=\.test\()/g) ?? []) {
        expect(SOURCE, `${templateOf(file)}: ${literal}`).toContain(literal)
        found++
      }
    }
    // Eight Länder with a draft number, nine Landesgesetzblätter and the Bundesgesetzblatt with two each, and the seven Landtage whose motions are followed (19.12.2026).
    expect(found).toBe(8 + 9 * 2 + 2 + 7)
  })
})

describe('isSitePage', () => {
  it('takes the pages a reader can be on', () => {
    for (const path of [
      '/', '/bund', '/laender', '/laender/salzburg', '/laender/niederoesterreich', '/suche', '/zahlen', '/feedback', '/eu-recht/wege', '/datenschutz',
      '/bund/anliegen', '/eu', '/eu/anliegen', '/bund/entwuerfe', '/eu/vorhaben', '/laender/alle',
      '/entwuerfe/XXVIII/12', '/entwuerfe/xxviii/12',
      '/entwuerfe/XXVIII/vorlage/129', '/entwuerfe/XXVIII/antrag/7',
      '/entwuerfe/BEGUT_COO_2026_100_2_1234567', '/entwuerfe/BEGUT_000F68C6_EE0B_466F_AEEE_920FB6B6767A',
      '/anliegen/XXVIII/buergerinitiative/5', '/anliegen/BR/petition-bundesrat/3',
      '/bundesrecht/2026/57',
      '/entwuerfe/salzburg/35442', '/entwuerfe/wien/2026012', '/entwuerfe/tirol/2026-123',
      '/entwuerfe/kaernten/lt12-34-2026', '/entwuerfe/vorarlberg/123456',
      '/entwuerfe/burgenland/0123456789abcdef0123456789abcdef',
      '/entwuerfe/steiermark/18-0123abcd-0123-abcd-0123-0123456789ab',
      '/entwuerfe/salzburg/lgbl/2026/57', '/entwuerfe/niederoesterreich/lgbl/2025/4',
      '/eu-recht/richtlinie/2022/2555', '/eu-recht/vorschlag/2026/780', '/eu-recht/initiative/13192',
      '/eu-recht/buergerinitiative/2022/2',
    ]) expect(isSitePage(path), path).toBe(true)
  })

  it('takes a path with one slash at its end, as the router does', () => {
    expect(isSitePage('/suche/')).toBe(true)
    expect(isSitePage('/entwuerfe/XXVIII/12/')).toBe(true)
    expect(isSitePage('/suche//')).toBe(false)
  })

  it('refuses words in any changing part: this is what a request written by hand can send', () => {
    for (const path of [
      '/Brunhilde-Zwiebelmayr-aus-Linz',
      '/entwuerfe/Brunhilde-Zwiebelmayr',
      '/entwuerfe/XXVIII/Brunhilde',
      '/entwuerfe/Brunhilde/12',
      '/entwuerfe/XXVIII/Brunhilde/12',
      '/entwuerfe/salzburg/Brunhilde',
      '/entwuerfe/tirol/2026-Brunhilde',
      '/entwuerfe/salzburg/lgbl/2026/Brunhilde',
      '/anliegen/XXVIII/Brunhilde/5',
      '/bundesrecht/Brunhilde/57',
      '/eu-recht/Brunhilde/2022/2555',
      '/eu-recht/initiative/Brunhilde',
      '/eu-recht/vorschlag/2026/Brunhilde',
      '/zahlen/Brunhilde',
      '/laender/Brunhilde',
      '/laender/sbg',
    ]) expect(isSitePage(path), path).toBe(false)
  })

  it('takes no draft of Niederösterreich: the Land names its pages in words', () => {
    expect(isSitePage('/entwuerfe/niederoesterreich/VO_NatSchG_Aenderung')).toBe(false)
    expect(isSitePage('/entwuerfe/niederoesterreich/Brunhilde_Zwiebelmayr_aus_Linz')).toBe(false)
  })

  it('takes a RIS record only with an id in a format RIS issues, though the route takes any letters', () => {
    const made = 'BEGUT_Brunhilde_Zwiebelmayr_aus_Linz'
    expect(RIS_ID_RE.test(made)).toBe(true)
    expect(isSitePage(`/entwuerfe/${made}`)).toBe(false)
    expect(RIS_ISSUED_ID_RE.test('BEGUT_COO_2026_100_2_1234567')).toBe(true)
  })

  it('refuses what is no plain path of this site', () => {
    for (const path of ['', 'suche', '/entwuerf', '/laender/salzburg/12', '//evil.example/suche', '/suche?q=Brunhilde', '/suche#x', '/Suche', '/entwuerfe/XXVIII/12/x', '/api/drafts'])
      expect(isSitePage(path), path).toBe(false)
  })
})

describe('the moved pages (10.12.2026)', () => {
  const CONFIG = readFileSync(join(import.meta.dirname, '..', 'nuxt.config.ts'), 'utf8')

  it('are no page file any more, and each successor is one', () => {
    for (const [old, successor] of Object.entries(MOVED_PAGES)) {
      expect(SITE_PAGE_TEMPLATES, old).not.toContain(old)
      expect(SITE_PAGE_TEMPLATES, successor).toContain(successor)
    }
  })

  it('each answer the 301 to the successor this record names', () => {
    for (const [old, successor] of Object.entries(MOVED_PAGES)) {
      expect(CONFIG, old).toContain(`'${old}': { redirect: { to: '${successor}', statusCode: 301 } },`)
    }
  })

  it('stay pages of the site, so an entry written on one before the move keeps its page', () => {
    for (const path of ['/entwuerfe', '/anliegen', '/eu-recht/wege', '/entwuerfe/']) expect(isSitePage(path), path).toBe(true)
    expect(movedPageSuccessor('/entwuerfe')).toBe('/bund/entwuerfe')
    // The EU's ways, on the one page of ways since 10.12.2026.
    expect(movedPageSuccessor('/eu-recht/wege')).toBe('/wege')
    expect(movedPageSuccessor('/anliegen/')).toBe('/bund/anliegen')
    // „EU-Recht in Österreich" kept its address (10.12.2026): a page, not a move.
    expect(movedPageSuccessor('/eu-recht')).toBeNull()
    expect(isSitePage('/eu-recht')).toBe(true)
    // Only the list's own address moved; words below it are still refused.
    expect(movedPageSuccessor('/entwuerfe/Brunhilde')).toBeNull()
    expect(isSitePage('/entwuerfe/Brunhilde')).toBe(false)
    expect(isSitePage('/eu-recht/Brunhilde')).toBe(false)
  })
})
