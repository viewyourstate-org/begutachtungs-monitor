<script setup lang="ts">
/**
 * Why no Erläuterungen are printed, as a row of a frame (12.12.2026): the gap
 * is the value of the row „Erläuterungen", and the document the monitor
 * looked in follows, so a reader can read what the monitor could not. Until
 * then the sentence and a bare link under it stood alone in the section,
 * the link labelled with the document's whole title — on Tirol's drafts the
 * page's own title again, with „(Erläuterungen)" behind it right under
 * „keine Erläuterungen". The Ministerium's section (`ExplanationsSection`)
 * and the Land's (`LandExplanationsSection`) share it.
 */
import type { Fact } from '~/components/ui/FactList.vue'

defineProps<{
  /** The finished gap sentence (`unavailableReason`). */
  reason: string
  /** The document looked in; `draft`: it is the draft itself, named „Entwurf". */
  document: { label: string; url: string; draft?: true } | null
}>()

/* Its words, apart from the markup. */
const DE = { title: 'Erläuterungen', inDraft: 'Gesucht im', draft: 'Entwurf', inDocument: 'Gesucht im Dokument' } as const
const ROW: Fact[] = [{ key: 'erlaeuterungen', title: DE.title }]
</script>

<template>
  <FactList :facts="ROW">
    <template #value-erlaeuterungen>
      <GapNote :text="reason" />
      <!-- The document under a gap note stays `link-quiet` (docs/decisions/ui.md). -->
      <p v-if="document" class="mt-1 text-ink-secondary">
        <template v-if="document.draft">
          {{ DE.inDraft }} <ExternalLink :href="document.url" class="link-quiet">{{ DE.draft }}</ExternalLink>
        </template>
        <template v-else>
          {{ DE.inDocument }} <ExternalLink :href="document.url" class="link-quiet">{{ document.label }}</ExternalLink>
        </template>
      </p>
    </template>
  </FactList>
</template>
