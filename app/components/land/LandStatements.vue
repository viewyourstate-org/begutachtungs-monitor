<script setup lang="ts">
import type { LandStatement } from '#shared/types'
import ListBox from '~/components/ui/ListBox.vue'
import type { Fact } from '~/components/ui/FactList.vue'
import { LAND_GAP_ROWS_DE } from '~/utils/landDraftFacts'
import {
  type StatementFilter,
  availableStatementFilters,
  STATEMENT_PAGE_SIZE,
} from '~/utils/statementRows'

/**
 * A Land's published Stellungnahmen, in the sheet the Ministerialentwurf's
 * have (22.10.2026): a statements table is something to operate, so it is
 * the white card, with the same rows
 * (`StatementRow`) and columns. Until then it was a bare list ruled by
 * full-width hairlines — rejected, because such lines
 * read as slices of the page and echo its section dividers.
 *
 * The panel's tabs and pager since 23.10.2026: Organisationen,
 * Privatpersonen and Alle by the panel's own rule (`availableStatementFilters`),
 * ten rows a page (`STATEMENT_PAGE_SIZE`) — Tirol's TGADG carries 16, and a
 * Land's list was the one list of Stellungnahmen on the site that showed all
 * at once. Still no search and no sort: a Land counts no Zustimmungen to
 * sort by, so that column is not drawn either.
 *
 * Names only of organisations (`classifySubmitter`); a Land publishes a
 * private person's file only with consent, and the row then stands without
 * the name — as „Ohne Namen", the panel's word for a row the classifier
 * does not name. Where the file has no address, or one that could say the
 * name, the row leads to the Land's page and says so (`landStatement`).
 */
const props = defineProps<{
  /** Null when the Land's page could not be read. */
  statements: LandStatement[] | null
  /** The Land's own page of them. */
  statementsUrl: string | null
  /**
   * Why there are none to show although the Land may publish some, where
   * the monitor does not read them (`LandDraftDetail.statementsGap`):
   * said instead of „keine veröffentlicht", which would be untrue.
   */
  statementsGap?: string | null
  /** Where the Land publishes them, as a row of a frame (`LandDraftDetail.statementsElsewhere`), in place of `statementsGap`. */
  statementsElsewhere?: { before: string; label: string; href: string; after: string } | null
  /** How many files of the Land bundle Stellungnahmen (`LandDraftDetail.statementBundles`): a row, never counted among them. */
  statementBundles: number
  /** The Begutachtung still runs: „noch keine" rather than „keine". */
  active: boolean
  /** The Land's rule for publishing, where it states one. */
  publicationNote: string | null
  landName: string
}>()

/* Organisations first, by date as the Land lists them; the files without a
   name after them. */
const rows = computed(() => {
  const all = props.statements ?? []
  const row = (s: LandStatement) => ({ key: s.url, label: s.name ?? 'Ohne Namen', submitter: s.name, date: s.date ?? null, file: { href: s.url, onPage: s.onPage } })
  return [...all.filter((s) => s.name).map(row), ...all.filter((s) => !s.name).map(row)]
})

const filterLabels: Record<StatementFilter, string> = {
  organisations: 'Organisationen',
  persons: 'Ohne Namen',
  nonpublic: 'Nicht öffentlich',
  all: 'Alle',
}
const counts = computed(() => {
  const organisations = rows.value.filter((r) => r.submitter).length
  return { organisations, privatePersons: rows.value.length - organisations, nonPublic: 0 }
})
const filterOptions = computed(() =>
  availableStatementFilters(counts.value).map((value) => ({
    value,
    label: filterLabels[value],
    count: value === 'organisations' ? counts.value.organisations : value === 'persons' ? counts.value.privatePersons : rows.value.length,
  })),
)
/* The first segment the draft has, as the panel lands; and back to it when
   the router reuses this component for a draft without that segment. */
const filter = ref<StatementFilter>(filterOptions.value[0]?.value ?? 'organisations')
watch(filterOptions, (options) => {
  if (!options.some((o) => o.value === filter.value)) filter.value = options[0]?.value ?? 'organisations'
})

const filtered = computed(() => {
  if (filter.value === 'organisations') return rows.value.filter((r) => r.submitter)
  if (filter.value === 'persons') return rows.value.filter((r) => !r.submitter)
  return rows.value
})
const { visible, shown, more, all: showAll } = usePagedList(filtered, STATEMENT_PAGE_SIZE, [filter])

const ELSEWHERE_ROW: Fact[] = [{ key: 'veroeffentlicht', title: 'Veröffentlichung' }]

/* What the subsection shows, decided once: the row of where they stand or
   why none are shown, the Land's page that did not answer, or the list. */
type StatementsShown =
  | { kind: 'elsewhere'; at: NonNullable<typeof props.statementsElsewhere> }
  | { kind: 'gap'; text: string }
  | { kind: 'notPublished' }
  | { kind: 'unavailable'; url: string }
  | { kind: 'list'; statements: LandStatement[] }
const shownAs = computed<StatementsShown>(() => {
  if (props.statementsElsewhere) return { kind: 'elsewhere', at: props.statementsElsewhere }
  if (props.statementsGap) return { kind: 'gap', text: props.statementsGap }
  if (props.statements === null) return props.statementsUrl ? { kind: 'unavailable', url: props.statementsUrl } : { kind: 'notPublished' }
  return { kind: 'list', statements: props.statements }
})
</script>

<template>
  <PageSubsection heading="Stellungnahmen">
    <!-- Where they stand, as a row: at a place the Land names, with the
         link (08.12.2026, maintainer; `docs/decisions/ui.md`), or the gap
         that says why none are shown (12.12.2026: until then a sentence
         alone under the heading). -->
    <FactList v-if="shownAs.kind === 'elsewhere' || shownAs.kind === 'gap' || shownAs.kind === 'notPublished'" :facts="ELSEWHERE_ROW">
      <template #value-veroeffentlicht>
        <p v-if="shownAs.kind === 'elsewhere'">{{ shownAs.at.before }}<ExternalLink :href="shownAs.at.href" class="link-inline">{{ shownAs.at.label }}</ExternalLink>{{ shownAs.at.after }}</p>
        <GapNote v-else-if="shownAs.kind === 'gap'" :text="shownAs.text" />
        <GapNote v-else kind="notPublished" :text="LAND_GAP_ROWS_DE.statementsNotPublished" />
      </template>
    </FactList>
    <!-- The Land's page could not be read just now: the list's own state,
         in the list's place, as for any list that did not load. -->
    <GapNote v-else-if="shownAs.kind === 'unavailable'" kind="unavailable" class="text-sm text-ink-secondary">
      die Stellungnahmen –
      <ExternalLink :href="shownAs.url" class="link-inline font-medium">beim Land nachsehen</ExternalLink>.
    </GapNote>
    <!-- On the list's own sheet (16.11.2026), as the Bund's empty states
         (`RvStatements`): the card that would hold the rows holds the
         sentence, and the Land's publication rule under it. -->
    <!-- Files that bundle Stellungnahmen (Steiermark, 14.12.2026) are never opened and so never
         counted: alone, they take the rows' place instead of „keine veröffentlicht"; beside
         listed ones, the box's head (`docs/decisions/ui.md`, „Where a list says what it lacks"). -->
    <ListBox v-else-if="!shownAs.statements.length && !statementBundles">
      <ListBoxNotice
        :title="active ? 'Bisher keine veröffentlicht' : 'Das Land hat zu diesem Entwurf keine Stellungnahmen veröffentlicht'"
        :description="publicationNote ?? undefined"
      />
    </ListBox>
    <template v-else>
      <ListBox v-if="!shownAs.statements.length">
        <ListBoxNotice :title="LAND_GAP_ROWS_DE.bundlesAlone(statementBundles)" :description="LAND_GAP_ROWS_DE.bundlesAloneWhy" />
      </ListBox>
      <!-- No text above the sheet: the tabs carry the counts, and the Land's
           publication rule only explains an empty list (23.10.2026). -->
      <ListBox v-else class="@container/list mt-4">
        <template #tabs>
          <ListTabs
            v-model="filter"
            :options="filterOptions"
            group-label="Stellungnahmen nach Einbringer:in filtern"
            collapse
          />
        </template>
        <template v-if="statementBundles" #header>
          <GapNote kind="outOfScope" :text="LAND_GAP_ROWS_DE.bundlesBeside(statementBundles)" class="text-sm text-ink-muted" />
        </template>
        <StatementColumnHeader :sortable="false" :sort="'date'" :endorsements="false" />
        <ul class="divide-y divide-hairline">
          <StatementRow
            v-for="row in shown"
            :key="row.key"
            :date="row.date"
            :label="row.label"
            :submitter="row.submitter"
            :file="row.file"
          />
        </ul>
        <ListMore
          :visible="visible"
          :total="filtered.length"
          :step="STATEMENT_PAGE_SIZE"
          @more="more()"
          @all="showAll(filtered.length)"
        />
      </ListBox>
      <SectionCredits :sources="[]" :marked="false">
        <span>Quelle: Land {{ landName }}</span>
        <!-- Not above the sheet (23.10.2026), but said: the list is what the
             Land published, not what it received (24.10.2026). -->
        <span :title="publicationNote ?? undefined">Nur, was das Land veröffentlicht – eingelangt sein können mehr</span>
        <NuxtLink to="/datenschutz#names" class="link-muted">Warum ohne Namen</NuxtLink>
        <ExternalLink v-if="statementsUrl" :href="statementsUrl" class="link-muted">Alle beim Land ansehen</ExternalLink>
      </SectionCredits>
    </template>
  </PageSubsection>
</template>
