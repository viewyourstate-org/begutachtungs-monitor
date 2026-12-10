import { describe, expect, it } from 'vitest'
import { ANLIEGEN_SECTION_DE } from '../shared/utils/anliegen'
import { euPath } from '../shared/utils/eu'
import { LAND_CODES, LAND_SLUG } from '../shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_BACK_DE,
  BUND_DRAFTS_PATH,
  BUND_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LAENDER_PATH,
  LEVEL_PAGE_NAME_DE,
  SITE_LEVELS,
  SITE_LEVEL_LABEL_DE,
  SITE_LEVEL_PATH,
  landBackDe,
  landListNameDe,
  landListPath,
  landOfListSlug,
  levelBackDe,
  levelOfPath,
  listPathOfSources,
} from '../shared/utils/levelPaths'

describe('the levels', () => {
  it('stand top down with the words of levels.ts', () => {
    expect(SITE_LEVELS).toEqual(['eu', 'bund', 'laender'])
    expect(SITE_LEVELS.map((l) => SITE_LEVEL_LABEL_DE[l])).toEqual(['EU', 'Bund', 'Länder'])
  })
})

describe('the addresses', () => {
  it('of the levels\' own pages, the header\'s links (10.12.2026)', () => {
    expect([EU_PATH, BUND_PATH, LAENDER_PATH]).toEqual(['/eu', '/bund', '/laender'])
    expect(SITE_LEVELS.map((l) => SITE_LEVEL_PATH[l])).toEqual(['/eu', '/bund', '/laender'])
  })

  it('of the lists, one step below their level, and of „EU-Recht in Österreich“ at the EU\'s base (10.12.2026)', () => {
    expect([BUND_DRAFTS_PATH, BUND_ANLIEGEN_PATH, LAENDER_DRAFTS_PATH, EU_VORHABEN_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH]).toEqual([
      '/bund/entwuerfe',
      '/bund/anliegen',
      '/laender/alle',
      '/eu/vorhaben',
      '/eu/anliegen',
      '/eu-recht',
    ])
    expect(EU_COUNTRY_PATH).toBe(euPath())
  })

  it('of all Länder\'s list never meets a Land\'s: no slug is `alle`', () => {
    expect(Object.values(LAND_SLUG)).not.toContain(LAENDER_DRAFTS_PATH.slice(`${LAENDER_PATH}/`.length))
    expect(landOfListSlug('alle')).toBeNull()
  })

  it('of a Land, round trip for all nine', () => {
    expect(landListPath('sbg')).toBe('/laender/salzburg')
    expect(landListPath('noe')).toBe('/laender/niederoesterreich')
    expect(LAND_CODES).toHaveLength(9)
    for (const land of LAND_CODES) {
      const slug = landListPath(land).slice(`${LAENDER_PATH}/`.length)
      expect(landOfListSlug(slug)).toBe(land)
    }
  })

  it('finds no Land for anything but a lowercase slug', () => {
    expect(landOfListSlug('Salzburg')).toBeNull()
    expect(landOfListSlug('sbg')).toBeNull()
    expect(landOfListSlug('')).toBeNull()
  })
})

describe('listPathOfSources: where an old link\'s `?quellen=` leads (10.12.2026)', () => {
  it('to the Bund\'s list wherever the Bund is named', () => {
    expect(listPathOfSources('bund')).toBe('/bund/entwuerfe')
    expect(listPathOfSources('bund,sbg')).toBe('/bund/entwuerfe')
    expect(listPathOfSources('sbg,bund,t')).toBe('/bund/entwuerfe')
  })

  it('to one Land\'s list for exactly one Land, to the Länder\'s for several', () => {
    expect(listPathOfSources('sbg')).toBe('/laender/salzburg')
    expect(listPathOfSources('SBG, unbekannt')).toBe('/laender/salzburg')
    expect(listPathOfSources('sbg,t')).toBe('/laender/alle')
    expect(listPathOfSources(LAND_CODES.join(','))).toBe('/laender/alle')
  })

  it('to the Bund\'s list for a value that names no source', () => {
    for (const value of [undefined, null, '', 'x', ',,']) expect(listPathOfSources(value), String(value)).toBe('/bund/entwuerfe')
  })
})

describe('the page names', () => {
  it('stand by address and read the existing names', () => {
    expect(LEVEL_PAGE_NAME_DE).toEqual({
      '/bund/entwuerfe': 'Entwürfe des Bundes',
      '/bund/anliegen': ANLIEGEN_SECTION_DE,
      '/laender/alle': 'Entwürfe der Länder',
      '/eu/vorhaben': 'Vorhaben der EU',
      '/eu/anliegen': 'Anliegen an die EU',
    })
    expect(landListNameDe('sbg')).toBe('Entwürfe des Landes Salzburg')
    expect(landListNameDe('w')).toBe('Entwürfe des Landes Wien')
  })
})

describe('levelOfPath', () => {
  it('EU: the new pages and every page under the EU base but its routes', () => {
    expect(levelOfPath('/eu')).toBe('eu')
    expect(levelOfPath('/eu/anliegen')).toBe('eu')
    expect(levelOfPath('/eu/vorhaben')).toBe('eu')
    expect(levelOfPath(euPath())).toBe('eu')
    expect(levelOfPath('/eu-recht/richtlinie/2024/1760')).toBe('eu')
    expect(levelOfPath(euPath('initiative', 13192))).toBe('eu')
  })

  it('Wege: /wege with its groups and rows, the one page of ways since 10.12.2026', () => {
    expect(levelOfPath('/wege')).toBe('wege')
    expect(levelOfPath('/wege/')).toBe('wege')
    expect(levelOfPath('/wege#eu')).toBe('wege')
    expect(levelOfPath('/wege?weg=eu-richtlinie')).toBe('wege')
  })

  it('Länder: the new pages and a Land draft or law', () => {
    expect(levelOfPath('/laender')).toBe('laender')
    expect(levelOfPath('/laender/salzburg')).toBe('laender')
    expect(levelOfPath('/laender/alle')).toBe('laender')
    expect(levelOfPath('/entwuerfe/salzburg/35442')).toBe('laender')
    expect(levelOfPath('/entwuerfe/wien/lgbl/2026/5')).toBe('laender')
  })

  it('Bund: the new pages, a Bund draft, a RIS record, an item, an Anliegen, a law', () => {
    expect(levelOfPath('/bund')).toBe('bund')
    expect(levelOfPath('/bund/anliegen')).toBe('bund')
    expect(levelOfPath('/bund/entwuerfe')).toBe('bund')
    expect(levelOfPath('/entwuerfe/XXVIII/165')).toBe('bund')
    expect(levelOfPath('/entwuerfe/BEGUT_123')).toBe('bund')
    expect(levelOfPath('/entwuerfe/XXVIII/RV/123')).toBe('bund')
    expect(levelOfPath('/anliegen/XXVIII/PET/18')).toBe('bund')
    expect(levelOfPath('/bundesrecht/2026/5')).toBe('bund')
  })

  it('none: the homepage, the data pages, the search, the legal pages and the old lists', () => {
    for (const path of ['/', '/daten', '/zahlen', '/suche', '/impressum', '/datenschutz', '/quellen', '/ueber', '/entwuerfe', '/anliegen', '/entwuerfe/', '/anliegen/']) {
      expect(levelOfPath(path), path).toBeNull()
    }
  })

  it('ignores trailing slashes, query and hash, and never matches a prefix of a word', () => {
    expect(levelOfPath('/bund/')).toBe('bund')
    expect(levelOfPath('/laender/salzburg/')).toBe('laender')
    expect(levelOfPath('/entwuerfe/XXVIII/165/')).toBe('bund')
    expect(levelOfPath('/eu/?x=1')).toBe('eu')
    expect(levelOfPath('/bund?quellen=bund#liste')).toBe('bund')
    expect(levelOfPath('/bundesrecht')).toBeNull()
    expect(levelOfPath('/wegebau')).toBeNull()
  })
})

describe('the back links of a page of one draft or law', () => {
  it('lead to the list of its level, by name', () => {
    expect(BUND_BACK_DE).toEqual({ to: '/bund/entwuerfe', label: 'Alle Entwürfe des Bundes' })
    expect(landBackDe('sbg')).toEqual({ to: '/laender/salzburg', label: 'Alle Entwürfe des Landes Salzburg' })
    for (const land of LAND_CODES) expect(landBackDe(land).to).toBe(landListPath(land))
  })
})

describe('the back link of a level\'s list pages and its Anliegen (10.12.2026)', () => {
  it('leads to the level\'s own page, by the header\'s word', () => {
    expect(levelBackDe('eu')).toEqual({ to: '/eu', label: 'EU' })
    expect(levelBackDe('bund')).toEqual({ to: '/bund', label: 'Bund' })
    expect(levelBackDe('laender')).toEqual({ to: '/laender', label: 'Länder' })
  })
})
