<script setup lang="ts">
/**
 * `/feedback#aenderungen`, „Was sich geändert hat" (22.12.2026, the
 * maintainer): what changed on the monitor that a reader would notice,
 * newest first; the page says in a sentence when there is none. The data
 * is `shared/data/site-changes.json`, written when a branch ships (skill
 * `ship`); the rule for what earns a row is in `docs/decisions/ui.md`.
 *
 * ONE LIST, THE SITE'S GRAMMAR, as the concerns below: tabs, `ListMore`
 * by ten, the tab in the address (`?aenderungen=feedback`). Two tabs,
 * „Alle" and „Aus dem Feedback": the question is where a change came
 * from. A row says it itself, so „Alle" mixes nothing, unlike the
 * concerns' tabs, which have none.
 *
 * A ROW has the places of a concern's card below (26.12.2026, the
 * maintainer): the title with the month muted at its top right (above it on
 * a phone), what changed, and as the last line, always its own, „Geändert
 * auf der Seite …" with the page as the link. Until then a row was one
 * paragraph with the page at its end, so a reader had to read every
 * sentence to find the change they looked for. Where the change answered
 * concerns, „Aus dem Feedback" with their titles stands before that line.
 * Those titles are no links: the card they name may stand behind „Mehr" in
 * the list below, and a link that lands on nothing is worse than none.
 */
import { SITE_CHANGES_DE, dayMonthLabelDe, pageNameDe } from '~/utils/siteFeedbackPage'
import type { SiteChangeView } from '#shared/utils/siteFeedbackRounds'
import { firstQueryValue } from '#shared/utils/queryParams'

const props = defineProps<{ changes: SiteChangeView[] }>()

const COPY = SITE_CHANGES_DE
const PAGE_STEP = 10
const route = useRoute()

type Origin = 'alle' | 'feedback'
const fromFeedback = computed(() => props.changes.filter((c) => c.concerns.length > 0))
const origin = computed<Origin>(() => (firstQueryValue(route.query.aenderungen) === 'feedback' ? 'feedback' : 'alle'))
const originModel = computed<Origin>({
  get: () => origin.value,
  set: (v) => {
    const { aenderungen: _origin, ...rest } = route.query
    navigateTo({ path: route.path, query: v === 'feedback' ? { ...rest, aenderungen: v } : rest }, { replace: true })
  },
})
const tabs = computed(() => [
  { value: 'alle' as const, label: COPY.all, count: props.changes.length },
  { value: 'feedback' as const, label: COPY.fromFeedback, count: fromFeedback.value.length },
])
const list = computed(() => (origin.value === 'feedback' ? fromFeedback.value : props.changes))
const { visible, shown, more, all } = usePagedList(list, PAGE_STEP, [origin])
</script>

<template>
  <div>
    <ListBox class="mt-4">
      <template #tabs>
        <ListTabs v-model="originModel" :options="tabs" :group-label="COPY.tabs" />
      </template>
      <!-- The tab's count says it to the eye. -->
      <p class="sr-only" aria-live="polite">{{ COPY.shown(list.length) }}</p>
      <ul v-if="list.length" role="list" class="divide-y divide-hairline">
        <li v-for="row in shown" :key="row.change.id" class="p-4">
          <!-- The title first in the source; on a phone the month stands above it. -->
          <div class="flex flex-col-reverse gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 class="card-heading">{{ row.change.title }}</h3>
            <p class="shrink-0 text-sm text-ink-muted">
              <time :datetime="row.change.day.slice(0, 7)">{{ dayMonthLabelDe(row.change.day) }}</time>
            </p>
          </div>
          <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ row.change.text }}</p>
          <p v-if="row.concerns.length" class="mt-2 text-sm leading-relaxed text-ink-secondary">
            {{ COPY.fromFeedback }}:
            <template v-for="(concern, i) in row.concerns" :key="concern.id"><template v-if="i">, </template>„{{ concern.title }}“</template>
          </p>
          <p class="mt-2 text-sm leading-relaxed text-ink-secondary">
            {{ COPY.doneOn }}
            <NuxtLink :to="row.change.where" class="link-inline [overflow-wrap:anywhere]">{{ pageNameDe(row.change.where) }}</NuxtLink>
          </p>
        </li>
      </ul>
      <ListBoxNotice v-else :title="COPY.emptyFromFeedback" />
      <ListMore
        v-if="list.length"
        :visible="visible"
        :total="list.length"
        :step="PAGE_STEP"
        @more="more()"
        @all="all()"
      />
    </ListBox>
  </div>
</template>
