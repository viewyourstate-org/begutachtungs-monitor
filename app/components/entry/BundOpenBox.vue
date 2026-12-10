<script setup lang="ts">
/**
 * The box of the Bund's open drafts (11.12.2026, out of `/bund`): on
 * `/bund` under „Entwürfe des Bundes" with the three that end next, and on
 * the homepage in the Bund's row with the first — one piece, so the
 * homepage looks like the list one click later and the two cannot drift.
 * The caller cuts the rows (`draftRows`, `compareRowsByFrist`).
 *
 * The rows are the list's own (`EntryList` with its column line). Before
 * there are rows, the box says what it says on `/bund` (`bundOpenBoxState`):
 * the Ministerialentwürfe carry the list, so their wait and their failure
 * stand in the rows' place, with „Erneut versuchen" (`retry`, which the
 * caller sends to each half that failed).
 *
 * WHAT THE ROWS DO NOT HOLD stands in the box's head (`docs/decisions/ui.md`,
 * „Where a list says what it lacks"): the RIS half on its way while rows
 * stand, or failed beside Ministerialentwürfe that stand or are on their
 * way. With none of them open the failure takes the rows' place, and
 * where the Ministerialentwürfe failed too the box says that the open
 * drafts cannot be shown, which holds for both.
 */
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { pendingHalvesLine, type HalfState } from '~/utils/draftFilters'
import type { EntryView } from '~/utils/entryView'
import { BUND_BLOCKS_DE, bundOpenBoxState } from '~/utils/levelPages'

const props = defineProps<{
  /** The rows shown, cut by the caller. */
  entries: EntryView[]
  ministerial: HalfState
  ris: HalfState
  /** One below the heading the box stands under. */
  headingLevel: 3 | 4 | 5
}>()

defineEmits<{ retry: [] }>()

const DRAFTS = BUND_BLOCKS_DE.drafts

const state = computed(() => bundOpenBoxState(props.ministerial, props.ris, props.entries.length))
const pendingLine = computed(() => (props.entries.length ? pendingHalvesLine(props.ris === 'loading', null) : null))
const risGapBeside = computed(() => props.ris === 'failed' && (props.entries.length > 0 || props.ministerial === 'loading'))
</script>

<template>
  <EntryList :entries="entries" :state="state" :heading-level="headingLevel" @retry="$emit('retry')">
    <!-- The RIS half failed or on its way: in the box's head, so the
         rows are not read as all that is open. -->
    <template v-if="risGapBeside || pendingLine" #header>
      <GapNote v-if="risGapBeside" kind="unavailable" class="text-sm text-ink-muted">
        {{ DRAFTS.risGap.object }} –
        <NuxtLink :to="DRAFTS.risGap.retry.href" class="link-inline font-medium">{{ DRAFTS.risGap.retry.label }}</NuxtLink>
        oder
        <ExternalLink :href="BUND_ADDRESSES.ris.href" class="link-inline font-medium">{{ DRAFTS.risGap.lookUp }}</ExternalLink>.
      </GapNote>
      <p v-else class="text-sm text-ink-muted">
        {{ pendingLine }}
      </p>
    </template>
    <template #empty>
      <!-- None open, said only when the RIS half is known to be empty too. -->
      <div v-if="ris === 'ready'" class="p-4">
        <EmptyState :title="DRAFTS.empty" :description="DRAFTS.emptyNext" />
      </div>
    </template>
  </EntryList>
</template>
