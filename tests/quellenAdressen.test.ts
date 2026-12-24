/**
 * The sources' own pages (05.12.2026, `shared/utils/quellenAdressen.ts`):
 * one home for each address, read by `/quellen` and by the opened lines of
 * the vision's checklist; every address `https:`, no row with one twice, and each
 * Land's first address the list its reader reads.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandCode } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { BUND_ADDRESSES, BUND_ADDRESS_LIST, EP_PETITIONEN, EU_ADDRESSES, LAND_ADDRESSES, PARLAMENT_PETITIONEN, type SourceAddress } from '../shared/utils/quellenAdressen'
import type { VisionStelle } from '../shared/utils/visionAddress'
import { visionListe } from '../app/utils/visionHaekchen'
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
const checklist = ['../app/utils/visionHaekchen.ts', '../app/components/vision/VisionListenDetail.vue'].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8')).join('\n')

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

/** A Land's addresses: its list of drafts, its Landtag's system, its Verordnungen. */
const landAddressList = (land: LandCode): SourceAddress[] => Object.values(LAND_ADDRESSES[land])

/** Every object with this `id` in a tree of /wege's data. */
function findById(tree: unknown, id: string): Record<string, unknown>[] {
  if (Array.isArray(tree)) return tree.flatMap((x) => findById(x, id))
  if (tree && typeof tree === 'object') {
    const o = tree as Record<string, unknown>
    return [...(o.id === id ? [o] : []), ...Object.values(o).flatMap((v) => findById(v, id))]
  }
  return []
}

/** The addresses of each of the ten. */
const ROWS: Record<string, readonly { label: string; href: string }[]> = { bund: BUND_ADDRESS_LIST, ...Object.fromEntries(LAND_CODES.map((land) => [land, landAddressList(land)])) }

describe('the sources\' own pages', () => {
  it('links only https: addresses, at least one per row, none twice in a row, each with a name', () => {
    for (const [key, sources] of Object.entries(ROWS)) {
      expect(sources.length, key).toBeGreaterThan(0)
      for (const s of sources) {
        expect(new URL(s.href).protocol, `${key} ${s.href}`).toBe('https:')
        expect(s.label.trim(), key).not.toBe('')
      }
      expect(new Set(sources.map((s) => s.href)).size, key).toBe(sources.length)
    }
  })

  it('names a Land\'s drafts, and its Landtag\'s register where the drafts stand elsewhere', () => {
    // Every Land but Kärnten and Steiermark has its Landtag's system too (since 19.12.2026 the
    // registers of motions; Steiermark's is PALLAST, its list), Tirol its Verordnungen.
    expect(LAND_CODES.filter((l) => landAddressList(l).length > 1)).toEqual(['bgld', 'noe', 'ooe', 'sbg', 't', 'vbg', 'w'])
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

describe('the opened lines of the vision\'s checklist', () => {
  it('link the publisher\'s own pages from the module and write none themselves', () => {
    expect(checklist).toMatch(/from '#shared\/utils\/quellenAdressen'/)
    for (const { href } of LAND_CODES.flatMap((l) => landAddressList(l))) expect(checklist, href).not.toContain(href)
    // The draft's line has the list of drafts, the Vorlage's and the Verfahren's the Landtag's register.
    const zeile = (stelle: VisionStelle, key: string) => visionListe(stelle).flatMap((g) => g.zeilen).find((z) => z.key === key)!
    expect(zeile('bund', 'entwurf').wo!.links).toEqual(BUND_ADDRESS_LIST)
    for (const land of LAND_CODES) {
      const a: { drafts: object; landtag?: object } = LAND_ADDRESSES[land]
      expect(zeile(land, 'entwurf').wo!.links, land).toEqual([a.drafts])
      for (const key of ['vorlage', 'verfahren']) expect(zeile(land, key).wo!.links, land).toEqual(a.landtag ? [a.landtag] : [])
    }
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

  it('names the RIS\'s list first, then Parliament\'s', () => {
    expect(BUND_ADDRESS_LIST.map((a) => a.href)).toEqual(['https://www.ris.bka.gv.at/Begut/', 'https://www.parlament.gv.at/recherchieren/gegenstaende/ministerialentwuerfe/'])
    expect(BUND_ADDRESS_LIST.map((a) => a.label)).toEqual(['ris.bka.gv.at', 'parlament.gv.at'])
  })
})
