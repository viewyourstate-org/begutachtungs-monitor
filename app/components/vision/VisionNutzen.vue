<script setup lang="ts">
/**
 * „Eine gemeinsame Datenstruktur nützt allen": the picture (`VisionAufbau`),
 * a sentence that everyone keeps deciding for themselves, then who gains
 * what, the two sides of „Warum es mühsam ist" beside each other in one
 * sheet, so trouble and gain answer each other. A name and a sentence each;
 * until 24.12.2026 ten rows of three columns.
 */
import { VISION_NUTZEN_DE as DE } from '~/utils/visionZiel'
</script>

<template>
  <div>
    <VisionAufbau />
    <p class="mt-5 leading-relaxed text-ink-secondary">{{ DE.selbst }}</p>
    <div class="mt-6 grid divide-y divide-hairline rounded-xl border border-hairline bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0">
      <section v-for="g in DE.gruppen" :key="g.heading" class="px-5 pt-4 pb-5">
        <h3 class="text-lg font-semibold text-ink">{{ g.heading }}</h3>
        <dl class="mt-3 space-y-3.5">
          <div v-for="z in g.zeilen" :key="z.wer">
            <dt class="font-semibold text-ink">{{ z.wer }}</dt>
            <dd class="leading-relaxed text-ink-secondary">{{ z.text }}</dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>
