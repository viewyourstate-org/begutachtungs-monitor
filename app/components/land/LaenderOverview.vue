<script setup lang="ts">
/**
 * The nine Länder at the top of `/laender` (10.12.2026): one row each, the
 * Land's name the row's one link, to its list; at the right end what is
 * open there now (`laenderOverviewRows`, which says what counts).
 *
 * The homepage's door rows in the list grammar (`ListBox`): the whole row is
 * the target, its name's link stretched over it by `::after`, so the status
 * lies under it while the link's name stays the Land's. Something open is
 * the list rows' chip (`EntryState`) — the same statement as „Stellungnahme
 * möglich" in a row, so the same sign; none is plain text, nothing to act
 * on. A Land not read says so in its gap sentence, whose own link to the
 * Land's list stands above the stretched one (`relative z-10`).
 *
 * One request for all nine (`/api/laender?status=open`, the list's own
 * under „Stellungnahme möglich"), late like the homepage's Länder
 * (`useLateFetch`): the page does not wait for a cold Land. While it is on
 * its way, and where it failed as a whole, the sheet says so once at its
 * foot; no row then says anything of its Land.
 */
import type { LaenderResponse } from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { halfState } from '~/utils/draftFilters'
import { LAENDER_OVERVIEW_DE, laenderOverviewRows } from '~/utils/laenderOverview'

const { data, error, status, refresh } = useLateFetch<LaenderResponse>(
  '/api/laender',
  () => ({ status: 'open' }),
  /* The list's budget for the Länder (`useDraftHalves`): Salzburg's register
   * needs thirteen seconds cold. */
  { timeout: 30000, key: 'laender-uebersicht' },
)

const state = computed(() => halfState(true, data.value, error.value))
const rows = computed(() => laenderOverviewRows(state.value, data.value))
/* Asked again after a failure: Nuxt keeps the error until an answer, so the pending status tells the two apart. */
const retrying = computed(() => state.value === 'failed' && status.value === 'pending')
</script>

<template>
  <ListBox>
    <ul role="list" :aria-label="LAENDER_OVERVIEW_DE.label" class="divide-y divide-hairline">
      <li
        v-for="row in rows"
        :key="row.land"
        class="group relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"
      >
        <!-- No heading per row: nine h2 beside „Alle Entwürfe der Länder"
             would outrank the list they lead into. The name is the row's link. -->
        <p class="text-lg font-semibold">
          <NuxtLink :to="row.href" class="link-quiet after:absolute after:inset-0 group-hover:underline group-hover:decoration-2">
            {{ row.name }}
          </NuxtLink>
        </p>
        <div class="ml-auto flex items-center">
          <EntryState
            v-if="row.status.kind === 'open'"
            :state="{ label: row.status.text, detail: null, tone: 'neutral', actionable: true }"
          />
          <p v-else-if="row.status.kind === 'none'" class="text-sm text-ink-secondary">
            {{ row.status.text }}
          </p>
          <GapNote v-else-if="row.status.kind === 'gap'" :kind="row.status.gap" class="text-sm text-ink-muted">
            {{ LAENDER_OVERVIEW_DE.gapObject }}<template v-if="row.status.listUrl"> –
              <ExternalLink :href="row.status.listUrl" class="relative z-10 link-inline font-medium">{{ LAENDER_OVERVIEW_DE.lookUp }}</ExternalLink></template>.
          </GapNote>
        </div>
      </li>
    </ul>
    <!-- The request's own state, once for all nine: on its way, or failed
         with the way to ask again (`LaenderFailedNote`, the list's). -->
    <p v-if="state === 'loading'" class="border-t border-hairline px-4 py-3 text-sm text-ink-muted">
      {{ LAENDER_OVERVIEW_DE.loading }}
    </p>
    <LaenderFailedNote
      v-else-if="state === 'failed'"
      :laender="LAND_CODES"
      :retrying="retrying"
      class="border-t border-hairline px-4 py-3 text-sm text-ink-muted"
      @retry="refresh()"
    />
  </ListBox>
</template>
