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
 * THE RULES OF A PREVIEW are the homepage's boxes and doors
 * (`app/utils/doors.ts`): its loading words in the rows' place, its
 * failure as a gap sentence, a true empty in words; and the number in the
 * heading's link („Alle 39 …") only once its source answered, the number
 * the linked list states for the same set, by the function that list or
 * the homepage's door counts with (`anliegenOpenCount`, `euFensterView`,
 * `euEciListView`, `euUmsetzungRunningCount`).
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
  EuBuergerinitiativenResponse,
  EuFensterResponse,
  EuUmsetzungResponse,
  LaenderResponse,
  LandCode,
} from '#shared/types'
import { EU_MEMBER_STATE_NAME_DE, EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { gapDe } from '#shared/utils/gaps'
import { LAND_NAME } from '#shared/utils/laender'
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
import { HOME_LIST_DE, anliegenDoorAnswer, doorFailedDe, eciDoorAnswer, fensterDoorAnswer, homeDoorOf, type DoorAnswer, type DoorStatus } from './doors'
import type { HalfState } from './draftFilters'
import type { EntryView } from './entryView'
import { EU_ECI_LIST_DE, euEciListView } from './euEciList'
import { EU_FENSTER_DE, euFensterView } from './euFenster'
import { EU_UMSETZUNG_DE, euUmsetzungRunningCount, euUmsetzungTabRows, euUmsetzungView, sortUmsetzungRows } from './euUmsetzung'
import { landOpenRows } from './landChoice'
import type { ListBoxStatus } from './listState'
import { eciSearch, fensterSearch, type SearchHit } from './siteSearch'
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
  /** The level's group on `/wege`, under the blocks. */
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
    subject: homeDoorOf('eu-rueckmeldung').subject,
  },
  {
    id: 'eu-anliegen',
    heading: LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH],
    to: EU_ANLIEGEN_PATH,
    noun: 'Initiativen in der Sammlung',
    note: 'Europäische Bürgerinitiativen kommen aus der Bevölkerung. Wer eine unterstützt, hilft ihr über die nötige Zahl an Unterschriften; dann muss die Kommission antworten.',
    loading: EU_ECI_LIST_DE.loading,
    subject: homeDoorOf('eu-buergerinitiative').subject,
  },
]

/** The Bund's two blocks. */
export const BUND_BLOCKS_DE = {
  drafts: {
    id: 'bund-entwuerfe',
    heading: LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH],
    // The homepage's door: the running Begutachtungen (`openDoorHref`).
    to: homeDoorOf('begutachtung').href,
    noun: 'offenen Entwürfe',
    note: 'Ein Ministerium schlägt ein Gesetz oder eine Verordnung vor. Während der Begutachtung kann jede und jeder dazu Stellung nehmen. Der Monitor zeigt, was danach aus dem Entwurf wird: Regierungsvorlage, Beschluss, Gesetzblatt.',
    loading: HOME_LIST_DE.openLoading,
    subject: homeDoorOf('begutachtung').subject,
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
  },
  anliegen: {
    id: 'bund-anliegen',
    heading: LEVEL_PAGE_NAME_DE[BUND_ANLIEGEN_PATH],
    // The list opens on the open ones of the running period („Nur offene").
    to: BUND_ANLIEGEN_PATH,
    noun: 'offenen Anliegen',
    note: 'Petitionen, Bürgerinitiativen und Volksbegehren kommen aus der Bevölkerung, nicht von der Regierung. Man kann sie unterstützen oder zu ihnen Stellung nehmen, solange der Nationalrat sie behandelt.',
    loading: ANLIEGEN_LIST_DE.loading,
    subject: homeDoorOf('anliegen').subject,
    columns: ANLIEGEN_LIST_DE.columns,
  },
} as const

/** The Länder's two blocks: the open drafts of all nine, and a row per Land. */
export const LAENDER_BLOCKS_DE = {
  drafts: {
    id: 'laender-entwuerfe',
    heading: LEVEL_PAGE_NAME_DE[LAENDER_DRAFTS_PATH],
    to: homeDoorOf('laender-begutachtung').href,
    noun: 'offenen Entwürfe',
    note: 'Was gerade in einem der neun Länder in Begutachtung ist – die nächste Frist zuerst.',
    loading: HOME_LIST_DE.laenderLoading,
    subject: homeDoorOf('laender-begutachtung').subject,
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
