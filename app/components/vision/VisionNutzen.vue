<script setup lang="ts">
/** „Wem eine gemeinsame Datenstruktur nützt": who gains what, in three groups, each row with the fact it rests on in a second paragraph. */
import { VISION_NUTZEN_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <template v-for="(g, i) in DE.gruppen" :key="g.heading">
      <h3 class="text-lg font-semibold text-ink" :class="i ? 'mt-8' : 'mt-6'">{{ g.heading }}</h3>
      <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <div v-for="z in g.zeilen" :key="z.wer" class="grid gap-x-8 gap-y-1 px-5 py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <dt class="font-semibold text-ink">{{ z.wer }}</dt>
          <dd class="leading-relaxed">
            <p class="text-ink">{{ z.text }}</p>
            <p class="mt-1 text-sm text-ink-secondary">{{ z.dazu }}</p>
          </dd>
        </div>
      </dl>
    </template>
  </div>
</template>
