import { describe, expect, it } from 'vitest'
import { LAND_CODES } from '../shared/utils/laender'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_NOT_COVERED } from '../shared/utils/rechtslage'
import { ABSTIMMEN_COLUMNS, BEGEHREN_COLUMNS, VOLKSRECHTE_LAENDER, VOLKSRECHTE_READ_ON } from '../shared/utils/volksrechte'
import { WEGE } from '../app/utils/wege'

describe('Volksrechte der Länder (/rechtslage, 04.12.2026)', () => {
  it('has every Land, in the alphabet’s order, and a fact in every cell', () => {
    expect(VOLKSRECHTE_LAENDER.map((l) => l.land)).toEqual(LAND_CODES)
    for (const l of VOLKSRECHTE_LAENDER) {
      for (const c of BEGEHREN_COLUMNS) expect(l.begehren[c.key].trim().length, `${l.land}/${c.key}`).toBeGreaterThan(0)
      for (const c of ABSTIMMEN_COLUMNS) expect(l.abstimmen[c.key].trim().length, `${l.land}/${c.key}`).toBeGreaterThan(0)
    }
  })

  it('cites every Land’s constitution and the law that carries it out, in the RIS', () => {
    for (const l of VOLKSRECHTE_LAENDER) {
      expect(l.basis.length, l.land).toBeGreaterThanOrEqual(2)
      for (const t of l.basis) expect(t.href, `${l.land}: ${t.label}`).toMatch(/^https:\/\/www\.ris\.bka\.gv\.at\/GeltendeFassung\.wxe\?Abfrage=Lr[A-Za-z]+&Gesetzesnummer=\d{8}$/)
    }
  })

  it('says only what was read: no cell is „nicht gelesen", online only where the law allows it', () => {
    for (const l of VOLKSRECHTE_LAENDER) {
      for (const v of [...Object.values(l.begehren), ...Object.values(l.abstimmen)]) expect(v, l.land).not.toMatch(/nicht gelesen/)
    }
    const online = VOLKSRECHTE_LAENDER.filter((l) => l.begehren.unterschreiben.startsWith('online')).map((l) => l.land)
    expect(online).toEqual(['ktn', 'noe'])
  })

  it('names Oberösterreich’s instrument by its own name', () => {
    expect(VOLKSRECHTE_LAENDER.filter((l) => l.instrument).map((l) => [l.land, l.instrument])).toEqual([['ooe', 'Bürgerinnen- und Bürger-Initiative']])
  })

  it('is dated, and the page says what the reading left out', () => {
    expect(VOLKSRECHTE_READ_ON).toBe('2026-12-04')
    expect(RECHTSLAGE_NOT_COVERED.some((l) => l.text.startsWith('Bei den Volksrechten'))).toBe(true)
  })

  it('/wege’s Länder rows of Volksrechte lead to the section', () => {
    for (const id of ['landes-volksbegehren', 'landes-initiative', 'landesgesetz-volksabstimmung']) {
      expect(WEGE.find((w) => w.id === id)!.noteLink?.href, id).toBe(`/rechtslage#${RECHTSLAGE_ANCHOR.volksrechte}`)
    }
  })
})
