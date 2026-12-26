/**
 * The sentences the corpus lists put under a filter state: what a list
 * cannot show and why (CLAUDE.md, "Say what cannot be shown"), what is
 * still being asked, and the words of the rows and the route choice.
 *
 * Pure and shared, so the server's feed says what the page says.
 */
import type { AntraegeResponse, AntragKind, AntragRow, DraftStation, DraftStatus, FederalLaw, FederalLawsGap, FederalLawsOfPeriod, LandCode, LandLaw, LandSourceState, OpenVorlage, RisConsultationKind, StaatsvertraegeResponse } from '../../types'
import type { StationLevel } from '../draftStations'
import { countLabelDe, formatDateDe, formatNumberDe } from '../format'
import { GAP_LEAD_DE, type GapKind, gapDe } from '../gaps'
import { gapInPartsOf, mergeGaps } from '../mergeGaps'
import { periodAgainstSource } from '../gp'
import { LAND_CODES, LAND_DRAFTS_MISSING, LAND_NAME, landDraftsClosedDe } from '../laender'
import { ANTRAG_PATH_GPS } from '../motionPath'
import { type CustomSpan, type DateWindow, windowDatesDe } from '../periodCalendar'
import { choiceButtonLabelDe } from './choiceChips'
import { type DraftFilterValues, FACETS_DE } from './filters'
import { listDe } from './listDe'
import { periodsSpanDe } from './periodSpan'
import { type ArtView, type NormFilter, type RouteFilter, ROUTES, viewAdmitsLandLaw, viewAdmitsOpenVorlage } from './view'

/** What the count line is given: each part of the list, counted, failed or on its way. */
export type DraftCountInput = {
  /** Ministerialentwürfe — law drafts all (148 of 148 in GP XXVIII); null
   *  where the half is not asked for. */
  me: number | null
  /** The Regierungsvorlagen without a draft that stand in the list;
   *  `pending` while they are on their way and the view would show them,
   *  `failed` where their fetch failed (14.11.2026) — said, never counted. */
  vorlagen: readonly (Pick<OpenVorlage, 'consultation'> & Partial<Pick<OpenVorlage, 'kind'>>)[] | 'pending' | 'failed'
  /** The Vorlagen whose record could not be read (`DashboardSecondRound.unread`)
   *  where the view shows Vorlagen — said, never counted. */
  vorlagenUnread?: number
  /** The enacted federal laws that stand in the list as laws — those
   *  without a Ministerialentwurf and, under „Alle Arten", the budget
   *  procedure's and the „nicht feststellbar" ones (10.12.2026) — each with
   *  its class (`consultation`); `pending` while they are on their way
   *  (14.11.2026) — they come lazily, and an empty list before the answer
   *  would count as „none found". */
  laws?: readonly Pick<FederalLaw, 'consultation'>[] | 'pending'
  /**
   * The Länder's laws without a draft in the register that stand in the list: those that say „ohne Begutachtung" (Salzburg) join the Bund's
   * term — the same claim, wherever the law was made —, the rest are counted
   * as what they are, laws without an assigned draft, claiming nothing.
   * `{ pending }`, with the Länder they will bring, while they are on their
   * way (14.11.2026), as the Länder's drafts are.
   */
  landLaws?: readonly Pick<LandLaw, 'begutachtung' | 'registerCovers'>[] | { pending: readonly LandCode[] }
  /** The RIS half, counted per kind; `failed`, `pending` while it is on its
   *  way beside rows already shown (12.11.2026), or null where it is not
   *  asked for. */
  ris: Partial<Record<RisConsultationKind, number>> | 'failed' | 'pending' | null
  /** The view that applies: what an empty list or a failed half says. */
  view?: ArtView
  /** Only stations selected that a record without a Gegenstand cannot reach. */
  laterStationsOnly: boolean
  /** The chosen Länder's rows in the list, per kind; null where none is
   *  chosen or the view cannot carry them (`LandChips`); `{ pending }`, with
   *  the Länder it will bring, while their half is on its way (12.11.2026). */
  laender?: Partial<Record<RisConsultationKind, number>> | { pending: readonly LandCode[] } | null
  /** The Initiativanträge in the list under „Alle Initiativanträge"; `pending`
   *  while on their way, `failed` where the fetch failed — said, never
   *  counted. Undefined under every other option. */
  antraege?: number | 'pending' | 'failed'
  /**
   * The committee's motions of the same answer that stand as rows
   * (22.12.2026): no longer open, and no law the count holds. Their own
   * term, joined to the open ones' plain term where that is plain too.
   */
  ausschussantraege?: number
  /** Which kinds of `/api/antraege` the view holds, for the words of `pending` and `failed`; Initiativanträge where unsaid. */
  antraegeKinds?: readonly AntragKind[]
  /**
   * The Landtag motions that stand as rows of their own on a list of the
   * Länder (19.12.2026, `landAntragStandsIn`): counted as „Initiativanträge",
   * the Bund's word, never added to the drafts or the laws (a motion that
   * became a law is counted as its law); `{ pending }` with the Länder
   * they will bring, `failed` where the request failed as a whole.
   */
  landAntraege?: number | { pending: readonly LandCode[] } | 'failed'
  /** The Länder whose register is asked again beside the motions counted: on their way, never a zero. */
  landAntraegeRetrying?: readonly LandCode[]
  /** The treaties under „Staatsverträge", in the same three shapes. */
  treaties?: number | 'pending' | 'failed'
}

/** The kinds of rows the search field and the phone's count line name (`rowNounDe`). */
export interface RowKinds {
  drafts: number
  /** Initiativ-, Ausschuss- and Bundesrat motions. */
  motions: number
  /** Regierungsvorlagen without a draft. */
  vorlagen: number
  treaties: number
  laws: number
}

/**
 * Whether the period's drafts tell which Initiativanträge carry a draft's
 * text (18.12.2026): `known` where the route table covers the period and
 * the drafts came with their chains, matched to the end; `uncovered` for a
 * period the table does not reach; `unknown` while the drafts are on their
 * way, failed, came without chains or were matched before the live match
 * finished. Only `known` proves of an Antrag that no draft stands behind it.
 */
export type AntragDraftsKnown = 'known' | 'uncovered' | 'unknown'

/** The kinds of „Eingebracht von" in a list's words (18.12.2026). */
export function routeOptionsDe(level: StationLevel): Record<RouteFilter, string> {
  return FACETS_DE.weg.options[level]
}

/* The zero a list with no row at all says, by the view it stands under:
 * in the noun of what the view holds, never a claim about another kind. */
const ROUTE_ZERO: Record<RouteFilter, string> = {
  ministerien: '0 Entwürfe',
  klubs: '0 Initiativanträge',
  ausschuesse: '0 Ausschussanträge',
}
export function emptyTermOf(v: ArtView): string {
  if (v.norm === 'staatsvertrag') return '0 Staatsverträge'
  if (v.norm === 'verordnung') return '0 Verordnungsentwürfe'
  if (v.norm === 'andere') return '0 andere Entwürfe'
  if (v.begutachtung === 'unzugeordnet') return '0 Landesgesetze'
  if (v.begutachtung === 'mit' && (v.weg.length || v.norm === 'gesetz')) return '0 Gesetzesentwürfe'
  // „Ministerien" without a draft: the Regierungsvorlagen and their laws.
  if (v.weg.length === 1 && v.weg[0] === 'ministerien' && v.begutachtung === 'ohne') return '0 Regierungsvorlagen'
  if (v.weg.length === 1) return ROUTE_ZERO[v.weg[0]!]
  if (v.weg.length > 1 && !v.weg.includes('ministerien')) return '0 Anträge'
  return '0 Entwürfe'
}

/* The same half still on its way (12.11.2026): the failure's register.
 * On a list of drafts since 20.12.2026 only the hidden line beside the
 * count says it (`draftCountLineDe`); the homepage says it aloud
 * (`pendingHalvesLine`). */
export const RIS_PENDING: Record<NormFilter, string> = {
  '': 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes werden noch geladen',
  gesetz: 'einzelne Gesetzesentwürfe des Bundes werden noch geladen',
  verordnung: 'die Verordnungsentwürfe des Bundes werden noch geladen',
  andere: 'die anderen Entwürfe des Bundes werden noch geladen',
  staatsvertrag: 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes werden noch geladen',
}

/** One Land as the list's sentences name it: Wien in a genitive of its own. */
export function oneLandGenitiveDe(land: LandCode): string {
  return land === 'w' ? 'Wiens' : `des Landes ${LAND_NAME[land]}`
}

/* The Länder's half on its way, named by the Länder it brings. */
export function laenderPendingTerm(lands: readonly LandCode[], what = 'Entwürfe'): string {
  return `${laenderFailedTerm(lands, what)} werden noch geladen`
}

/**
 * The Länder's half, named by the Länder it brings: the subject of the line
 * that says it is on its way and of the one that says it did not answer at
 * all (06.12.2026). Not a sentence per Land: without an answer the page
 * knows no Land's state, and „Gerade nicht abrufbar: Burgenland." nine
 * times over told the reader nine Länder had failed when our own request
 * had run out of its budget (cold cache; the homepage's is 6 s, retried
 * once by `$fetch`).
 */
export function laenderFailedTerm(lands: readonly LandCode[], what = 'Entwürfe'): string {
  return `die ${what} ${lands.length === 1 ? oneLandGenitiveDe(lands[0]!) : 'der Länder'}`
}

const ROW_NOUN: Record<keyof RowKinds, [one: string, many: string, dative: string]> = {
  drafts: ['Entwurf', 'Entwürfe', 'Entwürfen'],
  motions: ['Antrag', 'Anträge', 'Anträgen'],
  vorlagen: ['Regierungsvorlage', 'Regierungsvorlagen', 'Regierungsvorlagen'],
  treaties: ['Staatsvertrag', 'Staatsverträge', 'Staatsverträgen'],
  laws: ['Gesetz', 'Gesetze', 'Gesetzen'],
}

/**
 * The noun the search field and the folded count line name the list's rows
 * by (18.12.2026): by what the rows are, never by a filter. The folded line
 * says one number with one word (`countLineSummary`: „222 Entwürfe",
 * „9 Anträge", „51 Gesetze"), the search field the word alone („Anträge
 * durchsuchen …"); a mix says „Einträge", the word the topic sentences use.
 * An Antrag is no Entwurf (CLAUDE.md, „Words"). No rows: „Entwürfe".
 */
export function rowNounDe(k: RowKinds, grammaticalCase: 'nom' | 'dat'): [one: string, many: string] {
  const present = (Object.keys(ROW_NOUN) as (keyof RowKinds)[]).filter((kind) => k[kind] > 0)
  const dat = grammaticalCase === 'dat'
  if (present.length > 1) return ['Eintrag', dat ? 'Einträgen' : 'Einträge']
  const [one, many, dative] = ROW_NOUN[present[0] ?? 'drafts']
  return [one, dat ? dative : many]
}

/**
 * Whether a count line says that part of the list failed (the terms
 * above). Such a line never folds, at any width (`countLineSummary`; on a
 * phone only from 25.11.2026): a gap is said where the count stands, not
 * one press away. A part on its way is no term of the shown line since
 * 20.12.2026 (`draftCountLineDe`); the list's `pending` keeps it unfolded.
 */
export function countLabelHasGap(label: string): boolean {
  return / (?:sind|ist) gerade nicht abrufbar/i.test(label)
}

/**
 * The count line's pending terms as a line of their own (12.11.2026): the
 * homepage has no count line, and its open list stands with the
 * Ministerialentwürfe while the RIS half or the chosen Länder are still on
 * their way. The words of the list's hidden line (`draftCountLineDe`),
 * said aloud here, where no stripe runs over the rows. Null when nothing
 * is pending.
 */
export function pendingHalvesLine(ris: boolean, laender: readonly LandCode[] | null, norm: NormFilter = ''): string | null {
  const parts = [ris ? RIS_PENDING[norm] : null, laender?.length ? laenderPendingTerm(laender) : null]
    .filter((part): part is string => part !== null)
  if (!parts.length) return null
  const label = parts.join(' · ')
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}.`
}

/**
 * Why the Anträge that are no law are missing under „Ohne Entwurf", in one
 * gap sentence (18.12.2026), or null where they stand or are on their way
 * with the drafts (the count line says that).
 */
export function antragOhneGapDe(draftsKnown: AntragDraftsKnown, o: { gp: string; draftsFailed: boolean; routesUnfinished: boolean }): string | null {
  if (draftsKnown === 'uncovered') {
    return gapDe('outOfScope', `ob ein Initiativantrag der ${o.gp}. GP auf einen Entwurf zurückgeht, solange er nicht Gesetz wurde. Unter „Ohne Entwurf“ stehen deshalb nur die Initiativanträge, die Gesetz wurden.`)
  }
  if (draftsKnown === 'unknown' && (o.draftsFailed || o.routesUnfinished)) {
    return gapDe('unavailable', 'welche Initiativanträge auf einen Entwurf zurückgehen. Unter „Ohne Entwurf“ stehen deshalb vorerst nur die Initiativanträge, die Gesetz wurden.')
  }
  return null
}

/**
 * The list's notes on the treaties: a period that began before the
 * Bundesgesetzblatt in RIS (`coversFrom`, 15.11.2026) cannot tell from RIS
 * whether a treaty was promulgated before that day — structural, never
 * „gerade" —, and the Kundmachungen that could not be read. Empty
 * otherwise. One sentence for `before` and `straddles` alike: unlike a
 * law's, a treaty's Kundmachung can come years after its period, so even a
 * period wholly before the source keeps the later ones.
 */
export function treatyGapNotes(t: Pick<StaatsvertraegeResponse, 'bgblUnread'> & Partial<Pick<StaatsvertraegeResponse, 'gp' | 'coversFrom'>> | null | undefined): string[] {
  if (!t) return []
  const reach = t.gp && t.coversFrom ? periodAgainstSource(t.gp, t.coversFrom) : null
  return [
    ...((reach === 'before' || reach === 'straddles') && t.coversFrom
      ? [`Ob ein Staatsvertrag vor dem ${formatDateDe(t.coversFrom)} kundgemacht wurde, lässt sich im RIS nicht prüfen: ${bgblReachDe(t.coversFrom)}.`]
      : []),
    ...(t.bgblUnread ? [gapDe('unavailable', 'ob ein Staatsvertrag kundgemacht ist.')] : []),
  ]
}

/** An Antrag of a period that ended before the Bundesgesetzblatt in RIS begins. */
const ANTRAG_BEFORE_SOURCE = gapDe('notPublished', 'Das Bundesgesetzblatt dieser Gesetzgebungsperiode steht nicht im RIS; ob der Antrag kundgemacht wurde, lässt sich deshalb nicht prüfen.')

/** Anträge of a period that began before it: the early Kundmachungen are not in the source. */
function antragStraddlesSourceDe(coversFrom: string): string {
  return gapDe('notPublished', `${bgblReachDe(coversFrom)}; ob ein Initiativantrag vor dem ${formatDateDe(coversFrom)} kundgemacht wurde, lässt sich deshalb nicht prüfen.`)
}

/**
 * The list's one note on the motions, where they did not all come whole
 * (14.11.2026): the Kundmachungen unread, or the flag of some still in the
 * house not read in time — then those rows say „in Behandlung" and nothing
 * about a Stellungnahme. Two gaps, two sentences. Empty where none.
 *
 * Of the kinds the view holds only (`kinds`, 22.12.2026), and of the rows it
 * holds: `items` after the motions a draft's row or the second round stands
 * for are taken out (`antraegeAtStations`). A note on Ausschussanträge under
 * „Klubs" alone, or on one the second round shows open, would speak of rows
 * the reader cannot see.
 */
export function antragGapNotes(
  a: Pick<AntraegeResponse, 'bgblUnread'> & Partial<Pick<AntraegeResponse, 'gp' | 'coversFrom' | 'statementCounts' | 'committeeMotionsUnread'>> & { items: readonly Pick<AntragRow, 'state' | 'kind'>[] } | null | undefined,
  kinds: readonly AntragKind[],
): string[] {
  if (!a) return []
  const items = a.items.filter((i) => kinds.includes(i.kind))
  const initiativ = kinds.includes('initiativantrag') && items.some((i) => i.kind === 'initiativantrag')
  const unverified = items.filter((i) => i.state === 'pending-unverified')
  // Each kind in its own word (22.12.2026); a committee's motion is no Initiativantrag.
  const unverifiedDe = listDe([
    ...countedOfKind(unverified, 'initiativantrag', 'Initiativantrag', 'Initiativanträgen'),
    ...countedOfKind(unverified, 'ausschussantrag', 'Ausschussantrag', 'Ausschussanträgen'),
  ])
  /* The source's reach (15.11.2026) is structural, not a failure: a period
   * before the Bundesgesetzblatt in RIS can never say it, one that began
   * before it cannot for its early Anträge — neither is „gerade". */
  const reach = a.gp && a.coversFrom ? periodAgainstSource(a.gp, a.coversFrom) : null
  return [
    ...(reach === 'before' ? [ANTRAG_BEFORE_SOURCE] : []),
    ...(reach === 'straddles' && a.coversFrom ? [antragStraddlesSourceDe(a.coversFrom)] : []),
    ...(a.bgblUnread ? [gapDe('unavailable', 'ob ein Antrag kundgemacht ist.')] : []),
    ...(unverified.length ? [gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${unverifiedDe}.`)] : []),
    /* The period's item list failed (22.12.2026): the committee's motions
     * that are no longer open are missing as a whole. */
    ...(a.committeeMotionsUnread && kinds.includes('ausschussantrag') ? [COMMITTEE_MOTIONS_UNREAD] : []),
    /* The Stellungnahmen per Initiativantrag (15.12.2026,
     * `getAntragStatementCounts`): a read that failed, or a period too large
     * for one read — then each Antrag's own page counts them. */
    ...(a.statementCounts === 'failed' && initiativ ? [ANTRAG_COUNTS_FAILED] : []),
    ...(a.statementCounts === 'tooMany' && initiativ ? [ANTRAG_COUNTS_TOO_MANY] : []),
  ]
}

/** „1 Initiativantrag", or nothing where the kind has none (`antragGapNotes`). */
function countedOfKind(items: readonly Pick<AntragRow, 'kind'>[], kind: AntragKind, one: string, many: string): string[] {
  const n = items.filter((i) => i.kind === kind).length
  return n ? [countLabelDe(n, one, many)] : []
}

/** The period's item list unread (22.12.2026): every committee's motion that is no longer open is missing. */
export const COMMITTEE_MOTIONS_UNREAD = gapDe('unavailable', 'die Ausschussanträge, zu denen keine Stellungnahme mehr möglich ist.')
const ANTRAG_COUNTS_FAILED = gapDe('unavailable', 'wie viele Stellungnahmen zu den Initiativanträgen eingelangt sind.')
const ANTRAG_COUNTS_TOO_MANY = gapDe('outOfScope', 'die Zahl der Stellungnahmen je Initiativantrag in dieser Gesetzgebungsperiode. Für eine Abfrage sind es zu viele Stellungnahmen; die Seite jedes Antrags nennt die Zahl.')

/**
 * The Bund's items without a Ministerialentwurf that are rows only at the
 * two ends of their way (16.11.2026): a Regierungsvorlage without a draft
 * and a Gesetzesantrag aus dem Bundesrat stand in the list while a
 * Stellungnahme is possible (`/api/dashboard/zweite-runde`) and once their
 * law is kundgemacht (`/api/bundesgesetze`); in between — beschlossen and
 * not yet kundgemacht, abgelehnt, zurückgezogen, miterledigt, verfallen —
 * no source of the list holds them. So under the tabs where they would
 * stand — „Parlament", and „Regierungsvorlage" for a Vorlage whose period
 * ended while the Nationalrat had it — one sentence names them, in one
 * line; which states those are and where the motions stand is the list's
 * „Methode" (`MethodEntwurfsliste`). An Ausschussantrag was among them
 * until 22.12.2026; it is a row in every state since (`/api/antraege`),
 * as an Initiativantrag is.
 *
 * Under the tab „Alle" too where a ticked route claims every
 * Regierungsvorlage (18.12.2026): the view would otherwise show a part as
 * the whole. Not under „Stellungnahme möglich", which holds every open
 * one; not under a view that cannot hold them, a Ministerium or „Setzt
 * EU-Recht um" (they carry neither, and step back by those filters' own
 * rule); only with the Bund. Under a topic too (15.12.2026): these are
 * missing whatever topic is chosen.
 */
export function withoutDraftGapDe(o: {
  bund: boolean
  status: DraftStatus
  stations: readonly DraftStation[]
  view: ArtView
  ministry: string
  eu: boolean
}): string | null {
  const v = o.view
  if (!o.bund || o.status === 'open' || o.ministry || o.eu) return null
  const claimsAll = v.begutachtung !== 'mit' && v.weg.includes('ministerien')
  if (!o.stations.length && !claimsAll) return null
  const atParlament = !o.stations.length || o.stations.includes('parlament')
  if (!atParlament && !o.stations.includes('rv')) return null
  const vorlagen = viewAdmitsOpenVorlage(v, 'none', 'regierungsvorlage')
  // The Bundesrat's motions stand at „Parlament" only (`openVorlageStationOf`).
  const bundesrat = atParlament && viewAdmitsOpenVorlage(v, 'none', 'bundesratsantrag')
  const kinds = [
    ...(vorlagen ? ['Regierungsvorlagen des Bundes ohne Entwurf'] : []),
    ...(bundesrat ? ['Gesetzesanträge aus dem Bundesrat'] : []),
  ]
  if (!kinds.length) return null
  return gapDe('outOfScope', `${listDe(kinds)}, die weder für Stellungnahmen offen noch kundgemacht sind.`)
}

/**
 * The button „Eingebracht von" (18.12.2026, maintainer's decision), in the
 * grammar of „Themen" (`choiceButtonLabelDe`): „Eingebracht von: alle",
 * „Eingebracht von: Klubs", „Eingebracht von: Klubs und Ausschüsse" —
 * written out, never „2 gewählt" (the maintainer, the same day).
 */
export function routeButtonLabelDe(weg: readonly RouteFilter[], level: StationLevel = 'bund'): string {
  // Always written out (maintainer, 18.12.2026): „Eingebracht von: Klubs und Ausschüsse", never „2 gewählt".
  return choiceButtonLabelDe(FACETS_DE.weg.label, ROUTES.filter((r) => weg.includes(r)).map((r) => routeOptionsDe(level)[r]), { writtenOut: true })
}

/* The periods the route table covers, in words: „die XXVI. bis XXVIII. GP"
 * — from the table, so a period measured later widens the sentence. */
export function antragPathSpanDe(): string {
  return periodsSpanDe(ANTRAG_PATH_GPS)
}

/**
 * The chip „Initiativantrag" under „Mit Entwurf" outside the periods the
 * route table was measured for: there no draft is matched, and an empty
 * list would read as „none took that route".
 */
export const ANTRAG_ROUTE_UNAVAILABLE = `nur für ${antragPathSpanDe()} erfasst`

/**
 * The chip „Ausschussantrag" under „Mit Entwurf" outside the running
 * period (04.12.2026): the committee's motion is matched live, for the
 * running period only; the measured table of the closed ones holds none.
 */
export const COMMITTEE_ROUTE_UNAVAILABLE = 'nur für die laufende GP erfasst'

/* ------------------------------------------------------------------ *
 * The chip „Ohne Entwurf"
 * ------------------------------------------------------------------ */

/**
 * Where the Bundesgesetzblatt in RIS begins, as a clause: „Das
 * Bundesgesetzblatt steht im RIS erst ab 2004" — the year alone where the
 * source begins with one, else the day. From the answer's `coversFrom`, so
 * the date has one home (`BGBL_AUTH_FROM`).
 */
function bgblReachDe(coversFrom: string): string {
  const from = coversFrom.endsWith('-01-01') ? coversFrom.slice(0, 4) : `dem ${formatDateDe(coversFrom)}`
  return `Das Bundesgesetzblatt steht im RIS erst ab ${from}`
}

const BEFORE_SOURCE_CLAIM = 'Für diese Gesetzgebungsperiode lässt sich nicht prüfen, welche Gesetze ohne Begutachtung kundgemacht wurden'

/** Why the period in view carries no such rows — the chip's reason (`ToggleChip`).
 *  `beforeSource` names where the source begins when the answer says it. */
const BEGUTACHTUNG_GAP_REASON: Record<FederalLawsGap, (coversFrom: string | undefined) => string> = {
  unlinked: () => 'Für diese Gesetzgebungsperiode ist nicht erfasst, welche Gesetze auf einen Ministerialentwurf zurückgehen',
  unread: () => GAP_LEAD_DE.unavailable,
  pending: () => 'Die Daten werden gerade eingelesen – gleich verfügbar',
  beforeSource: (coversFrom) => (coversFrom ? `${bgblReachDe(coversFrom)}. ${BEFORE_SOURCE_CLAIM}` : BEFORE_SOURCE_CLAIM),
}

export function begutachtungGapReason(gap: FederalLawsGap | null | undefined, coversFrom?: string): string | null {
  return gap ? BEGUTACHTUNG_GAP_REASON[gap](coversFrom) : null
}

/* The same gaps in the words an option's label can carry after its name
 * (`artOptionReasonsFor`): „Alle ohne Entwurf – gerade nicht abrufbar". */
const BEGUTACHTUNG_GAP_SHORT: Record<FederalLawsGap, (coversFrom: string | undefined) => string> = {
  unlinked: () => 'für diese GP nicht erfasst',
  unread: () => 'gerade nicht abrufbar',
  pending: () => 'wird gerade eingelesen',
  beforeSource: (coversFrom) => (coversFrom ? `erst ab ${coversFrom.slice(0, 4)} prüfbar` : 'für diese GP nicht prüfbar'),
}

export function begutachtungGapShort(gap: FederalLawsGap | null | undefined, coversFrom?: string): string | null {
  return gap ? BEGUTACHTUNG_GAP_SHORT[gap](coversFrom) : null
}

/**
 * The list's sentence on the reach of the Bund's laws (15.11.2026), in the
 * place of the other gap sentences: a period wholly before the source says
 * its gap; a period that began before it keeps its rows and says which are
 * missing. Null where the source holds the whole period, or the answer has
 * another gap (said elsewhere).
 */
export function lawsReachNoteDe(laws: Pick<FederalLawsOfPeriod, 'gp' | 'available' | 'gap' | 'coversFrom'> | null | undefined): string | null {
  if (!laws?.coversFrom) return null
  if (!laws.available) return laws.gap === 'beforeSource' ? `${begutachtungGapReason('beforeSource', laws.coversFrom)}.` : null
  if (periodAgainstSource(laws.gp, laws.coversFrom) !== 'straddles') return null
  return `Gesetze, die vor dem ${formatDateDe(laws.coversFrom)} kundgemacht wurden, fehlen in dieser Liste: ${bgblReachDe(laws.coversFrom)}.`
}

/* ------------------------------------------------------------------ *
 * The list's state notes that name Länder (14.11.2026)
 *
 * One sentence each, saying only what is true of the list now and differs
 * from what its controls claim (docs/decisions/ui.md, „A list's notes state, they do not explain").
 * ------------------------------------------------------------------ */

/** What a gap means for the Landesgesetze it counts, as a clause at the number: „3 Landesgesetzen …, die deshalb hier nicht stehen". */
const leftOutHereDe = (n: number): string => (n === 1 ? 'das deshalb hier nicht steht' : 'die deshalb hier nicht stehen')

/** A Land as the list's sentences name it: Wien in a genitive of its own. */
function landGenitiveDe(lands: readonly LandCode[]): string {
  if (lands.length === 1) return oneLandGenitiveDe(lands[0]!)
  return `der Länder ${listDe(lands.map((land) => LAND_NAME[land]))}`
}

/**
 * Under „Alle ohne Entwurf" and its two items: the chosen Länder whose
 * sources cannot say whether a law had a draft (all but Salzburg) — their
 * laws are not in the list, and the line says so instead of letting them
 * vanish. Null where there is none.
 */
export function ohneSilentNoteDe(lands: readonly LandCode[]): string | null {
  if (!lands.length) return null
  return gapDe('notPublished', `ob ein Landesgesetz ohne Entwurf entstand, ${lands.length === 1 ? 'für' : 'für die Länder'} ${listDe(lands.map((land) => LAND_NAME[land]))}. Die Landesgesetze ${lands.length === 1 ? 'dieses Landes' : 'dieser Länder'} stehen hier nicht.`)
}

/**
 * Under „Landesgesetze ohne zugeordneten Entwurf": the laws left out because
 * the register does not reach back far enough to rule a draft out, per Land.
 * Null where none is.
 */
export function registerReachNote(counts: Partial<Record<LandCode, number>>): string | null {
  const lands = (Object.keys(counts) as LandCode[]).filter((land) => (counts[land] ?? 0) > 0)
  if (!lands.length) return null
  const n = lands.reduce((sum, land) => sum + counts[land]!, 0)
  return `${countLabelDe(n, 'Landesgesetz', 'Landesgesetze')} ${landGenitiveDe(lands)} ${n === 1 ? 'steht' : 'stehen'} hier nicht: Das Register reicht nicht weit genug zurück, um einen Entwurf auszuschließen.`
}

/**
 * Under „Landesgesetze ohne zugeordneten Entwurf" too: the laws left out
 * because their Land's drafts are not read (`LAND_DRAFTS_MISSING`,
 * 24.12.2026), so a missing tie says nothing. Null where none is.
 */
export function draftsClosedNoteDe(counts: Partial<Record<LandCode, number>>): string | null {
  const lands = LAND_CODES.filter((land) => (counts[land] ?? 0) > 0)
  if (!lands.length) return null
  const n = lands.reduce((sum, land) => sum + counts[land]!, 0)
  return gapDe('outOfScope', `ob es einen Entwurf gab, bei ${countLabelDe(n, 'Landesgesetz', 'Landesgesetzen')} ${landGenitiveDe(lands)}, ${leftOutHereDe(n)}.`)
}

/**
 * Under „Alle ohne Entwurf" and its two items: the laws left out because
 * the document that would say „ohne Begutachtung" could not be read
 * (15.11.2026) — `silent` with `unread`, or `pending` once the page stopped
 * asking again (while it still asks, the Land is on its way,
 * `landLawsPending`). Until then such a law fell out of the rows without a
 * word, and the list looked complete. Counted per Land, only where the
 * option would take the law if it said „ohne Begutachtung" — its route
 * still decides under Vorlagen and Anträge. Not under „Landesgesetze ohne
 * zugeordneten Entwurf", which takes a law the register covers whatever its
 * statement says, and names the rest (`registerReachNote`).
 */
export function ohneUnreadCounts(
  v: ArtView,
  laws: readonly (Pick<LandLaw, 'land' | 'begutachtung' | 'registerCovers'> & { route: Pick<NonNullable<LandLaw['route']>, 'kind'> | null })[],
): Partial<Record<LandCode, number>> {
  const counts: Partial<Record<LandCode, number>> = {}
  if (v.begutachtung !== 'ohne') return counts
  for (const law of laws) {
    const b = law.begutachtung
    if (b.kind !== 'silent' || (b.reason !== 'unread' && b.reason !== 'pending')) continue
    if (!viewAdmitsLandLaw(v, { ...law, begutachtung: { kind: 'none' } })) continue
    counts[law.land] = (counts[law.land] ?? 0) + 1
  }
  return counts
}

/** Those laws as one gap sentence, with its lead word „Gerade nicht
 *  abrufbar" (22.12.2026; the template set it until then, so the feed
 *  lacked it). Null where none is. */
export function ohneUnreadNoteDe(counts: Partial<Record<LandCode, number>>): string | null {
  const lands = (Object.keys(counts) as LandCode[]).filter((land) => (counts[land] ?? 0) > 0)
  if (!lands.length) return null
  const n = lands.reduce((sum, land) => sum + counts[land]!, 0)
  return gapDe('unavailable', `ob es eine Begutachtung gab, bei ${countLabelDe(n, 'Landesgesetz', 'Landesgesetzen')} ${landGenitiveDe(lands)}, ${leftOutHereDe(n)}.`)
}

/**
 * Under a kind of „Eingebracht von" on a list of the Länder (18.12.2026):
 * the laws that would stand but whose route RIS does not name, per Land
 * (Kärnten, Niederösterreich, Tirol; Wien's laws not named as an Antrag;
 * Oberösterreich's since 2024). Counted only where „Entwurf" admits the
 * law; nothing while no kind is ticked.
 */
export function routeUnknownCounts(v: ArtView, laws: readonly (Pick<LandLaw, 'land' | 'begutachtung' | 'registerCovers'> & { route: LandLaw['route'] })[]): Partial<Record<LandCode, number>> {
  if (!v.weg.length) return {}
  const counts: Partial<Record<LandCode, number>> = {}
  for (const l of laws) {
    if (l.route || !viewAdmitsLandLaw({ ...v, weg: [] }, l)) continue
    counts[l.land] = (counts[l.land] ?? 0) + 1
  }
  return counts
}

/** One „Nicht im Monitor" sentence for `routeUnknownCounts`, or null. */
export function routeUnknownNoteDe(counts: Partial<Record<LandCode, number>>): string | null {
  const lands = LAND_CODES.filter((land) => (counts[land] ?? 0) > 0)
  if (!lands.length) return null
  const n = lands.reduce((sum, land) => sum + counts[land]!, 0)
  return gapDe('outOfScope', `wer ${countLabelDe(n, 'Landesgesetz', 'Landesgesetze')} ${landGenitiveDe(lands)} in den Landtag einbrachte. Das RIS nennt bei ${n === 1 ? 'diesem Landesgesetz nicht, wer es einbrachte; deshalb steht es' : 'diesen Landesgesetzen nicht, wer sie einbrachte; deshalb stehen sie'} unter keiner Auswahl von „Eingebracht von“.`)
}

/* ------------------------------------------------------------------ *
 * The list's gap sentences as one ordered list (22.12.2026)
 *
 * Every sentence the list shows about what it cannot show, with its lead
 * word, so the filtered feed prints the words the page prints
 * (`listNotesOf`). The page renders each through `ListGapNote`.
 * ------------------------------------------------------------------ */

/** What a sentence's button sets in place: the stations, the one filter a button sets so far („alle Stationen"). */
export type ListGapPatch = Pick<DraftFilterValues, 'stations'>

/**
 * Where a part of a sentence leads: a page (`href`, the Land's own list
 * outside the site with `external`), the same list under other filters
 * (`query`, a patch of the filters), a `button` that sets filters in place
 * (`ListGapPatch`), or the Länder asked again (`action`). `regular` keeps
 * a link at the sentence's weight (the coverage line's Länder), every
 * other link is medium.
 */
export type ListGapLink =
  | { href: string; external?: boolean; regular?: boolean }
  | { query: Partial<DraftFilterValues>; button?: false }
  | { query: ListGapPatch; button: true }
  | { action: 'retryLaender' }

/** A piece of a sentence after its lead word: words, words set in medium weight, or words that are a link. */
export interface ListGapPart {
  text: string
  strong?: boolean
  link?: ListGapLink
}

/**
 * One sentence of the list about what it cannot show. `kind` is its lead
 * word (`gaps.ts`), or null for a sentence the page sets without one (the
 * reach of a source, a value that could not apply, the periods without
 * links, the coverage line with its own opening words). `text` is the
 * whole sentence as the page shows it, lead word included; `parts` the
 * same words after the lead word, for setting.
 */
export interface ListGap {
  id: string
  kind: GapKind | null
  text: string
  parts: ListGapPart[]
}

/** A sentence from its pieces after the lead word. */
export function listGapOf(id: string, kind: GapKind | null, pieces: readonly (string | ListGapPart)[]): ListGap {
  const parts = pieces.map((p) => (typeof p === 'string' ? { text: p } : p))
  const rest = parts.map((p) => p.text).join('')
  return { id, kind, text: kind ? gapDe(kind, rest) : rest, parts }
}

/** A finished sentence, its lead word read off it; plain where it has none. */
export function listGapOfText(id: string, text: string): ListGap {
  const { kind, parts } = gapInPartsOf(text)
  return listGapOf(id, kind, parts)
}

/**
 * The sentences of a list's head with each lead word once (`mergeGaps.ts`,
 * 25.12.2026). The one with a button that asks again keeps its own line,
 * which changes while the Länder are asked (`LaenderFailedNote`).
 */
export function mergeListGaps(gaps: readonly ListGap[]): ListGap[] {
  return mergeGaps<ListGapPart, ListGap>(
    gaps,
    (kind, parts, from) => listGapOf(from.map((g) => g.id).join('+'), kind, parts),
    (g) => g.parts.some((p) => p.link && 'action' in p.link),
  )
}

/** The Bund's laws asked for and not to be had. */
export const LAWS_UNREADABLE_DE = 'die Gesetze des Bundes ohne Entwurf.'

/** The Länder whose laws could not be read: those without a draft where a Land's drafts came, all of them where its drafts are not read. */
export function landLawsUnreadableDe(lands: readonly LandCode[]): string {
  const read = lands.filter((land) => !LAND_DRAFTS_MISSING.includes(land))
  const closed = lands.filter((land) => LAND_DRAFTS_MISSING.includes(land))
  const what = [
    ...(read.length ? [`die Gesetze ${landGenitiveDe(read)} ohne zugeordneten Entwurf`] : []),
    ...(closed.length ? [`die Gesetze ${landGenitiveDe(closed)}`] : []),
  ]
  return `${what.join('; ')}.`
}

/** The way to a Land's own list, after a gap sentence's dash. */
export const LAND_LOOK_UP_DE = 'beim Land nachsehen'

/** A gap sentence about a Land, with the way to its own list where the answer gives one, and its full stop. */
export function landLookUpParts(text: string, listUrl: string | null | undefined): ListGapPart[] {
  return listUrl
    ? [{ text: `${text} – ` }, { text: LAND_LOOK_UP_DE, link: { href: listUrl, external: true } }, { text: '.' }]
    : [{ text: `${text}.` }]
}

/** Why a Land's source was not read, by its lead word (`LandSourceState`). */
export type UnreadLandState = Exclude<LandSourceState['state'], 'ok'>

/** A Land that was not read, with its source's state and its own list where the answer gives one. */
export interface UnreadLand {
  land: LandCode
  state: UnreadLandState
  listUrl?: string | null
}

/** What of the unread Länder is missing, where their names alone would not say it: one with its Land, several before their names. */
export interface UnreadLead {
  one: (land: LandCode) => string
  many: string
}

/**
 * The Länder that were not read, a sentence per lead word (25.12.2026; one
 * per Land until then). One Land is named with the way to its own list
 * behind it („Steiermark – beim Land nachsehen."); of several the names are
 * the links („Steiermark und Tirol."). A Land whose drafts are not read
 * brings its own words and its reason (`landDraftsClosedDe`).
 */
export function unreadLaenderGaps(lands: readonly UnreadLand[], lead: UnreadLead = { one: (land) => LAND_NAME[land], many: '' }): ListGap[] {
  const closed = lands
    .filter((s) => s.state === 'outOfScope')
    .map((s) => listGapOf(`land-${s.land}`, s.state, landLookUpParts(landDraftsClosedDe(s.land), s.listUrl)))
  const failed = (['unavailable', 'unreadable'] as const).flatMap((state) => {
    const of = lands.filter((s) => s.state === state)
    if (!of.length) return []
    const [only] = of
    if (of.length === 1) return [listGapOf(`land-${only!.land}`, state, landLookUpParts(lead.one(only!.land), only!.listUrl))]
    const names = of.flatMap((s, i): ListGapPart[] => [
      { text: i === 0 ? lead.many : i === of.length - 1 ? ' und ' : ', ' },
      { text: LAND_NAME[s.land], ...(s.listUrl ? { link: { href: s.listUrl, external: true } } : {}) },
    ])
    return [listGapOf(of.map((s) => `land-${s.land}`).join('+'), state, [...names.filter((p) => p.text), { text: '.' }])]
  })
  return mergeListGaps([...failed, ...closed])
}

/** The running Verordnungsentwürfe of Länder that name no Frist for them, where a list asks for nothing else: after „Nicht veröffentlicht". */
export function verordnungenWithoutFristDe(lands: readonly LandCode[]): string {
  return `die Begutachtungsfrist der Verordnungsentwürfe aus ${listDe(lands.map((land) => LAND_NAME[land]))}. Welche davon gerade offen sind, kann der Monitor deshalb nicht sagen.`
}

/** The Länder's drafts whose further way could not be read, under a station tab. */
export function unreadStageDe(n: number): string {
  return `der weitere Weg bei ${formatNumberDe(n)} Länder-${n === 1 ? 'Entwurf' : 'Entwürfen'}, ${n === 1 ? 'der' : 'die'} hier deshalb unter keiner Station ${n === 1 ? 'steht' : 'stehen'}.`
}

/**
 * A span of the reader's own over a Periodenwechsel (18.11.2026,
 * `customSpanOf`): the part in the later period is shown, the part before
 * named and one press away — never dropped in silence. Shared by every list
 * with a „Zeitraum" (`SpanSelect`): the part before is a link to `link`.
 */
export function spanCutParts(span: CustomSpan & { cut: DateWindow }, link: ListGapLink): ListGapPart[] {
  return [
    { text: `ein Zeitraum über den Beginn einer Gesetzgebungsperiode hinweg. Die Liste zeigt diesen Zeitraum ab ${formatDateDe(span.window.from)}, dem Beginn der ${span.gp}. GP; davor: ` },
    { text: windowDatesDe(span.cut), link },
    { text: '.' },
  ]
}

/** Rows of the period before whose Frist still runs (`carriedOverFrom`): no gap, a fact the period select does not say. */
export function carriedOverDe(gp: string): string {
  return `Darunter Entwürfe der ${gp}. Gesetzgebungsperiode, deren Begutachtungsfrist noch läuft.`
}

/** The station map was not at hand: where the drafts stand, and what „Nicht möglich" then means. */
export function stationsUnavailableParts(stationChosen: boolean, closed: boolean): ListGapPart[] {
  return [
    ...(stationChosen
      ? [{ text: 'wo die Entwürfe stehen. Die Liste ist ' }, { text: 'nicht', strong: true }, { text: ' nach Station gefiltert.' }]
      : [{ text: 'wo die Entwürfe stehen.' }]),
    ...(closed ? [{ text: ' „Nicht möglich“ heißt hier nur: Frist abgelaufen – zu einzelnen Regierungsvorlagen ist im Nationalrat noch eine Stellungnahme möglich.' }] : []),
  ]
}

/** The EU map was not at hand, for the Bund's rows, the Länder's or all: those rows are not narrowed by it. */
export function euUnavailableParts(side: 'alle' | 'bund' | 'laender'): ListGapPart[] {
  const whose = side === 'bund' ? ' des Bundes' : side === 'laender' ? ' der Länder' : ''
  return [
    { text: `welche Entwürfe${whose} EU-Recht umsetzen. ` },
    { text: side === 'alle' ? 'Die Liste ist ' : `Die Entwürfe${whose} sind ` },
    { text: 'nicht', strong: true },
    { text: ' nach „Setzt EU-Recht um“ gefiltert.' },
  ]
}

/**
 * Under „Setzt EU-Recht um": the drafts the other filters leave but the
 * monitor does not know it of. One reason, true of each: no document it
 * read says it, as the Vorblatt does not, none could be read (a scan, no
 * Vorblatt, Tirol's Landtagsevidenz), or none has been yet (a draft of
 * today). Whose gap that is differs from draft to draft, so the line opens
 * with no lead word, like the list's „Nicht vollständig in der Liste: …"
 * beside it (maintainer, 23.12.2026; `docs/decisions/ui.md`).
 */
export function euUnknownDe(n: number): string {
  return n === 1
    ? 'Nicht in der Liste: 1 Entwurf, bei dem kein gelesenes Dokument sagt, ob er EU-Recht umsetzt.'
    : `Nicht in der Liste: ${formatNumberDe(n)} Entwürfe, bei denen kein gelesenes Dokument sagt, ob sie EU-Recht umsetzen.`
}

/**
 * A closed period that does not link its drafts to Vorlagen: the rows show
 * no station, and that proves nothing about Vorlagen. Said without a lead
 * word, as the list has said it since before the lead words.
 */
export function chainUnlinkedParts(stationChosen: boolean): ListGapPart[] {
  return [
    { text: 'Für diese Gesetzgebungsperiode ist nicht erfasst, welche Regierungsvorlage auf welchen Entwurf folgte, die Zeilen zeigen deshalb keine Station – dass es keine Regierungsvorlagen gab, folgt daraus ' },
    { text: 'nicht', strong: true },
    { text: '.' },
    ...(stationChosen ? [{ text: ' Nach Station ist die Liste ' }, { text: 'nicht', strong: true }, { text: ' gefiltert.' }] : []),
  ]
}

/** „Verordnungen" with a station they cannot reach: the combination is empty, and the way out. */
export const STATION_CONFLICT_PARTS: readonly ListGapPart[] = [
  { text: 'Verordnungsentwürfe erreichen diese Station nicht', strong: true },
  { text: ' – „Alle Arten" oder ' },
  { text: 'alle Stationen', link: { query: { stations: [] }, button: true } },
  { text: ' zeigen wieder Zeilen.' },
]
