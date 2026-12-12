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

const ROW: Fact[] = [{ key: 'erlaeuterungen', title: 'Erläuterungen' }]
</script>

<template>
  <FactList :facts="ROW">
    <template #value-erlaeuterungen>
      <GapNote :text="reason" />
      <p v-if="document" class="mt-1 text-ink-secondary">
        <template v-if="document.draft">
          Gesucht im <ExternalLink :href="document.url" class="link-inline">Entwurf</ExternalLink>
        </template>
        <template v-else>
          im Dokument <ExternalLink :href="document.url" class="link-inline">{{ document.label }}</ExternalLink>
        </template>
      </p>
    </template>
  </FactList>
</template>
