<script setup lang="ts">
/**
 * The rows of „Vorhaben der EU" with their column header (11.12.2026, out
 * of `EuFensterList`): the list itself, the preview on `/eu` and the EU's
 * row on the homepage draw the same rows under the same labels, so a
 * preview looks like the list one click later — `EntryList`'s part for
 * the drafts' lists.
 *
 * The header stands over rows and over the loading line that holds their
 * place; the loading line or the failure stands in the rows' place
 * (`ListBoxState`); without rows the caller's `empty` slot. `sorting`:
 * the list's order in the column labels (`useReversibleSort`), passed by
 * the list from two rows on; a preview passes none and its labels are
 * plain.
 */
import { EU_FENSTER_DE as DE, type EuFensterRowView, type EuFensterSort } from '~/utils/euFenster'
import type { ListBoxStatus } from '~/utils/listState'

const props = defineProps<{
  rows: readonly EuFensterRowView[]
  state: ListBoxStatus
  sorting?: { sort: EuFensterSort; reversed: boolean } | null
}>()

defineEmits<{ choose: [sort: EuFensterSort]; retry: [] }>()

const loadingNow = computed(() => !!props.state && 'loading' in props.state)
</script>

<template>
  <!-- Two roots, no wrapper: the box's DOM stays what the list drew. -->
  <ColumnHeader v-if="loadingNow || rows.length" :sortable="!!sorting" class="gap-4 md:flex">
    <ColumnLabel
      :label="DE.column.title"
      :sort="sorting ? { order: DE.order.title[0], reverseOrder: DE.order.title[1], active: sorting.sort === 'titel', reversed: sorting.reversed } : null"
      class="min-w-0 flex-1"
      @choose="$emit('choose', 'titel')"
    />
    <ColumnLabel :label="DE.column.stage" class="w-40 shrink-0" />
    <ColumnLabel :label="DE.column.act" class="w-48 shrink-0" />
    <ColumnLabel
      :label="DE.column.end"
      :sort="sorting ? { order: DE.order.end[0], reverseOrder: DE.order.end[1], active: sorting.sort === 'ende', reversed: sorting.reversed } : null"
      align="end"
      class="entry-col-state flex justify-end"
      @choose="$emit('choose', 'ende')"
    />
  </ColumnHeader>
  <ListBoxState :state="state" @retry="$emit('retry')">
    <slot v-if="!rows.length" name="empty" />
    <ul v-else role="list" class="divide-y divide-hairline">
      <li v-for="row in rows" :key="row.key">
        <NuxtLink
          :to="row.path"
          class="group flex flex-col gap-3 px-4 py-3 hover:bg-hover md:flex-row md:items-center md:gap-4"
        >
          <div class="min-w-0 flex-1">
            <h3 class="font-medium text-ink group-hover:underline group-hover:decoration-2">{{ row.title }}</h3>
            <p v-if="row.titleNote" class="mt-0.5 text-sm text-ink-muted">
              {{ row.titleNote }}
            </p>
            <!-- The card says stage and act in words; from `md` the columns carry them. -->
            <p class="mt-0.5 text-sm text-ink-muted md:hidden">
              {{ DE.said.stage }}: {{ row.stage }}<template v-if="row.act"> ·&nbsp;{{ DE.said.act }}: {{ row.act }}</template>
            </p>
          </div>
          <p class="hidden w-40 shrink-0 text-sm text-ink-secondary md:block">
            <span class="sr-only">{{ DE.said.stage }}: </span>{{ row.stage }}
          </p>
          <p class="hidden w-48 shrink-0 text-sm text-ink-secondary hyphens-auto md:block">
            <template v-if="row.act">
              <span class="sr-only">{{ DE.said.act }}: </span>{{ row.act }}
            </template>
          </p>
          <div class="flex md:entry-col-state md:justify-end">
            <EntryState :state="row.state" />
          </div>
        </NuxtLink>
      </li>
    </ul>
  </ListBoxState>
</template>
