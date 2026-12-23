<script setup lang="ts">
/**
 * „Fragen und Einwände" on `/vision` (24.12.2026): each worry a row with
 * its question and the answer in a line, so the list can be read without a
 * click; opened, what the answer rests on. Rows of a sheet that open in
 * place, as the rows of the page's figures do, with the same chevron.
 *
 * Native <details>: it works without JavaScript, and the browser's
 * find-in-page opens it.
 */
import { VISION_EINWAENDE_DE as DE } from '~/utils/visionZiel'
</script>

<template>
  <div class="mt-6 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
    <details v-for="e in DE.liste" :key="e.frage" class="group/einwand">
      <summary class="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)] gap-x-2 px-5 py-3.5 focus-ring-off hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <UIcon name="i-lucide-chevron-down" class="mt-1 size-4 shrink-0 text-ink-muted transition-transform group-open/einwand:rotate-180" aria-hidden="true" />
        <span>
          <span class="block font-semibold text-ink">{{ e.frage }}</span>
          <span class="mt-0.5 block leading-relaxed text-ink-secondary">{{ e.kurz }}</span>
        </span>
      </summary>
      <div class="space-y-2 border-t border-hairline bg-page py-4 pr-5 pl-11 text-sm leading-relaxed text-ink-secondary">
        <p v-for="m in e.mehr" :key="m"><VisionText :text="m" /></p>
      </div>
    </details>
  </div>
</template>
