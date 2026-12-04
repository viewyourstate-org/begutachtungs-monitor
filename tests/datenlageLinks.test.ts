/**
 * Where an opened source or step of `/datenlage` leads (03.12.2026,
 * `shared/utils/datenlageLinks.ts`): every target held against what
 * defines it, the anchors of `/rechtslage` and `/genauigkeit` against their
 * constants, those of `/quellen` and the list's title against the page
 * files, which define them in their templates.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATEN_TITLE_DE } from '../shared/utils/daten'
import { DATENLAGE_ERSCHLOSSEN_DE, DATENLAGE_SOURCES, DATENLAGE_STEP_KEYS } from '../shared/utils/datenlage'
import { DATENLAGE_STEP_CHAPTERS, DATENLAGE_STEP_ERSCHLOSSEN, QUELLEN_SECTION, datenlageSourceLinks, datenlageStepLinks } from '../shared/utils/datenlageLinks'
import { GENAUIGKEIT_PATH, genauigkeitArten } from '../shared/utils/genauigkeit'
import { SOURCE_PARAM, parseSourceList } from '../shared/utils/laender'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_LAENDER, RECHTSLAGE_PATH } from '../shared/utils/rechtslage'

const page = (path: string) => readFileSync(new URL(`../app/pages/${path}`, import.meta.url), 'utf8')

describe('the links of an opened source', () => {
  it('gives every source its drafts, its Rechtslage and its section on /quellen, named by the pages\' titles', () => {
    for (const source of DATENLAGE_SOURCES) {
      expect(datenlageSourceLinks(source.key).map((l) => l.label), source.key).toEqual(['Entwürfe', DATEN_TITLE_DE.rechtslage, DATEN_TITLE_DE.quellen])
    }
  })

  it('opens the list with that source alone, as the list reads its sources', () => {
    for (const source of DATENLAGE_SOURCES) {
      const [path, query] = datenlageSourceLinks(source.key)[0]!.href.split('?')
      expect(path).toBe('/entwuerfe')
      expect(parseSourceList(new URLSearchParams(query).get(SOURCE_PARAM))).toEqual([source.key])
    }
    // „Entwürfe" is the list's own title.
    expect(page('entwuerfe/index.vue')).toMatch(/usePageSeo\(\{\s*title: 'Entwürfe'/)
  })

  it('lands on /rechtslage at the Bund\'s block or the Land\'s own, anchors the page defines', () => {
    const ids = new Set<string>([RECHTSLAGE_ANCHOR.bund, ...RECHTSLAGE_LAENDER.map((l) => l.id)])
    for (const source of DATENLAGE_SOURCES) {
      const [path, hash] = datenlageSourceLinks(source.key)[1]!.href.split('#')
      expect(path).toBe(RECHTSLAGE_PATH)
      expect(ids.has(hash!), `${source.key} → #${hash}`).toBe(true)
      expect(hash).toBe(source.key === 'bund' ? RECHTSLAGE_ANCHOR.bund : RECHTSLAGE_LAENDER.find((l) => l.land === source.key)!.id)
    }
    // The page puts a Land's block at its id.
    expect(page('rechtslage.vue')).toMatch(/:id="l\.id"/)
  })

  it('lands on /quellen at its level\'s section, never a single entry, sections the page carries', () => {
    const quellen = page('quellen.vue')
    for (const id of Object.values(QUELLEN_SECTION)) expect(quellen).toContain(`<ProseSection id="${id}"`)
    for (const source of DATENLAGE_SOURCES) {
      expect(datenlageSourceLinks(source.key)[2]!.href, source.key).toBe(`/quellen#${source.key === 'bund' ? 'bund' : 'laender'}`)
    }
  })
})

describe('the links of an opened step', () => {
  const arten = genauigkeitArten()

  it('maps only steps that exist to chapters that exist', () => {
    for (const [step, ids] of Object.entries(DATENLAGE_STEP_CHAPTERS)) {
      expect(DATENLAGE_STEP_KEYS).toContain(step)
      for (const id of ids!) expect(arten.map((a) => a.id), `${step} → ${id}`).toContain(id)
    }
    for (const step of DATENLAGE_STEP_ERSCHLOSSEN) expect(DATENLAGE_STEP_KEYS).toContain(step)
  })

  it('names each chapter by its heading, under the page\'s title', () => {
    const tgu = datenlageStepLinks('tgu').genauigkeit!
    expect(tgu.title).toBe(DATEN_TITLE_DE.genauigkeit)
    expect(tgu.chapters).toEqual(['gegenueberstellung', 'lesefassung', 'land-gegenueberstellung'].map((id) => ({ label: arten.find((a) => a.id === id)!.heading, href: `${GENAUIGKEIT_PATH}#${id}` })))
    expect(datenlageStepLinks('texts').genauigkeit!.chapters.map((c) => c.href)).toEqual(['/genauigkeit#stationen', '/genauigkeit#land-stationen'])
  })

  it('leads „Weg" and „Kundmachung" to the table that counts those links, and every other step nowhere', () => {
    for (const step of DATENLAGE_STEP_KEYS) {
      const links = datenlageStepLinks(step)
      expect(links.genauigkeit !== null, step).toBe(step === 'tgu' || step === 'texts')
      expect(links.erschlossen, step).toEqual(step === 'way' || step === 'kundmachung' ? { label: DATENLAGE_ERSCHLOSSEN_DE.heading, id: DATENLAGE_ERSCHLOSSEN_DE.id } : null)
    }
  })
})
