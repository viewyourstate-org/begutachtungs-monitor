<script setup lang="ts">
/**
 * The choice „Land" at the head of the Länder's lists (10.12.2026): on
 * `/laender/alle` and on every Land's list, at the same place, directly above
 * the list it changes. The Länder's drafts are one list, and the Land is a
 * choice at its head, as „Ministerium" is on the Bund's; the table of the
 * nine Länder that stood here showed them twice on one page and read as
 * nine separate lists (`docs/decisions/lists.md`). How it is drawn:
 * `LandChoiceLinks`, which the Länder's own page uses with its own request.
 *
 * What each Land has in Begutachtung now: one request for all nine
 * (`/api/laender` without parameters), late (`useLateFetch`), so the page
 * does not wait for a cold Land.
 */
import type { LocationQueryRaw } from 'vue-router'
import type { LaenderResponse, LandCode } from '#shared/types'
import { halfState } from '~/utils/draftFilters'
import { LAND_CHOICE_BUDGET_MS, landChoiceAnswerOf, type LandChoiceAnswer } from '~/utils/landChoice'

defineProps<{
  /** The page's Land, null on `/laender/alle`. */
  current: LandCode | null
  /** What every link carries: the list's filters without its span (`DraftListView`'s `carried`). */
  carried: LocationQueryRaw
}>()

const { data, error, status, refresh } = useLateFetch<LandChoiceAnswer, LaenderResponse>(
  '/api/laender',
  () => ({}),
  /* One key for both pages, so going from one Land to the next asks nothing
   * again; the numbers and the sources only (`landChoiceAnswerOf`). */
  { timeout: LAND_CHOICE_BUDGET_MS, key: 'laender-wahl', transform: landChoiceAnswerOf },
)
const state = computed(() => halfState(true, data.value, error.value))
/* Asked again after a failure: Nuxt keeps the error until an answer, so the pending status tells the two apart. */
const retrying = computed(() => state.value === 'failed' && status.value === 'pending')
</script>

<template>
  <LandChoiceLinks
    :current="current"
    :carried="carried"
    :state="state"
    :answer="data"
    :retrying="retrying"
    @retry="refresh()"
  />
</template>
