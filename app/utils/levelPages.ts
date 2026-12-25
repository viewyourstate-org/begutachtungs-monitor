/**
 * The levels' own pages (10.12.2026): `/eu`, `/bund` and `/laender`, each
 * naming the level's pages, explaining each in a sentence and showing the
 * three rows that end next, with the link to the whole list. The lists
 * stand one step below (`BUND_DRAFTS_PATH`, `EU_VORHABEN_PATH`,
 * `LAENDER_DRAFTS_PATH`, the Anliegen, „EU-Recht in Österreich").
 *
 * WHY A PAGE PER LEVEL. For a few hours the level's address was its first
 * list, with link rows under the intro to the others (`LevelDoors`): the
 * Anliegen were too hidden that way, and the row to „EU-Recht in
 * Österreich" stood off on the Bund's and the Länder's lists. A dropdown
 * in the header was considered and set aside: collapsed on a phone, and no
 * room to say what a page is (`docs/decisions/ui.md`).
 *
 * „WAS DARAUS WURDE" stands here too since 10.12.2026: the Bund's newest
 * laws and the drafts with the most Stellungnahmen on `/bund`, the Länder's
 * newest laws on `/laender`, with the words and rules they had on the
 * homepage, whose two chapters by level they leave (`app/utils/home.ts`).
 * On `/bund` they stood under „Was aus den Entwürfen wurde" from
 * 11.12.2026, after „Stellung nehmen" and „Anliegen unterstützen"; since
 * 19.12.2026 „Zuletzt Gesetz geworden" is a section of its own before it,
 * every new Bund law whichever way it came (`bundEnactedPreview`,
 * `BUND_BLOCKS_DE`).
 *
 * THE RULES OF A PREVIEW were the homepage's boxes and doors: the loading
 * words in the rows' place, a failure as a gap sentence, a true empty in
 * words; and the number in the heading's link („Alle 39 …") only once its
 * source answered, the number the linked list states for the same set, by
 * the function that list counts with (`anliegenOpenCount`, `euFensterView`,
 * `euEciListView`, `euUmsetzungRunningCount`). The homepage's tile of a
 * level states the same number by the same function (`fensterPreview`,
 * `bundOpenTotal`, `laenderOpenCountOf`) and waits as long for it
 * (`LEVEL_BUDGET_MS`), so the two cannot drift.
 *
 * A preview keeps its rows and its count only (`useLateFetch`'s
 * `transform`): of a source whose rows merge with another's, its own first
 * rows (`firstRowsOf`). So the page's payload carries no whole list, save
 * one: the open and the decided Initiativanträge, whose rows on `/bund`
 * depend on another request (`OpenAntraege`).
 *
 * All German copy of the three pages stands here; the names of pages come
 * from their registries (`LEVEL_PAGE_NAME_DE`, `EU_PAGE_TITLE_DE`), never
 * typed twice.
 *
 * Pure module: `tests/levelPages.test.ts`.
 */
import type {
  AnliegenListResponse,
  AntraegeResponse,
  AntragRow,
  ClosedOutcome,
  DashboardPayload,
  DashboardSecondRound,
  DashboardLaender,
  DraftsResponse,
  DraftSummary,
  EuBuergerinitiativenResponse,
  FederalLaw,
  FederalLawsOfPeriod,
  EuFensterResponse,
  EuUmsetzungResponse,
  LaenderResponse,
  LandCode,
  LandConsultation,
  LandSourceState,
  OpenVorlage,
  RisConsultation,
  RisConsultationsResponse,
} from '#shared/types'
import { bgblOrderKey } from '#shared/utils/citations'
import { antragRow, antragRowKey, compareRowsByFrist, compareRowsForStations, draftRows, isLandLaw, landRow, lawRow, meRow, risRow, vorlageRow, type DraftListRow } from '#shared/utils/draftOrder'
import { GAZETTE_NAME, draftStationLabel } from '#shared/utils/draftStations'
import { EU_MEMBER_STATE_NAME_DE, EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { countLabelDe, formatDateDe } from '#shared/utils/format'
import { type GapKind, gapDe, splitGap } from '#shared/utils/gaps'
import { gpWindow } from '#shared/utils/gp'
import { type UnreadLandState, unreadLaenderGaps } from '#shared/utils/draftList/notes'
import { LAND_CODES, LAND_NAME, laenderReadDe, landStationsReason, unansweredLandState } from '#shared/utils/laender'
import { LAND_LIST_GAP_DE } from '#shared/utils/laenderCoverage'
import { withoutNumberCounts } from '#shared/utils/landWithoutNumber'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LEVEL_SECTION_NAME_DE,
  type SiteLevel,
} from '#shared/utils/levelPaths'
import { motionRouteCitation } from '#shared/utils/motionPath'
import { WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import {
  ANLIEGEN_LIST_DE,
  anliegenOpenCount,
  anliegenRowView,
  anliegenRowsInView,
  filterAnliegenRows,
  sortAnliegenRows,
} from './anliegenView'
import { anliegenDoorAnswer, doorFailedDe, eciDoorAnswer, fensterDoorAnswer, type DoorAnswer } from './doors'
import {
  AFTER_MOVING_PARAM,
  ALL_ARTS,
  VON_KIND_PARAM,
  antraegeAtStations,
  antragGapNotes,
  COMMITTEE_MOTIONS_UNREAD,
  federalLawsOf,
  joinAntragLaws,
  lawsReachNoteDe,
  openVorlagenAtStations,
  viewAdmitsMinisterialentwurf,
  type ArtView,
  type HalfState,
} from './draftFilters'
import { viewOfDraft, viewOfRow, type EntryView } from './entryView'
import { afterMovingAsOfDay, afterMovingGapNotes } from './afterMoving'
import { EU_ECI_LIST_DE, euEciListView, sortEciRows, type EuEciRowView } from './euEciList'
import { EU_FENSTER_DE, euFensterView, sortFensterRows, type EuFensterRowView } from './euFenster'
import { EU_UMSETZUNG_DE, euUmsetzungRunningCount, euUmsetzungTabRows, euUmsetzungView, sortUmsetzungRows, type EuUmsetzungRowView } from './euUmsetzung'
import { listDe } from './geltendeFassung'
import { LAND_CHOICE_BUDGET_MS, landChoiceAnswerOf, type LandChoiceAnswer } from './landChoice'
import { blockStateLine, settledCount } from './lateBlocks'
import { LIST_STATE_DE, type ListBoxFailure, type ListBoxStatus } from './listState'
import { SECOND_ROUND_WINDOW } from './spine'
import { OPEN_TOPICS_ME_MISSING_DE, openTopicsOf, openTopicsSourcesMissingDe, openTopicsVorlagenUnreadDe, type OpenTopics, type TopicRow } from './topics'
import { wegeGroupHref } from './wege'

/** The rows a preview shows: the three that end next. */
export const LEVEL_PREVIEW_ROWS = 3

/**
 * How long the browser waits for each endpoint a level's page asks
 * (11.12.2026), in one place: the homepage's tile of a level asks the same
 * endpoints with the same budgets, so a tile never calls a source
 * unavailable that its level's page would still have waited for. Until
 * then the homepage gave the Länder 6 s and `/laender` 30 s.
 */
export const LEVEL_BUDGET_MS = {
  /* The EU: the portal, the register and the Cellar, 20 s each. */
  '/api/eu-recht/fenster': 20000,
  '/api/eu-recht/buergerinitiativen': 20000,
  '/api/eu-recht/umsetzung': 20000,
  /* The dashboard's open Ministerialentwürfe, its ranking and its period. */
  '/api/dashboard': 10000,
  /* The RIS corpus; warm it is milliseconds. */
  '/api/ris-drafts': 6000,
  /* The Ministerialentwürfe the server places at a Parliament station. */
  '/api/drafts': 10000,
  '/api/dashboard/zweite-runde': 10000,
  /* Up to a hundred records read on a cold cache, as the Anliegen. */
  '/api/antraege': 30000,
  /* Lists and records together, up to 20 s on the server's side. */
  '/api/anliegen': 30000,
  /* The end of the chain is half of what the monitor promises, and a cold
   * cache must not silence it. `/api/dashboard/enacted` gives `/laender`
   * its period, by `/bund`'s rule (any law of the running period keeps it,
   * `getRecentlyEnacted`); `/bund` reads its newest laws from the list's own sources
   * since 19.12.2026: `/api/drafts` at the Bundesgesetzblatt (the entry
   * above, keyed by path) and the laws no draft's row holds. */
  '/api/dashboard/enacted': 10000,
  '/api/bundesgesetze': 10000,
  '/api/dashboard/outcomes': 10000,
  /* A cached cut of the Länder's lists, 0.5 s warm. */
  '/api/dashboard/laender': 4000,
  /* The choice's budget, as on the Länder's lists: Salzburg's register
   * needs thirteen seconds cold. */
  '/api/laender': LAND_CHOICE_BUDGET_MS,
} as const

/**
 * The first rows of one source in the list's own order (`compareRowsByFrist`,
 * or a station tab's, `compareRowsForStations`, where the preview is of one),
 * as many as a preview shows: what a page keeps of a source whose rows it
 * merges with another's. The first rows of the merge are always among the
 * first rows of each part, since `Array.prototype.sort` is stable and the
 * parts keep their order in the merge; `tests/levelPages.test.ts` holds
 * the rows against those of the uncut sources.
 */
export function firstRowsOf<T>(
  items: readonly T[],
  row: (item: T) => DraftListRow,
  compare: (a: DraftListRow, b: DraftListRow) => number = compareRowsByFrist,
): T[] {
  return items
    .map((item) => ({ item, row: row(item) }))
    .sort((a, b) => compare(a.row, b.row))
    .slice(0, LEVEL_PREVIEW_ROWS)
    .map(({ item }) => item)
}

/* ------------------------------------------------------------------ */
/* The pages' own words                                                */
/* ------------------------------------------------------------------ */

export interface LevelPageDe {
  /**
   * The `<title>`: the level's word alone („Bund") says nothing in a
   * search result, so the title says whose lawmaking the page shows
   * (`docs/decisions/ui.md`, „A page's search title may differ from its
   * name"). The H1 is the header's word (`SITE_LEVEL_LABEL_DE`).
   */
  searchTitle: string
  /** The meta description: the lede, the page's own sentence. */
  description: string
  lede: string
  /** The level's group on `/wege`: the second line of the page's head, under the intro. */
  wegeLink: { label: string; href: string }
}

const EU_LEDE = `Viele Regeln beginnen in der EU: Manche gelten in ${EU_MEMBER_STATE_NAME_DE} unmittelbar, andere müssen Bund und Länder erst in eigenes Recht umsetzen. Mitreden kann man schon, bevor sie beschlossen sind.`
const BUND_LEDE = `Gesetze und Verordnungen, die in ganz ${EU_MEMBER_STATE_NAME_DE} gelten: was die Ministerien vorschlagen, was das Parlament daraus macht – und was Bürgerinnen und Bürger selbst an das Parlament herantragen.`
const LAENDER_LEDE = 'Jedes der neun Länder beschließt eigene Gesetze, im Landtag. Die meisten Entwürfe kommen von der Landesregierung und gehen vorher in Begutachtung. Der Monitor zeigt je Land, was gerade offen ist und was daraus wurde, soweit das Land es veröffentlicht und Programme es lesen dürfen.'

export const LEVEL_PAGES_DE: Readonly<Record<SiteLevel, LevelPageDe>> = {
  eu: {
    searchTitle: 'Gesetzgebung der EU',
    description: EU_LEDE,
    lede: EU_LEDE,
    wegeLink: { label: `So entsteht EU-Recht: ${WEGE_NAME_STEM_DE}`, href: wegeGroupHref('eu') },
  },
  bund: {
    searchTitle: 'Gesetzgebung des Bundes',
    description: BUND_LEDE,
    lede: BUND_LEDE,
    wegeLink: { label: `So entsteht ein Bundesgesetz: ${WEGE_NAME_STEM_DE}`, href: wegeGroupHref('bund') },
  },
  laender: {
    searchTitle: 'Gesetzgebung der Länder',
    description: LAENDER_LEDE,
    lede: LAENDER_LEDE,
    wegeLink: { label: `So entsteht ein Landesgesetz: ${WEGE_NAME_STEM_DE}`, href: wegeGroupHref('laender') },
  },
}

/** One block of a level's page: a list of the level, by its name, with its sentence and its way out. */
export interface LevelBlockDe {
  /** The heading's id, for the section's `aria-labelledby`. */
  id: string
  /** The list's name, from its registry. */
  heading: string
  /** The heading's link: the list, opened on the set the preview shows. */
  to: string
  /** What the link is „Alle …" of. */
  noun: string
  /** One sentence on what the list is. */
  note: string
  /** The loading line in the rows' place: the list's own. */
  loading: string
  /** What is shown, as the subject of the gap sentence after a failure (`doorFailedDe`). */
  subject: string
}

/** The open lists' filter: the running Begutachtungen, as the lists name them. */
const OPEN_BEGUTACHTUNG_QUERY = '?status=open&station=begutachtung'

/** Under the open drafts' words for none open, the Bund's and the Länder's. */
const OPEN_EMPTY_NEXT_DE = 'Neue Entwürfe erscheinen hier, sobald sie zur Begutachtung aufliegen.'

/**
 * What the link of „Zuletzt Gesetz geworden" is „Alle …" of: the list's tab
 * it opens, by its name (`GAZETTE_NAME`). The Bund's are laws since
 * 19.12.2026, as the block's rows (`bundEnactedPreview`); the Länder's
 * block still shows drafts.
 */
const ENACTED_NOUN_DE = { bund: `Gesetze im ${GAZETTE_NAME.bund}`, land: `Entwürfe im ${GAZETTE_NAME.land}` } as const

/**
 * The link to the whole list: „Alle Entwürfe". In the level page's head
 * (11.12.2026), above the way to `/wege`: it spans every block of the
 * page, open and closed. The list's short name, as under a level's
 * heading (`LEVEL_SECTION_NAME_DE`): the H1 „Bund" or „Länder" stands
 * right above, and „Alle 15 offenen Entwürfe" further down already says
 * what sets the open ones apart. Until 11.12.2026 „Alle Entwürfe des
 * Bundes, auch abgeschlossene".
 */
function allDraftsDe(path: typeof BUND_DRAFTS_PATH | typeof LAENDER_DRAFTS_PATH): { label: string; href: string } {
  return { label: `Alle ${LEVEL_SECTION_NAME_DE[path]}`, href: path }
}

/**
 * The EU's three blocks, in the page's order (11.12.2026, as `/bund`):
 * where a reader can take part first, named by what the reader does —
 * „Rückmeldung geben" (the Commission's open windows; the portal's own
 * word, since „Stellung nehmen" names the Austrian procedures on this
 * site) and „Anliegen unterstützen" (the Citizens' Initiatives in
 * collection) —, then the follow-up, „EU-Recht in Österreich", named as
 * the page it leads to. Until then the follow-up stood first and the other
 * two by their lists' names, „Vorhaben" and „Anliegen". The page and the
 * homepage find a block by its id, never by its place.
 */
export const EU_BLOCKS_DE: readonly LevelBlockDe[] = [
  {
    id: 'eu-vorhaben',
    heading: 'Rückmeldung geben',
    to: EU_VORHABEN_PATH,
    noun: 'offenen Fristen',
    note: 'Bevor die EU-Kommission einen Rechtsakt vorschlägt oder erlässt, nimmt sie Rückmeldungen entgegen – von jeder und jedem, im Portal „Ihre Meinung zählt“. Hier stehen die Vorhaben mit offener Frist.',
    loading: EU_FENSTER_DE.loading,
    subject: 'Die offenen Fristen der Kommission',
  },
  {
    id: 'eu-anliegen',
    heading: 'Anliegen unterstützen',
    to: EU_ANLIEGEN_PATH,
    noun: 'Initiativen in der Sammlung',
    note: 'Europäische Bürgerinitiativen kommen aus der Bevölkerung. Wer eine unterstützt, hilft ihr über die nötige Zahl an Unterschriften; dann muss die Kommission antworten.',
    loading: EU_ECI_LIST_DE.loading,
    subject: 'Die Initiativen in der Sammlung',
  },
  {
    id: 'eu-recht',
    heading: EU_PAGE_TITLE_DE,
    to: EU_COUNTRY_PATH,
    noun: 'Richtlinien mit laufender Frist',
    note: 'Eine Richtlinie der EU gilt nicht von selbst: Bund oder Länder müssen sie bis zu einer Frist in eigenes Recht umsetzen. Hier steht, welche Richtlinien anstehen und welche Entwürfe EU-Recht bereits umsetzen.',
    loading: EU_UMSETZUNG_DE.loading,
    subject: EU_UMSETZUNG_DE.runningSubject,
  },
]

/** One of the EU's blocks by its id. */
export function euBlockDe(id: 'eu-vorhaben' | 'eu-anliegen' | 'eu-recht'): LevelBlockDe {
  return EU_BLOCKS_DE.find((b) => b.id === id)!
}

/**
 * The list `/bund`'s block „Offene Anträge" links (18.12.2026, maintainer's
 * decision): under „Stellungnahme möglich" „Eingebracht von" Klubs and
 * Ausschüsse, no Klub set. Pairs in the address's order, `wer` repeated.
 */
export const MOTIONS_QUERY: readonly [string, string][] = [['status', 'open'], [VON_KIND_PARAM, 'klubs'], [VON_KIND_PARAM, 'ausschuesse']]

/** The view that list applies: the kinds it ticks. */
const MOTIONS_VIEW: ArtView = { ...ALL_ARTS, weg: ['klubs', 'ausschuesse'] }

/**
 * The view of each Parliament tab's preview (18.12.2026): „Parlament"
 * narrowed to „Eingebracht von: Ministerien", so it shows the Vorlagen the
 * Nationalrat has already debated and leaves the motions to „Offene
 * Anträge" — the two boxes held the same three Anträge before.
 */
export const PARLAMENT_TAB_VIEW: Record<'rv' | 'parlament', ArtView> = {
  rv: ALL_ARTS,
  parlament: { ...ALL_ARTS, weg: ['ministerien'] },
}

/**
 * The Bund's blocks, in the page's order: „Stellung nehmen" with its three
 * stations (the open drafts in Begutachtung, then the list's two
 * Parliament tabs) and „Offene Anträge", „Anliegen unterstützen",
 * „Zuletzt Gesetz geworden" (every new law, 19.12.2026), and „Was aus den
 * Entwürfen wurde" with the drafts with the most Stellungnahmen. Where a
 * reader can take part comes first; what changes after every plenary week
 * stands above what spans the whole period.
 */
export const BUND_BLOCKS_DE = {
  /**
   * „Stellung nehmen" (11.12.2026, maintainer's decision): one block for
   * one thing a reader does, its stations as sub-headings in the order a
   * law goes, each named as the list's tab it opens. Until then „Entwürfe"
   * and „Stellung nehmen im Parlament" stood as two blocks. Not „Mitreden":
   * it would take in the Anliegen, a way of their own that starts with the
   * public (`/wege`), and clash with „Wo am meisten mitgeredet wurde". The
   * Anliegen follow as their own block. The note says where a Stellungnahme
   * in Parliament goes, never what it achieves (`docs/decisions/framing.md`,
   * „Copy about statements on a Regierungsvorlage"), and how long it is
   * possible (`SECOND_ROUND_WINDOW`).
   */
  stellung: {
    id: 'bund-stellung-nehmen',
    heading: 'Stellung nehmen',
    /**
     * The block's set uncut (11.12.2026): the list's tab „Alle" under
     * „Stellungnahme möglich", every station at once, which none of the
     * three stations' links opens. Named by the filter's own words; no
     * number, the list's count line splits the set by kind.
     */
    to: `${BUND_DRAFTS_PATH}?status=open`,
    noun: 'mit „Stellungnahme möglich“',
    note: `Zu einem Entwurf kann man zuerst in der Begutachtung Stellung nehmen, zu einem Gesetz danach auch im Parlament. Dort gehen freigegebene Stellungnahmen an die parlamentarischen Klubs. ${SECOND_ROUND_WINDOW}`,
  },
  /** The first station of „Stellung nehmen": the open drafts in Begutachtung. */
  drafts: {
    id: 'bund-entwuerfe',
    heading: draftStationLabel('begutachtung', 'bund'),
    // The list opened on the running Begutachtungen: the set the number counts.
    to: `${BUND_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`,
    noun: 'offenen Entwürfe',
    note: 'Ein Ministerium schlägt ein Gesetz oder eine Verordnung vor. Während der Begutachtung kann jede und jeder dazu Stellung nehmen. Der Monitor zeigt, was danach aus dem Entwurf wird: Regierungsvorlage, Beschluss, Gesetzblatt.',
    loading: 'Offene Entwürfe werden geladen …',
    subject: 'Die offenen Entwürfe',
    /** Every half answered and none open. */
    empty: 'Derzeit ist beim Bund keine Begutachtung offen',
    emptyNext: OPEN_EMPTY_NEXT_DE,
    all: allDraftsDe(BUND_DRAFTS_PATH),
    /**
     * The RIS half failed, under the heading as on the homepage: the gap
     * sentence's object, the way to ask again (the list's Verordnungen)
     * and the way to the RIS itself.
     */
    risGap: {
      object: 'die Verordnungsentwürfe aus dem RIS',
      retry: { label: 'noch einmal versuchen', href: `${BUND_DRAFTS_PATH}?norm=verordnung&status=open` },
      lookUp: 'im RIS nachsehen',
    },
  },
  /**
   * The Parliament's two stations of „Stellung nehmen" (11.12.2026): two
   * lists, one per tab of the Bund's list under „Stellungnahme möglich",
   * each its tab's first
   * rows in the list's own order (`parlamentTabPreview`), with the link to
   * that tab alone; the strip selects one station at most, so no link names
   * both (`docs/decisions/lists.md`). Until then one door row, „Derzeit
   * möglich", leading to „Parlament" alone (118 rows on 11.12.2026, 107 of
   * them Initiativanträge), while the 34 under „Regierungsvorlage" stood
   * behind the list's pointer to the other tab. No number in
   * either link: the list's count line splits the set by kind
   * (`draftCountLineDe`). Since 18.12.2026 „Parlament" is narrowed to the
   * route „Regierungsvorlage" (`PARLAMENT_TAB_VIEW`): its three rows were
   * the same Anträge „Offene Anträge" shows below.
   */
  parlament: {
    loading: 'Vorlagen werden geladen …',
    subject: 'Die Vorlagen, zu denen Stellung genommen werden kann,',
    /** Every source of the tab answered, none open and no gap. */
    empty: 'Derzeit ist hier keine Stellungnahme möglich.',
    /** A source that failed while the others brought rows, after the lead word. */
    failedObject: {
      me: 'die Ministerialentwürfe.',
      vorlagen: 'die Vorlagen ohne Ministerialentwurf.',
    },
    tabs: {
      rv: {
        id: 'bund-parlament-rv',
        heading: draftStationLabel('rv', 'bund'),
        note: 'Vorlagen der Regierung, die der Nationalrat noch berät.',
        to: `${BUND_DRAFTS_PATH}?status=open&station=rv`,
        noun: `unter „${draftStationLabel('rv', 'bund')}“`,
      },
      parlament: {
        id: 'bund-parlament-parlament',
        heading: draftStationLabel('parlament', 'bund'),
        note: 'Vorlagen, die der Nationalrat schon im Plenum behandelt hat.',
        to: `${BUND_DRAFTS_PATH}?status=open&station=parlament&${VON_KIND_PARAM}=ministerien`,
        noun: `Vorlagen unter „${draftStationLabel('parlament', 'bund')}“`,
      },
    },
  },
  /**
   * „Offene Anträge" (maintainer's decision 18.12.2026; `openMotionsPreview`):
   * every open Initiativantrag and every open committee's motion, where a
   * text can still be filed on in Parliament. It names no government and
   * selects by none: picking parties by who governs is what `framing.md`
   * rules out, and it needed a hand-kept table of governments (17.12.2026
   * to 18.12.2026: „Offene Anträge von NEOS, ÖVP und SPÖ und der
   * Ausschüsse"). Its link opens the Bund's list with the same choice
   * (`MOTIONS_QUERY`); no number, as the Parliament stations' links.
   */
  motions: {
    id: 'bund-offene-antraege',
    heading: 'Offene Anträge',
    note: 'Initiativanträge und Anträge der Ausschüsse, zu denen jetzt eine Stellungnahme möglich ist. Zu einem Antrag gibt es keine Begutachtung, außer der Text war vorher schon als Entwurf in Begutachtung oder der Ausschuss hat selbst um Stellungnahmen gebeten.',
    to: `${BUND_DRAFTS_PATH}?${new URLSearchParams(MOTIONS_QUERY as [string, string][]).toString()}`,
    noun: 'offenen Anträge',
    loading: 'Anträge werden geladen …',
    subject: 'Die offenen Anträge',
    empty: 'Derzeit ist zu keinem dieser Anträge eine Stellungnahme möglich.',
    failedObject: {
      vorlagen: 'die Anträge der Ausschüsse.',
      antraege: 'die Initiativanträge.',
      drafts: 'die Ministerialentwürfe, deren Text ein Antrag trägt.',
    },
  },
  /**
   * The Anliegen an den Bund, named by what a reader does there (11.12.2026),
   * as „Stellung nehmen" beside it; the link names the list („Alle 40
   * offenen Anliegen"), which keeps its name „Anliegen" (`LEVEL_SECTION_NAME_DE`).
   */
  anliegen: {
    id: 'bund-anliegen',
    heading: 'Anliegen unterstützen',
    // The list opens on the open ones of the running period („Nur offene").
    to: BUND_ANLIEGEN_PATH,
    noun: 'offenen Anliegen',
    note: 'Petitionen, Bürgerinitiativen und Volksbegehren kommen aus der Bevölkerung, nicht von der Regierung. Petitionen und Bürgerinitiativen kann man unterstützen oder zu ihnen Stellung nehmen, solange der Nationalrat sie behandelt; zu einem Volksbegehren ist dann eine Stellungnahme möglich.',
    loading: ANLIEGEN_LIST_DE.loading,
    subject: 'Die offenen Anliegen',
    columns: ANLIEGEN_LIST_DE.columns,
  },
  /*
   * „Was aus den Entwürfen wurde" (11.12. to 19.12.2026) is gone: it held
   * „Wo am meisten mitgeredet wurde" and „Zuletzt Gesetz geworden", and once
   * the second holds laws without a draft too and stands on its own, a
   * heading over the one list left was decoration (`docs/decisions/ui.md`).
   */
  /**
   * „Zuletzt Gesetz geworden" (19.12.2026, maintainer's decision): every
   * new Bund law, whichever way it came, the first rows of the Bund's list
   * under „Bundesgesetzblatt" and „Gesetze" (`bundEnactedPreview`). Until
   * then only the Ministerialentwürfe whose law was promulgated
   * (`/api/dashboard/enacted`), under „Was aus den Entwürfen wurde": every
   * law without a draft was missing. The heading's link carries no number:
   * the block shows the newest, and a number would be that of all of them
   * (`bundEnactedHref`, `bundEnactedLineDe`).
   */
  enacted: {
    id: 'bund-kundgemacht',
    heading: 'Zuletzt Gesetz geworden',
    noun: ENACTED_NOUN_DE.bund,
    loading: 'Gesetze werden geladen …',
    /** After the lead word, where every source failed. */
    failedObject: 'die Gesetze im Bundesgesetzblatt.',
    /** After the lead word, a source that failed while the others brought rows. */
    failedSource: {
      drafts: 'die Ministerialentwürfe, die Gesetz wurden.',
      laws: 'die Gesetze des Bundes ohne Entwurf.',
      antraege: 'die Initiativanträge.',
    },
    /**
     * The motions the Nationalrat decided whose law is not promulgated yet
     * (`bundDecidedRows`): the Initiativanträge, and since 22.12.2026 the
     * committee's motions; under the rows, the three last moved. Its link,
     * as the Parliament stations' (19.12.2026, maintainer: a sentence
     * naming the total and the tab was over-explaining): the list's tab
     * where every one stands, among the open, rejected and withdrawn, so no
     * number, since no view holds this set alone.
     */
    decided: {
      id: 'bund-beschlossen',
      heading: 'Im Nationalrat beschlossen, noch nicht kundgemacht',
      to: `${BUND_DRAFTS_PATH}?station=parlament&${VON_KIND_PARAM}=klubs&${VON_KIND_PARAM}=ausschuesse`,
      noun: `Anträge unter „${draftStationLabel('parlament', 'bund')}“`,
      /**
       * A second way out under the rows (maintainer, 20.12.2026): the list
       * under „Gesetzestext seit der Einbringung: mit neuen Bestimmungen",
       * every Antrag of the period whose law text gained units after it was
       * moved, decided or promulgated. A set of its own, wider than the
       * block's, so a link under the rows and not the heading's
       * (`ListHeader`: one link, the block's own list), and no number. The
       * select's words, never „Trägerrakete" (`lists.md`).
       */
      newProvisions: {
        to: `${BUND_DRAFTS_PATH}?${VON_KIND_PARAM}=klubs&${VON_KIND_PARAM}=ausschuesse&${AFTER_MOVING_PARAM}=neu`,
        label: 'Anträge, deren Gesetzestext seit der Einbringung neue Bestimmungen bekam',
      },
    },
  },
  /**
   * „Wo am meisten mitgeredet wurde": the period's drafts by Stellungnahmen,
   * each with what became of it. Ordered by participation, never by
   * outcome; the number is the period's Ministerialentwürfe behind the link
   * (`rankedHref`, `rankedLineDe`). Left out only where the answer came
   * and the period has no rows to rank; while it is on its way or failed,
   * the box says so (`rankedBoxState`).
   */
  ranked: {
    id: 'bund-mitgeredet',
    heading: 'Wo am meisten mitgeredet wurde',
    noun: 'Ministerialentwürfe',
    /** The rows come with the dashboard's answer: its wait, in the rows' place (`rankedBoxState`). */
    loading: 'Entwürfe mit den meisten Stellungnahmen werden geladen …',
    /** The dashboard's answer failed, as the subject of the gap sentence (`doorFailedDe`). */
    subject: 'Die Entwürfe mit den meisten Stellungnahmen',
    /** The outcomes on their way, in the box's head (`blockStateLine`). */
    outcomesSubject: 'Was aus den Entwürfen wurde,',
    /** The outcomes failed: a gap sentence's object, as every failure in a box's head. */
    outcomesGap: 'was aus den Entwürfen wurde.',
  },
} as const

/**
 * The Länder's two blocks: the open drafts of all nine and the newest laws.
 * The choice „Land" and the whole list stand in the page's head
 * (`LandChoiceLinks`, `drafts.all`).
 */
export const LAENDER_BLOCKS_DE = {
  /**
   * „Stellung nehmen" (11.12.2026, as on `/bund`): named by what a reader
   * does. One list, no station under it: at the Länder a Stellungnahme is
   * possible in the Begutachtung only (the list's „Regierungsvorlage" and
   * „Landtag" under „Stellungnahme möglich" held no row that day), and a
   * group heading over one list would be decoration.
   */
  drafts: {
    id: 'laender-entwuerfe',
    heading: 'Stellung nehmen',
    to: `${LAENDER_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`,
    noun: 'offenen Entwürfe',
    note: `Was gerade in ${laenderReadDe('dat')} in Begutachtung ist – die nächste Frist zuerst.`,
    loading: 'Offene Entwürfe der Länder werden geladen …',
    subject: 'Die offenen Entwürfe der Länder',
    emptyNext: OPEN_EMPTY_NEXT_DE,
    all: allDraftsDe(LAENDER_DRAFTS_PATH),
  },
  /**
   * „Zuletzt Gesetz geworden" of the Länder: the Bund's heading, the page
   * says whose. Its sentence, link and empty words: `laenderEnactedLineDe`,
   * `laenderEnactedHref`, `laenderEnactedEmptyDe`.
   */
  enacted: {
    id: 'laender-kundgemacht',
    heading: 'Zuletzt Gesetz geworden',
    noun: ENACTED_NOUN_DE.land,
    loading: 'Kundmachungen der Länder werden geladen …',
    /** What `LaenderFailedNote` names as not read. */
    what: 'Kundmachungen',
  },
} as const

/* ------------------------------------------------------------------ */
/* A preview: its rows and its count                                   */
/* ------------------------------------------------------------------ */

/**
 * What a block keeps of its list's answer: the first rows, the number the
 * list states for the set, the words for none open, and the gap sentences
 * the list shows beside the same count. `unread`: the answer came and says
 * the source could not be read, a failure, never a zero.
 */
export type LevelPreview<Row> =
  | { rows: Row[]; total: number; empty: string | null; notes: string[] }
  | 'unread'

function previewOf<Row>(answer: DoorAnswer, all: readonly Row[], total: number): LevelPreview<Row> {
  if (answer === 'unread') return 'unread'
  return {
    rows: all.slice(0, LEVEL_PREVIEW_ROWS),
    total,
    // The door's words for none, „Derzeit kein Anliegen offen"; null while
    // a gap forbids the claim (the notes then say why).
    empty: total ? null : answer.text,
    notes: answer.notes,
  }
}

/**
 * The open Anliegen an den Bund, in the list's own default order
 * („Stand", newest step first) and with „Nur offene", as the list opens;
 * the count is the list's „N offen" (`anliegenOpenCount`).
 */
export function anliegenPreview(r: AnliegenListResponse): LevelPreview<EntryView> {
  const open = filterAnliegenRows(sortAnliegenRows(anliegenRowsInView(r, 'alle')), 'alle', true)
  return previewOf(anliegenDoorAnswer(r), open.map(anliegenRowView), anliegenOpenCount(r).open)
}

/*
 * THE EU'S PREVIEWS KEEP THE LISTS' OWN ROWS (11.12.2026): each row as its
 * list draws it, under the list's column header (`EuFensterRows`,
 * `EuUmsetzungRows`, `EuEciRows`), as the Bund's and the Länder's previews
 * show the first rows of their `EntryList`. Until then the search's short
 * rows (`SearchHit`), without a header: a preview then looked unlike the
 * list one click later.
 */

/** The Commission's open windows, the soonest to close first: the list's tab „Alle" as it opens. */
export function fensterPreview(r: EuFensterResponse): LevelPreview<EuFensterRowView> {
  const view = euFensterView(r)
  return previewOf(fensterDoorAnswer(r), sortFensterRows(view.tabs?.alle ?? [], 'ende', false), view.counts.alle)
}

/** The Citizens' Initiatives in collection, in the list's order (the soonest to end first). */
export function eciPreview(r: EuBuergerinitiativenResponse): LevelPreview<EuEciRowView> {
  const view = euEciListView(r)
  return previewOf(eciDoorAnswer(r), sortEciRows(view.rows ?? [], 'ende', false), view.rows?.length ?? 0)
}

/**
 * The directives whose deadline ends next, as „EU-Recht in Österreich"
 * opens its list: tab „Frist läuft", the Commission's own directives
 * behind their chip, the next deadline first; the count is the one the
 * list states (`euUmsetzungRunningCount`). A Cellar that did not answer is
 * a failure, never a zero.
 */
export function umsetzungPreview(r: EuUmsetzungResponse, today: string): LevelPreview<EuUmsetzungRowView> {
  const view = euUmsetzungView(r, today)
  const total = euUmsetzungRunningCount(view)
  const rows = euUmsetzungTabRows(view, 'laufend', false)
  if (total === null || rows === null) return 'unread'
  return previewOf({ text: total ? EU_UMSETZUNG_DE.running(total) : EU_UMSETZUNG_DE.runningNone, notes: [], open: false }, sortUmsetzungRows(rows, 'frist', 'laufend', false), total)
}

/**
 * A preview's box before it has rows (`ListBoxState`): the list's loading
 * line while the answer is on its way (the server's missed deadline
 * included, `halfState`), the gap sentence after a failure or an unread
 * source; null once there is an answer, rows or the words for none.
 */
export function previewBoxState(state: HalfState, preview: LevelPreview<unknown> | null | undefined, block: Pick<LevelBlockDe, 'loading' | 'subject'>): ListBoxStatus {
  if (state === 'failed' || preview === 'unread') return { failed: { text: doorFailedDe(block) } }
  if (state !== 'ready' || !preview) return { loading: block.loading }
  return null
}

/**
 * A preview without its rows: what the homepage keeps of the same answer
 * (`transform`), so its tile states the number the level's heading states,
 * by the same function, and its payload carries no list.
 */
export type LevelCount = { total: number; empty: string | null; notes: string[] } | 'unread'

export function levelCountOf(preview: LevelPreview<unknown>): LevelCount {
  return preview === 'unread' ? 'unread' : { total: preview.total, empty: preview.empty, notes: preview.notes }
}

/** The number in the heading's link: only once the source answered and could be read. */
export function previewTotal(state: HalfState, preview: LevelPreview<unknown> | null | undefined): number | undefined {
  return state === 'ready' && preview && preview !== 'unread' ? preview.total : undefined
}

/* ------------------------------------------------------------------ */
/* The Bund's open drafts                                              */
/* ------------------------------------------------------------------ */

/**
 * The Bund's open box before it has rows, as the homepage's (`openState`):
 * the Ministerialentwürfe carry the list, so their wait and their failure
 * stand in the rows' place; then, with none of them open, the RIS half on
 * its way. Both halves are late on this page (`useLateFetch`), where the
 * homepage awaits the first.
 *
 * None of them open and the RIS half failed: its gap sentence takes the
 * rows' place, with the way to ask again. It is why the box may not say
 * „keine offen"; until 10.12.2026 the sentence stood above a box that was
 * drawn empty. Beside rows that stand, the same gap is said in the box's
 * head, by the page.
 */
export function bundOpenBoxState(ministerial: HalfState, ris: HalfState, rows: number): ListBoxStatus {
  if (ministerial === 'loading') return { loading: BUND_BLOCKS_DE.drafts.loading }
  if (ministerial === 'failed') return { failed: { text: doorFailedDe(BUND_BLOCKS_DE.drafts) } }
  if (rows) return null
  if (ris === 'loading') return { loading: BUND_BLOCKS_DE.drafts.loading }
  return ris === 'failed' ? { failed: { text: BUND_RIS_GAP_DE } } : null
}

/**
 * The number of the Bund's open drafts: the Ministerialentwürfe and the
 * RIS Verordnungsentwürfe, the rows the box is cut from (`draftRows` holds
 * one row per item of either half). Only once the Ministerialentwürfe
 * answered, and not while the RIS half is on its way (`settledCount`); a
 * failed RIS half does not hold it back, its gap is said beside it. The
 * heading's link on `/bund` and the homepage's row state this one number.
 */
export function bundOpenTotal(ministerial: HalfState, ris: HalfState, ministerialOpen: number, risOpen: number): number | undefined {
  return ministerial === 'ready' ? settledCount(ministerialOpen + (ris === 'ready' ? risOpen : 0), [ris]) : undefined
}

/** A source of the Bund's open box as `/bund` keeps it: its first rows (`firstRowsOf`) and how many it holds. */
export interface OpenPreview<T> { first: T[]; count: number }

/**
 * What `/bund` keeps of `/api/dashboard`: the running period, the open
 * Ministerialentwürfe's first rows and their number, every one of them as
 * a topic row with the Anträge their rows name (`MeTopics`, 15.12.2026),
 * and the ranking's rows shown.
 */
export interface BundDashboardPreview {
  gp: string
  open: OpenPreview<DraftSummary>
  topics: MeTopics
  ranked: DashboardPayload['ranked']
}

/**
 * Ministerialentwürfe as the topics on `/bund` keep them (15.12.2026): a
 * topic row each (`TopicRow`, keyed by period and number, so a draft open
 * at two stations counts once), whether the map that carries their topics
 * was at hand, and the Anträge their rows name, which the list does not
 * show twice (`antraegeAtStations`).
 */
export interface MeTopics {
  available: boolean
  rows: TopicRow[]
  named: string[]
}

function meTopicsOf(items: readonly DraftSummary[], available: boolean): MeTopics {
  return {
    available,
    rows: items.map((d) => ({ key: `me-${d.gp}-${d.inr}`, ...(d.topics ? { topics: d.topics } : {}) })),
    named: items.map(motionRouteCitation).filter((c): c is string => c !== null),
  }
}

export function bundDashboardPreviewOf(r: Pick<DashboardPayload, 'gp' | 'open' | 'topicsAvailable' | 'ranked'>): BundDashboardPreview {
  return {
    gp: r.gp,
    open: { first: firstRowsOf(r.open, meRow), count: r.open.length },
    topics: meTopicsOf(r.open, r.topicsAvailable),
    ranked: { ...r.ranked, items: r.ranked.items.slice(0, LEVEL_PREVIEW_ROWS) },
  }
}

/** What `/bund` keeps of the RIS half: its first rows and how many are open. */
export function risPreviewOf(r: Pick<RisConsultationsResponse, 'items'>): OpenPreview<RisConsultation> {
  return { first: firstRowsOf(r.items, risRow), count: r.items.length }
}

/** The RIS half failed, as a row's note says it: the gap sentence of the box's head, without its links. */
export const BUND_RIS_GAP_DE = gapDe('unavailable', `${BUND_BLOCKS_DE.drafts.risGap.object}.`)

/* ------------------------------------------------------------------ */
/* Stellung nehmen: the Parliament's two stations                      */
/* ------------------------------------------------------------------ */

/** The two tabs of the Bund's list a Stellungnahme in Parliament stands under. */
export type ParlamentTab = keyof typeof BUND_BLOCKS_DE.parlament.tabs

/**
 * What `/bund` keeps of the Ministerialentwürfe the server placed at a tab
 * (`/api/drafts?status=open&station=…`): their first rows, and the
 * motions the rows of all of them name (`motionRouteCitation`, 2/ME →
 * 416/A; a committee's motion too since 22.12.2026), which the tab does
 * not list twice.
 */
export interface MeAtTab {
  items: DraftSummary[]
  topics: MeTopics
  /**
   * Every draft at the tab whose row names a motion as its route, an
   * Initiativantrag or a committee's (`antragRouteCitation`,
   * `committeeRouteCitation`), uncut: under those routes the draft's row
   * stands for that motion, so „Offene Anträge" takes it (18.12.2026,
   * `openMotionsPreview`).
   */
  motionRoute: DraftSummary[]
}

/** A tab's drafts: the first rows under the tab's view (`PARLAMENT_TAB_VIEW`) in the tab's order, the topics of all. */
export function meAtTabOf(r: Pick<DraftsResponse, 'items' | 'topicsAvailable'>, view: ArtView = ALL_ARTS, tab?: ParlamentTab): MeAtTab {
  return {
    items: firstRowsOf(r.items.filter((d) => viewAdmitsMinisterialentwurf(view, d)), meRow, tab ? compareRowsForStations([tab]) : undefined),
    topics: meTopicsOf(r.items, r.topicsAvailable),
    motionRoute: r.items.filter((d) => viewAdmitsMinisterialentwurf(MOTIONS_VIEW, d)),
  }
}

/**
 * What `/bund` keeps of the Vorlagen open for a Stellungnahme: per tab the
 * first rows of those standing there (`openVorlagenAtStations` under
 * „Alle Arten"), and how many could not be read.
 */
export interface VorlagenAtTabs {
  tabs: Record<ParlamentTab, OpenVorlage[]>
  unread: number
  topicRows: TopicRow[]
  /** Every open committee's motion, uncut: the rows of „Offene Anträge …" (`openMotionsPreview`, 17.12.2026). */
  committees: OpenVorlage[]
}

export function vorlagenAtTabsOf(r: Pick<DashboardSecondRound, 'items' | 'unread'>): VorlagenAtTabs {
  const at = (tab: ParlamentTab) => firstRowsOf(openVorlagenAtStations(r.items, [tab], PARLAMENT_TAB_VIEW[tab]), vorlageRow, compareRowsForStations([tab]))
  return {
    tabs: { rv: at('rv'), parlament: at('parlament') },
    unread: r.unread,
    // Every row under „Alle Arten", at either station (15.12.2026): the topics' set.
    topicRows: openVorlagenAtStations(r.items, [], ALL_ARTS).map((v) => ({ key: `rv-${v.citation}`, ...(v.topics ? { topics: v.topics } : {}) })),
    committees: openVorlagenAtStations(r.items, [], MOTIONS_VIEW),
  }
}

/**
 * What `/bund` keeps of `/api/antraege`: the open Initiativanträge and the
 * list's notes on them (`antragGapNotes`); a committee's motion is never
 * open here, the second round holds it. Not cut to the first rows: which of
 * them the tab lists depends on the Ministerialentwürfe beside them
 * (`MeTopics.named`), another request, which may answer later.
 *
 * Since 19.12.2026 also what „Zuletzt Gesetz geworden" reads of the same
 * answer, so `/api/antraege` is asked once: the promulgated ones, the
 * newest Kundmachungen first and cut with a margin (`ENACTED_KEPT`), whose
 * rows stand for their laws; every decided one, the rows under „Im
 * Nationalrat beschlossen, noch nicht kundgemacht"; and whether their
 * Kundmachungen could be read (`bgblUnread`).
 */
export interface OpenAntraege {
  gp: string
  items: AntragRow[]
  notes: string[]
  promulgated: AntragRow[]
  decided: AntragRow[]
  bgblUnread: boolean
  /** The period's item list was not read: the decided committee's motions are missing (`bundDecidedRows`). */
  committeeMotionsUnread: boolean
  /** The day of the count behind the decided rows' line (`afterMovingMeasured`), for its credit. */
  afterMovingMeasured: string | null
}

export function openAntraegeOf(r: AntraegeResponse): OpenAntraege {
  return {
    gp: r.gp,
    items: r.items.filter((a) => a.state === 'open'),
    /* „Offene Anträge" holds the open Initiativanträge of this answer; an
     * open committee's motion is the second round's row, with its notes. */
    notes: antragGapNotes(r, ['initiativantrag']),
    committeeMotionsUnread: !!r.committeeMotionsUnread,
    promulgated: newestInGazette(r.items.filter((a) => a.state === 'promulgated'), (a) => a.bgbl?.number, ENACTED_KEPT),
    decided: r.items.filter((a) => a.state === 'decided'),
    bgblUnread: !!r.bgblUnread,
    afterMovingMeasured: r.afterMovingMeasured ?? null,
  }
}

/** One source of `/bund`, as the page holds it: its state and what the transform kept. */
export interface PageSource<T> { state: HalfState; data: T | null }

/**
 * The sources a tab's rows come from, as the Bund's list reads them under
 * „Stellungnahme möglich" and „Alle Arten", each as `/bund` keeps it: the
 * Ministerialentwürfe the server placed at the tab and the Vorlagen open
 * for a Stellungnahme. The Initiativanträge are „Offene Anträge"'s
 * (18.12.2026).
 */
export interface ParlamentSources {
  me: PageSource<MeAtTab>
  vorlagen: PageSource<VorlagenAtTabs>
}

/**
 * One tab's preview: its rows, the gap sentences beside them, and the words
 * for none. `box` is the rows' place while a source is on its way, or when
 * every source that answered brought none and one failed.
 */
export interface ParlamentTabPreview {
  box: ListBoxStatus
  rows: EntryView[]
  notes: string[]
  empty: string | null
}

/** What the topics on `/bund` show: nothing while a source is on its way, else the counts and what they lack. */
export type StellungTopics =
  | { status: 'loading' }
  | { status: 'ready'; topics: OpenTopics; gaps: string[] }

/** What a source that failed is called in the topics' gap sentence. */
const TOPIC_PART_DE = {
  begutachtung: 'die Ministerialentwürfe in Begutachtung',
  meParlament: 'die Ministerialentwürfe im Parlament',
  vorlagen: 'die Vorlagen',
  antraege: 'die Initiativanträge',
} as const

/**
 * The topics of everything open for a Stellungnahme on `/bund`
 * (15.12.2026), over the rows the Bund's list shows under „Stellungnahme
 * möglich" and „Alle": the open Ministerialentwürfe at every station (the
 * Begutachtung's from `/api/dashboard`, the two Parliament stations' from
 * `/api/drafts`, one row per draft), the open Vorlagen without a draft
 * (`openVorlagenAtStations` under „Alle Arten") and the open
 * Initiativanträge no draft's row names (`antraegeAtStations`'s rule).
 *
 * Nothing while a source is on its way: a chip's number would grow under
 * the reader's eyes. A source that failed, or Ministerialentwürfe whose
 * topics were not at hand, are left out of the numbers, and one gap
 * sentence names each, so a number too low is never read as the whole.
 */
export function stellungTopicsOf(s: {
  begutachtung: PageSource<MeTopics>
  meRv: PageSource<MeTopics>
  meParlament: PageSource<MeTopics>
  vorlagen: PageSource<VorlagenAtTabs>
  antraege: PageSource<OpenAntraege>
}): StellungTopics {
  const parts = [s.begutachtung, s.meRv, s.meParlament, s.vorlagen, s.antraege]
  if (parts.some((p) => p.state === 'loading' || p.state === 'off')) return { status: 'loading' }
  const me = [s.begutachtung, s.meRv, s.meParlament].map((p) => (p.state === 'ready' ? p.data : null))
  const named = new Set(me.flatMap((m) => m?.named ?? []))
  const vorlagen = s.vorlagen.state === 'ready' ? s.vorlagen.data : null
  const rows: TopicRow[] = [
    ...me.flatMap((m) => (m?.available ? m.rows : [])),
    ...(vorlagen?.topicRows ?? []),
    ...(s.antraege.state === 'ready' ? s.antraege.data?.items ?? [] : [])
      .filter((a) => !named.has(a.citation))
      .map((a) => ({ key: `a-${a.citation}`, ...(a.topics ? { topics: a.topics } : {}) })),
  ]
  const missing = [
    ...(s.begutachtung.state === 'failed' ? [TOPIC_PART_DE.begutachtung] : []),
    ...(s.meRv.state === 'failed' || s.meParlament.state === 'failed' ? [TOPIC_PART_DE.meParlament] : []),
    ...(s.vorlagen.state === 'failed' ? [TOPIC_PART_DE.vorlagen] : []),
    ...(s.antraege.state === 'failed' ? [TOPIC_PART_DE.antraege] : []),
  ]
  const topicsMissing = me.some((m) => m !== null && !m.available)
  const gaps = [
    openTopicsSourcesMissingDe(missing),
    openTopicsVorlagenUnreadDe(vorlagen?.unread ?? 0),
    topicsMissing ? OPEN_TOPICS_ME_MISSING_DE : null,
  ].filter((g): g is string => g !== null)
  return { status: 'ready', topics: openTopicsOf(rows), gaps }
}

/**
 * A tab's first rows (11.12.2026), the rows the Bund's list shows under
 * that tab with „Stellungnahme möglich" and the tab's view
 * (`PARLAMENT_TAB_VIEW`): „Regierungsvorlage" everything there,
 * „Parlament" the route „Regierungsvorlage" since 18.12.2026 — the motions
 * stand in „Offene Anträge". The same steps as the list
 * (`openVorlagenAtStations`, `viewAdmitsMinisterialentwurf`), merged by
 * `draftRows` and in the tab's order (`compareRowsForStations`,
 * 18.12.2026; each source is cut in it too).
 *
 * Rows only once every source of the tab answered: one still on its way
 * may hold the first row. A source that failed is said beside the rows of
 * the others; with none, the failure takes the rows' place. The Vorlagen
 * whose record was not read stand as the list says them, and while any
 * does, „keine" is not said: an absence needs its proof.
 */
export function parlamentTabPreview(tab: ParlamentTab, s: ParlamentSources): ParlamentTabPreview {
  const DE = BUND_BLOCKS_DE.parlament
  const parts = [
    { state: s.me.state, object: DE.failedObject.me },
    { state: s.vorlagen.state, object: DE.failedObject.vorlagen },
  ]
  if (parts.some((p) => p.state === 'loading' || p.state === 'off')) return { box: { loading: DE.loading }, rows: [], notes: [], empty: null }
  const me = s.me.state === 'ready' ? s.me.data : null
  const vorlagen = s.vorlagen.state === 'ready' && s.vorlagen.data ? s.vorlagen.data : null
  const rows = draftRows(me?.items ?? [], [], vorlagen?.tabs[tab] ?? []).sort(compareRowsForStations([tab]))
  const failed = parts.filter((p) => p.state === 'failed')
  if (!rows.length && failed.length) return { box: { failed: { text: doorFailedDe(DE) } }, rows: [], notes: [], empty: null }
  const notes = [
    ...failed.map((p) => gapDe('unavailable', p.object)),
    ...(vorlagen?.unread ? [gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(vorlagen.unread, 'Vorlage', 'Vorlagen')}.`)] : []),
  ]
  return {
    box: null,
    rows: rows.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow),
    notes,
    empty: rows.length || notes.length ? null : DE.empty,
  }
}

/**
 * „Offene Anträge" (18.12.2026): the first rows of the list its link opens
 * (`MOTIONS_QUERY`), by the list's own steps under that view
 * (`MOTIONS_VIEW`): every open Initiativantrag (`antraegeAtStations`; one
 * a draft's row names is no item of the answer, `carriedAntraege`), every
 * open committee's motion (`openVorlagenAtStations`), and the open
 * Ministerialentwürfe whose row names a motion as their route — that
 * motion's row in the list (`viewAdmitsMinisterialentwurf`, from the two
 * Parliament tabs' drafts, `MeAtTab.motionRoute`). In the list's order
 * (`compareRowsByFrist`), the first `LEVEL_PREVIEW_ROWS`. The states as a
 * Parliament tab's (`parlamentTabPreview`): rows only once every source
 * answered, a source that failed said beside the others' rows, „keine"
 * only without a gap.
 */
export function openMotionsPreview(s: {
  vorlagen: PageSource<VorlagenAtTabs>
  antraege: PageSource<OpenAntraege>
  /** The Ministerialentwürfe of the two Parliament tabs. */
  me: PageSource<MeAtTab>[]
}): ParlamentTabPreview {
  const DE = BUND_BLOCKS_DE.motions
  const parts = [
    { state: s.vorlagen.state, object: DE.failedObject.vorlagen },
    { state: s.antraege.state, object: DE.failedObject.antraege },
    ...s.me.map((m) => ({ state: m.state, object: DE.failedObject.drafts })),
  ]
  if (parts.some((p) => p.state === 'loading' || p.state === 'off')) return { box: { loading: DE.loading }, rows: [], notes: [], empty: null }
  const vorlagen = s.vorlagen.state === 'ready' ? s.vorlagen.data : null
  const antraege = s.antraege.state === 'ready' ? s.antraege.data : null
  /* A draft open at both tabs is one row. */
  const me = [...new Map(s.me.flatMap((m) => (m.state === 'ready' && m.data ? m.data.motionRoute : [])).map((d) => [`${d.gp}-${d.inr}`, d])).values()]
  const named = new Set(me.map(motionRouteCitation).filter((c): c is string => c !== null))
  const rows = [
    ...draftRows(me, [], vorlagen?.committees ?? []),
    ...antraegeAtStations(antraege?.items ?? [], [], 'open', []).filter((a) => !named.has(a.citation)).map((a) => antragRow(a)),
  ].sort((a, b) => compareRowsByFrist(a, b))
  /* One sentence per failed source, a draft half failing twice said once. */
  const failed = [...new Set(parts.filter((p) => p.state === 'failed').map((p) => p.object))]
  if (!rows.length && failed.length) return { box: { failed: { text: doorFailedDe(DE) } }, rows: [], notes: [], empty: null }
  const notes = [
    ...failed.map((object) => gapDe('unavailable', object)),
    ...(vorlagen?.unread ? [gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(vorlagen.unread, 'Vorlage', 'Vorlagen')}.`)] : []),
    ...(antraege?.notes ?? []),
  ]
  return {
    box: null,
    rows: rows.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow),
    notes,
    empty: rows.length || notes.length ? null : DE.empty,
  }
}

/* ------------------------------------------------------------------ */
/* What became of the Bund's drafts                                    */
/* ------------------------------------------------------------------ */

/**
 * Whether a block falls back to the period before (25.09.2026): each
 * block's answer carries its own period, and a period other than the
 * running one is the fallback, from the day a new Gesetzgebungsperiode
 * constitutes itself until the block has rows of its own. False while
 * either is unknown.
 */
export function isFallbackGp(blockGp: string | null | undefined, currentGp: string | null | undefined): boolean {
  return !!blockGp && !!currentGp && blockGp !== currentGp
}

/**
 * The newest laws' link: the Bund's list at the Bundesgesetzblatt under
 * „Gesetze" (19.12.2026), the set the block's rows are the first of
 * (`bundEnactedPreview`); during the fallback with the period spelled in,
 * because the list defaults to the running one and would answer the link
 * with an empty list.
 */
export function bundEnactedHref(enactedGp: string | null | undefined, currentGp: string | null | undefined): string {
  return `${BUND_DRAFTS_PATH}?station=bgbl&norm=gesetz${isFallbackGp(enactedGp, currentGp) ? `&gp=${enactedGp}` : ''}`
}

/** What the rows are since 19.12.2026: every law, whichever way it came. */
const ENACTED_WAYS_DE = 'gleich auf welchem Weg sie in den Nationalrat kamen: aus einer Begutachtung, als Regierungsvorlage oder als Antrag'

/**
 * The sentence under „Zuletzt Gesetz geworden". The Blöcke sentence
 * explains why nothing moves here for weeks, and during a fallback it is
 * the wrong explanation: then the list stands still because its period is
 * over. So the fallback replaces it — one reason per state, the true one.
 * Until 19.12.2026 it promised „die Begutachtung, aus der sie
 * hervorgegangen sind": the rows were the drafts' only.
 */
export function bundEnactedLineDe(enactedGp: string | null | undefined, currentGp: string | null | undefined): string {
  if (isFallbackGp(enactedGp, currentGp)) {
    return `Aus der ${currentGp}. Gesetzgebungsperiode ist noch kein Gesetz kundgemacht. Hier stehen deshalb die jüngsten Gesetze im Bundesgesetzblatt aus der ${enactedGp}. Gesetzgebungsperiode, ${ENACTED_WAYS_DE}.`
  }
  return `Die jüngsten Gesetze im Bundesgesetzblatt aus der ${enactedGp ? `${enactedGp}. ` : ''}Gesetzgebungsperiode, ${ENACTED_WAYS_DE}. Der Nationalrat beschließt in Blöcken: zwischen zwei Plenarwochen ändert sich hier nichts.`
}

/**
 * None promulgated, reached only when the period before has none either
 * (the fallback has run by then). It names the period: „dieser" would
 * point at nothing the reader can see.
 */
export function bundEnactedEmptyDe(enactedGp: string | null | undefined): string {
  return `Aus der ${enactedGp ? `${enactedGp}. ` : ''}Gesetzgebungsperiode ist bisher kein Gesetz im Bundesgesetzblatt kundgemacht worden.`
}

/* ------------------------------------------------------------------ */
/* Zuletzt Gesetz geworden: every new law of the Bund                  */
/* ------------------------------------------------------------------ */

/** The view the block's rows are the list's under: „Gesetze", nothing else chosen. */
export const ENACTED_VIEW: ArtView = { ...ALL_ARTS, norm: 'gesetz' }

/**
 * How many items of a source a page keeps for the block: twice the rows
 * shown. A law falls out where a draft's row holds its Kundmachung, an
 * Antrag where a draft's row names it (`antraegeAtStations`), so up to one
 * per row shown may drop; the margin keeps the first rows of the merge
 * among the kept ones. The drafts' rows never drop, their first rows
 * suffice.
 */
const ENACTED_KEPT = 2 * LEVEL_PREVIEW_ROWS

/** `bgblOrderKey` of a number, the newest first; one it cannot read last. */
function compareGazette(a: string | null | undefined, b: string | null | undefined): number {
  const x = bgblOrderKey(a)
  const y = bgblOrderKey(b)
  if (x === null || y === null) return x === null ? (y === null ? 0 : 1) : -1
  return y - x
}

/** The items with the newest Kundmachungen, at most `n`, in that order. */
function newestInGazette<T>(items: readonly T[], number: (item: T) => string | null | undefined, n: number): T[] {
  return [...items].sort((a, b) => compareGazette(number(a), number(b))).slice(0, n)
}

/** The Kundmachung a row of the block carries. */
function rowGazetteNumber(row: DraftListRow): string | null {
  if (row.kind === 'me') return row.draft.chain?.bgblNumber ?? null
  if (row.kind === 'law') return isLandLaw(row.law) ? null : row.law.bgblNumber
  if (row.kind === 'antrag') return row.antrag.bgbl?.number ?? row.law?.bgblNumber ?? null
  return null
}

/**
 * What `/bund` keeps of the Ministerialentwürfe at the Bundesgesetzblatt
 * (`/api/drafts?station=bgbl`, every status): those the list shows under
 * „Gesetze" (`viewAdmitsMinisterialentwurf`), the newest Kundmachungen
 * first; the Initiativanträge every one of them names (2/ME → 416/A),
 * which are that draft's row; and whether the server could place the
 * drafts at their stations at all (`stationsAvailable`): without that it
 * did not filter by the station, and the rows are no Kundmachungen.
 */
export interface BgblDrafts { gp: string; placed: boolean; first: DraftSummary[]; named: string[] }

export function bgblDraftsOf(r: Pick<DraftsResponse, 'gp' | 'items' | 'stationsAvailable'>): BgblDrafts {
  const atGazette = r.items.filter((d) => d.chain?.station === 'bgbl')
  return {
    gp: r.gp,
    placed: r.stationsAvailable,
    first: r.stationsAvailable
      ? newestInGazette(atGazette.filter((d) => viewAdmitsMinisterialentwurf(ENACTED_VIEW, d)), (d) => d.chain?.bgblNumber, LEVEL_PREVIEW_ROWS)
      : [],
    named: atGazette.map(motionRouteCitation).filter((c): c is string => c !== null),
  }
}

/**
 * What `/bund` keeps of `/api/bundesgesetze`: the laws no draft's row holds,
 * as the list shows them under „Gesetze" (`federalLawsOf`), the newest
 * first and cut with a margin (`ENACTED_KEPT`); and the list's sentences on
 * a period whose laws are not available or not whole (`lawsReachNoteDe`,
 * and the list's „Gerade nicht abrufbar" for an answer not read).
 */
export interface BgblLaws { gp: string; first: FederalLaw[]; notes: string[] }

export function bgblLawsOf(r: FederalLawsOfPeriod): BgblLaws {
  const DE = BUND_BLOCKS_DE.enacted
  const notes = [
    ...(!r.available && (r.gap === 'unread' || r.gap === 'pending') ? [gapDe('unavailable', DE.failedSource.laws)] : []),
    ...(!r.available && r.gap === 'unlinked'
      ? [gapDe('outOfScope', 'die Gesetze dieser Gesetzgebungsperiode ohne Entwurf. Für diese Gesetzgebungsperiode ist nicht erfasst, welche Gesetze auf einen Ministerialentwurf zurückgehen.')]
      : []),
    ...[lawsReachNoteDe(r)].filter((n): n is string => n !== null),
  ]
  return {
    gp: r.gp,
    first: r.available ? newestInGazette(federalLawsOf(r, ENACTED_VIEW), (l) => l.bgblNumber, ENACTED_KEPT) : [],
    notes,
  }
}

/**
 * The block's rows, the gap sentences beside them, and whether every source
 * answered and none holds a law (`empty`: the page then falls back to the
 * period before, or says none). `gp` is the period the drafts and laws
 * answered for.
 */
export interface BundEnactedPreview {
  box: ListBoxStatus
  rows: EntryView[]
  notes: string[]
  empty: boolean
  gp: string | null
}

/**
 * „Zuletzt Gesetz geworden" (19.12.2026, maintainer's decision): the first
 * `LEVEL_PREVIEW_ROWS` rows the Bund's list holds under „Bundesgesetzblatt"
 * and „Gesetze" with nothing else chosen (`bundEnactedHref`), by the list's
 * own steps: the Ministerialentwürfe there (`bgblDraftsOf`), the laws no
 * draft's row holds (`bgblLawsOf`), and each law that came as an
 * Initiativantrag as its Antrag's row, the law's class as its note
 * (`joinAntragLaws`, `antragRow`) — the promulgated Anträge no draft's row
 * names (`antraegeAtStations`). One row per item: a law whose Kundmachung a
 * draft's row carries is no row of its own, nor an Antrag a draft names.
 *
 * Ordered by the Bundesgesetzblatt's number, the newest first, as the
 * block was since 18.09.2026 (`bgblOrderKey`, `enactedOrder.ts`): the
 * sequence the Bundesgesetzblatt itself publishes in. Which law shows is
 * never a judgement. The list's own default order is another one („Nach
 * Stand"); its first rows under that order are the same laws, give or take
 * one promulgated on the same day.
 *
 * Rows wait for the drafts and the laws: one of them on its way may hold
 * the first row. The Anträge may come later; until then a law that came as
 * one stands as the law, under the Antrag's key (`federalLawRowKey`), and
 * turns into the Antrag's row in place. A source that failed is one gap
 * sentence beside the others' rows; with none, the failure takes the
 * rows' place.
 */
export function bundEnactedPreview(s: {
  drafts: PageSource<BgblDrafts>
  laws: PageSource<BgblLaws>
  antraege: PageSource<OpenAntraege>
}): BundEnactedPreview {
  const DE = BUND_BLOCKS_DE.enacted
  const waiting = [s.drafts.state, s.laws.state].some((st) => st === 'loading' || st === 'off')
  if (waiting) return { box: { loading: DE.loading }, rows: [], notes: [], empty: false, gp: null }
  const drafts = s.drafts.state === 'ready' && s.drafts.data?.placed ? s.drafts.data : null
  const laws = s.laws.state === 'ready' ? s.laws.data : null
  const gp = laws?.gp ?? (s.drafts.state === 'ready' ? s.drafts.data?.gp : null) ?? null
  /* The Anträge of the same period only, as the list reads them for the period in view. */
  const antraege = s.antraege.state === 'ready' && s.antraege.data && s.antraege.data.gp === gp ? s.antraege.data : null
  const named = new Set(drafts?.named ?? [])
  const promulgated = antraege ? antraegeAtStations(antraege.promulgated, ['bgbl'], 'all', []).filter((a) => !named.has(a.citation)) : null
  const join = joinAntragLaws(promulgated, laws?.first ?? null)
  const meRows = (drafts?.first ?? []).map(meRow)
  /* A Kundmachung a draft's row carries is that row's (`bgblOrderKey`: the two sources spell the number differently). */
  const held = new Set(meRows.map((r) => bgblOrderKey(rowGazetteNumber(r))).filter((k): k is number => k !== null))
  const notHeld = (row: DraftListRow) => {
    const k = bgblOrderKey(rowGazetteNumber(row))
    return k === null || !held.has(k)
  }
  const rows = [
    ...meRows,
    ...(laws?.first ?? []).filter((l) => !join.represented.has(l.bgblNumber)).map((l) => lawRow(l)).filter(notHeld),
    ...(promulgated ?? []).map((a) => antragRow(a, join.lawOf.get(antragRowKey(a)))).filter(notHeld),
  ].sort((a, b) => compareGazette(rowGazetteNumber(a), rowGazetteNumber(b)) || a.key.localeCompare(b.key))
  const failed = [
    ...(s.drafts.state === 'failed' || (s.drafts.state === 'ready' && !s.drafts.data?.placed) ? [DE.failedSource.drafts] : []),
    ...(s.laws.state === 'failed' ? [DE.failedSource.laws] : []),
    ...(s.antraege.state === 'failed' ? [DE.failedSource.antraege] : []),
  ]
  if (!rows.length && s.drafts.state === 'failed' && s.laws.state === 'failed') {
    return { box: { failed: { text: gapDe('unavailable', DE.failedObject) } }, rows: [], notes: [], empty: false, gp }
  }
  const notes = [
    ...failed.map((object) => gapDe('unavailable', object)),
    ...(laws?.notes ?? []),
    ...(antraege?.bgblUnread ? [gapDe('unavailable', 'ob ein Antrag kundgemacht ist.')] : []),
  ]
  return {
    box: null,
    rows: rows.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow),
    notes,
    empty: !rows.length && !notes.length,
    gp,
  }
}

/**
 * „Im Nationalrat beschlossen, noch nicht kundgemacht" (19.12.2026): every
 * motion of the period the Nationalrat decided whose law is not
 * promulgated yet, each its row with its line (`viewOfAntrag`), the newest
 * Einlangen first: the answer carries no day of the decision, and the
 * page says which order it is. One a draft's row names is that draft's
 * (`named`, `antraegeAtStations`). The Initiativanträge, and since
 * 22.12.2026 the committee's motions (`/api/antraege`): until then such a
 * motion was a row only while open or once promulgated, and the block held
 * Initiativanträge alone without saying so. Empty while the Anträge are on
 * their way or failed (the block's notes say a failure), and where none is
 * decided: a heading over nothing is noise. Where the period's item list
 * was not read, the committee's motions are missing, and the block says so
 * (`notes`), with or without rows (code review, 22.12.2026). The notes
 * also say why a shown row has no line, in the list's words
 * (`afterMovingGapNotes`; maintainer, 22.12.2026: the newest rows are the
 * ones counted live, and a count that did not come is never silent).
 */
export function bundDecidedRows(antraege: PageSource<OpenAntraege>, named: readonly string[] = []): { rows: EntryView[]; total: number; asOf: string | null; notes: string[] } {
  if (antraege.state !== 'ready' || !antraege.data) return { rows: [], total: 0, asOf: null, notes: [] }
  const skip = new Set(named)
  const all = antraege.data.decided
    .filter((a) => !skip.has(a.citation))
    .sort((a, b) => b.date.localeCompare(a.date) || b.inr - a.inr)
  // The block's three, as every preview on the page (maintainer,
  // 19.12.2026); the heading's link leads to the tab where all stand.
  const shown = all.slice(0, LEVEL_PREVIEW_ROWS)
  // The count's day for the credit, where a shown row carries the line:
  // the file's, or a live count's own (`afterMovingAsOfDay`).
  const { gp, afterMovingMeasured } = antraege.data
  return {
    rows: shown.map((a) => viewOfRow(antragRow(a))),
    total: all.length,
    asOf: afterMovingAsOfDay(afterMovingMeasured, shown),
    notes: [
      ...(antraege.data.committeeMotionsUnread ? [COMMITTEE_MOTIONS_UNREAD] : []),
      ...afterMovingGapNotes({ gp, afterMovingMeasured, items: shown }),
    ],
  }
}

/**
 * The ranking's link continues the ranking: `?sort=stellungnahmen` is the
 * same order, uncut, and `?norm=gesetz&begutachtung=mit` keeps the
 * Verordnungen and every row without a draft out, which the sort cannot
 * speak about. The period only during the fallback.
 */
export function rankedHref(rankedGp: string | null | undefined, currentGp: string | null | undefined): string {
  return `${BUND_DRAFTS_PATH}?norm=gesetz&begutachtung=mit&sort=stellungnahmen${isFallbackGp(rankedGp, currentGp) ? `&gp=${rankedGp}` : ''}`
}

/**
 * The sentence under „Wo am meisten mitgeredet wurde": the period named,
 * with its start where the table knows it, and the fallback said in its
 * own sentence before the claim it qualifies.
 */
export function rankedLineDe(rankedGp: string | null | undefined, currentGp: string | null | undefined): string {
  const from = rankedGp ? gpWindow(rankedGp)?.from : null
  const lead = isFallbackGp(rankedGp, currentGp)
    ? `Die ${currentGp}. Gesetzgebungsperiode hat dafür noch zu wenige Begutachtungen. Hier stehen deshalb die Entwürfe`
    : 'Die Entwürfe'
  // „in der Begutachtung" (19.12.2026, maintainer): the count is the
  // Begutachtung's, never the Stellungnahmen to the Nationalrat on the
  // Vorlage that followed.
  return `${lead} der ${rankedGp ? `${rankedGp}. ` : ''}Gesetzgebungsperiode${from ? ` (seit ${formatDateDe(from)})` : ''} mit den meisten Stellungnahmen in der Begutachtung – offene und abgeschlossene – und daneben, was aus ihnen geworden ist.`
}

/**
 * The ranking's box before it has rows (11.12.2026): its rows come with
 * the dashboard's answer, so the box waits and fails with it, and asks it
 * again. Until then the block was left out meanwhile, without a word.
 */
export function rankedBoxState(dashboard: HalfState): ListBoxStatus {
  if (dashboard === 'failed') return { failed: { text: doorFailedDe(BUND_BLOCKS_DE.ranked) } }
  return dashboard === 'loading' ? { loading: BUND_BLOCKS_DE.ranked.loading } : null
}

/**
 * The ranking's rows, each with the outcome that belongs to it. A row whose
 * Gegenstand could not be read carries no chip, never „bisher keine
 * Regierungsvorlage"; an open draft has no outcome yet.
 */
export function rankedRowsView(items: readonly DraftSummary[], outcomes: readonly ClosedOutcome[] | null | undefined): EntryView[] {
  const byKey = new Map((outcomes ?? []).map((o) => [`${o.gp}-${o.inr}`, o]))
  return items.slice(0, LEVEL_PREVIEW_ROWS).map((d) => viewOfDraft(d, byKey.get(`${d.gp}-${d.inr}`) ?? null))
}

/**
 * The outcomes on their way or failed, said in the ranking's head: the rows
 * stand without their chips meanwhile, and the sentence above them
 * promises what became of them. Only where a closed row is shown.
 */
export function rankedOutcomesLine(items: readonly Pick<DraftSummary, 'active'>[], outcomes: HalfState): string | null {
  if (!items.slice(0, LEVEL_PREVIEW_ROWS).some((d) => !d.active)) return null
  // A failure opens with its lead word, as the RIS half's in the box above
  // (`BUND_RIS_GAP_DE`); the wait keeps the lists' words („wird noch geladen").
  return outcomes === 'failed'
    ? gapDe('unavailable', BUND_BLOCKS_DE.ranked.outcomesGap)
    : blockStateLine(BUND_BLOCKS_DE.ranked.outcomesSubject, 'singular', outcomes)
}

/* ------------------------------------------------------------------ */
/* The Länder's open drafts                                            */
/* ------------------------------------------------------------------ */

/** A Land whose source did not answer, answered and could not be read, or is not read at all. */
export type UnreadLandSource = LandSourceState & { state: UnreadLandState }

/**
 * The Länder among `lands` that were not read, for the gap sentences
 * above a box. A Land the answer does not name counts as unread, never
 * as none open. The caller asks only once the answer is there: while it is
 * on its way or failed as a whole, no Land is named.
 */
export function unreadLandSources(lands: readonly LandCode[], sources: readonly LandSourceState[] | null | undefined): UnreadLandSource[] {
  return lands
    .map((land): LandSourceState => sources?.find((s) => s.land === land) ?? { land, state: unansweredLandState(land), listUrl: '' })
    .filter((s): s is UnreadLandSource => s.state !== 'ok')
}

/**
 * What the Länder's open drafts come to, of the answer of `/api/laender`:
 * the rows the box is cut from (`draftRows` holds one row per item), the
 * Länder that could not be read, and per Land how many running entries its
 * list names without the Landtag's number, which no row and so no total
 * holds (23.12.2026). The heading's link on `/laender` and the
 * homepage's row state this one number, and only once the answer came
 * (`laenderOpenTotal`).
 */
export interface LaenderOpenCount {
  open: number
  unread: UnreadLandSource[]
  withoutNumber: { land: LandCode; n: number }[]
}

export function laenderOpenCountOf(r: Pick<LaenderResponse, 'items' | 'sources'>): LaenderOpenCount {
  return {
    open: r.items.length,
    unread: unreadLandSources(LAND_CODES, r.sources),
    withoutNumber: withoutNumberCounts(r.sources),
  }
}

/**
 * What `/laender` keeps of `/api/laender`: the first rows of all nine, the
 * number its heading states (`laenderOpenCountOf`), and what the choice
 * „Land" in its head reads (`landChoiceAnswerOf`), so the chips and the
 * rows still come from one answer.
 */
export interface LaenderPagePreview {
  first: LaenderResponse['items']
  count: LaenderOpenCount
  choice: LandChoiceAnswer
}

export function laenderPagePreviewOf(r: Pick<LaenderResponse, 'items' | 'sources'>): LaenderPagePreview {
  return { first: firstRowsOf(r.items, landRow), count: laenderOpenCountOf(r), choice: landChoiceAnswerOf(r) }
}

/** The number in the heading's link: only once the Länder answered. */
export function laenderOpenTotal(state: HalfState, open: number): number | undefined {
  return state === 'ready' ? open : undefined
}

/** The Länder that were not read, as a tile's note says it: the box's gap sentences, without their links. */
export function unreadLaenderDe(unread: readonly UnreadLandSource[]): string[] {
  return unreadLaenderGaps(unread.map(({ land, state }) => ({ land, state }))).map((g) => g.text)
}

/**
 * The Länder's box without rows, every Land answered or named as
 * unreadable under the choice „Land": none open, in words true for what
 * was read. A Land whose list names a running entry without the
 * Landtag's number (`uncounted`, 23.12.2026) has one open, though no row:
 * it is left out of the words as an unread Land is.
 * Null where no Land is left to say it of.
 */
export function laenderOpenEmptyDe(unreadable: number, uncounted = 0): string | null {
  const rest = LAND_CODES.length - unreadable - uncounted
  if (rest <= 0) return null
  if (unreadable + uncounted === 0) return 'Derzeit ist in keinem Land eine Begutachtung offen.'
  return rest === 1 ? 'Im übrigen Land ist derzeit keine Begutachtung offen.' : 'In den übrigen Ländern ist derzeit keine Begutachtung offen.'
}

/**
 * What the Länder's box says in its rows' place once the Länder answered:
 * the words for none, or, where no Land is left to say them of, the
 * failure with its retry — also where one of them read and only names a
 * running entry without the Landtag's number (23.12.2026: eight Länder
 * unread and Tirol with such an entry left the box empty).
 */
export function laenderOpenBoxWithoutRows(unreadable: number, uncounted: number): { empty: string } | { failed: ListBoxFailure } {
  const empty = laenderOpenEmptyDe(unreadable, uncounted)
  return empty === null ? { failed: { text: LIST_STATE_DE.failed } } : { empty }
}

/* ------------------------------------------------------------------ */
/* What became of the Länder's drafts                                  */
/* ------------------------------------------------------------------ */

/** The Länder the monitor follows to the Landesgesetzblatt (`LAND_FOLLOWED_STATIONS`). */
export const LAENDER_TO_BGBL: readonly LandCode[] = LAND_CODES.filter((land) => !landStationsReason(land, ['bgbl']))

/**
 * The Länder the monitor does not follow to the Landesgesetzblatt, one gap
 * sentence per lead word: a Land's own is the one its list carries
 * (`LAND_LIST_GAP_DE`), so Niederösterreich, which takes a draft offline when
 * its Begutachtung ends, reads „Nicht veröffentlicht" in both places. Empty
 * where the monitor follows every Land.
 */
export const LAENDER_NOT_TO_BGBL_DE: readonly string[] = (() => {
  const out = LAND_CODES.filter((land) => landStationsReason(land, ['bgbl']))
  const kindOf = (land: LandCode): GapKind => splitGap(LAND_LIST_GAP_DE[land])?.kind ?? 'outOfScope'
  return [...new Set(out.map(kindOf))].map((kind) =>
    gapDe(kind, `die Entwürfe von ${listDe(out.filter((land) => kindOf(land) === kind).map((land) => LAND_NAME[land]))}, sobald ihre Begutachtung endet.`))
})()

/**
 * The Länder's newest laws' link: the Länder's list at the
 * Landesgesetzblatt, the period spelled in only during the Bund's fallback,
 * as the Bund's link does. No number, as the Bund's has none.
 */
export function laenderEnactedHref(fallbackGp: string | null): string {
  return `${LAENDER_DRAFTS_PATH}?station=bgbl${fallbackGp ? `&gp=${fallbackGp}` : ''}`
}

/**
 * The sentence under the Länder's heading (30.10.2026): over which window —
 * a Land's window is the Bund's period as a time span
 * (`readLaenderInWindow`), since the Länder have periods of their own —
 * and, where a row rests on our search, whose finding it is
 * (`isEnactedLandLaw`).
 */
export function laenderEnactedLineDe(gp: string | null, searched: boolean): string {
  const w = gp ? gpWindow(gp) : null
  let window = ''
  if (w?.to) window = ` aus Begutachtungen vom ${formatDateDe(w.from)} bis ${formatDateDe(w.to)}`
  else if (w) window = ` aus Begutachtungen seit dem ${formatDateDe(w.from)}`
  const search = searched ? ' Wo ein Land die Kundmachung nicht selbst verzeichnet, hat sie unsere Suche im RIS gefunden.' : ''
  return `Die jüngsten Kundmachungen in den Landesgesetzblättern${window} – und die Begutachtung, aus der sie hervorgegangen sind.${search}`
}

/**
 * The Länder's newest laws without rows, every Land followed that far
 * answered or named as unreadable in the box's head: none promulgated in the
 * window, by gazette. Null where none of them could be read (the box then
 * shows the failure).
 */
export function laenderEnactedEmptyDe(unreadable: readonly LandCode[]): string | null {
  const read = LAENDER_TO_BGBL.filter((land) => !unreadable.includes(land))
  if (!read.length) return null
  const window = 'aus Begutachtungen dieses Zeitraums'
  if (!unreadable.length) return `In keinem Land, das der Monitor bis zum Landesgesetzblatt verfolgt, ist ${window} bisher ein Gesetz kundgemacht worden.`
  return read.length === 1
    ? `Im übrigen Landesgesetzblatt ist ${window} bisher kein Gesetz kundgemacht worden.`
    : `In den übrigen Landesgesetzblättern ist ${window} bisher kein Gesetz kundgemacht worden.`
}

/**
 * What the page keeps of `/api/dashboard/laender`: its period, the Länder's
 * sources, and the newest rows of the Länder followed to the
 * Landesgesetzblatt (newest first over all Länder, so the cut keeps the
 * order).
 */
export function laenderEnactedPreviewOf(r: DashboardLaender): { gp: string; rows: LandConsultation[]; sources: LandSourceState[] } {
  return { gp: r.gp, rows: r.enacted.filter((d) => LAENDER_TO_BGBL.includes(d.land)).slice(0, LEVEL_PREVIEW_ROWS), sources: r.sources }
}

/**
 * Why the Länder have no ranking, said once as their page's closing line.
 * The gap is the source's, so its lead word is too, as on the Länder's
 * lists (`LAENDER_COUNT_GAP_DE`): no Land states how many Stellungnahmen
 * arrive (`shared/utils/datenlage.ts`, `statementCount`). A Land publishes a Stellungnahme only
 * with its sender's consent (`LandStatement`), so a ranking by the files
 * it published would count the consenting, not the participation; the
 * missing ranking follows from the missing count and needs no lead word
 * of its own (`docs/decisions/ui.md`). Until 11.12.2026 it opened with
 * „Nicht im Monitor", one gap with two owners one click apart.
 */
export const LAENDER_RANKED_GAP_DE = gapDe(
  'notPublished',
  'wie viele Stellungnahmen in den Ländern eingehen. Kein Land zählt sie öffentlich, deshalb zeigt der Monitor für die Länder nicht, wo am meisten mitgeredet wurde.',
)
