<script setup lang="ts">
import type { SoleMotion, RvStatementsResponse } from '#shared/types'
import { ITEM_KIND_DE } from '~/utils/itemKind'
import { STATEMENTS_UNAVAILABLE_DE } from '~/utils/soleMotion'

/**
 * An Initiativantrag that is the draft's one motion (22.12.2026,
 * `MotionRecord.sole`), in the draft's „Im Parlament": its documents and
 * the Stellungnahmen filed on it — the two blocks its own page showed there
 * (`ItemOwnBlocks`), which now leads here. Where the motion enters, after
 * the state and before what Parliament did to it, as on that page.
 *
 * Not its frame of laws (the Antrag's row under „Die Regierungsvorlage"
 * names those beyond the draft), not its comparison (the draft's
 * comparison runs through the Antrag), not a door: Parliament took the
 * Antrag's text into a promulgated law, the only kind of motion the routes
 * match, so its window has closed.
 *
 * No root element, as `ItemOwnBlocks`: the blocks join the section body.
 */
defineProps<{
  motion: SoleMotion
  /** Footnote citation of the Antrag („Antrag 4095/A XXVII. GP", `itemCiteAsDe`). */
  citeAs: string
  /** Client-side, absent until loaded. */
  statements: RvStatementsResponse | null | undefined
  /** The request for them failed: said, never an empty block (`STATEMENTS_UNAVAILABLE_DE`). */
  statementsFailed: boolean
  filingOpen: boolean
}>()

const copy = ITEM_KIND_DE.initiativantrag
</script>

<template>
  <FoldSection v-if="motion.documents.length" :heading="`Dokumente ${copy.zum} (${motion.documents.length})`">
    <div class="pb-2">
      <DocumentList :documents="motion.documents" :cite-as="citeAs" :author="copy.author" />
    </div>
  </FoldSection>
  <!-- The id the Antrag's own page gave it, so `…/antrag/<nr>#stellungnahmen`
       arrives here through the redirect: the browser keeps the anchor, and
       the draft's page has no other block of that id. -->
  <div v-if="statements" id="stellungnahmen" class="scroll-mt-6">
    <RvStatements :data="statements" :filing-open="filingOpen" item="antrag" />
  </div>
  <GapNote v-else-if="statementsFailed" :text="STATEMENTS_UNAVAILABLE_DE" class="text-sm" />
</template>
