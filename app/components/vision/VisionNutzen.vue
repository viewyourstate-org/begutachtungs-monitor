<script setup lang="ts">
/**
 * „Wem eine gemeinsame Datenstruktur nützt": who gains what, in three
 * groups. On the page's ground, not in sheets: this is text to read, and
 * three sheets of it in a row made a grey wall. From `lg` the fact a line
 * rests on stands in a column of its own, so the gains read down the middle.
 * A line has none where „Warum es mühsam ist" has already told it.
 */
import { VISION_NUTZEN_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <template v-for="(g, i) in DE.gruppen" :key="g.heading">
      <h3 class="text-lg font-semibold text-ink" :class="i ? 'mt-10' : 'mt-6'">{{ g.heading }}</h3>
      <dl class="mt-3 border-t border-hairline-on-frame">
        <div v-for="z in g.zeilen" :key="z.wer" class="grid gap-x-8 gap-y-1.5 border-b border-hairline py-4 sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[11rem_minmax(0,1fr)_17rem]">
          <dt class="font-semibold text-ink">{{ z.wer }}</dt>
          <dd class="leading-relaxed text-ink">{{ z.text }}</dd>
          <dd v-if="'dazu' in z" class="text-sm leading-relaxed text-ink-secondary sm:col-start-2 lg:col-start-3">{{ z.dazu }}</dd>
        </div>
      </dl>
    </template>
  </div>
</template>
