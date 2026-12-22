<script setup lang="ts">
import type { RvStatementsResponse } from '#shared/types'
import { statementsUnavailableDe, type StatementsItem } from '~/utils/statementsItem'

/**
 * The Stellungnahmen filed on a Vorlage, an Antrag or a motion at the
 * Nationalrat (22.12.2026): one block for the item's page
 * (`ItemOwnBlocks`) and for an Antrag that is one draft on the draft's
 * page (its `sole` blocks), which each drew it themselves until then.
 *
 * Client-side data: the block appears once it is there and says nothing
 * while it is not, since an empty heading would read as „none". A failed
 * request is said in the item's words (`statementsUnavailableDe`), never
 * left empty (CLAUDE.md, „Say what cannot be shown"); the heading and the
 * gap take their noun from one table (`STATEMENTS_NOUN_DE`).
 *
 * `#stellungnahmen` is the anchor the item's page gave it; on a draft's
 * page an Antrag's `…/antrag/<nr>#stellungnahmen` arrives here through the
 * redirect, the browser keeping the anchor, and that page has no other
 * block of the id. The id stands on the gap sentence as well, so the link
 * lands on what stands in the list's place.
 */
defineProps<{
  statements: RvStatementsResponse | null | undefined
  filingOpen: boolean
  /** Whose Stellungnahmen (`RvStatements`). */
  item: Extract<StatementsItem, 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag'>
  /** The request for them failed. */
  failed: boolean
}>()
</script>

<template>
  <div v-if="statements || failed" id="stellungnahmen" class="scroll-mt-6">
    <RvStatements v-if="statements" :data="statements" :filing-open="filingOpen" :item="item" />
    <GapNote v-else :text="statementsUnavailableDe(item)" class="text-sm" />
  </div>
</template>
