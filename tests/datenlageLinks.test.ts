/**
 * Where an opened source or step of `/datenlage` leads (03.12.2026,
 * `shared/utils/datenlageLinks.ts`): every target held against what
 * defines it, the anchors of `/rechtslage` and `/genauigkeit` against their
 * constants, those of `/quellen` and the list's title against the page
 * files, which define them in their templates.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PAGE_NAME_DE } from '../shared/utils/pageNames'
import { DATEN_PAGES, DATEN_TITLE_DE } from '../shared/utils/daten'
import { DATENLAGE_SOURCES, DATENLAGE_STEP_KEYS, DATENLAGE_STEPS } from '../shared/utils/datenlage'
import { DATENLAGE_PATH, DATENLAGE_STEP_PARAM, datenlageSourceHref, datenlageStepHref } from '../shared/utils/datenlageAddress'
import { DATENLAGE_STEP_CHAPTERS, DATENSCHUTZ_HOSTING_LINK, QUELLEN_SECTION, datenlageSourceLinks, datenlageStepLinks, datenlageTextParts } from '../shared/utils/datenlageLinks'
import { DATENLAGE_DRAFT_SHEET, DATENLAGE_SHEETS, datenlageSheetsOpenFromQuery } from '../shared/utils/datenlageSheet'
import { GENAUIGKEIT_PATH, genauigkeitArten } from '../shared/utils/genauigkeit'
import { BUND_DRAFTS_PATH, landListNameDe, landListPath } from '../shared/utils/levelPaths'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_LAENDER, RECHTSLAGE_PATH, begutachtungRows } from '../shared/utils/rechtslage'

const page = (path: string) => readFileSync(new URL(`../app/pages/${path}`, import.meta.url), 'utf8')
const component = (path: string) => readFileSync(new URL(`../app/components/${path}`, import.meta.url), 'utf8')

describe('the links of an opened source', () => {
  it('gives every source its drafts, its Rechtslage and its section on /quellen, named by the pages\' titles', () => {
    for (const source of DATENLAGE_SOURCES) {
      const list = source.key === 'bund' ? PAGE_NAME_DE['/bund/entwuerfe'] : landListNameDe(source.key)
      expect(datenlageSourceLinks(source.key).map((l) => l.label), source.key).toEqual([list, DATEN_TITLE_DE.rechtslage, DATEN_TITLE_DE.quellen])
    }
  })

  it('opens the source\'s own list: the Bund\'s, or the Land\'s (10.12.2026)', () => {
    for (const source of DATENLAGE_SOURCES) {
      expect(datenlageSourceLinks(source.key)[0]!.href, source.key).toBe(source.key === 'bund' ? BUND_DRAFTS_PATH : landListPath(source.key))
    }
    // The link carries the list's name, its H1 (`PAGE_NAME_DE`, `landListNameDe`);
    // the search title may differ (08.12.2026).
    expect(datenlageSourceLinks('bund')[0]!.label).toBe(PAGE_NAME_DE['/bund/entwuerfe'])
    expect(datenlageSourceLinks('sbg')[0]).toEqual({ label: 'Entwürfe des Landes Salzburg', href: '/laender/salzburg' })
  })

  it('lands on /rechtslage at the Bund\'s block or the Land\'s own, anchors the page defines', () => {
    const ids = new Set<string>([RECHTSLAGE_ANCHOR.bund, ...RECHTSLAGE_LAENDER.map((l) => l.id)])
    for (const source of DATENLAGE_SOURCES) {
      const [path, hash] = datenlageSourceLinks(source.key)[1]!.href.split('#')
      expect(path).toBe(RECHTSLAGE_PATH)
      expect(ids.has(hash!), `${source.key} → #${hash}`).toBe(true)
      expect(hash).toBe(source.key === 'bund' ? RECHTSLAGE_ANCHOR.bund : RECHTSLAGE_LAENDER.find((l) => l.land === source.key)!.id)
    }
    // The page's table „Begutachtung" has a row at each of these ids (04.12.2026; a block per Land until then).
    expect(new Set(begutachtungRows().map((r) => r.id))).toEqual(ids)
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
  })

  it('names each chapter by its heading, under the page\'s title', () => {
    const tgu = datenlageStepLinks('tgu').genauigkeit!
    expect(tgu.title).toBe(DATEN_TITLE_DE.genauigkeit)
    expect(tgu.chapters).toEqual(['gegenueberstellung', 'lesefassung', 'land-gegenueberstellung'].map((id) => ({ label: arten.find((a) => a.id === id)!.heading, href: `${GENAUIGKEIT_PATH}#${id}` })))
    expect(datenlageStepLinks('texts').genauigkeit!.chapters.map((c) => c.href)).toEqual(['/genauigkeit#stationen', '/genauigkeit#land-stationen'])
  })

  it('leads only „Textgegenüberstellung" and „Texte" anywhere: „Weg" and „Kundmachung" link no table since their counts stand at their cells (04.12.2026)', () => {
    for (const step of DATENLAGE_STEP_KEYS) {
      const links = datenlageStepLinks(step)
      expect(links.genauigkeit !== null, step).toBe(step === 'tgu' || step === 'texts')
      expect(Object.keys(links), step).toEqual(['genauigkeit'])
    }
  })
})

describe('the link in the step „Archiv" (05.12.2026)', () => {
  it('lands on /datenschutz at its section „Hosting", which the page carries, named as /ueber links it', () => {
    expect(DATENSCHUTZ_HOSTING_LINK).toEqual({ label: 'Datenschutzerklärung', href: '/datenschutz#hosting' })
    const [path, hash] = DATENSCHUTZ_HOSTING_LINK.href.split('#')
    expect(page(`${path!.slice(1)}.vue`)).toContain(`<ProseSection id="${hash}"`)
    expect(page('ueber.vue')).toContain(`<NuxtLink to="${DATENSCHUTZ_HOSTING_LINK.href}" class="link-inline">${DATENSCHUTZ_HOSTING_LINK.label}</NuxtLink>`)
    expect(datenlageTextParts(DATENLAGE_STEPS.find((s) => s.key === 'archive')!.keptByMonitor!).link).toBe(DATENSCHUTZ_HOSTING_LINK)
  })

  it('leaves a plain sentence plain: all of it before, no link', () => {
    expect(datenlageTextParts('Ein Satz.')).toEqual({ before: 'Ein Satz.', link: null, after: '' })
  })
})

describe('a link to one step from elsewhere (04.12.2026)', () => {
  it('opens a source\'s row and lands on it, at the path „Daten" lists', () => {
    expect(DATEN_PAGES.find((page) => page.title === DATEN_TITLE_DE.datenlage)!.path).toBe(DATENLAGE_PATH)
    expect(datenlageSourceHref('t')).toBe('/datenlage?quelle=tirol#tirol')
    expect(datenlageSourceHref('bund')).toBe('/datenlage?quelle=bund#bund')
    for (const source of DATENLAGE_SOURCES) {
      expect(datenlageSourceHref(source.key)).toBe(`/datenlage?quelle=${source.id}#${source.id}`)
      expect(datenlageSheetsOpenFromQuery({ quelle: source.id }, DATENLAGE_SHEETS)).toEqual({ source: source.id, step: null })
    }
  })

  it('opens the step and lands on it, for the three steps linked so', () => {
    expect(datenlageStepHref('eu')).toBe('/datenlage?schritt=eu-bezug#eu-bezug')
    expect(datenlageStepHref('tgu')).toBe('/datenlage?schritt=textgegenueberstellung#textgegenueberstellung')
    expect(datenlageStepHref('kundmachung')).toBe('/datenlage?schritt=kundmachung#kundmachung')
    for (const step of ['eu', 'tgu', 'kundmachung'] as const) {
      const { id, label } = DATENLAGE_STEPS.find((s) => s.key === step)!
      const [path, rest] = datenlageStepHref(step).split('?')
      const [query, hash] = rest!.split('#')
      expect(path).toBe('/datenlage')
      expect(hash).toBe(id)
      expect(datenlageSheetsOpenFromQuery({ [DATENLAGE_STEP_PARAM]: new URLSearchParams(query).get(DATENLAGE_STEP_PARAM) }, DATENLAGE_SHEETS)).toEqual({ source: null, step: id })
      expect(label).toBe({ eu: 'EU-Bezug', tgu: 'Textgegenüberstellung', kundmachung: 'Kundmachung' }[step])
    }
  })

  it('is where the method of the EU fact and of a Land\'s Textgegenüberstellung lead', () => {
    expect(component('method/MethodEuRecht.vue')).toContain(`<NuxtLink :to="datenlageStepHref('eu')" class="link-inline">Datenlage</NuxtLink>`)
    expect(component('method/MethodLandGegenueberstellung.vue')).toContain(`<NuxtLink :to="datenlageStepHref('tgu')" class="link-inline">Datenlage</NuxtLink>`)
  })

  it('is where /ueber leads „für die Zuordnungen": the drafts\' table, whose cells carry every join figure, written by hand on the legal page', () => {
    const ueber = page('ueber.vue')
    expect(ueber).toContain(`für die Zuordnungen unter\n        <NuxtLink to="/datenlage#${DATENLAGE_DRAFT_SHEET.id}" class="link-inline">Datenlage</NuxtLink>.`)
    expect(ueber).not.toContain('to="/datenlage#erschlossen"')
  })
})
