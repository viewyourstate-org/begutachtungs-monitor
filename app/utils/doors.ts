/**
 * The homepage's doors (16.11.2026): the ways of taking part that are open
 * today, one per row, each with what is open and the list it leads to —
 * `/wege` made live.
 *
 * GROUPED BY LEVEL since 10.12.2026: the header names the levels, EU · Bund
 * · Länder, and every list below it holds one level, so each list's
 * controls apply to all its rows. The homepage is the one place that
 * crosses the levels, and it does so under the header's own words: each
 * door carries its level (`SiteLevel`), and `DOORS` runs top down. The page used to be organised along one object's
 * stations (a draft's: Begutachtung, Regierungsvorlage, Beschluss,
 * Kundmachung); four objects with four rails take part now (a draft, an
 * Anliegen an das Parlament, an EU act, a European Citizens' Initiative),
 * so the page opens with where to act, and the following comes after.
 *
 * ONE GRID since 10.12.2026 (`homeDoorGroups` × `homeFollowGroups`): the
 * levels are its rows, „Jetzt mitreden" and „Was daraus wurde" its columns,
 * every door and every item one row. Two chapters times three levels had
 * made six groups, each level heading twice; the grid says level and
 * question for every way in at one glance. Under it the page lists only the
 * open drafts, the Bund's and the Länder's.
 *
 * Every door is data here, tagged with its jurisdiction (`WegeJurisdiction`),
 * so a second country later is configuration — its doors with its own tag —
 * and no label, link or host name stands in the template.
 *
 * THE RULES OF A DOOR'S COUNT (docs/decisions.md, „The homepage"):
 * - shown only once its source answered; while it is on its way the page's
 *   loading words (`blockStateLine`), after a failure a gap sentence
 *   („Gerade nicht abrufbar: …"), never a zero and never silence;
 * - a true zero is said in words, and the row still links to its list;
 * - the number is the one the linked list states for the same set, derived
 *   by the function that list derives it with. Where no such function gives
 *   one number, the door says that it is possible, in words without a number
 *   (`parlament`, below).
 *
 * The German copy of the homepage lives here too (`HOME_DE`), so a second
 * language replaces this module's strings and not the template.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { AnliegenListResponse, DashboardSecondRound, DraftSummary, EuActsResponse, EuBuergerinitiativenResponse, EuFensterResponse, LandCode, LandConsultation, LandSourceState } from '#shared/types'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { LAND_CODES, LAND_NAME, landStationsReason } from '#shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_PATH,
  EU_COUNTRY_PATH,
  LAENDER_PATH,
  SITE_LEVELS,
  SITE_LEVEL_LABEL_DE,
  landListPath,
  type SiteLevel,
} from '#shared/utils/levelPaths'
import { topicMatches } from '#shared/utils/topics'
import { anliegenOpenCount, anliegenUnreadDe } from './anliegenView'
import type { HalfState } from './draftFilters'
import { EU_ECI_LIST_DE, euEciListView } from './euEciList'
import { EU_FENSTER_DE, euFensterView } from './euFenster'
import { EU_MAP_HEADING_DE, incompleteNoteDe } from './euKarte'
import { EU_UMSETZUNG_DE } from './euUmsetzung'
import { listDe } from './geltendeFassung'
import { blockStateLine } from './lateBlocks'
import { SECOND_ROUND_WINDOW } from './spine'
import { topicQuery } from './topics'
import { EU_BUERGERINITIATIVEN_HREF, EU_FENSTER_HREF, WEGE_PATH, WEGE_STATE, type WegeJurisdiction } from './wege'

/* ------------------------------------------------------------------ */
/* The page's own words                                                */
/* ------------------------------------------------------------------ */

/**
 * The header and the two chapter heads. The title still leads with the
 * product name: the homepage is what a search for the name finds.
 */
export const HOME_DE = {
  title: 'Begutachtungs-Monitor · Wo Sie bei Gesetzen mitreden können',
  /** The shared preview's title: the name, then the promise. */
  ogTitle: 'Begutachtungs-Monitor – wo Sie bei Gesetzen mitreden können',
  description:
    'Wo Sie bei Gesetzen mitreden können – Begutachtungen von Bund und Ländern, Regierungsvorlagen, Anliegen an das Parlament, die EU – und was aus jedem Entwurf wurde.',
  h1: 'Wo Sie bei Gesetzen mitreden können – und was daraus wird',
  /**
   * The lede, one sentence per thought: where, who may, what follows. The
   * first is short since 16.11.2026: it named every door below one by one,
   * and the doors say that themselves, in the grid under the lede.
   */
  lede: [
    // The levels top down, as the header names them (10.12.2026).
    'Bei Gesetzen von EU, Bund und Ländern: wo Sie jetzt mitreden können.',
    'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
    'Und was danach aus jedem Entwurf wurde – Regierungsvorlage, Beschluss, Gesetzblatt –, soweit Bund und Länder es veröffentlichen.',
  ],
  /**
   * The grid's name (10.12.2026), for assistive technology only: an h2 the
   * eye does not need, since the two column heads and the level words say
   * what the grid is. It keeps the outline h1 → h2 → level → question.
   */
  gridHeading: 'EU, Bund und Länder im Überblick',
  /** The grid's two columns: the two questions, at every level. */
  actHeading: 'Jetzt mitreden',
  followHeading: 'Was daraus wurde',
  /** The chapter under the grid: the open drafts, the Bund's and the Länder's (10.12.2026). */
  openHeading: 'Jetzt in Begutachtung',
  wegeLink: { label: 'Alle Wege der Gesetzgebung', href: WEGE_PATH },
} as const

/**
 * The homepage's list boxes in words: the loading line in the rows' place
 * (`ListBoxState`) and the open lists' empty states.
 */
export const HOME_LIST_DE = {
  openLoading: 'Offene Entwürfe werden geladen …',
  laenderLoading: 'Offene Entwürfe der Länder werden geladen …',
  /** The Bund's open list, every half answered and none open. */
  bundOpenEmpty: 'Derzeit ist beim Bund keine Begutachtung offen',
  /** Under both open lists' empty state, before the ways to follow. */
  openEmptyNext: 'Neue Entwürfe erscheinen hier, sobald sie zur Begutachtung aufliegen.',
} as const

/* ------------------------------------------------------------------ */
/* The doors                                                           */
/* ------------------------------------------------------------------ */

export type DoorId = 'eu-rueckmeldung' | 'eu-buergerinitiative' | 'begutachtung' | 'parlament' | 'anliegen' | 'laender-begutachtung'

export interface Door {
  id: DoorId
  /** Whose way it is: the country's (`WEGE_STATE`) or the EU's. */
  jurisdiction: WegeJurisdiction
  /** The header's level the door stands under on the page (10.12.2026). */
  level: SiteLevel
  /** A verb phrase: what the reader can do. */
  label: string
  /** The list behind the door, which states the same count. */
  href: string
  /** One sentence under the label, where the label needs one; else null. */
  note: string | null
  /**
   * What is counted, as the subject of the page's loading and gap sentences
   * („Die offenen Fristen der Kommission werden noch geladen.").
   */
  subject: string
}

/** The open lists' filter: the running Begutachtungen, as the lists name them. */
const OPEN_BEGUTACHTUNG_QUERY = '?status=open&station=begutachtung'

/**
 * Top down by level, the header's order (10.12.2026): the EU's two, the
 * Bund's three, the Länder's one. Until then the country's three came
 * first and the EU's last, in the order a law is made, nearest first. The
 * Bund's and the Länder's „Stellung nehmen zu einem Entwurf" share the
 * label: the level beside each says whose. Each is a row since 10.12.2026,
 * with its count; its open list stands under the grid.
 *
 * „Ein Anliegen … unterstützen oder Stellung nehmen", not „Petition oder
 * Bürgerinitiative unterstützen": the count is the list's „offen", which
 * holds the Volksbegehren too — a Stellungnahme, no Unterstützung, here
 * (decisions.md, „Anliegen an den Nationalrat") — and „offen" comes from
 * list 143, which never opens a door by itself; which of the two an item
 * takes is said on its page.
 */
export const DOORS: readonly Door[] = [
  {
    id: 'eu-rueckmeldung',
    jurisdiction: 'eu',
    level: 'eu',
    label: 'Rückmeldung an die EU-Kommission geben',
    href: EU_FENSTER_HREF,
    note: null,
    subject: 'Die offenen Fristen der Kommission',
  },
  {
    id: 'eu-buergerinitiative',
    jurisdiction: 'eu',
    level: 'eu',
    label: 'Europäische Bürgerinitiative unterstützen',
    href: EU_BUERGERINITIATIVEN_HREF,
    note: null,
    subject: 'Die Initiativen in der Sammlung',
  },
  {
    id: 'begutachtung',
    jurisdiction: WEGE_STATE,
    level: 'bund',
    label: 'Stellung nehmen zu einem Entwurf',
    href: `${BUND_PATH}${OPEN_BEGUTACHTUNG_QUERY}`,
    note: null,
    subject: 'Die offenen Entwürfe',
  },
  {
    id: 'parlament',
    jurisdiction: WEGE_STATE,
    level: 'bund',
    label: 'Stellung nehmen im Parlament',
    // The tab „Parlament / Landtag" alone (16.11.2026): the door's words and
    // the tab agree, and most of its rows stand there — every motion from
    // its Einlangen, a Vorlage once the Nationalrat has decided. The Vorlagen
    // the Nationalrat still has stand under „Regierungsvorlage"; the list
    // points there with their count (`otherStationPointerDe`). A link naming
    // both tabs was tried the same day and dropped: two tabs selected at
    // once is a state no control of the list can produce.
    href: `${BUND_PATH}?status=open&station=parlament`,
    // The sentence of the section „Jetzt im Parlament" this row replaces:
    // where a Stellungnahme goes, never what it achieves (decisions.md, „Copy
    // about statements on a Regierungsvorlage"), and how long it is possible.
    note: `Auch zu einer Regierungsvorlage kann Stellung genommen werden – freigegebene Stellungnahmen gehen an die parlamentarischen Klubs. ${SECOND_ROUND_WINDOW}`,
    subject: 'Die Vorlagen, zu denen Stellung genommen werden kann,',
  },
  {
    id: 'anliegen',
    jurisdiction: WEGE_STATE,
    level: 'bund',
    label: 'Ein Anliegen an das Parlament unterstützen oder Stellung nehmen',
    href: BUND_ANLIEGEN_PATH,
    note: 'Petitionen, Bürgerinitiativen und Volksbegehren, die der Nationalrat gerade behandelt.',
    subject: 'Die offenen Anliegen',
  },
  {
    id: 'laender-begutachtung',
    jurisdiction: WEGE_STATE,
    level: 'laender',
    label: 'Stellung nehmen zu einem Entwurf',
    // The list of all nine, as the row counts them; the box under the grid
    // narrows its own link to the Länder in view (`laenderDoorHead`).
    href: `${LAENDER_PATH}${OPEN_BEGUTACHTUNG_QUERY}`,
    note: null,
    subject: 'Die offenen Entwürfe der Länder',
  },
]

/** The doors under each level heading, top down; a level without a door is left out. */
export function homeDoorGroups(): { level: SiteLevel; label: string; doors: Door[] }[] {
  return SITE_LEVELS
    .map((level) => ({ level, label: SITE_LEVEL_LABEL_DE[level], doors: DOORS.filter((d) => d.level === level) }))
    .filter((g) => g.doors.length > 0)
}

export function homeDoorOf(id: DoorId): Door {
  const door = DOORS.find((d) => d.id === id)
  if (!door) throw new Error(`unknown door ${id}`)
  return door
}

/**
 * The Bund's open list under the topics ticked in its head (03.12.2026,
 * `TopicChips`, `?thema=` on the homepage): the open Ministerialentwürfe
 * that carry any of them, by the list's predicate (`topicMatches`). None
 * ticked, or the topics not at hand: the rows as they are — the page then
 * says they stand unfiltered.
 *
 * THE COUNT IS THE LIST'S (`docs/decisions/lists.md`): these rows are every
 * running Frist of the period, the carried-over ones included, as
 * `/api/drafts` without a period gathers them, and the door's link opens
 * its own list, `status=open&station=begutachtung`, with the same topics
 * (`openDoorHref`) — not `status=open` alone, which adds the drafts whose
 * Regierungsvorlage takes Stellungnahmen and which these rows do not hold.
 * So the box's total under a topic is the number of rows its link opens,
 * by the door's own equivalence: a running Frist stands at the Begutachtung.
 */
export function openDraftsUnder<T extends Pick<DraftSummary, 'topics'>>(open: readonly T[], chosen: readonly string[], available: boolean): T[] {
  return available ? open.filter((d) => topicMatches(d.topics, chosen)) : [...open]
}

/**
 * The Bund's open list with the chosen topics, each its own `thema`, in
 * the order chosen (already the menu's, `topicsFromQuery`). No sources
 * since 10.12.2026: `/bund` holds the Bund's drafts alone.
 */
export function openDoorHref(chosen: readonly string[]): string {
  return `${homeDoorOf('begutachtung').href}${chosen.map((t) => `&${topicQuery(t)}`).join('')}`
}

/* ------------------------------------------------------------------ */
/* The Länder's open list                                              */
/* ------------------------------------------------------------------ */

/**
 * The Länder the box shows (10.12.2026): those the reader chose
 * (`useSourceChoice`, cookie `quellen`, `?quellen=`), and all nine while
 * none is chosen. The stored choice keeps its format; only its reading
 * here changed — until then no Land chosen meant no Land shown, and 25 open
 * drafts of the Länder stood behind a chip nobody had to press for the
 * Bund's 14. In the nine's order.
 */
export function laenderInView(chosen: readonly LandCode[]): LandCode[] {
  return chosen.length ? LAND_CODES.filter((land) => chosen.includes(land)) : [...LAND_CODES]
}

/** The box's way out: where it leads, what it is „Alle …" of, and the number, where it stands. */
export interface LaenderDoorHead {
  href: string
  noun: string
  total: number | undefined
}

/**
 * The Länder box's heading link (10.12.2026), by the door's rule: the
 * number stands only once the Länder answered, and only where the linked
 * list holds the same set. All nine in view: the Länder's list. One: that
 * Land's list. Some: the Länder's list without a number, because it would
 * hold the other Länder's drafts too.
 */
export function laenderDoorHead(chosen: readonly LandCode[], state: HalfState, open: number): LaenderDoorHead {
  const inView = laenderInView(chosen)
  const total = state === 'ready' ? open : undefined
  if (inView.length === LAND_CODES.length) return { href: homeDoorOf('laender-begutachtung').href, noun: 'offenen Entwürfe', total }
  if (inView.length === 1) return { href: `${landListPath(inView[0]!)}${OPEN_BEGUTACHTUNG_QUERY}`, noun: 'offenen Entwürfe', total }
  return { href: homeDoorOf('laender-begutachtung').href, noun: 'offenen Entwürfe der Länder', total: undefined }
}

/**
 * Each Land's open drafts in the answer, for the chooser's chips; only the
 * Länder whose source answered, so a Land that could not be read carries
 * no number rather than a zero.
 */
export function laenderOpenCounts(items: readonly Pick<LandConsultation, 'land'>[], sources: readonly Pick<LandSourceState, 'land' | 'state'>[]): Partial<Record<LandCode, number>> {
  const counts: Partial<Record<LandCode, number>> = {}
  for (const s of sources) if (s.state === 'ok') counts[s.land] = 0
  for (const item of items) if (counts[item.land] !== undefined) counts[item.land]! += 1
  return counts
}

/**
 * The Länder box without rows, every Land in view answered or named as
 * unreadable above the box: none open, in words true for what is in view.
 * Null where no Land in view could be read — the box then shows the
 * failure, never „keine offen".
 */
export function laenderOpenEmptyDe(inView: number, unreadable: number): string | null {
  if (unreadable >= inView) return null
  const all = inView === LAND_CODES.length
  if (unreadable === 0) {
    if (all) return 'Derzeit ist in keinem Land eine Begutachtung offen.'
    return inView === 1
      ? 'Derzeit ist im gewählten Land keine Begutachtung offen.'
      : 'Derzeit ist in den gewählten Ländern keine Begutachtung offen.'
  }
  const rest = inView - unreadable
  if (all) return rest === 1 ? 'Im übrigen Land ist derzeit keine Begutachtung offen.' : 'In den übrigen Ländern ist derzeit keine Begutachtung offen.'
  return rest === 1 ? 'Im übrigen gewählten Land ist derzeit keine Begutachtung offen.' : 'In den übrigen gewählten Ländern ist derzeit keine Begutachtung offen.'
}

/**
 * The open list's empty box under a choice no open draft carries — a
 * bookmark weeks later. Said only while the topics are at hand: an absence
 * is claimed only with proof.
 */
export function openTopicsEmptyDe(chosen: number): string {
  return chosen === 1
    ? 'Derzeit trägt kein offener Ministerialentwurf dieses Thema.'
    : 'Derzeit trägt kein offener Ministerialentwurf eines dieser Themen.'
}

/* ------------------------------------------------------------------ */
/* What a door says about what is open                                 */
/* ------------------------------------------------------------------ */

/**
 * A source's answer, as the door reads it: what is open in words (null
 * where its notes are all it can say — the Anliegen while a kind is
 * unread), and the notes the target list shows
 * beside the same count. `unread`: the answer came and says the source
 * could not be read — a failure, never a zero. `open`: something is open
 * behind the door today, so the row may show its status as the list's blue
 * chip („you can do something here"); a „Derzeit kein …" stays plain text.
 */
export type DoorAnswer = { text: string | null; notes: string[]; open: boolean } | 'unread'

/**
 * Where a door stands, for the row: on its way, failed (a gap sentence),
 * or answered.
 */
export type DoorStatus =
  | { kind: 'loading'; text: string }
  | { kind: 'failed'; text: string }
  | { kind: 'answered'; text: string | null; notes: string[]; open: boolean }

/** The door's gap sentence: „Gerade nicht abrufbar: die offenen Fristen der Kommission." */
export function doorFailedDe(door: Pick<Door, 'subject'>): string {
  const subject = door.subject.replace(/,$/, '')
  return gapDe('unavailable', `${subject.charAt(0).toLowerCase()}${subject.slice(1)}.`)
}

/**
 * The row's status from the block's state (`halfState`) and the answer
 * read through the door's own function below. `off` never reaches a door:
 * every door is always asked.
 */
export function doorStatus(door: Pick<Door, 'subject'>, state: HalfState, answer: DoorAnswer | null): DoorStatus {
  if (state === 'failed' || answer === 'unread') return { kind: 'failed', text: doorFailedDe(door) }
  if (state !== 'ready' || !answer) {
    return { kind: 'loading', text: blockStateLine(door.subject, 'plural', 'loading') ?? '' }
  }
  return { kind: 'answered', text: answer.text, notes: answer.notes, open: answer.open }
}

/**
 * Stellung nehmen im Parlament — „Derzeit möglich", NO FIGURE, where some
 * are open (16.11.2026). The list behind the door
 * (`/bund?status=open&station=parlament`) states no single number for this
 * set: its count line splits it by kind (`draftCountLabel`), a Vorlage that
 * carries a Ministerialentwurf stands there as that Ministerialentwurf, and
 * the rows at „Parlament" stand under the next tab. A figure here would be
 * one the linked page never prints. So the row says in words that a
 * Stellungnahme is possible — an empty right side read as a row still
 * loading — and the zero, the same on both sides, in words too.
 *
 * Vorlagen whose record could not be read (`unread`, 05.12.2026) get the
 * Anliegen door's gap sentence, and while there are any the zero is not
 * said: an absence needs its proof.
 */
export function parlamentDoorAnswer(r: Pick<DashboardSecondRound, 'items' | 'unread'>): DoorAnswer {
  const notes = r.unread ? [gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(r.unread, 'Vorlage', 'Vorlagen')}.`)] : []
  if (r.items.length) return { text: 'Derzeit möglich', notes, open: true }
  return { text: notes.length ? null : 'Derzeit zu keiner Vorlage möglich', notes, open: false }
}

/**
 * Anliegen: the list's own „N offen" (`anliegenCountLineDe`, counted by
 * `anliegenOpenCount`), with the list's gap sentences for a kind whose list
 * did not arrive and for rows whose participation was not read. No „keines
 * offen" while either is so: an absence needs its proof.
 */
export function anliegenDoorAnswer(r: AnliegenListResponse): DoorAnswer {
  const { open, unknown, unreadKinds } = anliegenOpenCount(r)
  const notes = [
    ...anliegenUnreadDe(unreadKinds, 'alle'),
    ...(unknown ? [gapDe('unreadable', `ob Unterstützung und Stellungnahme möglich sind, bei ${formatNumberDe(unknown)} Anliegen.`)] : []),
  ]
  if (open) return { text: `${formatNumberDe(open)} offen`, notes, open: true }
  return { text: notes.length ? null : 'Derzeit kein Anliegen offen', notes, open: false }
}

/**
 * The Commission's feedback windows: the list's count line on its first tab
 * („Alle", `euFensterView`, `EU_FENSTER_DE.count`), and its note where the
 * page cap cut what was read. A portal that could not be read is a failure.
 */
export function fensterDoorAnswer(r: EuFensterResponse): DoorAnswer {
  const view = euFensterView(r)
  if (!view.tabs) return 'unread'
  const notes = view.cut ? [gapDe('outOfScope', view.cut)] : []
  return { text: view.counts.alle ? EU_FENSTER_DE.count(view.counts.alle) : 'Derzeit keine offene Frist', notes, open: view.counts.alle > 0 }
}

/**
 * Where the Bund's „Stellung nehmen zu einem Entwurf" stands (10.12.2026):
 * its rows are the dashboard's Ministerialentwürfe and the RIS half
 * together, so the number waits for both, as the box's „Alle N offenen
 * Entwürfe" does (`settledCount`). Only the dashboard's failure is the
 * door's; a failed RIS half is said in the answer (`bundOpenDoorAnswer`).
 */
export function bundOpenDoorState(dashboard: HalfState, ris: HalfState): HalfState {
  if (dashboard === 'failed') return 'failed'
  return dashboard === 'loading' || ris === 'loading' ? 'loading' : 'ready'
}

/**
 * The Bund's open drafts as a row (10.12.2026): the number the box's link
 * states with no topic chosen (`draftRows` over both halves), as „N offen".
 * While the RIS half failed the linked list would hold rows this page does
 * not know, so no number then, and its gap sentence instead.
 */
export function bundOpenDoorAnswer(open: number, risFailed: boolean): DoorAnswer {
  if (risFailed) return { text: null, notes: [gapDe('unavailable', 'die Verordnungsentwürfe aus dem RIS.')], open: false }
  if (open) return { text: `${formatNumberDe(open)} offen`, notes: [], open: true }
  return { text: 'Derzeit keine Begutachtung offen', notes: [], open: false }
}

/**
 * The Länder's open drafts as a row (10.12.2026): all nine, whatever the
 * reader chose for the box below — the grid is the site's overview, the box
 * the reader's view. The number is the box's for all nine
 * (`laenderDoorHead([], …)`), so the one `/laender` states. A Land the
 * answer does not name or could not read is named, by its lead word, and
 * while any is, no zero is claimed; none read at all is a failure.
 */
export function laenderOpenDoorAnswer(open: number, sources: readonly Pick<LandSourceState, 'land' | 'state'>[]): DoorAnswer {
  const states = LAND_CODES.map((land) => ({ land, state: sources.find((s) => s.land === land)?.state ?? 'unavailable' }))
  if (states.every((s) => s.state !== 'ok')) return 'unread'
  const notes = (['unavailable', 'unreadable'] as const).flatMap((kind) => {
    const names = states.filter((s) => s.state === kind).map((s) => LAND_NAME[s.land])
    return names.length ? [gapDe(kind, `${listDe(names)}.`)] : []
  })
  const total = laenderDoorHead([], 'ready', open).total ?? 0
  if (total) return { text: `${formatNumberDe(total)} offen`, notes, open: true }
  return { text: notes.length ? null : 'Derzeit keine Begutachtung offen', notes, open: false }
}

/** The Citizens' Initiatives in collection: the list's count line (`euEciListView`, `EU_ECI_LIST_DE.count`). */
export function eciDoorAnswer(r: EuBuergerinitiativenResponse): DoorAnswer {
  const view = euEciListView(r)
  if (!view.rows) return 'unread'
  return { text: view.rows.length ? EU_ECI_LIST_DE.count(view.rows.length) : 'Derzeit keine Initiative in der Sammlung', notes: [], open: view.rows.length > 0 }
}

/* ------------------------------------------------------------------ */
/* What became of it                                                   */
/* ------------------------------------------------------------------ */

/**
 * „Was daraus wurde", the grid's second column (10.12.2026): per level the
 * rows to the lists that follow what became of a draft, each a row in the
 * doors' grammar (`DoorRow`). Until 10.12.2026 the Bund's two and the
 * Länder's newest laws were lists of their own on the homepage; they stand
 * on the lists the rows lead to.
 *
 * A row with a number has its request on the page (`followStatus`); a row
 * without one stands answered with no status — the list behind it shows the
 * newest, not a count the page could state without asking for the list.
 * Another row is one entry here, plus its request and its block on the page.
 */
export type FollowId = 'eu-umsetzung' | 'eu-akte' | 'bund-kundgemacht' | 'bund-mitgeredet' | 'laender-kundgemacht'

export interface FollowItem {
  id: FollowId
  level: SiteLevel
  /** The row's label: the heading of the list it leads to. */
  label: string
  /** The list behind the row. */
  href: string
  /** What is counted, for the row's loading and gap sentences. */
  subject: string
  /** Gap sentences that stand under the row whatever its source answers: what the list behind it cannot hold. */
  gaps?: readonly string[]
}

/**
 * The Länder the monitor does not follow to the Landesgesetzblatt, named
 * once in the gap wording of the chips' reason (`landStationsReason` for
 * `bgbl`): „Nicht im Monitor: die Entwürfe von Niederösterreich und
 * Vorarlberg, sobald ihre Begutachtung endet." Null where there is none.
 */
export function laenderNotToBgblDe(lands: readonly LandCode[]): string | null {
  const out = lands.filter((land) => landStationsReason(land, ['bgbl']))
  if (!out.length) return null
  return gapDe('outOfScope', `die Entwürfe von ${listDe(out.map((land) => LAND_NAME[land]))}, sobald ihre Begutachtung endet.`)
}

/** The rows of the Bund's and the Länder's newest laws lead to the lists at the Gesetzblatt. */
const AT_BGBL_QUERY = '?station=bgbl'

export const FOLLOW_ITEMS: readonly FollowItem[] = [
  // First, as on „EU-Recht in Österreich": the one list that looks ahead,
  // every directive whose deadline runs, with or without a draft. Label
  // and count are that list's own (`EU_UMSETZUNG_DE`); the page reads the
  // count as the link rows of the level pages do (`useDoorAnswer`).
  {
    id: 'eu-umsetzung',
    level: 'eu',
    label: EU_UMSETZUNG_DE.heading,
    href: `${EU_COUNTRY_PATH}#eu-umsetzung`,
    subject: EU_UMSETZUNG_DE.runningSubject,
  },
  {
    id: 'eu-akte',
    level: 'eu',
    // The EU page's own heading of the list the row leads to.
    label: EU_MAP_HEADING_DE,
    href: `${EU_COUNTRY_PATH}#eu-akte-heading`,
    subject: 'Die Rechtsakte, die Entwürfe dieser Periode umsetzen,',
  },
  { id: 'bund-kundgemacht', level: 'bund', label: 'Zuletzt Gesetz geworden', href: `${BUND_PATH}${AT_BGBL_QUERY}`, subject: 'Die Kundmachungen des Bundes' },
  // The ranking's own order, uncut; `art=gesetz` keeps the Verordnungen
  // out, which have no Stellungnahmen count.
  { id: 'bund-mitgeredet', level: 'bund', label: 'Wo am meisten mitgeredet wurde', href: `${BUND_PATH}?art=gesetz&sort=stellungnahmen`, subject: 'Die Entwürfe mit den meisten Stellungnahmen' },
  // The Bund's words: the level says whose. All nine, so the two Länder
  // not followed that far are named under the row.
  {
    id: 'laender-kundgemacht',
    level: 'laender',
    label: 'Zuletzt Gesetz geworden',
    href: `${LAENDER_PATH}${AT_BGBL_QUERY}`,
    subject: 'Die Kundmachungen der Länder',
    gaps: [laenderNotToBgblDe(LAND_CODES)].filter((s): s is string => s !== null),
  },
]

/**
 * Why the Länder have no ranking, said once in their cell of „Was daraus
 * wurde": the words the ranking's dashed chips had until 10.12.2026.
 */
export const LAENDER_RANKED_GAP_DE = gapDe(
  'outOfScope',
  'wo in den Ländern am meisten mitgeredet wurde. Für die Länder zählt der Monitor keine Stellungnahmen.',
)

/** What a level's cell of „Was daraus wurde" cannot show, said in the cell under its rows. */
const FOLLOW_GAPS: Partial<Record<SiteLevel, readonly string[]>> = { laender: [LAENDER_RANKED_GAP_DE] }

/** The chapter's items under each level, top down, with what the level's cell cannot show. */
export function homeFollowGroups(): { level: SiteLevel; label: string; items: FollowItem[]; gaps: readonly string[] }[] {
  return SITE_LEVELS
    .map((level) => ({ level, label: SITE_LEVEL_LABEL_DE[level], items: FOLLOW_ITEMS.filter((i) => i.level === level), gaps: FOLLOW_GAPS[level] ?? [] }))
    .filter((g) => g.items.length > 0)
}

/**
 * The homepage's grid (10.12.2026): one row per level, top down, with the
 * level's doors („Jetzt mitreden") and its items („Was daraus wurde") as
 * its two cells. A level with neither is left out.
 */
export function homeGrid(): { level: SiteLevel; label: string; doors: Door[]; follow: FollowItem[]; followGaps: readonly string[] }[] {
  const doors = homeDoorGroups()
  const follow = homeFollowGroups()
  return SITE_LEVELS
    .map((level) => {
      const f = follow.find((g) => g.level === level)
      return { level, label: SITE_LEVEL_LABEL_DE[level], doors: doors.find((g) => g.level === level)?.doors ?? [], follow: f?.items ?? [], followGaps: f?.gaps ?? [] }
    })
    .filter((row) => row.doors.length > 0 || row.follow.length > 0)
}

export function homeFollowItemOf(id: FollowId): FollowItem {
  const item = FOLLOW_ITEMS.find((i) => i.id === id)
  if (!item) throw new Error(`unknown item ${id}`)
  return item
}

/** A row whose list the page does not ask for: answered, with no status. */
export const FOLLOW_NO_COUNT: DoorAnswer = { text: null, notes: [], open: false }

/**
 * A row's status (`doorStatus`), with the item's own gap sentences under
 * it once it is answered.
 */
export function followStatus(item: Pick<FollowItem, 'subject' | 'gaps'>, state: HalfState, answer: DoorAnswer | null): DoorStatus {
  const status = doorStatus(item, state, answer)
  return status.kind === 'answered' && item.gaps?.length ? { ...status, notes: [...status.notes, ...item.gaps] } : status
}

/**
 * The ranking's row: the number its list states, „Alle N
 * Ministerialentwürfe" (`DashboardPayload.ranked.total`), which the page
 * holds with the open drafts and asks nothing more for. Plain text: nothing
 * to act on.
 */
export function rankedFollowAnswer(total: number): DoorAnswer {
  return { text: total ? countLabelDe(total, 'Ministerialentwurf', 'Ministerialentwürfe') : 'Bisher kein Ministerialentwurf', notes: [], open: false }
}

/**
 * The ranking's link during a Periodenwechsel: the list defaults to the
 * running period, so the period the ranking fell back to is spelled in —
 * only then, since in the ordinary case it would buy an active-filter chip
 * on arrival and nothing else.
 */
export function rankedFollowHref(rankedGp: string | null, currentGp: string | null): string {
  const href = homeFollowItemOf('bund-mitgeredet').href
  return rankedGp && currentGp && rankedGp !== currentGp ? `${href}&gp=${rankedGp}` : href
}

/**
 * What of `/api/eu-recht` the homepage keeps (`useLateFetch`'s `transform`):
 * the number of acts, whether the map is built, and the publishers that
 * could not be read — never the acts themselves.
 */
export interface EuActsCount {
  builtAt: string | null
  acts: number
  incomplete: EuActsResponse['incomplete']
}

export function euActsCountOf(r: Pick<EuActsResponse, 'builtAt' | 'acts' | 'incomplete'>): EuActsCount {
  return { builtAt: r.builtAt, acts: r.acts.length, incomplete: r.incomplete }
}

/**
 * The EU row's status: the number `/eu` states for the same set, in its
 * search field („In N Rechtsakten suchen …", `data.acts.length`), as „N
 * Rechtsakte". Plain text, never the blue chip: nothing here is to be acted
 * on. Where the map is not built, the page's own words, short; a true zero
 * in the page's words; and no zero while a publisher could not be read —
 * the page's note goes with it. Counts are of drafts that carry out an
 * act, never a verdict (docs/decisions/eu.md, D6).
 */
export function euActsAnswer(r: EuActsCount): DoorAnswer {
  if (!r.builtAt) return { text: 'Die Karte ist noch nicht gebaut', notes: [], open: false }
  const note = incompleteNoteDe(r.incomplete)
  const notes = note ? [note] : []
  if (r.acts) return { text: countLabelDe(r.acts, 'Rechtsakt', 'Rechtsakte'), notes, open: false }
  return { text: notes.length ? null : 'Bisher kein Rechtsakt, den der Monitor kennt', notes, open: false }
}
