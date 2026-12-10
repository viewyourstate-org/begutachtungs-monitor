<script setup lang="ts">
/**
 * The rows of „EU-Recht in Österreich" with their column header
 * (11.12.2026, out of `EuUmsetzungList`): the list and the preview on
 * `/eu` draw the same rows under the same labels — `EuFensterRows`' twin,
 * which says why.
 *
 * `sorting`: the list's order in the column labels, with the tab whose
 * deadline words the labels use; a preview passes none and its labels are
 * plain. „Entwürfe" and „Gemeldet" order nothing (rule D6).
 */
import { EU_UMSETZUNG_DE as DE, EU_UMSETZUNG_SORT_COLUMNS as SORTS, type EuUmsetzungRowView, type EuUmsetzungSort, type EuUmsetzungTab } from '~/utils/euUmsetzung'
import type { ListBoxStatus } from '~/utils/listState'

const props = defineProps<{
  rows: readonly EuUmsetzungRowView[]
  state: ListBoxStatus
  sorting?: { sort: EuUmsetzungSort; reversed: boolean; tab: EuUmsetzungTab } | null
}>()

defineEmits<{ choose: [sort: EuUmsetzungSort]; retry: [] }>()

const loadingNow = computed(() => !!props.state && 'loading' in props.state)
</script>

<template>
  <!-- Two roots, no wrapper: the box's DOM stays what the list drew. -->
  <ColumnHeader v-if="loadingNow || rows.length" :sortable="!!sorting" class="gap-4 md:flex">
    <ColumnLabel
      :label="DE.column.directive"
      :sort="sorting ? { order: DE.order.name[0], reverseOrder: DE.order.name[1], active: sorting.sort === SORTS.directive, reversed: sorting.reversed } : null"
      class="min-w-0 flex-1"
      @choose="$emit('choose', SORTS.directive!)"
    />
    <ColumnLabel :label="DE.column.drafts" align="end" class="entry-col-count flex justify-end whitespace-nowrap" />
    <ColumnLabel :label="DE.column.measures" align="end" class="entry-col-count flex justify-end whitespace-nowrap" />
    <ColumnLabel
      :label="DE.column.deadline"
      :sort="sorting ? { order: DE.order.deadline[sorting.tab][0], reverseOrder: DE.order.deadline[sorting.tab][1], active: sorting.sort === SORTS.deadline, reversed: sorting.reversed } : null"
      align="end"
      class="entry-col-state flex justify-end"
      @choose="$emit('choose', SORTS.deadline!)"
    />
  </ColumnHeader>
  <ListBoxState :state="state" @retry="$emit('retry')">
    <slot v-if="!rows.length" name="empty" />
    <ul v-else role="list" class="divide-y divide-hairline">
      <li v-for="row in rows" :key="row.key">
        <NuxtLink :to="row.path" class="group flex flex-col gap-3 px-4 py-3 hover:bg-hover md:flex-row md:items-center md:gap-4">
          <div class="min-w-0 flex-1">
            <h3 class="font-medium text-ink group-hover:underline group-hover:decoration-2">{{ row.label }}</h3>
            <p v-if="row.subject" class="mt-0.5 text-sm text-ink-secondary">
              {{ row.subject }}
            </p>
            <!-- The card says the observations in words; from `md` the columns carry them. -->
            <p v-for="cell in [row.drafts, row.measures]" :key="cell.said" class="mt-0.5 text-sm text-ink-muted md:hidden">
              {{ cell.said }}
            </p>
          </div>
          <EuCountCell v-for="cell in [row.drafts, row.measures]" :key="cell.said" :cell="cell" />
          <div class="flex md:entry-col-state md:justify-end">
            <EntryState :state="row.state" />
          </div>
        </NuxtLink>
      </li>
    </ul>
  </ListBoxState>
</template>
