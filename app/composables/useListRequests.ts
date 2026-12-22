/**
 * The requests of a list of drafts for the filters as they stand
 * (`listRequestsOf`, 22.12.2026): one computed the halves
 * (`useDraftHalves`) and the late sources (`useDraftList`) both read, so
 * the page asks exactly what the filtered feed will ask.
 *
 * Each request's flag and query is a computed of its own that keeps its
 * value while the content stays the same. `useFetch` watches its `query`
 * deeply, and a new object with the same content would ask again: the one
 * computed above recomputes on every filter that moves any request, and
 * without this a change of the status would refetch the treaties.
 */
import { computed, type ComputedRef, type Ref } from 'vue'
import type { LandCode } from '#shared/types'
import { type ListRequestBasis, type ListRequests, type ListRequestSet, listRequestsOf } from '#shared/utils/draftList/requests'
import type { DraftFilters } from '~/composables/useDraftFilters'

/** A computed that keeps its last value while the new one says the same. */
function stable<T>(get: () => T): ComputedRef<T> {
  return computed<T>((previous) => {
    const next = get()
    return previous !== undefined && JSON.stringify(previous) === JSON.stringify(next) ? previous : next
  })
}

type RequestRefs = {
  [K in keyof ListRequestSet]: { wanted: ComputedRef<boolean>; query: ComputedRef<ListRequestSet[K]['query']> }
}

type BasisPart = 'chosenView' | 'applyingLaender' | 'facetSources'

export interface ListRequestRefs extends RequestRefs {
  /** All of it, as one value. */
  all: ComputedRef<ListRequests>
  /** What the requests were decided from and the page reads beside them, each part stable as the queries. */
  basis: { [K in BasisPart]: ComputedRef<ListRequestBasis[K]> }
}

export function useListRequests(filters: DraftFilters, sources: { bund: Ref<boolean>; laender: Ref<LandCode[]> }): ListRequestRefs {
  const all = computed(() => listRequestsOf({
    status: filters.statusFilter.value,
    stations: filters.stations.value,
    gp: filters.gp.value,
    landtag: filters.landtag.value,
    von: filters.von.value,
    bis: filters.bis.value,
    ministry: filters.ministry.value,
    eu: filters.eu.value,
    norm: filters.norm.value,
    begutachtung: filters.begutachtung.value,
    weg: filters.weg.value,
    thema: filters.thema.value,
    impliedKinds: filters.impliedKinds.value,
  }, { bund: sources.bund.value, laender: sources.laender.value }))

  const request = <K extends keyof ListRequestSet>(name: K) => ({
    wanted: computed(() => all.value[name].wanted),
    query: stable(() => all.value[name].query as ListRequestSet[K]['query']),
  })
  const part = <K extends BasisPart>(name: K) => stable(() => all.value.basis[name])

  return {
    all,
    drafts: request('drafts'),
    ris: request('ris'),
    laender: request('laender'),
    vorlagen: request('vorlagen'),
    bundLaws: request('bundLaws'),
    landLaws: request('landLaws'),
    landAntraege: request('landAntraege'),
    antraege: request('antraege'),
    treaties: request('treaties'),
    basis: {
      chosenView: part('chosenView'),
      applyingLaender: part('applyingLaender'),
      facetSources: part('facetSources'),
    },
  }
}
