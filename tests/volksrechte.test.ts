import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LAND_CODES } from '../shared/utils/laender'
import { RECHTSLAGE_ANCHOR } from '../shared/utils/rechtslage'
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
    expect(readFileSync('app/components/method/MethodRechtslageVolksrechte.vue', 'utf8')).toContain('Bürgerrat Vorarlbergs')
  })

  it('/wege’s Länder rows of Volksrechte lead to the section', () => {
    for (const id of ['landes-volksbegehren', 'landes-initiative', 'landesgesetz-volksabstimmung']) {
      expect(WEGE.find((w) => w.id === id)!.noteLink?.href, id).toBe(`/rechtslage#${RECHTSLAGE_ANCHOR.volksrechte}`)
    }
  })
})

describe('Volksrechte as one table (04.12.2026, the page widened)', () => {
  it('has its columns in two groups, and a row per Land with every cell', async () => {
    const { VOLKSRECHTE_COLUMNS, volksrechteRows } = await import('../shared/utils/volksrechte')
    expect([...new Set(VOLKSRECHTE_COLUMNS.map((c) => c.group))]).toEqual(['Ein Gesetz verlangen', 'Über ein Gesetz abstimmen'])
    const rows = volksrechteRows()
    // The Bund first, then the nine Länder (04.12.2026).
    expect(rows.map((r) => r.id)[0]).toBe('volksrechte-bund')
    expect(rows.length).toBe(10)
    for (const r of rows) for (const c of VOLKSRECHTE_COLUMNS) expect(r.cells[c.key]?.length, `${r.id}/${c.key}`).toBeGreaterThan(0)
    expect(new Set(rows.map((r) => r.id)).size).toBe(10)
  })

  it('short answers: a number or a word, an „oder" on a second line, the gazettes one word „Amtsblatt"', async () => {
    const { VOLKSRECHTE_ROWS_DATA, VOLKSRECHTE_BUND } = await import('../shared/utils/volksrechte')
    for (const l of VOLKSRECHTE_ROWS_DATA) {
      for (const v of Object.values(l.short)) {
        const [first, ...rest] = v.split('\n')
        expect(first!.split(' ').length, `${l.land}: ${v}`).toBeLessThanOrEqual(4)
        expect(rest.length, `${l.land}: ${v}`).toBeLessThanOrEqual(1)
      }
      expect(l.short.ergebnis, l.land).not.toMatch(/Zeitung|Landesamtsblatt/)
    }
    expect(VOLKSRECHTE_ROWS_DATA.filter((l) => l.short.unterschreiben === 'online').map((l) => l.land)).toEqual(['bund', 'ktn', 'noe'])
    expect(VOLKSRECHTE_BUND.basis.every((t) => t.href.includes('Abfrage=Bundesnormen'))).toBe(true)
  })
})
