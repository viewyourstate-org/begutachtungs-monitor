/**
 * The site search's groups (`app/utils/siteSearch.ts`, 10.12.2026): by
 * level, top down as the header, each linking into its own list with the
 * term set — never into one of the list addresses the levels replaced.
 */
import { describe, expect, it } from 'vitest'
import { ANLIEGEN_PATH, ANLIEGEN_SECTION_DE } from '../shared/utils/anliegen'
import { LAND_CODES } from '../shared/utils/laender'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_VORHABEN_PATH, LAENDER_DRAFTS_PATH, SITE_LEVELS, SITE_LEVEL_LABEL_DE } from '../shared/utils/levelPaths'
import { EU_ECI_LIST_DE } from '../app/utils/euEciList'
import { EU_FENSTER_DE } from '../app/utils/euFenster'
import { EU_MAP_HEADING_DE, EU_RESTATING_DE } from '../app/utils/euKarte'
import { EU_UMSETZUNG_DE } from '../app/utils/euUmsetzung'
import { SEARCH_DE, SEARCH_DRAFT_SOURCES, SEARCH_GROUPS, SEARCH_LEVELS, actSearch, searchGroup, searchGroupLink } from '../app/utils/siteSearch'

describe('the site search groups', () => {
  it('stand by level, top down, with their names, lists and anchors', () => {
    expect(SEARCH_GROUPS.map((g) => [g.level, g.heading, g.path, g.anchor])).toEqual([
      ['eu', EU_FENSTER_DE.heading, EU_VORHABEN_PATH, 'eu-fenster'],
      ['eu', EU_UMSETZUNG_DE.heading, EU_COUNTRY_PATH, 'eu-umsetzung'],
      ['eu', EU_MAP_HEADING_DE, EU_COUNTRY_PATH, 'eu-akte-heading'],
      ['eu', EU_RESTATING_DE.heading, EU_COUNTRY_PATH, 'eu-wiederholt-heading'],
      ['eu', EU_ECI_LIST_DE.heading, EU_ANLIEGEN_PATH, null],
      ['bund', SEARCH_DE.drafts.heading, BUND_DRAFTS_PATH, null],
      ['bund', ANLIEGEN_SECTION_DE, BUND_ANLIEGEN_PATH, null],
      ['laender', SEARCH_DE.drafts.heading, LAENDER_DRAFTS_PATH, null],
    ])
  })

  it('are headed by the header\'s level words, in its order', () => {
    expect(SEARCH_LEVELS.map((l) => l.level)).toEqual([...SITE_LEVELS])
    expect(SEARCH_LEVELS.map((l) => l.heading)).toEqual(SITE_LEVELS.map((l) => SITE_LEVEL_LABEL_DE[l]))
    expect(SEARCH_LEVELS.flatMap((l) => l.groups)).toEqual([...SEARCH_GROUPS])
  })

  it('link into their list with the term set', () => {
    expect(searchGroupLink(searchGroup('fenster'), 'Wasser')).toEqual({ path: EU_VORHABEN_PATH, query: { q: 'Wasser' }, hash: '#eu-fenster' })
    expect(searchGroupLink(searchGroup('eci'), 'Wasser')).toEqual({ path: EU_ANLIEGEN_PATH, query: { q: 'Wasser' } })
    expect(searchGroupLink(searchGroup('bund-entwuerfe'), 'Wasser')).toEqual({ path: BUND_DRAFTS_PATH, query: { q: 'Wasser' } })
    expect(searchGroupLink(searchGroup('bund-anliegen'), 'Wasser')).toEqual({ path: BUND_ANLIEGEN_PATH, query: { q: 'Wasser', alle: '1' } })
    expect(searchGroupLink(searchGroup('laender-entwuerfe'), 'Wasser')).toEqual({ path: LAENDER_DRAFTS_PATH, query: { q: 'Wasser' } })
  })

  it('never link to a list address the levels replaced', () => {
    // `/eu-recht` is a page again (10.12.2026), „EU-Recht in Österreich".
    const old = ['/entwuerfe', ANLIEGEN_PATH]
    for (const g of SEARCH_GROUPS) {
      const { path } = searchGroupLink(g, 'x')
      for (const o of old) expect(path === o || path.startsWith(`${o}/`), `${g.id} → ${path}`).toBe(false)
    }
  })

  it('give the draft lists their pages\' sources: the Bund alone, the nine Länder without it', () => {
    expect(SEARCH_DRAFT_SOURCES['bund-entwuerfe']).toEqual({ bund: true, laender: [] })
    expect(SEARCH_DRAFT_SOURCES['laender-entwuerfe']).toEqual({ bund: false, laender: [...LAND_CODES] })
  })
})

describe('actSearch', () => {
  it('is a gap, not an empty answer, while the map is not built', () => {
    const [acts, restating] = actSearch({ builtAt: null, acts: [], restatingOnly: [] }, 'x', '2026-12-10')
    expect(acts.hits).toBeNull()
    expect(restating.hits).toBeNull()
    expect(actSearch(null, 'x', '2026-12-10').map((a) => a.hits)).toEqual([null, null])
  })

  it('answers for the two act lists on the EU page', () => {
    const answers = actSearch({ builtAt: '2026-12-10T00:00:00Z', acts: [], restatingOnly: [] }, 'x', '2026-12-10')
    expect(answers.map((a) => [a.group.id, a.hits])).toEqual([['akte', []], ['wiederholt', []]])
  })
})
