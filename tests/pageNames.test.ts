import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SITE_PAGE_TEMPLATES } from '../shared/utils/sitePages'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '../shared/utils/pageNames'
import { WEGE_PAGE } from '../app/utils/wege'

/**
 * The site's page names stand in one list (09.12.2026), held against the
 * pages there are: `SITE_PAGE_TEMPLATES` is itself held against
 * `app/pages` (`tests/sitePages.test.ts`), so a new page without a
 * changing part fails here until it has a name.
 */
describe('PAGE_NAME_DE', () => {
  const fixedPages = SITE_PAGE_TEMPLATES.filter((t) => !t.includes('['))

  it('names every page without a changing part, and no other address', () => {
    expect(Object.keys(PAGE_NAME_DE).sort()).toEqual([...fixedPages].sort())
  })

  it('writes the routes page at the address its copy names, and the old EU page no more (10.12.2026)', () => {
    expect(PAGE_NAME_DE[WEGE_PAGE.path as keyof typeof PAGE_NAME_DE]).toBe(WEGE_PAGE.title)
    expect(Object.keys(PAGE_NAME_DE)).not.toContain('/eu-recht/wege')
  })

  it('is the H1 of the pages whose name is written in the list', () => {
    const pages = { '/bund/entwuerfe': 'bund/entwuerfe.vue', '/laender/alle': 'laender/alle.vue', '/ueber': 'ueber.vue', '/impressum': 'impressum.vue', '/datenschutz': 'datenschutz.vue', '/feedback': 'feedback.vue' } as const
    for (const [path, file] of Object.entries(pages)) {
      const source = readFileSync(join(import.meta.dirname, '..', 'app', 'pages', file), 'utf8')
      expect(source, file).toMatch(new RegExp(`<h1 class="page-title">\\s*\\{\\{ PAGE_NAME_DE\\['${path}'\\] \\}\\}\\s*</h1>`))
    }
  })

  it('gives a search title only where it differs from the name', () => {
    for (const [path, title] of Object.entries(PAGE_SEARCH_TITLE_DE)) {
      expect(title).not.toBe(PAGE_NAME_DE[path as keyof typeof PAGE_SEARCH_TITLE_DE])
    }
  })
})
