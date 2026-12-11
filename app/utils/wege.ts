/**
 * The page „Wege der Gesetzgebung" at `/wege` (`WEGE_PAGE`), one page for
 * the EU, the Bund and the Länder in the header's order since 10.12.2026,
 * and first the kinds of path a text can take to a law or a Verordnung, as the
 * country's national matrices draw them: one row per kind, one column per station
 * of the rail (`StationId`), and per cell whether the path passes the
 * station, skips it, or whether that depends on the case. Under the matrix,
 * the instruments that stand BESIDE a norm's path and have no stations
 * (`WEG_INSTRUMENTS`).
 *
 * It replaces the section „Der Weg eines Entwurfs" of /so-funktionierts
 * (14.11.2026), which told two of these paths in some 900 words.
 *
 * THE LAW IS THE SOURCE (14.11.2026, second pass). The first version was
 * built from what the monitor's code knows; it was then held against the
 * law in `docs/research/wege-zu-einer-rechtsnorm.md` („Abgleich mit der
 * Grafik") and corrected row by row. Every cell names the provision it
 * stands on, as the memo cites it; what the memo lists under „Offen" is
 * `teils` (the grey dot, which claims no Stellungnahme) or left out, never
 * drawn as a fact. A row the monitor does not
 * follow is still drawn — the law has the path — and says why
 * (`notFollowed`); whether the monitor follows a row is read from the code
 * named at the row.
 *
 * Left out on purpose, as no route on which anyone can take part: the
 * Notverordnung (Art. 18 Abs. 3–5 B-VG), the Wiederverlautbarung (Art. 49a)
 * and a VfGH-Aufhebung (Art. 140 Abs. 5) pass only „Kundgemacht"; the
 * Bundesrat's Einspruch and the Beharrungsbeschluss (Art. 42) are branches
 * inside „Parlament"; the Länder's Verordnungen of the
 * Landeshauptmann or a Bezirksverwaltungsbehörde, their Notverordnung (Art.
 * 97 Abs. 3) and their Art. 15a Abs. 2 agreements, where the memo leaves the
 * stations open.
 *
 * The German copy lives here and nowhere in the page, so a second language
 * replaces this module's strings and not the template.
 *
 * The Volksabstimmung (Art. 43, 44 Abs. 3 B-VG; in the Länder their own
 * constitutions) is a row since 16.11.2026, once for the Bund and once for
 * the Länder: it stands between the Beschluss and the Kundmachung, so it
 * belongs to a law's path, not beside it. It has no column — a sixth
 * station would be empty in every other row — so the row says it in its
 * note, and its Kundmachung is `teils` (only if accepted). Until then it
 * stood in the list „Nicht im Monitor" as an instrument.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it as it is.
 */
import { gapDe } from '#shared/utils/gaps'
import type { Level } from '#shared/utils/levels'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_VORHABEN_PATH, LAENDER_ANLIEGEN_SECTION_DE, LAENDER_DRAFTS_PATH, LEVEL_SECTION_NAME_DE, SITE_LEVELS, SITE_LEVEL_LABEL_DE, type SiteLevel } from '#shared/utils/levelPaths'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_PATH } from '#shared/utils/rechtslage'
import { DRAFT_STATION_LABEL, DRAFT_STATION_ORDER, GAZETTE_NAME, PARLIAMENT_NAME } from '#shared/utils/draftStations'
import type { AnliegenKind, DraftStation, EuActHead, EuAdoptedBy, LandDraftKind, ProcedureItemKind, RisConsultationKind } from '#shared/types'
import { EU_MEMBER_STATE_ECI, EU_MEMBER_STATE_NAME_DE } from '#shared/utils/eu'
import { EP_PETITIONEN, PARLAMENT_PETITIONEN, type SourceAddress } from '#shared/utils/quellenAdressen'
import { PAGE_NAME_DE, WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import { SECOND_ROUND_CLAUSE, type StationId } from './spine'
import { draftFiltersFromQuery, draftUrlQuery } from './draftFilters'
import { EU_BUERGERINITIATIVE_DE } from './euBuergerinitiative'
import { euInitiativeTrackOf } from './euInitiative'
import { EU_RAIL_DE } from './euRail'

/* ------------------------------------------------------------------ */
/* One page, the jurisdictions in the header's order (10.12.2026)      */
/* ------------------------------------------------------------------ */

/**
 * Whose ways a matrix or an instrument shows: the country this site
 * follows, or the EU. Every matrix and instrument carries it, so the data
 * says whose law each row is, and a second country's rows would be tagged
 * with its own id rather than written into Austria's.
 *
 * From 16.11.2026 each jurisdiction had a page of its own, so that a second
 * country would get one; since 10.12.2026 one page holds them, its groups
 * in the header's order (`SITE_LEVELS`), each level read from its
 * jurisdiction (`WEGE_LEVEL_JURISDICTION`).
 *
 * The country's id is its code as a path segment would carry it (`/at`, the
 * plan's step 6, set aside on 09.12.2026), taken from the configured Member
 * State
 * (`EU_MEMBER_STATE_ECI`, „AT"), never written here.
 */
export const WEGE_STATE = EU_MEMBER_STATE_ECI.toLowerCase() as Lowercase<typeof EU_MEMBER_STATE_ECI>
export type WegeJurisdiction = typeof WEGE_STATE | 'eu'

/** Whose law each of the header's levels is: the EU's own, the Bund's and the Länder's the country's. */
export const WEGE_LEVEL_JURISDICTION: Record<SiteLevel, WegeJurisdiction> = {
  eu: 'eu',
  bund: WEGE_STATE,
  laender: WEGE_STATE,
}

/** The page of ways: the EU's, the Bund's and the Länder's (10.12.2026; the EU's stood at `/eu-recht/wege` from 16.11.2026, now a 301 here). */
export const WEGE_PATH = '/wege'

/** A level's group on the page, by its anchor: `/wege#eu`. The group's id is the level's key. */
export function wegeGroupHref(level: SiteLevel): string {
  return `${WEGE_PATH}#${level}`
}

/**
 * The lists of drafts, where a national row's blue marks lead
 * (`wegCellHref`): the Bund's and the Länder's since 10.12.2026, when the
 * one list `/entwuerfe` was split by level. A Länder row needs no sources
 * parameter any more: the page is the Länder's.
 */
const DRAFTS_LIST_PATH_OF: Record<WegLevel, string> = { bund: BUND_DRAFTS_PATH, land: LAENDER_DRAFTS_PATH }
const DRAFTS_LIST_PATHS: readonly string[] = Object.values(DRAFTS_LIST_PATH_OF)

/**
 * What a path does at a station.
 *
 *  - `durch`: it passes the station.
 *  - `stellungnahme`: it passes, and anyone can file a Stellungnahme there —
 *    the blue mark („you can do something here").
 *  - `stellungnahme-teils`: it passes only in some cases, and where it
 *    does, anyone can file a Stellungnahme there — the blue mark outlined.
 *  - `teils`: it passes only in some cases, and nobody outside an invited
 *    circle takes part there; or the law as read does not settle it. The
 *    grey dot, which claims no Stellungnahme.
 *  - `entfaellt`: the path does not pass this station.
 *
 * „JE NACH FALL" SPLIT IN TWO (07.12.2026, maintainer): one grey mark for
 * „it depends" left a reader unable to tell a door that sometimes opens
 * from a station that sometimes happens. Of 32 such cells 4 are a door
 * (the outlined square), 28 a station (the grey dot); each cell's comment
 * names its provision. Where the law is not read far enough to say who
 * may take part, the cell stays grey: a blue mark is a promise.
 */
export type WegCell = 'durch' | 'stellungnahme' | 'stellungnahme-teils' | 'teils' | 'entfaellt'

/** The stations in the rail's order — the matrix's columns. */
export const WEG_STATION_ORDER: readonly StationId[] = ['entwurf', 'begutachtung', 'rv', 'parlament', 'bgbl']

export interface WegStation {
  id: StationId
  /** The list tabs' words (`DRAFT_STATION_LABEL`); „Entwurf" is the rail's. */
  label: string
  /** The list under that station's tab; null where the list has no such tab. */
  href: string | null
}

/** A level's stations, each leading to that level's list under its tab. */
export function wegStationsOf(level: WegLevel): readonly WegStation[] {
  return WEG_STATION_ORDER.map((id) => ({
    id,
    label: id === 'entwurf' ? 'Entwurf' : DRAFT_STATION_LABEL[id],
    // „Entwurf" is no tab: every row of the list is past it.
    href: id === 'entwurf' ? null : `${DRAFTS_LIST_PATH_OF[level]}?station=${id}`,
  }))
}

/** The Bund's stations: the matrix's columns as the Bund's list has them. */
export const WEG_STATIONS: readonly WegStation[] = wegStationsOf('bund')

export const WEG_IDS = [
  'gesetz',
  'gesetz-als-antrag',
  'gesetz-als-ausschussantrag',
  'vorlage-ohne-begutachtung',
  'antrag-ohne-begutachtung',
  'ausschussantrag',
  'bundesrat-antrag',
  'volksbegehren',
  'gesetz-volksabstimmung',
  'verordnung',
  'verordnung-ohne-begutachtung',
  'regulierungsbehoerde',
  'staatsvertrag',
  'landesgesetz',
  'landesgesetz-ohne-entwurf',
  'landtag-antrag',
  'landes-volksbegehren',
  'landes-initiative',
  'landesgesetz-volksabstimmung',
  'landesverordnung',
] as const

export type WegId = (typeof WEG_IDS)[number]

/**
 * The EU's rows that an EU object's page can name as its own
 * (`euWegFor`): an act's three kinds and the Citizens' Initiative. Listed
 * here, beside the national ids, so `wegHref` takes them without reading
 * the page, which is built from rows that call it.
 */
export const EU_WEG_IDS = ['eu-richtlinie', 'eu-verordnung', 'eu-kommission', 'eu-buergerinitiative'] as const

export type EuWegId = (typeof EU_WEG_IDS)[number]

/** The level a row belongs to: the site's levels (`shared/utils/levels.ts`, 03.12.2026), under this page's old name. */
export type WegLevel = Level

export interface Weg {
  id: WegId
  level: WegLevel
  label: string
  /** At most a few words; null where the row says it all. */
  note: string | null
  /** A link after the note, inside the site; null where none. */
  noteLink: { label: string; href: string } | null
  /** The official page behind what the row says, as its source: only an address that was read, never guessed. */
  source?: SourceAddress
  /** Why the monitor does not follow this path; null where it does. */
  notFollowed: string | null
  /**
   * What of a followed path the monitor does not show, one sentence — the
   * part before it reaches the monitor's source. Absent where nothing.
   */
  gap?: string
  cells: Record<StationId, WegCell>
  /**
   * The row's name under its subgroup's heading, where that heading already
   * says the rest (`WEG_SECTIONS`, 07.12.2026): „als Initiativantrag" under
   * „Gesetz aus einem Entwurf eines Ministeriums". Absent where `label` is
   * short enough. `label` stays the name that stands alone: a screen
   * reader hears it, and a blue mark's link is named by it. It contains
   * the short name, so a link's name holds its visible words (WCAG 2.5.3,
   * `tests/wege.test.ts`).
   */
  short?: string
  /** The list filtered to this kind; null where the list has no filter for it. */
  href: string | null
  /** Where the blue marks lead, where not the row's own list (`wegCellHref`). */
  openHref?: string | null
  /** Blue marks that lead nowhere, each with its reason at the row (`wegCellHref`). */
  openSkip?: readonly StationId[]
}

/* The Bundesministerium für Inneres on Volksabstimmung and Volksbefragung,
 * read 05.12.2026: „In Österreich haben auf Bundesebene bislang zwei
 * Volksabstimmungen und eine Volksbefragung stattgefunden", on 5 November
 * 1978, 12 June 1994 and 20 January 2013. The two rows that count them
 * („zwei seit 1945, zuletzt 1994", „bisher eine (2013)") stated the counts
 * without a source until then. One page for both: the ministry's page on
 * the Volksbefragung itself does not carry the sentence. */
const BMI_REFERENDA = { label: 'bmi.gv.at', href: 'https://www.bmi.gv.at/410/start.html' }

/* What the monitor does not show of a Volksbegehren: the support while it
 * is collected (Bundesministerium für Inneres, no interface;
 * volksbegehren.md). Its result it shows from the Einlangen on, as the
 * Bundeswahlbehörde found it (the station „Eintragung", 08.12.2026,
 * maintainer; the sentence said „vor dem Einlangen im Nationalrat" until
 * then). One sentence for both rows that carry it, the national one and
 * the Anliegen's. */
const VOLKSBEGEHREN_GAP = gapDe('outOfScope', 'Unterstützung und Eintragung, solange sie laufen; ihr Ergebnis zeigt er ab dem Einlangen.')

/* The list of Anliegen an den Bund narrowed to one kind — its own
 * `?art=` (`anliegenArtOf`), open ones first as the list opens. */
const anliegenListHref = (kind: AnliegenKind): string => `${BUND_ANLIEGEN_PATH}?art=${kind}`
/* The same list without „Nur offene" (`?alle=1`), for the kinds of which
 * hardly one is open on a given day — a Volksbegehren, a Petition an den
 * Bundesrat. Their plain link landed on an empty list (measured
 * 16.11.2026: none open of either), and a row's link should show the kind. */
const anliegenListAllHref = (kind: AnliegenKind): string => `${anliegenListHref(kind)}&alle=1`

/**
 * The last two stations by their names at each level (16.11.2026): Bund
 * and Länder are a matrix each, so the header says „Parlament" and
 * „Bundesgesetzblatt" over the Bund's rows, „Landtag" and
 * „Landesgesetzblatt" over the Länder's, and no sentence has to translate
 * a shared header. The stations are the same five, and since 10.12.2026
 * the list's tab behind a header says the same word (`draftStationLabel`).
 */
export const WEG_LEVEL_STATION_LABEL: Record<WegLevel, Partial<Record<StationId, string>>> = {
  bund: { parlament: PARLIAMENT_NAME.bund, bgbl: GAZETTE_NAME.bund },
  land: { parlament: PARLIAMENT_NAME.land, bgbl: GAZETTE_NAME.land },
}

/* The Begutachtung per Land, as the law has it: the Länder on /rechtslage
 * (`shared/utils/rechtslage.ts`; until 29.11.2026 a step of /datenlage). */
// The section „Begutachtung" since 04.12.2026; `#laender`, its former anchor, still lands there.
const LAND_LAW_LINK = { label: 'Rechtslage', href: `${RECHTSLAGE_PATH}#${RECHTSLAGE_ANCHOR.begutachtung}` }
/* The Länder's Volksbegehren, initiatives and Volksabstimmungen, as their law
 * has them: „Volksrechte der Länder" on /rechtslage (04.12.2026,
 * `shared/utils/volksrechte.ts`). The same label: it leads to the same page. */
const LAND_VOLKSRECHTE_LINK = { label: 'Rechtslage', href: `${RECHTSLAGE_PATH}#${RECHTSLAGE_ANCHOR.volksrechte}` }
/* Why the monitor does not follow a Land's Volksbegehren (volksrechte-laender.md, decision C1), one sentence for each row that carries it. */
const LAND_VOLKSRECHTE_NOT_FOLLOWED = 'meist im Amtsblatt des Landes oder an der Amtstafel veröffentlicht'

const row = (
  cells: [entwurf: WegCell, begutachtung: WegCell, rv: WegCell, parlament: WegCell, bgbl: WegCell],
): Record<StationId, WegCell> => ({
  entwurf: cells[0],
  begutachtung: cells[1],
  rv: cells[2],
  parlament: cells[3],
  bgbl: cells[4],
})

export const WEGE: readonly Weg[] = [
  /* ---------------------------------------------------------------- Bund */

  /* The rail of a Ministerialentwurf (`stations`).
   *  - Begutachtung: anyone may file, though no law prescribes it for the
   *    Bund in general (single laws do: § 7 Verhältnismäßigkeitsprüfungs-
   *    Gesetz; `BUND_DUTY_DE`); § 9 Abs. 3 WFA-Grundsatz-Verordnung sets
   *    only the Frist.
   *  - Regierungsvorlage, Parlament: Art. 41 Abs. 1 B-VG; § 23b Abs. 1
   *    GOG-NR admits Stellungnahmen on „Vorlagen der Bundesregierung"
   *    „während des parlamentarischen Gesetzgebungsverfahrens"
   *    (`SECOND_ROUND_WINDOW`). The list offers „Stellungnahme möglich" under
   *    both tabs for that reason (`OPEN_UNAVAILABLE` in `DraftListView`).
   *  - Kundgemacht: Art. 49 Abs. 1 B-VG, BGBl. I (BGBlG § 3 Z 1). */
  {
    id: 'gesetz',
    level: 'bund',
    label: 'Gesetzesentwurf, als Regierungsvorlage eingebracht',
    short: 'als Regierungsvorlage',
    note: `Stellungnahme ${SECOND_ROUND_CLAUSE}`,
    noteLink: null,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'stellungnahme', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?art=gesetz`,
  },
  /* A Ministerialentwurf whose text became law as an Initiativantrag — both
   * routes of the list's option of the same name in the plural (`ART_CHOICES`,
   * `antragRouteCitation`): the inferred one (no Vorlage, the Antrag carries
   * the draft, `motionPath.ts`) and the stated one (the Vorlage's
   * Gesetzesbeschluss was not promulgated and Parliament names the Antrag
   * that followed: 2/ME XXVIII → 80 d.B. → 416/A). What all its rows share is
   * the Antrag, so the note says that; the Regierungsvorlage is therefore
   * `teils`, not `entfaellt` (it was „ohne Regierungsvorlage" until
   * 14.11.2026, false for 2/ME).
   *  - Begutachtung: as `gesetz`.
   *  - Regierungsvorlage: `stellungnahme-teils` — passed on the stated
   *    route, where § 23b Abs. 1 GOG-NR admits a Stellungnahme on it; none on
   *    the inferred one.
   *  - Parlament: § 23b Abs. 1 GOG-NR, „Selbständige Anträge von
   *    Abgeordneten"; § 26 Abs. 4 (five members).
   *  - Kundgemacht: Art. 49 B-VG. */
  {
    id: 'gesetz-als-antrag',
    level: 'bund',
    label: 'Gesetzesentwurf, als Initiativantrag eingebracht',
    short: 'als Initiativantrag',
    note: 'teils nach einer Regierungsvorlage',
    noteLink: null,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'stellungnahme-teils', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?art=als-antrag`,
    // No link behind either mark (16.11.2026, `wegCellHref`): the list
    // knows the route only once the law is kundgemacht (`antragRouteCitation`
    // on an inactive draft, `stationMap.ts`), so no view holds such a draft
    // open in Begutachtung or at Parlament.
    openSkip: ['begutachtung', 'parlament'],
  },
  /* A Ministerialentwurf whose text became law as the committee's own
   * motion (04.12.2026, maintainer's decision: a row of its own beside the
   * Initiativantrag's): matched by wording as the law arrives
   * (`routePathsService.ts`), the list's option of the same name in the
   * plural (`committeeRouteCitation`). 129/ME XXVIII → 684 d.B.
   *  - Begutachtung: as `gesetz`.
   *  - Regierungsvorlage: none; the committee moves the text itself.
   *  - Parlament: § 27 Abs. 1 GOG-NR („Selbständige Anträge … die mit dem
   *    im Ausschuß behandelten Gegenstand in inhaltlichem Zusammenhang
   *    stehen"); § 23b Abs. 1 GOG-NR names the committees' Anträge.
   *  - Kundgemacht: Art. 49 B-VG. */
  {
    id: 'gesetz-als-ausschussantrag',
    level: 'bund',
    label: 'Gesetzesentwurf, als Ausschussantrag eingebracht',
    short: 'als Ausschussantrag',
    note: null,
    noteLink: null,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'entfaellt', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?art=als-ausschussantrag`,
    // As the Initiativantrag's: the route is known only once kundgemacht.
    openSkip: ['begutachtung', 'parlament'],
  },
  /* `vorlageStations` with `withoutBegutachtung`; the list's option
   * „Regierungsvorlagen ohne Entwurf" (`ART_CHOICES`). Labelled „ohne
   * Entwurf" since 14.11.2026: the filter also holds the Vorlagen whose
   * committee invited Stellungnahmen (Ausschussbegutachtung, § 40 Abs. 1
   * GOG-NR — a circle the committee invites, not the public, so no blue
   * mark), and „ohne Begutachtung" was false for them. The id and the URL
   * value stay (links exist).
   *  - Begutachtung: `teils` since 16.11.2026, for that
   *    Ausschussbegutachtung (grey, not the outlined blue: § 40 Abs. 1 invites
   *    „Sachverständige oder andere Auskunftspersonen", not the public) — the mark an Ausschussantrag carries for the
   *    same thing (§ 40); a dash beside the note „teils mit
   *    Ausschussbegutachtung" contradicted it.
   *  - Regierungsvorlage, Parlament: § 23b Abs. 1 GOG-NR.
   *  - Kundgemacht: Art. 49 B-VG. */
  {
    id: 'vorlage-ohne-begutachtung',
    level: 'bund',
    label: 'Regierungsvorlage ohne Entwurf',
    short: 'Regierungsvorlage',
    note: 'teils mit Ausschussbegutachtung',
    noteLink: null,
    notFollowed: null,
    cells: row(['entfaellt', 'teils', 'stellungnahme', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?begutachtung=ohne&art=vorlage`,
  },
  /* The same page for an Initiativantrag (`ityp` 'A'). Art. 41 Abs. 1 B-VG,
   * § 26 Abs. 4 GOG-NR (five members); no Begutachtung: Parliament's
   * research service (RLW, 03.02.2026) — drafts that come from members do
   * not go into one. Begutachtung `teils` all the same (16.11.2026): a
   * committee may invite Stellungnahmen (§ 40 Abs. 1 GOG-NR), as the note
   * says and as the Vorlage's row marks it. Parlament: § 23b Abs. 1 GOG-NR. */
  {
    id: 'antrag-ohne-begutachtung',
    level: 'bund',
    label: 'Initiativantrag ohne Entwurf',
    short: 'Initiativantrag',
    note: 'von Abgeordneten, teils mit Ausschussbegutachtung',
    noteLink: null,
    notFollowed: null,
    cells: row(['entfaellt', 'teils', 'entfaellt', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?begutachtung=ohne&art=antrag`,
    // The mark leads to the open Initiativanträge (16.11.2026): they are rows
    // under „Alle Initiativanträge", which holds them alone (`antragRowsOf`), at „Parlament"
    // (`antragStationOf`); „Initiativanträge ohne Entwurf" holds their laws.
    openHref: `${BUND_DRAFTS_PATH}?art=initiativantraege`,
  },
  /* § 27 Abs. 1 GOG-NR: a committee's own motion. Parliament lists it as an
   * item of its own (type BUA, 84 in GP XXVII, 18 in XXVIII), and § 23b
   * Abs. 1 admits Stellungnahmen on „Anträge … von Ausschüssen" — one is
   * counted on 14/BUA XXVIII. Until 14.11.2026 the row said „kein eigener
   * Gegenstand im Parlament", which was wrong.
   *  - Begutachtung: `teils` as in the memo („? (§ 40)"); no
   *    Ministerialentwurf exists.
   *  - Kundgemacht: Art. 49 B-VG.
   * Followed since 14.11.2026: each BUA item has its own page
   * (`/entwuerfe/<gp>/ausschussantrag/<nr>`), and the list the option
   * „Ausschussanträge ohne Entwurf" (`art=ausschussantrag`): the law's RIS
   * record names the motion as its Ausschussbericht, and the list classes it
   * like an Antrag (`skippedLaws.ts`, decision 2). One term,
   * „Ausschussantrag", here as on the page (decision 8 of 14.11.2026). */
  {
    id: 'ausschussantrag',
    level: 'bund',
    label: 'Ausschussantrag',
    note: null,
    noteLink: null,
    notFollowed: null,
    cells: row(['entfaellt', 'teils', 'entfaellt', 'stellungnahme', 'durch']),
    href: `${BUND_DRAFTS_PATH}?begutachtung=ohne&art=ausschussantrag`,
    // No link behind the mark (16.11.2026): an open Ausschussantrag is a row
    // only under „Alle Arten" — under its own option only where „ohne
    // Entwurf" is evidenced (`choiceAdmitsOpenVorlage`), which no check
    // gives before the law (`openVorlagen.ts`, `unknown`) — so the view
    // of its kind would stand empty while some are open.
    openSkip: ['parlament'],
  },
  /* Art. 41 Abs. 1 B-VG; § 21 Abs. 1 and 3 GO-BR. § 23b Abs. 1 GOG-NR names
   * „Gesetzesanträge des Bundesrates" (Parliament: type GABR, open since
   * 1.8.2021) — hence blue. The motion of a third of the Bundesrat's members
   * (§ 21 Abs. 6 GO-BR, type GABR13) is the same route, but whether § 23b
   * covers it is „Offen" in the memo, so the note says so instead of a mark.
   * Kundgemacht `teils` as in the memo: rare, and most stayed in committee
   * (one became BGBl. I Nr. 44/2015). Counts (list 101, 14.11.2026): GABR
   * 3 · 2 · 0 · 2 · 0 and GABR13 0 · 0 · 2 · 4 · 0 in GP XXIV–XXVIII.
   * Followed since 14.11.2026: each has its own page
   * (`/entwuerfe/<gp>/bundesratsantrag/<nr>`), and a law from one is
   * classed like an Antrag (`skippedLaws.ts`). No link (decision 3 of
   * 14.11.2026): no list option of its own — its rows stand under „Alle
   * ohne Entwurf", too few for an option. Not a link to that list either
   * (15.11.2026): a name's link leads to its own kind, and the running
   * period holds none. The note says it is followed, so the missing link
   * does not read as „nicht im Monitor". */
  {
    id: 'bundesrat-antrag',
    level: 'bund',
    label: 'Gesetzesantrag des Bundesrates',
    // „Stellungnahme offen" read as „possible" (16.11.2026); it is the question that is open.
    note: 'im Monitor, ohne eigene Liste; beim Antrag eines Drittels ungeklärt, ob eine Stellungnahme möglich ist',
    noteLink: null,
    notFollowed: null,
    cells: row(['entfaellt', 'entfaellt', 'entfaellt', 'stellungnahme', 'teils']),
    href: null,
  },
  /* Art. 41 Abs. 2 B-VG; § 23b Abs. 1 GOG-NR (open since 1.8.2021,
   * docs/research/volksbegehren.md § 6). It may take the form of a
   * Gesetzesantrag (Art. 41 Abs. 2, § 3 Abs. 1 VoBeG 2018), so „kein
   * Gesetzestext" (until 14.11.2026) was only partly true. Kundgemacht
   * `teils`: no law is owed (§ 24 GOG-NR sets deadlines, not an outcome).
   * Followed since 15.11.2026 for its time in the Nationalrat, as an Anliegen
   * an den Nationalrat (`/bund/anliegen`, from GP XXII on, `anliegenIsFollowed`):
   * its course from the Einlangen to the plenary, not what became of it
   * afterwards — that is attribution over years, which no source links
   * (volksbegehren.md, verdict and § 9). Unterstützung and Eintragung happen
   * before, at the Bundesministerium für Inneres, without an interface: the
   * row's `gap`; their result the item's page shows from its Beilage. Its time in the Nationalrat, station by station, is a row of
   * the Anliegen's matrix (`ANLIEGEN_MATRIX`). */
  {
    id: 'volksbegehren',
    level: 'bund',
    label: 'Volksbegehren',
    note: 'im Monitor für seine Zeit im Nationalrat',
    noteLink: null,
    notFollowed: null,
    gap: VOLKSBEGEHREN_GAP,
    cells: row(['entfaellt', 'entfaellt', 'entfaellt', 'stellungnahme', 'teils']),
    href: anliegenListAllHref('volksbegehren'),
    // The open ones, as the Anliegen list opens (16.11.2026); none on most
    // days, which that list says in words.
    openHref: anliegenListHref('volksbegehren'),
  },
  /* Art. 43 B-VG: on an ordinary law „wenn der Nationalrat es beschließt
   * oder die Mehrheit der Mitglieder des Nationalrates es verlangt", before
   * the Beurkundung; Art. 44 Abs. 3: a total revision of the constitution
   * always, a partial one on demand of a third of either chamber. Art. 45
   * Abs. 1: the majority decides, so a „no" ends the path (memo, „Gesetz mit
   * Volksabstimmung", route table: „fehlt").
   *  - Entwurf, Begutachtung, Regierungsvorlage: `teils` — „wie Herkunft",
   *    any of the paths above can lead here. Grey, not the outlined blue,
   *    although a Ministerialentwurf before it took Stellungnahmen
   *    (07.12.2026, maintainer): the row is the vote, and its Parlament is a
   *    plain dot too; the windows before it are the rows of its origin.
   *  - Parlament: passed; the vote follows the Beschluss.
   *  - Kundgemacht: `teils` — only if accepted, then „mit Berufung auf das
   *    Ergebnis der Volksabstimmung" (Art. 48).
   * Not followed: two since 1945 (1978 Zwentendorf, 1994 accession to the
   * EU); a reader for so rare an event would break before the next one. */
  {
    id: 'gesetz-volksabstimmung',
    level: 'bund',
    label: 'Gesetz mit Volksabstimmung',
    short: 'Volksabstimmung',
    note: 'nach dem Beschluss, vor der Kundmachung; das Ergebnis entscheidet',
    noteLink: null,
    source: BMI_REFERENDA,
    notFollowed: 'zwei seit 1945, zuletzt 1994',
    cells: row(['teils', 'teils', 'teils', 'durch', 'teils']),
    href: null,
  },
  /* `regulationStations`: a ministry's Verordnung that WAS put out for
   * Begutachtung — RIS „Begut" holds only ministries' drafts (4.620 records,
   * memo). Art. 18 Abs. 2 B-VG; Begutachtung possible, not required (§ 9
   * Abs. 4 WFA-GV); the Stellungnahme goes to the ministry
   * (`risFilingNote`). No Nationalrat. Kundgemacht: BGBl. II (BGBlG § 4
   * Abs. 1 Z 2). The ones without a Begutachtung are the next row. */
  {
    id: 'verordnung',
    level: 'bund',
    // The full name holds the short one (WCAG 2.5.3: a link's name contains its visible words); „eines Ministeriums" was the note until 07.12.2026.
    label: 'Verordnung, Entwurf eines Ministeriums',
    short: 'Entwurf eines Ministeriums',
    note: null,
    noteLink: null,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'entfaellt', 'entfaellt', 'durch']),
    href: `${BUND_DRAFTS_PATH}?art=verordnung`,
  },
  /* § 9 Abs. 4 WFA-GV counts on Verordnungen for which „ein
   * Begutachtungsverfahren … nicht vorgesehen ist". Entwurf `teils` (memo:
   * „?"); Kundgemacht BGBl. II (BGBlG § 4 Abs. 1 Z 2). Not followed: that a
   * Verordnung had no Begutachtung is a claim about absence, and no source
   * states it — RIS records the drafts that were put out, never that one
   * was not. The only witness would be our own join of drafts to
   * Kundmachungen, and it misses real pairs (263 of 304 drafts matched,
   * 14.11.2026; of 15 old misses read, 7 were promulgated). The reason
   * named until 15.11.2026, „Kundmachung zu rund 85 % auffindbar", read as
   * a quality figure of the monitor and said nothing about why
   * (docs/research/wege-ausserhalb-der-stationen.md, item 4). */
  {
    id: 'verordnung-ohne-begutachtung',
    level: 'bund',
    label: 'Verordnung ohne Begutachtung',
    short: 'ohne Begutachtung',
    note: null,
    noteLink: null,
    notFollowed: 'keine Quelle belegt, dass die Begutachtung fehlte',
    cells: row(['teils', 'entfaellt', 'entfaellt', 'entfaellt', 'durch']),
    href: null,
  },
  /* A regulator's Verordnung: the Begutachtung is prescribed by law, on the
   * authority's own site — E-ControlG § 36 Abs. 3 („eine öffentliche
   * Begutachtung mit angemessener Frist"), FMABG § 22 Abs. 3a, TKG 2021
   * § 206 (at least 30 days). Kundgemacht in BGBl. II where ordered, else „in
   * anderer geeigneter Weise" (BGBlG § 4 Abs. 2 Z 2, E-ControlG § 36 Abs. 3)
   * — passed either way. Not followed: RIS „Begut" holds only ministries. */
  {
    id: 'regulierungsbehoerde',
    level: 'bund',
    label: 'Verordnung einer Regulierungsbehörde',
    short: 'einer Regulierungsbehörde',
    note: 'Begutachtung bei E-Control, FMA, RTR',
    noteLink: null,
    notFollowed: 'Entwürfe nicht im RIS',
    cells: row(['durch', 'stellungnahme', 'entfaellt', 'entfaellt', 'durch']),
    href: null,
  },
  /* ONE row for three kinds (decided 14.11.2026): a Staatsvertrag the
   * Nationalrat must approve (Art. 50 B-VG: Vorlage type RVS, then
   * Parlament), one it need not (Art. 65 Abs. 1, 66 Abs. 2: neither), and a
   * Vereinbarung nach Art. 15a (approval only where it binds federal
   * legislation). They differ only at Regierungsvorlage and Parlament,
   * where none of them allows a Stellungnahme — Parliament refuses it for
   * RVS („Keine Begutachtung bei dem Doktyp "RVS" möglich", 0 Stellungnahmen
   * on 131 such Vorlagen in GP XXVII and XXVIII) — so `teils` there is true
   * for all three, and the note says what a split would have shown.
   *  - Entwurf: `teils`. Begutachtung: `stellungnahme-teils` — possible
   *    (§ 10 Abs. 1 WKG names Staatsverträge and Art. 15a agreements), never
   *    required; where one is held, the draft is a Ministerialentwurf open
   *    to anyone's Stellungnahme. Until
   *    14.11.2026 drawn as `durch`/blue, which claimed more.
   *  - Kundgemacht: BGBl. III (BGBlG § 5 Abs. 1 Z 1; exception § 5 Abs. 3);
   *    a Vereinbarung in BGBl. I with the Nationalrat's approval (§ 3 Z 6),
   *    else BGBl. II (§ 4 Abs. 1 Z 7).
   * Followed since 14.11.2026 (step 5) from the Vorlage on: each treaty's
   * Vorlage (`RVS`) has its own page (`/entwuerfe/<gp>/staatsvertrag/<nr>`)
   * with its Kundmachung in BGBl. III or I, read by the exact key of period
   * and Vorlage (`findBgblForTreaty`), and the list the option
   * „Staatsverträge" (`art=staatsvertraege`, decision 3). A treaty the
   * Nationalrat need not approve has no Vorlage there and stays outside;
   * the drafts in Begutachtung stand under „Andere Entwürfe" beside
   * programmes, which is why the link goes to the Vorlagen. */
  {
    id: 'staatsvertrag',
    level: 'bund',
    // A non-breaking hyphen (U+2011): „B-VG“ broke at its hyphen in the matrix.
    label: 'Staatsvertrag, Vereinbarung nach Art. 15a B‑VG',
    note: 'im Parlament keine Stellungnahme',
    noteLink: null,
    notFollowed: null,
    cells: row(['teils', 'stellungnahme-teils', 'teils', 'teils', 'durch']),
    href: `${BUND_DRAFTS_PATH}?art=staatsvertraege`,
  },

  /* -------------------------------------------------------------- Länder */

  /* `landStations` with a Landtag record: a Land's DRAFT in Begutachtung —
   * the Bund's five stations, „Landtag" and „Landesgesetzblatt" in place of
   * Parlament and Bundesgesetzblatt (Art. 97 Abs. 1 B-VG). The blue mark
   * stands for the drafts the row holds; the law behind it differs by Land
   * (constitutionally required in K, N, St, T, V; „soll"/„kann" in B and O;
   * nothing in the constitution of S and W), so the note points to
   * /datenlage instead of suggesting one right.
   * Landtag: four Länder let a committee put Anträge out for Begutachtung
   * (B Art. 68 Abs. 4 L-VG, K Art. 33 Abs. 2 K-LVG, O Art. 58 Abs. 2 Oö.
   * L-VG, St Art. 68 Abs. 2 L-VG 2010), by the committee's decision; that it
   * covers a Regierungsvorlage the memo does not say, so this row's Landtag
   * stays `durch` and the motions have their own row (`landtag-antrag`).
   * (Until 14.11.2026 this comment said no such window was documented.) */
  {
    id: 'landesgesetz',
    level: 'land',
    // The full name holds the short one (WCAG 2.5.3). „in Begutachtung", not „der Landesregierung": no source says every Land's draft is the government's (review, 07.12.2026).
    label: 'Landesgesetz, Entwurf in Begutachtung',
    short: 'Entwurf in Begutachtung',
    note: 'Begutachtung je Land verschieden geregelt',
    noteLink: LAND_LAW_LINK,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'durch', 'durch', 'durch']),
    href: `${LAENDER_DRAFTS_PATH}?art=gesetz`,
  },
  /* `landLawStations`: every Land's law from RIS without a joined draft,
   * whether it came as a Regierungsvorlage or as a motion in the Landtag
   * (`routeOf`, as RIS states it; Salzburg and Oberösterreich compare the
   * Antrag with the Kundmachung, `antrag>lgbl`). The Begutachtung is known
   * only in Salzburg (decisions.md, „Ohne Begutachtung"). `teils`, the
   * grey dot, not the outlined blue (07.12.2026, review): the memo's route
   * table marks this row's Begutachtung „?", and Salzburg, the one Land
   * where it can be seen, does not regulate who may comment (memo,
   * „Begutachtung"). Regierungsvorlage `teils`: some came as a motion. The list's option
   * of the same name (14.11.2026), every Land as the sources. */
  {
    id: 'landesgesetz-ohne-entwurf',
    level: 'land',
    label: 'Landesgesetz ohne zugeordneten Entwurf',
    short: 'ohne zugeordneten Entwurf',
    note: 'Begutachtung nur in Salzburg feststellbar',
    noteLink: null,
    notFollowed: null,
    cells: row(['entfaellt', 'teils', 'teils', 'durch', 'durch']),
    href: `${LAENDER_DRAFTS_PATH}?begutachtung=ohne&art=landesgesetz`,
  },
  /* A motion of members or of a committee in the Landtag (every Land's
   * constitution or Geschäftsordnung, memo „Wer einen Gesetzesvorschlag in
   * den Landtag bringt"; Wien's committees not verified). No Begutachtung
   * before it, no Vorlage. Begutachtung `teils` (in the Landtag's column
   * until 16.11.2026; moved so that an Ausschussbegutachtung is drawn in
   * one place at both levels, and the Landtag, which every motion passes,
   * is a dot): a committee MAY put it out for
   * Begutachtung in four Länder (B Art. 68 Abs. 4, K Art. 33 Abs. 2, O
   * Art. 58 Abs. 2, St Art. 68 Abs. 2), by its own decision, nowhere else
   * by the constitution — so `stellungnahme-teils`: unlike the Bund's
   * § 40, these are open to the public (B „Jede Landesbürgerin und jeder
   * Landesbürger", K and St „jede Person", O Landesbürger; memo,
   * „Begutachtung"). Kundgemacht: Art. 97 Abs. 1 B-VG.
   * Followed only from its end: the law it becomes is a row of
   * `landesgesetz-ohne-entwurf`; the motion before the Kundmachung and a
   * committee's Begutachtung of it the monitor does not read. */
  {
    id: 'landtag-antrag',
    level: 'land',
    label: 'Antrag im Landtag',
    note: 'Ausschussbegutachtung in Bgld., Ktn., OÖ, Stmk.',
    noteLink: null,
    notFollowed: 'nur das Gesetz daraus',
    cells: row(['entfaellt', 'stellungnahme-teils', 'entfaellt', 'durch', 'durch']),
    href: null,
  },
  /* A Land's Volksbegehren, in all nine (B Art. 30, K Art. 31 Abs. 2, N
   * Art. 26, S Art. 21 Abs. 2, St Art. 69, T Art. 37, V Art. 33 Abs. 4, W
   * § 131b WStV), Oberösterreich's „Bürgerinnen- und Bürger-Initiative"
   * included since 11.12.2026: Art. 30 Abs. 1 Oö. L-VG gives it the
   * Volksbegehren's place among the ways a Gesetzesvorschlag reaches the
   * Landtag, and the Landtag must treat it in Fristen (Art. 59; it stood in
   * the next row until then). Begutachtung `stellungnahme-teils` since
   * 11.12.2026 (`entfaellt` until then): the committee may put it to a
   * Begutachtung in Kärnten (K-LTGO § 18a Abs. 1: „Gesetzesvorschläge
   * aufgrund von Volksbegehren können vom zuständigen Ausschuss einem
   * Begutachtungsverfahren unterzogen werden"; Art. 33 Abs. 2, 3 K-LVG,
   * „jede Person") and Oberösterreich (Art. 58 Abs. 2, 3 Oö. L-VG); it is
   * excluded in B (Bürgerbegutachtungsgesetz § 6 Abs. 2) and St (GeoLT § 24
   * Abs. 1), not found elsewhere (RIS, read 11.12.2026). Regierungsvorlage
   * `teils`: in N and S it becomes a Vorlage of the
   * Landesregierung (N Art. 26 Abs. 2, S Art. 21 Abs. 2). Landtag: passed.
   * Kundgemacht `teils` (memo „?"). Not followed (volksrechte-laender.md,
   * 04.12.2026, decision C1): no Landtag register read lists them as a kind
   * of its own (landtagsregister.md), and the Ausführungsgesetze have the
   * Länder announce them in the Landesamtsblatt, the Kärntner Landeszeitung,
   * the Amtsblatt für das Land Vorarlberg, the Amtliche Linzer Zeitung or
   * on an Amtstafel; only Tirol's result stands in the Landesgesetzblatt.
   * „Quellen nicht geprüft" until that day. */
  {
    id: 'landes-volksbegehren',
    level: 'land',
    label: 'Volksbegehren im Land',
    short: 'Volksbegehren',
    note: 'Vorlage in Niederösterreich und Salzburg',
    noteLink: LAND_VOLKSRECHTE_LINK,
    notFollowed: LAND_VOLKSRECHTE_NOT_FOLLOWED,
    cells: row(['entfaellt', 'stellungnahme-teils', 'teils', 'durch', 'teils']),
    href: null,
  },
  /* The Gemeinden's routes, one row (memo, „Wer einen Gesetzesvorschlag
   * in den Landtag bringt" and „Je Land, was besonders ist"): the
   * Gemeindeinitiative of the Steiermark (Art. 71 L-VG 2010, 50 Gemeinden),
   * a Volksbegehren of Gemeinden in B (Art. 30 Abs. 1 Z 2, 3), N (Art. 26),
   * T (Art. 37), V (Art. 33). „Initiative von Gemeinden oder Bürgerinnen
   * und Bürgern" in six Länder until 11.12.2026: Oberösterreich's
   * Bürgerinitiative is that Land's Volksbegehren and stands in the row
   * above and under „Anliegen". Cells (RIS, read 11.12.2026):
   * Begutachtung `entfaellt` (`teils` until then, which rested on
   * Oberösterreich's Art. 58 Abs. 2 alone): B and St confine the committee's
   * Begutachtung to motions of members or committees (Bürgerbegutachtungs-
   * gesetz § 6 Abs. 2, GeoLT § 24 Abs. 1), none found in N, T, V.
   * Regierungsvorlage `teils` (`entfaellt` until then): N's Volksbegehren of
   * 50 Gemeinden becomes a „Vorlage der Landesregierung" (Art. 26 Abs. 2).
   * Landtag passed (B GO § 21, N LGO § 35, St GeoLT § 20 Abs. 1, T GO § 30,
   * V Art. 33 Abs. 4); Kundgemacht `teils`. Not followed, for the reason of
   * the row above: a Volksbegehren of Gemeinden is published as the Land's
   * Volksbegehren is. The note counts the Länder instead of listing them
   * (14.11.2026): Land letters (B, N, T, V) are unreadable to a citizen. */
  {
    id: 'landes-initiative',
    level: 'land',
    label: 'Initiative von Gemeinden',
    note: 'in fünf Ländern, je Land eigene Form',
    noteLink: LAND_VOLKSRECHTE_LINK,
    notFollowed: LAND_VOLKSRECHTE_NOT_FOLLOWED,
    cells: row(['entfaellt', 'entfaellt', 'teils', 'durch', 'teils']),
    href: null,
  },
  /* A Land's law put to a Volksabstimmung after the Landtag's Beschluss,
   * in all nine (memo, „Volksbegehren, Volksabstimmung, Volksbefragung"):
   * on the Landtag's decision everywhere; also on demand of voters or
   * Gemeinden in B (Art. 33), N (Art. 27), St (Art. 72), T (Art. 39) and V
   * (Art. 35) — five, which the note counts (Land letters are unreadable,
   * see the row above). Cells as the Bund's row: `teils` before the Landtag
   * („wie Herkunft"), Landtag passed, Kundgemacht only if accepted.
   * Not followed: whether the Länder publish them in a readable form is not
   * checked; volksrechte-laender.md (04.12.2026) read where a Volksbegehren
   * is published, not where each Land orders a Volksabstimmung, so the
   * reason stays. Since 2014 the Landesgesetzblatt holds none at Land level. */
  {
    id: 'landesgesetz-volksabstimmung',
    level: 'land',
    label: 'Landesgesetz mit Volksabstimmung',
    short: 'Volksabstimmung',
    note: 'nach dem Beschluss; in fünf Ländern auch auf Verlangen der Wahlberechtigten',
    noteLink: LAND_VOLKSRECHTE_LINK,
    notFollowed: 'Quellen nicht geprüft',
    cells: row(['teils', 'teils', 'teils', 'durch', 'teils']),
    href: null,
  },
  /* A Verordnung of the Landesregierung (Art. 101 Abs. 1, Art. 18 Abs. 2
   * B-VG) whose DRAFT is in Begutachtung, as the Land lists it. Begutachtung
   * required only in K (Art. 38 Abs. 2 K-LVG), N (Art. 45a NÖ LV, „von
   * allgemeiner Bedeutung") and St (Art. 68 Abs. 1 L-VG 2010), possible in O
   * (Art. 61), otherwise not in the constitution — hence the note and the
   * link. No Landtag.
   * Kundgemacht: where each Land orders it (not checked in the memo); the
   * monitor reads the Landesgesetzblatt. */
  {
    id: 'landesverordnung',
    level: 'land',
    label: 'Verordnung der Landesregierung',
    short: 'der Landesregierung',
    note: 'Begutachtung nur in wenigen Ländern vorgeschrieben',
    noteLink: LAND_LAW_LINK,
    notFollowed: null,
    cells: row(['durch', 'stellungnahme', 'entfaellt', 'entfaellt', 'durch']),
    href: `${LAENDER_DRAFTS_PATH}?art=verordnung`,
  },
]

/** One subgroup: its heading and its rows' ids. */
export interface WegSection {
  key: string
  label: string
  rows: readonly WegId[]
}

/**
 * The subgroups of a level's table, by where a text starts (07.12.2026,
 * maintainer: „same starting points grouped"). A law from a draft that
 * went through the Begutachtung, a law without one, what may follow any
 * law, the Verordnung, the Vertrag. The heading says the start once and
 * each row only how it goes on (`Weg.short`); the first column, „Entwurf",
 * splits the law rows the same way. The order of the rows is this one, not
 * `WEGE`'s; every row of a level stands in exactly one subgroup
 * (`tests/wege.test.ts`).
 */
export const WEG_SECTIONS: Record<WegLevel, readonly WegSection[]> = {
  bund: [
    { key: 'gesetz-mit-entwurf', label: 'Gesetz aus einem Entwurf eines Ministeriums', rows: ['gesetz', 'gesetz-als-antrag', 'gesetz-als-ausschussantrag'] },
    { key: 'gesetz-ohne-entwurf', label: 'Gesetz ohne Entwurf', rows: ['vorlage-ohne-begutachtung', 'antrag-ohne-begutachtung', 'ausschussantrag', 'bundesrat-antrag', 'volksbegehren'] },
    // „Nach jedem Gesetz möglich", not „Jedes Gesetz": over „Volksabstimmung" that read as „every law goes to a referendum" (review, 07.12.2026).
    { key: 'jedes-gesetz', label: 'Nach jedem Gesetz möglich', rows: ['gesetz-volksabstimmung'] },
    { key: 'verordnung', label: 'Verordnung', rows: ['verordnung', 'verordnung-ohne-begutachtung', 'regulierungsbehoerde'] },
    // „Vertrag", not „Staatsvertrag": the row's name says that already; a heading-less block read as part of „Verordnung" above it.
    { key: 'vertrag', label: 'Vertrag', rows: ['staatsvertrag'] },
  ],
  land: [
    { key: 'landesgesetz-mit-entwurf', label: 'Landesgesetz aus einem Entwurf', rows: ['landesgesetz'] },
    // „ohne zugeordneten Entwurf" is the monitor's matching gap, not a route: last, in its own words.
    { key: 'landesgesetz-ohne-entwurf', label: 'Landesgesetz ohne Entwurf', rows: ['landtag-antrag', 'landes-volksbegehren', 'landes-initiative', 'landesgesetz-ohne-entwurf'] },
    { key: 'jedes-landesgesetz', label: 'Nach jedem Landesgesetz möglich', rows: ['landesgesetz-volksabstimmung'] },
    { key: 'landesverordnung', label: 'Verordnung', rows: ['landesverordnung'] },
  ],
}

/** A row by its id; an id with no row in `WEGE` is a mistake in `WEG_SECTIONS` and says so at once. */
function wegById(id: WegId): Weg {
  const weg = WEGE.find((w) => w.id === id)
  if (!weg) throw new Error(`WEG_SECTIONS names „${id}", which WEGE has no row for`)
  return weg
}

/** The national levels in table order, each as its subgroups (`WEG_SECTIONS`). */
export function wegGroups(): { level: WegLevel; blocks: WegMatrixBlock<Weg>[] }[] {
  return (['bund', 'land'] as const).map((level) => ({
    level,
    blocks: WEG_SECTIONS[level].map((sec) => ({ key: sec.key, label: sec.label, rows: sec.rows.map(wegById) })),
  }))
}

/**
 * A way to take part, said as possible, always or in some cases:
 * „Rückmeldung möglich", „Rückmeldung in manchen Fällen möglich". The one
 * place the phrase is built (07.12.2026, review): rows hold only the noun
 * (`WegMatrixRow.takePart`), so a second language replaces this function,
 * not a cut at the end of a German string. A declaration, so the constants
 * below may call it while the module loads.
 */
export function possibleDe(ways: string, sometimes: boolean): string {
  return sometimes ? `${ways} in manchen Fällen möglich` : `${ways} möglich`
}

/** What a cell says in words — beside the mark, or for a screen reader. */
export const WEG_CELL_LABEL: Record<WegCell, string> = {
  durch: 'durchläuft',
  stellungnahme: possibleDe('Stellungnahme', false),
  'stellungnahme-teils': possibleDe('Stellungnahme', true),
  teils: 'nur in manchen Fällen',
  entfaellt: 'entfällt',
}

/** The legend: every mark the matrices draw, the dash too (16.11.2026), each sure mark beside its „in some cases" (07.12.2026, `wegeMarks.ts`). */
export const WEG_LEGEND: readonly { cell: WegCell; label: string }[] = [
  { cell: 'durch', label: 'Station' },
  { cell: 'teils', label: 'Station nur in manchen Fällen' },
  // One mark for every way to take part (16.11.2026): a Stellungnahme in the national matrix, a Rückmeldung or an Unterstützung in the others, each row saying which (`WegMatrixRow.takePart`).
  { cell: 'stellungnahme', label: possibleDe('Stellungnahme, Rückmeldung oder Unterstützung', false) },
  { cell: 'stellungnahme-teils', label: possibleDe('Stellungnahme, Rückmeldung oder Unterstützung', true) },
  { cell: 'entfaellt', label: 'entfällt' },
]

/* ------------------------------------------------------------------ */
/* The other objects, each with the stations of its own rail           */
/* ------------------------------------------------------------------ */

/**
 * A matrix of `/wege` (16.11.2026): the stations of one rail as columns,
 * its kinds of path as rows, in blocks. The national matrix (`WEGE`) is the
 * first; an EU act, a European Citizens' Initiative and an Anliegen an den
 * Bund each have their own, because each walks the rail of its own
 * page and none of them is a sixth station of the national one
 * (docs/decisions.md, „The five stations stay five"). One page template
 * draws them all (`WegMatrix`).
 *
 * THE STATIONS ARE THE RAILS' (names and order): read from the code that
 * builds each rail, cited at each matrix, so the graphic and the page agree.
 * THE CELLS ARE THE LAW'S, as in `WEGE`: every cell names in a comment the
 * provision or memo passage it stands on; what a memo leaves open is
 * `teils` (no Stellungnahme claimed) or left out, never a blue mark.
 */
export interface WegMatrixStation {
  id: string
  label: string
  /** A list behind the station; null where none. */
  href: string | null
}

export interface WegMatrixRow {
  id: string
  label: string
  note: string | null
  /**
   * The note itself as a link, where its words name what another level
   * shows — the seam between two jurisdictions, at the row where a law
   * crosses („Umsetzung durch Bund oder Land" → the Bund's section).
   * Absent where the note is plain text.
   */
  noteHref?: string
  noteLink: { label: string; href: string } | null
  /** The official page behind what the row says, as its source: only an address that was read, never guessed. */
  source?: SourceAddress
  notFollowed: string | null
  gap?: string
  cells: Record<string, WegCell>
  href: string | null
  /** How one takes part at this row's blue marks, the noun only („Rückmeldung"; `possibleDe` says it); „Stellungnahme" where absent. */
  takePart?: string
  /** A station's name on this row's own rail where it differs from the column's („Eingelangt" for a Volksbegehren). */
  stationLabels?: Record<string, string>
  /** The name under a subgroup's heading (`Weg.short`); `label` where absent. */
  short?: string
  /**
   * The list of open items the row's blue marks lead to (16.11.2026,
   * `wegCellHref`), where it is not the row's own `href`; null where they
   * lead nowhere.
   */
  openHref?: string | null
  /** Blue marks that lead nowhere although the row has a list: no view of the list holds that kind open there. Reason at the row. */
  openSkip?: readonly string[]
}

/**
 * Rows of a matrix: under a heading of their own (a subgroup,
 * `WEG_SECTIONS`), or, with `label` null, directly under the table's head.
 * One shape for every matrix (branch review, 07.12.2026), so the matrix
 * draws one way and a row stands in exactly one place.
 */
export interface WegMatrixBlock<R extends WegMatrixRow = WegMatrixRow> {
  key: string
  label: string | null
  rows: R[]
}

/** A matrix's rows in their order, across its blocks. */
export function wegMatrixRows(matrix: Pick<WegMatrix, 'blocks'>): WegMatrixRow[] {
  return matrix.blocks.flatMap((b) => b.rows)
}

/** Rows that stand directly under the table's head: one block without a heading. */
function wegPlainBlocks(key: string, rows: WegMatrixRow[]): WegMatrixBlock[] {
  return [{ key, label: null, rows }]
}

/**
 * NO GROUP LAYER SINCE 11.12.2026. Until then a matrix held its rows in
 * groups, each with a bar inside the table that carried a name („EU",
 * „Europäische Bürgerinitiative", „Bund", „Anliegen an das Parlament",
 * „Länder") and a note that was null in every matrix; every matrix had
 * exactly one. The page now names each table by a heading above its box
 * (`title`), so the bar, its name and its note went, and the blocks hang
 * from the matrix directly.
 */
export interface WegMatrix {
  id: string
  /** Whose ways: the EU's or the country's. */
  jurisdiction: WegeJurisdiction
  /** The header's level whose section on the page holds it (`WEGE_PAGE.groups`), one of its jurisdiction's (`WEGE_LEVEL_JURISDICTION`). */
  level: SiteLevel
  /**
   * The table's name on the page, under its level's heading, in the words
   * of the level's page that lists the same things
   * (`LEVEL_SECTION_NAME_DE`): „Vorhaben", „Anliegen" under „EU",
   * „Entwürfe", „Anliegen" under „Bund", „Entwürfe" under „Länder". It stands above the table's box
   * where its level holds several tables (`wegeTitlesShown`); a level with
   * one is named by its own heading.
   */
  title: string
  /** The table's caption, for a screen reader. */
  caption: string
  /** The head of the rows' column: „Weg" in every matrix (16.11.2026) — the heading above the box says whose ways. */
  pathColumn: string
  stations: WegMatrixStation[]
  blocks: WegMatrixBlock[]
  /** An official explainer of the table's process, under its title and above its box; null where none (`WegeExplainer`). */
  explainer: WegeExplainer | null
}

/** What a cell of a row says in words: a blue mark in the row's own way to take part, any other mark in the matrix's words. */
export function wegCellLabel(row: Pick<WegMatrixRow, 'takePart'>, cell: WegCell): string {
  if (cell === 'stellungnahme' || cell === 'stellungnahme-teils') return possibleDe(row.takePart ?? 'Stellungnahme', cell === 'stellungnahme-teils')
  return WEG_CELL_LABEL[cell]
}

/**
 * Where a station's name may break in a column header (16.11.2026). The
 * station columns are equally wide and narrower than the longest names, so
 * a compound breaks; the browser's own hyphenation chose „Regierungsvor-
 * lage". The joints are marked here with a soft hyphen (U+00AD) and the
 * header hyphenates by hand only (`hyphens-manual`), so a name breaks
 * between its words or not at all. A name not listed has no joint.
 */
const SHY = '\u00AD'
const HEADER_JOINTS: Readonly<Record<string, string>> = {
  Regierungsvorlage: `Regierungs${SHY}vorlage`,
  Bundesgesetzblatt: `Bundes${SHY}gesetz${SHY}blatt`,
  Landesgesetzblatt: `Landes${SHY}gesetz${SHY}blatt`,
}
/** A column header's words with their joints marked; any other text unchanged. */
export function wegHeaderLabel(label: string): string {
  return label.split(' ').map((w) => HEADER_JOINTS[w] ?? w).join(' ')
}

/** A station's name on one row's rail. */
export function wegStationLabel(row: Pick<WegMatrixRow, 'stationLabels'>, station: WegMatrixStation): string {
  return row.stationLabels?.[station.id] ?? station.label
}

/**
 * Where a blue mark leads (16.11.2026): to where that can be done now — the
 * list of exactly the row's kind at that station, „Stellungnahme möglich"
 * on. A mark means one thing, so only a blue cell links, and only where a
 * view of the list holds that kind open at that station.
 *
 * On the drafts list the link is the row's own (`openHref`, else `href`)
 * plus the station and the open filter, written by the list's own query
 * helpers (`draftFiltersFromQuery`, `draftUrlQuery`) so the address is the
 * one the list writes itself, on the Bund's list as on the Länder's. Every
 * other list (the Anliegen, the EU's windows and Citizens'
 * Initiatives) has no station filter: its open items are the station's,
 * and the link is that list as it is.
 */
export function wegCellHref(row: Pick<WegMatrixRow, 'cells' | 'href' | 'openHref' | 'openSkip'>, stationId: string): string | null {
  if (row.cells[stationId] !== 'stellungnahme' || row.openSkip?.includes(stationId)) return null
  const base = row.openHref === undefined ? row.href : row.openHref
  if (!base) return null
  const [path, search = ''] = base.split('?')
  if (!path || !DRAFTS_LIST_PATHS.includes(path) || !(DRAFT_STATION_ORDER as readonly string[]).includes(stationId)) return base
  const filters = draftFiltersFromQuery(Object.fromEntries(new URLSearchParams(search)))
  const own = draftUrlQuery({ ...filters, stations: [stationId as DraftStation], status: 'open' })
  return `${path}?${Object.entries(own).map(([k, v]) => `${k}=${v}`).join('&')}`
}

/** A blue mark's link in words — what it leads to, never the mark alone: „Stellungnahme möglich: Ausschussantrag, Parlament – offene anzeigen". */
export function wegCellLinkName(row: Pick<WegMatrixRow, 'label' | 'takePart' | 'stationLabels'>, station: WegMatrixStation): string {
  return `${wegCellLabel(row, 'stellungnahme')}${wegCellLinkRest(row, station)}`
}

/** The name after the mark's word, where the word is the link's visible text (the rails): „: Ausschussantrag, Parlament – offene anzeigen". */
export function wegCellLinkRest(row: Pick<WegMatrixRow, 'label' | 'stationLabels'>, station: WegMatrixStation): string {
  // A station named by the row itself („Rechtsakt der Kommission") is said once.
  const at = wegStationLabel(row, station)
  return `: ${at === row.label ? row.label : `${row.label}, ${at}`} – ${WEGE_COPY.openLink}`
}

/* The windows open on the Commission's portal, on the EU's page, and the
 * Citizens' Initiatives in collection, on the EU's Anliegen page since
 * 10.12.2026 (steps 3 and 5 of the EU cycle). Exported for the homepage's
 * doors (`app/utils/doors.ts`, 16.11.2026), which lead to the same two
 * lists. */
export const EU_FENSTER_HREF = `${EU_VORHABEN_PATH}#eu-fenster`
export const EU_BUERGERINITIATIVEN_HREF = EU_ANLIEGEN_PATH
/* „Richtlinien, die Österreich umzusetzen hat" (`EuUmsetzungList`): where
 * the row „Richtlinie" leads since 16.11.2026. The open feedback windows,
 * where it led before, are the blue cells' matter and stand behind the two
 * station headers that carry them. */
const EU_UMSETZUNG_HREF = `${EU_COUNTRY_PATH}#eu-umsetzung`

/** The Bund's drafts that carry out an EU act (the list's `EuFilter`: directives only, so the words say so).
 * The Bund's since 10.12.2026, when each level got a list of its own; the label names whose list it opens. */
export const EU_IMPLEMENTING_LIST = { label: 'Entwürfe des Bundes, die EU-Recht umsetzen', href: `${BUND_DRAFTS_PATH}?eu=umsetzung` } as const

/**
 * An official explainer of a table's process, linked and never embedded: an
 * embedded player would be a third-party resource at runtime, and the video
 * is the publisher's work (© Parlamentsdirektion/Newsroom).
 *
 * `note` says what the explainer no longer covers. The Parliament's video of
 * January 2020 was checked against the B-VG and the GOG-NR on 22.11.2026 and
 * still holds, but it places public comment at the Ministerialentwurf alone;
 * § 23b GOG-NR (BGBl. I 63/2021) added the parliamentary procedure on
 * 01.08.2021, the very window this monitor shows.
 *
 * IT BELONGS TO THE TABLE IT EXPLAINS (11.12.2026): the Bund's
 * (`WegMatrix.explainer`), drawn under the title „Entwürfe des Bundes" and
 * above that table's box, as a block's sentence stands under its heading
 * on the level pages. From 22.11.2026 it stood in the page's head, from
 * 10.12.2026 above the EU's tables although it is the Bund's: one card held
 * every table under bars that carried a name and nothing else, so no table
 * had a place for a sentence. With a heading above each box it has one.
 */
export interface WegeExplainer {
  lead: string
  label: string
  href: string
  /** Between the two links: length, year and the word leading to the second. */
  detail: string
  signLanguage: { label: string; href: string }
  note: string
}

/* The Parliament's „Parlament erklärt" on how a Bundesgesetz comes about. */
const BUNDESGESETZ_EXPLAINER: WegeExplainer = {
  lead: 'So entsteht ein Bundesgesetz:',
  label: 'Video des Parlaments',
  href: 'https://www.parlament.gv.at/aktuelles/mediathek/videos/parlament-erklaert-folge-5',
  detail: '(3 Min., 2020), auch',
  signLanguage: {
    label: 'in Gebärdensprache',
    href: 'https://www.parlament.gv.at/services/barrierefreiheit/gebaerdensprache',
  },
  note: 'Seit August 2021 sind Stellungnahmen auch noch während der Behandlung im Parlament möglich.',
}

/**
 * A. The national matrices as `WegMatrix`: the five stations, once for the
 * Bund and once for the Länder, each under its own header
 * (`WEG_LEVEL_STATION_LABEL`). A Länder header leads to the Länder's list,
 * as the Länder rows do.
 */
const CAPTION_BY_LEVEL: Record<WegLevel, string> = {
  bund: 'Wege zum Bundesgesetz und zur Verordnung des Bundes, nach Station',
  land: 'Wege zum Landesgesetz und zur Verordnung eines Landes, nach Station',
}
/* A row's level by the site's levels: the Länder's matrix stands in the section „Länder". */
const SITE_LEVEL_OF: Record<WegLevel, SiteLevel> = { bund: 'bund', land: 'laender' }
/* Each national table's name: its level's list of Entwürfe. */
const NATIONAL_TITLE: Record<WegLevel, string> = {
  bund: LEVEL_SECTION_NAME_DE[BUND_DRAFTS_PATH],
  land: LEVEL_SECTION_NAME_DE[LAENDER_DRAFTS_PATH],
}
/* The explainer is the Bund's: the video tells how a Bundesgesetz comes about. */
const NATIONAL_EXPLAINER: Record<WegLevel, WegeExplainer | null> = { bund: BUNDESGESETZ_EXPLAINER, land: null }

export const NATIONAL_MATRICES: readonly WegMatrix[] = wegGroups().map((g) => ({
  id: g.level,
  jurisdiction: WEGE_STATE,
  level: SITE_LEVEL_OF[g.level],
  title: NATIONAL_TITLE[g.level],
  caption: CAPTION_BY_LEVEL[g.level],
  pathColumn: 'Weg',
  stations: wegStationsOf(g.level).map((s) => ({
    ...s,
    label: WEG_LEVEL_STATION_LABEL[g.level][s.id] ?? s.label,
  })),
  blocks: g.blocks,
  explainer: NATIONAL_EXPLAINER[g.level],
}))

/**
 * B. An EU act. The columns are the rail of an act's page (`euRailView`,
 * `app/utils/euRail.ts`; the same names on a proposal's and an initiative's
 * page, `euVorschlag.ts`, `euInitiative.ts`): „Konsultation", „Vorschlag",
 * „Parlament und Rat" (station `beschluss`), „Amtsblatt", and the last
 * station, „Umsetzung" for a directive and „Geltung" for what applies by
 * itself (`effectStation`) — one column, each row naming its own.
 * The memo's own proposal for the rail (eu-zyklus.md § 2.4) has the same
 * five; wege-zu-einer-rechtsnorm.md („Einschätzung", EU) calls the last
 * „Umsetzungsfrist", the code „Umsetzung" — the code's word stands.
 */
const EU_STATIONS: WegMatrixStation[] = [
  { id: 'konsultation', label: EU_RAIL_DE.name.konsultation, href: EU_FENSTER_HREF },
  { id: 'vorschlag', label: EU_RAIL_DE.name.vorschlag, href: EU_FENSTER_HREF },
  { id: 'beschluss', label: EU_RAIL_DE.name['parlament-rat'], href: null },
  { id: 'amtsblatt', label: EU_RAIL_DE.name.amtsblatt, href: null },
  { id: 'wirkung', label: `${EU_RAIL_DE.name.umsetzung} oder ${EU_RAIL_DE.name.geltung}`, href: null },
]

const euCells = (konsultation: WegCell, vorschlag: WegCell, beschluss: WegCell, amtsblatt: WegCell, wirkung: WegCell): Record<string, WegCell> =>
  ({ konsultation, vorschlag, beschluss, amtsblatt, wirkung })

export const EU_MATRIX: WegMatrix = {
  id: 'eu',
  jurisdiction: 'eu',
  level: 'eu',
  title: LEVEL_SECTION_NAME_DE[EU_VORHABEN_PATH],
  caption: 'Wege eines EU-Rechtsakts, nach Station',
  pathColumn: 'Weg',
  stations: EU_STATIONS,
  explainer: null,
  blocks: wegPlainBlocks('eu', [
    /* A directive on a legislative proposal.
     *  - Konsultation: blue — Art. 11 Abs. 3 EUV, COM(2021) 219: Sondierung
     *    (call for evidence) and öffentliche Konsultation, „jede Person"
     *    (wege-zu-einer-rechtsnorm.md, „Wo man sich äußern kann", EU;
     *    eu-zyklus.md § 3). Not every proposal had one (the portal holds
     *    proposals from 2017, eu-zyklus.md § 2.4: 29 of 36 found) — the
     *    blue mark stands for the windows the row holds, as a
     *    Verordnungsentwurf's Begutachtung does in the national matrix.
     *  - Vorschlag: blue — the feedback period on the adopted proposal
     *    (eu-zyklus.md § 3, „Angenommener Vorschlag", jede Person; § 2.4:
     *    present in all 29 initiatives found).
     *  - Parlament und Rat: passed, no channel for individuals (eu-zyklus.md
     *    § 3; the proposal's page says so, `noChannel` in euInitiative.ts).
     *    Under a special procedure the Council decides alone and the rail
     *    names the station „Rat" (`decisionStation`); passed either way.
     *  - Amtsblatt: passed (eu-zyklus.md § 2.4, station 4).
     *  - Umsetzung: passed — Art. 288 AEUV, a directive needs a national
     *    act (wege-zu-einer-rechtsnorm.md, „EU"); where a Stellungnahme is
     *    possible then is the national matrix's, so no mark here.
     * The seam (16.11.2026): the note's own words, „Umsetzung durch Bund
     * oder Land", link the Bund's and the Länder's ways — the place where
     * the law crosses. The country's page until 10.12.2026; since then
     * the Bund's group further down the same page, the first the
     * directive enters, the Länder's following it. */
    {
      id: 'eu-richtlinie',
      label: 'Richtlinie',
      note: 'Umsetzung durch Bund oder Land',
      noteHref: wegeGroupHref('bund'),
      noteLink: EU_IMPLEMENTING_LIST,
      notFollowed: null,
      cells: euCells('stellungnahme', 'stellungnahme', 'durch', 'durch', 'durch'),
      href: EU_UMSETZUNG_HREF,
      // The marks lead to the open windows, as both station headers do (16.11.2026).
      openHref: EU_FENSTER_HREF,
      takePart: 'Rückmeldung',
      stationLabels: { wirkung: EU_RAIL_DE.name.umsetzung },
    },
    /* A regulation on a legislative proposal: the directive's cells, the
     * last station „Geltung" — Art. 288 AEUV, it applies directly; the
     * national rules that accompany it are drafts of the national matrix
     * (wege-zu-einer-rechtsnorm.md, „EU"). Sources of the other cells as
     * above. */
    {
      id: 'eu-verordnung',
      label: 'Verordnung',
      note: 'gilt unmittelbar',
      noteLink: null,
      notFollowed: null,
      cells: euCells('stellungnahme', 'stellungnahme', 'durch', 'durch', 'durch'),
      href: EU_FENSTER_HREF,
      takePart: 'Rückmeldung',
      stationLabels: { wirkung: EU_RAIL_DE.name.geltung },
    },
    /* A delegated or implementing act of the Commission.
     *  - Konsultation: `stellungnahme-teils` — the initiative's rail shows
     *    it only where the portal holds a period before the draft
     *    (`showConsultation`, euInitiative.ts); no memo says such acts
     *    have one, and where one is held anyone can give feedback
     *    (eu-zyklus.md § 3, „Fahrplan / Aufforderung zur Stellungnahme",
     *    „jede Person").
     *  - Vorschlag: at its place the Commission's own station, „Rechtsakt
     *    der Kommission" (euInitiative.ts, track `kommission`), with the
     *    feedback on the draft act: blue — eu-zyklus.md § 3 („Entwurf
     *    eines delegierten oder Durchführungsrechtsakts", jede Person) and
     *    wege-zu-einer-rechtsnorm.md („Rückmeldung … zu Entwürfen
     *    delegierter und Durchführungsrechtsakte"). Its length is open in
     *    both memos; that it has one is not.
     *  - Parlament und Rat: none — eu-zyklus.md § 2.4 („hat keine
     *    Stationen 2 und 3 in dieser Form"); the act's rail omits them
     *    (`euRailView`, `commission`).
     *  - Amtsblatt, Umsetzung oder Geltung: passed (`euRailView`, the rail
     *    of an act of the Commission). */
    {
      id: 'eu-kommission',
      label: 'Rechtsakt der Kommission',
      note: 'delegiert oder zur Durchführung; Rückmeldung zum Entwurf',
      noteLink: null,
      notFollowed: null,
      cells: euCells('stellungnahme-teils', 'stellungnahme', 'entfaellt', 'durch', 'durch'),
      href: EU_FENSTER_HREF,
      takePart: 'Rückmeldung',
      stationLabels: { vorschlag: 'Rechtsakt der Kommission' },
    },
  ]),
}

/**
 * C. A European Citizens' Initiative. The columns are its rail
 * (`EU_BUERGERINITIATIVE_DE.name`, `app/utils/euBuergerinitiative.ts`):
 * Registrierung · Sammlung · Prüfung · Einreichung · Antwort der Kommission.
 * The endings that leave the rail („Zurückgezogen", „Nicht genug
 * Unterstützungen") are no columns: a path that ends there passes no more.
 */
const ECI_NAME = EU_BUERGERINITIATIVE_DE.name
const ECI_STATIONS: WegMatrixStation[] = [
  { id: 'registrierung', label: ECI_NAME.registrierung, href: null },
  { id: 'sammlung', label: ECI_NAME.sammlung, href: null },
  { id: 'pruefung', label: ECI_NAME.pruefung, href: null },
  { id: 'einreichung', label: ECI_NAME.einreichung, href: null },
  { id: 'antwort', label: ECI_NAME.antwort, href: null },
]

export const ECI_MATRIX: WegMatrix = {
  id: 'eci',
  jurisdiction: 'eu',
  level: 'eu',
  title: LEVEL_SECTION_NAME_DE[EU_ANLIEGEN_PATH],
  caption: 'Weg einer Europäischen Bürgerinitiative, nach Station',
  pathColumn: 'Weg',
  stations: ECI_STATIONS,
  explainer: null,
  blocks: wegPlainBlocks('eci', [
    /* Art. 11 Abs. 4 EUV; VO (EU) 2019/788 Art. 3 (memo, „Wo man sich
     * äußern kann", EU).
     *  - Registrierung: passed — every initiative in the register is
     *    registered (REGISTERED on 28 of 28, docs/decisions.md, „The rail
     *    comes from the register's progress").
     *  - Sammlung: blue — Unionsbürger support it (memo, same row); the door
     *    stands while the collection runs (decisions.md, „The door stands
     *    only while the collection runs").
     *  - Prüfung, Einreichung, Antwort der Kommission: `teils` — only an
     *    initiative with a million signatures from a quarter of the Member
     *    States goes on (Art. 3); measured VERIFICATION 7, SUBMITTED 5,
     *    ANSWERED 4 of 28 (decisions.md). After a submission the answer is
     *    owed within six months (Art. 15 Abs. 2): the row's note. */
    {
      id: 'eu-buergerinitiative',
      label: 'Europäische Bürgerinitiative',
      note: 'unterstützen; die Kommission antwortet binnen sechs Monaten mit Gründen',
      noteLink: null,
      notFollowed: null,
      cells: { registrierung: 'durch', sammlung: 'stellungnahme', pruefung: 'teils', einreichung: 'teils', antwort: 'teils' },
      href: EU_BUERGERINITIATIVEN_HREF,
      takePart: 'Unterstützung',
    },
  ]),
}

/**
 * D. An Anliegen an den Bund. The columns are the rail of its page
 * (`petitionSteps`, `volksbegehrenSteps`, `bundesratSteps` in `anliegenView.ts`):
 * Eingebracht (a Volksbegehren „Eingelangt") · Erste Lesung · Ausschuss ·
 * Nationalrat (a Petition an den Bundesrat „Bundesrat"). The committee's
 * Erledigung is no column since 16.11.2026: the rail holds it in the
 * committee's row (59d67e8, „An Anliegen's rail is its table of
 * contents"), so a column would name a station no page has. The subject committee a Petition or
 * Bürgerinitiative may be forwarded to („Fachausschuss") is no column: the
 * rail puts it before or after the Nationalrat as things happened, so no
 * column order fits both. It is a fact of the Anliegen that was forwarded
 * and stands on that Anliegen's page; the graphic does not name it.
 *
 * Where to take part (decisions.md, „Anliegen an den Nationalrat"): the
 * item's own flags open the door, with no Frist; the window closes when the
 * treatment in the Nationalrat ends. No source ties the window to one
 * station, so the blue mark stands at „Ausschuss", where every item is
 * under treatment, and at no station after it.
 */
const ANLIEGEN_STATIONS: WegMatrixStation[] = [
  { id: 'eingebracht', label: 'Eingebracht', href: null },
  { id: 'erste-lesung', label: 'Erste Lesung', href: null },
  { id: 'ausschuss', label: 'Ausschuss', href: null },
  { id: 'nationalrat', label: 'Nationalrat', href: null },
]

/** The station names the rail's code writes, for the test that holds the two together. */
export const ANLIEGEN_STATION_NAMES = ['Eingebracht', 'Eingelangt', 'Erste Lesung', 'Ausschuss', 'Nationalrat', 'Bundesrat'] as const

const anliegenCells = (eingebracht: WegCell, ersteLesung: WegCell, ausschuss: WegCell, nationalrat: WegCell): Record<string, WegCell> =>
  ({ eingebracht, 'erste-lesung': ersteLesung, ausschuss, nationalrat })

export const ANLIEGEN_MATRIX: WegMatrix = {
  id: 'anliegen',
  jurisdiction: WEGE_STATE,
  // The Bund's, as its list's address says (`/bund/anliegen`): in the
  // Bund's group since 10.12.2026, after its matrix; before, after the Länder.
  level: 'bund',
  // „an das Parlament" from 16.11.2026, the Petition an den Bundesrat a row; „an den Bund" since 11.12.2026.
  title: LEVEL_SECTION_NAME_DE[BUND_ANLIEGEN_PATH],
  caption: 'Wege eines Anliegens an den Bund, nach Station',
  pathColumn: 'Weg',
  stations: ANLIEGEN_STATIONS,
  explainer: null,
  blocks: wegPlainBlocks('anliegen', [
    /* § 100 Abs. 1 Z 1 GOG-NR: handed in by a member of the Nationalrat.
     *  - Eingebracht: passed (§ 100 Abs. 1 Z 1).
     *  - Erste Lesung: none — the rail of a Petition has none
     *    (`petitionSteps`; plan umsetzungsplan-petitionen-volksbegehren.md,
     *    step 2).
     *  - Ausschuss für Petitionen und Bürgerinitiativen: blue — electronic
     *    support on Parliament's page (legal basis not found, memo
     *    „Offen") and Stellungnahmen during its treatment, § 23b Abs. 2.
     *    Its Erledigung, a report with one of three motions (§ 100c
     *    Abs. 3), stands in this row of the rail.
     *  - Nationalrat: passed — it takes note of the committee's
     *    Sammelbericht (decisions.md, „Framing"). */
    {
      id: 'anliegen-petition',
      label: 'Petition',
      note: 'über Abgeordnete einbringen; der Ausschuss muss berichten',
      noteLink: null,
      source: PARLAMENT_PETITIONEN,
      notFollowed: null,
      cells: anliegenCells('durch', 'entfaellt', 'stellungnahme', 'durch'),
      href: anliegenListHref('petition'),
      takePart: 'Unterstützung und Stellungnahme',
    },
    /* § 100 Abs. 1 Z 2, Abs. 2 GOG-NR: 500 Austrian citizens from 16,
     * signed by hand. Cells and their sources as the Petition's; the first
     * signatory is informed of the outcome (§ 100d). */
    {
      id: 'anliegen-buergerinitiative',
      label: 'Parlamentarische Bürgerinitiative',
      note: 'mit 500 Unterschriften einbringen; der Ausschuss muss berichten',
      noteLink: null,
      source: PARLAMENT_PETITIONEN,
      notFollowed: null,
      cells: anliegenCells('durch', 'entfaellt', 'stellungnahme', 'durch'),
      href: anliegenListHref('buergerinitiative'),
      takePart: 'Unterstützung und Stellungnahme',
    },
    /* Art. 41 Abs. 2 B-VG; its way to a law is the row `volksbegehren` of
     * the national matrix, which the note links instead of repeating it.
     *  - Eingelangt: passed (Art. 41 Abs. 2: „dem Nationalrat zur
     *    Behandlung vorzulegen").
     *  - Erste Lesung: `teils` — only on the Nationalrat's decision (§ 69
     *    GOG-NR, volksbegehren.md § 2); the rail shows it „only where
     *    held".
     *  - Ausschuss: blue, a Stellungnahme only — § 23b Abs. 1 GOG-NR; no
     *    Unterstützung in the Nationalrat (`anliegenParticipation`); the
     *    deadlines of § 24 GOG-NR; its committee's report is a fact of
     *    this row (`volksbegehrenSteps`).
     *  - Nationalrat: passed — the report is owed to it (§ 24 GOG-NR). */
    {
      id: 'anliegen-volksbegehren',
      label: 'Volksbegehren',
      note: 'der Nationalrat muss es in Fristen behandeln',
      noteLink: { label: 'Weg zum Gesetz', href: wegHref('volksbegehren') },
      notFollowed: null,
      gap: VOLKSBEGEHREN_GAP,
      cells: anliegenCells('durch', 'teils', 'stellungnahme', 'durch'),
      href: anliegenListAllHref('volksbegehren'),
      // The mark leads to the open ones (16.11.2026), the list's empty state saying when there are none.
      openHref: anliegenListHref('volksbegehren'),
      takePart: 'Stellungnahme',
      stationLabels: { eingebracht: 'Eingelangt' },
    },
    /* § 25 GO-BR: handed in by a member of the Bundesrat (Abs. 1),
     * assigned to its committee (Abs. 2). Its rail (`bundesratSteps`):
     * Eingebracht · the committee (with its Erledigung) · Bundesrat.
     *  - Erste Lesung: none.
     *  - Ausschuss: blue — online support on Parliament's page („im
     *    Nationalrat oder Bundesrat") and Stellungnahmen during the
     *    treatment (`anliegenParticipation`, `WINDOW_NOTE_BR`). Its
     *    Erledigung, in this row of the rail, is the committee's report
     *    or, without one within six months, the forwarding to the
     *    responsible member of the Bundesregierung (Abs. 3): 31 of 42
     *    ended so, 10 with a report, 1 „gilt als zurückgezogen".
     *  - Bundesrat (the column „Nationalrat"): `teils` — the plenary only
     *    after a report. */
    {
      id: 'anliegen-petition-bundesrat',
      label: 'Petition an den Bundesrat',
      note: 'über Mitglieder des Bundesrates einbringen; ohne Bericht binnen sechs Monaten an die Regierung',
      noteLink: null,
      source: PARLAMENT_PETITIONEN,
      notFollowed: null,
      cells: anliegenCells('durch', 'entfaellt', 'stellungnahme', 'teils'),
      href: anliegenListAllHref('petition-bundesrat'),
      // The mark leads to the open ones (16.11.2026), the list's empty state saying when there are none.
      openHref: anliegenListHref('petition-bundesrat'),
      takePart: 'Unterstützung und Stellungnahme',
      stationLabels: { nationalrat: 'Bundesrat' },
    },
  ]),
}

/**
 * E. An Anliegen an einen Landtag (11.12.2026, maintainer, after a mock):
 * the ways people take to a Landtag themselves, under „Länder" as the
 * Bund's Anliegen stand under „Bund". The monitor follows none of them, so
 * no rail and no list stand behind the table: the columns are the stations
 * the Landtage's law gives both kinds, the Bund's Anliegen columns without
 * „Erste Lesung", which no Landtag holds for them. Every cell is the law's,
 * read in RIS's consolidated Landesrecht on 11.12.2026 (the Geschäfts-
 * ordnungen of the eight Landtage and the Volksrechte laws), cited at its
 * row. Where to take part: a blue mark only where a Land's law opens it,
 * outlined where only some do.
 */
const LAENDER_ANLIEGEN_STATIONS: WegMatrixStation[] = [
  { id: 'eingebracht', label: 'Eingebracht', href: null },
  { id: 'ausschuss', label: 'Ausschuss', href: null },
  { id: 'landtag', label: PARLIAMENT_NAME.land, href: null },
]

const laenderAnliegenCells = (eingebracht: WegCell, ausschuss: WegCell, landtag: WegCell): Record<string, WegCell> =>
  ({ eingebracht, ausschuss, landtag })

export const LAENDER_ANLIEGEN_MATRIX: WegMatrix = {
  id: 'laender-anliegen',
  jurisdiction: WEGE_STATE,
  level: 'laender',
  title: LAENDER_ANLIEGEN_SECTION_DE,
  caption: 'Wege eines Anliegens an einen Landtag, nach Station',
  pathColumn: 'Weg',
  stations: LAENDER_ANLIEGEN_STATIONS,
  explainer: null,
  blocks: wegPlainBlocks('laender-anliegen', [
    /* A petition to the Landtag, in eight Länder: Wien's only regulated
     * petition goes to the Gemeinderat and concerns the Gemeinde (Gesetz
     * über Petitionen in Wien § 1; petitionen-laender-und-eu.md § 3).
     * Who hands it in: anyone, but in Kärnten only through a member of the
     * Landtag or the Landesregierung (K-LTGO § 26 Abs. 1), and in Salzburg
     * it is treated only with a member's support (L-GOG § 83 Abs. 1).
     *  - Eingebracht: passed in all eight (B GO § 34 Abs. 2, K § 26,
     *    N LGO § 41, O Art. 64, S § 83, St Art. 76, T Art. 12 TLO,
     *    V GO § 13 Abs. 2).
     *  - Ausschuss: outlined blue. A committee treats it in seven (B § 34
     *    Abs. 1, K § 26 Abs. 2, N § 41 Abs. 1, O LGO § 25 Abs. 13, S § 83
     *    Abs. 3, St GeoLT § 32 Abs. 1, T GO § 19 Abs. 5a), in Vorarlberg
     *    only where the President assigns it (§ 13 Abs. 3: „Er kann").
     *    Support online until the committee ends in Salzburg (§ 83a) and
     *    Tirol (GO § 30a Abs. 3, „von jeder Person"); Steiermark's online
     *    signing is not counted, its law does not tie it to the committee.
     *    No Stellungnahme by the public found in any Land.
     *  - Landtag: `teils`. Owed only in Salzburg (§ 83 Abs. 3, three
     *    months); on the committee's report in B (§ 34 Abs. 5), N (§ 41
     *    Abs. 2), T (§ 65 Abs. 5), K (§ 38 Abs. 5), V (§ 10 Abs. 1 lit. k);
     *    never for a single petition in St (GeoLT § 16 Abs. 3 Z 1, „ohne
     *    Befassung des Landtages"); not settled from the text in O (LGO
     *    § 24 Abs. 5 against § 59).
     * Not followed: readable in Oberösterreich, Vorarlberg, Burgenland and
     * Niederösterreich, none built (umsetzungsplan-petitionen-laender.md). */
    {
      id: 'laender-anliegen-petition',
      label: 'Petition an den Landtag',
      note: 'in acht Ländern; in Wien nur an den Gemeinderat',
      noteLink: null,
      notFollowed: 'in vier Ländern lesbar, noch nicht aufgenommen',
      cells: laenderAnliegenCells('durch', 'stellungnahme-teils', 'teils'),
      href: null,
      takePart: 'Unterstützung',
    },
    /* A Land's Volksbegehren, Oberösterreich's Bürgerinitiative included
     * (Art. 30 Abs. 1, Art. 59 Oö. L-VG); its way to a Landesgesetz is the
     * row `landes-volksbegehren`, which the note links, as the Bund's
     * Anliegen link theirs.
     *  - Eingelangt: passed in all nine (B Art. 30 Abs. 1, K-VbegG 2023
     *    § 17, N Art. 26 Abs. 2, O Art. 59 Abs. 3, S Art. 21 Abs. 2 — there
     *    after a Volksabstimmung, VAVBG § 17 —, St GeoLT § 18 Abs. 1,
     *    T Art. 37 Abs. 1, V Art. 33 Abs. 4, W § 131b Abs. 1 WStV).
     *  - Ausschuss: outlined blue. A committee treats it in all nine
     *    (B GO § 21 Abs. 2, K § 28, N LGO § 35 Abs. 2, O LGO § 24 Abs. 1,
     *    S L-GOG § 55, St GeoLT § 16 Abs. 1, T GO § 30, V GO § 14 Abs. 1,
     *    W GO § 30a Abs. 2; T and V may skip it with two thirds). A
     *    Begutachtung with Stellungnahmen on the committee's decision in
     *    Kärnten (K-LTGO § 18a) and Oberösterreich (Art. 58 Abs. 2), as the
     *    row `landes-volksbegehren` has it.
     *  - Landtag: passed — a report or decision is owed (B § 21 Abs. 2,
     *    N § 35 Abs. 2, O LGO § 58, St § 20 Abs. 1, V Art. 33 Abs. 4); no
     *    Frist found in K, S, T, W. */
    {
      id: 'laender-anliegen-volksbegehren',
      label: 'Volksbegehren',
      note: 'in Oberösterreich: Bürgerinitiative',
      noteLink: { label: 'Weg zum Landesgesetz', href: wegHref('landes-volksbegehren') },
      notFollowed: LAND_VOLKSRECHTE_NOT_FOLLOWED,
      cells: laenderAnliegenCells('durch', 'stellungnahme-teils', 'durch'),
      href: null,
      stationLabels: { eingebracht: 'Eingelangt' },
    },
  ]),
}

/** Every matrix: the national ones, then the objects with rails of their own. */
/* The order within a level's group (16.11.2026): how a text becomes law,
 * then how people start something themselves — an EU act, then the
 * European Citizens' Initiative; the Bund's matrix, then the Anliegen an
 * das Parlament. The groups themselves stand in the header's order
 * (`WEGE_PAGE`), each taking its matrices (`level`) in this order. */
export const WEG_MATRICES: readonly WegMatrix[] = [...NATIONAL_MATRICES, ANLIEGEN_MATRIX, LAENDER_ANLIEGEN_MATRIX, EU_MATRIX, ECI_MATRIX]

/* ------------------------------------------------------------------ */
/* Not in the monitor: instruments without stations                    */
/* ------------------------------------------------------------------ */

export type WegInstrumentLevel = 'eu' | 'bund' | 'land'

export const WEG_INSTRUMENT_LEVEL_LABEL: Record<WegInstrumentLevel, string> = {
  eu: 'EU',
  bund: 'Bund',
  land: 'Land',
}

/**
 * An instrument the monitor does not follow: a way to say something about
 * a law, listed without stations. Source: the memo's „Wo man sich äußern
 * kann", each line's provision in the comment above it; the reason it is
 * not followed from the memo's „Was sich verfolgen ließe", in the words
 * the national matrix uses for its rows (`notFollowed`). The followed ones
 * (the Commission's consultations, the European Citizens' Initiative, the
 * Petition, the Petition an den Bundesrat, the Bürgerinitiative, the
 * Volksbegehren) have matrices above, and so has the Volksabstimmung, a
 * station of a law's path (16.11.2026). What stays here has no path to a
 * norm the monitor could draw, or no source to follow it by.
 */
export interface WegInstrument {
  id: string
  /** Whose instrument: the EU's or the country's. */
  jurisdiction: WegeJurisdiction
  level: WegInstrumentLevel
  name: string
  /** What one can do, in two or three words. */
  act: string
  /** Who must respond, and how — only where the memo cites the duty; null otherwise. */
  duty: string | null
  /** The official page behind what the row says, as its source: only an address that was read, never guessed. */
  source?: SourceAddress
  /** Why the monitor does not follow it. */
  notFollowed: string
}

/* Listed Bund, Land, EU; the page shows them in the header's order, EU,
 * Bund, Land, as its groups (`WEGE_PAGE.instruments`, 10.12.2026). */
export const WEG_INSTRUMENTS: readonly WegInstrument[] = [
  /* Art. 49b B-VG: on the Nationalrat's decision; the result goes to the
   * Nationalrat and the Bundesregierung. The memo cites no binding effect
   * and no duty, so none is said. No path to a norm: it asks, it decides
   * nothing, and it attaches to no law. Not followed: one so far (2013),
   * and nothing a path could show. */
  {
    id: 'volksbefragung',
    jurisdiction: WEGE_STATE,
    level: 'bund',
    name: 'Volksbefragung',
    act: 'befragt werden',
    duty: null,
    source: BMI_REFERENDA,
    notFollowed: 'bisher eine (2013), an kein Gesetz gebunden',
  },
  /* The Länder's own instruments, one line (memo, the Länder tables):
   * the Volksbefragung as each Landesverfassung has it, the Bürgerrat of
   * Vorarlberg (a guideline of the Landesregierung, Art. 1 Abs. 4 L-V).
   * The petition to the Landtag stood here until 11.12.2026, with the duty
   * „teils Pflicht zur Antwort" that was its own (V Art. 10, O Art. 64, St
   * Art. 76); it is a row of the Länder's Anliegen now
   * (`LAENDER_ANLIEGEN_MATRIX`), and neither instrument left here carries
   * a duty the line could name.
   * Not followed: whether the Landtage's systems hold them was „nicht
   * geprüft" (memo, „Was sich verfolgen ließe", „Anträge, Volksbegehren,
   * Petitionen in den Landtagen").
   * The Volksbegehren im Land, the Initiative of Gemeinden and the
   * Volksabstimmung are rows of the Länder matrix (16.11.2026), the
   * Volksbegehren also of their Anliegen (11.12.2026). The petitions' sources were read on 15.11.2026
   * (petitionen-laender-und-eu.md): readable in some Länder, not in
   * others, none built — hence „teils geprüft".
   * Since 04.12.2026 the reason names each of the three
   * (volksrechte-laender.md, decision C1): the authentic Landesgesetzblatt
   * in the RIS holds five Volksbefragungen ordered by a Landesregierung
   * (T 2017, St 2019, B 2021, K 2024, S 2024) — the count of that source,
   * not of every Land, as some may order one elsewhere, and not „seit
   * 2014", which the reason said until the branch's review the same day:
   * the earliest hits run from 2014 to 2018 by Land; the
   * Bürgerrat's guideline is not in the RIS and not read. Until then
   * „Quellen je Land, erst teils geprüft". */
  {
    id: 'laender',
    jurisdiction: WEGE_STATE,
    level: 'land',
    name: 'Volksbefragung, Bürgerrat',
    act: 'je nach Landesverfassung',
    duty: null,
    notFollowed: 'Volksbefragungen selten (fünf im Landesgesetzblatt des RIS); Bürgerrat nicht geprüft',
  },
  /* Art. 227 AEUV: anyone resident in the Union, on a matter that affects
   * them directly. Not followed (petitionen-laender-und-eu.md, 15.11.2026):
   * no API and no dataset; the portal answers programs with 403, and the
   * EP's legal notice forbids circumventing technical measures. The source
   * is the portal's list of petitions, the address the memo names. */
  {
    id: 'eu-petition',
    jurisdiction: 'eu',
    level: 'eu',
    name: 'Petition an das Europäische Parlament',
    act: 'einreichen',
    duty: null,
    source: EP_PETITIONEN,
    notFollowed: 'keine Schnittstelle',
  },
]

export const WEGE_COPY = {
  // „Der Weg eines Entwurfs" until 16.11.2026: it named two of the page's six blocks. An Anliegen, an EU act and a Citizens' Initiative are no Entwurf.
  // The page's name (`PAGE_NAME_DE`), without a place since 10.12.2026: the page holds the EU and the country.
  title: WEGE_NAME_STEM_DE,
  /*
   * True for all three groups (10.12.2026). A text walks to „Geltung" or,
   * an EU directive, to its „Umsetzung" — the EU act's last station; an
   * Anliegen, the Citizens' Initiative among them, is no text that comes to
   * apply and ends with its Erledigung, the Commission's answer for a
   * Citizens' Initiative. The EU's page said the first half in its own lede
   * from 16.11.2026; the sentence stands here for every level.
   */
  lede: 'Welche Stationen ein Text durchläuft, bis er gilt oder umgesetzt wird, und ein Anliegen, bis es erledigt ist – und wo Sie sich beteiligen können.',
  notFollowedPrefix: 'nicht im Monitor',
  selected: 'dieser Weg',
  instrumentsHeading: 'Nicht im Monitor',
  // A paragraph under the heading since 11.12.2026, so a sentence; until then a fragment after the bar's colon.
  instrumentsLede: 'Weitere Wege, sich zu äußern, ohne Stationen.',
  // The end of a blue mark's link name (`wegCellLinkName`, 16.11.2026).
  openLink: 'offene anzeigen',
} as const

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

/**
 * A section of the page: one of the header's levels, under its word („EU",
 * „Bund", „Länder") as the section's heading, with its matrices. Each
 * procedure keeps a table of its own with its own stations — the levels
 * cannot share columns — so a section holds a box per table, each named by
 * its `title` where the level has several (`wegeTitlesShown`). `id` is the
 * section's anchor (`wegeGroupHref`), the level's key.
 */
export interface WegeGroup {
  id: SiteLevel
  label: string
  /** Whose law the group shows (`WEGE_LEVEL_JURISDICTION`). */
  jurisdiction: WegeJurisdiction
  matrices: readonly WegMatrix[]
}

/**
 * „Wege der Gesetzgebung" (10.12.2026): one page for the EU, the Bund and
 * the Länder, in the header's order. Drawn by one component (`WegeView`)
 * from this object.
 *
 * TWO PAGES UNTIL 10.12.2026. From 16.11.2026 the country's ways stood at
 * `/wege` and the EU's at `/eu-recht/wege`, so that a second country would
 * get a page of its own. No second country is planned, the header runs
 * EU · Bund · Länder, and a directive's crossing to the draft that carries
 * it out is a link down the same page now (`noteHref` of „Richtlinie"),
 * where it was a link between two pages and a line „EU-Recht" that opened
 * the country's page and led away.
 */
export interface WegePage {
  path: string
  /** The H1 and the name links use. */
  title: string
  /**
   * The search result's and the link preview's title (08.12.2026): the
   * question the page answers, in a reader's words. „Wege der Gesetzgebung"
   * is the monitor's own name for the page, not what someone types who does
   * not know the monitor; the H1, the links and the header keep that name
   * (`docs/decisions/ui.md`).
   */
  searchTitle: string
  lede: string
  description: string
  /** The levels' sections, in the header's order (`SITE_LEVELS`). */
  groups: readonly WegeGroup[]
  /** The list „Nicht im Monitor", in the levels' order. */
  instruments: readonly WegInstrument[]
}

/* An instrument's level by the header's: „Land" stands in the place of the Länder. */
const INSTRUMENT_SITE_LEVEL: Record<WegInstrumentLevel, SiteLevel> = { eu: 'eu', bund: 'bund', land: 'laender' }

/**
 * The page. The search title names the place, the country from the
 * configured Member State (`EU_MEMBER_STATE_NAME_DE`; maintainer,
 * 08.12.2026): a search is made from anywhere, and a result that does not
 * say whose lawmaking it explains misleads a reader from another country.
 */
export const WEGE_PAGE: WegePage = {
  path: WEGE_PATH,
  title: PAGE_NAME_DE[WEGE_PATH],
  searchTitle: `Wie entstehen EU-Recht und Gesetze in ${EU_MEMBER_STATE_NAME_DE} – und wo kann ich mich beteiligen?`,
  lede: WEGE_COPY.lede,
  description:
    `Die Wege eines Rechtsakts der EU, eines Gesetzes oder einer Verordnung in ${EU_MEMBER_STATE_NAME_DE} – beim Bund und in den Ländern –, einer Europäischen Bürgerinitiative und eines Anliegens an den Bund: Station für Station, und wo eine Rückmeldung, eine Stellungnahme oder eine Unterstützung möglich ist.`,
  groups: SITE_LEVELS.map((level) => ({
    id: level,
    label: SITE_LEVEL_LABEL_DE[level],
    jurisdiction: WEGE_LEVEL_JURISDICTION[level],
    matrices: WEG_MATRICES.filter((m) => m.level === level),
  })),
  instruments: [...WEG_INSTRUMENTS].sort(
    (a, b) => SITE_LEVELS.indexOf(INSTRUMENT_SITE_LEVEL[a.level]) - SITE_LEVELS.indexOf(INSTRUMENT_SITE_LEVEL[b.level]),
  ),
}

/**
 * The EU's group, for a link from the EU's own pages (10.12.2026): „So
 * entsteht EU-Recht: Wege der Gesetzgebung in der EU" on `/eu/vorhaben`, and an EU
 * object's „Alle Wege im Überblick" where its kind has no row. Its words
 * name what the anchor opens, the EU's ways, not the page.
 */
export const EU_WEGE_LINK = { label: `${WEGE_NAME_STEM_DE} in der EU`, href: wegeGroupHref('eu') } as const

/** The matrices of the page, in its order. */
export function wegePageMatrices(page: WegePage): WegMatrix[] {
  return page.groups.flatMap((g) => [...g.matrices])
}

/** Every row the page draws, in its order. */
export function wegePageRows(page: WegePage): WegMatrixRow[] {
  return wegePageMatrices(page).flatMap(wegMatrixRows)
}

/**
 * Whether a level's tables show their titles above their boxes
 * (11.12.2026): only where the level holds several, so the reader can tell
 * them apart („Vorhaben der EU", „Anliegen an die EU"). A level with one
 * table, the Länder's, is named by its own heading, and a title under it
 * would say the same twice.
 */
export function wegeTitlesShown(group: Pick<WegeGroup, 'matrices'>): boolean {
  return group.matrices.length > 1
}

/**
 * The heading level of a subgroup („Gesetz ohne Entwurf") where a table
 * shows as rails: one below what stands above its box, an h4 under a
 * table's title (h3), an h3 directly under the level's heading (h2).
 */
export function wegBlockHeadingLevel(group: Pick<WegeGroup, 'matrices'>): 3 | 4 {
  return wegeTitlesShown(group) ? 4 : 3
}

/* The ways to take part the blue mark stands for, in the legend's order. */
const TAKE_PART_WORDS = ['Stellungnahme', 'Rückmeldung', 'Unterstützung'] as const

/**
 * The page's legend (16.11.2026; one for the whole page since 10.12.2026):
 * only the marks its matrices draw, and for the blue mark only the ways to
 * take part its rows name. A legend that names what the page does not draw
 * sends the reader looking for it.
 */
export function wegLegend(page: WegePage): { cell: WegCell; label: string }[] {
  const rows = wegePageRows(page)
  const drawn = new Set(rows.flatMap((r) => Object.values(r.cells)))
  /* Each blue mark names the ways its own cells offer: the outlined one
   * stands on rows without words of their own (Stellungnahme) and on the
   * Commission's act (Rückmeldung). */
  const joined = (cell: 'stellungnahme' | 'stellungnahme-teils') => {
    const said = rows.filter((r) => Object.values(r.cells).includes(cell)).map((r) => r.takePart ?? 'Stellungnahme')
    const words = TAKE_PART_WORDS.filter((w) => said.some((t) => t.includes(w)))
    return words.length > 1 ? `${words.slice(0, -1).join(', ')} oder ${words.at(-1)}` : (words[0] ?? '')
  }
  return WEG_LEGEND
    .filter((l) => drawn.has(l.cell))
    .map((l) => {
      if ((l.cell === 'stellungnahme' || l.cell === 'stellungnahme-teils') && joined(l.cell)) return { ...l, label: possibleDe(joined(l.cell), l.cell === 'stellungnahme-teils') }
      return l
    })
}

/**
 * The row `?weg=` names, or null: only a row the page draws. An unknown
 * value selects nothing. Every id is on the one page since 10.12.2026, the
 * EU's too; an old `/eu-recht/wege?weg=…` arrives here with its query.
 */
export function wegSelected(page: WegePage, value: unknown): string | null {
  const id = Array.isArray(value) ? value[0] : value
  return typeof id === 'string' && wegePageRows(page).some((r) => r.id === id) ? id : null
}

export function isWegId(value: unknown): value is WegId {
  return typeof value === 'string' && (WEG_IDS as readonly string[]).includes(value)
}

/** A row's anchor on the page, the id of whichever form of the row is shown (`WegMatrix`): `weg-gesetz`. */
export function wegRowAnchor(id: string): string {
  return `weg-${id}`
}

/**
 * The page opened at a row: `/wege?weg=gesetz#weg-gesetz`. `?weg=` marks
 * the row, the anchor brings it into view. Until 11.12.2026 the address
 * carried the query alone, so a reader who came from a draft's page
 * landed at the top of the page with the marked row some thousand pixels
 * below; only one link, written by hand, had the anchor.
 */
export function wegHref(id: WegId | EuWegId): string {
  return `${WEGE_PATH}?weg=${id}#${wegRowAnchor(id)}`
}

/**
 * Which of the EU's rows an EU object's page walks, from what the page
 * already holds; null where none fits for certain.
 *
 *  - An act: „Rechtsakt der Kommission" where the Cellar names the
 *    Commission as its author; a Richtlinie or Verordnung only where it
 *    names the Parliament and the Council, or the Council — an act whose
 *    author is unread may be a delegated one, so it marks no row. A
 *    Beschluss and a Rahmenbeschluss have no row.
 *  - An initiative of the portal, or the consultation behind a proposal:
 *    the act the Commission foresees, by the track its own rail takes
 *    (`euInitiativeTrackOf`) — a proposal for a Richtlinie or Verordnung,
 *    or an act of the Commission; anything else no row.
 *
 * A European Citizens' Initiative needs no facts: its page names its row.
 */
export type EuWegFacts =
  | { source: 'act'; kind: EuActHead['kind']; adoptedBy: EuAdoptedBy | null }
  | { source: 'portal'; actType: string | null }

export function euWegFor(f: EuWegFacts): EuWegId | null {
  switch (f.source) {
    case 'act':
      if (f.adoptedBy === 'kommission') return 'eu-kommission'
      if (f.adoptedBy !== 'parlament-rat' && f.adoptedBy !== 'rat') return null
      return f.kind === 'richtlinie' ? 'eu-richtlinie' : f.kind === 'verordnung' ? 'eu-verordnung' : null
    case 'portal': {
      const track = euInitiativeTrackOf(f.actType)
      if (track === 'kommission') return 'eu-kommission'
      if (track !== 'gesetz') return null
      return f.actType === 'PROP_DIR' ? 'eu-richtlinie' : f.actType === 'PROP_REG' ? 'eu-verordnung' : null
    }
  }
}

/**
 * Which row a page's record walks, from the facts the page already holds.
 * Null where none fits for certain — a Vorlage whose committee consulted, or
 * one whose Begutachtung cannot be told, is neither „ohne" row; a RIS record
 * whose title names no legal form may be a programme, not a Staatsvertrag.
 *
 * `viaAntrag` on a Ministerialentwurf is `draftTookAntragRoute`
 * (`shared/utils/motionPath.ts`): both routes the list's option holds, so a
 * draft's page and the list point at the same row.
 */
export type WegFacts =
  | { source: 'ministerialentwurf'; viaAntrag: boolean; viaAusschussantrag?: boolean }
  | { source: 'ris'; kind: RisConsultationKind }
  | { source: 'vorlage'; ityp: 'I' | 'A'; withoutBegutachtung: boolean; itemKind?: ProcedureItemKind; motionDraft?: MotionDraft }
  | { source: 'land'; kind: LandDraftKind }
  | { source: 'landesgesetz' }

/**
 * What a committee's motion is known to carry of a ministry's draft: one
 * whole (`carriesDraft`), only a part of one, or none the motion routes know.
 */
export type MotionDraft = 'whole' | 'part' | 'none'

export function wegFor(f: WegFacts): WegId | null {
  switch (f.source) {
    case 'ministerialentwurf':
      return f.viaAntrag ? 'gesetz-als-antrag' : f.viaAusschussantrag ? 'gesetz-als-ausschussantrag' : 'gesetz'
    case 'ris':
      // `unbestimmt` holds programmes besides Staatsverträge and
      // Vereinbarungen (`RIS_KIND_LABEL`): no row fits for certain.
      return f.kind === 'verordnung' ? 'verordnung' : f.kind === 'gesetz' ? 'gesetz' : null
    case 'vorlage':
      // A committee's motion that carries a ministry's draft walks that
      // draft's row, „als Ausschussantrag"; one that carries only a part of
      // one fits neither row for certain; any other walks its own, under
      // „Gesetz ohne Entwurf" (maintainer, 07.12.2026, branch review: „its
      // own row, whatever is known" sent a motion with a draft to a row that
      // says it had none).
      if (f.itemKind === 'ausschussantrag') {
        if (f.motionDraft === 'whole') return 'gesetz-als-ausschussantrag'
        return f.motionDraft === 'part' ? null : 'ausschussantrag'
      }
      if (f.itemKind === 'bundesratsantrag') return 'bundesrat-antrag'
      if (f.itemKind === 'staatsvertrag') return 'staatsvertrag'
      if (!f.withoutBegutachtung) return null
      return f.ityp === 'I' ? 'vorlage-ohne-begutachtung' : 'antrag-ohne-begutachtung'
    case 'land':
      return f.kind === 'gesetz' ? 'landesgesetz' : 'landesverordnung'
    case 'landesgesetz':
      return 'landesgesetz-ohne-entwurf'
  }
}
