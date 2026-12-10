<script setup lang="ts">
/**
 * The rows of „Anliegen an die EU" with their column header (11.12.2026,
 * out of `EuEciList`): the list and the preview on `/eu` draw the same
 * rows under the same labels — `EuFensterRows`' twin, which says why.
 *
 * `sorting`: the list's order in the column labels; a preview passes none
 * and its labels are plain.
 */
import { EU_ECI_LIST_DE as DE, type EuEciRowView, type EuEciSort } from '~/utils/euEciList'
import type { ListBoxStatus } from '~/utils/listState'

const props = defineProps<{
  rows: readonly EuEciRowView[]
  state: ListBoxStatus
  sorting?: { sort: EuEciSort; reversed: boolean } | null
}>()

defineEmits<{ choose: [sort: EuEciSort]; retry: [] }>()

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
    <ColumnLabel
      :label="DE.column.supporters"
      :sort="sorting ? { order: DE.order.supporters[0], reverseOrder: DE.order.supporters[1], active: sorting.sort === 'unterstuetzungen', reversed: sorting.reversed } : null"
      align="end"
      class="entry-col-count flex justify-end whitespace-nowrap"
      @choose="$emit('choose', 'unterstuetzungen')"
    />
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
            <!-- The card says the count in words; from `md` the column carries it. -->
            <p class="mt-0.5 text-sm text-ink-muted md:hidden">
              {{ row.supporters.said }}
            </p>
            <GapNote v-if="row.gap" :text="row.gap" class="mt-0.5 text-sm text-ink-secondary" />
          </div>
          <EuCountCell :cell="row.supporters" />
          <div class="flex md:entry-col-state md:justify-end">
            <EntryState :state="row.state" />
          </div>
        </NuxtLink>
      </li>
    </ul>
  </ListBoxState>
</template>
