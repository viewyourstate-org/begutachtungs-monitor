/**
 * What the ministry's Vorblatt says about a draft's significant effects —
 * the row „Wesentliche Auswirkungen" of „Der Entwurf" (`EntwurfFrame`) —
 * and, on a RIS record's page, its „Ziele" for the lead under the title
 * (`data.ziele`, 05.12.2026), fetched on the pattern of `useEuRecht`: on the
 * server only while it
 * stays fast, after the first paint otherwise.
 *
 * SERVER-SIDE, WITH A DEADLINE. A cold answer reads the Vorblatt PDF, which
 * may take seconds; the page never waits for it. `null` therefore means
 * one thing: the server did not wait. The client fetches it after
 * hydration, and until then the frame simply has no row — nothing that
 * says „wird geladen". A failed request is a gap the row states
 * (`vorblattRowView`), never an absent row.
 */
import type { VorblattResponse } from '#shared/types'
import type { VorblattFact } from '~/utils/vorblattView'

/** As for the EU fact: the page's own cold render is ~800 ms. */
const SSR_DEADLINE_MS = 800

/** The draft's address: a Ministerialentwurf by GP and number, a RIS-only Begutachtung by its id. */
export interface VorblattSource {
  gp?: string
  inr?: number
  risId?: string
}

export function useVorblatt(source: () => VorblattSource) {
  const endpoint = computed(() => {
    const { gp, inr, risId } = source()
    return risId ? `/api/ris-drafts/${risId}/vorblatt` : `/api/drafts/${gp}/${inr}/vorblatt`
  })

  const { data, status, refresh } = useAsyncData<VorblattResponse | null>(
    () => `vorblatt:${endpoint.value}`,
    () => {
      const read = $fetch<VorblattResponse>(endpoint.value)
      if (!import.meta.server) return read
      return Promise.race([read, new Promise<null>((resolve) => { setTimeout(() => resolve(null), SSR_DEADLINE_MS) })])
    },
    { lazy: true, dedupe: 'defer' },
  )

  // After hydration, not in `onMounted`: while hydrating Nuxt answers a
  // refresh from the payload, which holds the very `null` to replace
  // (`useExplanations`, 19.09.2026).
  onNuxtReady(() => {
    if (status.value === 'success' && data.value === null) refresh()
  })

  /** The answer, `'failed'` where the request failed, null while it is on its way. */
  const fact = computed<VorblattFact | null>(() => (status.value === 'error' ? 'failed' : data.value ?? null))

  return { data, status, fact }
}
