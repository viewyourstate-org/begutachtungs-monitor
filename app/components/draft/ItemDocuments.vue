<script setup lang="ts">
import type { DraftDocument } from '#shared/types'

/**
 * A Vorlage's, an Antrag's or a motion's own documents, folded
 * (22.12.2026): one block for the item's page (`ItemOwnBlocks`) and for an
 * Antrag that is one draft on the draft's page (its `sole` blocks), which
 * each drew it themselves until then.
 */
defineProps<{
  documents: DraftDocument[]
  /** „Dokumente (4)", or inside „Im Parlament", whose last fold is
   *  Parliament's versions, the item named: „Dokumente zum Antrag (4)". */
  heading: string
  /** The citation a footnote uses (`itemCiteAsDe`). */
  citeAs: string
  /** Whose documents (`ItemKindCopy.author`). */
  author: string
}>()
</script>

<template>
  <FoldSection v-if="documents.length" :heading="heading">
    <div class="pb-2">
      <DocumentList :documents="documents" :cite-as="citeAs" :author="author" />
    </div>
  </FoldSection>
</template>
