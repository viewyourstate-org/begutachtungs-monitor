import { describe, expect, it } from 'vitest'
import { anchorSlug, unitAnchorIds, unitAnchorOf } from '../app/utils/unitAnchors'

describe('anchorSlug', () => {
  it('writes umlauts out, § as p, and joins words with one hyphen', () => {
    expect(anchorSlug('§ 19a')).toBe('p-19a')
    expect(anchorSlug('§19a')).toBe('p-19a')
    expect(anchorSlug('§§ 3 und 4')).toBe('pp-3-und-4')
    expect(anchorSlug('Z 10')).toBe('z-10')
    expect(anchorSlug('§ 40.')).toBe('p-40')
    expect(anchorSlug('Änderung des Grundversorgungsgesetzes - Bund 2005')).toBe('aenderung-des-grundversorgungsgesetzes-bund-2005')
    expect(anchorSlug('Straße, Größe, Übung')).toBe('strasse-groesse-uebung')
    expect(anchorSlug('Artikel 1 – Café')).toBe('artikel-1-cafe')
    expect(anchorSlug('  ')).toBe('')
  })

  it('never leaves two hyphens in a row, so `--` stays the joint', () => {
    expect(anchorSlug('a -- b')).toBe('a-b')
    expect(anchorSlug('Kinderbildungs- und -betreuungsgesetz')).toBe('kinderbildungs-und-betreuungsgesetz')
  })

  it('cuts at a word', () => {
    const long = '31. Gesetz vom 25. März 2026, mit dem das Salzburger Kinderbildungs- und -betreuungsgesetz 2019 geändert wird'
    const s = anchorSlug(long, 48)
    expect(s.length).toBeLessThanOrEqual(48)
    expect(s).toBe('31-gesetz-vom-25-maerz-2026-mit-dem-das')
    expect(anchorSlug('abcdefghij', 4)).toBe('abcd')
  })
})

describe('unitAnchorIds', () => {
  it('leaves the law out where the comparison has one', () => {
    expect(unitAnchorIds('textvergleich-gesetz', [
      { group: 'Salzburger Kinderbildungs- und -betreuungsgesetz 2019', unit: '§ 19a' },
      { group: 'Salzburger Kinderbildungs- und -betreuungsgesetz 2019', unit: '§ 22' },
    ])).toEqual(['textvergleich-gesetz--p-19a', 'textvergleich-gesetz--p-22'])
  })

  it('names the law where there are several', () => {
    expect(unitAnchorIds('textvergleich', [
      { group: 'Änderung des Asylgesetzes 2005', unit: 'Z 3' },
      { group: 'Änderung des BFA-Verfahrensgesetzes', unit: 'Z 3' },
    ])).toEqual([
      'textvergleich--aenderung-des-asylgesetzes-2005--z-3',
      'textvergleich--aenderung-des-bfa-verfahrensgesetzes--z-3',
    ])
  })

  it('numbers a unit met twice, and a law without a name by its place', () => {
    expect(unitAnchorIds('gegenueberstellung', [
      { group: '#0', unit: '' },
      { group: '#0', unit: '§ 5.' },
      { group: '#0', unit: '§ 5.' },
      { group: '', unit: '§ 5' },
    ])).toEqual([
      'gegenueberstellung--0--eingang',
      'gegenueberstellung--0--p-5',
      'gegenueberstellung--0--p-5-2',
      'gegenueberstellung--2--p-5',
    ])
  })

  it('gives two laws whose cut names agree two ids', () => {
    const a = 'Bundesgesetz, mit dem das Allgemeine Sozialversicherungsgesetz geändert wird'
    const b = 'Bundesgesetz, mit dem das Allgemeine Sozialversicherungsgesetz und anderes geändert wird'
    const [x, y] = unitAnchorIds('textvergleich', [{ group: a, unit: 'Z 1' }, { group: b, unit: 'Z 1' }])
    expect(x).not.toBe(y)
  })
})

describe('unitAnchorOf', () => {
  it('claims only its own section', () => {
    expect(unitAnchorOf('#textvergleich--p-5', 'textvergleich')).toBe('textvergleich--p-5')
    expect(unitAnchorOf('#textvergleich-ausschuss--p-5', 'textvergleich')).toBeNull()
    expect(unitAnchorOf('#textvergleich-ausschuss--p-5', 'textvergleich-ausschuss')).toBe('textvergleich-ausschuss--p-5')
    expect(unitAnchorOf('#textvergleich', 'textvergleich')).toBeNull()
    expect(unitAnchorOf('#textvergleich--', 'textvergleich')).toBeNull()
    expect(unitAnchorOf('', 'textvergleich')).toBeNull()
    expect(unitAnchorOf('#%E0%A4%A', 'textvergleich')).toBeNull()
  })
})
