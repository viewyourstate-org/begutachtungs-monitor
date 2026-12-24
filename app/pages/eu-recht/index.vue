<script setup lang="ts">
/**
 * „EU-Recht in Österreich" (`EU_COUNTRY_PATH`, 10.12.2026): the EU's law
 * in this country, in three lists — the directives to transpose
 * (`EuUmsetzungList`), the EU map's overview of every act a draft of the
 * window implements, Bund and Länder, with its deadline and how many
 * drafts implement it on each side, and the acts drafts only restate.
 * Each act links to its page, where the drafts stand on one track. The
 * header's lede is one sentence (`LEDE`).
 *
 * A PAGE OF ITS OWN, AT ITS OLD ADDRESS (10.12.2026). The three lists
 * count drafts of the Bund and of the Länder, so they belong to no one
 * level of the header; for the day they stood on `/eu` beside the
 * Commission's open windows, which are the EU's own (`/eu/vorhaben`). The
 * page keeps the name and the address it had until then. What it held
 * besides, the windows (`/eu/vorhaben`) and the European Citizens'
 * Initiatives (`/eu/anliegen`), the EU's own page names beside it, and the
 * back link leads there. An old link with the fragment of one of their
 * sections, `#eu-fenster` or `#eu-buergerinitiativen`, is sent on to that
 * list once the page has mounted (below).
 *
 * The list on the white sheet of every list of rows (`ListBox`, box
 * grammar): rows you operate — each links, five stand and the rest fold
 * in the site's idiom (`ListMore`). Everything that operates on it stands
 * inside the box, the search in its head per `ListBox`'s rule, the fold at
 * its foot; nothing floats above it.
 *
 * THE DEADLINE AS TABS, THE ORDER IN THE COLUMN HEADER (06.11.2026). One
 * list of deadlines ahead, passed and absent read as unsorted in any order,
 * so the box opens with tabs — „Frist läuft", „Abgelaufen", „Ohne Frist"
 * (`deadlineTabOf`), without counts, as the station tabs of `/entwuerfe`
 * — the count line under the search says how many the tab holds. The order is the lists' own
 * (`SortHeader` in a `ColumnHeader`, as `/entwuerfe`): „Rechtsakt" orders by
 * name, „Umsetzungsfrist" by date in the tab's direction
 * (`deadlineDirection`): what runs nearest first, what passed most recent
 * first. „Entwürfe" (16.11.2026) by the drafts, Bund and Länder together,
 * most first, ties in the tab's deadline order (`euActOwnDirection`). A
 * second click turns a column round (`useReversibleSort`), as on every
 * list. A select beside the count on a phone, where no header is drawn.
 * „Ohne Frist" has no date to order by: the names and the drafts only. A
 * new order, like a new tab, is a new first page.
 * „Abgelaufen" names the day, never the transposition (D6), and no tab or
 * box carries a colour.
 *
 * THE SEARCH (06.11.2026), in the box's head: the label,
 * the official title and the CELEX, by the lists' word rule
 * (`matchesQuery`, `euActHaystack`). Over the map's list only; under a
 * query it stands uncut, the rule of every list (whoever searches gets the
 * whole result). Tabs, order and search are
 * not in the address: the page has one list. A link's `?q=` (the site search, 17.11.2026)
 * seeds every field on the page once, on arrival (`useArrivalQuery`).
 *
 * NO SOURCE CHIPS (10.12.2026): the page is the source. The lists show
 * every act a draft of the Bund or of any Land carries out, and each row
 * says whose drafts they are. Until then the site's source chips
 * (06.11.2026) selected rows here as on every list, opening on the Bund
 * alone; with the header by level this page answers for the EU's acts,
 * whoever carries them out. A Land the build could not read keeps its
 * sentence in the box's head (`incompleteNotesDe`).
 *
 * No verdict anywhere on it, as on the draft's fact (rule D6): the counts
 * are of drafts that implement an act, never of acts not implemented — the
 * monitor reads only the Begutachtungen it knows, and an absence is no
 * finding.
 *
 * APART, A SECTION OF ITS OWN (16.11.2026): the acts drafts only restate.
 * An amendment restates the whole Umsetzungshinweis of the law it changes
 * (rule D4), so these are listed so their pages are reachable, never
 * counted as implemented. Until then a fold under the map's box, which
 * read as more of the same list. The map's tabs, order and search stop
 * at its heading: one fixed order (`euRestatingRows`), five rows and ten a
 * press like the page's other lists. The section goes where there is none.
 */
import type { EuActSummary, EuActsResponse } from '#shared/types'
import { risSource, eurLexSource, sourceItemsDe } from '#shared/utils/provenance'
import { EU_MEMBER_STATE_NAME_DE, EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { levelBackDe } from '#shared/utils/levelPaths'
import { EU_BUERGERINITIATIVEN_HREF, EU_FENSTER_HREF } from '~/utils/wege'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { matchesQuery } from '#shared/utils/textMatch'
import { countLabelDe, todayIso } from '#shared/utils/format'
import { listBoxStatusOf } from '~/utils/listState'
import { EU_MAP_HEADING_DE, EU_OVERVIEW_LIST_INITIAL, EU_OVERVIEW_LIST_STEP, EU_ACTS_COLUMN_DE, EU_ACTS_SORT_DE, deadlineDirection, deadlineOrderDe, euActOwnDirection, deadlineReverseOrderDe, deadlineTabOf, euActHaystack, euActsRows, EU_RESTATING_DE, euRestatingRows, incompleteNotesDe, type EuActSort, type EuDeadlineTab } from '~/utils/euKarte'

/* The lede: one sentence on what the page holds (16.11.2026; since
 * 10.12.2026 without the Commission's windows, which stand on `/eu/vorhaben`). What
 * each list shows, its own lede says. */
const LEDE = `Welche Richtlinien ${EU_MEMBER_STATE_NAME_DE} umzusetzen hat und welches EU-Recht Entwürfe des Bundes und der Länder umsetzen.`

usePageSeo({
  title: EU_PAGE_TITLE_DE,
  description: `Welche Richtlinien ${EU_MEMBER_STATE_NAME_DE} umzusetzen hat – und welche Entwürfe des Bundes und der Länder EU-Recht umsetzen.`,
})

const BACK = levelBackDe('eu')

/* OLD LINKS TO THE TWO LISTS THAT LEFT (10.12.2026). Until that day the
 * Commission's windows and the Citizens' Initiatives were sections of this
 * page, `#eu-fenster` and `#eu-buergerinitiativen`, and links with those
 * fragments are out in the wild. A fragment never reaches the server, so
 * no 301 can catch it: the page sends such a link on to the list's own
 * page once it has mounted, replacing the entry, so „Zurück" does not land
 * here again. */
const MOVED_SECTIONS: Readonly<Record<string, string>> = {
  '#eu-fenster': EU_FENSTER_HREF,
  '#eu-buergerinitiativen': EU_BUERGERINITIATIVEN_HREF,
}
const route = useRoute()
onMounted(() => {
  const to = MOVED_SECTIONS[route.hash]
  if (to) void navigateTo(to, { replace: true })
})

const { data, status, error, refresh } = useFetch<EuActsResponse>('/api/eu-recht', { lazy: true })

/* The second list of the page, from the drafts' side; the first is the
 * directives' (`EuUmsetzungList`). */
const MAP_LOADING = 'Rechtsakte werden geladen …'
/* The frame stands at once (a list shows its frame while loading): loading and failure in the rows' place (`ListBoxState`). */
const listState = computed(() => listBoxStatusOf({ status: status.value, error: error.value, hasData: !!data.value }, MAP_LOADING))

const allRows = computed(() => (data.value ? euActsRows(data.value) : []))
const incomplete = computed(() => (data.value ? incompleteNotesDe(data.value.incomplete) : []))

/* The search narrows the set the tabs divide. */
/* Seeded by a link's `?q=` (`useArrivalQuery`), as every list on the page. */
const seeded = useArrivalQuery()
const q = ref(seeded)
const query = computed(() => q.value.trim())
const narrowed = <A extends EuActSummary>(acts: readonly A[]): A[] =>
  acts.filter((a) => !query.value || matchesQuery(euActHaystack(a), query.value))
const actsLeft = computed(() => (data.value ? narrowed(data.value.acts) : []))

/* The tabs, on the main list's acts, and the order; a tab opens in its own order. */
const today = todayIso()
/* The tab a seeded search opens on (17.11.2026), as `EuUmsetzungList`:
 * „Frist läuft", unless only „Abgelaufen" holds a hit; derived, so server
 * and hydration agree, and the reader's own choice wins. „Ohne Frist" is
 * never opened this way — its order differs (below) — and a hit only there
 * is named by the notice (`hitsElsewhere`). */
const tabChosen = ref<EuDeadlineTab | null>(null)
const seededTab = computed<EuDeadlineTab>(() => {
  if (!seeded) return 'laufend'
  const has = (t: EuDeadlineTab) => actsLeft.value.some((a) => deadlineTabOf(a, today) === t)
  return !has('laufend') && has('abgelaufen') ? 'abgelaufen' : 'laufend'
})
const tab = computed<EuDeadlineTab>({ get: () => tabChosen.value ?? seededTab.value, set: (t) => { tabChosen.value = t } })
const sortChoice = ref<EuActSort>('frist')
const reversed = ref(false)
const { choose: chooseSort, selectValue: sortSelect } = useReversibleSort(sortChoice, reversed)
/* „Ohne Frist" has no dates: a deadline order becomes the names there, and
 * comes back on leaving — a name order chosen there stays. */
let forcedToName = false
watch(tab, (next) => {
  if (next === 'ohne' && sortChoice.value === 'frist') {
    sortChoice.value = 'name'
    reversed.value = false
    forcedToName = true
  } else if (next !== 'ohne' && forcedToName) {
    if (sortChoice.value === 'name' && !reversed.value) sortChoice.value = 'frist'
    forcedToName = false
  }
})
const sort = computed<EuActSort>(() => sortChoice.value)
const direction = computed<'auf' | 'ab'>(() => {
  const own = euActOwnDirection(sort.value, tab.value)
  return reversed.value ? (own === 'auf' ? 'ab' : 'auf') : own
})
/* The drafts' ties: the tab's own deadline order, whichever way the drafts are turned. */
const tieDirection = computed(() => deadlineDirection(tab.value))
const sortOptions = computed(() => [
  ...(tab.value === 'ohne'
    ? []
    : [
        { value: 'frist', label: EU_ACTS_SORT_DE.options.deadline[tab.value][0] },
        { value: reversedOption('frist'), label: EU_ACTS_SORT_DE.options.deadline[tab.value][1] },
      ]),
  { value: 'entwuerfe', label: EU_ACTS_SORT_DE.options.drafts[0] },
  { value: reversedOption('entwuerfe'), label: EU_ACTS_SORT_DE.options.drafts[1] },
  { value: 'name', label: EU_ACTS_SORT_DE.options.name[0] },
  { value: reversedOption('name'), label: EU_ACTS_SORT_DE.options.name[1] },
])
const TAB_LABEL: Record<EuDeadlineTab, string> = { laufend: 'Frist läuft', abgelaufen: 'Abgelaufen', ohne: 'Ohne Frist' }
const TABS = (['laufend', 'abgelaufen', 'ohne'] as const).map((value) => ({ value, label: TAB_LABEL[value] }))
const inTab = <A extends EuActSummary>(acts: readonly A[]): A[] => acts.filter((a) => deadlineTabOf(a, today) === tab.value)
const rows = computed(() => euActsRows({ acts: inTab(actsLeft.value) }, sort.value, direction.value, tieDirection.value))
/* The acts drafts only restate, in their section's own order. */
/* The section's own search (16.11.2026), by the map's word rule
 * (`euActHaystack`): the map's search stops at this section's heading, and
 * the list had none. `restatingAll` decides whether the section stands, so a
 * search without a match keeps the box and its field. */
const qRestating = ref(seeded)
const queryRestating = computed(() => qRestating.value.trim())
const restatingAll = computed(() => data.value?.restatingOnly ?? [])
const restatingRows = computed(() => euRestatingRows({
  restatingOnly: restatingAll.value.filter((a) => !queryRestating.value || matchesQuery(euActHaystack(a), queryRestating.value)),
}, today))

/*
 * Where a search's hits went, when the tab shows none: the tabs carry no
 * counts, so the notice names them.
 */
const hitsElsewhere = computed(() => {
  const tabOf = (acts: readonly EuActSummary[]) => (['laufend', 'abgelaufen', 'ohne'] as const).filter((t) => acts.some((a) => deadlineTabOf(a, today) === t))
  const main = tabOf(actsLeft.value)
  return main.length ? `Treffer unter ${main.map((t) => `„${TAB_LABEL[t]}“`).join(' und ')}.` : null
})

/** Five stand, ten a press, as in the page's other lists (`EU_OVERVIEW_LIST_INITIAL`) — uncut under a query. */
const visible = ref(EU_OVERVIEW_LIST_INITIAL)
const shown = computed(() => (query.value ? rows.value : rows.value.slice(0, visible.value)))
/* Another tab or order is a new first page (`usePagedList`'s rule). */
watch([tab, sortChoice, reversed], () => {
  visible.value = EU_OVERVIEW_LIST_INITIAL
})
/** The acts drafts only restate: five stand, ten a press, as the page's other lists. */
const visibleRestating = ref(EU_OVERVIEW_LIST_INITIAL)
const shownRestating = computed(() => (queryRestating.value ? restatingRows.value : restatingRows.value.slice(0, visibleRestating.value)))

/*
 * The credit line, as under a draft's EU fact (`EntwurfFrame`): what the
 * map read and from whom. The Länder's documents carry no licence claim and
 * are named plainly, between the Bund's and EUR-Lex's, in the order the
 * map reads them.
 */
const [bundItem, eurLexItem] = sourceItemsDe([risSource('Vorblatt'), risSource('Gesetzestext'), eurLexSource('Fristen')])
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <!-- Back to the level's page (10.12.2026), which names this page beside
         the EU's own lists. -->
    <BackLink :to="BACK.to" :label="BACK.label" />
    <!-- A list page, so the list's frame (`/bund/entwuerfe`): its width, and
         the title with its lede in a header. -->
    <header>
      <h1 class="page-title">
        {{ EU_PAGE_TITLE_DE }}
      </h1>
      <p class="mt-2 text-ink-secondary">
        {{ LEDE }}
      </p>
    </header>

    <!-- From the directives' side (step 7 of the EU cycle): what has
         to be transposed, whether or not a draft exists. Its own fetch and
         its own states, so neither list waits for the other. -->
    <EuUmsetzungList />

    <!-- The frame stands while the map loads (16.11.2026, a list shows its
         frame while loading): heading, tabs, the search (disabled),
         the column header (plain) and the credit line at once; the loading
         line, or the request's failure with „Erneut versuchen", where the
         rows will be (`ListBoxState`). The count line comes with the
         answer. A map not built yet, or without an act, keeps its own
         words below instead of the box. -->
    <section v-if="!data || (data.builtAt && allRows.length)" aria-labelledby="eu-akte-heading" class="page-section">
      <h2 id="eu-akte-heading" class="section-heading">{{ EU_MAP_HEADING_DE }}</h2>
      <ListBox class="mt-4">
        <!-- Where the deadline stands, as the box's tabs — the most
             prominent control belongs to the question the page is
             about. -->
        <template #tabs>
          <ListTabs v-model="tab" :options="TABS" group-label="Umsetzungsfrist" />
        </template>
        <template #header>
          <!-- A Land that could not be read or is not, at the head of the
               box — where the list names its unreadable Länder. -->
          <GapNote v-for="note in incomplete" :key="note" :text="note" class="text-sm text-ink-muted" />
          <!-- The search on a line of its own, the whole width, as on
               the drafts' lists. Its placeholder counts the acts. -->
          <UInput
            v-model="q"
            type="search"
            :maxlength="MAX_LIST_QUERY_CHARS"
            icon="i-lucide-search"
            :placeholder="data ? `In ${countLabelDe(data.acts.length, 'Rechtsakt', 'Rechtsakten')} suchen …` : 'Rechtsakte durchsuchen …'"
            aria-label="Rechtsakte durchsuchen"
            :disabled="!data"
            class="w-full"
            :ui="{ base: 'min-h-target' }"
          />
          <!-- The count line, and on a phone the order beside it, as on
               `/entwuerfe`: from `md` the column header orders. -->
          <div v-if="data" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p class="text-sm text-ink-muted" aria-live="polite">
              {{ countLabelDe(rows.length, 'Rechtsakt', 'Rechtsakte') }}
            </p>
            <div class="flex min-w-0 items-center gap-2 md:hidden">
              <label for="eu-sort" class="shrink-0 text-sm text-ink-secondary">{{ EU_ACTS_SORT_DE.label }}</label>
              <TokenSelect id="eu-sort" v-model="sortSelect">
                <TokenOption v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </TokenOption>
              </TokenSelect>
            </div>
          </div>
        </template>
        <!-- The lists' column header (`EntryList`): the labels over
             their columns, the sortable ones as buttons. Under „Ohne
             Frist" the deadline orders nothing — there are no dates. -->
        <ColumnHeader v-if="listState || rows.length" :sortable="!!rows.length" class="gap-4 md:flex">
          <ColumnLabel
            :label="EU_ACTS_COLUMN_DE.act"
            :sort="rows.length ? { order: EU_ACTS_SORT_DE.order.name[0], reverseOrder: EU_ACTS_SORT_DE.order.name[1], active: sort === 'name', reversed } : null"
            class="min-w-0 flex-1"
            @choose="chooseSort('name')"
          />
          <ColumnLabel
            :label="EU_ACTS_COLUMN_DE.drafts"
            :sort="rows.length ? { order: EU_ACTS_SORT_DE.order.drafts[0], reverseOrder: EU_ACTS_SORT_DE.order.drafts[1], active: sort === 'entwuerfe', reversed } : null"
            align="end"
            class="entry-col-count flex justify-end whitespace-nowrap"
            @choose="chooseSort('entwuerfe')"
          />
          <ColumnLabel
            :label="EU_ACTS_COLUMN_DE.deadline"
            :sort="rows.length && tab !== 'ohne' ? { order: deadlineOrderDe(tab), reverseOrder: deadlineReverseOrderDe(tab), active: sort === 'frist', reversed } : null"
            align="end"
            class="entry-col-state flex justify-end"
            @choose="chooseSort('frist')"
          />
        </ColumnHeader>
        <ListBoxState :state="listState" @retry="refresh()">
          <!-- Inside the sheet, as a list box's notice: a card in the
               sheet would be a box in a box (`ListBoxNotice`). A search
               that found nothing in this tab says so, and where its hits
               are (`hitsElsewhere`); an empty tab keeps its own words. -->
          <ListBoxNotice
            v-if="!rows.length && query"
            :title="`Unter „${TAB_LABEL[tab]}“ passt kein Rechtsakt zu „${query}“.`"
            :description="hitsElsewhere ?? undefined"
          >
            <template #action>
              <button type="button" class="link-inline text-sm" @click="q = ''">
                Suche löschen
              </button>
            </template>
          </ListBoxNotice>
          <ListBoxNotice
            v-else-if="!rows.length"
            :title="`Kein Rechtsakt unter „${TAB_LABEL[tab]}“.`"
          />
          <ul v-else role="list" class="divide-y divide-hairline">
            <EuActRow v-for="row in shown" :key="row.key" :row="row" />
          </ul>
        </ListBoxState>
        <ListMore
          v-if="!query && rows.length"
          :visible="visible"
          :total="rows.length"
          :initial="EU_OVERVIEW_LIST_INITIAL"
          :step="EU_OVERVIEW_LIST_STEP"
          @more="visible += EU_OVERVIEW_LIST_STEP"
          @all="visible = rows.length"
        />
      </ListBox>
      <SectionCredits :sources="[]" :marked="false">
        <span>Quellen:</span>
        <span>{{ bundItem }}</span>
        <span>Dokumente der Länder</span>
        <span>{{ eurLexItem }}</span>
        <template #method>
          <MethodEuRecht />
        </template>
      </SectionCredits>
    </section>
    <template v-else-if="!data.builtAt">
      <EmptyState
        class="mt-10"
        title="Die Karte ist noch nicht gebaut."
        description="Sobald der Monitor die Entwürfe dieser Gesetzgebungsperiode einmal gelesen hat, stehen hier die Rechtsakte, die sie umsetzen."
      />
    </template>
    <template v-else>
      <!-- Without a list, the caveat stands above the empty state; with
           one, in its head, as on `/entwuerfe`. -->
      <h2 v-if="!allRows.length" class="section-heading page-section">{{ EU_MAP_HEADING_DE }}</h2>
      <div v-if="incomplete.length && !allRows.length" class="mt-6 text-sm text-ink-muted">
        <GapNote v-for="note in incomplete" :key="note" :text="note" />
      </div>
      <EmptyState
        v-if="!allRows.length"
        class="mt-6"
        title="Kein Entwurf dieser Periode setzt einen Rechtsakt um, den der Monitor kennt."
      />
    </template>

    <!-- The acts drafts only restate (D4), a section of its own
         (16.11.2026): the map's tabs, order and search stop at its
         heading. -->
    <section v-if="restatingAll.length" aria-labelledby="eu-wiederholt-heading" class="page-section">
      <h2 id="eu-wiederholt-heading" class="section-heading">{{ EU_RESTATING_DE.heading }}</h2>
      <p class="mt-2 text-ink-secondary">
        {{ EU_RESTATING_DE.lede }}
      </p>
      <ListBox class="mt-4">
        <template #header>
          <UInput
            v-model="qRestating"
            type="search"
            :maxlength="MAX_LIST_QUERY_CHARS"
            icon="i-lucide-search"
            :placeholder="`In ${countLabelDe(restatingAll.length, 'Rechtsakt', 'Rechtsakten')} suchen …`"
            :aria-label="EU_RESTATING_DE.search"
            class="w-full"
            :ui="{ base: 'min-h-target' }"
          />
        </template>
        <ColumnHeader v-if="restatingRows.length" class="gap-4 md:flex">
          <ColumnLabel :label="EU_ACTS_COLUMN_DE.act" class="min-w-0 flex-1" />
          <ColumnLabel :label="EU_ACTS_COLUMN_DE.restating" align="end" class="entry-col-count flex justify-end whitespace-nowrap" />
          <ColumnLabel :label="EU_ACTS_COLUMN_DE.deadline" align="end" class="entry-col-state flex justify-end" />
        </ColumnHeader>
        <ListBoxNotice v-if="!restatingRows.length" :title="EU_RESTATING_DE.noMatch(queryRestating)">
          <template #action>
            <button type="button" class="link-inline text-sm" @click="qRestating = ''">
              {{ EU_RESTATING_DE.clear }}
            </button>
          </template>
        </ListBoxNotice>
        <ul v-else role="list" class="divide-y divide-hairline">
          <EuActRow v-for="row in shownRestating" :key="row.key" :row="row" />
        </ul>
        <ListMore
          v-if="!queryRestating && restatingRows.length"
          :visible="visibleRestating"
          :total="restatingRows.length"
          :initial="EU_OVERVIEW_LIST_INITIAL"
          :step="EU_OVERVIEW_LIST_STEP"
          @more="visibleRestating += EU_OVERVIEW_LIST_STEP"
          @all="visibleRestating = restatingRows.length"
        />
      </ListBox>
      <SectionCredits :sources="[]" :marked="false">
        <span>Quellen:</span>
        <span>{{ bundItem }}</span>
        <span>Dokumente der Länder</span>
        <span>{{ eurLexItem }}</span>
      </SectionCredits>
    </section>
  </div>
</template>
