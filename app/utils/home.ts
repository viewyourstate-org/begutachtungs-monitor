/**
 * The homepage (10.12.2026): the header explained. Under the head (the
 * promise, the search, the ways to follow) one row per header item, in the
 * header's order — EU, Bund, Länder, Wege, Daten —, each with a sentence
 * on what is behind it, and for the three levels what is open there now.
 *
 * WHAT A LEVEL'S ROW CARRIES (11.12.2026): its number, its sentence, and
 * the first row of the level's own list in the box its page draws
 * (`EuPreviewBox`, `BundOpenBox`, `LaenderOpenBox`), so the homepage looks
 * like the list one click later. The EU's is the first of „Vorhaben der
 * EU", the list its number counts. The Bund's row has its topics line
 * above the box (`homeTopicLine`): only the Ministerialentwürfe carry
 * Parliament's topics. Wege and Daten stand apart under the levels, as
 * background, with their sentence and no number.
 *
 * WHY. Until then the page had two chapters, „Jetzt mitreden" and „Was
 * daraus wurde", each grouped EU · Bund · Länder: the three levels stood
 * twice, and the page was 5,139 px tall at 1,280 px and 9,168 px on a
 * 390 px phone. The lists it showed stand on the levels' own pages, one
 * click away, with the same words and rules (`app/utils/levelPages.ts`).
 *
 * THE NUMBER RULE. A level's row states the number its page states in the
 * heading's link for the same set („Alle 39 offenen Fristen"), computed by
 * the same function (`fensterPreview`, `bundOpenTotal`,
 * `laenderOpenCountOf`/`laenderOpenTotal`), so the two cannot drift; only
 * once its source answered. On its way: the door's loading words. After a
 * failure: the door's gap sentence (`doorFailedDe`). A part missing beside
 * a number that still stands (the RIS half, a Land) is said in the row's
 * notes, as the level's page says it in its box's head or under its
 * choice. Never a zero for something unread.
 *
 * Words and addresses of the rows come from the header's registry
 * (`SITE_NAV`), never typed twice; the sentences stand here, so a second
 * language replaces this module's strings and not the template.
 *
 * Pure module: `tests/home.test.ts`.
 */
import type {
  DashboardPayload,
  DraftSummary,
  EuFensterResponse,
  LaenderResponse,
  LandConsultation,
  RisConsultation,
  RisConsultationsResponse,
} from '#shared/types'
import { compareRowsByFrist, draftRows, type DraftListRow } from '#shared/utils/draftOrder'
import { EU_MEMBER_STATE_NAME_DE } from '#shared/utils/eu'
import { BUND_DRAFTS_PATH, SITE_LEVELS, type SiteLevel } from '#shared/utils/levelPaths'
import { topicCounts } from '#shared/utils/topics'
import { doorFailedDe, doorStatus, type DoorStatus } from './doors'
import type { HalfState } from './draftFilters'
import { EU_FENSTER_DE, type EuFensterRowView } from './euFenster'
import { openDraftsDe } from './landChoice'
import {
  BUND_BLOCKS_DE,
  BUND_RIS_GAP_DE,
  EU_BLOCKS_DE,
  LAENDER_BLOCKS_DE,
  bundOpenTotal,
  fensterPreview,
  laenderOpenCountOf,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  unreadLandDe,
  type LaenderOpenCount,
  type LevelCount,
  type LevelPreview,
} from './levelPages'
import { SITE_NAV, type SiteNavId } from './siteNav'
import { TOPIC_DE, topicChipsFor, topicsFromQuery } from './topics'

/**
 * The head of the page. The title still leads with the product name: the
 * homepage is what a search for the name finds.
 */
export const HOME_DE = {
  title: 'Begutachtungs-Monitor · Wo Sie bei Gesetzen mitreden können',
  /** The shared preview's title: the name, then the promise. */
  ogTitle: 'Begutachtungs-Monitor – wo Sie bei Gesetzen mitreden können',
  description:
    'Wo Sie bei Gesetzen mitreden können – Begutachtungen von Bund und Ländern, Regierungsvorlagen, Anliegen an das Parlament, die EU – und was aus jedem Entwurf wurde.',
  h1: 'Wo Sie bei Gesetzen mitreden können – und was daraus wird',
  /** The lede, one sentence per thought: where, who may. */
  lede: [
    // The levels top down, as the header names them (10.12.2026).
    'Bei Gesetzen von EU, Bund und Ländern: wo Sie jetzt mitreden können.',
    'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
    // „Und was danach aus jedem Entwurf wurde …" left on 11.12.2026: the
    // levels' rows below show it, each with a row of its list.
  ],
  /** Under each header item, what is behind it. */
  rows: {
    eu: `Woran man sich in der EU gerade beteiligen kann, welche Bürgerinitiativen Unterschriften sammeln – und was ${EU_MEMBER_STATE_NAME_DE} davon umzusetzen hat.`,
    bund: `Die Entwürfe der Ministerien für ganz ${EU_MEMBER_STATE_NAME_DE} und was das Parlament daraus macht. Dazu die Anliegen der Bevölkerung an das Parlament.`,
    laender: 'Was in den neun Ländern gerade in Begutachtung ist, und was aus ihren Entwürfen wurde.',
    wege: 'Welche Stationen ein Gesetz durchläuft, bis es gilt, und an welchen man sich beteiligen kann.',
    daten: 'Was der Monitor liest, wie vollständig und wie genau – in Zahlen, und als Daten zum Weiterverwenden.',
  } satisfies Record<SiteNavId, string>,
} as const

/** One row of the page: a header item, its sentence. */
export interface HomeRow {
  id: SiteNavId
  label: string
  href: string
  note: string
}

/** The five rows, in the header's order. */
export const HOME_ROWS: readonly HomeRow[] = SITE_NAV.map((item) => ({ id: item.id, label: item.label, href: item.to, note: HOME_DE.rows[item.id] }))

/** The levels' rows, each with its number and a row of its list. */
export const HOME_LEVEL_ROWS = HOME_ROWS.filter((r): r is HomeRow & { id: SiteLevel } => (SITE_LEVELS as readonly string[]).includes(r.id))

/** Wege and Daten: under the levels, apart, with their sentence alone. */
export const HOME_MORE_ROWS = HOME_ROWS.filter((r) => !(SITE_LEVELS as readonly string[]).includes(r.id))

/** What the levels' rows count: the subject of their loading and gap sentences, the level's page's. */
const EU_WINDOWS = EU_BLOCKS_DE.find((b) => b.id === 'eu-vorhaben')!

/**
 * The EU's row: the Commission's open windows, „39 offene Fristen", the
 * number „Vorhaben der EU" states on `/eu` (`fensterPreview`, kept without
 * its rows, `levelCountOf`), with the list's note where the portal's page
 * cap cut what was read.
 */
export function homeEuStatus(state: HalfState, count: LevelCount | null | undefined): DoorStatus {
  if (state === 'failed' || count === 'unread') return { kind: 'failed', text: doorFailedDe(EU_WINDOWS) }
  if (state !== 'ready' || !count) return doorStatus(EU_WINDOWS, 'loading', null)
  if (count.total) return { kind: 'answered', text: EU_FENSTER_DE.count(count.total), notes: count.notes, open: true }
  return { kind: 'answered', text: count.empty, notes: count.notes, open: false }
}

/**
 * The Bund's row: „16 Entwürfe in Begutachtung", the number of „Alle 16
 * offenen Entwürfe" on `/bund` (`bundOpenTotal`). The Ministerialentwürfe
 * carry it: their failure is the row's. The RIS half failed beside it: the
 * number of the Ministerialentwürfe stands, the gap in the notes, and no
 * „keine offen" while it is so.
 */
export function homeBundStatus(ministerial: HalfState, ris: HalfState, ministerialOpen: number, risOpen: number): DoorStatus {
  const DRAFTS = BUND_BLOCKS_DE.drafts
  if (ministerial === 'failed') return { kind: 'failed', text: doorFailedDe(DRAFTS) }
  const total = bundOpenTotal(ministerial, ris, ministerialOpen, risOpen)
  if (total === undefined) return doorStatus(DRAFTS, 'loading', null)
  const notes = ris === 'failed' ? [BUND_RIS_GAP_DE] : []
  if (total) return { kind: 'answered', text: openDraftsDe(total), notes, open: true }
  return { kind: 'answered', text: notes.length ? null : DRAFTS.empty, notes, open: false }
}

/**
 * The Länder's row: „25 Entwürfe in Begutachtung", the number of „Alle 25
 * offenen Entwürfe" on `/laender` (`laenderOpenCountOf`,
 * `laenderOpenTotal`), each Land that could not be read in the notes, as
 * the page names it under its choice „Land". No Land read at all and none open: a
 * failure, as the page's box says it.
 */
export function homeLaenderStatus(state: HalfState, count: LaenderOpenCount | null | undefined): DoorStatus {
  const DRAFTS = LAENDER_BLOCKS_DE.drafts
  const empty = count ? laenderOpenEmptyDe(count.unread.length) : null
  if (state === 'failed' || (count && !count.open && empty === null)) return { kind: 'failed', text: doorFailedDe(DRAFTS) }
  const total = count ? laenderOpenTotal(state, count.open) : undefined
  if (total === undefined || !count) return doorStatus(DRAFTS, 'loading', null)
  const notes = count.unread.map(unreadLandDe)
  if (total) return { kind: 'answered', text: openDraftsDe(total), notes, open: true }
  return { kind: 'answered', text: empty, notes, open: false }
}

/**
 * An old address of the homepage's Bund box under topics (`/?thema=…`,
 * 03.12.2026 to 10.12.2026), sent on for good to the list that box led to,
 * the running Begutachtungen with the same topics. Null where the address
 * names none.
 */
export function homeTopicRedirect(thema: unknown): HomeTarget | null {
  const topics = topicsFromQuery(thema)
  return topics.length ? bundOpenTopicsTarget(topics) : null
}

/** An address inside the site, as a route: the path and its query. */
export interface HomeTarget { path: string; query: Record<string, string | string[]> }

/** The Bund's running Begutachtungen under topics: the list the topics line and an old `/?thema=` lead to. */
function bundOpenTopicsTarget(topics: readonly string[]): HomeTarget {
  return { path: BUND_DRAFTS_PATH, query: { status: 'open', station: 'begutachtung', thema: topics.length === 1 ? topics[0]! : [...topics] } }
}

/* ------------------------------------------------------------------ */
/* A row of the level's list, and what the payload keeps of it         */
/* ------------------------------------------------------------------ */

/** The rows of its list a level's row shows: the first, as its page's box shows the first three. */
export const HOME_PREVIEW_ROWS = 1

/** The open rows that end next, in the order of the level's list (`compareRowsByFrist`). */
export function homeFirstRows(me: readonly DraftSummary[], ris: readonly RisConsultation[], laender: readonly LandConsultation[]): DraftListRow[] {
  return draftRows(me, ris, [], laender).sort(compareRowsByFrist).slice(0, HOME_PREVIEW_ROWS)
}

/*
 * WHAT THE PAYLOAD KEEPS (`useLateFetch`'s `transform`): of each answer its
 * count and the row that ends next, nothing more, so the page carries no
 * list. Each half keeps its own soonest row; the first of both is the
 * first of either's (`homeFirstRows` over what both kept).
 */

/** The Bund's Ministerialentwürfe: the count, the row that ends next, and the topics line. */
export interface HomeMinisterial { open: number; rows: DraftSummary[]; topics: HomeTopic[] }

export function homeMinisterialOf(r: Pick<DashboardPayload, 'open' | 'topicsAvailable'>): HomeMinisterial {
  return {
    open: r.open.length,
    rows: homeFirstRows(r.open, [], []).flatMap((row) => (row.kind === 'me' ? [row.draft] : [])),
    topics: r.topicsAvailable ? homeTopicLine(r.open) : [],
  }
}

/** The RIS Verordnungsentwürfe: the count and the row that ends next. */
export function homeRisOf(r: Pick<RisConsultationsResponse, 'items'>): { open: number; rows: RisConsultation[] } {
  return { open: r.items.length, rows: homeFirstRows([], r.items, []).flatMap((row) => (row.kind === 'ris' ? [row.item] : [])) }
}

/** The Länder: the count with the Länder not read (`laenderOpenCountOf`), and the row that ends next. */
export function homeLaenderOf(r: Pick<LaenderResponse, 'items' | 'sources'>): LaenderOpenCount & { rows: LandConsultation[] } {
  return { ...laenderOpenCountOf(r), rows: homeFirstRows([], [], r.items).flatMap((row) => (row.kind === 'land' ? [row.item] : [])) }
}

/** The EU: „Vorhaben der EU"'s preview (`fensterPreview`), cut to the row that closes next. */
export function homeFensterOf(r: EuFensterResponse): LevelPreview<EuFensterRowView> {
  const p = fensterPreview(r)
  return p === 'unread' ? p : { ...p, rows: p.rows.slice(0, HOME_PREVIEW_ROWS) }
}

/* ------------------------------------------------------------------ */
/* The Bund's topics line                                              */
/* ------------------------------------------------------------------ */

/** One topic of the line: its words, the open Ministerialentwürfe under it, the list of exactly those. */
export interface HomeTopic { label: string; count: number; to: HomeTarget }

/** The line's lead: „Themen:". */
export const HOME_TOPICS_LEAD_DE = `${TOPIC_DE.topics}:`

/**
 * The Bund's topics line (11.12.2026): Parliament's topics over the open
 * Ministerialentwürfe, each with its count and a link to the Bund's
 * running Begutachtungen under it, „Noch ohne Thema" last — the counts and
 * order of the list's own topic menu (`topicCounts`, `topicChipsFor`), so
 * a number is the rows its link opens (a RIS row has no topic and stands
 * under none). Called only where the dashboard had the topics at hand
 * (`topicsAvailable`); otherwise there is no line — it is a reading aid,
 * not a step of a law, so its absence is no gap to state.
 */
export function homeTopicLine(open: readonly Pick<DraftSummary, 'topics'>[]): HomeTopic[] {
  const { options, untagged } = topicCounts(open)
  return topicChipsFor(options, untagged, [], true).map((chip) => ({ label: chip.label, count: chip.count ?? 0, to: bundOpenTopicsTarget([chip.value]) }))
}

/**
 * The head of a level's row beside its box (11.12.2026): the number alone.
 * The box below stands in the level page's words for the rest — loading,
 * failure, none open, a half that failed beside the rows — so the row
 * says none of it a second time (ff2ca21c, „A failed Bund box says it
 * once"). `keepNotes`: notes the box does not say, the Länder not read,
 * which their page names under its choice „Land" and the homepage, without
 * that choice, under the row's sentence.
 */
export function homeHeadStatus(status: DoorStatus, keepNotes: boolean): DoorStatus {
  const notes = keepNotes && status.kind === 'answered' ? status.notes : []
  if (status.kind === 'answered' && status.open) return { ...status, notes }
  return { kind: 'answered', text: null, notes, open: false }
}
