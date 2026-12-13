<script setup lang="ts">
import type { AnliegenListResponse } from '#shared/types'
import { anliegenListGpOf, anliegenListGps } from '#shared/utils/anliegen'
import { gpHasEnded } from '#shared/utils/gp'
import { MAX_LIST_QUERY_CHARS, firstQueryValue } from '#shared/utils/queryParams'
import { todayIso } from '#shared/utils/format'
import { BIS_PARAM, VON_PARAM, weekStartOf } from '#shared/utils/periodCalendar'
import { CUSTOM_SPAN_OPTION, CUSTOM_SPAN_VALUE } from '~/utils/draftFilters'
import { matchesQuery } from '#shared/utils/textMatch'
import { topicsFromQuery } from '~/utils/topics'
import { listBoxStatusOf } from '~/utils/listState'
import {
  ANLIEGEN_ART_OPTIONS,
  ANLIEGEN_LIST_DE,
  ANLIEGEN_SORT_DE,
  ANLIEGEN_SPAN_MIN_DAY,
  anliegenSortOf,
  anliegenSortNotesDe,
  ANLIEGEN_VOLKSBEGEHREN_BEFORE_DE,
  anliegenCountColumns,
  anliegenCountsUnrecordedDe,
  anliegenStatementsImpossibleDe,
  anliegenSortIn,
  anliegenVolksbegehrenBeforeDe,
  anliegenTopicChips,
  anliegenTopicUnknown,
  anliegenTopicUnknownDe,
  filterAnliegenByTopic,
  anliegenCustomSpanOf,
  anliegenRowsInSpan,
  anliegenArtOf,
  anliegenCountLineDe,
  anliegenEmptyDe,
  ANLIEGEN_SORTS,
  bundesratBeforeList,
  bundesratFactsOf,
  anliegenHaystack,
  anliegenPeriodOptions,
  anliegenRowView,
  anliegenRowsInView,
  anliegenUnreadDe,
  anliegenUnreadKinds,
  filterAnliegenRows,
  sortAnliegenRows,
  type AnliegenArt,
  type AnliegenSort,
} from '~/utils/anliegenView'
import { levelBackDe } from '#shared/utils/levelPaths'

/**
 * The list of Anliegen an den Bund (`/bund/anliegen` since 10.12.2026,
 * one of the Bund's pages, its back link to the Bund's own page; until
 * then `/anliegen`) — Petitionen, Bürgerinitiativen
 * and Volksbegehren of a period in the Nationalrat (step 3 of
 * `docs/research/umsetzungsplan-petitionen-volksbegehren.md`), and the
 * Petitionen an den Bundesrat: a tab of their own and a part of „Alle",
 * both with those that arrived within the period's days
 * (`anliegenRowsInView`; the tab listed all of them until 07.12.2026). The
 * Bundesrat has no period, so where the list reaches back to its first day
 * the petitions older than that are named (`bundesratBeforeListOf`).
 *
 * Sorted by the last step, newest first, by default; the column headers
 * (and on a phone a select) order it by Unterstützungen or Stellungnahmen
 * instead, either way round (07.12.2026, `?sort=`, `?reverse=1`, as on
 * /entwuerfe). Participation, never state or outcome, and no count of
 * outcomes anywhere (docs/decisions/framing.md). One colour for every
 * closed state; blue only for the item's own open window.
 *
 * The controls live in the URL (`?art=`, `?gp=` or `?von=&bis=`, `?alle=1`, `?sort=`) and stand in the
 * list's head, above the rows they narrow; they change nothing above
 * themselves — the heading names the section, not the period. One question
 * per control: „Art" the kind, „Zeitraum" the Gesetzgebungsperiode (as on
 * /entwuerfe, `?gp=`, the running one by default), „Nur offene" the window.
 * „Nur offene" is on by default in the running period: the question people
 * arrive with is where they can take part now. In an ended period it stands
 * unavailable, with its reason (`onlyOpenEnded`), as „Stellungnahme möglich"
 * does on /entwuerfe where a station rules it out.
 */
const BACK = levelBackDe('bund')

const route = useRoute()

const art = computed<AnliegenArt>(() => anliegenArtOf(route.query.art))

/* The search term: typed here, read from `?q=` on arrival (a shared link). */
const q = ref((firstQueryValue(route.query.q) ?? '').slice(0, MAX_LIST_QUERY_CHARS))
const searchTerm = computed(() => q.value.trim())
let qTimer: ReturnType<typeof setTimeout> | undefined
watch(searchTerm, () => {
  clearTimeout(qTimer)
  qTimer = setTimeout(() => setQuery({}), 400)
})
onBeforeUnmount(() => clearTimeout(qTimer))

/* A span of the reader's own (`?von=&bis=`, 18.11.2026, as on /entwuerfe):
 * one more value of the „Zeitraum" select. Its rows are fetched for the one
 * period it lies in and cut by the day each arrived (`anliegenRowsInSpan`);
 * while it is set, no `gp` stands beside it in the link. */
const custom = computed(() =>
  anliegenCustomSpanOf(firstQueryValue(route.query[VON_PARAM]) ?? '', firstQueryValue(route.query[BIS_PARAM]) ?? ''))

const { data, error, status, refresh } = await useFetch<AnliegenListResponse>('/api/anliegen', {
  query: computed(() => {
    const gp = custom.value ? anliegenListGpOf(custom.value.span.gp, null) : anliegenListGpOf(route.query.gp, null)
    return gp ? { gp } : {}
  }),
  lazy: true,
})

/* Loading and failure in the rows' place (`ListBoxState`): the tabs, the chip, the period and the column header stand meanwhile. A refresh keeps the rows. */
const listState = computed(() => listBoxStatusOf({ status: status.value, error: error.value, hasData: !!data.value }, ANLIEGEN_LIST_DE.loading, ANLIEGEN_LIST_DE.failed))

/* The running period comes with the answer; until then the chosen one
 * stands alone in the select (`anliegenPeriodOptions`). */
const currentGp = computed(() => data.value?.currentGp ?? null)
const chosenGp = computed(() => anliegenListGpOf(custom.value?.span.gp ?? route.query.gp, currentGp.value))
/* „Eigener Zeitraum" first, as on /entwuerfe. */
const periodOptions = computed(() => [CUSTOM_SPAN_OPTION, ...anliegenPeriodOptions(currentGp.value ? anliegenListGps(currentGp.value) : [], chosenGp.value)])
/* Ended: the period the rows are of lies before the running one. Never
 * without the server's word on which is running. */
const periodEnded = computed(() => (data.value ? gpHasEnded(data.value.gp, data.value.currentGp) : false))
const onlyOpen = computed(() => !periodEnded.value && route.query.alle !== '1')

/* The order (`SortHeader`): the default writes nothing to the address. */
/* The order asked for, and the one shown: an order by a column the rows do not draw falls back to the last step (`anliegenSortIn`). */
const askedSort = computed<AnliegenSort>(() => anliegenSortOf(route.query.sort))
const sortKey = computed<AnliegenSort>(() => anliegenSortIn(askedSort.value, columns.value))
const reversed = computed(() => firstQueryValue(route.query.reverse) === '1')

/* The topics (08.12.2026, `TopicChips`, as on /entwuerfe): Parliament's,
 * without the one every Anliegen carries; several mean any of them. The
 * menu is the rows in view before any other filter, so it does not change
 * under „Nur offene" or the search; a row whose topics are unknown matches
 * none and is counted (`anliegenTopicUnknownDe`). In the address only. */
const thema = computed<string[]>({
  get: () => topicsFromQuery(route.query.thema),
  set: (value) => setQuery({ thema: value }),
})

type QueryChange = { art?: AnliegenArt; onlyOpen?: boolean; gp?: string; span?: { von: string; bis: string } | null; sort?: AnliegenSort; reversed?: boolean; thema?: string[] }
/** The list's address with one change — what `setQuery` goes to and a link to a variant carries. */
function queryWith(next: QueryChange): Record<string, string | string[]> {
  const a = next.art ?? art.value
  const open = next.onlyOpen ?? route.query.alle !== '1'
  const span = next.span !== undefined ? next.span : custom.value
  const gp = next.gp ?? chosenGp.value
  const query: Record<string, string | string[]> = {}
  if (a !== 'alle') query.art = a
  if (span?.von) {
    query[VON_PARAM] = span.von
    if (span.bis) query[BIS_PARAM] = span.bis
  } else if (gp && gp !== currentGp.value) query.gp = gp
  if (!open) query.alle = '1'
  // The order asked for, not the one shown: where the rows in view hide its column the list orders by Stand
  // (`anliegenSortIn`), and the address keeps the reader's choice for the next view that has it.
  const sort = next.sort ?? askedSort.value
  if (sort !== 'stand') query.sort = sort
  if (next.reversed ?? reversed.value) query.reverse = '1'
  if (searchTerm.value) query.q = searchTerm.value
  // Repeated, never joined: labels carry commas (`docs/decisions/lists.md`, „Topics").
  const topics = next.thema ?? thema.value
  if (topics.length) query.thema = topics
  return query
}
function setQuery(next: QueryChange) {
  navigateTo({ path: route.path, query: queryWith(next) }, { replace: true })
}
/* The column headers and the phone's select (`useReversibleSortVia`): order
 * and direction in one write, since each write navigates. */
const { choose: chooseColumn, selectValue: sortSelect } = useReversibleSortVia(
  computed(() => ({ sort: sortKey.value, reversed: reversed.value })),
  (next) => setQuery(next),
)
/* The header hands back one of `ANLIEGEN_SORT_DE.columns`' keys. */
function chooseSort(key: string) {
  chooseColumn(anliegenSortOf(key))
}
/* One option per order and direction, in the values /entwuerfe uses („stand", „stand:umgekehrt"). */
const sortOptions = computed(() => ANLIEGEN_SORTS.filter((k) => anliegenSortIn(k, columns.value) === k).flatMap((k) => [
  { value: k, label: ANLIEGEN_SORT_DE.options[k] },
  { value: reversedOption(k), label: ANLIEGEN_SORT_DE.options[`${k}Reversed`] },
]))
/* The column headers that order the list, without a column the rows do not draw. */
const sortable = computed(() => ({
  ...(columns.value.support ? { second: ANLIEGEN_SORT_DE.columns.second } : {}),
  ...(columns.value.statements ? { count: ANLIEGEN_SORT_DE.columns.count } : {}),
  state: ANLIEGEN_SORT_DE.columns.state,
}))
const artModel = computed<AnliegenArt>({ get: () => art.value, set: (v) => setQuery({ art: v }) })
/* Choosing „Eigener Zeitraum" opens on the running calendar week, from
 * Monday; choosing a period drops the dates. */
const gpModel = computed<string>({
  get: () => (custom.value ? CUSTOM_SPAN_VALUE : chosenGp.value || currentGp.value || ''),
  set: (v) => (v === CUSTOM_SPAN_VALUE
    ? setQuery({ span: { von: weekStartOf(todayIso()), bis: '' } })
    : setQuery({ gp: v, span: null })),
})
/* The calendar hands back both ends at once (`DateRangeButton`). */
function setSpan(span: { von: string; bis: string }): void {
  const next = anliegenCustomSpanOf(span.von, span.bis)
  if (next) setQuery({ span: next })
}
/* The part of the span before the period it is shown in, named and linked
 * (`SpanCutNote`), on every tab. */
const spanCut = computed(() => {
  const c = custom.value?.span
  if (!c?.cut) return null
  return { span: { ...c, cut: c.cut }, to: { query: queryWith({ span: { von: c.cut.from, bis: c.cut.to ?? '' } }) } }
})
/* A link's span the list moved or could not place is written back, so the
 * address says what the list shows. */
watch(custom, (c) => {
  if (import.meta.server) return
  const von = firstQueryValue(route.query[VON_PARAM]) ?? ''
  const bis = firstQueryValue(route.query[BIS_PARAM]) ?? ''
  if (!von && !bis) return
  if (!c || c.von !== von || c.bis !== bis || route.query.gp !== undefined) setQuery({ span: c })
}, { immediate: true })

const inPeriod = computed(() => (data.value ? anliegenRowsInView(data.value, art.value) : []))
const inSpan = computed(() => (custom.value ? anliegenRowsInSpan(inPeriod.value, custom.value, art.value) : null))
const inView = computed(() => inSpan.value?.rows ?? inPeriod.value)
/* Filtered first and ordered last: which count columns the list draws
 * depends on the rows in view, and the order on the columns. */
const kindAndState = computed(() => filterAnliegenRows(inView.value, art.value, onlyOpen.value))
const filtered = computed(() => filterAnliegenByTopic(kindAndState.value, thema.value))
const topicChips = computed(() => anliegenTopicChips(inView.value, thema.value))
const topicUnknownLines = computed(() => anliegenTopicUnknownDe(anliegenTopicUnknown(kindAndState.value, thema.value)))
/* The search (16.11.2026; the list had none, the draft list and the EU's do):
 * over what a row shows — title, citation, kind — by the lists' one word
 * rule (`matchesQuery`). It narrows the rows after kind, period and „Nur
 * offene"; the count line goes on counting that set, and the matches are
 * said beside it. In the URL like the other controls (`?q=`), written with
 * the next control and a moment after typing stops — never per keystroke. */
/* Which count columns the list draws, by the rows before the search: a
   search narrows the rows, never the table's shape while someone types. */
const columns = computed(() => anliegenCountColumns(filtered.value))
/* Each row's view once, for the search and for the list. */
const withViews = computed(() => filtered.value.map((row) => ({ row, view: anliegenRowView(row) })))
const matchedWithViews = computed(() => (searchTerm.value ? withViews.value.filter((x) => matchesQuery(anliegenHaystack(x.view), searchTerm.value)) : withViews.value))
const matched = computed(() => matchedWithViews.value.map((x) => x.row))
const views = computed(() => {
  const viewOf = new Map(matchedWithViews.value.map((x) => [x.row, x.view]))
  return sortAnliegenRows(matched.value, sortKey.value, reversed.value).map((r) => {
    const v = viewOf.get(r)!
    return columns.value.support ? v : { ...v, secondCount: undefined }
  })
})

/* Why rows a count cannot rank stand last (`anliegenSortNotesDe`), over the rows the list shows. */
const sortNotes = computed(() => anliegenSortNotesDe(views.value, sortKey.value))

const PAGE_STEP = 10
const { visible, shown, more, all } = usePagedList(views, PAGE_STEP, [art, onlyOpen, chosenGp, custom, searchTerm, sortKey, reversed, thema])

/* What the Bundesrat's whole list holds, which no period's rows show: its size, the newest, the undated. */
const bundesratFacts = computed(() => (data.value && !data.value.bundesrat.unread ? bundesratFactsOf(data.value.bundesrat.rows) : null))
const bundesratInView = computed(() => art.value === 'alle' || art.value === 'petition-bundesrat')
const countLine = computed(() => (data.value
  ? anliegenCountLineDe(data.value.gp, inView.value, art.value, onlyOpen.value, periodEnded.value, inSpan.value, bundesratInView.value ? bundesratFacts.value?.undated ?? 0 : 0)
  : null))
const unreadLines = computed(() => (data.value ? anliegenUnreadDe(anliegenUnreadKinds(data.value), art.value) : []))
/* A kind in view could not be read — the chosen one, or any under „Alle":
 * its failure stands, never „keine". */
const viewUnread = computed(() => unreadLines.value.length > 0)
const empty = computed(() => (data.value && !viewUnread.value
  ? anliegenEmptyDe(inView.value, data.value.gp, art.value, onlyOpen.value, inSpan.value?.window ?? null, bundesratFacts.value)
  : null))
/* The Petitionen an den Bundesrat older than the list's first period, named
 * where the view reaches back to it („Nicht im Monitor", `bundesratBeforeList`). */
const beforeList = computed(() => (data.value && !data.value.bundesrat.unread
  ? bundesratBeforeList(data.value.bundesrat.rows, { art: art.value, gp: chosenGp.value, spanFrom: custom.value?.von ?? null, onlyOpen: onlyOpen.value, q: searchTerm.value })
  : null))

/* The Volksbegehren before `VOLKSBEGEHREN_FIRST_GP`, which a period of XX or XXI does not hold. */
/* Not where the empty tab says it as its own title (`anliegenEmptyDe`). */
const volksbegehrenBefore = computed(() => (empty.value?.title === ANLIEGEN_VOLKSBEGEHREN_BEFORE_DE
  ? null
  : anliegenVolksbegehrenBeforeDe({ art: art.value, gp: chosenGp.value, spanFrom: custom.value?.von ?? null })))
/* The counts Parliament did not record in the rows' periods (`ANLIEGEN_COUNT_FIRST_GP`), said once while such a row is in view. */
const countsUnrecorded = computed(() => anliegenCountsUnrecordedDe(matched.value, sortKey.value))
/* A Volksbegehren on which no Stellungnahme was possible yet: the Vorlage's sentence, once. */
const statementsImpossible = computed(() => anliegenStatementsImpossibleDe(matched.value, sortKey.value))

useSeoMeta({
  title: ANLIEGEN_LIST_DE.title,
  description: ANLIEGEN_LIST_DE.lede,
  ogTitle: ANLIEGEN_LIST_DE.title,
})
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <!-- Back to the level's page (10.12.2026), which names the Bund's other
         pages, as every list of a level leads back to its level's. -->
    <BackLink :to="BACK.to" :label="BACK.label" />
    <header>
      <h1 class="page-title">{{ ANLIEGEN_LIST_DE.title }}</h1>
      <p class="mt-2 text-ink-secondary">{{ ANLIEGEN_LIST_DE.definition }} {{ ANLIEGEN_LIST_DE.lede }}</p>
    </header>

    <h2 class="sr-only">Ergebnisse</h2>
    <!-- The draft lists' sheet (`EntryList`): the same box, column header
         and row, with one column more for the Unterstützungen. -->
    <EntryList
      :entries="shown"
      :lead="ANLIEGEN_LIST_DE.columns.lead"
      :second-column="columns.support ? ANLIEGEN_LIST_DE.columns.support : undefined"
      :count-column="columns.statements ? undefined : null"
      :sortable="sortable"
      :sort="sortKey"
      :reversed="reversed"
      :state="listState"
      class="mt-6"
      @update:sort="chooseSort"
      @retry="refresh()"
    >
      <template #tabs>
        <ListTabs v-model="artModel" :options="[...ANLIEGEN_ART_OPTIONS]" :group-label="ANLIEGEN_LIST_DE.artLabel" collapse />
      </template>
      <template #header>
        <div class="flex flex-wrap items-center gap-2">
          <!-- The topics first in the row, as on /entwuerfe: its panel opens
               at the row's left edge, under its button. -->
          <TopicChips v-model="thema" :options="topicChips" class="basis-full md:contents" />
          <ToggleChip
            :pressed="onlyOpen"
            :unavailable="periodEnded ? ANLIEGEN_LIST_DE.onlyOpenEnded : null"
            @toggle="setQuery({ onlyOpen: !onlyOpen })"
          >
            {{ ANLIEGEN_LIST_DE.onlyOpen }}
          </ToggleChip>
          <!-- The period, as on /entwuerfe (`?gp=`, `gpSpanLabelDe`), and
               a span of the reader's own (`?von=&bis=`, `SpanSelect`). -->
          <SpanSelect
            id="anliegen-gp"
            v-model="gpModel"
            :label="ANLIEGEN_LIST_DE.periodLabel"
            :options="periodOptions"
            :span="custom ? { von: custom.von, bis: custom.bis } : null"
            :min="ANLIEGEN_SPAN_MIN_DAY"
            class="min-w-0 md:w-72"
            @span="setSpan"
          />
        </div>
        <SpanCutNote v-if="spanCut" :span="spanCut.span" :to="spanCut.to" class="text-sm text-ink-muted" />
        <!-- The search on a line of its own, the whole width, after what
             fixes the set — as on `/entwuerfe`. -->
        <UInput
          v-model="q"
          type="search"
          :maxlength="MAX_LIST_QUERY_CHARS"
          icon="i-lucide-search"
          :placeholder="`${ANLIEGEN_LIST_DE.search} …`"
          :aria-label="ANLIEGEN_LIST_DE.search"
          :disabled="!data"
          class="w-full"
          :ui="{ base: 'min-h-target' }"
        />
        <!-- On a phone, where no column header is drawn, the order is a
             select under the search, as on /entwuerfe. -->
        <div class="md:hidden">
          <label for="anliegen-sort" class="sr-only">{{ ANLIEGEN_SORT_DE.label }}</label>
          <TokenSelect id="anliegen-sort" v-model="sortSelect" icon="i-lucide-arrow-up-down" block>
            <TokenOption v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </TokenOption>
          </TokenSelect>
        </div>
        <p v-if="countLine" class="text-sm tabular-nums text-ink-secondary" aria-live="polite">
          {{ countLine }}<template v-if="thema.length"> ·&nbsp;{{ ANLIEGEN_LIST_DE.topicMatches(filtered.length, thema) }}</template><template v-if="searchTerm && filtered.length"> ·&nbsp;{{ ANLIEGEN_LIST_DE.matches(views.length, searchTerm) }}</template>
        </p>
        <GapNote v-for="line in sortNotes" :key="line" :text="line" class="text-sm text-ink-muted" />
        <GapNote v-for="line in unreadLines" :key="line" :text="line" class="text-sm text-ink-muted" />
        <GapNote v-for="line in topicUnknownLines" :key="line" :text="line" class="text-sm text-ink-muted" />
        <!-- What the source never holds, after what failed just now. -->
        <GapNote v-for="line in countsUnrecorded" :key="line" :text="line" class="text-sm text-ink-muted" />
        <GapNote v-for="line in statementsImpossible" :key="line" :text="line" class="text-sm text-ink-muted" />
        <GapNote v-if="volksbegehrenBefore" :text="volksbegehrenBefore" class="text-sm text-ink-muted" />
        <GapNote v-if="beforeList" kind="outOfScope" class="text-sm text-ink-muted">
          {{ beforeList.lead }}
          <template v-for="item in beforeList.items" :key="item.key">
            {{ ' ' }}<NuxtLink :to="item.to" class="link-muted">{{ item.label }}</NuxtLink>{{ item.after }}
          </template>
        </GapNote>
      </template>

      <template #empty>
        <ListBoxNotice v-if="viewUnread" role="alert" :title="unreadLines.join(' ')" />
        <!-- No row under the chosen topics: „none has it" only where every
             row's topics were read; otherwise the rows not read are the
             answer, never an absence (CLAUDE.md, a claim about absence
             needs proof). -->
        <ListBoxNotice v-else-if="thema.length && kindAndState.length && !filtered.length && topicUnknownLines.length" role="status" :title="topicUnknownLines.join(' ')" />
        <ListBoxNotice v-else-if="thema.length && kindAndState.length && !filtered.length" :title="ANLIEGEN_LIST_DE.noTopicMatch">
          <template #action>
            <button type="button" class="link-inline text-sm" @click="thema = []">
              {{ ANLIEGEN_LIST_DE.clearTopics }}
            </button>
          </template>
        </ListBoxNotice>
        <ListBoxNotice v-else-if="searchTerm && filtered.length" :title="ANLIEGEN_LIST_DE.noMatch(searchTerm)">
          <template #action>
            <button type="button" class="link-inline text-sm" @click="q = ''">
              {{ ANLIEGEN_LIST_DE.clear }}
            </button>
          </template>
        </ListBoxNotice>
        <ListBoxNotice v-else-if="empty" :title="empty.title" :description="empty.note ?? undefined">
          <!-- An empty Bundesrat tab points to the period of the newest petition (`bundesratPointer`). -->
          <template v-if="empty.to" #action>
            <NuxtLink :to="{ path: route.path, query: queryWith({ gp: empty.to.gp, span: null }) }" class="link-inline text-sm">
              {{ empty.to.label }}
            </NuxtLink>
          </template>
          <!-- No Volksbegehren open in the Nationalrat: where the ones
               collecting support stand now (08.12.2026), a place and its
               link, no gap sentence (`docs/decisions/ui.md`). -->
          <template v-else-if="empty.elsewhere" #action>
            <p class="text-sm text-ink-secondary">
              {{ empty.elsewhere.before }}<ExternalLink :href="empty.elsewhere.href" class="link-inline">{{ empty.elsewhere.label }}</ExternalLink>
            </p>
          </template>
        </ListBoxNotice>
      </template>
      <template #foot>
        <ListMore
          v-if="views.length"
          :visible="visible"
          :total="views.length"
          :step="PAGE_STEP"
          @more="more()"
          @all="all()"
        />
      </template>
    </EntryList>
  </div>
</template>
