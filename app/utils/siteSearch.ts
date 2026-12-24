/**
 * The site search (`/suche`, 17.11.2026): one field, an answer per list.
 *
 * ONE ANSWER PER LIST, NEVER A POOLED ONE. The lists search different sets
 * by their own rule (`useFullTextSearch` says why that forbids one merged
 * list), so the page answers in groups, each with the list's own count and
 * its first rows, and a link into the list with the term set, where the
 * reader finds the same rows. No ranking across groups, no total.
 *
 * BY LEVEL, TOP DOWN (10.12.2026), as the header orders the site: the EU,
 * the Bund, the Länder (`SITE_LEVELS`). Each level is a heading of its own
 * and its lists stand under it (`SEARCH_LEVELS`), so a list keeps its own
 * name — „Entwürfe, Anträge und Gesetze" under „Bund" and again under „Länder" —
 * and the level says whose it is. There is no choice of sources on this
 * page any more: the Bund's drafts and the Länder's are two lists, as they
 * are two pages, and the EU's acts count with every source, as `/eu-recht` does.
 *
 * THE SAME ROWS AS THE LIST. Every group is computed by its list's own
 * code: the drafts by `useDraftList` with the list's sources
 * (`SEARCH_DRAFT_SOURCES`), the Anliegen by `anliegenSearchRows`, each EU
 * list by its view function and its `haystack`. A count here that differs
 * from the list it links to would be a defect, not a nuance.
 *
 * Without a term the page stands with its field and says what it searches.
 * The term is never stored: the page-view count keeps the path alone
 * (`server/utils/zaehlung/klassen.ts`).
 */
import type { EuActSummary, LandCode } from '#shared/types'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { LAND_CODES } from '#shared/utils/laender'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_VORHABEN_PATH, LAENDER_DRAFTS_PATH, LEVEL_PAGE_NAME_DE, LEVEL_SECTION_NAME_DE, SITE_LEVELS, SITE_LEVEL_LABEL_DE, type SiteLevel } from '#shared/utils/levelPaths'
import { listDe } from './geltendeFassung'
import { formatNumberDe } from '#shared/utils/format'
import { matchesQuery } from '#shared/utils/textMatch'
import type { EntryState, EntryView } from './entryView'
import { EU_ECI_LIST_DE, type EuEciListView } from './euEciList'
import { EU_FENSTER_DE, type EuFensterView } from './euFenster'
import { EU_MAP_HEADING_DE, EU_RESTATING_DE, euActHaystack, euActsRows, euRestatingRows } from './euKarte'
import { EU_UMSETZUNG_DE, type EuUmsetzungView } from './euUmsetzung'

/** One row of an answer: what the list's row shows first — title, what it is, where it stands. */
export interface SearchHit {
  key: string
  /** The monitor's page; null where it has none (then `href`). */
  to: string | null
  href: string | null
  title: string
  /** What it is and which one: „Ministerialentwurf 132/ME", „Öffentliche Konsultation · Richtlinie". */
  detail: string | null
  state: EntryState
}

/** The rows a group shows before its link into the list. */
export const SEARCH_HITS_SHOWN = 5
/** Below this many characters the page shows its hint, no answers (`/suche`). */
export const SEARCH_MIN_LEN = 2
/** The pause after the last keystroke before the answers follow (`/suche`). */
export const SEARCH_TYPING_MS = 400

const count = (n: number) => `${formatNumberDe(n)} Treffer`

export const SEARCH_DE = {
  title: PAGE_NAME_DE['/suche'],
  /** What is searched, top down by level as the groups answer (`SEARCH_GROUPS`, 10.12.2026). */
  lede: 'Im EU-Recht, in den Entwürfen und Gesetzen von Bund und Ländern und in den Anliegen an die EU und an den Bund.',
  /** The two kinds a level's pages list, true at every level (10.12.2026; the words of the levels' switch „Entwürfe | Anliegen" while it stood). */
  field: 'Entwürfe und Anliegen durchsuchen',
  submit: 'Suchen',
  /** Before a term: what one can type. */
  hint: 'Ein Wort genügt: ein Thema, ein Gesetz oder eine Nummer wie „132/ME“. Die Treffer erscheinen beim Tippen.',
  count,
  noMatch: (q: string) => `Nichts passt zu „${q}“.`,
  /** Where the box's head names a match that has no row (an entry a Land's list gives without its number): „Nichts passt" would deny it. */
  noOtherMatch: (q: string) => `Sonst passt nichts zu „${q}“.`,
  /** The link under a group's rows, into the list with the term set. */
  allIn: (n: number, list: string) => (n > SEARCH_HITS_SHOWN ? `Alle ${formatNumberDe(n)} in ${list}` : `In ${list} ansehen`),
  drafts: {
    heading: 'Entwürfe, Anträge und Gesetze',
  },
  /**
   * The Bund's drafts' second answer (11.12.2026): the documents of the
   * Bund's drafts of the period and its Regierungsvorlagen, RIS's search,
   * as the list's block „Außerdem im Volltext …" on `/bund/entwuerfe`, in
   * plainer words.
   */
  fullText: {
    heading: 'Außerdem im Text der Entwürfe und Regierungsvorlagen',
    scope: 'Alle Dokumente der Entwürfe, die der Bund in dieser Gesetzgebungsperiode in Begutachtung geschickt hat – Text, Erläuterungen, Gegenüberstellung, Anhänge –, und seiner Regierungsvorlagen mit ihren Erläuterungen. Gesucht werden ganze Wörter, „Klima*“ findet auch zusammengesetzte.',
    tooShort: (min: number) => `Im Text der Entwürfe und Regierungsvorlagen wird ab ${min} Zeichen gesucht.`,
    loading: 'Im Text der Entwürfe und Regierungsvorlagen wird gesucht …',
    loaded: 'Die Suche im Text der Entwürfe und Regierungsvorlagen ist abgeschlossen.',
    /** A `GapNote` sentence after its lead word. */
    failed: 'die Suche im Text der Entwürfe und Regierungsvorlagen im RIS. Die Treffer oben sind davon nicht betroffen.',
    allAbove: 'Alle Treffer im Text stehen schon oben unter „Entwürfe, Anträge und Gesetze“, jeder mit seiner Fundstelle.',
    /** Followed by a link to RIS's own search, as on the list. */
    none: (q: string, corpus: string) => `„${q}“ kommt in den Dokumenten ${corpus} nicht vor. Frühere Perioden bis 2004 durchsucht das`,
    noneLink: 'RIS selbst',
  },
  anliegen: {
    scope: 'In der laufenden Gesetzgebungsperiode, offene und erledigte.',
  },
  eu: {
    /** The lists without a hit, in one line rather than a box each. */
    noneIn: (headings: readonly string[]) => `Nichts gefunden in: ${listDe(headings)}.`,
  },
} as const

/** The EU's lists, which share one answer component (`SearchEuGroup`). */
export type EuSearchGroupId = 'fenster' | 'umsetzung' | 'akte' | 'wiederholt' | 'eci'
export type SearchGroupId = EuSearchGroupId | 'bund-entwuerfe' | 'bund-anliegen' | 'laender-entwuerfe'

/** One list the search answers for, and where its answer links. */
export interface SearchGroup {
  id: SearchGroupId
  level: SiteLevel
  /** The list's own name, under its level's heading. */
  heading: string
  /** The list's page. */
  path: string
  /** Where the list stands on its page; null where the page is the list. */
  anchor: string | null
  /** The link's words for the list: „In {list} ansehen". */
  list: string
  /** What the link carries beside the term. */
  query?: Readonly<Record<string, string>>
}

/* „In dieser Liste ansehen": the link stands under the list's own heading,
 * so it names no page, and is true on each of the EU's three pages. */
const EU_LIST = 'dieser Liste'

/**
 * Every list, top down: the EU's (the Commission's windows on `/eu/vorhaben`, the
 * three lists of „EU-Recht in Österreich", `EU_COUNTRY_PATH`, then the
 * Citizens' Initiatives on `/eu/anliegen`, 10.12.2026), the
 * Bund's drafts and its Anliegen, the Länder's drafts. The Anliegen link
 * carries `alle=1`: the search counts open and closed ones, the list's
 * default shows the open ones only (`SearchAnliegenGroup`).
 */
export const SEARCH_GROUPS: readonly SearchGroup[] = [
  { id: 'fenster', level: 'eu', heading: EU_FENSTER_DE.heading, path: EU_VORHABEN_PATH, anchor: 'eu-fenster', list: EU_LIST },
  { id: 'umsetzung', level: 'eu', heading: EU_UMSETZUNG_DE.heading, path: EU_COUNTRY_PATH, anchor: 'eu-umsetzung', list: EU_LIST },
  { id: 'akte', level: 'eu', heading: EU_MAP_HEADING_DE, path: EU_COUNTRY_PATH, anchor: 'eu-akte-heading', list: EU_LIST },
  { id: 'wiederholt', level: 'eu', heading: EU_RESTATING_DE.heading, path: EU_COUNTRY_PATH, anchor: 'eu-wiederholt-heading', list: EU_LIST },
  { id: 'eci', level: 'eu', heading: EU_ECI_LIST_DE.heading, path: EU_ANLIEGEN_PATH, anchor: null, list: EU_LIST },
  { id: 'bund-entwuerfe', level: 'bund', heading: SEARCH_DE.drafts.heading, path: BUND_DRAFTS_PATH, anchor: null, list: `der Liste der ${LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH]}` },
  { id: 'bund-anliegen', level: 'bund', heading: LEVEL_SECTION_NAME_DE[BUND_ANLIEGEN_PATH], path: BUND_ANLIEGEN_PATH, anchor: null, list: 'den Anliegen', query: { alle: '1' } },
  { id: 'laender-entwuerfe', level: 'laender', heading: SEARCH_DE.drafts.heading, path: LAENDER_DRAFTS_PATH, anchor: null, list: `der Liste der ${LEVEL_PAGE_NAME_DE[LAENDER_DRAFTS_PATH]}` },
]

/** The levels as the page heads them, each with its lists. */
export const SEARCH_LEVELS: readonly { level: SiteLevel; heading: string; groups: readonly SearchGroup[] }[] =
  SITE_LEVELS.map((level) => ({ level, heading: SITE_LEVEL_LABEL_DE[level], groups: SEARCH_GROUPS.filter((g) => g.level === level) }))

export function searchGroup(id: SearchGroupId): SearchGroup {
  return SEARCH_GROUPS.find((g) => g.id === id)!
}

/** The link under a group's answer: its list with the term set. */
export function searchGroupLink(group: SearchGroup, q: string): { path: string; query: Record<string, string>; hash?: string } {
  return { path: group.path, query: { q, ...group.query }, ...(group.anchor ? { hash: `#${group.anchor}` } : {}) }
}

/** A list without a term, as the empty page links it (`DoorRow`'s `href`): its page, at the list, with what it carries beside the term. */
export function searchGroupPlainLink(group: SearchGroup): string {
  const query = new URLSearchParams(group.query).toString()
  return `${group.path}${query ? `?${query}` : ''}${group.anchor ? `#${group.anchor}` : ''}`
}

/**
 * The sources of the two draft lists, as their pages have them: the Bund
 * alone, and the nine Länder without the Bund. Fixed: the source is the
 * page (`/bund/entwuerfe`, `/laender/alle`), there is no choice to read.
 */
export const SEARCH_DRAFT_SOURCES: Record<'bund-entwuerfe' | 'laender-entwuerfe', { bund: boolean; laender: readonly LandCode[] }> = {
  'bund-entwuerfe': { bund: true, laender: [] },
  'laender-entwuerfe': { bund: false, laender: LAND_CODES },
}

export function hitOfEntry(v: EntryView): SearchHit {
  const detail = [v.kindLabel, v.citation && !v.kindLabel.includes(v.citation) ? v.citation : null].filter(Boolean).join(' ')
  return { key: v.key, to: v.to, href: v.href, title: v.title, detail: detail || null, state: v.state }
}

/** One of the EU's lists as an answer: its hits, or null where its source could not be read. */
export interface EuSearchAnswer {
  group: SearchGroup
  hits: SearchHit[] | null
}

const hit = (key: string, to: string, title: string, detail: string | null, state: EntryState): SearchHit =>
  ({ key, to, href: null, title, detail, state })

/** „Jetzt offen: Rückmeldung an die Kommission" — its default tab, „Alle". */
export function fensterSearch(view: EuFensterView | null, q: string): EuSearchAnswer {
  return {
    group: searchGroup('fenster'),
    hits: view?.tabs
      ? view.tabs.alle
          .filter((r) => matchesQuery(r.haystack, q))
          .map((r) => hit(r.key, r.path, r.title, [r.stage, r.act].filter(Boolean).join(' · '), r.state))
      : null,
  }
}

/** „Jetzt unterstützbar: Europäische Bürgerinitiativen" — one list, no tabs. */
export function eciSearch(view: EuEciListView | null, q: string): EuSearchAnswer {
  return {
    group: searchGroup('eci'),
    hits: view?.rows
      ? view.rows.filter((r) => matchesQuery(r.haystack, q)).map((r) => hit(r.key, r.path, r.title, 'Europäische Bürgerinitiative', r.state))
      : null,
  }
}

/**
 * The directives to transpose, both tabs, without the Commission's
 * delegated and implementing ones — the list's default chip. A seeded
 * search opens the list on the tab that holds a hit (`EuUmsetzungList`).
 */
export function umsetzungSearch(view: EuUmsetzungView | null, q: string): EuSearchAnswer {
  return {
    group: searchGroup('umsetzung'),
    hits: view?.tabs
      ? [...view.tabs.laufend, ...view.tabs.abgelaufen]
          .filter((r) => !r.commission && matchesQuery(r.haystack, q))
          .map((r) => hit(r.key, r.path, r.label, r.subject, r.state))
      : null,
  }
}

/**
 * The acts drafts implement, and apart the acts they only restate, with
 * every source, as `/eu-recht` lists them (10.12.2026): the Bund's drafts and
 * all nine Länder's. Until then they followed the site's source choice
 * (`filterEuActs`); with every source that filter keeps every act, since
 * an act stands in the map only through a draft of the Bund or a Land, so
 * no filter applies. `builtAt: null` — the map not built yet — is no hit
 * list but a gap.
 */
export function actSearch(
  data: { builtAt: string | null; acts: readonly EuActSummary[]; restatingOnly: readonly EuActSummary[] } | null,
  q: string,
  today: string,
): [EuSearchAnswer, EuSearchAnswer] {
  const ready = !!data?.builtAt
  const matching = (acts: readonly EuActSummary[]) => acts.filter((a) => matchesQuery(euActHaystack(a), q))
  const rowHit = (r: ReturnType<typeof euActsRows>[number]) => hit(r.key, r.path, r.label, r.subject, r.state)
  return [
    { group: searchGroup('akte'), hits: ready ? euActsRows({ acts: matching(data!.acts) }).map(rowHit) : null },
    { group: searchGroup('wiederholt'), hits: ready ? euRestatingRows({ restatingOnly: matching(data!.restatingOnly) }, today).map(rowHit) : null },
  ]
}
