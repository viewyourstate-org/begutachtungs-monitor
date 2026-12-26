/**
 * The homepage (11.12.2026, „H"): search first. Top down, in one centred
 * column: the promise in one h1 of two lines, one sentence on who may take
 * part, the search, a tile per level (EU, Bund, Länder, in the header's
 * order) with a sentence on what is behind it and what is open there now,
 * what the monitor aims at (`HOME_VISION`, 23.12.2026), one quiet line with „Wege der Gesetzgebung" and „Begutachtung in
 * Zahlen", and the ways to follow under the search. Nothing else: each list stands on its level's page, one click
 * away, with the same words and rules (`app/utils/levelPages.ts`).
 *
 * WHY. From 10.12.2026 the page explained the header in a row per item,
 * and from 11.12.2026 (variant „D") each level's row carried the first
 * row of its own list. A single entry pulled the click and left readers on
 * one draft instead of the level's lists; the level's name above a box no
 * longer read as a door; and the line per level with its deadline read as
 * an afterthought. The rejected variants: `docs/decisions/lists.md`.
 *
 * THE NUMBER RULE. A level's tile states the number its page states in the
 * heading's link for the same set („Alle 39 offenen Fristen"), computed by
 * the same function (`fensterPreview`, `bundOpenTotal`,
 * `laenderOpenCountOf`/`laenderOpenTotal`), so the two cannot drift; only
 * once its source answered. On its way: the door's loading words. After a
 * failure: the door's gap sentence (`doorFailedDe`). A part missing
 * beside a number that still stands (the RIS half, a Land) is said in the
 * tile's notes, as the level's page says it in its box's head or under
 * its choice. Never a zero for something unread.
 *
 * Words and addresses of the tiles come from the header's registry
 * (`SITE_NAV`), those of `/zahlen` from the Daten registry (`DATEN_PAGES`),
 * the name of `/wege` from the page names
 * (`WEGE_NAME_STEM_DE`, the words the levels' pages link it with), never
 * typed twice; the sentences stand here, so a second language replaces
 * this module's strings and not the template.
 *
 * Pure module: `tests/home.test.ts`.
 */
import { DATEN_PAGES, DATEN_TITLE_DE } from '#shared/utils/daten'
import { EU_MEMBER_STATE_NAME_DE } from '#shared/utils/eu'
import { LAND_CODES } from '#shared/utils/laender'
import { withoutNumberHomeDe } from '#shared/utils/landWithoutNumber'
import { BUND_DRAFTS_PATH, SITE_LEVELS, type SiteLevel } from '#shared/utils/levelPaths'
import { WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import { SITE_NAME, SITE_NAME_INTRODUCED_DE, SITE_NAME_SHOWS_FORMER } from '#shared/utils/siteName'
import { doorFailedDe, doorStatus, type DoorStatus } from './doors'
import type { HalfState } from './draftFilters'
import { EU_FENSTER_DE } from './euFenster'
import { openDraftsDe } from './landChoice'
import {
  BUND_BLOCKS_DE,
  BUND_RIS_GAP_DE,
  euBlockDe,
  LAENDER_BLOCKS_DE,
  bundOpenTotal,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  unreadLaenderDe,
  type LaenderOpenCount,
  type LevelCount,
} from './levelPages'
import { SITE_NAV } from './siteNav'
import { topicsFromQuery } from './topics'

/**
 * The head of the page. The title still leads with the product name: the
 * homepage is what a search for the name finds.
 */
export const HOME_DE = {
  /**
   * With the former name while it is shown: a search result cuts a title
   * after some 60 characters, so the promise waits. The description opens
   * with it.
   */
  title: SITE_NAME_SHOWS_FORMER ? SITE_NAME_INTRODUCED_DE : `${SITE_NAME} · Wo Sie bei Gesetzen mitreden können`,
  /** The shared preview's title: the name, then the promise. */
  ogTitle: `${SITE_NAME} – wo Sie bei Gesetzen mitreden können`,
  description:
    `Wo Sie in ${EU_MEMBER_STATE_NAME_DE} bei Gesetzen mitreden können – Begutachtungen von Bund und Ländern, Regierungsvorlagen, Anliegen an den Bund, die EU – und was aus jedem Entwurf wurde.`,
  /**
   * The h1 in two lines (11.12.2026), one element, so a screen reader and
   * a search engine read the whole sentence: the promise, and under it,
   * smaller, what the monitor adds. No full stop on either: a heading.
   */
  h1: { promise: 'Wo Sie bei Gesetzen mitreden können', more: 'Und was daraus wird' },
  /** The lede, one sentence: who may take part (14.11.2026). */
  lede: 'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
  /**
   * Under each level's name, what is behind it. Bund and Länder open
   * with whom their laws bind (maintainer, 15.12.2026): „Bund" alone tells a reader
   * new to it nothing, and the country is named where a reader chooses.
   */
  tiles: {
    eu: `Vorhaben der Kommission, Bürgerinitiativen, EU-Recht in ${EU_MEMBER_STATE_NAME_DE}`,
    bund: `Gesetze für ganz ${EU_MEMBER_STATE_NAME_DE}: Entwürfe der Ministerien und was aus ihnen wurde`,
    laender: 'Gesetze für ein Land: Entwürfe der Länder und was aus ihnen wurde',
  } satisfies Record<SiteLevel, string>,
  /** Under the name of `/vision`: its aim, then what the page holds. No Land and no count: a tally would rank. */
  vision: 'Den Weg jedes Gesetzes verfolgen können: was Bund und Länder dazu heute veröffentlichen, was fehlt und wer es ändern kann',
} as const

/** A link of the page: its words and its address. */
export interface HomeLink { label: string; href: string }

/** A level's tile: the header's item, its sentence. */
export interface HomeTile extends HomeLink { id: SiteLevel; note: string }

/** The three tiles, in the header's order, by its words and addresses. */
export const HOME_TILES: readonly HomeTile[] = SITE_LEVELS.map((id) => {
  const item = SITE_NAV.find((i) => i.id === id)!
  return { id, label: item.label, href: item.to, note: HOME_DE.tiles[id] }
})

/**
 * What the monitor aims at, a door of its own under the tiles (maintainer,
 * 23.12.2026): a vision for lawmaking in the whole country is found from
 * the homepage, not only behind „Daten". Not a fourth tile, because the
 * tiles are the levels and say what is open there now. A Land that has
 * committed to it in public, with a date, can be named here; until then nothing
 * is said about it. No tally of how far the Länder are: it would rank them.
 */
const VISION_PAGE = DATEN_PAGES.find((p) => p.title === DATEN_TITLE_DE.vision)!
export const HOME_VISION: HomeLink & { note: string } = { label: VISION_PAGE.title, href: VISION_PAGE.path, note: HOME_DE.vision }
/** Hidden for now (maintainer, 24.12.2026): the page is shown to people by its address first. `true` puts the door back, and its entry under „Was sich geändert hat" comes with it. */
export const HOME_VISION_SHOWN: boolean = false

/**
 * The quiet line under the tiles: how a law comes about, by the name the
 * levels' pages link `/wege` with, and „Begutachtung im Bund in Zahlen". The ways
 * to follow (`SubscribeLinks`) stand under the search.
 */
const WEGE_NAV = SITE_NAV.find((i) => i.id === 'wege')!
/* „Begutachtung im Bund in Zahlen", not the header's „Daten" (maintainer,
 * 11.12.2026): of the six pages behind „Daten" it is the one about the
 * subject, what became of the Begutachtungen, not about the tool; the
 * header keeps „Daten" one click away. Title and address from the Daten
 * registry, so they cannot drift from the page. */
const ZAHLEN_PAGE = DATEN_PAGES.find((p) => p.title === DATEN_TITLE_DE.zahlen)!
export const HOME_MORE_LINKS: readonly HomeLink[] = [
  { label: WEGE_NAME_STEM_DE, href: WEGE_NAV.to },
  { label: ZAHLEN_PAGE.title, href: ZAHLEN_PAGE.path },
]

/** What the levels' tiles count: the subject of their loading and gap sentences, the level's page's. */
const EU_WINDOWS = euBlockDe('eu-vorhaben')

/**
 * The EU's tile: the Commission's open windows, „39 offene Fristen", the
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
 * The Bund's tile: „16 Entwürfe in Begutachtung", the number of „Alle 16
 * offenen Entwürfe" on `/bund` (`bundOpenTotal`). The Ministerialentwürfe
 * carry it: their failure is the tile's. The RIS half failed beside it: the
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
 * The Länder's tile: „25 Entwürfe in Begutachtung", the number of „Alle 25
 * offenen Entwürfe" on `/laender` (`laenderOpenCountOf`,
 * `laenderOpenTotal`), the Länder that could not be read in the notes, as
 * the page names it under its choice „Land", and so the running entries a
 * Land's list names without the Landtag's number, which the total leaves
 * out (23.12.2026). No Land read at all and none open: a
 * failure, as the page's box says it.
 */
export function homeLaenderStatus(state: HalfState, count: LaenderOpenCount | null | undefined): DoorStatus {
  const DRAFTS = LAENDER_BLOCKS_DE.drafts
  const empty = count ? laenderOpenEmptyDe(count.unread.length, count.withoutNumber.length) : null
  if (state === 'failed' || (count && !count.open && count.unread.length >= LAND_CODES.length)) return { kind: 'failed', text: doorFailedDe(DRAFTS) }
  const total = count ? laenderOpenTotal(state, count.open) : undefined
  if (total === undefined || !count) return doorStatus(DRAFTS, 'loading', null)
  const notes = [...unreadLaenderDe(count.unread), ...count.withoutNumber.map((w) => withoutNumberHomeDe(w.land, w.n))]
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

/** The Bund's running Begutachtungen under topics: the list an old `/?thema=` leads to. */
function bundOpenTopicsTarget(topics: readonly string[]): HomeTarget {
  return { path: BUND_DRAFTS_PATH, query: { status: 'open', station: 'begutachtung', thema: topics.length === 1 ? topics[0]! : [...topics] } }
}
