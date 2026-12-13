<script setup lang="ts">
/**
 * „Richtlinien, die Österreich umzusetzen hat" on `/eu-recht` (step 7 of
 * the EU cycle, 15.11.2026): every directive with a transposition date
 * within two years of today, by deadline, each with what the monitor found
 * and what the country notified (`euUmsetzungView`, which holds every
 * word and the rule: two observations, never a verdict).
 *
 * The list box of every list (`ListBox`): the deadline as its tabs, the
 * chip and the search in its tool row, the rows whole links
 * (`EuActRow`'s anatomy), the pager at its foot, the credit line with
 * „Methode" under it. The two observations stand in columns of their own,
 * where the draft list keeps its Stellungnahmen (`entry-col-count`): a
 * number, or a word for none and for unknown. These two columns do not
 * sort (rule D6): the list is never ordered by what is missing. The
 * deadline and the directive's name do (`EU_UMSETZUNG_SORT_COLUMNS`,
 * `useReversibleSort`, 16.11.2026): the deadline in the tab's own
 * direction — running nearest first, passed most recent first — the name
 * A–Z, each turned round by a second click; on a phone a select beside the
 * count. A new order is a new first page, as a new tab is.
 * Below `md` a row is a card and says each observation in words. The Commission's delegated and implementing
 * directives stay behind a chip that is off: they are a quarter of the
 * list and mostly change technical annexes; the chip says how many there
 * are, so leaving them out is said, not silent.
 *
 * THE FRAME WHILE LOADING (16.11.2026, `ListBoxState`): heading, the box
 * with its tabs (they carry no count), the search (disabled), the column
 * header (plain) and the credit line stand at once; the loading line, or
 * the request's failure with „Erneut versuchen", stands where the rows will
 * be. The lede names the window's dates from the answer and waits for it,
 * as do the chip and the count line.
 */
import type { EuUmsetzungResponse } from '#shared/types'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { matchesQuery } from '#shared/utils/textMatch'
import { todayIso } from '#shared/utils/format'
import { EU_UMSETZUNG_DE as DE, euUmsetzungTabRows, euUmsetzungView, sortUmsetzungRows, type EuUmsetzungSort, type EuUmsetzungTab } from '~/utils/euUmsetzung'
import { reversedOption } from '~/composables/useReversibleSort'
import { listBoxStatusOf } from '~/utils/listState'
import { EU_OVERVIEW_LIST_INITIAL as INITIAL, EU_OVERVIEW_LIST_STEP as STEP } from '~/utils/euKarte'

const { data, status, error, refresh } = useFetch<EuUmsetzungResponse>('/api/eu-recht/umsetzung', { lazy: true })

const view = computed(() => (data.value ? euUmsetzungView(data.value, todayIso()) : null))
/* The frame stands at once (a list shows its frame while loading): loading and failure in the rows' place (`ListBoxState`). */
const listState = computed(() => listBoxStatusOf({ status: status.value, error: error.value, hasData: !!view.value }, DE.loading))
/* Read: the directives are in. The chip and the count line wait for them — a count is data. */
const ready = computed(() => !!view.value?.tabs)

const withCommission = ref(false)
/* Seeded by a link's `?q=` (`useArrivalQuery`). */
const seeded = useArrivalQuery()
const q = ref(seeded)
/* The tab a seeded search opens on (17.11.2026): „Frist läuft", unless only
 * „Abgelaufen" holds a hit — the site search counts both, and a link that
 * opened on an empty tab would read as „nothing here". Derived from the
 * answer rather than set by a watcher, so the server's render and the
 * hydrated page agree; the reader's own choice wins from the first press. */
const tabChosen = ref<EuUmsetzungTab | null>(null)
const seededTab = computed<EuUmsetzungTab>(() => {
  const tabs = view.value?.tabs
  if (!seeded || !tabs) return 'laufend'
  const hits = (t: EuUmsetzungTab) => tabs[t].some((r) => !r.commission && matchesQuery(r.haystack, seeded))
  return !hits('laufend') && hits('abgelaufen') ? 'abgelaufen' : 'laufend'
})
const tab = computed<EuUmsetzungTab>({ get: () => tabChosen.value ?? seededTab.value, set: (t) => { tabChosen.value = t } })
const TABS = (['laufend', 'abgelaufen'] as const).map((value) => ({ value, label: DE.tab[value] }))
const query = computed(() => q.value.trim())

const sort = ref<EuUmsetzungSort>('frist')
const reversed = ref(false)
const { choose, selectValue: sortSelect } = useReversibleSort(sort, reversed)
const sortOptions = computed(() => [
  { value: 'frist', label: DE.sortOptions.deadline[tab.value][0] },
  { value: reversedOption('frist'), label: DE.sortOptions.deadline[tab.value][1] },
  { value: 'name', label: DE.sortOptions.name },
  { value: reversedOption('name'), label: DE.sortOptions.nameReversed },
])
const sortId = useId()

/* The tab's rows, the chip applied, by the function the link row to this
 * list counts with (`euUmsetzungRunningCount`), then the search. */
const rows = computed(() => sortUmsetzungRows(
  (view.value ? euUmsetzungTabRows(view.value, tab.value, withCommission.value) ?? [] : [])
    .filter((r) => !query.value || matchesQuery(r.haystack, query.value)),
  sort.value,
  tab.value,
  reversed.value,
))

/* Five stand, ten a press (`EU_OVERVIEW_LIST_INITIAL`). */
const visible = ref(INITIAL)
watch([tab, withCommission, sort, reversed], () => { visible.value = INITIAL })
const shown = computed(() => (query.value ? rows.value : rows.value.slice(0, visible.value)))
</script>

<template>
  <section id="eu-umsetzung" aria-labelledby="eu-umsetzung-liste-heading" class="page-section scroll-mt-6">
    <SectionHeading id="eu-umsetzung-liste-heading" anchor="eu-umsetzung">{{ DE.heading }}</SectionHeading>
    <p v-if="view" class="mt-2 text-ink-secondary">
      {{ view.lede }}
    </p>
    <div class="mt-4">
      <ListBox>
        <template #tabs>
          <ListTabs v-model="tab" :options="TABS" :group-label="DE.tabsLabel" />
        </template>
        <template #header>
          <div v-if="view?.commissionCount" class="flex flex-wrap gap-2">
            <ToggleChip :pressed="withCommission" :title="DE.commissionChipHint" @toggle="withCommission = !withCommission">
              {{ DE.commissionChip(view.commissionCount) }}
            </ToggleChip>
          </div>
          <UInput
            v-model="q"
            type="search"
            :maxlength="MAX_LIST_QUERY_CHARS"
            icon="i-lucide-search"
            placeholder="Richtlinien durchsuchen …"
            aria-label="Richtlinien durchsuchen"
            :disabled="!ready"
            class="w-full"
            :ui="{ base: 'min-h-target' }"
          />
          <!-- The count line, and on a phone the order beside it: from `md` the column header orders. -->
          <div v-if="ready" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p class="text-sm text-ink-muted" aria-live="polite">
              {{ DE.count(rows.length) }}
            </p>
            <div v-if="rows.length > 1" class="flex min-w-0 items-center gap-2 md:hidden">
              <label :for="sortId" class="shrink-0 text-sm text-ink-secondary">{{ DE.sortLabel }}</label>
              <TokenSelect :id="sortId" v-model="sortSelect">
                <TokenOption v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </TokenOption>
              </TokenSelect>
            </div>
          </div>
        </template>
        <!-- The rows and their column header, as the preview on `/eu` draws
             them (`EuUmsetzungRows`); the order in the labels from two rows
             on. -->
        <EuUmsetzungRows
          :rows="shown"
          :state="listState"
          :sorting="rows.length > 1 ? { sort, reversed, tab } : null"
          @choose="choose"
          @retry="refresh()"
        >
          <template #empty>
            <!-- The Cellar could not be read: said in the rows' place, never an empty list. -->
            <ListBoxNotice v-if="!ready && data" role="status">
              <GapNote kind="unavailable" class="text-ink-secondary">{{ DE.unread }}</GapNote>
            </ListBoxNotice>
            <ListBoxNotice
              v-else-if="!rows.length && query"
              :title="`Unter „${DE.tab[tab]}“ passt keine Richtlinie zu „${query}“.`"
            >
              <template #action>
                <button type="button" class="link-inline text-sm" @click="q = ''">
                  Suche löschen
                </button>
              </template>
            </ListBoxNotice>
            <ListBoxNotice v-else :title="DE.empty(tab)" />
          </template>
        </EuUmsetzungRows>
        <ListMore
          v-if="!query && rows.length"
          :visible="visible"
          :total="rows.length"
          :initial="INITIAL"
          :step="STEP"
          @more="visible += STEP"
          @all="visible = rows.length"
        />
      </ListBox>
      <SectionCredits :sources="[]" :marked="false">
        <span v-for="item in DE.credits" :key="item">{{ item }}</span>
        <template #method>
          <MethodEuUmsetzung />
        </template>
      </SectionCredits>
    </div>
  </section>
</template>
