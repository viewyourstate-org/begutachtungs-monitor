<script setup lang="ts">
/**
 * The choice „Land" at the head of the Länder's lists (10.12.2026): on
 * `/laender` and on every Land's list, at the same place, directly above
 * the list it changes. The Länder's drafts are one list, and the Land is a
 * choice at its head, as „Ministerium" is on the Bund's; the table of the
 * nine Länder that stood here showed them twice on one page and read as
 * nine separate lists (`docs/decisions/lists.md`).
 *
 * Ten real links in a labelled `nav`, not buttons: each leads to a page of
 * its own (a Land's list offers that Land's Landtag periods, and its
 * address can be handed on). The grammar is `LevelSwitch`'s, the header's
 * one step down: the current link in ink with a 2 px ink line, the others
 * in secondary ink with the hover line. Ink, not blue: the current Land is
 * the one link you cannot act on (`docs/decisions/ui.md`, „Two hues, one
 * meaning each"). Not heavier, so nothing moves when the page changes. The
 * number beside a name is `ListTabs`' count, muted and tabular. The row
 * wraps on a phone, every link keeps the minimum target size.
 *
 * What each Land has in Begutachtung now: one request for all nine, the
 * homepage's (`/api/laender` without parameters), late like there
 * (`useLateFetch`), so the page does not wait for a cold Land; what counts
 * and how a Land that was not read is said: `app/utils/landChoice.ts`.
 * A number is shown, never spoken: the link's name carries it in words for
 * a screen reader („Salzburg, 5 Entwürfe in Begutachtung").
 */
import type { LocationQueryRaw } from 'vue-router'
import type { LaenderResponse, LandCode } from '#shared/types'
import { formatNumberDe } from '#shared/utils/format'
import { LAND_CODES } from '#shared/utils/laender'
import { halfState } from '~/utils/draftFilters'
import { LAND_CHOICE_DE, landChoiceLinks, landOpenRows, unreadLaender } from '~/utils/landChoice'

const props = defineProps<{
  /** The page's Land, null on `/laender`. */
  current: LandCode | null
  /** What every link carries: the list's filters without its span (`DraftListView`'s `carried`). */
  carried: LocationQueryRaw
}>()

const { data, error, status, refresh } = useLateFetch<LaenderResponse>(
  '/api/laender',
  () => ({}),
  /* The list's budget for the Länder (`useDraftHalves`): Salzburg's register
   * needs thirteen seconds cold. One key for both pages, so going from one
   * Land to the next asks nothing again. */
  { timeout: 30000, key: 'laender-wahl' },
)

const state = computed(() => halfState(true, data.value, error.value))
const rows = computed(() => landOpenRows(state.value, data.value))
const links = computed(() => landChoiceLinks(rows.value, props.current, props.carried))
const unread = computed(() => unreadLaender(rows.value))
/* Asked again after a failure: Nuxt keeps the error until an answer, so the pending status tells the two apart. */
const retrying = computed(() => state.value === 'failed' && status.value === 'pending')
</script>

<template>
  <div>
    <nav :aria-label="LAND_CHOICE_DE.label">
      <ul class="flex flex-wrap gap-x-5 border-b border-hairline">
        <li v-for="link in links" :key="link.key">
          <NuxtLink
            :to="link.to"
            :aria-current="link.current ? 'page' : undefined"
            class="inline-flex min-h-target items-end gap-1.5 rounded-t-sm pb-2.5 text-base transition-colors"
            :class="
              link.current
                ? 'text-ink shadow-[inset_0_-2px_0_var(--color-ink)]'
                : 'text-ink-secondary hover:text-ink hover:shadow-[inset_0_-2px_0_var(--color-ink-secondary)]'
            "
          >
            {{ link.name }}<span v-if="link.count !== null" class="tabular-nums text-ink-muted" aria-hidden="true">{{ formatNumberDe(link.count) }}</span><span v-if="link.spoken" class="sr-only">, {{ link.spoken }}</span>
          </NuxtLink>
        </li>
      </ul>
    </nav>
    <!-- Under the choice, once: what the numbers count, or the request's own
         state, and each Land that could not be read with the way to its
         own list, so a missing number is never read as a zero. -->
    <div class="mt-2 space-y-1 text-sm text-ink-muted">
      <p v-if="state === 'loading'">
        {{ LAND_CHOICE_DE.loading }}
      </p>
      <LaenderFailedNote
        v-else-if="state === 'failed'"
        :laender="LAND_CODES"
        :retrying="retrying"
        @retry="refresh()"
      />
      <template v-else>
        <p>{{ LAND_CHOICE_DE.counts }}</p>
        <GapNote v-for="s in unread" :key="s.land" :kind="s.gap">
          {{ LAND_CHOICE_DE.gapObject(s.land) }}<template v-if="s.listUrl"> –
            <ExternalLink :href="s.listUrl" class="link-inline font-medium">{{ LAND_CHOICE_DE.lookUp }}</ExternalLink></template>.
        </GapNote>
      </template>
    </div>
  </div>
</template>
