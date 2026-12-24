<script setup lang="ts">
/**
 * „Entwürfe, Anträge und Gesetze" on `/suche`, once under „Bund" and once under
 * „Länder" (10.12.2026): a draft list's own rows for its page with `?q=…`
 * — its filters read from this page's address, which they leave alone
 * (`syncUrl: false`), its rows from `useDraftList` with the list's fixed
 * sources (`SEARCH_DRAFT_SOURCES`: the Bund alone, or the nine Länder
 * without the Bund). So the count line here is the list's count line, word
 * for word, the gaps are its gaps, and the rows are its first rows in its
 * default order. There is no choice of sources: the source is the page.
 *
 * The count line counts each kind apart, as the list does; the link names
 * no total for the same reason.
 *
 * THE FULL TEXT (11.12.2026): the Bund's answer has the list's second
 * answer too, by the list's own code (`useFullTextSearch`): the documents
 * of the Bund's drafts of the period and its Regierungsvorlagen, searched
 * by RIS, with its debounce, its minimum length and its lazy client-side
 * request. A draft hit by both stands once, as on the list: in the rows
 * above with its passage, the rest in a box of its own under its own
 * heading, never pooled into the count. Until then the full text stayed on
 * `/bund/entwuerfe` and a line here said so, and „Klimaschutz" in a § 6
 * was a miss nobody could see.
 *
 * The Länder's notes stand only in the Länder's answer: a Land that could
 * not be read is named, and its laws without a draft; an entry the term
 * matches that a Land's list names without the Landtag's number, in the
 * list's own sentence (23.12.2026: it has no row, so the answer said „no
 * match" over a draft that was running); and, once the term is long enough
 * for the Bund's full text to answer, that the Länder's answer searched the
 * titles only (`laenderTitlesOnly`, as on their list). The Länder's request
 * failing as a whole is the box's failure, with its retry, as on the list
 * without the Bund (`nothingReadable`).
 */
import type { LandCode } from '#shared/types'
import { ALL_ARTS, type ArtView } from '~/utils/draftFilters'
import { useFullTextSearch } from '~/composables/useFullTextSearch'
import { landLawsUnreadableDe } from '#shared/utils/draftList/notes'
import { unreadLandObjectDe } from '#shared/utils/laender'
import { gapLabelDe } from '#shared/utils/gaps'
import { risSource } from '#shared/utils/provenance'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { DRAFT_LIST_DE } from '~/utils/draftListCopy'
import { fullTextComplete } from '~/utils/fullTextHits'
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
const { qDebounced } = filters
const { countLabel, countPending, countSummary, entries, gateData, gateStatus, listPending, lawsUnreadable, listedUnreadableLaender, landWithoutNumberGaps, unreadableLandLaws, nothingReadable, retry } = list
await list.ready

/* The full text, the Bund's alone (`bund`): the Bund's period the list
 * opens on (`bundGpInView`) and every kind of row, as the list opens. */
const {
  FULLTEXT_MIN_LEN,
  fullText,
  fullTextActive,
  fullTextPending,
  fullTextError,
  hitByKey,
  fullTextExtraEntries,
  fullTextInList,
  fullTextCorpus,
  fullTextFilteredOut,
} = await useFullTextSearch(filters, list.bundGpInView, entries, ref<ArtView>(ALL_ARTS), bund, list.appliedMovers)
const fullTextHits = computed(() => fullTextExtraEntries.value.map(hitOfEntry))
/* Into the list at its full-text block, with the term set. */
const fullTextLink = computed(() => ({ ...searchGroupLink(props.group, props.query), hash: '#volltext' }))
const fullTextId = `${props.group.id}-volltext`
/* Whether a passage stands anywhere in this answer, on the rows above or in
 * the box: then the full text's credit line stands, as on the list. */
const fullTextQuotes = computed(() => [...hitByKey.value.values()].some((h) => h.snippet !== null))

const headingId = `suche-${props.group.id}`
/* The list's box states, as its page has them: loading until the lead
 * half answered, and while a late part may still bring the first row. */
const listState = computed<ListBoxStatus>(() => {
  if (nothingReadable.value && !entries.value.length) return { failed: { text: gapLabelDe('Einträge', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' } }
  if (gateData.value && (entries.value.length || !listPending.value)) return null
  if (gateData.value || gateStatus.value === 'pending' || gateStatus.value === 'idle') return { loading: 'Einträge werden geladen …' }
  return { failed: { text: gapLabelDe('Einträge', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' } }
})
const hits = computed(() => entries.value.slice(0, SEARCH_HITS_SHOWN).map(hitOfEntry))
const listLink = computed(() => searchGroupLink(props.group, props.query))
</script>

<template>
  <section :aria-labelledby="headingId" class="mt-6">
    <h3 :id="headingId" class="font-semibold text-ink">{{ group.heading }}</h3>
    <ListBox class="mt-2">
      <template #header>
        <!-- One live region for both: the count, and what is still on its way (hidden, the stripe shows it; 20.12.2026). -->
        <div class="text-sm text-ink-muted" aria-live="polite">
          <p v-if="gateData && countLabel">
            {{ countSummary ?? countLabel }}
          </p>
          <p v-if="gateData && countPending" class="sr-only">{{ countPending }}</p>
        </div>
        <GapNote v-if="lawsUnreadable" kind="unavailable" text="die Gesetze des Bundes ohne Entwurf." class="text-sm text-ink-muted" />
        <template v-if="sources.laender.length">
          <GapNote
            v-for="s in unreadableLandLaws"
            :key="`gesetze-${s.land}`"
            kind="unavailable"
            :text="landLawsUnreadableDe(s.land)"
            class="text-sm text-ink-muted"
          />
          <GapNote v-for="s in listedUnreadableLaender" :key="s.land" :kind="s.state" :text="`${unreadLandObjectDe(s.land, s.state)}.`" class="text-sm text-ink-muted" />
          <ListGapNote v-for="g in landWithoutNumberGaps" :key="g.id" :gap="g" :query-of="filters.urlQueryWith" class="text-sm text-ink-muted" />
        </template>
      </template>
      <ListBoxState :state="listState" :stale="listPending && hits.length > 0" @retry="retry()">
        <ListBoxNotice v-if="!hits.length" role="status" :title="landWithoutNumberGaps.length ? SEARCH_DE.noOtherMatch(query) : SEARCH_DE.noMatch(query)" />
        <SearchHitList v-else :hits="hits" :query="query" :heading-level="4">
          <template #evidence="{ hit }">
            <SearchEvidence :hit="hitByKey.get(hit.key)" />
          </template>
        </SearchHitList>
      </ListBoxState>
    </ListBox>
    <!-- The Länder's lists have no full text at all (`useFullTextSearch`):
         said once a term is long enough for the Bund's to have answered,
         as on their list (`DraftListView`). -->
    <GapNote
      v-if="!sources.bund && sources.laender.length && qDebounced.length >= FULLTEXT_MIN_LEN"
      :text="DRAFT_LIST_DE.laenderTitlesOnly"
      class="mt-3 text-sm text-ink-muted"
    />
    <p class="mt-3 text-sm">
      <NuxtLink :to="listLink" class="inline-flex min-h-target items-center link-nav">{{ SEARCH_DE.allIn(0, group.list) }}<span aria-hidden="true">&nbsp;→</span></NuxtLink>
    </p>

    <!-- THE SAME FIELD'S SECOND ANSWER, the Bund's only: its own heading and
         box, never mixed into the count above. An error is no answer: it
         says so, never „kommt nicht vor". -->
    <section v-if="sources.bund && gateData" :aria-labelledby="fullTextId" class="mt-6">
      <h3 :id="fullTextId" class="font-semibold text-ink">{{ SEARCH_DE.fullText.heading }}</h3>
      <p class="mt-1 text-sm text-ink-muted">{{ SEARCH_DE.fullText.scope }}</p>
      <p v-if="!fullTextActive" class="mt-3 text-sm text-ink-secondary">{{ SEARCH_DE.fullText.tooShort(FULLTEXT_MIN_LEN) }}</p>
      <ListBox v-else-if="fullTextPending" class="mt-2">
        <ListBoxState :state="{ loading: SEARCH_DE.fullText.loading }" :loaded="SEARCH_DE.fullText.loaded" />
      </ListBox>
      <GapNote v-else-if="fullTextError" kind="unavailable" :text="SEARCH_DE.fullText.failed" class="mt-3 text-sm text-ink-secondary" />
      <template v-else-if="fullText">
        <ListBox v-if="fullTextHits.length" class="mt-2">
          <template #header>
            <p class="text-sm text-ink-muted">{{ SEARCH_DE.count(fullTextHits.length) }}</p>
          </template>
          <SearchHitList :hits="fullTextHits.slice(0, SEARCH_HITS_SHOWN)" :query="query" :heading-level="4">
            <template #evidence="{ hit }">
              <SearchEvidence :hit="hitByKey.get(hit.key)" />
            </template>
          </SearchHitList>
        </ListBox>
        <p v-if="fullTextHits.length" class="mt-3 text-sm">
          <NuxtLink :to="fullTextLink" class="inline-flex min-h-target items-center link-nav">{{ SEARCH_DE.allIn(fullTextHits.length, group.list) }}<span aria-hidden="true">&nbsp;→</span></NuxtLink>
        </p>
        <p v-else-if="fullTextInList" class="mt-3 text-sm text-ink-secondary">{{ SEARCH_DE.fullText.allAbove }}</p>
        <!-- „Kommt nicht vor" only where every part was searched and nothing
             was hidden (`fullTextComplete`); otherwise the gap lines below
             say what is missing. -->
        <p v-else-if="!fullTextFilteredOut && fullTextComplete(fullText)" class="mt-3 text-sm text-ink-secondary">
          {{ SEARCH_DE.fullText.none(query, fullTextCorpus) }}
          <ExternalLink :href="BUND_ADDRESSES.ris.href">{{ SEARCH_DE.fullText.noneLink }}</ExternalLink>.
        </p>
        <FullTextGapNotes v-if="fullText" :full-text="fullText" />
        <!-- The passages are RIS's documents, the marking ours (the list's
             rule, 10.12.2026): the line covers the passages on the rows
             above as well. -->
        <SectionCredits v-if="fullTextQuotes" :sources="[risSource('Fundstellen')]" />
      </template>
    </section>
  </section>
</template>
