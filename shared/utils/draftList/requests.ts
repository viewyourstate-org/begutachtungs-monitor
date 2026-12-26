/**
 * Which sources a list of drafts asks for a filter state, and with exactly
 * which query (22.12.2026): the nine requests behind `/bund/entwuerfe`,
 * `/laender/alle` and a Land's list.
 *
 * Moved out of `useDraftHalves` and `useDraftList`, which call it in one
 * computed, so that the filtered feed asks what the page asks: a source the
 * page skips for a view, the feed skips too, and a query the page narrows,
 * the feed narrows the same way. Every decision here reads the filter state
 * and the list's sources only, never an answer — with one exception, named
 * as an input (`answers`).
 *
 * The composables keep what belongs to a fetch: keys, timers, retries and
 * the gate over the halves. The coherence watches stay with them too: the
 * page passes its filters as they stand after them, and a caller without
 * those watches (the server) passes values made coherent the same way.
 */
import type { DraftStation, LandCode } from '../../types'
import { LAND_ROUTE_IN_RIS, landStationsReason } from '../laender'
import { LAND_ANTRAEGE_READ } from '../landAntraege'
import { coherentSpan, type CustomSpan, customSpanOf, laenderSpanQuery, type PeriodView, periodViewFor } from '../periodCalendar'
import { appliedViewOf, coherentFilters, draftKindArt, type FacetSources, facetReasonsFor, treatyRowsOf, withoutDraftRequests } from './facets'
import { type DraftFilterValues, draftApiQuery } from './filters'
import { landAntraegeWanted } from './landAntraege'
import { TOPIC_DE } from './topics'
import { type ArtView, coherentView, isLawNorm, type RouteFilter } from './view'

/** The filter values the requests depend on, as the page holds them. */
export type ListRequestFilters = Pick<
  DraftFilterValues,
  'status' | 'stations' | 'gp' | 'landtag' | 'von' | 'bis' | 'ministry' | 'norm' | 'begutachtung' | 'weg' | 'thema'
> & {
  /**
   * The kinds of `weg` the address ticked only through a value
   * (`kindsOnlyImplied` over the address, 22.12.2026): where „Ohne
   * Entwurf" drops the Ministerium, „Ministerien" goes with it if it is
   * among them (`coherentFilters`). Not part of the parsed filters: the
   * write-back names the kind, so only the address a list arrived with
   * tells it; the page keeps it from there (`useDraftFilters`).
   */
  impliedKinds?: readonly RouteFilter[]
}

/** Where a list's rows come from: fixed by its page (`DraftListView`). */
export interface ListSources {
  bund: boolean
  laender: readonly LandCode[]
}

/**
 * The one decision that waits for an answer. „Ohne Entwurf" (or „Ohne
 * zugeordneten Entwurf") APPLIES only once the laws' answer says it can
 * (`appliedViewOf` with the answers), and while it applies no Ministerium
 * stands, nor the kind „Ministerien" it only implied (`coherentFilters`).
 * On the page a watch drops both from the state when that answer arrives,
 * so the RIS half is first asked with the Ministerium and then without; the
 * page passes nothing here, its state already says it. A caller that holds the final answers passes `true` and gets the
 * requests the page settles on.
 */
export interface ListRequestAnswers {
  withoutDraftApplies?: boolean
}

/** The span a list is fetched for. */
export interface ListSpan {
  /** Which calendar names the span, by the sources (`periodViewFor`). */
  periodView: PeriodView
  /** A span of the reader's own, held against the Bund's calendar; null while none applies. */
  customSpan: CustomSpan | null
  /** The span that applies: the Bund period a span of the reader's own lies in, else `gp` and `landtag` held against the sources. */
  span: { gp: string; landtag: string }
  /** What the Länder endpoints are asked for: a GP, or the one chosen Land's own period. */
  laenderSpan: { gp?: string; landtag?: string }
}

/**
 * The span that applies (`useDraftFilters`' `span`): while a span of the
 * reader's own applies, the Bund period it is fetched for; otherwise `gp`
 * and `landtag` held against the calendar in view (`coherentSpan`).
 */
export function appliedSpanOf(
  chosen: { gp: string; landtag: string },
  customSpan: CustomSpan | null,
  view: PeriodView,
): { gp: string; landtag: string } {
  return customSpan ? { gp: customSpan.gp, landtag: '' } : coherentSpan(chosen, view)
}

/** The span a list is fetched for, from its filters and sources. */
export function listSpanOf(f: Pick<ListRequestFilters, 'gp' | 'landtag' | 'von' | 'bis'>, sources: ListSources): ListSpan {
  const periodView = periodViewFor(sources.bund, sources.laender)
  const customSpan = customSpanOf(f.von, f.bis)
  const span = appliedSpanOf({ gp: f.gp, landtag: f.landtag }, customSpan, periodView)
  return { periodView, customSpan, span, laenderSpan: laenderSpanQuery(span, periodView) }
}

/**
 * Why a chosen Land's drafts cannot join the view, or null where they can
 * (`useDraftList`'s `landUnavailableFor`). For a given station set: the
 * page asks it for other tabs than the one in view too.
 *  - a station the monitor does not follow the Land to
 *    (`LAND_FOLLOWED_STATIONS`, `landStationsReason`);
 *  - a Ministerium, while the Bund is among the sources: a Land's draft
 *    has none;
 *  - a topic, while the Bund is among the sources: a topic is
 *    Parliament's, given to a Ministerialentwurf (03.12.2026).
 */
export function landUnavailableOf(
  land: LandCode,
  o: { bund: boolean; ministry: string; thema: readonly string[]; stations: readonly DraftStation[] },
): string | null {
  const byStation = landStationsReason(land, o.stations)
  if (byStation) return byStation
  if (o.bund && o.ministry) return 'Länder-Entwürfe haben kein Ministerium'
  if (o.bund && o.thema.length) return TOPIC_DE.laenderReason
  return null
}

/** The Länder whose sources carry the statement „ohne Begutachtung" per law: Salzburg. */
export const OHNE_LANDS: readonly LandCode[] = ['sbg']

/** One request: whether the list asks it at all, and with which query. */
export interface ListRequest<Q> {
  wanted: boolean
  query: Q
}

type DraftApiQuery = ReturnType<typeof draftApiQuery>
type SpanQuery = { gp?: string; landtag?: string }
type GpQuery = { gp: string | undefined }

/** The nine requests of a list of drafts, by the endpoint each asks. */
export interface ListRequestSet {
  /** `/api/drafts`: the Ministerialentwürfe. */
  drafts: ListRequest<DraftApiQuery>
  /** `/api/ris-drafts`: the Begutachtungen without a Gegenstand, narrowed by `art`. */
  ris: ListRequest<DraftApiQuery & { art?: string }>
  /** `/api/laender`: the Länder's drafts for the span, running and closed. */
  laender: ListRequest<SpanQuery & { status: DraftApiQuery['status'] }>
  /** `/api/dashboard/zweite-runde`: the open Vorlagen without a draft. No query. */
  vorlagen: ListRequest<Record<string, never>>
  /** `/api/bundesgesetze`: the Bund's laws of the period. */
  bundLaws: ListRequest<GpQuery>
  /** `/api/laender/gesetze`: the Länder's laws for the span. */
  landLaws: ListRequest<SpanQuery>
  /** `/api/laender/antraege`: the Landtag motions of the chosen Länder. */
  landAntraege: ListRequest<SpanQuery & { land: string }>
  /** `/api/antraege`: the Initiativanträge of the period. */
  antraege: ListRequest<GpQuery>
  /** `/api/staatsvertraege`: the treaties of the period. */
  treaties: ListRequest<GpQuery>
}

/** What the requests were decided from, for the page's other questions. */
export interface ListRequestBasis extends ListSpan {
  /** The three facets as chosen, held coherent (`coherentView`). */
  chosenView: ArtView
  /** The chosen Länder that can join the view at its stations. */
  applyingLaender: LandCode[]
  /** What the sources alone say about the facets, before any answer. */
  facetSources: FacetSources
  /** The view the sources leave applied (`appliedViewOf` without answers). */
  viewBySources: ArtView
  /** The query the Bund's two draft halves start from (`draftApiQuery`). */
  apiQuery: DraftApiQuery
}

export interface ListRequests extends ListRequestSet {
  basis: ListRequestBasis
}

/**
 * The requests a list makes for a filter state.
 *
 * The Bund's halves (`useDraftHalves`): the Ministerialentwürfe only where
 * the Art can hold a law draft, and without the Ministerium beside a kind
 * of „Eingebracht von" other than „Ministerien" (the page narrows them,
 * `kindsAdmit`: the endpoint would lose a draft of another Ministerium whose
 * text came as a motion); the RIS half whenever the Bund is a source,
 * narrowed by the instrument kind (`draftKindArt`). The Länder half wherever a chosen
 * Land can join the view (`landUnavailableOf`).
 *
 * The rest (`useDraftList`), each by the view the sources leave applied: the
 * open Vorlagen and both kinds of laws by `withoutDraftRequests`; the
 * Landtag motions on a list of the Länder where a motion or a law row
 * carrying one can stand (`landAntraegeWanted`); the Bund's Initiativanträge
 * under a law norm with „Entwurf" all or „Ohne Entwurf"; the treaties where
 * the view shows them (`treatyRowsOf`).
 */
export function listRequestsOf(filters: ListRequestFilters, sources: ListSources, answers: ListRequestAnswers = {}): ListRequests {
  const { bund, laender } = sources
  const f = coherentFilters(filters, Boolean(answers.withoutDraftApplies))
  const spans = listSpanOf(f, sources)
  const { span, laenderSpan } = spans
  const apiQuery = draftApiQuery({ status: f.status, stations: f.stations, gp: span.gp, ministry: f.ministry })

  const chosenView = coherentView({ norm: f.norm, begutachtung: f.begutachtung, weg: f.weg })
  const applyingLaender = laender.filter((land) => !landUnavailableOf(land, { bund, ministry: f.ministry, thema: f.thema, stations: f.stations }))
  const landsApply = applyingLaender.length > 0
  const facetSources: FacetSources = {
    bund,
    landsApply,
    ohneLandsApply: applyingLaender.some((land) => OHNE_LANDS.includes(land)),
    routeLandsApply: applyingLaender.some((land) => LAND_ROUTE_IN_RIS.includes(land) || LAND_ANTRAEGE_READ.includes(land)),
  }
  const viewBySources = appliedViewOf(chosenView, (b) => facetReasonsFor(facetSources, {}, b), bund ? 'bund' : 'land').view
  const withoutDraft = withoutDraftRequests(viewBySources, facetSources)

  /* By the norm alone: „Entwurf" and the route are no instrument kind. */
  const kindArt = draftKindArt(f.norm)
  const gpQuery: GpQuery = { gp: span.gp || undefined }
  return {
    drafts: {
      wanted: bund && (kindArt === '' || kindArt === 'gesetz'),
      query: f.weg.some((k) => k !== 'ministerien') ? { ...apiQuery, ministry: undefined } : apiQuery,
    },
    ris: { wanted: bund, query: kindArt ? { ...apiQuery, art: kindArt } : apiQuery },
    laender: { wanted: landsApply, query: { ...laenderSpan, status: apiQuery.status } },
    vorlagen: { wanted: withoutDraft.vorlagen, query: {} },
    bundLaws: { wanted: withoutDraft.bundLaws, query: gpQuery },
    landLaws: { wanted: withoutDraft.landLaws, query: laenderSpan },
    landAntraege: {
      wanted: !bund && laender.length > 0 && landAntraegeWanted(viewBySources),
      query: { ...laenderSpan, land: laender.join(',') },
    },
    antraege: {
      wanted: bund && isLawNorm(viewBySources.norm) && (viewBySources.begutachtung === '' || viewBySources.begutachtung === 'ohne'),
      query: gpQuery,
    },
    treaties: { wanted: bund && treatyRowsOf(viewBySources), query: gpQuery },
    basis: { ...spans, chosenView, applyingLaender, facetSources, viewBySources, apiQuery },
  }
}
