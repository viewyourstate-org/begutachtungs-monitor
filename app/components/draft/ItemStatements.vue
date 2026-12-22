<script setup lang="ts">
import type { RvStatementsResponse } from '#shared/types'

/**
 * The Stellungnahmen filed on a Vorlage, an Antrag or a motion at the
 * Nationalrat (22.12.2026): one block for the item's page
 * (`ItemOwnBlocks`) and for an Antrag that is one draft on the draft's
 * page (its `sole` blocks), which each drew it themselves until then.
 *
 * Client-side data: the block appears once it is there and says nothing
 * while it is not, since an empty heading would read as „none". A failed
 * request is said (`failedText`), never left empty (CLAUDE.md, „Say what
 * cannot be shown"). Its own heading names the item („Stellungnahmen zum
 * Antrag", `RvStatements`).
 *
 * `#stellungnahmen` is the anchor the item's page gave it; on a draft's
 * page an Antrag's `…/antrag/<nr>#stellungnahmen` arrives here through the
 * redirect, the browser keeping the anchor, and that page has no other
 * block of the id.
 */
defineProps<{
  statements: RvStatementsResponse | null | undefined
  filingOpen: boolean
  /** Whose Stellungnahmen (`RvStatements`). */
  item: 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag'
  /** The gap sentence where the request failed (`statementsUnavailableDe`); null while it has not. */
  failedText: string | null
}>()
</script>

<template>
  <div v-if="statements" id="stellungnahmen" class="scroll-mt-6">
    <RvStatements :data="statements" :filing-open="filingOpen" :item="item" />
  </div>
  <GapNote v-else-if="failedText" :text="failedText" class="text-sm" />
</template>
