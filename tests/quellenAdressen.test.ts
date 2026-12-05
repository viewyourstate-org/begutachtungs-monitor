/**
 * The sources' own pages (05.12.2026, `shared/utils/quellenAdressen.ts`):
 * one home for each address, read by `/quellen` and by the opened rows of
 * `/datenlage`; every address `https:`, no row with one twice, and each
 * Land's first address the list its reader reads.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATENLAGE_ANLIEGEN_SHEET } from '../shared/utils/datenlageAnliegen'
import { DATENLAGE_EU_SHEET } from '../shared/utils/datenlageEu'
import { DATENLAGE_DRAFT_SHEET, DATENLAGE_SHEETS, datenlageSheetRows } from '../shared/utils/datenlageSheet'
import type { LandCode } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { BUND_ADDRESSES, BUND_ADDRESS_LIST, EP_PETITIONEN, EU_ADDRESSES, LAND_ADDRESSES, PARLAMENT_PETITIONEN, landAddressList } from '../shared/utils/quellenAdressen'
import { WEG_INSTRUMENTS, WEG_MATRICES } from '../app/utils/wege'
import { BGLD_CURRENT } from '../server/utils/laender/burgenland'
import { KTN_CURRENT } from '../server/utils/laender/kaernten'
import { NOE_LIST } from '../server/utils/laender/niederoesterreich'
import { OOE_GESETZE } from '../server/utils/laender/oberoesterreich'
import { SALZBURG_LISTS } from '../server/utils/laender/salzburg'
import { STMK_LIST } from '../server/utils/laender/steiermark'
import { TIROL_LIST, TIROL_VO_SEARCH } from '../server/utils/laender/tirol'
import { VBG_LIST } from '../server/utils/laender/vorarlberg'
import { WIEN_LIST } from '../server/utils/laender/wien'

const quellen = readFileSync(new URL('../app/pages/quellen.vue', import.meta.url), 'utf8')
const zahlen = readFileSync(new URL('../app/pages/zahlen.vue', import.meta.url), 'utf8')
const panel = readFileSync(new URL('../app/components/data/DatenlageRowPanel.vue', import.meta.url), 'utf8')

/** The list each reader reads first: its `listUrl` in `server/utils/laender/sources.ts` (Salzburg's Gesetze). */
const READER_LIST: Record<LandCode, string> = {
  bgld: BGLD_CURRENT,
  ktn: KTN_CURRENT,
  noe: NOE_LIST,
  ooe: OOE_GESETZE,
  sbg: SALZBURG_LISTS.gesetz,
  stmk: STMK_LIST,
  t: TIROL_LIST,
  vbg: VBG_LIST,
  w: WIEN_LIST,
}

/** Every object with this `id` in a tree of /wege's data. */
function findById(tree: unknown, id: string): Record<string, unknown>[] {
  if (Array.isArray(tree)) return tree.flatMap((x) => findById(x, id))
  if (tree && typeof tree === 'object') {
    const o = tree as Record<string, unknown>
    return [...(o.id === id ? [o] : []), ...Object.values(o).flatMap((v) => findById(v, id))]
  }
  return []
}

const rowOf = (key: string) => datenlageSheetRows(DATENLAGE_DRAFT_SHEET).find((r) => r.key === key)!

describe('the sources\' own pages on /datenlage', () => {
  it('gives every row of the drafts\' sheet at least one', () => {
    for (const row of datenlageSheetRows(DATENLAGE_DRAFT_SHEET)) expect(row.sources?.length ?? 0, row.id).toBeGreaterThan(0)
  })

  it('links only https: addresses, none twice in a row, each with a name', () => {
    for (const sheet of DATENLAGE_SHEETS) {
      for (const row of datenlageSheetRows(sheet)) {
        const hrefs = (row.sources ?? []).map((s) => s.href)
        for (const s of row.sources ?? []) {
          expect(new URL(s.href).protocol, `${row.id} ${s.href}`).toBe('https:')
          expect(s.label.trim(), row.id).not.toBe('')
        }
        expect(new Set(hrefs).size, row.id).toBe(hrefs.length)
      }
    }
  })

  it('takes the Bund\'s and the Länder\'s from the one module, the same objects', () => {
    expect(rowOf('bund').sources).toBe(BUND_ADDRESS_LIST)
    for (const land of LAND_CODES) {
      const a = LAND_ADDRESSES[land] as { drafts: object; landtag?: object; verordnungen?: object }
      const expected = [a.drafts, a.landtag, a.verordnungen].filter((x) => x !== undefined)
      const sources = rowOf(land).sources!
      expect(sources, land).toHaveLength(expected.length)
      sources.forEach((s, i) => expect(s, `${land} ${i}`).toBe(expected[i]))
      expect(landAddressList(land), land).toEqual(sources)
    }
    // Oberösterreich, Salzburg and Tirol have their Landtag's system too, Tirol its Verordnungen.
    expect(LAND_CODES.filter((l) => landAddressList(l).length > 1)).toEqual(['ooe', 'sbg', 't'])
  })

  it('gives the EU\'s row the portal and EUR-Lex, and the Citizens\' Initiative its register, the same objects', () => {
    const eu = DATENLAGE_EU_SHEET.groups[0]!.rows[0]!
    expect(eu.sources).toHaveLength(2)
    expect(eu.sources![0]).toBe(EU_ADDRESSES.portal)
    expect(eu.sources![1]).toBe(EU_ADDRESSES.eurLex)
    const anliegen = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)
    expect(anliegen.find((r) => r.key === 'eci')!.sources![0]).toBe(EU_ADDRESSES.eci)
  })

  it('gives exactly five Anliegen rows a source: the two of the EU and three of the Bund', () => {
    const anliegen = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)
    const sourceOf = (key: string) => anliegen.find((r) => r.key === key)!.sources
    expect(anliegen.filter((r) => r.sources).map((r) => r.id)).toEqual([
      'anliegen-europaeische-buergerinitiative',
      'anliegen-petition-europaeisches-parlament',
      'anliegen-petition-nationalrat',
      'anliegen-buergerinitiative',
      'anliegen-petition-bundesrat',
    ])
    expect(sourceOf('ep-petition')).toEqual([EP_PETITIONEN])
    expect(sourceOf('ep-petition')![0]).toBe(EP_PETITIONEN)
    for (const key of ['petition', 'buergerinitiative', 'petition-bundesrat']) {
      expect(sourceOf(key), key).toHaveLength(1)
      expect(sourceOf(key)![0], key).toBe(PARLAMENT_PETITIONEN)
    }
    // No page of Parliament's for the Volksbegehren is held, and no Landtag's petition page.
    expect(sourceOf('volksbegehren')).toBeUndefined()
    for (const land of LAND_CODES.filter((l) => l !== 'w')) expect(sourceOf(land), land).toBeUndefined()
  })

  it('links the same objects at the rows of /wege', () => {
    for (const id of ['anliegen-petition', 'anliegen-buergerinitiative', 'anliegen-petition-bundesrat']) {
      expect(findById(WEG_MATRICES, id)[0]!.source, id).toBe(PARLAMENT_PETITIONEN)
    }
    expect(WEG_INSTRUMENTS.find((i) => i.id === 'eu-petition')!.source).toBe(EP_PETITIONEN)
  })

  it('puts first, for each Land, the list its reader reads', () => {
    for (const land of LAND_CODES) {
      const first = LAND_ADDRESSES[land].drafts.href
      expect(new URL(first).host, land).toBe(new URL(READER_LIST[land]).host)
      expect(first, land).toBe(READER_LIST[land])
    }
    // Tirol's Verordnungen come from data.gv.at, where its reader searches them.
    expect(new URL(LAND_ADDRESSES.t.verordnungen.href).host).toBe(new URL(TIROL_VO_SEARCH).host)
  })
})

describe('the same addresses on /quellen', () => {
  it('reads them from the module and writes none of them itself', () => {
    expect(quellen).toMatch(/from '#shared\/utils\/quellenAdressen'/)
    const hrefs = [
      ...LAND_CODES.flatMap((l) => landAddressList(l).map((s) => s.href)),
      ...Object.values(EU_ADDRESSES).map((s) => s.href),
    ]
    for (const href of hrefs) expect(quellen, href).not.toContain(`"${href}"`)
    for (const href of hrefs) expect(quellen, href).not.toContain(`'${href}'`)
  })
})

describe('the opened row', () => {
  it('renders a source\'s pages through ExternalLink, before its neighbours, with their classes', () => {
    const external = panel.indexOf('<ExternalLink :href="address.href" class="inline-flex min-h-target items-center link-quiet">{{ address.label }}</ExternalLink>')
    const internal = panel.indexOf('<NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>')
    expect(external).toBeGreaterThan(-1)
    expect(internal).toBeGreaterThan(external)
    expect(panel).toMatch(/v-for="address in source\.sources \?\? \[\]"/)
    // A row with addresses and no neighbours keeps its list.
    expect(panel).toMatch(/<ul v-if="source\.sources\?\.length \|\| source\.links\.length"/)
  })
})

describe('the Bund\'s two lists on /zahlen (05.12.2026)', () => {
  it('reads them from the module and writes neither itself', () => {
    expect(zahlen).toMatch(/from '#shared\/utils\/quellenAdressen'/)
    for (const { href } of Object.values(BUND_ADDRESSES)) {
      expect(zahlen, href).not.toContain(`'${href}'`)
      expect(zahlen, href).not.toContain(`"${href}"`)
    }
  })

  it('keeps the Bund\'s row on /datenlage as it was: the RIS\'s list, then Parliament\'s', () => {
    expect(BUND_ADDRESS_LIST.map((a) => a.href)).toEqual(['https://www.ris.bka.gv.at/Begut/', 'https://www.parlament.gv.at/recherchieren/gegenstaende/ministerialentwuerfe/'])
    expect(BUND_ADDRESS_LIST.map((a) => a.label)).toEqual(['ris.bka.gv.at', 'parlament.gv.at'])
  })
})
