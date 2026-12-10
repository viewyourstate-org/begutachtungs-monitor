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
 * So does the door „Stellung nehmen im Parlament", on `/bund` under the
 * Bund's drafts.
 *
 * THE RULES OF A PREVIEW were the homepage's boxes and doors: the loading
 * words in the rows' place, a failure as a gap sentence, a true empty in
 * words; and the number in the heading's link („Alle 39 …") only once its
 * source answered, the number the linked list states for the same set, by
 * the function that list counts with (`anliegenOpenCount`, `euFensterView`,
 * `euEciListView`, `euUmsetzungRunningCount`). The homepage's row of a
 * level states the same number by the same function (`fensterPreview`,
 * `bundOpenTotal`, `laenderOpenCountOf`), so the two cannot drift.
 *
 * A preview keeps its rows and its count only (`useLateFetch`'s
 * `transform`), so the page's payload never carries a list.
 *
 * All German copy of the three pages stands here; the names of pages come
 * from their registries (`LEVEL_PAGE_NAME_DE`, `EU_PAGE_TITLE_DE`), never
 * typed twice.
 *
 * Pure module: `tests/levelPages.test.ts`.
 */
import type {
  AnliegenListResponse,
  ClosedOutcome,
  DashboardEnacted,
  DashboardLaender,
  DraftSummary,
  EuBuergerinitiativenResponse,
  EuFensterResponse,
  EuUmsetzungResponse,
  LaenderResponse,
  LandCode,
  LandConsultation,
  LandSourceState,
} from '#shared/types'
import { EU_MEMBER_STATE_NAME_DE, EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { formatDateDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { gpWindow } from '#shared/utils/gp'
import { LAND_CODES, LAND_NAME, landStationsReason } from '#shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LEVEL_PAGE_NAME_DE,
  landListPath,
  type SiteLevel,
} from '#shared/utils/levelPaths'
import { WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import {
  ANLIEGEN_LIST_DE,
  anliegenOpenCount,
  anliegenRowView,
  anliegenRowsInView,
  filterAnliegenRows,
  sortAnliegenRows,
} from './anliegenView'
import { anliegenDoorAnswer, doorFailedDe, eciDoorAnswer, fensterDoorAnswer, type DoorAnswer, type DoorStatus } from './doors'
import type { HalfState } from './draftFilters'
import { viewOfDraft, type EntryView } from './entryView'
import { EU_ECI_LIST_DE, euEciListView } from './euEciList'
import { EU_FENSTER_DE, euFensterView } from './euFenster'
import { EU_UMSETZUNG_DE, euUmsetzungRunningCount, euUmsetzungTabRows, euUmsetzungView, sortUmsetzungRows } from './euUmsetzung'
import { listDe } from './geltendeFassung'
import { landOpenRows } from './landChoice'
import { blockStateLine, settledCount } from './lateBlocks'
import type { ListBoxStatus } from './listState'
import { eciSearch, fensterSearch, type SearchHit } from './siteSearch'
import { SECOND_ROUND_WINDOW } from './spine'
import { wegeGroupHref } from './wege'

/** The rows a preview shows: the three that end next. */
export const LEVEL_PREVIEW_ROWS = 3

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
const LAENDER_LEDE = 'Jedes der neun Länder beschließt eigene Gesetze, im Landtag. Die meisten Entwürfe kommen von der Landesregierung und gehen vorher in Begutachtung. Der Monitor zeigt je Land, was gerade offen ist und was daraus wurde, soweit das Land es veröffentlicht.'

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

/** What the newest laws' link is „Alle …" of, the Bund's and the Länder's. */
const ENACTED_NOUN_DE = 'kundgemachten Entwürfe'

/** The link under an open drafts' box to the whole list: „Alle Entwürfe des Bundes, auch abgeschlossene". */
function allDraftsDe(path: typeof BUND_DRAFTS_PATH | typeof LAENDER_DRAFTS_PATH): { label: string; href: string } {
  return { label: `Alle ${LEVEL_PAGE_NAME_DE[path]}, auch abgeschlossene`, href: path }
}

/** The EU's three blocks, in the page's order: the EU's law in this country, the Commission's windows, the Citizens' Initiatives. */
export const EU_BLOCKS_DE: readonly LevelBlockDe[] = [
  {
    id: 'eu-recht',
    heading: EU_PAGE_TITLE_DE,
    to: EU_COUNTRY_PATH,
    noun: 'Richtlinien mit laufender Frist',
    note: 'Eine Richtlinie der EU gilt nicht von selbst: Bund oder Länder müssen sie bis zu einer Frist in eigenes Recht umsetzen. Hier steht, welche Richtlinien anstehen und welche Entwürfe EU-Recht bereits umsetzen.',
    loading: EU_UMSETZUNG_DE.loading,
    subject: EU_UMSETZUNG_DE.runningSubject,
  },
  {
    id: 'eu-vorhaben',
    heading: LEVEL_PAGE_NAME_DE[EU_VORHABEN_PATH],
    to: EU_VORHABEN_PATH,
    noun: 'offenen Fristen',
    note: 'Bevor die EU-Kommission einen Rechtsakt vorschlägt oder erlässt, nimmt sie Rückmeldungen entgegen – von jeder und jedem, im Portal „Ihre Meinung zählt“. Hier stehen die Vorhaben mit offener Frist.',
    loading: EU_FENSTER_DE.loading,
    subject: 'Die offenen Fristen der Kommission',
  },
  {
    id: 'eu-anliegen',
    heading: LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH],
    to: EU_ANLIEGEN_PATH,
    noun: 'Initiativen in der Sammlung',
    note: 'Europäische Bürgerinitiativen kommen aus der Bevölkerung. Wer eine unterstützt, hilft ihr über die nötige Zahl an Unterschriften; dann muss die Kommission antworten.',
    loading: EU_ECI_LIST_DE.loading,
    subject: 'Die Initiativen in der Sammlung',
  },
]

/**
 * The Bund's four blocks, in the page's order: the open drafts (with the
 * door „Stellung nehmen im Parlament" under them), the Anliegen, the
 * newest laws, the drafts with the most Stellungnahmen.
 */
export const BUND_BLOCKS_DE = {
  drafts: {
    id: 'bund-entwuerfe',
    heading: LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH],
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
      retry: { label: 'noch einmal versuchen', href: `${BUND_DRAFTS_PATH}?art=verordnung&status=open` },
      lookUp: 'im RIS nachsehen',
    },
    /**
     * The homepage's door „Stellung nehmen im Parlament" (16.11.2026), one
     * row under the box since 10.12.2026, when the homepage gave up its
     * doors. Its href is the tab „Parlament / Landtag" alone: the door's
     * words and the tab agree, and most of its rows stand there — every
     * motion from its Einlangen, a Vorlage once the Nationalrat has decided.
     * The Vorlagen the Nationalrat still has stand under
     * „Regierungsvorlage"; the list points there with their count
     * (`otherStationPointerDe`). Its note: where a Stellungnahme goes, never
     * what it achieves (decisions.md, „Copy about statements on a
     * Regierungsvorlage"), and how long it is possible. Its status:
     * `parlamentDoorAnswer`, no figure.
     */
    parlament: {
      label: 'Stellung nehmen im Parlament',
      href: `${BUND_DRAFTS_PATH}?status=open&station=parlament`,
      note: `Auch zu einer Regierungsvorlage kann Stellung genommen werden – freigegebene Stellungnahmen gehen an die parlamentarischen Klubs. ${SECOND_ROUND_WINDOW}`,
      subject: 'Die Vorlagen, zu denen Stellung genommen werden kann,',
    },
  },
  anliegen: {
    id: 'bund-anliegen',
    heading: LEVEL_PAGE_NAME_DE[BUND_ANLIEGEN_PATH],
    // The list opens on the open ones of the running period („Nur offene").
    to: BUND_ANLIEGEN_PATH,
    noun: 'offenen Anliegen',
    note: 'Petitionen, Bürgerinitiativen und Volksbegehren kommen aus der Bevölkerung, nicht von der Regierung. Man kann sie unterstützen oder zu ihnen Stellung nehmen, solange der Nationalrat sie behandelt.',
    loading: ANLIEGEN_LIST_DE.loading,
    subject: 'Die offenen Anliegen',
    columns: ANLIEGEN_LIST_DE.columns,
  },
  /**
   * „Zuletzt Gesetz geworden": the newest Kundmachungen in the
   * Bundesgesetzblatt and the Begutachtung each came from. The heading's
   * link carries no number: the block shows the newest, and a number would
   * be that of all of them (`bundEnactedHref`, `bundEnactedLineDe`).
   */
  enacted: {
    id: 'bund-kundgemacht',
    heading: 'Zuletzt Gesetz geworden',
    noun: ENACTED_NOUN_DE,
    loading: 'Kundmachungen werden geladen …',
    /** After the lead word, where the answer failed. */
    failedObject: 'die Kundmachungen.',
  },
  /**
   * „Wo am meisten mitgeredet wurde": the period's drafts by Stellungnahmen,
   * each with what became of it. Ordered by participation, never by
   * outcome; the number is the period's Ministerialentwürfe behind the link
   * (`rankedHref`, `rankedLineDe`). Shown only where it has rows.
   */
  ranked: {
    id: 'bund-mitgeredet',
    heading: 'Wo am meisten mitgeredet wurde',
    noun: 'Ministerialentwürfe',
    /** The outcomes on their way or failed, under the rows (`blockStateLine`). */
    outcomesSubject: 'Was aus den Entwürfen wurde,',
  },
} as const

/** The Länder's three blocks: the open drafts of all nine, a row per Land, the newest laws. */
export const LAENDER_BLOCKS_DE = {
  drafts: {
    id: 'laender-entwuerfe',
    heading: LEVEL_PAGE_NAME_DE[LAENDER_DRAFTS_PATH],
    to: `${LAENDER_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`,
    noun: 'offenen Entwürfe',
    note: 'Was gerade in einem der neun Länder in Begutachtung ist – die nächste Frist zuerst.',
    loading: 'Offene Entwürfe der Länder werden geladen …',
    subject: 'Die offenen Entwürfe der Länder',
    emptyNext: OPEN_EMPTY_NEXT_DE,
    all: allDraftsDe(LAENDER_DRAFTS_PATH),
  },
  perLand: {
    id: 'laender-je-land',
    heading: 'Nach Land',
    note: 'Die Entwürfe eines Landes, mit den Zeiträumen seines Landtags. Die Zahl nennt, wie viele gerade in Begutachtung sind.',
    open: (n: number) => `${n} offen`,
    none: 'Derzeit keiner offen',
    loading: 'Wird geladen …',
    /** After the lead word of the Land's gap: what the row would count. */
    gapObject: 'die Entwürfe in Begutachtung.',
  },
  /**
   * „Zuletzt Gesetz geworden" of the Länder: the Bund's heading, the page
   * says whose. Its sentence, link and empty words: `laenderEnactedLineDe`,
   * `laenderEnactedHref`, `laenderEnactedEmptyDe`.
   */
  enacted: {
    id: 'laender-kundgemacht',
    heading: 'Zuletzt Gesetz geworden',
    noun: ENACTED_NOUN_DE,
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
 * The open Anliegen an das Parlament, in the list's own default order
 * („Stand", newest step first) and with „Nur offene", as the list opens;
 * the count is the list's „N offen" (`anliegenOpenCount`).
 */
export function anliegenPreview(r: AnliegenListResponse): LevelPreview<EntryView> {
  const open = filterAnliegenRows(sortAnliegenRows(anliegenRowsInView(r, 'alle')), 'alle', true)
  return previewOf(anliegenDoorAnswer(r), open.map(anliegenRowView), anliegenOpenCount(r).open)
}

/** The Commission's open windows, the soonest to close first: the list's tab „Alle" as it opens. */
export function fensterPreview(r: EuFensterResponse): LevelPreview<SearchHit> {
  const view = euFensterView(r)
  return previewOf(fensterDoorAnswer(r), fensterSearch(view, '').hits ?? [], view.counts.alle)
}

/** The Citizens' Initiatives in collection, in the list's order (the soonest to end first). */
export function eciPreview(r: EuBuergerinitiativenResponse): LevelPreview<SearchHit> {
  const view = euEciListView(r)
  return previewOf(eciDoorAnswer(r), eciSearch(view, '').hits ?? [], view.rows?.length ?? 0)
}

/**
 * The directives whose deadline ends next, as „EU-Recht in Österreich"
 * opens its list: tab „Frist läuft", the Commission's own directives
 * behind their chip, the next deadline first; the count is the one the
 * list states (`euUmsetzungRunningCount`). A Cellar that did not answer is
 * a failure, never a zero.
 */
export function umsetzungPreview(r: EuUmsetzungResponse, today: string): LevelPreview<SearchHit> {
  const view = euUmsetzungView(r, today)
  const total = euUmsetzungRunningCount(view)
  const rows = euUmsetzungTabRows(view, 'laufend', false)
  if (total === null || rows === null) return 'unread'
  const hits = sortUmsetzungRows(rows, 'frist', 'laufend', false)
    .map((row): SearchHit => ({ key: row.key, to: row.path, href: null, title: row.label, detail: row.subject, state: row.state }))
  return previewOf({ text: total ? EU_UMSETZUNG_DE.running(total) : EU_UMSETZUNG_DE.runningNone, notes: [], open: false }, hits, total)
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
 * (`transform`), so its row states the number the level's heading states,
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
 */
export function bundOpenBoxState(ministerial: HalfState, ris: HalfState, rows: number): ListBoxStatus {
  if (ministerial === 'loading') return { loading: BUND_BLOCKS_DE.drafts.loading }
  if (ministerial === 'failed') return { failed: { text: doorFailedDe(BUND_BLOCKS_DE.drafts) } }
  return !rows && ris === 'loading' ? { loading: BUND_BLOCKS_DE.drafts.loading } : null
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

/** The RIS half failed, as a row's note says it: the gap sentence of the box's head, without its links. */
export const BUND_RIS_GAP_DE = gapDe('unavailable', `${BUND_BLOCKS_DE.drafts.risGap.object}.`)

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
 * The newest laws' link: the Bund's list at the Bundesgesetzblatt; during
 * the fallback with the period spelled in, because the list defaults to the
 * running one and would answer the link with an empty list.
 */
export function bundEnactedHref(enactedGp: string | null | undefined, currentGp: string | null | undefined): string {
  return `${BUND_DRAFTS_PATH}?station=bgbl${isFallbackGp(enactedGp, currentGp) ? `&gp=${enactedGp}` : ''}`
}

/**
 * The sentence under „Zuletzt Gesetz geworden". The Blöcke sentence
 * explains why nothing moves here for weeks, and during a fallback it is
 * the wrong explanation: then the list stands still because its period is
 * over. So the fallback replaces it — one reason per state, the true one.
 */
export function bundEnactedLineDe(enactedGp: string | null | undefined, currentGp: string | null | undefined): string {
  if (isFallbackGp(enactedGp, currentGp)) {
    return `Aus der ${currentGp}. Gesetzgebungsperiode ist noch kein Entwurf kundgemacht. Hier stehen deshalb die jüngsten Kundmachungen im Bundesgesetzblatt aus der ${enactedGp}. Gesetzgebungsperiode – und die Begutachtung, aus der sie hervorgegangen sind.`
  }
  return `Die jüngsten Kundmachungen im Bundesgesetzblatt aus der ${enactedGp ? `${enactedGp}. ` : ''}Gesetzgebungsperiode – und die Begutachtung, aus der sie hervorgegangen sind. Der Nationalrat beschließt in Blöcken: zwischen zwei Plenarwochen ändert sich hier nichts.`
}

/**
 * None promulgated, reached only when the period before has none either
 * (the fallback has run by then). It names the period: „dieser" would
 * point at nothing the reader can see.
 */
export function bundEnactedEmptyDe(enactedGp: string | null | undefined): string {
  return `Aus der ${enactedGp ? `${enactedGp}. ` : ''}Gesetzgebungsperiode ist bisher kein Entwurf im Bundesgesetzblatt kundgemacht worden.`
}

/** What the page keeps of `/api/dashboard/enacted`: its period and the rows it shows. */
export function enactedPreviewOf(r: DashboardEnacted): DashboardEnacted {
  return { gp: r.gp, items: r.items.slice(0, LEVEL_PREVIEW_ROWS) }
}

/**
 * The ranking's link continues the ranking: `?sort=stellungnahmen` is the
 * same order, uncut, and `?art=gesetz` keeps the Verordnungen out, which
 * the sort cannot speak about. The period only during the fallback.
 */
export function rankedHref(rankedGp: string | null | undefined, currentGp: string | null | undefined): string {
  return `${BUND_DRAFTS_PATH}?art=gesetz&sort=stellungnahmen${isFallbackGp(rankedGp, currentGp) ? `&gp=${rankedGp}` : ''}`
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
  return `${lead} mit den meisten Stellungnahmen der ${rankedGp ? `${rankedGp}. ` : ''}Gesetzgebungsperiode${from ? ` (seit ${formatDateDe(from)})` : ''} – offene und abgeschlossene – und daneben, was aus ihnen geworden ist.`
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
 * The outcomes on their way or failed, said under the ranking: the rows
 * stand without their chips meanwhile, and the sentence above them
 * promises what became of them. Only where a closed row is shown.
 */
export function rankedOutcomesLine(items: readonly Pick<DraftSummary, 'active'>[], outcomes: HalfState): string | null {
  return items.slice(0, LEVEL_PREVIEW_ROWS).some((d) => !d.active)
    ? blockStateLine(BUND_BLOCKS_DE.ranked.outcomesSubject, 'singular', outcomes)
    : null
}

/* ------------------------------------------------------------------ */
/* The Länder, one row each                                            */
/* ------------------------------------------------------------------ */

export interface LandLevelRow {
  land: LandCode
  label: string
  href: string
  status: DoorStatus
}

/**
 * „Nach Land": a row per Land to its list (`DoorRow`), with what is in
 * Begutachtung there now, counted as the choice „Land" counts it
 * (`landOpenRows`). A Land whose source was not read shows its gap, never
 * a number; where the request failed as a whole, every row does, since no
 * Land's state is known.
 */
export function landLevelRows(state: HalfState, answer: Pick<LaenderResponse, 'items' | 'sources'> | null | undefined): LandLevelRow[] {
  const DE = LAENDER_BLOCKS_DE.perLand
  return landOpenRows(state, answer).map((row): LandLevelRow => {
    const s = row.status
    const status: DoorStatus = state === 'failed'
      ? { kind: 'failed', text: gapDe('unavailable', DE.gapObject) }
      : s.kind === 'open'
        ? { kind: 'answered', text: DE.open(s.n), notes: [], open: true }
        : s.kind === 'none'
          ? { kind: 'answered', text: DE.none, notes: [], open: false }
          : s.kind === 'gap'
            ? { kind: 'failed', text: gapDe(s.gap, DE.gapObject) }
            : { kind: 'loading', text: DE.loading }
    return { land: row.land, label: LAND_NAME[row.land], href: landListPath(row.land), status }
  })
}

/* ------------------------------------------------------------------ */
/* The Länder's open drafts                                            */
/* ------------------------------------------------------------------ */

/** A Land whose source did not answer, or answered and could not be read. */
export type UnreadLandSource = LandSourceState & { state: 'unavailable' | 'unreadable' }

/**
 * The Länder among `lands` that could not be read, for the gap sentences
 * above a box. A Land the answer does not name counts as unreadable, never
 * as none open. The caller asks only once the answer is there: while it is
 * on its way or failed as a whole, no Land is named.
 */
export function unreadLandSources(lands: readonly LandCode[], sources: readonly LandSourceState[] | null | undefined): UnreadLandSource[] {
  return lands
    .map((land): LandSourceState => sources?.find((s) => s.land === land) ?? { land, state: 'unavailable', listUrl: '' })
    .filter((s): s is UnreadLandSource => s.state !== 'ok')
}

/**
 * What the Länder's open drafts come to, of the answer of `/api/laender`:
 * the rows the box is cut from (`draftRows` holds one row per item) and the
 * Länder that could not be read. The heading's link on `/laender` and the
 * homepage's row state this one number, and only once the answer came
 * (`laenderOpenTotal`).
 */
export interface LaenderOpenCount { open: number; unread: UnreadLandSource[] }

export function laenderOpenCountOf(r: Pick<LaenderResponse, 'items' | 'sources'>): LaenderOpenCount {
  return { open: r.items.length, unread: unreadLandSources(LAND_CODES, r.sources) }
}

/** The number in the heading's link: only once the Länder answered. */
export function laenderOpenTotal(state: HalfState, open: number): number | undefined {
  return state === 'ready' ? open : undefined
}

/** A Land that could not be read, as a row's note says it: the box's gap sentence, without its link. */
export function unreadLandDe(s: UnreadLandSource): string {
  return gapDe(s.state, `${LAND_NAME[s.land]}.`)
}

/**
 * The Länder's box without rows, every Land answered or named as
 * unreadable above the box: none open, in words true for what was read.
 * Null where no Land could be read — the box then shows the failure, never
 * „keine offen".
 */
export function laenderOpenEmptyDe(unreadable: number): string | null {
  const rest = LAND_CODES.length - unreadable
  if (rest <= 0) return null
  if (unreadable === 0) return 'Derzeit ist in keinem Land eine Begutachtung offen.'
  return rest === 1 ? 'Im übrigen Land ist derzeit keine Begutachtung offen.' : 'In den übrigen Ländern ist derzeit keine Begutachtung offen.'
}

/* ------------------------------------------------------------------ */
/* What became of the Länder's drafts                                  */
/* ------------------------------------------------------------------ */

/** The Länder the monitor follows to the Landesgesetzblatt (`LAND_FOLLOWED_STATIONS`). */
export const LAENDER_TO_BGBL: readonly LandCode[] = LAND_CODES.filter((land) => !landStationsReason(land, ['bgbl']))

/**
 * The Länder the monitor does not follow to the Landesgesetzblatt, named
 * once in the gap wording of their reason (`landStationsReason` for
 * `bgbl`): „Nicht im Monitor: die Entwürfe von Niederösterreich und
 * Vorarlberg, sobald ihre Begutachtung endet." Null where there is none.
 */
export const LAENDER_NOT_TO_BGBL_DE: string | null = (() => {
  const out = LAND_CODES.filter((land) => landStationsReason(land, ['bgbl']))
  return out.length ? gapDe('outOfScope', `die Entwürfe von ${listDe(out.map((land) => LAND_NAME[land]))}, sobald ihre Begutachtung endet.`) : null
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
 * answered or named as unreadable above the box: none promulgated in the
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
 * Why the Länder have no ranking, said once under their newest laws: the
 * words the ranking's dashed chips had until 10.12.2026.
 */
export const LAENDER_RANKED_GAP_DE = gapDe(
  'outOfScope',
  'wo in den Ländern am meisten mitgeredet wurde. Für die Länder zählt der Monitor keine Stellungnahmen.',
)
