import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RIS_ID_RE } from '../shared/utils/risConsultations'
import { isSitePage, RIS_ISSUED_ID_RE, SITE_PAGE_TEMPLATES } from '../shared/utils/sitePages'

/**
 * Which addresses are pages of this site (`shared/utils/sitePages.ts`,
 * 02.12.2026). An entry of „Feedback zum Monitor" is published with the
 * page it was written on only when this says so, so two things cost: a
 * path that carries somebody's words and passes, and a page of the site
 * the list forgot.
 */

const PAGES_DIR = join(import.meta.dirname, '..', 'app', 'pages')

function pageFiles(dir = PAGES_DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    return e.isDirectory() ? pageFiles(path) : e.name.endsWith('.vue') ? [path] : []
  })
}

/** `app/pages/bund/entwuerfe/[gp]/[inr].vue` → `/bund/entwuerfe/[gp]/[inr]`; `index.vue` is its folder. */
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

  it('checks a number by the rule its page does: no page writes a format of its own', () => {
    // Until 25.12.2026 each Land's page wrote its format out and `sitePages.ts` held a copy; both ask
    // `pageNumbers.ts` now. A page with a format of its own again would take addresses this list refuses.
    const own = pageFiles().filter((file) => /\/\^.+\$\/i?\.test\(/.test(readFileSync(file, 'utf8')))
    expect(own.map(templateOf)).toEqual([])
  })
})

describe('isSitePage', () => {
  it('takes the pages a reader can be on', () => {
    for (const path of [
      '/', '/bund', '/laender', '/laender/salzburg', '/laender/niederoesterreich', '/suche', '/zahlen', '/feedback', '/eu-recht/wege', '/datenschutz',
      '/bund/anliegen', '/eu', '/eu/anliegen', '/bund/entwuerfe', '/eu/vorhaben', '/laender/alle',
      '/bund/entwuerfe/XXVIII/12', '/bund/entwuerfe/xxviii/12',
      '/bund/vorlagen/XXVIII/129', '/bund/antraege/XXVIII/7', '/bund/ausschussantraege/XXVIII/14', '/bund/bundesratsantraege/XXVII/389', '/bund/staatsvertraege/XXVIII/119',
      '/bund/entwuerfe/BEGUT_COO_2026_100_2_1234567', '/bund/entwuerfe/BEGUT_000F68C6_EE0B_466F_AEEE_920FB6B6767A',
      '/bund/buergerinitiativen/XXVIII/5', '/bund/petitionen/XXVIII/21', '/bund/volksbegehren/XXVIII/98', '/bund/bundesratspetitionen/3',
      '/bund/gesetze/2026/57',
      '/laender/salzburg/entwuerfe/35442', '/laender/wien/entwuerfe/2026012', '/laender/tirol/entwuerfe/2026-123',
      '/laender/kaernten/entwuerfe/lt12-34-2026', '/laender/vorarlberg/entwuerfe/123456',
      '/laender/burgenland/entwuerfe/0123456789abcdef0123456789abcdef',
      '/laender/steiermark/entwuerfe/18-0123abcd-0123-abcd-0123-0123456789ab',
      '/laender/steiermark/antraege/xix-1784-1',
      '/laender/salzburg/gesetze/2026/57', '/laender/niederoesterreich/gesetze/2025/4',
      '/eu/richtlinien/2022/2555', '/eu/vorschlaege/2026/780', '/eu/initiativen/13192',
      '/eu/buergerinitiativen/2022/2',
    ]) expect(isSitePage(path), path).toBe(true)
  })

  it('takes a path with one slash at its end, as the router does', () => {
    expect(isSitePage('/suche/')).toBe(true)
    expect(isSitePage('/bund/entwuerfe/XXVIII/12/')).toBe(true)
    expect(isSitePage('/suche//')).toBe(false)
  })

  it('refuses words in any changing part: this is what a request written by hand can send', () => {
    for (const path of [
      '/Brunhilde-Zwiebelmayr-aus-Linz',
      '/bund/entwuerfe/Brunhilde-Zwiebelmayr',
      '/bund/entwuerfe/XXVIII/Brunhilde',
      '/bund/entwuerfe/Brunhilde/12',
      '/bund/Brunhilde/XXVIII/12',
      '/laender/salzburg/entwuerfe/Brunhilde',
      '/laender/tirol/entwuerfe/2026-Brunhilde',
      '/laender/salzburg/gesetze/2026/Brunhilde',
      '/laender/steiermark/antraege/Brunhilde',
      '/laender/Brunhilde/entwuerfe/12',
      '/bund/petitionen/XXVIII/Brunhilde',
      '/bund/bundesratspetitionen/Brunhilde',
      '/bund/gesetze/Brunhilde/57',
      '/eu/Brunhilde/2022/2555',
      '/eu/initiativen/Brunhilde',
      '/eu/vorschlaege/2026/Brunhilde',
      '/zahlen/Brunhilde',
      '/laender/Brunhilde',
      '/laender/sbg',
    ]) expect(isSitePage(path), path).toBe(false)
  })

  it('takes a motion only of a Land whose motions have a page', () => {
    expect(isSitePage('/laender/wien/antraege/xix-1784-1')).toBe(true)
    expect(isSitePage('/laender/tirol/antraege/xix-1784-1')).toBe(false)
  })

  it('takes no draft of Niederösterreich: the Land names its pages in words', () => {
    expect(isSitePage('/laender/niederoesterreich/entwuerfe/VO_NatSchG_Aenderung')).toBe(false)
    expect(isSitePage('/laender/niederoesterreich/entwuerfe/Brunhilde_Zwiebelmayr_aus_Linz')).toBe(false)
  })

  it('takes a RIS record only with an id in a format RIS issues, though the route takes any letters', () => {
    const made = 'BEGUT_Brunhilde_Zwiebelmayr_aus_Linz'
    expect(RIS_ID_RE.test(made)).toBe(true)
    expect(isSitePage(`/bund/entwuerfe/${made}`)).toBe(false)
    expect(RIS_ISSUED_ID_RE.test('BEGUT_COO_2026_100_2_1234567')).toBe(true)
  })

  it('refuses what is no plain path of this site', () => {
    for (const path of ['', 'suche', '/entwuerf', '/laender/salzburg/12', '//evil.example/suche', '/suche?q=Brunhilde', '/suche#x', '/Suche', '/bund/entwuerfe/XXVIII/12/x', '/api/drafts'])
      expect(isSitePage(path), path).toBe(false)
  })
})

describe('the moved pages', () => {
  it('stay pages of the site, so an entry written on one before the move keeps its page', () => {
    for (const path of [
      // The lists (10.12.2026).
      '/entwuerfe', '/anliegen', '/eu-recht/wege', '/entwuerfe/',
      // The pages of one thing (25.12.2026).
      '/entwuerfe/XXVIII/12', '/entwuerfe/xxviii/12', '/entwuerfe/BEGUT_COO_2026_100_2_1234567', '/entwuerfe/XXVIII/vorlage/129',
      '/entwuerfe/salzburg/35442', '/entwuerfe/tirol/lgbl/2024/3', '/entwuerfe/steiermark/antrag/xix-1784-1',
      '/bundesrecht/2026/57', '/anliegen/XXVIII/buergerinitiative/5', '/anliegen/BR/petition-bundesrat/3',
      '/eu-recht/richtlinie/2022/2555', '/eu-recht/vorschlag/2026/780', '/eu-recht/initiative/13192', '/eu-recht/buergerinitiative/2022/2',
    ]) expect(isSitePage(path), path).toBe(true)
    // „EU-Recht in Österreich" kept its address: a page, not a move.
    expect(isSitePage('/eu-recht')).toBe(true)
  })

  it('carry no words either: what an old address was refused for, it still is', () => {
    for (const path of [
      '/entwuerfe/Brunhilde', '/entwuerfe/Brunhilde/12', '/entwuerfe/XXVIII/Brunhilde', '/entwuerfe/XXVIII/Brunhilde/12',
      '/entwuerfe/BEGUT_Brunhilde_Zwiebelmayr_aus_Linz', '/entwuerfe/salzburg/Brunhilde', '/entwuerfe/salzburg/lgbl/2026/Brunhilde',
      '/entwuerfe/niederoesterreich/Brunhilde_Zwiebelmayr_aus_Linz', '/entwuerfe/steiermark/antrag/Brunhilde',
      '/anliegen/XXVIII/Brunhilde/5', '/bundesrecht/Brunhilde/57', '/eu-recht/Brunhilde', '/eu-recht/Brunhilde/2022/2555',
      '/datenlage/Brunhilde', '/bund/vorlagen/Brunhilde',
    ]) expect(isSitePage(path), path).toBe(false)
  })
})
