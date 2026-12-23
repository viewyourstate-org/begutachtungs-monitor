<script setup lang="ts">
/**
 * „Der Weg dorthin hat schon begonnen": the decisions that lead the same
 * way as stations on a line, oldest first, in the look of „Zwei Wege"
 * (`VisionStation`), so the page ends with the picture it began with. The
 * last stretch is dashed and its mark grey: nobody has decided it yet, and
 * the lead says so.
 */
import { VISION_BEGONNEN_DE as DE } from '~/utils/visionZiel'
import { WEG_MARK_CLASS } from '~/utils/wegeMarks'
</script>

<template>
  <ol role="list" class="mt-6 rounded-xl border border-hairline bg-surface px-5 pt-5 pb-5">
    <li v-for="(b, i) in DE.liste" :key="b.name" class="relative grid grid-cols-[0.875rem_minmax(0,1fr)] gap-x-3 pb-5 sm:grid-cols-[0.875rem_3rem_minmax(0,1fr)] lg:grid-cols-[0.875rem_3rem_minmax(0,1fr)_15rem]">
      <span class="absolute top-3 -bottom-3 left-1.5 border-l-2 border-ink" :class="i === DE.liste.length - 1 && 'border-dashed'" aria-hidden="true" />
      <span class="relative flex h-6 items-center justify-center" aria-hidden="true"><span class="ring-3 ring-surface" :class="WEG_MARK_CLASS.durch" /></span>
      <p class="font-heading text-lg leading-6 font-semibold text-ink tabular-nums">{{ b.jahr }}</p>
      <div class="col-start-2 sm:col-start-3">
        <h3 class="font-medium text-ink">{{ b.name }}</h3>
        <p class="text-sm leading-relaxed text-ink-secondary">{{ b.text }}</p>
      </div>
      <p class="col-start-2 text-sm leading-relaxed text-ink-secondary sm:col-start-3 lg:col-start-4 lg:pt-0.5">{{ b.gilt }}</p>
    </li>
    <li class="relative grid grid-cols-[0.875rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[0.875rem_3rem_minmax(0,1fr)]">
      <span class="relative flex h-6 items-center justify-center" aria-hidden="true"><span class="ring-3 ring-surface" :class="WEG_MARK_CLASS.teils" /></span>
      <div class="sm:col-start-3">
        <h3 class="font-medium text-ink">{{ DE.ziel.name }}</h3>
        <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.ziel.text }}</p>
      </div>
    </li>
  </ol>
</template>
