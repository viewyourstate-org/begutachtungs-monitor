/**
 * What stands behind a link row, asked of the list's own endpoint
 * (10.12.2026, `LevelDoors`; for any page that draws a row to one of these
 * lists). Through `useLateFetch`, as the homepage's doors: an addition to
 * the page, so the server waits two seconds at most and a row that missed
 * the deadline stands in its loading words until the browser has asked
 * again.
 *
 * The `transform` keeps the row's answer only (`DOOR_SOURCES`), so the
 * payload never carries the list; under a key of its own per source
 * (`door-<source>`, built into a `fetchKey` by `useLateFetch`), so it never
 * meets the list's own request on the page it leads to, and every row to
 * the same list on a page shares one request.
 *
 * Read the answer with `doorStatus` (`~/utils/doors`).
 */
import { todayIso } from '#shared/utils/format'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState, type HalfState } from '~/utils/draftFilters'
import type { DoorAnswer } from '~/utils/doors'
import { DOOR_SOURCES, type DoorSource } from '~/utils/levelDoors'

export function useDoorAnswer(source: DoorSource) {
  const { url, timeout, answer } = DOOR_SOURCES[source]
  const { data, error } = useLateFetch<DoorAnswer, unknown>(url, () => ({}), {
    timeout,
    key: `door-${source}`,
    transform: (raw) => answer(raw, todayIso()),
  })
  return {
    state: computed<HalfState>(() => halfState(true, data.value, error.value)),
    answer: computed<DoorAnswer | null>(() => data.value ?? null),
  }
}
