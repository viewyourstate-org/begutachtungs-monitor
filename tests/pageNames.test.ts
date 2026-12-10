import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { euWegePath } from '../shared/utils/eu'
import { SITE_PAGE_TEMPLATES } from '../shared/utils/sitePages'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '../shared/utils/pageNames'
import { WEGE_PAGES } from '../app/utils/wege'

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

  it('writes the routes pages at the addresses their copy names', () => {
    expect(Object.keys(PAGE_NAME_DE)).toContain(euWegePath())
    for (const page of Object.values(WEGE_PAGES)) {
      expect(PAGE_NAME_DE[page.path as keyof typeof PAGE_NAME_DE]).toBe(page.title)
    }
  })

  it('is the H1 of the pages whose name is written in the list', () => {
    const pages = { '/bund': 'bund/index.vue', '/laender': 'laender/index.vue', '/ueber': 'ueber.vue', '/impressum': 'impressum.vue', '/datenschutz': 'datenschutz.vue', '/feedback': 'feedback.vue' } as const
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
