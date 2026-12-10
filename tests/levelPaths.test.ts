import { describe, expect, it } from 'vitest'
import { ANLIEGEN_SECTION_DE } from '../shared/utils/anliegen'
import { EU_PAGE_TITLE_DE, euPath } from '../shared/utils/eu'
import { LAND_CODES } from '../shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_BACK_DE,
  BUND_PATH,
  EU_ANLIEGEN_PATH,
  EU_PATH,
  LAENDER_PATH,
  LEVEL_PAGE_NAME_DE,
  SITE_LEVELS,
  SITE_LEVEL_LABEL_DE,
  landBackDe,
  landListNameDe,
  landListPath,
  landOfListSlug,
  levelOfPath,
  levelPartPath,
  listPathOfSources,
} from '../shared/utils/levelPaths'

describe('the levels', () => {
  it('stand top down with the words of levels.ts', () => {
    expect(SITE_LEVELS).toEqual(['eu', 'bund', 'laender'])
    expect(SITE_LEVELS.map((l) => SITE_LEVEL_LABEL_DE[l])).toEqual(['EU', 'Bund', 'Länder'])
  })
})

describe('the addresses', () => {
  it('of the halves of the EU and the Bund', () => {
    expect(levelPartPath('bund', 'entwuerfe')).toBe('/bund')
    expect(levelPartPath('bund', 'anliegen')).toBe('/bund/anliegen')
    expect(levelPartPath('eu', 'entwuerfe')).toBe('/eu')
    expect(levelPartPath('eu', 'anliegen')).toBe('/eu/anliegen')
    expect([BUND_PATH, BUND_ANLIEGEN_PATH, LAENDER_PATH, EU_PATH, EU_ANLIEGEN_PATH]).toEqual([
      '/bund',
      '/bund/anliegen',
      '/laender',
      '/eu',
      '/eu/anliegen',
    ])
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
    expect(listPathOfSources('bund')).toBe('/bund')
    expect(listPathOfSources('bund,sbg')).toBe('/bund')
    expect(listPathOfSources('sbg,bund,t')).toBe('/bund')
  })

  it('to one Land\'s list for exactly one Land, to the Länder\'s for several', () => {
    expect(listPathOfSources('sbg')).toBe('/laender/salzburg')
    expect(listPathOfSources('SBG, unbekannt')).toBe('/laender/salzburg')
    expect(listPathOfSources('sbg,t')).toBe('/laender')
    expect(listPathOfSources(LAND_CODES.join(','))).toBe('/laender')
  })

  it('to the Bund\'s list for a value that names no source', () => {
    for (const value of [undefined, null, '', 'x', ',,']) expect(listPathOfSources(value), String(value)).toBe('/bund')
  })
})

describe('the page names', () => {
  it('stand by address and read the existing names', () => {
    expect(LEVEL_PAGE_NAME_DE).toEqual({
      '/bund': 'Entwürfe des Bundes',
      '/bund/anliegen': ANLIEGEN_SECTION_DE,
      '/laender': 'Entwürfe der Länder',
      '/eu': EU_PAGE_TITLE_DE,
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
    expect(levelOfPath('/entwuerfe/salzburg/35442')).toBe('laender')
    expect(levelOfPath('/entwuerfe/wien/lgbl/2026/5')).toBe('laender')
  })

  it('Bund: the new pages, a Bund draft, a RIS record, an item, an Anliegen, a law', () => {
    expect(levelOfPath('/bund')).toBe('bund')
    expect(levelOfPath('/bund/anliegen')).toBe('bund')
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
    expect(BUND_BACK_DE).toEqual({ to: BUND_PATH, label: 'Alle Entwürfe des Bundes' })
    expect(landBackDe('sbg')).toEqual({ to: '/laender/salzburg', label: 'Alle Entwürfe des Landes Salzburg' })
    for (const land of LAND_CODES) expect(landBackDe(land).to).toBe(landListPath(land))
  })
})
