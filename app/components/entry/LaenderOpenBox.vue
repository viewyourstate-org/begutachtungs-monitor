<script setup lang="ts">
/**
 * The box of the Länder's open drafts (11.12.2026, out of `/laender`): on
 * `/laender` under „Entwürfe" with the three that end next. It stood on
 * the homepage too, with the first, until the homepage's tiles that day.
 * The caller cuts the rows (`draftRows`, `compareRowsByFrist`).
 *
 * The rows are the list's own (`EntryList`), with no column
 * „Stellungnahmen", as on every list of the Länder (`listSortKeys`). The
 * loading line stands in the rows' place; where no Land is left to say
 * „keine offen" of, the failure does (`laenderOpenBoxWithoutRows`). Which
 * Länder are not held in full and which could not be read is said by the
 * caller, once (under the choice „Land" on `/laender`, in the tile's notes
 * on the homepage), and not repeated here; the words for none are true for
 * what was read.
 */
import { LAND_CODES } from '#shared/utils/laender'
import type { HalfState } from '~/utils/draftFilters'
import type { EntryView } from '~/utils/entryView'
import { LAENDER_BLOCKS_DE, laenderOpenBoxWithoutRows } from '~/utils/levelPages'
import type { ListBoxStatus } from '~/utils/listState'

const props = defineProps<{
  /** The rows shown, cut by the caller. */
  entries: EntryView[]
  /** Where the answer of `/api/laender` stands. */
  state: HalfState
  /** How many Länder could not be read, once the answer is there. */
  unreadable: number
  /** How many Länder name running entries without the Landtag's number, which have no row (23.12.2026). */
  uncounted: number
  /** The request is asked again just now (`LaenderFailedNote`). */
  retrying: boolean
  /** One below the heading the box stands under. */
  headingLevel: 3 | 4 | 5
}>()

defineEmits<{ retry: [] }>()

const DRAFTS = LAENDER_BLOCKS_DE.drafts

/* What the box says without rows: none open, or the failure. */
const withoutRows = computed(() => laenderOpenBoxWithoutRows(props.unreadable, props.uncounted))
const boxState = computed<ListBoxStatus>(() => {
  if (props.state === 'loading') return { loading: DRAFTS.loading }
  if (props.state === 'ready' && !props.entries.length && 'failed' in withoutRows.value) return withoutRows.value
  return null
})
</script>

<template>
  <EntryList :entries="entries" :state="boxState" :count-column="null" :heading-level="headingLevel" @retry="$emit('retry')">
    <!-- A failed request while earlier rows still stand: in the box's head. -->
    <template v-if="state === 'failed' && entries.length" #header>
      <LaenderFailedNote
        :laender="LAND_CODES"
        :retrying="retrying"
        class="text-sm text-ink-muted"
        @retry="$emit('retry')"
      />
    </template>
    <template #empty>
      <LaenderFailedNote
        v-if="state === 'failed'"
        :laender="LAND_CODES"
        :retrying="retrying"
        class="p-4 text-sm text-ink-muted"
        @retry="$emit('retry')"
      />
      <div v-else-if="'empty' in withoutRows" class="p-4">
        <EmptyState :title="withoutRows.empty" :description="DRAFTS.emptyNext" />
      </div>
    </template>
  </EntryList>
</template>
