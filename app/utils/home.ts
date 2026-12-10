/**
 * The homepage (10.12.2026): the header explained. Under the head (the
 * promise, the search, the ways to follow) one row per header item, in the
 * header's order — EU, Bund, Länder, Wege, Daten —, each with a sentence
 * on what is behind it, and for the three levels what is open there now.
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
import { EU_MEMBER_STATE_NAME_DE } from '#shared/utils/eu'
import { BUND_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { doorFailedDe, doorStatus, type DoorStatus } from './doors'
import type { HalfState } from './draftFilters'
import { EU_FENSTER_DE } from './euFenster'
import { openDraftsDe } from './landChoice'
import {
  BUND_BLOCKS_DE,
  BUND_RIS_GAP_DE,
  EU_BLOCKS_DE,
  LAENDER_BLOCKS_DE,
  bundOpenTotal,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  unreadLandDe,
  type LaenderOpenCount,
  type LevelCount,
} from './levelPages'
import { SITE_NAV, type SiteNavId } from './siteNav'
import { topicsFromQuery } from './topics'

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
  /** The lede, one sentence per thought: where, who may, what follows. */
  lede: [
    // The levels top down, as the header names them (10.12.2026).
    'Bei Gesetzen von EU, Bund und Ländern: wo Sie jetzt mitreden können.',
    'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
    'Und was danach aus jedem Entwurf wurde – Regierungsvorlage, Beschluss, Gesetzblatt –, soweit Bund und Länder es veröffentlichen.',
  ],
  /** Under each header item, what is behind it. */
  rows: {
    eu: `Viele Regeln beginnen in der EU. Woran man sich dort gerade beteiligen kann, welche Bürgerinitiativen Unterschriften sammeln – und was ${EU_MEMBER_STATE_NAME_DE} davon umzusetzen hat.`,
    bund: `Gesetze und Verordnungen für ganz ${EU_MEMBER_STATE_NAME_DE}: die Entwürfe der Ministerien, zu denen man Stellung nehmen kann, was das Parlament daraus macht – und die Anliegen der Bevölkerung an das Parlament.`,
    laender: 'Die Entwürfe der neun Länder: alle zusammen oder Land für Land, mit dem, was gerade in Begutachtung ist.',
    wege: 'Welche Stationen ein Gesetz durchläuft, bis es gilt – in der EU, im Bund und in den Ländern – und an welchen man sich beteiligen kann.',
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
export function homeTopicRedirect(thema: unknown): { path: string; query: Record<string, string | string[]> } | null {
  const topics = topicsFromQuery(thema)
  if (!topics.length) return null
  return { path: BUND_DRAFTS_PATH, query: { status: 'open', station: 'begutachtung', thema: topics.length === 1 ? topics[0]! : topics } }
}
