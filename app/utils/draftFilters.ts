/**
 * The corpus list's filters, read from a URL and written back to one.
 *
 * Both directions live here because they are one contract: a link has to
 * reopen the list the reader shared, so every value the URL can carry must
 * parse back to the value that wrote it, and every default has to stay out
 * of the URL — a filter that excludes nothing does not belong in a link
 * somebody passes on.
 *
 * Unknown values fall back rather than erroring: a hand-typed or stale link
 * should show the list everybody means, not a validation message. The
 * endpoints validate the same query independently, because a request can
 * arrive without this page.
 */
import { gapDe } from '#shared/utils/gaps'
import type { AntraegeResponse, AntragKind, AntragRow, AntragState, BegutSearchEntry, DraftChain, DraftStation, DraftStatus, DraftsResponse, DraftSummary, LandCode, LandLaw, FederalLaw, LandLawSource, LawWithoutBegutachtung, FederalLawsOfPeriod, FederalLawsGap, OpenVorlage, RisConsultation, RisConsultationKind, RisConsultationsResponse, StaatsvertraegeResponse, TreatyState } from '#shared/types'
import { searchDrafts, searchRis } from '#shared/utils/searchHaystack'
import { DRAFT_STATION_ORDER, type StationLevel, draftMinistryCodes, draftStationLabel } from '#shared/utils/draftStations'
import { countLabelDe, formatDateDe, formatNumberDe } from '#shared/utils/format'
import { GP_STARTS, gpSpanLabelDe, gpWindow, intToRoman, isPlausibleGp, periodAgainstSource, romanToInt } from '#shared/utils/gp'
import {
  type LandPeriodCalendars,
  type PeriodView,
  LAND_PERIODS,
  gpOfferedIn,
  gpSpanDatesDe,
  landPeriodChipDe,
  landPeriodSpanLabelDe,
  landtagParts,
  landtagValue,
  orderedRange,
  parseLandtag,
  windowDatesDe,
  BIS_PARAM,
  VON_PARAM,
} from '#shared/utils/periodCalendar'
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { LAND_COVERAGE, type CoverageRow } from '#shared/utils/laenderCoverage'
import { DATENLAGE_SOURCES } from '#shared/utils/datenlage'
import { datenlageSourceHref } from '#shared/utils/datenlageAddress'
import { datenlageCellDerived, datenlageCellMark, type DatenlageMark } from '#shared/utils/datenlageCell'
import { listDe } from './geltendeFassung'
import { periodsSpanDe } from './periodSpan'
import { choiceButtonLabelDe } from './choiceChips'
import { firstQueryValue } from '#shared/utils/queryParams'
import { ANTRAG_PATH_GPS, antragPathsCover, antragRouteCitation, committeeRouteCitation, motionRouteCitation } from '#shared/utils/motionPath'
import { topicsFromQuery } from './topics'
import { MOVERS_PARAM, moverAdmitsAntrag, moverChipDe, parseMoverFilter, type MoverFilter } from './movers'
import type { AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import { antragKindOfLaw, antragRowKey, type DraftListRow } from '#shared/utils/draftOrder'
import { AFTER_MOVING_DE, antragAfterMovingAdmits } from './afterMoving'

/**
 * THREE QUESTIONS, THREE CONTROLS (18.12.2026, maintainer's decision).
 *
 * Until then one select „Art" held 14 options in three groups: a table
 * flattened into a list, crossing whether a draft went through a
 * Begutachtung (mit / ohne Entwurf) with how the text reached the
 * Nationalrat (Regierungsvorlage, Initiativantrag, Ausschussantrag) and
 * with the kind of norm. „Initiativantrag" stood in three options with
 * three row sets. Now each question has one control, and every value can
 * be chosen in the list itself:
 *
 *  - „Art" (`norm`): what kind of norm a row is about — Gesetze,
 *    Verordnungen, Staatsverträge, Andere (the RIS kind `unbestimmt`);
 *  - „Entwurf" (`begutachtung`): whether a draft went through a
 *    Begutachtung — mit, ohne, and on a list with a Land „ohne zugeordneten
 *    Entwurf";
 *  - the route (`weg`, tick chips, several meaning OR, none narrowing
 *    nothing): as what the text was brought into the Nationalrat.
 *
 * A row stands iff every chosen facet matches it, and a row that lacks a
 * property does not match a chosen value of it (`viewAdmits…`, one
 * predicate per row kind, written on the three facets directly). With
 * nothing chosen the list holds exactly what „Alle Arten" held.
 *
 * Every old address (`?art=…`, the pair with `begutachtung=ohne`) is
 * translated by one function to the view it meant (`viewOfOldAddress`),
 * and the page rewrites the address; `tests/draftFacetsOracle.test.ts`
 * holds the old options' answers and the new predicates to them.
 */
export type NormFilter = '' | 'gesetz' | 'verordnung' | 'staatsvertrag' | 'andere'

/**
 * „Entwurf": `mit` the rows that are drafts, `ohne` the procedures for
 * which a draft's absence is evidenced (the Bund's, Salzburg's „ohne
 * Begutachtung"), `unzugeordnet` the Länder's laws no draft of their
 * register is joined to where the register reaches back far enough — which
 * claims no absence of a Begutachtung, so it is a value of its own and no
 * part of `ohne`.
 */
export type BegutachtungFilter = '' | 'mit' | 'ohne' | 'unzugeordnet'

/**
 * „Eingebracht von" (maintainer's decision 18.12.2026): who brought a text
 * in — the government's side (`ministerien`: every draft, an open
 * Regierungsvorlage without a draft, a law that came as one, a treaty),
 * the Klubs (`klubs`: what is or came as an Initiativantrag) or a committee
 * (`ausschuesse`: what is or came as a committee's own motion). Tick boxes,
 * several mean OR, none narrows nothing. A draft whose text later came as a
 * motion stands under two kinds. Kept under the field name `weg`, its
 * predecessor's (the route a text took, „Eingebracht als").
 */
export type RouteFilter = 'ministerien' | 'klubs' | 'ausschuesse'

/** The kinds in the order the tick boxes stand and the address names them (`wer=`). */
export const ROUTES: readonly RouteFilter[] = ['ministerien', 'klubs', 'ausschuesse']

/**
 * The address's parameter for the kinds, repeated (`?wer=klubs&wer=ausschuesse`).
 * Not `von`: that is the start of a span of the reader's own
 * (`VON_PARAM`, `?von=2026-11-09`), and one parameter for a date and a
 * kind would make a shared link ambiguous.
 */
export const VON_KIND_PARAM = 'wer'

/** The three facets, as one value: what kind of rows the list holds. */
export interface ArtView {
  norm: NormFilter
  begutachtung: BegutachtungFilter
  weg: readonly RouteFilter[]
}

/** Nothing chosen: the default list. */
export const ALL_ARTS: ArtView = { norm: '', begutachtung: '', weg: [] }

/** The view that holds the Länder's laws without an assigned draft (`landLaw.ts` asks it too). */
export const UNZUGEORDNET_VIEW: ArtView = { norm: '', begutachtung: 'unzugeordnet', weg: [] }

/** The words of the three controls (copy, kept out of the logic). */
export const FACETS_DE = {
  norm: {
    label: 'Art',
    options: { '': 'Alle Arten', gesetz: 'Gesetze', verordnung: 'Verordnungen', staatsvertrag: 'Staatsverträge', andere: 'Andere' } as Record<NormFilter, string>,
  },
  begutachtung: {
    label: 'Entwurf',
    /** The value as a phrase: the closed panel's chip, the notes, the Methode. */
    options: { '': 'Mit und ohne Entwurf', mit: 'Mit Entwurf', ohne: 'Ohne Entwurf', unzugeordnet: 'Ohne zugeordneten Entwurf' } as Record<BegutachtungFilter, string>,
    /**
     * The select's own option texts (18.12.2026, maintainer): in the
     * grammar of its neighbour „Eingebracht von: alle", so it reads as a
     * question of its own. Only the select's; named in running text or as
     * a chip the value keeps its phrase (`options`).
     */
    select: { '': 'Entwurf: mit und ohne', mit: 'Entwurf: mit', ohne: 'Entwurf: ohne', unzugeordnet: 'Entwurf: keiner zugeordnet' } as Record<BegutachtungFilter, string>,
  },
  weg: {
    /**
     * The question (18.12.2026, maintainer): the button's lead („Eingebracht
     * von: alle", `routeButtonLabelDe`), the tick boxes' group name, and the
     * closed panel's chip („Eingebracht von: Klubs").
     */
    label: 'Eingebracht von',
    /**
     * The kinds by level (maintainer, 18.12.2026: a Land has no
     * Ministerien; its Regierungsvorlage is the Landesregierung's). One
     * word per list: a list of the Länder holds no Bund row. The address
     * keeps `ministerien` on both (`routeOptionsDe`).
     */
    options: {
      bund: { ministerien: 'Ministerien', klubs: 'Klubs', ausschuesse: 'Ausschüsse' } as Record<RouteFilter, string>,
      land: { ministerien: 'Landesregierung', klubs: 'Klubs', ausschuesse: 'Ausschüsse' } as Record<RouteFilter, string>,
    },
    /**
     * The tick box's second line (18.12.2026, maintainer): the documents a
     * kind holds, so a reader looking for Initiativanträge finds them by
     * that word.
     */
    hints: {
      bund: { ministerien: 'Ministerialentwürfe, Regierungsvorlagen', klubs: 'Initiativanträge', ausschuesse: 'Ausschussanträge' } as Record<RouteFilter, string>,
      land: { ministerien: 'Entwürfe, Regierungsvorlagen', klubs: 'Initiativanträge', ausschuesse: 'Ausschussanträge' } as Record<RouteFilter, string>,
    },
  },
  /** Why a value cannot apply, in the short words a label carries after its name. */
  reasons: {
    andere: 'nur für Entwürfe des Bundes',
    staatsvertrag: 'nur für den Bund',
    unzugeordnet: 'nur für Gesetze der Länder',
    /** The committees on a list of the Länder. */
    ausschuesse: 'nur für Gesetze des Bundes',
    /** A Land's draft carries no route: whether its text came as an Antrag is not read (18.12.2026). */
    landDraftRoute: 'bei Entwürfen der Länder nicht erfasst',
    /** None of the chosen Länder's RIS records names a law's route (`LAND_ROUTE_IN_RIS`). */
    landRouteNotInRis: 'im RIS nicht angegeben',
    ohne: 'Nur für Gesetze des Bundes und Salzburgs feststellbar',
  },
} as const

/** The kinds of „Eingebracht von" in a list's words (18.12.2026). */
export function routeOptionsDe(level: StationLevel): Record<RouteFilter, string> {
  return FACETS_DE.weg.options[level]
}

/* The count line's terms, one per kind and in the Art filter's words. A
 * kind that counts none stays out; „andere" is the RIS kind `unbestimmt`,
 * none in GP XXVIII. */
const KIND_TERM: Record<RisConsultationKind, [one: string, many: string]> = {
  gesetz: ['Gesetzesentwurf', 'Gesetzesentwürfe'],
  verordnung: ['Verordnungsentwurf', 'Verordnungsentwürfe'],
  unbestimmt: ['anderer Entwurf', 'andere Entwürfe'],
}
const KIND_ORDER: readonly RisConsultationKind[] = ['gesetz', 'verordnung', 'unbestimmt']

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

/* The RIS half's failure, named by what it would have brought: the Bund's
 * Verordnungsentwürfe and the few law drafts that never reached
 * Parliament. By the norm: the only facet the RIS half's rows answer. */
const RIS_FAILED: Record<NormFilter, string> = {
  '': 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
  gesetz: 'einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
  verordnung: 'die Verordnungsentwürfe des Bundes sind gerade nicht abrufbar',
  andere: 'die anderen Entwürfe des Bundes sind gerade nicht abrufbar',
  // Under „Staatsverträge" the RIS half counts nothing; the sentence of
  // „Alle Arten" stands in should it ever be asked.
  staatsvertrag: 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
}

/* The same half still on its way (12.11.2026): the failure's register.
 * On a list of drafts since 20.12.2026 only the hidden line beside the
 * count says it (`draftCountLineDe`); the homepage says it aloud
 * (`pendingHalvesLine`). */
const RIS_PENDING: Record<NormFilter, string> = {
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
function laenderPendingTerm(lands: readonly LandCode[], what = 'Entwürfe'): string {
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

/* The laws without a draft on their way (14.11.2026): the same register,
 * named by what the chip „Ohne Entwurf" calls them. */
const LAWS_PENDING = 'die Gesetze des Bundes ohne Entwurf werden noch geladen'

/* The motions of `/api/antraege`, on their way or failed, in the same register, by the kinds the view holds (22.12.2026). */
function antraegeNounDe(kinds: readonly AntragKind[] | undefined): string {
  const committee = kinds?.includes('ausschussantrag') ?? false
  const members = !kinds || kinds.includes('initiativantrag')
  return committee && members ? 'die Initiativ- und Ausschussanträge' : committee ? 'die Ausschussanträge' : 'die Initiativanträge'
}
/* The treaties of „Staatsverträge" (`/api/staatsvertraege`), likewise. */
const TREATIES_PENDING = 'die Staatsverträge werden noch geladen'
const TREATIES_FAILED = 'die Staatsverträge sind gerade nicht abrufbar'
/* The Landtag motions of a list of the Länder (`/api/laender/antraege`), their request failed as a whole. */
const LAND_ANTRAEGE_FAILED = 'die Initiativanträge der Landtage sind gerade nicht abrufbar'

/* The open Regierungsvorlagen without a draft (14.11.2026): on their way in
 * the laws' register, failed in the RIS half's — the count line's place for a
 * source that could not be read. */
const VORLAGEN_PENDING = 'die Regierungsvorlagen ohne Entwurf werden noch geladen'
const VORLAGEN_FAILED = 'die Regierungsvorlagen ohne Entwurf sind gerade nicht abrufbar'
/* Vorlagen whose own record did not answer (05.12.2026): the fetch came,
 * but whether their form is open is unknown for these. */
const vorlagenUnreadTerm = (n: number) => `${countLabelDe(n, 'Vorlage', 'Vorlagen')} ${n === 1 ? 'ist' : 'sind'} gerade nicht abrufbar`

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

/** The rows' total, every kind, laws included: the one number beside `rowNounDe`'s word. */
export function rowTotal(k: RowKinds): number {
  return k.drafts + k.motions + k.vorlagen + k.treaties + k.laws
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
 * The count line folded to its total and word („463 Einträge", „400
 * Entwürfe"), or null where the line stands as it is (18.12.2026,
 * maintainer's decision, at every width; on a phone only, past two terms,
 * since 25.11.2026). Two or more terms fold, and the breakdown opens under
 * the total; one term stands. A line that says a part is on its way or
 * failed (`countLabelHasGap`), or a list still pending, never folds: a bare
 * total must not pass for the whole list. Nor does a line whose terms do not
 * add up to the rows' total: the summary never states a number the
 * breakdown under it does not sum to.
 */
export function countLineSummary(label: string, kinds: RowKinds, pending: boolean): string | null {
  const terms = label.split(' · ')
  if (pending || terms.length < 2 || countLabelHasGap(label)) return null
  const total = rowTotal(kinds)
  const sum = terms.reduce((s, term) => s + Number(/^(\d{1,3}(?:\.\d{3})*)\s/.exec(term)?.[1]?.replaceAll('.', '') ?? NaN), 0)
  return sum === total ? countLabelDe(total, ...rowNounDe(kinds, 'nom')) : null
}

function sameLands(a: readonly LandCode[], b: readonly LandCode[]): boolean {
  return a.length === b.length && a.every((land) => b.includes(land))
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
 * Where one half of `/entwuerfe` stands (12.11.2026): not asked for, on its
 * way, there, or failed.
 *
 * `loading` covers two cases the page treats alike: the first answer is
 * still out, and the server's render passed its deadline without it — the
 * payload then carries `null`, so the browser starts in the same state the
 * server rendered (`useDraftHalves`). An error wins over stale data: a half
 * that failed is said to have failed, never counted from an older answer.
 */
export type HalfState = 'off' | 'loading' | 'ready' | 'failed'

export function halfState(wanted: boolean, data: unknown, error: unknown): HalfState {
  if (!wanted) return 'off'
  if (error) return 'failed'
  return data ? 'ready' : 'loading'
}

/**
 * The halves the list is still waiting for while it already shows rows:
 * every half on its way except the one that carries the page, whose wait
 * is the list's own loading state.
 */
/* `NoInfer`: the halves are the keys of `states`, never only the lead's
 * literal — inferred from `lead`, a literal `{ me, ris }` failed the check. */
export function lateHalves<H extends string>(lead: NoInfer<H>, states: Record<H, HalfState>): H[] {
  return (Object.keys(states) as H[]).filter((half) => half !== lead && states[half] === 'loading')
}

/**
 * The Bund halves under the search term — filtered here, not upstream, since
 * 12.11.2026.
 *
 * Until then `q` went to both endpoints: every settled term re-fetched both
 * halves and faded the list while it waited, while the Länder rows, the open
 * Vorlagen and the laws were filtered on the page at once — one search, two
 * code paths, two latencies. The halves now come unsearched and every row
 * kind is searched here, with the predicates the endpoints use
 * (`shared/utils/searchHaystack.ts`), so the same term finds the same rows.
 *
 * What the endpoints computed AFTER their filter has to be computed after
 * this one: the rows and their count (the count line, the placeholder) and
 * `carriedOverFrom` — a sentence about rows of the period before must not
 * stand when the term removed them all. What they compute before any filter
 * stays theirs: the Ressort and period menus, `stationsAvailable`,
 * `euAvailable`, `chainCoverage`. The order is untouched — a filter keeps
 * it, and the page sorts the merged rows anyway.
 *
 * `null` for a half that is not there.
 */
export function searchBundHalves(
  me: Pick<DraftsResponse, 'items' | 'gp'> | null | undefined,
  ris: Pick<RisConsultationsResponse, 'items' | 'ministries' | 'carriedOverFrom' | 'carriedOverIds'> | null | undefined,
  q: string,
): { me: DraftSummary[] | null; ris: RisConsultation[] | null; carriedOverFrom: string | null } {
  const meItems = me ? searchDrafts(me.items, q) : null
  const risItems = ris ? searchRis(ris.items, q, ris.ministries) : null
  const carried = new Set(ris?.carriedOverIds ?? [])
  const meCarried = me ? (meItems!.find((item) => item.gp !== me.gp)?.gp ?? null) : null
  const risCarried = ris?.carriedOverFrom && risItems!.some((item) => carried.has(item.id)) ? ris.carriedOverFrom : null
  return { me: meItems, ris: risItems, carriedOverFrom: meCarried ?? risCarried }
}

/* ------------------------------------------------------------------ *
 * The three facets: coherence, the old addresses, the row predicates
 * ------------------------------------------------------------------ */

/** A norm whose rows can be laws: the only ones „Entwurf" and the route ask anything of. */
export function isLawNorm(norm: NormFilter): boolean {
  return norm === '' || norm === 'gesetz'
}

/**
 * The view as the state may hold it: under a norm that is no law
 * („Verordnungen", „Andere", „Staatsverträge") „Entwurf" and the route
 * stand disabled and their values drop — a control that does not stand
 * drops its value, from the list and the address, so it cannot cut the rows
 * unseen. The routes in their order, repeats dropped.
 */
export function coherentView(v: ArtView): ArtView {
  if (!isLawNorm(v.norm)) return { norm: v.norm, begutachtung: '', weg: [] }
  return { norm: v.norm, begutachtung: v.begutachtung, weg: ROUTES.filter((r) => v.weg.includes(r)) }
}

/**
 * The kinds a value implies (18.12.2026): a Ministerium is a value of
 * „Ministerien", a Klub set one of „Klubs". An address that carries only
 * the value gets its kind written in, so the many links with `?ministry=`
 * keep their rows.
 */
export function withImpliedKinds(v: ArtView, values: { ministry: string; eingebracht: string }): ArtView {
  if (!isLawNorm(v.norm)) return v
  const add: RouteFilter[] = [...(values.ministry ? ['ministerien' as const] : []), ...(values.eingebracht ? ['klubs' as const] : [])]
  return add.every((k) => v.weg.includes(k)) ? v : coherentView({ ...v, weg: [...v.weg, ...add] })
}

export function sameView(a: ArtView, b: ArtView): boolean {
  return a.norm === b.norm && a.begutachtung === b.begutachtung && a.weg.length === b.weg.length && a.weg.every((r, i) => b.weg[i] === r)
}

/* The old select's options (until 18.12.2026), by the pair `art` +
 * `begutachtung` they were written as, and the view each meant. */
type OldOption = '' | 'mit' | 'gesetz' | 'als-antrag' | 'als-ausschussantrag' | 'verordnung' | 'andere' | 'ohne' | 'ohne-vorlage' | 'ohne-antrag' | 'ohne-ausschussantrag' | 'ohne-landesgesetz' | 'initiativantraege' | 'staatsvertraege'
const OLD_VIEW: Record<OldOption, ArtView> = {
  '': ALL_ARTS,
  mit: { norm: '', begutachtung: 'mit', weg: [] },
  gesetz: { norm: 'gesetz', begutachtung: 'mit', weg: [] },
  'als-antrag': { norm: '', begutachtung: 'mit', weg: ['klubs'] },
  'als-ausschussantrag': { norm: '', begutachtung: 'mit', weg: ['ausschuesse'] },
  verordnung: { norm: 'verordnung', begutachtung: '', weg: [] },
  andere: { norm: 'andere', begutachtung: '', weg: [] },
  ohne: { norm: '', begutachtung: 'ohne', weg: [] },
  'ohne-vorlage': { norm: '', begutachtung: 'ohne', weg: ['ministerien'] },
  'ohne-antrag': { norm: '', begutachtung: 'ohne', weg: ['klubs'] },
  'ohne-ausschussantrag': { norm: '', begutachtung: 'ohne', weg: ['ausschuesse'] },
  'ohne-landesgesetz': UNZUGEORDNET_VIEW,
  initiativantraege: { norm: '', begutachtung: '', weg: ['klubs'] },
  staatsvertraege: { norm: 'staatsvertrag', begutachtung: '', weg: [] },
}
const OLD_DRAFT_ARTS = ['gesetz', 'als-antrag', 'als-ausschussantrag', 'verordnung', 'andere']
const OLD_OHNE_ARTS = ['vorlage', 'antrag', 'ausschussantrag', 'landesgesetz']
const OLD_ALONE_ARTS = ['initiativantraege', 'staatsvertraege']

/**
 * An old address (`?art=…`, with or without `begutachtung=ohne|mit`), read
 * as the view it meant (18.12.2026). A mismatched pair reads as the old
 * select read it: a draft kind beside `begutachtung=ohne` is „Alle ohne
 * Entwurf", an Art of „Ohne Entwurf" without it „Alle Arten", one beside
 * `begutachtung=mit` „Alle mit Entwurf"; `art=ministerialentwurf` is
 * `gesetz`. The page rewrites the address to the new parameters.
 */
export function viewOfOldAddress(artParam: unknown, begutachtungParam: unknown): ArtView {
  const rawArt = firstQueryValue(artParam) ?? ''
  const art = rawArt === 'ministerialentwurf' ? 'gesetz' : rawArt
  const b = firstQueryValue(begutachtungParam)
  let option: OldOption = ''
  if (b === 'ohne') option = OLD_OHNE_ARTS.includes(art) ? (`ohne-${art}` as OldOption) : 'ohne'
  else if (b === 'mit') option = OLD_DRAFT_ARTS.includes(art) ? (art as OldOption) : 'mit'
  else if (OLD_DRAFT_ARTS.includes(art) || OLD_ALONE_ARTS.includes(art)) option = art as OldOption
  return OLD_VIEW[option]
}

/* Which rows each view admits — the page asks these for every row kind, so
 * a view's rows are exactly what its controls say (tests/draftFilters,
 * tests/draftFacetsOracle). */

/** „Entwurf" holds drafts: all, or `mit`. */
const draftsStand = (v: ArtView) => v.begutachtung === '' || v.begutachtung === 'mit'
/** „Entwurf" holds rows without a draft: all, or `ohne`. */
const withoutDraftStand = (v: ArtView) => v.begutachtung === '' || v.begutachtung === 'ohne'

/**
 * Whether a row of the given kinds stands under the ticked kinds, each
 * narrowed by its own value (18.12.2026): with kinds ticked, a row stands
 * where one of its kinds is ticked and that kind's value admits it — a
 * Ministerium the row carries, a Klub set its Antrag's movers are; with
 * none ticked every row stands, a Ministerium still narrowing the
 * ministries' rows (under a norm that is no law the kinds are not drawn).
 * A row of no kind (a Gesetzesantrag des Bundesrates) stands only with
 * none ticked.
 */
export function kindsAdmit(
  v: Pick<ArtView, 'weg'>,
  kinds: readonly RouteFilter[],
  row: { ministries?: readonly string[] | null; clubs?: readonly string[] | null },
  values: { ministry?: string; movers?: string } = {},
): boolean {
  const ministryOk = !values.ministry || (row.ministries ?? []).includes(values.ministry.toUpperCase())
  if (!v.weg.length) return !kinds.includes('ministerien') || ministryOk
  return v.weg.some((k) => kinds.includes(k) &&
    (k !== 'ministerien' || ministryOk) &&
    (k !== 'klubs' || moverAdmitsAntrag(values.movers ?? '', { kind: 'initiativantrag', moverClubs: row.clubs ? [...row.clubs] : null })))
}

/**
 * A RIS record or a Land's draft, by its kind: a ministry's or a
 * Landesregierung's draft, so of the kind „Ministerien"; `andere` is the RIS
 * kind `unbestimmt`. A Ministerium narrows the RIS half upstream.
 */
export function viewAdmitsDraft(v: ArtView, kind: RisConsultationKind): boolean {
  if ((v.weg.length && !v.weg.includes('ministerien')) || !draftsStand(v)) return false
  if (v.norm === '') return true
  if (v.norm === 'andere') return kind === 'unbestimmt'
  return v.norm === kind
}

type MeRoutes = Pick<DraftSummary, 'active'> & Partial<Pick<DraftSummary, 'ministryCode' | 'coMinistries'>> & { chain?: Pick<DraftChain, 'motionCitation' | 'motionRoute' | 'rvCitation' | 'motionClubs'> | null }

/**
 * The kinds a Ministerialentwurf's row stands under: „Ministerien" always
 * (it is a ministry's draft, whatever became of it), and the motion its
 * text came as, by the row's own words — „Klubs" for an Initiativantrag
 * (`antragRouteCitation`), „Ausschüsse" for a committee's motion
 * (`committeeRouteCitation`).
 */
export function routesOfMinisterialentwurf(d: MeRoutes): RouteFilter[] {
  return [
    'ministerien',
    ...(antragRouteCitation(d) !== null ? ['klubs' as const] : []),
    ...(committeeRouteCitation(d) !== null ? ['ausschuesse' as const] : []),
  ]
}

/**
 * A Ministerialentwurf: a law draft, so under the law norms and „Entwurf"
 * all or `mit`; with kinds ticked where one of its own is and that kind's
 * value admits it (`kindsAdmit`): a Ministerium among its ministries, or
 * the Klub set of the Antrag its text came as (`DraftChain.motionClubs`,
 * never where they are not known).
 */
export function viewAdmitsMinisterialentwurf(v: ArtView, d: MeRoutes, movers = '', ministry = ''): boolean {
  if (!isLawNorm(v.norm) || !draftsStand(v)) return false
  const ministries = d.ministryCode !== undefined ? draftMinistryCodes({ ministryCode: d.ministryCode, coMinistries: d.coMinistries ?? [] }) : []
  return kindsAdmit(v, routesOfMinisterialentwurf(d), { ministries, clubs: d.chain?.motionClubs ?? null }, { ministry, movers })
}

/* The kind an open item of the second round is; a Bundesrat motion has none. */
const VORLAGE_ROUTE: Record<OpenVorlage['kind'], RouteFilter | null> = {
  regierungsvorlage: 'ministerien',
  ausschussantrag: 'ausschuesse',
  bundesratsantrag: null,
}

/**
 * An open item of the second round — a Regierungsvorlage, a committee's or
 * the Bundesrat's motion (`kind`) — by what is known of a draft before it:
 * under `ohne` only the rows that carry one of its two notes (`none`,
 * `committee`), otherwise every row that is no draft's (a draft's Vorlage
 * is that draft's row). It carries no Ministerium, so a chosen one leaves
 * a Regierungsvorlage out. A Bundesrat motion stands only with no kind ticked.
 */
export function viewAdmitsOpenVorlage(
  v: ArtView,
  consultation: OpenVorlage['consultation']['kind'],
  kind: OpenVorlage['kind'] = 'regierungsvorlage',
  ministry = '',
): boolean {
  if (!isLawNorm(v.norm) || !withoutDraftStand(v)) return false
  const route = VORLAGE_ROUTE[kind]
  if (!kindsAdmit(v, route ? [route] : [], {}, { ministry })) return false
  return v.begutachtung === 'ohne' ? consultation === 'none' || consultation === 'committee' : consultation !== 'draft'
}

/* The kind a law's item is; a Bundesrat motion has none. */
const LAW_ITEM_ROUTE: Record<LawWithoutBegutachtung['item']['kind'], RouteFilter | null> = {
  rv: 'ministerien',
  antrag: 'klubs',
  ausschussantrag: 'ausschuesse',
  bundesratsantrag: null,
}

/**
 * Whether a view shows every motion of a kind of `/api/antraege` as a row
 * — the Initiativanträge under „Klubs", since 22.12.2026 the committee's
 * motions under „Ausschüsse" (`ANTRAG_ROUTE`) —
 * (18.12.2026, maintainer's decision: with nothing chosen the Bund's list
 * holds everything it can hold, and every control only narrows): a law
 * norm, „Entwurf" all, and no route ticked or „Initiativantrag" among them.
 * In every state; the status filter narrows them as every row. This
 * reverses decision 1 of 14.11.2026 (the Anträge only under their own
 * option) and the rule of 16.11.2026 (in the default list only under
 * „Stellungnahme möglich"). Under „Ohne Entwurf" every Antrag no draft's
 * row names, in every state (`antragStandsIn`); under „Mit Entwurf" none
 * as a row of its own: an Antrag that carries a draft's text is that
 * draft's row (`antraegeAtStations`).
 */
export function antragRowsOf(v: ArtView, kind: AntragKind): boolean {
  if (!isLawNorm(v.norm) || v.begutachtung !== '') return false
  return !v.weg.length || v.weg.includes(ANTRAG_ROUTE[kind])
}

/**
 * The route a motion of `/api/antraege` stands under (22.12.2026): an
 * Initiativantrag under „Klubs", a committee's motion under „Ausschüsse",
 * as its open row and its law do (`VORLAGE_ROUTE`, `LAW_ITEM_ROUTE`).
 */
const ANTRAG_ROUTE: Record<AntragKind, RouteFilter> = { initiativantrag: 'klubs', ausschussantrag: 'ausschuesse' }

/** The kind a law's item carries for a motion of `/api/antraege`. */
const ANTRAG_LAW_ITEM: Record<AntragKind, LawWithoutBegutachtung['item']['kind']> = { initiativantrag: 'antrag', ausschussantrag: 'ausschussantrag' }

/** The motions of `/api/antraege`, each kind once. */
export const ANTRAG_KINDS: readonly AntragKind[] = ['initiativantrag', 'ausschussantrag']

/** Whether a view holds a kind's motions under „Ohne Entwurf" (`antragStandsIn`): where its laws stand. */
export function antragOhneRowsOf(v: ArtView, kind: AntragKind): boolean {
  return v.begutachtung === 'ohne' && viewAdmitsBundLaw(v, ANTRAG_LAW_ITEM[kind])
}

/**
 * Whether a Klub set can narrow the view: „Klubs" is ticked and rows carry
 * Klubs — with „Entwurf" all, under „Ohne Entwurf", where the laws that came
 * as an Antrag stand as their Anträge' rows, and under „Mit Entwurf", where
 * a draft whose text came as an Antrag carries its Klubs (18.12.2026).
 */
export function moversApplyTo(v: ArtView): boolean {
  return isLawNorm(v.norm) && v.begutachtung !== 'unzugeordnet' && v.weg.includes('klubs')
}

/** The address's parameter of „Gesetzestext seit der Einbringung": `?nachher=neu`. */
export const AFTER_MOVING_PARAM = 'nachher'

/** `?nachher=`: one of the three values, anything else none. */
export function parseAfterMoving(v: unknown): AfterMovingFilter {
  const s = firstQueryValue(v)
  return s === 'neu' || s === 'geaendert' || s === 'unveraendert' ? s : ''
}

/**
 * Whether „Gesetzestext seit der Einbringung" can narrow the view (18.12.2026,
 * maintainer's decision): only an Initiativantrag's row carries the fact,
 * so the select stands where such rows can — every Antrag where
 * `antragRowsOf` holds, and under „Ohne Entwurf" those no draft's row names
 * (`antragStandsIn`). Not under „Mit Entwurf": an Antrag that carries a
 * draft's text is that draft's row there, and a draft's row has no such
 * fact. Unlike the Klub set it ticks no kind: it is no value of one.
 */
export function afterMovingApplyTo(v: ArtView): boolean {
  return ANTRAG_KINDS.some((kind) => antragRowsOf(v, kind) || antragOhneRowsOf(v, kind))
}

/** The value where it can narrow the view (`afterMovingApplyTo`); else it drops. */
export function coherentAfterMoving(value: AfterMovingFilter, v: ArtView): AfterMovingFilter {
  return afterMovingApplyTo(v) ? value : ''
}

/**
 * Whether a row stands under the chosen value: under „alle" every row, under
 * a value only an Initiativantrag's row whose fact answers it — one that
 * became a law included, being the Antrag's row. Every other row kind lacks
 * the property, and a row that lacks a property matches no chosen value of
 * it (`docs/decisions/lists.md`), so it goes; so does an Antrag the file
 * holds no comparison for, which `afterMovingGapNotes` counts instead.
 */
export function afterMovingAdmitsRow(value: AfterMovingFilter, row: DraftListRow): boolean {
  if (!rowKindsStanding(value).has(row.kind)) return false
  return !value || (row.kind === 'antrag' && antragAfterMovingAdmits(value, row.antrag))
}

/** A kind of the list's rows (`DraftListRow`). */
export type ListRowKind = DraftListRow['kind']
/* Every kind, as a record so that a kind added to `DraftListRow` must be named here. */
const ROW_KIND: Record<ListRowKind, true> = { me: true, ris: true, vorlage: true, land: true, law: true, antrag: true, treaty: true, landAntrag: true }
const EVERY_ROW_KIND: ReadonlySet<ListRowKind> = new Set(Object.keys(ROW_KIND) as ListRowKind[])
const ANTRAG_ROWS: ReadonlySet<ListRowKind> = new Set<ListRowKind>(['antrag'])

/**
 * The kinds of row the chosen values leave standing at all: under a value
 * of „Gesetzestext seit der Einbringung" the Initiativanträge alone,
 * otherwise every kind, each source's own view rules deciding the rest.
 * The one place the kind is decided: the row rule reads it
 * (`afterMovingAdmitsRow`), and so does every source of rows in
 * `useDraftList` before its own view rules, so a kind outside the set
 * brings no row, count or note. Its data may still be asked for where
 * another kind needs it: the drafts name the Anträge their rows stand for
 * (`meNamingAntraege`).
 */
export function rowKindsStanding(afterMoving: AfterMovingFilter): ReadonlySet<ListRowKind> {
  return afterMoving ? ANTRAG_ROWS : EVERY_ROW_KIND
}

/**
 * An enacted law of the Bund no draft's row holds, by the item it came as.
 * `withoutDraft` („ohne Begutachtung", Ausschussbegutachtung) under
 * „Entwurf" all or `ohne`; `others` (budget procedure, „nicht
 * feststellbar") under all only, never under `ohne`, whose claim they do
 * not carry. A law that came as an Initiativantrag is admitted here like
 * any other; which row stands for it — the Antrag's, carrying the law's
 * class, or the law's while the Anträge are not there — is
 * `joinAntragLaws`' (18.12.2026).
 */
export function viewAdmitsBundLaw(v: ArtView, kind: LawWithoutBegutachtung['item']['kind'], set: 'withoutDraft' | 'others' = 'withoutDraft', ministry = ''): boolean {
  if (!isLawNorm(v.norm) || !withoutDraftStand(v)) return false
  if (set === 'others' && v.begutachtung === 'ohne') return false
  // A law carries no Ministerium: a chosen one leaves the Regierungsvorlage's laws out.
  const route = LAW_ITEM_ROUTE[kind]
  return kindsAdmit(v, route ? [route] : [], {}, { ministry })
}

/**
 * One row per Initiativantrag (18.12.2026): the Anträge and the laws they
 * became, joined on the Antrag's period and number. An Antrag whose law the
 * laws' answer holds carries that law (`lawOf`), and its row says the law's
 * class and counts under the law's term, so the count line keeps agreeing
 * with `/zahlen`; the law is then no row of its own (`represented`, by its
 * Kundmachung). Without the Anträge (`null`: on their way or failed) every
 * law stands as its own row, under the Antrag's key, so nothing jumps when
 * they arrive (`federalLawRowKey`). One law per Antrag, the first: a second
 * law of the same Antrag (none in GP XXVI to XXVIII, measured 18.12.2026)
 * would stay a row of its own rather than vanish from the count.
 */
export function joinAntragLaws(
  antraege: readonly Pick<AntragRow, 'gp' | 'inr' | 'kind'>[] | null,
  laws: readonly FederalLaw[] | null,
): { lawOf: Map<string, FederalLaw>; represented: Set<string> } {
  const lawOf = new Map<string, FederalLaw>()
  const represented = new Set<string>()
  if (!antraege || !laws) return { lawOf, represented }
  // Keyed as the rows are (`antragRowKey`), which tells the two kinds apart.
  const anträge = new Set(antraege.map(antragRowKey))
  for (const law of laws) {
    // A committee's motion and its law since 22.12.2026, as an Initiativantrag and its.
    const kind = antragKindOfLaw(law)
    if (!kind) continue
    const key = antragRowKey({ ...law.item, kind })
    if (!anträge.has(key) || lawOf.has(key)) continue
    lawOf.set(key, law)
    represented.add(law.bgblNumber)
  }
  return { lawOf, represented }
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

export function antragDraftsKnownOf(o: { gp: string; drafts: 'ready' | 'other'; chainsMissing: boolean; routesUnfinished: boolean }): AntragDraftsKnown {
  if (o.gp && !antragPathsCover(o.gp)) return 'uncovered'
  return o.drafts === 'ready' && !o.chainsMissing && !o.routesUnfinished ? 'known' : 'unknown'
}

/**
 * Whether an Initiativantrag is a row of the view, by the facets (the other
 * filters cut it as every Antrag row): every Antrag where `antragRowsOf`
 * holds, and under „Ohne Entwurf" every Antrag no draft's row names
 * (maintainer, 18.12.2026: „Entwurf" asks of every row whether its text
 * goes back to a draft in Begutachtung, not only of a law). One that
 * became a law (`law`, from `joinAntragLaws`) stands by its law's class,
 * the same row as in the default view: not where the class is „nicht
 * feststellbar" or the budget's. One that is no law stands in every other
 * state, open, decided, rejected, withdrawn, merged, where the drafts
 * prove it (`draftsKnown`); a promulgated one whose law the answer does
 * not hold stands nowhere under „Ohne Entwurf", its class unknown. Until
 * 18.12.2026 only the laws stood there, so an open Initiativantrag stood
 * under neither „Mit" nor „Ohne Entwurf", while an open Ausschussantrag and
 * Regierungsvorlage without a draft stood under „Ohne Entwurf".
 */
export function antragStandsIn(
  v: ArtView,
  a: Pick<AntragRow, 'state' | 'kind'>,
  law: Pick<FederalLaw, 'consultation'> | null | undefined,
  draftsKnown: AntragDraftsKnown,
): boolean {
  if (antragRowsOf(v, a.kind)) return true
  if (!antragOhneRowsOf(v, a.kind)) return false
  if (law) return law.consultation === 'none' || law.consultation === 'committee'
  return a.state !== 'promulgated' && draftsKnown === 'known'
}

/**
 * Why the Anträge that are no law are missing under „Ohne Entwurf", in one
 * gap sentence (18.12.2026), or null where they stand or are on their way
 * with the drafts (the count line says that).
 */
export function antragOhneGapDe(draftsKnown: AntragDraftsKnown, o: { gp: string; draftsFailed: boolean; routesUnfinished: boolean }): string | null {
  if (draftsKnown === 'uncovered') {
    return gapDe('outOfScope', `ob ein Initiativantrag der ${o.gp}. GP auf einen Entwurf zurückgeht, solange er nicht Gesetz wurde; unter „Ohne Entwurf“ stehen deshalb nur die Initiativanträge, die Gesetz wurden.`)
  }
  if (draftsKnown === 'unknown' && (o.draftsFailed || o.routesUnfinished)) {
    return gapDe('unavailable', 'welche Initiativanträge auf einen Entwurf zurückgehen; unter „Ohne Entwurf“ stehen deshalb vorerst nur die Initiativanträge, die Gesetz wurden.')
  }
  return null
}

/**
 * Whether a federal law is a row of its own in the view: admitted
 * (`viewAdmitsBundLaw`), and not one an Antrag's row stands for — which it is
 * where the Anträge are rows of the view (`anträgeStand`) and the join holds
 * it (`represented`). Under a set of „Eingebracht von" a law that came as an
 * Antrag stands only through its Antrag, which the set can judge.
 */
export function bundLawStandsIn(
  v: ArtView,
  law: Pick<FederalLaw, 'bgblNumber' | 'item'>,
  set: 'withoutDraft' | 'others',
  o: { represented: ReadonlySet<string>; anträgeStand: boolean; movers: string; ministry?: string },
): boolean {
  if (!viewAdmitsBundLaw(v, law.item.kind, set, o.ministry ?? '')) return false
  if (o.anträgeStand && o.represented.has(law.bgblNumber)) return false
  return !(o.movers && law.item.kind === 'antrag' && !o.represented.has(law.bgblNumber))
}

/**
 * The Bund's law rows a view shows (10.12.2026): both sets, each by
 * `viewAdmitsBundLaw`. Unordered.
 */
export function federalLawsOf(laws: Pick<FederalLawsOfPeriod, 'withoutDraft' | 'others'>, v: ArtView): FederalLaw[] {
  return [
    ...laws.withoutDraft.filter((l) => viewAdmitsBundLaw(v, l.item.kind)),
    ...laws.others.filter((l) => viewAdmitsBundLaw(v, l.item.kind, 'others')),
  ]
}

/* A Land's law's route as RIS states it. */
const LAND_ROUTE: Record<NonNullable<LandLaw['route']>['kind'], RouteFilter> = {
  vorlage: 'ministerien',
  antrag: 'klubs',
}

/**
 * A Land's law without a draft joined to it. Under „Entwurf" all every
 * law; under `ohne` only the evidenced „ohne Begutachtung" (Salzburg);
 * under `unzugeordnet` every law the count line calls so — „ohne
 * Begutachtung", or the register reaches back far enough (`registerCovers`)
 * — never the plain „Landesgesetz" before its reach, for which a draft may
 * have existed (`draftCountLineDe`). A ticked route by the route RIS states.
 */
export function viewAdmitsLandLaw(
  v: ArtView,
  law: Pick<LandLaw, 'begutachtung' | 'registerCovers'> & { route: Pick<NonNullable<LandLaw['route']>, 'kind'> | null },
): boolean {
  if (!isLawNorm(v.norm)) return false
  const none = law.begutachtung.kind === 'none'
  const byDraft = v.begutachtung === ''
    ? true
    : v.begutachtung === 'ohne' ? none : v.begutachtung === 'unzugeordnet' ? none || law.registerCovers === true : false
  if (!byDraft) return false
  return !v.weg.length || (!!law.route && v.weg.includes(LAND_ROUTE[law.route.kind]))
}

/**
 * Whether a view shows the treaties of `/api/staatsvertraege` (18.12.2026,
 * maintainer's decision; only under „Staatsverträge" from decision 3 of
 * 14.11.2026): with nothing chosen and under „Staatsverträge". Not under
 * „Mit Entwurf" or „Ohne Entwurf", since a treaty claims nothing about a
 * Begutachtung, nor under a route, which is the laws'.
 */
export function treatyRowsOf(v: ArtView): boolean {
  if (v.norm !== 'staatsvertrag' && !(v.norm === '' && v.begutachtung === '')) return false
  return !v.weg.length || v.weg.includes('ministerien')
}

/**
 * Which draft halves a view shows rows of: the Ministerialentwürfe under
 * the law norms and „Entwurf" all or `mit` (with a route ticked, those
 * whose row names it); the RIS and Länder halves only without a route,
 * which their rows do not carry.
 */
export function draftRowsOf(v: ArtView): { me: boolean; ris: boolean; laender: boolean } {
  const drafts = draftsStand(v) && v.norm !== 'staatsvertrag'
  const ministries = !v.weg.length || v.weg.includes('ministerien')
  return { me: drafts && isLawNorm(v.norm), ris: drafts && ministries, laender: drafts && ministries }
}

/**
 * Whether the full text can hold a row of this view (15.11.2026; widened
 * 10.12.2026). It searches the Bund's Begutachtungen of the period and its
 * Regierungsvorlagen, so its hits are drafts, RIS records, laws that came as
 * a Regierungsvorlage, and Vorlagen and treaties. None where the view's
 * rows are out of its reach: the Länder's laws without an assigned draft,
 * and under „Ohne Entwurf" the laws that came as a motion alone (an Antrag
 * is not in RIS). There the line above the list says that only the titles
 * were searched.
 */
export function fullTextAdmitsView(v: ArtView): boolean {
  if (v.begutachtung === 'unzugeordnet') return false
  return !(v.begutachtung === 'ohne' && v.weg.length && !v.weg.includes('ministerien'))
}

/**
 * Whether RIS's full text can answer under these filters (`useFullTextSearch`):
 * not on a list without the Bund (its documents are the Bund's), not where
 * the view is no Bund period (`gp` empty: a span of the reader's own, one
 * Land's period), not under „Setzt EU-Recht um" (a hit carries no EU fact),
 * not under a value of „Eingebracht von" (17.12.2026: the Anträge it narrows
 * to are not in RIS, and a hit carries no mover), and not under a view none
 * of its hits can belong to. Where it cannot, the list says that only the
 * titles were searched.
 */
export function fullTextAppliesTo(o: { bund: boolean; gp: string; eu: string; movers: string; view: ArtView }): boolean {
  if (!o.bund || !o.gp || o.eu || o.movers) return false
  return fullTextAdmitsView(o.view)
}

/** A full-text hit by the applied view, by the rule of the row it is in the
 *  list: a Ministerialentwurf's, a RIS record's kind, a law's
 *  (`viewAdmitsBundLaw`), and a Vorlage's as a Regierungsvorlage without a
 *  draft (a treaty's under „Alle Arten" and „Staatsverträge"). */
export function viewAdmitsSearchHit(v: ArtView, entry: BegutSearchEntry): boolean {
  switch (entry.kind) {
    case 'draft': return viewAdmitsMinisterialentwurf(v, entry.draft)
    case 'ris': return viewAdmitsDraft(v, entry.consultation.kind)
    case 'law': return viewAdmitsBundLaw(v, entry.law.item.kind, entry.law.consultation === 'none' || entry.law.consultation === 'committee' ? 'withoutDraft' : 'others')
    case 'vorlage': return entry.vorlage.itemKind === 'staatsvertrag'
      ? sameView(v, ALL_ARTS) || v.norm === 'staatsvertrag'
      : isLawNorm(v.norm) && v.begutachtung === '' && (!v.weg.length || v.weg.includes('ministerien'))
  }
}

/** The station a treaty's row stands at, for the station tabs: the Vorlage
 *  while the house has it, the Bundesgesetzblatt once promulgated, and
 *  Parlament once approved without a Kundmachung found, or lapsed. */
export function treatyStationOf(state: TreatyState): DraftStation {
  if (state === 'pending') return 'rv'
  return state === 'promulgated' ? 'bgbl' : 'parlament'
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

/**
 * The station an open Vorlage's or motion's row stands at, for the station
 * tabs (16.11.2026). A MOTION — a committee's (`ausschussantrag`) or the
 * Bundesrat's (`bundesratsantrag`) — stands at „Parlament / Landtag" from its
 * Einlangen, whatever its status: a motion's path has no Regierungsvorlage,
 * and `/wege` draws it with „entfällt" there and its mark at Parlament. The
 * tab „Regierungsvorlage" holds the government's Vorlagen only. A
 * Regierungsvorlage stands where its endpoint read it from Parliament's
 * status (`OpenVorlage.station`, `stationFor`), `rv` where a row carries
 * none. The one rule for these rows: the endpoint's field stays the status
 * reading, and the kind is decided here.
 */
export function openVorlageStationOf(v: Pick<OpenVorlage, 'station' | 'kind'>): DraftStation {
  if (v.kind !== 'regierungsvorlage') return 'parlament'
  return v.station ?? 'rv'
}

/**
 * The station an Initiativantrag's row stands at, for the station tabs:
 * Parlament from its Einlangen while the house has it (16.11.2026, as
 * `/wege` draws the motion's path, and as `openVorlageStationOf` files the
 * other motions — until then the slot an open Vorlage takes, „Regierungsvorlage"),
 * the Bundesgesetzblatt once promulgated, and Parlament too for every end the
 * house reached without a Kundmachung.
 */
export function antragStationOf(state: AntragState): DraftStation {
  return state === 'promulgated' ? 'bgbl' : 'parlament'
}

/**
 * The open Vorlagen that are rows under a station set and a view
 * (11.12.2026, out of `useDraftList`): each under the tab of its own
 * station (`openVorlageStationOf`), and only those the view admits
 * (`viewAdmitsOpenVorlage`; with nothing chosen the Vorlagen without a
 * draft, a draft's Vorlage being that draft's row). The list then cuts by
 * its search and span; `/bund`'s previews take them as they are, so the
 * preview's rows are the list's first.
 */
export function openVorlagenAtStations(items: readonly OpenVorlage[], st: readonly DraftStation[], v: ArtView, ministry = ''): OpenVorlage[] {
  return items
    .filter((item) => !st.length || st.includes(openVorlageStationOf(item)))
    .filter((item) => viewAdmitsOpenVorlage(v, item.consultation.kind, item.kind, ministry))
}

/**
 * The Initiativanträge that are rows under a station set and a status
 * (11.12.2026, out of `useDraftList`): „Stellungnahme möglich" the open
 * ones, „Nicht möglich" the rest, each at its station (`antragStationOf`).
 * An Antrag a Ministerialentwurf's row names (`antragRouteCitation`, 2/ME →
 * 416/A) is that draft's row: `/api/antraege` leaves it out
 * (`carriedAntraege`), and `me` — the period's drafts, before any search,
 * topic or set of Klubs (18.12.2026) — keeps it out where that answer read
 * the station map later than the drafts' did.
 */
export function antraegeAtStations(
  items: readonly AntragRow[],
  st: readonly DraftStation[],
  status: DraftStatus,
  me: readonly DraftSummary[],
  open: readonly Pick<OpenVorlage, 'citation'>[] = [],
): AntragRow[] {
  // Both routes (22.12.2026): „als Ausschussantrag 684 d.B." names a committee's motion as surely.
  const named = new Set(me.map(motionRouteCitation).filter((c): c is string => c !== null))
  // A committee's motion the second round lists is that row (22.12.2026):
  // the answer leaves the open ones out, and one whose record it could not
  // read stands as „in Behandlung" until the second round says otherwise.
  const second = new Set(open.map((v) => v.citation))
  return items
    .filter((a) => !named.has(a.citation) && !second.has(a.citation))
    .filter((a) => status === 'all' || (status === 'open') === (a.state === 'open'))
    .filter((a) => !st.length || st.includes(antragStationOf(a.state)))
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
const ANTRAG_COUNTS_TOO_MANY = gapDe('outOfScope', 'die Zahl der Stellungnahmen je Initiativantrag in dieser Gesetzgebungsperiode; es sind zu viele für eine Abfrage. Die Seite jedes Antrags nennt sie.')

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

/* ------------------------------------------------------------------ *
 * The rows without a draft: shown, asked for, and what they decide
 * (14.11.2026)
 *
 * Three answers come late, on the client: the Bund's laws without a draft
 * (`/api/bundesgesetze`), the Länder's laws (`/api/laender/gesetze`)
 * and the open Regierungsvorlagen (`/api/dashboard/zweite-runde`). They are
 * rows — and two of them also say whether „Ohne Entwurf" can be offered.
 * One rule for every value: its availability is known before it is chosen.
 * So under every view the answers that decide availability are asked for —
 * never shown, counted or announced where the view holds no such rows
 * (`withoutDraftRowsOf`) — and the answers only rows need are not.
 * ------------------------------------------------------------------ */

/** Which rows without a draft a view shows. None under „Mit Entwurf" and the norms that are no law. */
export function withoutDraftRowsOf(v: ArtView): { vorlagen: boolean; bundLaws: boolean; landLaws: boolean } {
  return {
    vorlagen: viewAdmitsOpenVorlage(v, 'none') || viewAdmitsOpenVorlage(v, 'none', 'ausschussantrag') || viewAdmitsOpenVorlage(v, 'none', 'bundesratsantrag'),
    bundLaws: (['rv', 'antrag', 'ausschussantrag'] as const).some((kind) => viewAdmitsBundLaw(v, kind)),
    landLaws: isLawNorm(v.norm) && v.begutachtung !== 'mit',
  }
}

/** What the sources and the other controls say before any answer: the Bund
 *  among them, a Land that applies, Salzburg (`OHNE_LANDS`) among those. */
export interface FacetSources {
  bund: boolean
  landsApply: boolean
  ohneLandsApply: boolean
  /** A chosen Land whose RIS records name a law's route applies (`LAND_ROUTE_IN_RIS`, 18.12.2026). */
  routeLandsApply?: boolean
}

/** The answers that decide what the sources leave open. `undefined`: not
 *  there yet — unknown is not unavailable, so the value stays enabled. */
export interface FacetAnswers {
  bundLaws?: Pick<FederalLawsOfPeriod, 'available' | 'gap'> & Partial<Pick<FederalLawsOfPeriod, 'coversFrom'>> | null
  bundLawsFailed?: boolean
  /** The Bund's laws answered `pending` or `unread` and the page will ask
   *  again (15.11.2026): still unknown, so „Ohne Entwurf" stays enabled — and
   *  the list counts them as on its way (stripe, hidden line). Only the last answer of the
   *  retries decides. */
  bundLawsRetrying?: boolean
  sbgLaws?: Pick<LandLawSource, 'state' | 'statements'> | null
  /** Salzburg's statements are `pending` and the page will ask again: the
   *  same as `bundLawsRetrying`, for where Salzburg alone decides. */
  sbgLawsRetrying?: boolean
  landLawsFailed?: boolean
  /** The Bund's period in view — the chosen one, else the running one the
   *  Ministerialentwürfe answered for; '' while neither is known. */
  gp?: string
  /** The Ministerialentwürfe came without their chains (`stationsAvailable:
   *  false`): no row can name its route. */
  chainsMissing?: boolean
  /** The running period ('' while unknown): the committee's route is matched for it alone. */
  currentGp?: string
  /** The rows' chains were built before the motion routes' live match finished (`routesCheckedThrough`). */
  routesUnfinished?: boolean
}

/* The two motion routes of a draft: rows that came without the chain that
 * names the route, or chains built before the live match finished — then a
 * row may lack its route for a while (04.12.2026), never an empty list. */
function routeRowsReason(a: FacetAnswers, gapText: GapText): string | null {
  if (a.chainsMissing) return gapText('unread')
  return a.routesUnfinished ? gapText('pending') : null
}

/* The Initiativantrag under „Mit Entwurf": a period the route table does not cover, else as both. */
function antragRouteReason(a: FacetAnswers, gapText: GapText): string | null {
  if (a.gp && !antragPathsCover(a.gp)) return ANTRAG_ROUTE_UNAVAILABLE
  return routeRowsReason(a, gapText)
}

/* The Ausschussantrag under „Mit Entwurf": a period other than the running one, else as both. */
function committeeRouteReason(a: FacetAnswers, gapText: GapText): string | null {
  if (a.gp && a.currentGp && a.gp !== a.currentGp) return COMMITTEE_ROUTE_UNAVAILABLE
  return routeRowsReason(a, gapText)
}

type GapText = (gap: FederalLawsGap | null | undefined, coversFrom?: string) => string | null

/** Each value's reason, or null; a value without an entry has none. */
export interface FacetReasons {
  norm: Partial<Record<NormFilter, string | null>>
  begutachtung: Partial<Record<BegutachtungFilter, string | null>>
  weg: Partial<Record<RouteFilter, string | null>>
}

/**
 * Which values cannot apply, each with its reason (14.11.2026, by control
 * since 18.12.2026). The sources' reasons first, decided on the first
 * render, on the server too: „Andere" and „Staatsverträge" without the
 * Bund, „Ohne Entwurf" with neither the Bund nor Salzburg, „Ohne
 * zugeordneten Entwurf" without a Land, the Ausschussantrag without the
 * Bund. Then the answers': where the Bund is a source its laws' answer
 * decides „Ohne Entwurf" (a period that cannot carry the claim, an answer
 * not read), else Salzburg's; a failed fetch is no answer either. An answer
 * the page will ask again for is no answer yet: unknown is not unavailable.
 *
 * The route's reasons depend on „Entwurf" as it APPLIES (`begutachtung`):
 * under „Mit Entwurf" a chip filters Ministerialentwürfe by their route, so
 * the route table's period, the chains and the live match decide it (the
 * Regierungsvorlage needs the chains alone); on a list of the Länder a Land's
 * law carries its route only where „ohne Begutachtung" is evidenced
 * (Salzburg), so the two chips apply only under „Ohne Entwurf" — today's
 * reach, kept (18.12.2026).
 */
export function facetReasonsFor(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter): FacetReasons {
  return facetReasonsWith(s, a, begutachtung, begutachtungGapReason)
}

/**
 * The same values with the same reasons, worded short for the option's own
 * label (15.11.2026): a disabled <option> carries no tooltip a screen
 * reader announces, but its text is read. The long reason stays the note's
 * (`facetUnavailableNote`).
 */
export function facetOptionReasonsFor(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter): FacetReasons {
  return facetReasonsWith(s, a, begutachtung, begutachtungGapShort)
}

function facetReasonsWith(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter, gapText: GapText): FacetReasons {
  const R = FACETS_DE.reasons
  let ohne: string | null
  if (!s.bund && !s.ohneLandsApply) ohne = R.ohne
  else if (s.bund) {
    ohne = a.bundLawsFailed
      ? gapText('unread')
      : a.bundLaws?.available === false && !a.bundLawsRetrying ? gapText(a.bundLaws.gap, a.bundLaws.coversFrom) : null
  } else if (a.landLawsFailed || a.sbgLaws?.state === 'unavailable') {
    ohne = gapText('unread')
  } else {
    ohne = a.sbgLaws?.statements === 'pending' && !a.sbgLawsRetrying ? gapText('pending') : null
  }
  const weg: FacetReasons['weg'] = s.bund
    ? begutachtung === 'mit'
      ? {
          klubs: antragRouteReason(a, gapText),
          ausschuesse: committeeRouteReason(a, gapText),
        }
      : {}
    : {
        klubs: begutachtung === 'mit' ? R.landDraftRoute : s.routeLandsApply === false ? R.landRouteNotInRis : null,
        ausschuesse: R.ausschuesse,
      }
  return {
    norm: { andere: s.bund ? null : R.andere, staatsvertrag: s.bund ? null : R.staatsvertrag },
    begutachtung: { ohne, unzugeordnet: s.landsApply ? null : R.unzugeordnet },
    weg,
  }
}

/** The one line a link to a value that cannot apply gets: which, why, and that the list is not cut by it. */
export function facetUnavailableNote(label: string, reason: string): string {
  return `„${label}“: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}; die Liste ist deshalb nicht danach gefiltert.`
}

/**
 * The view that filters, and the notes on what it could not apply: each
 * chosen value whose reason stands steps back alone — the list is not cut
 * by it, and one note says why — never the others. „Entwurf" first, since
 * the route's reasons follow the value of it that applies.
 */
export function appliedViewOf(chosen: ArtView, reasonsUnder: (begutachtung: BegutachtungFilter) => FacetReasons, level: StationLevel = 'bund'): { view: ArtView; notes: string[] } {
  const v = coherentView(chosen)
  const notes: string[] = []
  const first = reasonsUnder(v.begutachtung)
  const normReason = first.norm[v.norm]
  if (normReason) notes.push(facetUnavailableNote(FACETS_DE.norm.options[v.norm], normReason))
  const begReason = first.begutachtung[v.begutachtung]
  if (begReason) notes.push(facetUnavailableNote(FACETS_DE.begutachtung.options[v.begutachtung], begReason))
  const begutachtung = begReason ? '' : v.begutachtung
  const reasons = begReason ? reasonsUnder(begutachtung) : first
  const weg = v.weg.filter((r) => {
    const reason = reasons.weg[r]
    if (reason) notes.push(facetUnavailableNote(routeOptionsDe(level)[r], reason))
    return !reason
  })
  return { view: { norm: normReason ? '' : v.norm, begutachtung, weg }, notes }
}

export interface FacetOption<V extends string> {
  value: V
  label: string
  disabled: boolean
}

/** An option that cannot apply names its reason after its label, in short words. */
function facetOption<V extends string>(value: V, label: string, reason: string | null | undefined): FacetOption<V> {
  return reason
    ? { value, label: `${label} – ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`, disabled: true }
    : { value, label, disabled: false }
}

/**
 * Which controls stand (18.12.2026, maintainer's decision: „each view draws
 * the select that fits its rows; a select that does not stand drops its
 * value"). A control that cannot apply to the view's rows is not drawn —
 * no dashed control, no line explaining it — and its value drops
 * (`coherentStanding`):
 *
 *  - „Entwurf" and the route ask what only laws have: under a norm that is
 *    no law neither stands;
 *  - the route on a list of the Länder only where it can apply, today's
 *    reach: under „Ohne Entwurf" where a Land with evidenced laws applies
 *    (Salzburg), and then only the Regierungsvorlage and the
 *    Initiativantrag (`LandLaw.route` knows no committee's motion);
 *  - „Eingebracht von" only where rows carry Klubs: the Bund's list, a law
 *    norm, „Entwurf" all or „Ohne Entwurf" (18.12.2026: there the laws that
 *    came as an Antrag are their Anträge' rows).
 *
 * A value that stands and still cannot apply for a reason of the data (a
 * period the route table does not cover, chains missing, „Ohne Entwurf"
 * not available) keeps its control, dashed with its reason
 * (`facetControlsFor`).
 */
export interface FacetsStanding {
  /** The list's level: the kinds' words differ by it (18.12.2026). */
  level: StationLevel
  begutachtung: boolean
  /** The route chips that stand, in their order; none: the group is not drawn. */
  weg: readonly RouteFilter[]
  movers: boolean
  /** „Gesetzestext seit der Einbringung": the Bund's list, where Antrag rows can stand (`afterMovingApplyTo`). */
  afterMoving: boolean
}

/**
 * `eu`: „Setzt EU-Recht um" is pressed. An Antrag's row carries no EU fact
 * and steps back under it (lists.md, the Klub select), so „Text nach der
 * Einbringung" could only empty the list there and is not drawn.
 */
export function facetsStanding(o: { bund: boolean; chosen: ArtView; eu?: boolean }): FacetsStanding {
  const law = isLawNorm(o.chosen.norm)
  /* On a list of the Länder wherever a law norm is chosen (18.12.2026): a
   * Land's draft is the Landesregierung's, and its law carries the route
   * RIS names (`LAND_ROUTE_IN_RIS`); until then only under „Ohne Entwurf"
   * for Salzburg. No committee's motion: `LandLaw.route` knows none. */
  const weg: readonly RouteFilter[] = !law ? [] : o.bund ? ROUTES : ['ministerien', 'klubs']
  return {
    level: o.bund ? 'bund' : 'land',
    begutachtung: law,
    weg,
    movers: o.bund && law && o.chosen.begutachtung !== 'unzugeordnet',
    afterMoving: o.bund && !o.eu && afterMovingApplyTo(o.chosen),
  }
}

/** The state without the values of controls that do not stand (`facetsStanding`). */
export function coherentStanding(v: ArtView, movers: MoverFilter, standing: FacetsStanding, afterMoving: AfterMovingFilter = ''): { view: ArtView; movers: MoverFilter; afterMoving: AfterMovingFilter } {
  const view = coherentView({ ...v, begutachtung: standing.begutachtung ? v.begutachtung : '', weg: v.weg.filter((r) => standing.weg.includes(r)) })
  return {
    view,
    movers: standing.movers ? coherentMovers(movers, view) : '',
    afterMoving: standing.afterMoving ? coherentAfterMoving(afterMoving, view) : '',
  }
}

/**
 * The options of „Art" and „Entwurf" and the route's chips in the state
 * the list is in. Two values appear only where they can hold a row —
 * „Andere" while the view holds one (`others`), „Ohne zugeordneten
 * Entwurf" while a Land is selected — and always while chosen, so a link
 * never lands on a blank select. An option with a reason stands disabled
 * and names the reason after its label (15.11.2026): a disabled option
 * gives no tooltip a screen reader announces, and a greyed option without a
 * word read as a broken menu. A chip with a reason stands dashed and says
 * it to a screen reader (`ToggleChip`). Only the chips that stand
 * (`facetsStanding`).
 */
export function facetControlsFor(o: {
  chosen: ArtView
  others: boolean
  landSelected: boolean
  standing: FacetsStanding
  /** The short reasons (`facetOptionReasonsFor`). */
  reasons: FacetReasons
}): {
  norm: FacetOption<NormFilter>[]
  begutachtung: FacetOption<BegutachtungFilter>[]
  weg: (FacetOption<RouteFilter> & { pressed: boolean; reason: string | null; hint: string })[]
} {
  const N = FACETS_DE.norm.options
  const B = FACETS_DE.begutachtung.select
  const norms = (['', 'gesetz', 'verordnung', 'staatsvertrag', 'andere'] as const)
    .filter((n) => n !== 'andere' || o.others || o.chosen.norm === 'andere')
  const begutachtungen = (['', 'mit', 'ohne', 'unzugeordnet'] as const)
    .filter((b) => b !== 'unzugeordnet' || o.landSelected || o.chosen.begutachtung === 'unzugeordnet')
  return {
    norm: norms.map((n) => facetOption(n, N[n], o.reasons.norm[n])),
    begutachtung: o.standing.begutachtung ? begutachtungen.map((b) => facetOption(b, B[b], o.reasons.begutachtung[b])) : [],
    weg: o.standing.weg.map((r) => {
      const reason = o.reasons.weg[r] ?? null
      const hint = FACETS_DE.weg.hints[o.standing.level][r]
      return { ...facetOption(r, routeOptionsDe(o.standing.level)[r], null), disabled: !!reason, pressed: o.chosen.weg.includes(r), reason, hint }
    }),
  }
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

/**
 * Which of the three answers the page asks for, under the view the sources
 * leave applied. Rows: what that view shows — under „Ohne Entwurf" and
 * „Ohne zugeordneten Entwurf" what the view shows without them, since the
 * answer may still send the value back. Availability, under every view:
 * the Bund's laws while the Bund is a source, the Länder's laws where
 * Salzburg alone decides. The open Vorlagen decide nothing, so a view
 * without them never asks for them.
 */
export function withoutDraftRequests(v: ArtView, s: FacetSources): { vorlagen: boolean; bundLaws: boolean; landLaws: boolean } {
  const rows = withoutDraftRowsOf(v.begutachtung === 'ohne' || v.begutachtung === 'unzugeordnet' ? { ...v, begutachtung: '' } : v)
  return {
    vorlagen: s.bund && rows.vorlagen,
    bundLaws: s.bund,
    landLaws: s.landsApply && (rows.landLaws || (!s.bund && s.ohneLandsApply)),
  }
}

/** Whether a value of „Entwurf" holds only rows without a draft: every draft steps back. */
export function isWithoutDraft(begutachtung: BegutachtungFilter): boolean {
  return begutachtung === 'ohne' || begutachtung === 'unzugeordnet'
}

/**
 * The one rule for what „Ohne Entwurf" takes from the other filters
 * (10.11.2026): the Ministerium — its rows carry none, so a Ministerium
 * could only empty the list, and a per-ministry filter over them would be
 * the ranking by ministry this product does not make. Only while it applies
 * (`applies`: chosen, and not unavailable for the period or the sources);
 * choosing another value restores nothing. Not the topic (15.12.2026): the
 * open Vorlagen without a draft carry one, and the laws without a draft
 * that stand under none step back with their „Nicht im Monitor" sentence
 * (`TOPIC_SCOPE_DE`), as everywhere else.
 */
export function coherentFilters<T extends { ministry: string }>(f: T, applies: boolean): T {
  return { ...f, ministry: applies ? '' : f.ministry }
}

/** The instrument kind the draft halves are asked for (`/api/ris-drafts?art=`),
 *  or none: „Staatsverträge" is no instrument kind of the RIS half. */
export function draftKindArt(norm: NormFilter): '' | RisConsultationKind {
  if (norm === 'andere') return 'unbestimmt'
  return norm === 'gesetz' || norm === 'verordnung' ? norm : ''
}

/**
 * Two orders since 02.10.2026, each a column of the list. „Zuletzt
 * dazugekommen" (`neu`) and the title order that replaced it for a day
 * (`titel`) went; old links with either open the default order, like any
 * key nothing matches.
 */
export type SortKey = 'frist' | 'stellungnahmen'

/**
 * „Setzt EU-Recht um": the drafts
 * whose EU fact says they implement EU law — `umsetzung` and
 * `ueber-umsetzung`, the two markers the fact leads with „Setzt EU-Recht
 * um". One value, not the four markers: the question a reader brings is
 * „which drafts implement EU law", and a draft that only accompanies a
 * regulation answers no deadline. A chip, off by default, so it stays out
 * of the URL while off. Available under every Art: a Verordnung can
 * implement a directive as well as a law can.
 */
export type EuFilter = '' | 'umsetzung'

/** The filters the URL shares besides the page's own. The three facets are
 *  not among them: they select the halves, so the page leaves an excluded
 *  endpoint unasked instead of passing the value on. (`/api/ris-drafts` does take an
 *  `art`, but it means the instrument kind — a different vocabulary.) `q`
 *  is, but the endpoints are not asked with it (`draftApiQuery`). */
export interface DraftQueryFilters {
  status: DraftStatus
  stations: DraftStation[]
  gp: string
  ministry: string
  /** The debounced term, already trimmed. */
  q: string
  eu: EuFilter
}

export interface DraftFilterValues extends DraftQueryFilters {
  /**
   * A Land's own period, `sbg-17` (`?landtag=`, 14.11.2026) — only while that
   * one Land is the selection (`coherentSpan`); '' otherwise. Never sent to
   * the Bund's endpoints, so not in `DraftQueryFilters`.
   */
  landtag: string
  /**
   * A span of the reader's own (`?von=&bis=`, 18.11.2026): two ISO days, the
   * second '' while it runs to today. While `von` is set it is THE span — no
   * `gp` or `landtag` goes into the URL beside it (`draftUrlQuery`), and the
   * period it resolves to is the composable's business (`customSpanOf`).
   */
  von: string
  bis: string
  /** „Art" (`?norm=`, 18.12.2026): the kind of norm. */
  norm: NormFilter
  /** „Entwurf" (`?begutachtung=`): `mit`, `ohne`, `unzugeordnet`. Out of the URL while all. */
  begutachtung: BegutachtungFilter
  /**
   * The kinds of „Eingebracht von" ticked (`?wer=` repeated, 18.12.2026;
   * several meaning OR, in `ROUTES`' order; empty for none, which narrows
   * nothing).
   */
  weg: RouteFilter[]
  /**
   * The chosen topics (03.12.2026; several, meaning OR):
   * labels and `ohne` for the drafts not tagged yet (`shared/utils/topics.ts`),
   * in the menu's order; empty for none, which narrows nothing. The address
   * repeats the parameter, `?thema=A&thema=B` (`topicsFromQuery`). Not in
   * `DraftQueryFilters`: the page filters the Ministerialentwürfe itself, as
   * it searches them (`useDraftList`), so the sentences under a topic can
   * count the drafts its other filters leave — the endpoint still takes
   * `thema` for every other caller.
   */
  thema: string[]
  /**
   * „Eingebracht von" (17.12.2026, `app/utils/movers.ts`): '' for every
   * mover, or one recorded set of Klubs (`?eingebracht=`). A property of the
   * route „Initiativantrag" (18.12.2026): it stands only while that route
   * is ticked (`coherentMovers`). Filtered on the page, never sent.
   */
  eingebracht: MoverFilter
  /**
   * „Gesetzestext seit der Einbringung" (18.12.2026, `app/utils/afterMoving.ts`):
   * '' for every row, or what became of an Initiativantrag's text after it
   * was moved (`?nachher=`). Only an Antrag's row carries it, so a value
   * leaves no other row (`afterMovingAdmitsRow`); it stands only where
   * Antrag rows can (`coherentAfterMoving`). Filtered on the page, never sent.
   */
  nachher: AfterMovingFilter
  sort: SortKey
  /** The order turned round (`SortHeader`, 06.11.2026): `?reverse=1`. */
  reversed: boolean
}

/**
 * One station, the first the address names that the procedure knows
 * (16.11.2026, maintainer's decision). The address carried a list until
 * then (`station=rv,parlament`), and the strip showed such a set as a sixth
 * tab „A + B", then as two tabs selected at once — a state no control of the
 * page could produce. Nothing on the site links several any more; an old
 * link that does opens on its first station. The filter stays a list in its
 * type: none or one.
 */
function parseStations(v: unknown): DraftStation[] {
  const raw = firstQueryValue(v) ?? ''
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is DraftStation => (DRAFT_STATION_ORDER as readonly string[]).includes(s))
    .slice(0, 1)
}

function parseStatus(v: unknown): DraftStatus {
  const s = firstQueryValue(v)
  return s === 'open' || s === 'closed' ? s : 'all'
}

function parseEu(v: unknown): EuFilter {
  return firstQueryValue(v) === 'umsetzung' ? 'umsetzung' : ''
}

function parseNorm(v: unknown): NormFilter {
  const s = firstQueryValue(v)
  return s === 'gesetz' || s === 'verordnung' || s === 'staatsvertrag' || s === 'andere' ? s : ''
}

function parseBegutachtung(v: unknown): BegutachtungFilter {
  const s = firstQueryValue(v)
  return s === 'ohne' || s === 'mit' || s === 'unzugeordnet' ? s : ''
}

/** `?wer=` repeated: the known kinds in their order, repeats dropped. */
function parseWeg(v: unknown): RouteFilter[] {
  const values = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string')
  return ROUTES.filter((r) => values.includes(r))
}

/**
 * The view an address names: an old one (`art`, 18.12.2026) translated by
 * `viewOfOldAddress`, else the three parameters; either held coherent
 * (`coherentView`).
 */
export function viewOfQuery(query: Record<string, unknown>): ArtView {
  if (query.art !== undefined) return coherentView(viewOfOldAddress(query.art, query.begutachtung))
  return coherentView({ norm: parseNorm(query.norm), begutachtung: parseBegutachtung(query.begutachtung), weg: parseWeg(query[VON_KIND_PARAM]) })
}

/**
 * A Klub set is the value of the kind „Klubs", and stands only where it can
 * narrow rows: „Klubs" ticked, a law norm, not „Ohne zugeordneten Entwurf"
 * (`moversApplyTo`); else it drops.
 */
export function coherentMovers(movers: MoverFilter, v: ArtView): MoverFilter {
  return moversApplyTo(v) ? movers : ''
}

function parseSort(v: unknown): SortKey {
  const s = firstQueryValue(v)
  return s === 'stellungnahmen' ? s : 'frist'
}

/* The newest period the calendar has a row for — it gains one the day a
 * period convenes (`GP_STARTS`). */
const NEWEST_CALENDAR_GP = intToRoman(Math.max(...Object.keys(GP_STARTS).map((g) => romanToInt(g) ?? 0)))

/**
 * A period both endpoints will answer for, or none — which is the running
 * one.
 *
 * Passed through unchecked until 22.10.2026, and the endpoints refuse what
 * does not pass here: 400 for a code that is no Roman numeral, 404 for one
 * past the running period's successor (`readListQuery`,
 * `requirePlausibleGp`). `?gp=XYZ` left the list as an error card without
 * its filters, and „Erneut versuchen" asked the same question again. So the
 * server's rule (`isPlausibleGp`), held against the newest period the
 * calendar knows: the running one is an upstream call the browser does not
 * make, and a calendar a period behind only drops a code that would have
 * shown an empty list. Lower case is read the way the server reads it — a
 * messenger lowercases links.
 */
function parseGp(v: unknown): string {
  const s = (firstQueryValue(v) ?? '').trim().toUpperCase()
  return isPlausibleGp(s, NEWEST_CALENDAR_GP) ? s : ''
}

/**
 * A Land period the calendar holds, in its canonical spelling — lower or
 * upper case, as `parseGp` reads a GP; anything else is dropped, never an
 * error card. Whether it APPLIES depends on the list's sources, which its
 * page fixes and the query does not carry: `coherentSpan` decides that.
 */
function parseLandtagParam(v: unknown, calendars: LandPeriodCalendars): string {
  return parseLandtag(firstQueryValue(v), calendars)?.value ?? ''
}

export function draftFiltersFromQuery(
  query: Record<string, unknown>,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): DraftFilterValues {
  const ministry = firstQueryValue(query.ministry) ?? ''
  const view = withImpliedKinds(viewOfQuery(query), { ministry, eingebracht: parseMoverFilter(query[MOVERS_PARAM]) })
  const range = orderedRange(firstQueryValue(query[VON_PARAM]) ?? '', firstQueryValue(query[BIS_PARAM]) ?? '')
  return ({
    ...range,
    landtag: parseLandtagParam(query.landtag, calendars),
    status: parseStatus(query.status),
    stations: parseStations(query.station),
    norm: view.norm,
    begutachtung: view.begutachtung,
    weg: [...view.weg],
    gp: parseGp(query.gp),
    ministry,
    q: firstQueryValue(query.q) ?? '',
    sort: parseSort(query.sort),
    reversed: firstQueryValue(query.reverse) === '1',
    eu: parseEu(query.eu),
    thema: topicsFromQuery(query.thema),
    eingebracht: coherentMovers(parseMoverFilter(query[MOVERS_PARAM]), view),
    nachher: coherentAfterMoving(parseAfterMoving(query[AFTER_MOVING_PARAM]), view),
  })
}

/**
 * What the two list endpoints are asked for — WITHOUT the search term since
 * 12.11.2026: the page searches the halves itself (`searchBundHalves`), so
 * a new term costs no request and the rows do not fade while it is typed.
 * The endpoints still take `q` for every other caller.
 */
export function draftApiQuery(f: Omit<DraftQueryFilters, 'q'>): {
  status: DraftStatus
  station: string | undefined
  gp: string | undefined
  ministry: string | undefined
  eu: EuFilter | undefined
} {
  return {
    status: f.status,
    station: f.stations.length ? f.stations.join(',') : undefined,
    gp: f.gp || undefined,
    ministry: f.ministry || undefined,
    eu: f.eu || undefined,
  }
}

/**
 * Defaults stay out of the URL, so the canonical address of the list is bare.
 * One value per key, except the topics: a label carries commas, so several
 * repeat the parameter (an array here), and one stays `?thema=Bildung`.
 */
export function draftUrlQuery(f: DraftFilterValues): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {}
  if (f.status !== 'all') query.status = f.status
  if (f.stations.length) query.station = f.stations.join(',')
  const view = coherentView(f)
  if (view.norm) query.norm = view.norm
  if (view.begutachtung) query.begutachtung = view.begutachtung
  /* Several kinds repeat the parameter, as the topics do; one stays `?wer=klubs`. */
  if (view.weg.length) query[VON_KIND_PARAM] = view.weg.length === 1 ? view.weg[0]! : [...view.weg]
  /* A span of the reader's own is the span: the period it is fetched by is
   * not the reader's choice and stays out of the link. */
  if (f.von) {
    query[VON_PARAM] = f.von
    if (f.bis) query[BIS_PARAM] = f.bis
  } else {
    if (f.gp) query.gp = f.gp
    if (f.landtag) query.landtag = f.landtag
  }
  if (f.ministry) query.ministry = f.ministry
  if (f.thema.length) query.thema = f.thema.length === 1 ? f.thema[0]! : [...f.thema]
  const movers = coherentMovers(f.eingebracht, view)
  if (movers) query[MOVERS_PARAM] = movers
  const nachher = coherentAfterMoving(f.nachher, view)
  if (nachher) query[AFTER_MOVING_PARAM] = nachher
  if (f.q) query.q = f.q
  if (f.sort !== 'frist') query.sort = f.sort
  if (f.reversed) query.reverse = '1'
  if (f.eu) query.eu = f.eu
  return query
}

/**
 * The span cleared (10.12.2026): what a link from a list of drafts to
 * another set of sources leaves behind. A Bund period, a Land's own
 * Landtag period and a span of the reader's own each belong to the
 * calendar of the list they were chosen on (`periodViewFor`); every other
 * filter means the same on the next list. Patched into the filters' URL
 * (`useDraftFilters`' `urlQueryWith`), so the choice „Land" at the head of
 * the Länder's lists carries the reader's narrowing and nothing else.
 */
export const SPAN_CLEARED: Readonly<Pick<DraftFilterValues, 'gp' | 'landtag' | 'von' | 'bis'>> = { gp: '', landtag: '', von: '', bis: '' }

/**
 * Whether two states write the same URL — and are therefore the same list,
 * since the URL carries every filter and the round trip loses nothing.
 * `useDraftFilters` tells its own write-back from a navigation by it.
 */
export function sameDraftFilters(a: DraftFilterValues, b: DraftFilterValues): boolean {
  const x = draftUrlQuery(a)
  const y = draftUrlQuery(b)
  const keys = Object.keys(x)
  return keys.length === Object.keys(y).length && keys.every((key) => JSON.stringify(x[key]) === JSON.stringify(y[key]))
}

/* ------------------------------------------------------------------ *
 * What the list page builds from the filters — pure, so it is tested
 * ------------------------------------------------------------------ */

/* Why two tabs hold nothing under „Verordnungsentwürfe", in the list's level's words (`stationTabsFor`). */
const VERORDNUNG_NO_STATION: Record<StationLevel, string> = {
  bund: 'Verordnungsentwürfe kommen nicht ins Parlament',
  land: 'Verordnungsentwürfe kommen nicht in den Landtag',
}

/**
 * The level whose words a list's controls speak (10.12.2026): the Bund's
 * list says „Parlament", a list of Länder „Landtag" (`draftStationLabel`).
 * Each list holds one level since its page fixes the sources; none holds
 * both any more.
 */
export function listLevelOf(bund: boolean): StationLevel {
  return bund ? 'bund' : 'land'
}

/**
 * The orders a list offers (10.12.2026): a list of Länder only has no
 * order by Stellungnahmen, and no column of them. No Land counts them in
 * public, so every row said „nicht gezählt" under a header that asked
 * „wie viele", 494 times on the list of all nine, and the column could be
 * sorted. While the one list held the Bund too the column was the
 * Ministerialentwürfe's; a Länder list says the fact once, as its page's
 * closing line (`LAENDER_COUNT_GAP_DE`). A list that holds the Bund keeps
 * both orders.
 */
export function listSortKeys(level: StationLevel): readonly SortKey[] {
  return level === 'land' ? ['frist'] : ['frist', 'stellungnahmen']
}

/** Whether a list draws the column „Stellungnahmen": wherever it can be ordered by it (`listSortKeys`). */
export function listCountsStatements(level: StationLevel): boolean {
  return listSortKeys(level).includes('stellungnahmen')
}

export interface StationTab {
  value: string
  label: string
  disabled?: boolean
  reason?: string
  selectLabel?: string
}

/**
 * The station tabs, single-select: „Alle" and one tab per station, never
 * more (`parseStations`).
 *
 * Under „Verordnungsentwürfe" two tabs cannot hold anything — without a
 * Gegenstand there is no Regierungsvorlage — and stay in place, unavailable,
 * so the strip does not change shape with the Art filter.
 *
 * `level`: the last two tabs in the list's words, „Parlament" and
 * „Bundesgesetzblatt" or „Landtag" and „Landesgesetzblatt" (`listLevelOf`).
 */
export function stationTabsFor(norm: NormFilter, level: StationLevel): StationTab[] {
  return [
    { value: '', label: 'Alle', selectLabel: 'Alle Stationen' },
    ...DRAFT_STATION_ORDER.map((value) => {
      const noVorlage = norm === 'verordnung' && (value === 'rv' || value === 'parlament')
      return { value: value as string, label: draftStationLabel(value, level), disabled: noVorlage, reason: noVorlage ? VERORDNUNG_NO_STATION[level] : undefined }
    }),
  ]
}

/**
 * Both halves know the periods and the ressorts; the union is the menu — the
 * union of the halves that are ASKED FOR (the caller passes nothing for a
 * half it did not fetch). Under an Art filter the menu therefore names the
 * Ressorts of the half on the page: a Ressort that could only empty the list
 * is not a choice.
 *
 * Newest period first, by the NUMBER the Roman code stands for — comparing
 * the strings would put XXVIII before XXX, and the table reaches far enough
 * that this stops being hypothetical.
 */
export function unionGps(...halves: (readonly string[] | undefined)[]): string[] {
  const all = new Set(halves.flatMap((h) => h ?? []))
  return [...all].sort((a, b) => (romanToInt(b) ?? 0) - (romanToInt(a) ?? 0))
}

/**
 * The select „Zeitraum" in the state the sources put it in (14.11.2026,
 * `periodViewFor`): its options as value and label. A GP's value is its code
 * (`?gp=`), a Land period's its `landtag` value (`sbg-17`); the two cannot
 * collide (lower case and a hyphen against a Roman numeral).
 *
 *  - the Bund: its periods with dates and GP, „seit 24.10.2024 (GP XXVIII)";
 *  - several Länder, or a Land without a verified calendar: the same spans by
 *    their dates alone, „seit 24.10.2024" — only those with a window, since a
 *    span the Bund's calendar does not reach holds no Land's draft;
 *  - one Land with its calendar: its periods, „seit 03.07.2023 (17.
 *    Gesetzgebungsperiode)", then the Bund's spans its calendar does not
 *    reach back to, by their dates.
 *
 * `gps` is the menu the halves brought (newest first); before it is there,
 * the chosen GP stands alone, or '' — the page's „Zeitraum …".
 */
export function spanOptionsFor(
  view: PeriodView,
  gps: readonly string[],
  chosenGp: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): { value: string; label: string }[] {
  const menu = gps.length ? gps : [chosenGp]
  const gpOption = (gp: string) => ({
    value: gp,
    label: !gp ? 'Zeitraum …' : view.mode === 'bund' ? gpSpanLabelDe(gp) : (gpSpanDatesDe(gp) ?? `GP ${gp}`),
  })
  if (view.mode === 'bund') return menu.map(gpOption)
  const bundSpans = menu.filter((gp) => gp && gpOfferedIn(gp, view)).map(gpOption)
  if (view.mode === 'dates') return bundSpans.length ? bundSpans : [gpOption(chosenGp && gpWindow(chosenGp) ? chosenGp : '')]
  return [
    ...view.periods.map((p) => ({ value: landtagValue(view.land, p.id), label: landPeriodSpanLabelDe(view.land, p, calendars) })),
    ...bundSpans,
  ]
}

/**
 * The select's first option, in every view (18.11.2026): a span of the
 * reader's own, by two dates. Not among `spanOptionsFor`'s periods — it names
 * no span until its dates are set, and the page shows the date fields under
 * the select while it is chosen. Its value collides with neither a GP (a
 * Roman numeral) nor a Land period (`sbg-17`).
 */
export const CUSTOM_SPAN_VALUE = 'eigen'
export const CUSTOM_SPAN_OPTION = { value: CUSTOM_SPAN_VALUE, label: 'Eigener Zeitraum …' } as const

/* By code; a name wins over an empty one, whichever half brings it. */
export function unionMinistries(
  ...halves: (readonly { code: string; name: string }[] | undefined)[]
): { code: string; name: string }[] {
  const byCode = new Map<string, string>()
  for (const m of halves.flatMap((h) => h ?? [])) {
    if (!byCode.has(m.code) || (!byCode.get(m.code) && m.name)) byCode.set(m.code, m.name)
  }
  return [...byCode].map(([code, name]) => ({ code, name })).sort((a, b) => a.code.localeCompare(b.code, 'de-AT'))
}

export type FilterChipKey = 'status' | 'norm' | 'begutachtung' | 'weg' | 'eu' | 'gp' | 'landtag' | 'zeitraum' | 'ministry' | 'eingebracht' | 'nachher'

/**
 * The closed panel's values, each as a chip that removes it. Data, not
 * closures: what a press resets is the page's (it owns the refs).
 *
 * `status` appears only for an old `?status=closed` link — „Nicht möglich"
 * left the controls on 02.10.2026 and survives as this chip.
 *
 * `eu` since 25.11.2026: on a phone „Setzt EU-Recht um" stands first in the
 * panel, so the closed panel states it like the rest, in the panel's order.
 *
 * The period chip stays „GP XXVIII" while its option reads „seit 24.10.2024
 * (GP XXVIII)" (14.11.2026): the chip only repeats a choice the reader made in
 * that select, and the GP is the part of the option that names it; the dates
 * would double the chip's width in a row the Ressort chip shares on a phone.
 *
 * The chip follows the calendar that names the span (14.11.2026,
 * `periodViewFor`): a Land's own period by its short designation („17. GP
 * Salzburg", `landPeriodChipDe`), a Bund span without a period name — several
 * Länder, or a Land whose periods are not verified — by its dates in the
 * compact form („seit 24.10.2024", „23.10.2019–23.10.2024").
 */
export function activeFilterChips(
  f: Pick<DraftFilterValues, 'status' | 'gp' | 'ministry'> & { norm?: NormFilter; begutachtung?: BegutachtungFilter; weg?: readonly RouteFilter[]; landtag?: string; von?: string; bis?: string; eu?: string; eingebracht?: MoverFilter; nachher?: AfterMovingFilter; level?: StationLevel },
  view: PeriodView = { mode: 'bund' },
  calendars: LandPeriodCalendars = LAND_PERIODS,
): { key: FilterChipKey; label: string }[] {
  const out: { key: FilterChipKey; label: string }[] = []
  if (f.status === 'closed') out.push({ key: 'status', label: 'Nicht möglich' })
  /* In the panel's order (25.11.2026): the EU chip, the span, Art, Ministerium.
   * Not the topics (03.12.2026): their own button stands open beside the
   * panel's and says what is chosen (`TopicChips`). */
  if (f.eu === 'umsetzung') out.push({ key: 'eu', label: 'Setzt EU-Recht um' })
  /* A span of the reader's own by its days, as asked — „09.11.2026–15.11.2026",
   * „seit 09.11.2026" — and no period chip beside it: the period it is
   * fetched by is not the reader's choice. */
  if (f.von) out.push({ key: 'zeitraum', label: windowDatesDe({ from: f.von, to: f.bis || null }, true) })
  else if (f.landtag) {
    const parts = landtagParts(f.landtag)
    const period = parts ? calendars[parts.land]?.find((p) => p.id === parts.id) : undefined
    out.push({ key: 'landtag', label: parts && period ? landPeriodChipDe(parts.land, period) : f.landtag })
  }
  if (f.gp && !f.von) out.push({ key: 'gp', label: view.mode === 'bund' ? `GP ${f.gp}` : (gpSpanDatesDe(f.gp, true) ?? `GP ${f.gp}`) })
  /* Each facet by its value's label (18.12.2026), in the panel's order;
   * the routes in one chip with their lead, which a bare „Regierungsvorlage"
   * would lack, and one press clears them and „Eingebracht von". */
  if (f.norm) out.push({ key: 'norm', label: FACETS_DE.norm.options[f.norm] })
  if (f.begutachtung) out.push({ key: 'begutachtung', label: FACETS_DE.begutachtung.options[f.begutachtung] })
  /* „Eingebracht von" (18.12.2026): a kind that carries a value shows the
   * value's chip (the Ministerium's, „Eingebracht von: NEOS, ÖVP und SPÖ"),
   * the kinds without one a chip with the lead („Eingebracht von: Klubs"). */
  const bare = (f.weg ?? []).filter((k) => !(k === 'ministerien' && f.ministry) && !(k === 'klubs' && f.eingebracht))
  if (bare.length) out.push({ key: 'weg', label: routeButtonLabelDe(bare, f.level) })
  if (f.ministry) out.push({ key: 'ministry', label: f.ministry })
  if (f.eingebracht) out.push({ key: 'eingebracht', label: moverChipDe(f.eingebracht) })
  // After „Eingebracht von", as its select stands in the panel (18.12.2026).
  if (f.nachher) out.push({ key: 'nachher', label: AFTER_MOVING_DE.chip[f.nachher] })
  return out
}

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

/**
 * The count line: the rows of the list by KIND — law, Verordnung — summed
 * over every source, since 24.10.2026. It speaks the Art filter's words,
 * the axis right above it; where a row comes from is the source chips'
 * question and each row's own line.
 *
 * Until then it counted by source: „148 Ministerialentwürfe · 4 weitere
 * Gesetzesentwürfe · 206 Verordnungsentwürfe · 282 Entwürfe aus den
 * Ländern" — the Bund split by data half and kind, the Länder by neither,
 * and „weitere" asked the reader to know where Parliament's data ends. The
 * sum pools no figure only one half carries (the Stellungnahmen), and a count of law drafts is a
 * count of law drafts wherever they were published.
 *
 * As the list shows it (20.12.2026, maintainer): what is
 * counted and what failed, in words; what is still on its way is no term
 * of the line but the stripe over the rows (`LoadingStripe`) and, for a
 * screen reader, `pending` in a sentence of its own. Each is '' where
 * there is nothing to say.
 */
export function draftCountLineDe(c: DraftCountInput): { shown: string; pending: string } {
  const { counted, failed, pending } = draftCountTerms(c)
  // Each pending term a sentence of its own: the hidden line is heard, and „·" is no word.
  return { shown: countLineDe([...counted, ...failed], counted.length > 0), pending: pending.map((term) => `${term.charAt(0).toUpperCase()}${term.slice(1)}.`).join(' ') }
}

/** Terms joined; nothing counted before them, the first opens the line as a sentence. */
function countLineDe(parts: readonly string[], counted: boolean): string {
  const label = parts.join(' · ')
  return counted ? label : label.charAt(0).toUpperCase() + label.slice(1)
}

/** The count line's terms in three groups: counted, failed, on their way. */
function draftCountTerms(c: DraftCountInput): { counted: string[]; failed: string[]; pending: string[] } {
  const view = c.view ?? ALL_ARTS
  /* Under a station filter the RIS half does not count — neither as rows
   * nor as „gerade nicht abrufbar". Both would answer a question nobody
   * asked: it is neither empty nor broken, it does not belong to this axis.
   * The sentence above the list says why. The Länder do count there:
   * Oberösterreich's drafts reach the later stations (22.10.2026). */
  const ris = c.laterStationsOnly ? null : c.ris
  const kinds: Partial<Record<RisConsultationKind, number>> = {}
  const add = (kind: RisConsultationKind, n: number) => { kinds[kind] = (kinds[kind] ?? 0) + n }
  if (c.me !== null) add('gesetz', c.me)
  if (ris && ris !== 'failed' && ris !== 'pending') for (const kind of KIND_ORDER) add(kind, ris[kind] ?? 0)
  const laenderPending = c.laender && 'pending' in c.laender ? c.laender.pending : null
  if (c.laender && !laenderPending) {
    const laender = c.laender as Partial<Record<RisConsultationKind, number>>
    for (const kind of KIND_ORDER) add(kind, laender[kind] ?? 0)
  }

  const parts = KIND_ORDER
    .filter((kind) => (kinds[kind] ?? 0) > 0)
    .map((kind) => countLabelDe(kinds[kind]!, ...KIND_TERM[kind]))
  /* A third term, never added up: a Regierungsvorlage without a
   * Begutachtung is no draft in Begutachtung — folding it into the law
   * drafts would claim about it what holds for them. */
  /* The addition „ohne Begutachtung" only where it is evidenced for EVERY
   * counted row. It is the aggregate form of the statement that stands in the
   * row, so it must not reach further either: as soon as one Vorlage is in
   * whose history is merely unevidenced (`unknown`), the number counts rows
   * and claims nothing about them. */
  /* A Vorlage whose committee invited Stellungnahmen (10.11.2026) is
   * counted in a term of its own: „ohne Begutachtung" would be false about
   * it, and the two are never added up. */
  /* A committee's motion in the second round (14.11.2026) is counted as
   * what it is, by the same two rules, never added to the Vorlagen. */
  const open = typeof c.vorlagen === 'string' ? [] : c.vorlagen
  const openTerms: [OpenVorlage['kind'], string, string][] = [
    ['regierungsvorlage', 'Regierungsvorlage', 'Regierungsvorlagen'],
    ['ausschussantrag', 'Ausschussantrag', 'Ausschussanträge'],
  ]
  for (const [kind, one, many] of openTerms) {
    const vorlagen = open.filter((v) => (v.kind ?? 'regierungsvorlage') === kind)
    const committeeVorlagen = vorlagen.filter((v) => v.consultation.kind === 'committee').length
    const otherVorlagen = vorlagen.filter((v) => v.consultation.kind !== 'committee')
    /* The committee's motions that are no longer open (22.12.2026) carry
     * no Begutachtung class: one plain term with the open ones where theirs
     * is plain, a term of their own beside „ohne Begutachtung". */
    const closed = kind === 'ausschussantrag' ? c.ausschussantraege ?? 0 : 0
    const allChecked = otherVorlagen.length > 0 && otherVorlagen.every((v) => v.consultation.kind === 'none')
    if (allChecked) parts.push(`${countLabelDe(otherVorlagen.length, one, many)} ohne Begutachtung`)
    const plain = (allChecked ? 0 : otherVorlagen.length) + closed
    if (plain) parts.push(countLabelDe(plain, one, many))
    if (committeeVorlagen) parts.push(`${countLabelDe(committeeVorlagen, one, many)} mit Ausschussbegutachtung`)
  }
  /* The enacted laws, in the same two terms, never added up: an enacted law
   * is no draft, and only a law whose every check ran stands in the list —
   * so each addition holds for every row it counts by construction. */
  const lawsPending = c.laws === 'pending'
  const laws = lawsPending ? undefined : c.laws as Exclude<typeof c.laws, 'pending'>
  const landLawsPending = c.landLaws && 'pending' in c.landLaws ? c.landLaws.pending : null
  const landLaws = landLawsPending ? undefined : c.landLaws as Exclude<typeof c.landLaws, { pending: readonly LandCode[] }>
  const landNone = landLaws?.filter((l) => l.begutachtung.kind === 'none').length ?? 0
  /* Where the register does not reach back, „ohne zugeordneten Entwurf"
   * would say what nobody can see: a plain count of its own, never added
   * to the other (second round, 10.11.2026). */
  const landPlain = landLaws?.filter((l) => l.begutachtung.kind !== 'none' && l.registerCovers !== true).length ?? 0
  const landOther = (landLaws?.length ?? 0) - landNone - landPlain
  const lawsNone = (laws?.filter((l) => l.consultation === 'none').length ?? 0) + landNone
  const lawsCommittee = laws?.filter((l) => l.consultation === 'committee').length ?? 0
  if (lawsNone) parts.push(`${countLabelDe(lawsNone, 'Gesetz', 'Gesetze')} ohne Begutachtung`)
  if (lawsCommittee) parts.push(`${countLabelDe(lawsCommittee, 'Gesetz', 'Gesetze')} mit Ausschussbegutachtung`)
  /* Each class a term of its own, in the row's words (10.12.2026): never
   * added to „ohne Begutachtung", which would claim it of them. */
  const lawsBudget = laws?.filter((l) => l.consultation === 'exempt').length ?? 0
  const lawsUnknown = laws?.filter((l) => l.consultation === 'unknown').length ?? 0
  if (lawsBudget) parts.push(`${countLabelDe(lawsBudget, 'Gesetz', 'Gesetze')} im Budgetverfahren`)
  if (lawsUnknown) parts.push(`${countLabelDe(lawsUnknown, 'Gesetz', 'Gesetze')}, Begutachtung nicht feststellbar`)
  if (landOther) parts.push(`${countLabelDe(landOther, 'Landesgesetz', 'Landesgesetze')} ohne zugeordneten Entwurf`)
  if (landPlain) parts.push(countLabelDe(landPlain, 'Landesgesetz', 'Landesgesetze'))
  /* A term of their own, never added to the drafts: an Initiativantrag is
   * no draft in Begutachtung (14.11.2026). */
  if (typeof c.antraege === 'number' && c.antraege > 0) parts.push(countLabelDe(c.antraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.landAntraege === 'number' && c.landAntraege > 0) parts.push(countLabelDe(c.landAntraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.treaties === 'number' && c.treaties > 0) parts.push(countLabelDe(c.treaties, 'Staatsvertrag', 'Staatsverträge'))
  /* Something was asked for and nothing came: one zero, in the Art's noun. */
  const asked = c.me !== null || ris !== null || (c.laender !== null && c.laender !== undefined) || c.laws !== undefined || c.landLaws !== undefined || c.antraege !== undefined || c.landAntraege !== undefined || c.treaties !== undefined
  /* No zero while a half is on its way (12.11.2026): „0 Entwürfe" is a
   * claim about the whole list, and the late half may falsify it a second
   * later. The pending term then stands alone. */
  const landAntraegePending = typeof c.landAntraege === 'object' ? c.landAntraege.pending : c.landAntraegeRetrying?.length ? c.landAntraegeRetrying : null
  const pending = ris === 'pending' || !!laenderPending || lawsPending || !!landLawsPending || c.vorlagen === 'pending' || c.antraege === 'pending' || c.treaties === 'pending' || !!landAntraegePending
  /* Nor beside a part that failed (18.12.2026): „0 Anträge · die
   * Initiativanträge sind gerade nicht abrufbar" would claim a zero of what
   * nobody could read; the failure then stands alone. */
  const failedPart = ris === 'failed' || c.vorlagen === 'failed' || c.antraege === 'failed' || c.treaties === 'failed' || c.landAntraege === 'failed'
  if (!parts.length && asked && !pending && !failedPart) parts.push(emptyTermOf(view))
  const counted = parts
  const failed: string[] = []
  /* `failed` only reaches this line while another source is asked for too.
   * Where the RIS half carries the page alone, its failure is the page's
   * failure and the gate says so. The sum stands without it, and this term
   * says it is short. */
  if (ris === 'failed') failed.push(RIS_FAILED[view.norm])
  if (c.vorlagen === 'failed') failed.push(VORLAGEN_FAILED)
  else if (Array.isArray(c.vorlagen) && c.vorlagenUnread) failed.push(vorlagenUnreadTerm(c.vorlagenUnread))
  if (c.antraege === 'failed') failed.push(`${antraegeNounDe(c.antraegeKinds)} sind gerade nicht abrufbar`)
  if (c.treaties === 'failed') failed.push(TREATIES_FAILED)
  if (c.landAntraege === 'failed') failed.push(LAND_ANTRAEGE_FAILED)
  const pendingTerms: string[] = []
  /* `pending` in the failure's register (12.11.2026): the counts are
   * those of the rows already in the list, and these terms say the sum is
   * not complete yet. Not shown since 20.12.2026: the stripe does, and the
   * hidden line says them (`draftCountLineDe`). */
  if (ris === 'pending') pendingTerms.push(RIS_PENDING[view.norm])
  /* The laws likewise (14.11.2026). A Land whose drafts and laws are both
   * on their way is named once, with both nouns. */
  const together = laenderPending && landLawsPending && sameLands(laenderPending, landLawsPending)
  if (c.vorlagen === 'pending') pendingTerms.push(VORLAGEN_PENDING)
  if (lawsPending) pendingTerms.push(LAWS_PENDING)
  if (c.antraege === 'pending') pendingTerms.push(`${antraegeNounDe(c.antraegeKinds)} werden noch geladen`)
  if (c.treaties === 'pending') pendingTerms.push(TREATIES_PENDING)
  if (landAntraegePending) pendingTerms.push(`${laenderFailedTerm(landAntraegePending, 'Initiativanträge')} werden noch geladen`)
  if (laenderPending) pendingTerms.push(laenderPendingTerm(laenderPending, together ? 'Entwürfe und Gesetze' : 'Entwürfe'))
  if (landLawsPending && !together) pendingTerms.push(laenderPendingTerm(landLawsPending, 'Gesetze'))
  return { counted, failed, pending: pendingTerms }
}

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
  unread: () => 'Gerade nicht abrufbar',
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
 * from what its controls claim (docs/decisions.md, „The list's notes").
 * ------------------------------------------------------------------ */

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
  return gapDe('notPublished', `ob ein Landesgesetz ohne Entwurf entstand, ${lands.length === 1 ? 'für' : 'für die Länder'} ${listDe(lands.map((land) => LAND_NAME[land]))}. ${lands.length === 1 ? 'Seine' : 'Ihre'} Landesgesetze stehen hier nicht.`)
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

/** Those laws as one gap sentence, without its lead word (`GapNote` sets
 *  „Gerade nicht abrufbar"). Null where none is. */
export function ohneUnreadNoteDe(counts: Partial<Record<LandCode, number>>): string | null {
  const lands = (Object.keys(counts) as LandCode[]).filter((land) => (counts[land] ?? 0) > 0)
  if (!lands.length) return null
  const n = lands.reduce((sum, land) => sum + counts[land]!, 0)
  return `ob ${countLabelDe(n, 'Landesgesetz', 'Landesgesetze')} ${landGenitiveDe(lands)} ohne Begutachtung ${n === 1 ? 'entstand' : 'entstanden'}. ${n === 1 ? 'Es steht' : 'Sie stehen'} deshalb hier nicht.`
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
  return gapDe('outOfScope', `wer ${countLabelDe(n, 'Landesgesetz', 'Landesgesetze')} ${landGenitiveDe(lands)} in den Landtag einbrachte; das RIS nennt es nicht. ${n === 1 ? 'Es steht' : 'Sie stehen'} deshalb unter keiner Auswahl von „Eingebracht von“.`)
}

/** One piece of the coverage line: plain text, or a Land linked to its opened row on /datenlage. */
export type CoverageNotePart = { text: string; href?: string }

/**
 * What each homepage list holds of the Länder (14.11.2026): the steps of
 * /datenlage (`DATENLAGE_SOURCES`) a Land's row needs to reach that list,
 * and the marks under which the Land gives it every such row (a cell's
 * mark, the combination of its two answers, since 04.12.2026; its state
 * until then, mapped one to one: `inferred` is `derived`). Only the
 * lists a Land can feed at all: the ranking takes no Länder rows, and its
 * chips say so for every Land (`RANKED_UNAVAILABLE` on the homepage).
 *
 *  - `laufend` (the open list, „Stellung nehmen zu einem Entwurf"): the drafts a Land lists while
 *    their Begutachtung runs — every Land lists its running
 *    Gesetzesentwürfe, so only the Verordnungsentwürfe decide. `partial`
 *    counts as whole HERE: both partial cells (Oberösterreich „kein
 *    Beginn", Tirol „ohne Fristfeld") lack a date, not a running draft,
 *    which stands as long as it is listed (`withLandActiveOn`).
 *  - `kundgemacht` („Zuletzt Gesetz geworden"): drafts of either kind that
 *    became law — Verordnungsentwürfe read, the draft still held, the
 *    Kundmachung found (`kundmachung`; `derived` is our finding, and counts).
 *
 * Every other mark — partial, not published, (partly) not read, not
 * surveyed — is a gap: the list never claims more than the data shows.
 *
 * A third scope, `beschlossen`, served the homepage's „Beschlossen, noch
 * nicht kundgemacht" until that list left it; removed with it on 16.11.2026.
 */
export type HomeListScope = 'laufend' | 'kundgemacht'
const HOME_LIST_STEPS: Record<HomeListScope, { steps: readonly CoverageRow[]; whole: readonly DatenlageMark[] }> = {
  laufend: { steps: ['verordnungen'], whole: ['published', 'derived', 'partial'] },
  kundgemacht: { steps: ['verordnungen', 'archive', 'kundmachung'], whole: ['published', 'derived'] },
}

/** The given Länder that do not give this homepage list every row it could hold, in their order. */
export function landsIncompleteFor(lands: readonly LandCode[], list: HomeListScope): LandCode[] {
  const { steps, whole } = HOME_LIST_STEPS[list]
  return lands.filter((land) => {
    const cells = DATENLAGE_SOURCES.find((s) => s.key === land)!.cells
    // What the monitor finds itself counts where `derived` does, also beside a source that
    // names it (Burgenland's Kundmachung): the list holds what the monitor has.
    return steps.some((step) => !(whole.includes(datenlageCellMark(cells[step])) || (whole.includes('derived') && datenlageCellDerived(cells[step]))))
  })
}

/**
 * The applying Länder that a list does not hold in full, as one line: each
 * named and linked to its row on /datenlage, opened and in view
 * (`/datenlage?quelle=tirol#tirol`, 03.12.2026: the blocks by source the
 * bare anchor led to are the matrix's opened rows now). Null with only
 * complete Länder. Shown by `LandCoverageNote` on both pages.
 *
 * `where`: `list`, the one list of `/entwuerfe`, judged by the Land's
 * general `complete` (`LAND_COVERAGE`) — that list holds every station and
 * every period, so a gap anywhere is a gap in it; or one homepage list,
 * judged per list (`landsIncompleteFor`). Kärnten's live count of undated
 * drafts only on `/entwuerfe`, where they would stand: they have no period,
 * and only that list is cut by one (the homepage has no count either — it
 * asks the Länder without a period).
 */
export type CoverageNoteScope = 'list' | HomeListScope
export function landCoverageNote(lands: readonly LandCode[], undatedKtn?: number, where: CoverageNoteScope = 'list'): CoverageNotePart[] | null {
  const incomplete = where === 'list' ? lands.filter((land) => !LAND_COVERAGE[land].complete) : landsIncompleteFor(lands, where)
  if (!incomplete.length) return null
  const parts: CoverageNotePart[] = [{ text: where === 'list' ? 'Nicht vollständig in der Liste: ' : 'Nicht vollständig in dieser Liste: ' }]
  incomplete.forEach((land, i) => {
    if (i > 0) parts.push({ text: i === incomplete.length - 1 ? ' und ' : ', ' })
    parts.push({ text: LAND_NAME[land], href: datenlageSourceHref(land) })
    if (where === 'list' && land === 'ktn' && undatedKtn) {
      parts.push({ text: ` (${formatNumberDe(undatedKtn)} ${undatedKtn === 1 ? 'Entwurf ohne Datum steht' : 'Entwürfe ohne Datum stehen'} in keinem Zeitraum)` })
    }
  })
  parts.push({ text: '.' })
  return parts
}
