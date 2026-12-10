<script setup lang="ts">
/**
 * „Entwürfe und Gesetze" on `/suche`, once under „Bund" and once under
 * „Länder" (10.12.2026): a draft list's own rows for its page with `?q=…`
 * — its filters read from this page's address, which they leave alone
 * (`syncUrl: false`), its rows from `useDraftList` with the list's fixed
 * sources (`SEARCH_DRAFT_SOURCES`: the Bund alone, or the nine Länder
 * without the Bund). So the count line here is the list's count line, word
 * for word, the gaps are its gaps, and the rows are its first rows in its
 * default order. There is no choice of sources: the source is the page.
 *
 * The count line counts each kind apart, as the list does; the link names
 * no total for the same reason. The full text of the running Begutachtungen
 * is the Bund's list's second answer and costs a request to RIS — it stays
 * there, and the line under the link says so.
 *
 * The Länder's notes stand only in the Länder's answer: a Land that could
 * not be read is named, and its laws without a draft. The Länder's request
 * failing as a whole is the box's failure, with its retry, as on the list
 * without the Bund (`nothingReadable`).
 */
import type { LandCode } from '#shared/types'
import { LAND_NAME } from '#shared/utils/laender'
import { gapLabelDe } from '#shared/utils/gaps'
import type { ListBoxStatus } from '~/utils/listState'
import { SEARCH_DE, SEARCH_HITS_SHOWN, hitOfEntry, searchGroupLink, type SearchGroup } from '~/utils/siteSearch'

const props = defineProps<{
  query: string
  group: SearchGroup
  /** The list's sources, fixed for the component's life. */
  sources: { bund: boolean; laender: readonly LandCode[] }
}>()

const bund = ref(props.sources.bund)
const laender = ref<LandCode[]>([...props.sources.laender])
const filters = useDraftFilters({ bund, laender }, { syncUrl: false })
const list = useDraftList(filters, { bund, laender })
const { countLabel, entries, gateData, gateStatus, listPending, lawsUnreadable, listedUnreadableLaender, unreadableLandLaws, nothingReadable, retry } = list
await list.ready

const headingId = `suche-${props.group.id}`
/* The list's box states, as its page has them: loading until the lead
 * half answered, and while a late part may still bring the first row. */
const listState = computed<ListBoxStatus>(() => {
  if (nothingReadable.value && !entries.value.length) return { failed: { text: gapLabelDe('Entwürfe', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' } }
  if (gateData.value && (entries.value.length || !listPending.value)) return null
  if (gateData.value || gateStatus.value === 'pending' || gateStatus.value === 'idle') return { loading: 'Entwürfe werden geladen …' }
  return { failed: { text: gapLabelDe('Entwürfe', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' } }
})
const hits = computed(() => entries.value.slice(0, SEARCH_HITS_SHOWN).map(hitOfEntry))
const listLink = computed(() => searchGroupLink(props.group, props.query))
</script>

<template>
  <section :aria-labelledby="headingId" class="mt-6">
    <h3 :id="headingId" class="font-semibold text-ink">{{ group.heading }}</h3>
    <ListBox class="mt-2">
      <template #header>
        <p v-if="gateData && countLabel" class="text-sm text-ink-muted" aria-live="polite">
          {{ countLabel }}
        </p>
        <GapNote v-if="lawsUnreadable" kind="unavailable" text="die Gesetze des Bundes ohne Entwurf." class="text-sm text-ink-muted" />
        <template v-if="sources.laender.length">
          <GapNote
            v-for="s in unreadableLandLaws"
            :key="`gesetze-${s.land}`"
            kind="unavailable"
            :text="'die Gesetze ' + (s.land === 'w' ? 'Wiens' : 'des Landes ' + LAND_NAME[s.land]) + ' ohne zugeordneten Entwurf.'"
            class="text-sm text-ink-muted"
          />
          <GapNote v-for="s in listedUnreadableLaender" :key="s.land" :kind="s.state" :text="`${LAND_NAME[s.land]}.`" class="text-sm text-ink-muted" />
        </template>
      </template>
      <ListBoxState :state="listState" @retry="retry()">
        <ListBoxNotice v-if="!hits.length" role="status" :title="SEARCH_DE.noMatch(query)" />
        <SearchHitList v-else :hits="hits" :query="query" :heading-level="4" />
      </ListBoxState>
    </ListBox>
    <p class="mt-3 text-sm">
      <NuxtLink :to="listLink" class="link-inline font-medium">{{ SEARCH_DE.allIn(0, group.list) }}</NuxtLink>
      <span v-if="sources.bund" class="text-ink-muted"> – {{ SEARCH_DE.drafts.fullText }}</span>
    </p>
  </section>
</template>
