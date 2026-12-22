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
import type { DraftStation, DraftStatus } from '../../types'
import type { AfterMovingFilter } from '../antragAfterMoving'
import { DRAFT_STATION_ORDER } from '../draftStations'
import { GP_STARTS, intToRoman, isPlausibleGp, romanToInt } from '../gp'
import { BIS_PARAM, LAND_PERIODS, type LandPeriodCalendars, orderedRange, parseLandtag, VON_PARAM } from '../periodCalendar'
import { firstQueryValue } from '../queryParams'
import { coherentAfterMoving, coherentMovers, coherentView, isLawNorm } from './facets'
import { type MoverFilter, MOVERS_PARAM, parseMoverFilter } from './movers'
import { topicsFromQuery } from './topics'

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

/** The address's parameter of „Gesetzestext seit der Einbringung": `?nachher=neu`. */
export const AFTER_MOVING_PARAM = 'nachher'

/** `?nachher=`: one of the three values, anything else none. */
export function parseAfterMoving(v: unknown): AfterMovingFilter {
  const s = firstQueryValue(v)
  return s === 'neu' || s === 'geaendert' || s === 'unveraendert' ? s : ''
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
