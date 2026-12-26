/**
 * The three facets of a list's view — „Art", „Entwurf", „Eingebracht
 * von" — as one value, and the predicates that read nothing but that value
 * and a row's own kind: whether a view admits a row kind, and which values
 * of the other controls it keeps (`coherent…`).
 *
 * A module of its own so that the URL contract (`filters.ts`), the row
 * predicates (`facets.ts`) and the gap sentences (`notes.ts`) all import
 * it and none of them imports another in a circle.
 */
import type { AntragKind, LandLaw, LawWithoutBegutachtung, OpenVorlage } from '../../types'
import type { AfterMovingFilter } from '../antragAfterMoving'
import { moverAdmitsAntrag, type MoverFilter } from './movers'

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

export function sameView(a: ArtView, b: ArtView): boolean {
  return a.norm === b.norm && a.begutachtung === b.begutachtung && a.weg.length === b.weg.length && a.weg.every((r, i) => b.weg[i] === r)
}

/* Which rows each view admits — the page asks these for every row kind, so
 * a view's rows are exactly what its controls say (tests/draftFilters,
 * tests/draftFacetsOracle). */

/** „Entwurf" holds drafts: all, or `mit`. */
export const draftsStand = (v: ArtView) => v.begutachtung === '' || v.begutachtung === 'mit'
/** „Entwurf" holds rows without a draft: all, or `ohne`. */
export const withoutDraftStand = (v: ArtView) => v.begutachtung === '' || v.begutachtung === 'ohne'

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
 * reverses the decision of 14.11.2026 (the Anträge only under their own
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

/**
 * Whether „Gesetzestext seit der Einbringung" can narrow the view (18.12.2026,
 * maintainer's decision): only a motion's row carries the fact, an
 * Initiativantrag's or a committee's, so the select stands where such rows can — every Antrag where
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
 * A Klub set is the value of the kind „Klubs", and stands only where it can
 * narrow rows: „Klubs" ticked, a law norm, not „Ohne zugeordneten Entwurf"
 * (`moversApplyTo`); else it drops.
 */
export function coherentMovers(movers: MoverFilter, v: ArtView): MoverFilter {
  return moversApplyTo(v) ? movers : ''
}
