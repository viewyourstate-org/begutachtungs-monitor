import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SOURCE_PARAM } from '../shared/utils/laender'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_VORHABEN_PATH, LAENDER_ANLIEGEN_SECTION_DE, LAENDER_DRAFTS_PATH, LEVEL_SECTION_NAME_DE, SITE_LEVELS, SITE_LEVEL_LABEL_DE } from '../shared/utils/levelPaths'
import { draftFiltersFromQuery, draftUrlQuery, stationTabsFor, viewOfOldAddress } from '../app/utils/draftFilters'
import { anliegenArtOf } from '../app/utils/anliegenView'
import { EU_RAIL_DE } from '../app/utils/euRail'
import { EU_BUERGERINITIATIVE_DE } from '../app/utils/euBuergerinitiative'
import { EU_MEMBER_STATE_NAME_DE } from '../shared/utils/eu'
import { buildSitemap } from '../server/utils/feeds'
import {
  ANLIEGEN_MATRIX,
  ANLIEGEN_STATION_NAMES,
  ECI_MATRIX,
  EU_IMPLEMENTING_LIST,
  LAENDER_ANLIEGEN_MATRIX,
  EU_MATRIX,
  EU_WEG_IDS,
  EU_WEGE_LINK,
  NATIONAL_MATRICES,
  WEGE,
  WEGE_LEVEL_JURISDICTION,
  WEGE_PAGE,
  WEGE_PATH,
  WEGE_STATE,
  WEG_MATRICES,
  WEG_IDS,
  WEG_INSTRUMENTS,
  WEG_LEGEND,
  WEG_SECTIONS,
  WEG_STATIONS,
  WEG_STATION_ORDER,
  WEGE_COPY,
  euWegFor,
  isWegId,
  wegCellHref,
  wegCellLabel,
  wegCellLinkName,
  wegBlockHeadingLevel,
  wegFor,
  wegGroups,
  wegHeaderLabel,
  wegHref,
  wegRowAnchor,
  wegLegend,
  wegMatrixRows,
  wegSelected,
  wegeGroupHref,
  wegePageMatrices,
  wegePageRows,
  wegeTitlesShown,
} from '../app/utils/wege'

const isAnliegenLink = (href: string | null | undefined) => typeof href === 'string' && href.startsWith(`${BUND_ANLIEGEN_PATH}?`)

/* The lists of Entwürfe since 10.12.2026: the Bund's and the Länder's. */
const DRAFT_LISTS = [BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH]
const isDraftListLink = (href: string | null | undefined): href is string =>
  typeof href === 'string' && DRAFT_LISTS.some((path) => href.startsWith(`${path}?`))

/** Every link into a list of Entwürfe: rows, both matrices' station headers, the EU lead-in. */
const listLinks = [
  ...WEGE.map((w) => w.href).filter((h) => !isAnliegenLink(h)),
  ...NATIONAL_MATRICES.flatMap((m) => m.stations.map((s) => s.href)),
  ...WEGE.map((w) => w.noteLink?.href ?? null).filter(isDraftListLink),
  EU_IMPLEMENTING_LIST.href,
].filter((href): href is string => href !== null)

/* The parameters the lists of drafts read: their filter contract
 * (`draftUrlQuery` writes exactly the keys `draftFiltersFromQuery` reads).
 * No sources parameter: each list is its level's. */
const LIST_PARAMS = new Set(['status', 'station', 'norm', 'weg', 'gp', 'ministry', 'q', 'sort', 'reverse', 'eu', 'begutachtung'])

function queryOf(href: string): Record<string, string> {
  const url = new URL(href, 'https://example.invalid')
  return Object.fromEntries(url.searchParams)
}

describe('wege matrix', () => {
  it('has unique ids, and every row id is exported', () => {
    const ids = WEGE.map((w) => w.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...WEG_IDS].sort())
  })

  it('gives every row a cell for each of the five stations, in the rail order', () => {
    expect(WEG_STATION_ORDER).toEqual(['entwurf', 'begutachtung', 'rv', 'parlament', 'bgbl'])
    for (const w of WEGE) {
      expect(Object.keys(w.cells).sort()).toEqual([...WEG_STATION_ORDER].sort())
    }
  })

  it('every path passes at least one station for certain', () => {
    for (const w of WEGE) {
      expect(Object.values(w.cells).some((c) => c === 'durch' || c === 'stellungnahme'), w.id).toBe(true)
    }
  })

  it('a path the monitor does not follow says why, and has no list link', () => {
    for (const w of WEGE.filter((x) => x.notFollowed !== null)) {
      expect(w.notFollowed!.length).toBeGreaterThan(0)
      expect(w.href).toBeNull()
    }
  })

  it('groups every row once, Bund before Länder', () => {
    const groups = wegGroups()
    expect(groups.map((g) => g.level)).toEqual(['bund', 'land'])
    expect(groups.flatMap(wegMatrixRows).length).toBe(WEGE.length)
  })

  it('a Staatsvertrag is always kundgemacht, only the Teil varies (BGBlG §§ 3–5), and takes no Stellungnahme in Parliament (RVS)', () => {
    const w = WEGE.find((x) => x.id === 'staatsvertrag')!
    expect(w.cells.bgbl).toBe('durch')
    expect(w.cells.rv).toBe('teils')
    expect(w.cells.parlament).toBe('teils')
    // A Begutachtung is possible, never required (§ 10 WKG); where held, anyone may comment.
    expect(w.cells.begutachtung).toBe('stellungnahme-teils')
    expect(Object.values(w.cells)).not.toContain('stellungnahme')
    expect(w.note).toMatch(/keine Stellungnahme/)
  })

  it('the law as read (wege-zu-einer-rechtsnorm.md): § 23b GOG-NR on committee and Bundesrat motions, no Begutachtung for a Verordnung by default', () => {
    const cell = (id: string) => WEGE.find((x) => x.id === id)!.cells
    expect(cell('ausschussantrag').parlament).toBe('stellungnahme')
    expect(cell('bundesrat-antrag').parlament).toBe('stellungnahme')
    expect(cell('volksbegehren').parlament).toBe('stellungnahme')
    expect(cell('verordnung-ohne-begutachtung').begutachtung).toBe('entfaellt')
    // The Antrag route holds a draft whose Vorlage came first (2/ME → 80 d.B. → 416/A).
    expect(cell('gesetz-als-antrag').rv).toBe('stellungnahme-teils')
  })

  it('a Land row with a blue Begutachtung points to the law per Land, not to one right', () => {
    for (const w of WEGE.filter((x) => x.level === 'land' && x.cells.begutachtung === 'stellungnahme')) {
      expect(w.noteLink?.href, w.id).toBe('/rechtslage#begutachtung')
    }
  })

  it('no row claims a Landtag window as certain: four Länder leave it to a committee', () => {
    for (const w of WEGE.filter((x) => x.level === 'land')) expect(w.cells.parlament, w.id).not.toBe('stellungnahme')
  })

  it('the legend names every mark the matrices draw, the dash too', () => {
    const drawn = new Set(WEG_MATRICES.flatMap((m) => wegMatrixRows(m).flatMap((r) => Object.values(r.cells))))
    expect(new Set(WEG_LEGEND.map((l) => l.cell))).toEqual(drawn)
  })

  it('the page\'s one legend names every mark the page draws and no other (16.11.2026; one page since 10.12.2026)', () => {
    const drawn = new Set(wegePageRows(WEGE_PAGE).flatMap((r) => Object.values(r.cells)))
    expect(new Set(wegLegend(WEGE_PAGE).map((l) => l.cell))).toEqual(drawn)
    // The blue mark names the ways to take part the rows name, the EU's Rückmeldung among them.
    const label = (cell: 'stellungnahme' | 'stellungnahme-teils') => wegLegend(WEGE_PAGE).find((l) => l.cell === cell)!.label
    expect(label('stellungnahme')).toBe('Stellungnahme, Rückmeldung oder Unterstützung möglich')
    // The outlined one names only the ways its own cells offer (07.12.2026); the support of a petition to a Landtag joined it (11.12.2026).
    expect(label('stellungnahme-teils')).toBe('Stellungnahme, Rückmeldung oder Unterstützung in manchen Fällen möglich')
  })

  it('a row names only the way to take part; „möglich" and „in manchen Fällen" are said in one place (possibleDe)', () => {
    for (const m of WEG_MATRICES) for (const r of wegMatrixRows(m)) if (r.takePart) expect(r.takePart, r.id).not.toMatch(/möglich|Fällen/)
    expect(wegCellLabel({ takePart: 'Rückmeldung' }, 'stellungnahme')).toBe('Rückmeldung möglich')
    expect(wegCellLabel({ takePart: 'Rückmeldung' }, 'stellungnahme-teils')).toBe('Rückmeldung in manchen Fällen möglich')
    expect(wegCellLabel({}, 'stellungnahme-teils')).toBe('Stellungnahme in manchen Fällen möglich')
  })

  it('an outlined blue cell says „in manchen Fällen" in its row\'s own words, and never links (07.12.2026)', () => {
    for (const m of WEG_MATRICES) {
      for (const r of wegMatrixRows(m)) {
        for (const [station, c] of Object.entries(r.cells)) {
          if (c !== 'stellungnahme-teils') continue
          expect(wegCellLabel(r, c), r.id).toMatch(/ in manchen Fällen möglich$/)
          expect(wegCellHref(r, station), r.id).toBeNull()
        }
      }
    }
  })

  it('an Ausschussbegutachtung is drawn in one place, at Begutachtung: grey in the Bund (§ 40 GOG-NR invites), outlined blue in the Länder (open to the public)', () => {
    for (const id of ['vorlage-ohne-begutachtung', 'antrag-ohne-begutachtung', 'ausschussantrag']) {
      expect(WEGE.find((x) => x.id === id)!.cells.begutachtung, id).toBe('teils')
    }
    expect(WEGE.find((x) => x.id === 'landtag-antrag')!.cells.begutachtung).toBe('stellungnahme-teils')
    // The Landtag itself every motion passes.
    expect(WEGE.find((x) => x.id === 'landtag-antrag')!.cells.parlament).toBe('durch')
  })
})

const rowsOf = (m: (typeof WEG_MATRICES)[number]) => wegMatrixRows(m)
const rowOf = (m: (typeof WEG_MATRICES)[number], id: string) => rowsOf(m).find((r) => r.id === id)!

describe('the matrices with rails of their own (16.11.2026)', () => {
  it('the national matrices come first, Bund then Länder, each the five stations, together every row of WEGE', () => {
    expect(WEG_MATRICES.slice(0, 2)).toEqual([...NATIONAL_MATRICES])
    // Within a level: how a text becomes law, then how people start something themselves; the levels in the header's order (10.12.2026).
    expect(WEG_MATRICES.map((m) => m.id)).toEqual(['bund', 'land', 'anliegen', 'laender-anliegen', 'eu', 'eci'])
    expect(wegePageMatrices(WEGE_PAGE).map((m) => m.id)).toEqual(['eu', 'eci', 'bund', 'anliegen', 'land', 'laender-anliegen'])
    expect(WEGE_COPY.title).toBe('Wege der Gesetzgebung')
    expect(NATIONAL_MATRICES.map((m) => m.id)).toEqual(['bund', 'land'])
    for (const m of NATIONAL_MATRICES) expect(m.stations.map((s) => s.id)).toEqual([...WEG_STATION_ORDER])
    // Every row once, in the order of the subgroups (07.12.2026), not of `WEGE`.
    expect(NATIONAL_MATRICES.flatMap(rowsOf).map((r) => r.id).sort()).toEqual(WEGE.map((w) => w.id).sort())
    expect(NATIONAL_MATRICES.flatMap(rowsOf).map((r) => r.id)).toEqual([...WEG_SECTIONS.bund, ...WEG_SECTIONS.land].flatMap((sec) => sec.rows))
  })

  it('groups each level\'s rows by where a text starts, every row in exactly one subgroup (07.12.2026)', () => {
    for (const level of ['bund', 'land'] as const) {
      const inSections = WEG_SECTIONS[level].flatMap((sec) => sec.rows)
      expect(new Set(inSections).size).toBe(inSections.length)
      expect([...inSections].sort()).toEqual(WEGE.filter((w) => w.level === level).map((w) => w.id).sort())
    }
    expect(WEG_SECTIONS.bund.map((sec) => sec.label)).toEqual(['Gesetz aus einem Entwurf eines Ministeriums', 'Gesetz ohne Entwurf', 'Nach jedem Gesetz möglich', 'Verordnung', 'Vertrag'])
    expect(WEG_SECTIONS.land.map((sec) => sec.label)).toEqual(['Landesgesetz aus einem Entwurf', 'Landesgesetz ohne Entwurf', 'Nach jedem Landesgesetz möglich', 'Verordnung'])
    // The matrix carries them as its blocks, in that order.
    for (const m of NATIONAL_MATRICES) {
      expect(m.blocks.map((b) => b.label)).toEqual(WEG_SECTIONS[m.id as 'bund' | 'land'].map((sec) => sec.label))
    }
    // The other matrices: one block without a heading, directly under the table's head.
    for (const m of [ANLIEGEN_MATRIX, EU_MATRIX, ECI_MATRIX]) expect(m.blocks.map((b) => b.label)).toEqual([null])
  })

  it('names a row by how it goes on under its heading, and in full where it stands alone (07.12.2026)', () => {
    const short = Object.fromEntries(WEGE.map((w) => [w.id, w.short ?? w.label]))
    expect(WEG_SECTIONS.bund.map((sec) => sec.rows.map((id) => short[id]))).toEqual([
      ['als Regierungsvorlage', 'als Initiativantrag', 'als Ausschussantrag'],
      ['Regierungsvorlage', 'Initiativantrag', 'Ausschussantrag', 'Gesetzesantrag des Bundesrates', 'Volksbegehren'],
      ['Volksabstimmung'],
      ['Entwurf eines Ministeriums', 'ohne Begutachtung', 'einer Regulierungsbehörde'],
      ['Staatsvertrag, Vereinbarung nach Art. 15a B‑VG'],
    ])
    expect(WEG_SECTIONS.land.map((sec) => sec.rows.map((id) => short[id]))).toEqual([
      ['Entwurf in Begutachtung'],
      ['Antrag im Landtag', 'Volksbegehren', 'ohne zugeordneten Entwurf'],
      ['Volksabstimmung'],
      ['der Landesregierung'],
    ])
    // The full name says the start too, so it stands without the heading, and it holds the
    // short one, so a link's name contains its visible words (WCAG 2.5.3, review 07.12.2026).
    expect(WEGE.find((w) => w.id === 'gesetz')!.label).toBe('Gesetzesentwurf, als Regierungsvorlage eingebracht')
    for (const w of WEGE) if (w.short) expect(w.label).toContain(w.short)
  })

  it('a header breaks a compound only at its joint, and leaves every other name alone (16.11.2026)', () => {
    expect(wegHeaderLabel('Regierungsvorlage')).toBe('Regierungs\u00ADvorlage')
    expect(wegHeaderLabel('Landesgesetzblatt')).toBe('Landes\u00ADgesetz\u00ADblatt')
    expect(wegHeaderLabel('Parlament und Rat')).toBe('Parlament und Rat')
    // Without the marks the name is the station's own, in every matrix.
    for (const s of WEG_MATRICES.flatMap((m) => m.stations)) expect(wegHeaderLabel(s.label).replaceAll('\u00AD', '')).toBe(s.label)
  })

  it('the first column is „Weg" in every matrix: the heading above the box names whose ways (16.11.2026)', () => {
    expect(new Set(WEG_MATRICES.map((m) => m.pathColumn))).toEqual(new Set(['Weg']))
  })

  it('each level names its last two stations itself, and no sentence translates a shared header (16.11.2026)', () => {
    const [bund, land] = NATIONAL_MATRICES
    expect(bund!.stations.map((s) => s.label)).toEqual(['Entwurf', 'Begutachtung', 'Regierungsvorlage', 'Parlament', 'Bundesgesetzblatt'])
    expect(land!.stations.map((s) => s.label)).toEqual(['Entwurf', 'Begutachtung', 'Regierungsvorlage', 'Landtag', 'Landesgesetzblatt'])
    // A Länder header opens the Länder's list, as the Länder rows do; the Bund's opens the Bund's.
    expect(bund!.stations.map((s) => s.href)).toEqual(WEG_STATIONS.map((s) => s.href))
    for (const s of bund!.stations.filter((x) => x.href)) expect(s.href).toMatch(new RegExp(`^${BUND_DRAFTS_PATH}\\?station=\\w+$`))
    for (const s of land!.stations.filter((x) => x.href)) expect(s.href).toMatch(new RegExp(`^${LAENDER_DRAFTS_PATH}\\?station=\\w+$`))
    expect(land!.stations.filter((x) => x.href)).toHaveLength(4)
  })

  it('every row has a cell for each station of its matrix and passes one for certain; ids are unique across the pages', () => {
    const ids = WEG_MATRICES.flatMap(rowsOf).map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const m of WEG_MATRICES) {
      for (const r of rowsOf(m)) {
        expect(Object.keys(r.cells).sort(), r.id).toEqual(m.stations.map((s) => s.id).sort())
        expect(Object.values(r.cells).some((c) => c === 'durch' || c === 'stellungnahme'), r.id).toBe(true)
      }
    }
  })

  it('the EU act\'s columns are the rail\'s stations, by the rail\'s names, in its order', () => {
    expect(EU_MATRIX.stations.map((s) => s.label)).toEqual([
      EU_RAIL_DE.name.konsultation, EU_RAIL_DE.name.vorschlag, EU_RAIL_DE.name['parlament-rat'], EU_RAIL_DE.name.amtsblatt,
      `${EU_RAIL_DE.name.umsetzung} oder ${EU_RAIL_DE.name.geltung}`,
    ])
    expect(rowOf(EU_MATRIX, 'eu-richtlinie').stationLabels?.wirkung).toBe('Umsetzung')
    expect(rowOf(EU_MATRIX, 'eu-verordnung').stationLabels?.wirkung).toBe('Geltung')
  })

  it('an EU act: Rückmeldung at the Commission\'s windows, none at Parlament und Rat; a Commission act passes neither of them as a proposal', () => {
    for (const id of ['eu-richtlinie', 'eu-verordnung']) {
      const r = rowOf(EU_MATRIX, id)
      expect(r.cells, id).toEqual({ konsultation: 'stellungnahme', vorschlag: 'stellungnahme', beschluss: 'durch', amtsblatt: 'durch', wirkung: 'durch' })
      expect(wegCellLabel(r, 'stellungnahme')).toBe('Rückmeldung möglich')
    }
    // The directive's row leads to the directives Austria has to transpose; the open windows stand behind the two stations that carry them.
    expect(rowOf(EU_MATRIX, 'eu-richtlinie').href).toBe(`${EU_COUNTRY_PATH}#eu-umsetzung`)
    expect(rowOf(EU_MATRIX, 'eu-verordnung').href).toBe(`${EU_VORHABEN_PATH}#eu-fenster`)
    expect(EU_MATRIX.stations.map((s) => s.href)).toEqual([`${EU_VORHABEN_PATH}#eu-fenster`, `${EU_VORHABEN_PATH}#eu-fenster`, null, null, null])
    expect(rowOf(EU_MATRIX, 'eu-kommission').cells).toEqual({ konsultation: 'stellungnahme-teils', vorschlag: 'stellungnahme', beschluss: 'entfaellt', amtsblatt: 'durch', wirkung: 'durch' })
    expect(rowOf(EU_MATRIX, 'eu-richtlinie').noteLink).toEqual(EU_IMPLEMENTING_LIST)
    // The seam (16.11.2026): the note's own words lead to the Bund's group, down the same page since 10.12.2026.
    expect(rowOf(EU_MATRIX, 'eu-richtlinie').note).toBe('Umsetzung durch Bund oder Land')
    expect(rowOf(EU_MATRIX, 'eu-richtlinie').noteHref).toBe(`${WEGE_PATH}#bund`)
  })

  it('a European Citizens\' Initiative: its rail\'s stations, Unterstützung at „Sammlung", the rest only with a million', () => {
    const n = EU_BUERGERINITIATIVE_DE.name
    expect(ECI_MATRIX.stations.map((s) => s.label)).toEqual([n.registrierung, n.sammlung, n.pruefung, n.einreichung, n.antwort])
    const r = rowOf(ECI_MATRIX, 'eu-buergerinitiative')
    expect(r.cells).toEqual({ registrierung: 'durch', sammlung: 'stellungnahme', pruefung: 'teils', einreichung: 'teils', antwort: 'teils' })
    expect(wegCellLabel(r, 'stellungnahme')).toBe('Unterstützung möglich')
    expect(r.note).toContain('die Kommission antwortet binnen sechs Monaten mit Gründen')
    expect(r.href).toBe(EU_ANLIEGEN_PATH)
  })

  it('an Anliegen: the rail\'s station names as its code writes them, and where the three kinds differ', () => {
    const src = readFileSync(new URL('../app/utils/anliegenView.ts', import.meta.url), 'utf8')
    for (const name of ANLIEGEN_STATION_NAMES) expect(src, name).toContain(`'${name}'`)
    expect(ANLIEGEN_MATRIX.stations.map((s) => s.label)).toEqual(['Eingebracht', 'Erste Lesung', 'Ausschuss', 'Nationalrat'])
    for (const id of ['anliegen-petition', 'anliegen-buergerinitiative']) {
      const r = rowOf(ANLIEGEN_MATRIX, id)
      expect(r.cells, id).toEqual({ eingebracht: 'durch', 'erste-lesung': 'entfaellt', ausschuss: 'stellungnahme', nationalrat: 'durch' })
      expect(wegCellLabel(r, 'stellungnahme')).toBe('Unterstützung und Stellungnahme möglich')
      expect(r.source?.href).toMatch(/^https:\/\/www\.parlament\.gv\.at\//)
    }
    const vb = rowOf(ANLIEGEN_MATRIX, 'anliegen-volksbegehren')
    expect(vb.cells).toEqual({ eingebracht: 'durch', 'erste-lesung': 'teils', ausschuss: 'stellungnahme', nationalrat: 'durch' })
    expect(wegCellLabel(vb, 'stellungnahme')).toBe('Stellungnahme möglich')
    expect(vb.stationLabels?.eingebracht).toBe('Eingelangt')
    // Its way to a law is the national row, linked, not repeated.
    expect(vb.noteLink?.href).toBe(wegHref('volksbegehren'))
    // The Petition an den Bundesrat (§ 25 GO-BR): its rail's own names for two columns, the plenary only after a report.
    const br = rowOf(ANLIEGEN_MATRIX, 'anliegen-petition-bundesrat')
    expect(br.cells).toEqual({ eingebracht: 'durch', 'erste-lesung': 'entfaellt', ausschuss: 'stellungnahme', nationalrat: 'teils' })
    expect(br.stationLabels).toEqual({ nationalrat: 'Bundesrat' })
    expect(wegCellLabel(br, 'stellungnahme')).toBe('Unterstützung und Stellungnahme möglich')
    expect(br.source?.href).toMatch(/^https:\/\/www\.parlament\.gv\.at\//)
    expect(ANLIEGEN_MATRIX.title).toBe('Anliegen')
  })

  it('Petition, Bürgerinitiative, Volksbegehren and Petition an den Bundesrat link to their kind on /anliegen', () => {
    for (const r of rowsOf(ANLIEGEN_MATRIX)) {
      expect(isAnliegenLink(r.href), r.id).toBe(true)
      // The two kinds of which hardly one is open link the list without „Nur offene" (`alle=1`): their plain link landed on an empty list.
      const rarelyOpen = ['anliegen-volksbegehren', 'anliegen-petition-bundesrat'].includes(r.id)
      expect(Object.keys(queryOf(r.href!)), r.id).toEqual(rarelyOpen ? ['art', 'alle'] : ['art'])
      if (rarelyOpen) expect(queryOf(r.href!).alle, r.id).toBe('1')
      expect(anliegenArtOf(queryOf(r.href!).art), r.id).toBe(r.id.replace('anliegen-', ''))
    }
  })
})

describe('instruments the monitor does not follow', () => {
  it('are the three without a matrix, with unique ids, words for what one can do, in the matrices\' order: Bund, Land, EU', () => {
    expect(WEG_INSTRUMENTS.map((i) => i.id)).toEqual(['volksbefragung', 'laender', 'eu-petition'])
    const order = { bund: 0, land: 1, eu: 2 }
    const levels = WEG_INSTRUMENTS.map((i) => order[i.level])
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    for (const i of WEG_INSTRUMENTS) {
      expect(i.act.length, i.id).toBeGreaterThan(0)
      expect(i.notFollowed.length, i.id).toBeGreaterThan(0)
    }
  })

  it('a route of a matrix does not stand in the list a second time (15./16.11.2026)', () => {
    // The national rows: the Länder line's „Petition" is the Landtag's, not the Nationalrat's row of that name.
    const rowLabels = WEGE.map((w) => w.label)
    for (const i of WEG_INSTRUMENTS) {
      expect(i.name.split(/,\s*/).some((part) => rowLabels.includes(part)), i.id).toBe(false)
      expect(i.name, i.id).not.toMatch(/Volksbegehren|Volksabstimmung/)
    }
  })

  it('the Länder rows say where their instruments are published, and „Quellen nicht geprüft" stays only where nobody read it (volksrechte-laender.md, 04.12.2026)', () => {
    const reason = (id: string) => WEGE.find((w) => w.id === id)!.notFollowed
    expect(reason('landes-volksbegehren')).toBe('meist im Amtsblatt des Landes oder an der Amtstafel veröffentlicht')
    expect(reason('landesgesetz-volksabstimmung')).toBe('Quellen nicht geprüft')
    expect(WEG_INSTRUMENTS.find((i) => i.id === 'laender')!.notFollowed).toBe('Volksbefragungen selten (fünf im Landesgesetzblatt des RIS); Bürgerrat nicht geprüft')
  })

  it('the two counts of the Bund\'s referenda stand beside the ministry\'s page that states them (05.12.2026)', () => {
    const abstimmung = WEGE.find((w) => w.id === 'gesetz-volksabstimmung')!
    const befragung = WEG_INSTRUMENTS.find((i) => i.id === 'volksbefragung')!
    expect(abstimmung.notFollowed).toBe('zwei seit 1945, zuletzt 1994')
    expect(befragung.notFollowed).toBe('bisher eine (2013), an kein Gesetz gebunden')
    for (const source of [abstimmung.source, befragung.source]) {
      expect(source).toEqual({ label: 'bmi.gv.at', href: 'https://www.bmi.gv.at/410/start.html' })
    }
  })

  it('no reason says „nicht geprüft" where the sources were read (petitionen-laender-und-eu.md)', () => {
    for (const i of WEG_INSTRUMENTS) expect(i.notFollowed, i.id).not.toBe('Quellen nicht geprüft')
    expect(WEG_INSTRUMENTS.find((i) => i.id === 'eu-petition')!.source?.href).toMatch(/^https:\/\/www\.europarl\.europa\.eu\//)
  })

  it('the heading says what the list is, and the lede no longer lists what is followed', () => {
    expect(WEGE_COPY.instrumentsHeading).toBe('Nicht im Monitor')
    expect(WEGE_COPY.instrumentsLede).not.toMatch(/Petition|Konsultation|Bürgerinitiativ/)
    // A paragraph of its own under the heading since 11.12.2026, so a sentence, not a fragment after a colon.
    expect(WEGE_COPY.instrumentsLede).toMatch(/^[A-ZÄÖÜ].*\.$/)
  })
})

describe('the Volksabstimmung, a station of a law\'s path (16.11.2026)', () => {
  it('is a row for the Bund and one for the Länder: after the Beschluss, kundgemacht only if accepted, not followed', () => {
    for (const id of ['gesetz-volksabstimmung', 'landesgesetz-volksabstimmung'] as const) {
      const w = WEGE.find((x) => x.id === id)!
      expect(w.cells, id).toEqual({ entwurf: 'teils', begutachtung: 'teils', rv: 'teils', parlament: 'durch', bgbl: 'teils' })
      expect(w.notFollowed, id).not.toBeNull()
      expect(w.href, id).toBeNull()
    }
    expect(WEGE.find((x) => x.id === 'gesetz-volksabstimmung')!.level).toBe('bund')
    expect(WEGE.find((x) => x.id === 'landesgesetz-volksabstimmung')!.level).toBe('land')
  })
})

describe('Anliegen an den Bund (15.11.2026)', () => {
  it('the Volksbegehren row is followed for its time in the Nationalrat and says what before it is not', () => {
    const w = WEGE.find((x) => x.id === 'volksbegehren')!
    expect(w.notFollowed).toBeNull()
    expect(w.note).toBe('im Monitor für seine Zeit im Nationalrat')
    expect(w.gap).toBe('Nicht im Monitor: Unterstützung und Eintragung, solange sie laufen; ihr Ergebnis zeigt er ab dem Einlangen.')
    expect(isAnliegenLink(w.href)).toBe(true)
    expect(anliegenArtOf(queryOf(w.href!).art)).toBe('volksbegehren')
  })

  it('only a followed row names a gap', () => {
    for (const w of WEG_MATRICES.flatMap(rowsOf).filter((x) => x.gap !== undefined)) {
      expect(w.notFollowed, w.id).toBeNull()
      expect(w.gap!.length, w.id).toBeGreaterThan(0)
    }
  })
})

describe('wege links into the list', () => {
  it('lead to the Bund\'s or the Länder\'s list only, and to both', () => {
    for (const href of listLinks) expect(isDraftListLink(href), href).toBe(true)
    for (const path of DRAFT_LISTS) expect(listLinks.some((href) => href.startsWith(`${path}?`)), path).toBe(true)
  })

  it('use only parameters the list page reads', () => {
    for (const href of listLinks) {
      for (const key of Object.keys(queryOf(href))) expect(LIST_PARAMS.has(key), `${href}: ${key}`).toBe(true)
    }
  })

  it('carry values the list keeps: the filter round trip reproduces each link', () => {
    for (const href of listLinks) {
      const filters = queryOf(href)
      expect(draftUrlQuery(draftFiltersFromQuery(filters)), href).toEqual(filters)
    }
  })

  it('a station header links only where the list has that tab', () => {
    expect(WEG_STATIONS.find((s) => s.id === 'entwurf')!.href).toBeNull()
    for (const s of WEG_STATIONS.filter((x) => x.id !== 'entwurf')) {
      expect(draftFiltersFromQuery(queryOf(s.href!)).stations).toEqual([s.id])
    }
  })

  it('a row opens the view its old link opened, in the new parameters (18.12.2026)', () => {
    /* Each row's link as it stood until 18.12.2026: the new one must land
     * on the same view, so on exactly the same rows (`viewOfOldAddress`). */
    const OLD: Record<string, Record<string, string>> = {
      gesetz: { art: 'gesetz' },
      'gesetz-als-antrag': { art: 'als-antrag' },
      'gesetz-als-ausschussantrag': { art: 'als-ausschussantrag' },
      'vorlage-ohne-begutachtung': { begutachtung: 'ohne', art: 'vorlage' },
      'antrag-ohne-begutachtung': { begutachtung: 'ohne', art: 'antrag' },
      ausschussantrag: { begutachtung: 'ohne', art: 'ausschussantrag' },
      verordnung: { art: 'verordnung' },
      staatsvertrag: { art: 'staatsvertraege' },
      landesgesetz: { art: 'gesetz' },
      'landesgesetz-ohne-entwurf': { begutachtung: 'ohne', art: 'landesgesetz' },
    }
    for (const [id, old] of Object.entries(OLD)) {
      const f = draftFiltersFromQuery(queryOf(WEGE.find((w) => w.id === id)!.href!))
      expect({ norm: f.norm, begutachtung: f.begutachtung, weg: f.weg }, id).toEqual(viewOfOldAddress(old.art, old.begutachtung))
    }
    // The open Initiativanträge's mark: the old „Alle Initiativanträge".
    const open = draftFiltersFromQuery(queryOf(WEGE.find((w) => w.id === 'antrag-ohne-begutachtung')!.openHref!))
    expect({ norm: open.norm, begutachtung: open.begutachtung, weg: open.weg }).toEqual(viewOfOldAddress('initiativantraege', undefined))
  })

  it('the Länder rows open the Länder\'s list, the Bund\'s rows the Bund\'s, with no sources parameter (10.12.2026)', () => {
    const listRows = WEGE.filter((x) => x.href && !isAnliegenLink(x.href))
    const land = listRows.filter((x) => x.level === 'land')
    const bund = listRows.filter((x) => x.level === 'bund')
    expect(land.length).toBeGreaterThan(0)
    expect(bund.length).toBeGreaterThan(0)
    for (const w of land) expect(new URL(w.href!, 'https://example.invalid').pathname, w.id).toBe(LAENDER_DRAFTS_PATH)
    for (const w of bund) expect(new URL(w.href!, 'https://example.invalid').pathname, w.id).toBe(BUND_DRAFTS_PATH)
    for (const w of listRows) expect(queryOf(w.href!), w.id).not.toHaveProperty(SOURCE_PARAM)
  })
})

describe('wegFor', () => {
  it('maps a record to its row, or to none where none fits for certain', () => {
    expect(wegFor({ source: 'ministerialentwurf', viaAntrag: false })).toBe('gesetz')
    expect(wegFor({ source: 'ministerialentwurf', viaAntrag: true })).toBe('gesetz-als-antrag')
    expect(wegFor({ source: 'ministerialentwurf', viaAntrag: false, viaAusschussantrag: true })).toBe('gesetz-als-ausschussantrag')
    expect(wegFor({ source: 'ris', kind: 'verordnung' })).toBe('verordnung')
    expect(wegFor({ source: 'ris', kind: 'gesetz' })).toBe('gesetz')
    expect(wegFor({ source: 'ris', kind: 'unbestimmt' })).toBeNull()
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: true })).toBe('vorlage-ohne-begutachtung')
    expect(wegFor({ source: 'vorlage', ityp: 'A', withoutBegutachtung: true })).toBe('antrag-ohne-begutachtung')
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: false })).toBeNull()
    // A committee's motion: the draft's row where it carries one, its own otherwise (07.12.2026).
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: false, itemKind: 'ausschussantrag', motionDraft: 'whole' })).toBe('gesetz-als-ausschussantrag')
    // Only a part of a draft: neither row for certain, so the overview (review, 07.12.2026).
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: false, itemKind: 'ausschussantrag', motionDraft: 'part' })).toBeNull()
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: false, itemKind: 'ausschussantrag', motionDraft: 'none' })).toBe('ausschussantrag')
    expect(wegFor({ source: 'vorlage', ityp: 'I', withoutBegutachtung: false, itemKind: 'ausschussantrag' })).toBe('ausschussantrag')
    expect(wegFor({ source: 'land', kind: 'gesetz' })).toBe('landesgesetz')
    expect(wegFor({ source: 'land', kind: 'verordnung' })).toBe('landesverordnung')
    expect(wegFor({ source: 'landesgesetz' })).toBe('landesgesetz-ohne-entwurf')
  })

  it('builds a link the page reads back', () => {
    for (const id of WEG_IDS) {
      const weg = new URL(wegHref(id), 'https://example.invalid').searchParams.get('weg')
      expect(isWegId(weg)).toBe(true)
    }
    expect(isWegId('nope')).toBe(false)
  })

  it('leads every id to the page, which holds its row and selects it (one page since 10.12.2026)', () => {
    for (const id of [...WEG_IDS, ...EU_WEG_IDS]) {
      const url = new URL(wegHref(id), 'https://example.invalid')
      expect(url.pathname, id).toBe(WEGE_PAGE.path)
      expect(wegSelected(WEGE_PAGE, url.searchParams.get('weg')), id).toBe(id)
    }
    expect(wegHref('gesetz')).toBe('/wege?weg=gesetz#weg-gesetz')
    expect(wegHref('eu-richtlinie')).toBe('/wege?weg=eu-richtlinie#weg-eu-richtlinie')
  })

  it('opens the page at the row: every link carries the anchor of the row it marks (11.12.2026)', () => {
    // Without it a reader from a draft's page landed at the top, the marked row far below.
    for (const id of [...WEG_IDS, ...EU_WEG_IDS]) {
      const url = new URL(wegHref(id), 'https://example.invalid')
      expect(url.hash, id).toBe(`#${wegRowAnchor(url.searchParams.get('weg')!)}`)
    }
    expect(wegRowAnchor('gesetz')).toBe('weg-gesetz')
  })
})

describe('one page, the levels in the header\'s order (10.12.2026)', () => {
  const page = WEGE_PAGE
  const matricesOf = (id: string) => page.groups.find((g) => g.id === id)!.matrices.map((m) => m.id)

  it('stands at /wege, „Wege der Gesetzgebung" without a place', () => {
    expect(WEGE_STATE).toBe('at')
    expect(page.path).toBe('/wege')
    expect(page.title).toBe('Wege der Gesetzgebung')
    expect(page.title).toBe(WEGE_COPY.title)
    expect(page.lede).toBe(WEGE_COPY.lede)
    expect(page.description.length).toBeGreaterThan(0)
    // The search title is the page's question in a reader's words, never its name (08.12.2026);
    // it names the country from the same configuration as before.
    expect(page.searchTitle).toBe(`Wie entstehen EU-Recht und Gesetze in ${EU_MEMBER_STATE_NAME_DE} – und wo kann ich mich beteiligen?`)
    expect(page.searchTitle).not.toContain(WEGE_COPY.title)
    // The EU's lede of 16.11.2026 lives on in the one lede: a text walks to Geltung or Umsetzung, an Anliegen is no text that comes to apply.
    expect(page.lede).toMatch(/gilt oder umgesetzt wird/)
    expect(page.lede).toMatch(/Anliegen/)
  })

  it('the Parliament\'s video is the Bund\'s table\'s and says so: under its title, on no other table (11.12.2026)', () => {
    const [bund] = NATIONAL_MATRICES
    expect(bund!.explainer?.lead).toBe('So entsteht ein Bundesgesetz:')
    expect(page.groups.find((g) => g.id === 'bund')!.matrices[0]).toBe(bund)
    expect(wegePageMatrices(page).filter((m) => m.explainer).map((m) => m.id)).toEqual(['bund'])
    // Linked, never embedded: an official page.
    expect(bund!.explainer!.href).toMatch(/^https:\/\/www\.parlament\.gv\.at\//)
  })

  it('has three groups, EU, Bund, Länder, under the header\'s words, each with its id', () => {
    expect(page.groups.map((g) => g.id)).toEqual([...SITE_LEVELS])
    expect(page.groups.map((g) => g.label)).toEqual(SITE_LEVELS.map((l) => SITE_LEVEL_LABEL_DE[l]))
    expect(page.groups.map((g) => g.label)).toEqual(['EU', 'Bund', 'Länder'])
    expect(matricesOf('eu')).toEqual(['eu', 'eci'])
    // „Anliegen an den Bund" is the Bund's, as its address says.
    expect(matricesOf('bund')).toEqual(['bund', 'anliegen'])
    expect(matricesOf('laender')).toEqual(['land', 'laender-anliegen'])
    for (const level of SITE_LEVELS) expect(wegeGroupHref(level)).toBe(`/wege#${level}`)
  })

  it('names every table by its list\'s name under the level\'s heading, once per level, never typed a second time (11.12.2026)', () => {
    expect(Object.fromEntries(WEG_MATRICES.map((m) => [m.id, m.title]))).toEqual({
      eu: LEVEL_SECTION_NAME_DE[EU_VORHABEN_PATH],
      eci: LEVEL_SECTION_NAME_DE[EU_ANLIEGEN_PATH],
      bund: LEVEL_SECTION_NAME_DE[BUND_DRAFTS_PATH],
      anliegen: LEVEL_SECTION_NAME_DE[BUND_ANLIEGEN_PATH],
      land: LEVEL_SECTION_NAME_DE[LAENDER_DRAFTS_PATH],
      'laender-anliegen': LAENDER_ANLIEGEN_SECTION_DE,
    })
    expect(wegePageMatrices(page).map((m) => m.title)).toEqual(['Vorhaben', 'Anliegen', 'Entwürfe', 'Anliegen', 'Entwürfe', 'Anliegen'])
    for (const group of page.groups) {
      const inGroup = group.matrices.map((m) => m.title)
      expect(new Set(inGroup).size).toBe(inGroup.length)
    }
    const titles = [...new Set(WEG_MATRICES.map((m) => m.title))]
    // The words come from `LEVEL_SECTION_NAME_DE`; the module that builds the tables does not spell them out.
    const source = readFileSync(new URL('../app/utils/wege.ts', import.meta.url), 'utf8')
    for (const t of titles) for (const q of [`'${t}'`, `\`${t}\``, `"${t}"`]) expect(source, t).not.toContain(q)
  })

  it('shows a table\'s title above its box only where its level holds several; a subgroup\'s heading on the rails stands one below (11.12.2026)', () => {
    // Every level holds two tables since the Länder's Anliegen (11.12.2026).
    expect(page.groups.filter((g) => wegeTitlesShown(g)).map((g) => g.id)).toEqual(['eu', 'bund', 'laender'])
    expect(page.groups.map((g) => wegBlockHeadingLevel(g))).toEqual([4, 4, 4])
    expect(wegeTitlesShown({ matrices: [] })).toBe(false)
    expect(wegeTitlesShown({ matrices: [EU_MATRIX] })).toBe(false)
    expect(wegeTitlesShown({ matrices: [EU_MATRIX, ECI_MATRIX] })).toBe(true)
    expect(wegBlockHeadingLevel({ matrices: [NATIONAL_MATRICES[1]!] })).toBe(3)
  })

  it('keeps every matrix and instrument tagged with its jurisdiction, each level read from its own', () => {
    expect(WEGE_LEVEL_JURISDICTION).toEqual({ eu: 'eu', bund: WEGE_STATE, laender: WEGE_STATE })
    for (const g of page.groups) {
      expect(g.jurisdiction, g.id).toBe(WEGE_LEVEL_JURISDICTION[g.id])
      for (const m of g.matrices) expect(m.jurisdiction, m.id).toBe(g.jurisdiction)
    }
    for (const i of WEG_INSTRUMENTS) expect(i.jurisdiction, i.id).toBe(i.level === 'eu' ? 'eu' : WEGE_STATE)
  })

  it('draws every matrix, row and instrument once', () => {
    expect([...wegePageMatrices(page)].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...WEG_MATRICES].sort((a, b) => a.id.localeCompare(b.id)))
    const rows = wegePageRows(page).map((r) => r.id)
    expect(new Set(rows).size).toBe(rows.length)
    expect(rows.length).toBe(WEG_MATRICES.flatMap(rowsOf).length)
    expect([...page.instruments].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...WEG_INSTRUMENTS].sort((a, b) => a.id.localeCompare(b.id)))
  })

  it('lists „Nicht im Monitor" in the groups\' order, the EU\'s first', () => {
    expect(page.instruments.map((i) => i.id)).toEqual(['eu-petition', 'volksbefragung', 'laender'])
  })

  it('the crossing from a directive to the draft that carries it out leads down the page to the Bund\'s group', () => {
    const directive = rowOf(EU_MATRIX, 'eu-richtlinie')
    expect(directive.noteHref).toBe(wegeGroupHref('bund'))
    expect(directive.noteLink).toEqual(EU_IMPLEMENTING_LIST)
    // The EU's own pages lead to the EU's group.
    expect(EU_WEGE_LINK).toEqual({ label: 'Wege der Gesetzgebung in der EU', href: '/wege#eu' })
  })

  it('every internal link of the page leads to a page that exists, a row it holds, or a section it has', () => {
    const anchors: Record<string, Set<string>> = {
      [EU_VORHABEN_PATH]: new Set(['eu-fenster']),
      [EU_COUNTRY_PATH]: new Set(['eu-umsetzung', 'eu-akte-heading', 'eu-wiederholt-heading']),
      [EU_ANLIEGEN_PATH]: new Set(['eu-buergerinitiativen']),
      '/rechtslage': new Set(['begutachtung', 'laender', 'volksrechte']),
      [WEGE_PATH]: new Set([...page.groups.map((g) => g.id), ...wegePageRows(page).map((r) => `weg-${r.id}`)]),
    }
    const links = [
      ...wegePageMatrices(page).flatMap((m) => m.stations.map((s) => s.href)),
      ...wegePageRows(page).flatMap((r) => [r.href, r.noteHref ?? null, r.noteLink?.href ?? null]),
      EU_WEGE_LINK.href,
    ].filter((h): h is string => h !== null)
    for (const href of links) {
      const url = new URL(href, 'https://example.invalid')
      if (url.pathname === WEGE_PATH) {
        const weg = url.searchParams.get('weg')
        if (weg !== null) expect(wegSelected(page, weg), href).toBe(weg)
      } else {
        expect([BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH, BUND_ANLIEGEN_PATH, '/datenlage', '/rechtslage', EU_VORHABEN_PATH, EU_COUNTRY_PATH, EU_ANLIEGEN_PATH], href).toContain(url.pathname)
      }
      if (url.hash) expect(anchors[url.pathname]?.has(url.hash.slice(1)), href).toBe(true)
    }
  })

  it('?weg= selects a row of any level; an unknown value selects nothing', () => {
    expect(wegSelected(page, 'gesetz')).toBe('gesetz')
    expect(wegSelected(page, ['landesgesetz'])).toBe('landesgesetz')
    expect(wegSelected(page, 'eu-richtlinie')).toBe('eu-richtlinie')
    expect(wegSelected(page, 'eu-buergerinitiative')).toBe('eu-buergerinitiative')
    expect(wegSelected(page, 'nope')).toBeNull()
    expect(wegSelected(page, undefined)).toBeNull()
    expect(wegSelected(page, null)).toBeNull()
  })

  it('the sitemap holds the page', () => {
    const SITE = 'https://example.invalid'
    expect(buildSitemap(SITE, [])).toContain(`<loc>${SITE}${page.path}</loc>`)
  })
})

describe('euWegFor', () => {
  it('an act: its kind where the Cellar names its author; an act of the Commission its own row; nothing unread', () => {
    expect(euWegFor({ source: 'act', kind: 'richtlinie', adoptedBy: 'parlament-rat' })).toBe('eu-richtlinie')
    expect(euWegFor({ source: 'act', kind: 'verordnung', adoptedBy: 'rat' })).toBe('eu-verordnung')
    expect(euWegFor({ source: 'act', kind: 'verordnung', adoptedBy: 'kommission' })).toBe('eu-kommission')
    expect(euWegFor({ source: 'act', kind: 'richtlinie', adoptedBy: 'unbekannt' })).toBeNull()
    expect(euWegFor({ source: 'act', kind: 'verordnung', adoptedBy: null })).toBeNull()
    expect(euWegFor({ source: 'act', kind: 'beschluss', adoptedBy: 'parlament-rat' })).toBeNull()
    expect(euWegFor({ source: 'act', kind: 'rahmenbeschluss', adoptedBy: 'rat' })).toBeNull()
  })

  it('an initiative or a proposal\'s consultation: the act the Commission foresees', () => {
    expect(euWegFor({ source: 'portal', actType: 'PROP_DIR' })).toBe('eu-richtlinie')
    expect(euWegFor({ source: 'portal', actType: 'PROP_REG' })).toBe('eu-verordnung')
    expect(euWegFor({ source: 'portal', actType: 'REG_DEL' })).toBe('eu-kommission')
    expect(euWegFor({ source: 'portal', actType: 'DIR_IMPL' })).toBe('eu-kommission')
    expect(euWegFor({ source: 'portal', actType: 'PROP_DEC' })).toBeNull()
    expect(euWegFor({ source: 'portal', actType: 'COMMUNIC' })).toBeNull()
    expect(euWegFor({ source: 'portal', actType: null })).toBeNull()
  })
})

describe('every blue mark links to where that can be done now (16.11.2026)', () => {
  /** Every blue cell of every matrix, as `matrix/row/station → link`. */
  const links = Object.fromEntries(WEG_MATRICES.flatMap((m) => wegMatrixRows(m).flatMap((r) =>
    m.stations.filter((st) => r.cells[st.id] === 'stellungnahme').map((st) => [`${m.id}/${r.id}/${st.id}`, wegCellHref(r, st.id)]))))

  it('pins each link, or none with the reason at the row', () => {
    expect(links).toEqual({
      'bund/gesetz/begutachtung': `${BUND_DRAFTS_PATH}?status=open&station=begutachtung&norm=gesetz&begutachtung=mit`,
      'bund/gesetz/rv': `${BUND_DRAFTS_PATH}?status=open&station=rv&norm=gesetz&begutachtung=mit`,
      'bund/gesetz/parlament': `${BUND_DRAFTS_PATH}?status=open&station=parlament&norm=gesetz&begutachtung=mit`,
      // The route is known only once the law is kundgemacht.
      'bund/gesetz-als-antrag/begutachtung': null,
      'bund/gesetz-als-antrag/parlament': null,
      'bund/gesetz-als-ausschussantrag/begutachtung': null,
      'bund/gesetz-als-ausschussantrag/parlament': null,
      'bund/vorlage-ohne-begutachtung/rv': `${BUND_DRAFTS_PATH}?status=open&station=rv&begutachtung=ohne&weg=regierungsvorlage`,
      'bund/vorlage-ohne-begutachtung/parlament': `${BUND_DRAFTS_PATH}?status=open&station=parlament&begutachtung=ohne&weg=regierungsvorlage`,
      // Open Initiativanträge are rows where their chip is ticked.
      'bund/antrag-ohne-begutachtung/parlament': `${BUND_DRAFTS_PATH}?status=open&station=parlament&weg=initiativantrag`,
      // Under its row's view („Ohne Entwurf") an open Ausschussantrag is never a row.
      'bund/ausschussantrag/parlament': null,
      // No chip of its own.
      'bund/bundesrat-antrag/parlament': null,
      'bund/volksbegehren/parlament': `${BUND_ANLIEGEN_PATH}?art=volksbegehren`,
      'bund/verordnung/begutachtung': `${BUND_DRAFTS_PATH}?status=open&station=begutachtung&norm=verordnung`,
      // Not followed.
      'bund/regulierungsbehoerde/begutachtung': null,
      'land/landesgesetz/begutachtung': `${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung&norm=gesetz&begutachtung=mit`,
      'land/landesverordnung/begutachtung': `${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung&norm=verordnung`,
      'anliegen/anliegen-petition/ausschuss': `${BUND_ANLIEGEN_PATH}?art=petition`,
      'anliegen/anliegen-buergerinitiative/ausschuss': `${BUND_ANLIEGEN_PATH}?art=buergerinitiative`,
      'anliegen/anliegen-volksbegehren/ausschuss': `${BUND_ANLIEGEN_PATH}?art=volksbegehren`,
      'anliegen/anliegen-petition-bundesrat/ausschuss': `${BUND_ANLIEGEN_PATH}?art=petition-bundesrat`,
      'eu/eu-richtlinie/konsultation': `${EU_VORHABEN_PATH}#eu-fenster`,
      'eu/eu-richtlinie/vorschlag': `${EU_VORHABEN_PATH}#eu-fenster`,
      'eu/eu-verordnung/konsultation': `${EU_VORHABEN_PATH}#eu-fenster`,
      'eu/eu-verordnung/vorschlag': `${EU_VORHABEN_PATH}#eu-fenster`,
      'eu/eu-kommission/vorschlag': `${EU_VORHABEN_PATH}#eu-fenster`,
      'eci/eu-buergerinitiative/sammlung': EU_ANLIEGEN_PATH,
    })
  })
  it('links no mark but the blue one', () => {
    for (const m of WEG_MATRICES) for (const r of wegMatrixRows(m)) for (const st of m.stations) {
      if (r.cells[st.id] !== 'stellungnahme') expect(wegCellHref(r, st.id)).toBeNull()
    }
  })
  it('writes the address the list writes itself, on a tab the Art leaves open, with the open filter on', () => {
    const onLists = Object.values(links).filter(isDraftListLink)
    // Both lists are reached, so the loop below checks real links.
    for (const path of DRAFT_LISTS) expect(onLists.some((href) => href.startsWith(`${path}?`)), path).toBe(true)
    for (const href of onLists) {
      const params = new URLSearchParams(href.split('?')[1])
      const f = draftFiltersFromQuery(Object.fromEntries(params))
      expect(f.status).toBe('open')
      expect(f.stations).toHaveLength(1)
      expect(stationTabsFor(f.norm, href.startsWith(`${BUND_DRAFTS_PATH}?`) ? 'bund' : 'land').find((t) => t.value === f.stations[0])?.disabled).toBeFalsy()
      // No topic in these links: every value a string (`draftUrlQuery`).
      const own = new URLSearchParams(draftUrlQuery(f) as Record<string, string>)
      own.forEach((v, k) => expect(params.get(k)).toBe(v))
    }
  })
  it('names where it leads, the row\'s own words first', () => {
    const [bund] = NATIONAL_MATRICES
    const row = wegMatrixRows(bund!).find((r) => r.id === 'antrag-ohne-begutachtung')!
    const parlament = bund!.stations.find((s) => s.id === 'parlament')!
    expect(wegCellLinkName(row, parlament)).toBe('Stellungnahme möglich: Initiativantrag ohne Entwurf, Parlament – offene anzeigen')
    const eci = wegMatrixRows(ECI_MATRIX)[0]!
    expect(wegCellLinkName(eci, ECI_MATRIX.stations[1]!)).toBe('Unterstützung möglich: Europäische Bürgerinitiative, Sammlung – offene anzeigen')
    // A station the row names itself is said once.
    const kommission = wegMatrixRows(EU_MATRIX).find((r) => r.id === 'eu-kommission')!
    expect(wegCellLinkName(kommission, EU_MATRIX.stations[1]!)).toBe('Rückmeldung möglich: Rechtsakt der Kommission – offene anzeigen')
  })
})

describe('the Länder\'s Anliegen (11.12.2026, the law read in RIS)', () => {
  const cells = (id: string) => LAENDER_ANLIEGEN_MATRIX.blocks.flatMap((b) => b.rows).find((r) => r.id === id)!.cells

  it('stands under „Länder" after the Entwürfe, with the Bund\'s Anliegen columns but „Erste Lesung"', () => {
    expect(LAENDER_ANLIEGEN_MATRIX.level).toBe('laender')
    expect(LAENDER_ANLIEGEN_MATRIX.stations.map((s) => s.label)).toEqual(['Eingebracht', 'Ausschuss', 'Landtag'])
    expect(LAENDER_ANLIEGEN_MATRIX.blocks.flatMap((b) => b.rows).map((r) => r.label)).toEqual(['Petition an den Landtag', 'Volksbegehren'])
  })

  it('marks a petition\'s support outlined (Salzburg, Tirol) and its plenary as some cases only', () => {
    expect(cells('laender-anliegen-petition')).toEqual({ eingebracht: 'durch', ausschuss: 'stellungnahme-teils', landtag: 'teils' })
  })

  it('gives the Volksbegehren its committee\'s Begutachtung where Kärnten and Oberösterreich allow it, here and on its way to a law', () => {
    expect(cells('laender-anliegen-volksbegehren')).toEqual({ eingebracht: 'durch', ausschuss: 'stellungnahme-teils', landtag: 'durch' })
    expect(WEGE.find((w) => w.id === 'landes-volksbegehren')!.cells.begutachtung).toBe('stellungnahme-teils')
  })

  it('counts the Gemeinden\'s initiatives as the Volksbegehren they are, in one row', () => {
    expect(WEGE.some((w) => (w.id as string) === 'landes-initiative')).toBe(false)
    expect(WEGE.find((w) => w.id === 'landes-volksbegehren')!.note).toBe('auch von Gemeinden, in fünf Ländern; Vorlage in Niederösterreich und Salzburg')
  })

  it('follows none of them, and says why at each row', () => {
    for (const r of LAENDER_ANLIEGEN_MATRIX.blocks.flatMap((b) => b.rows)) {
      expect(r.notFollowed, r.id).toBeTruthy()
      expect(r.href, r.id).toBeNull()
    }
  })
})
