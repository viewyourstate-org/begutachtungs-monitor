<script setup lang="ts">
/**
 * „Warum man den Weg heute nur mühsam verfolgen kann": three findings for
 * who lives with laws and two for who makes them, whose third is the example
 * the part opens with; the groups in the look and the words of „Wem es
 * nützt" (`VisionNutzen`). In each group one sheet with a row per finding
 * (`VisionFund`).
 *
 * Rows, not three cards side by side: the texts differ in length, and as
 * cards the shorter two ended in an empty band of up to 270 px.
 */
import { VISION_WARUM_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <template v-for="(g, i) in DE.gruppen" :key="g.heading">
      <h3 class="text-lg font-semibold text-ink" :class="i ? 'mt-10' : 'mt-6'">{{ g.heading }}</h3>
      <div class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <VisionFund v-for="f in g.funde" :key="f.heading" :fund="f" />
      </div>
    </template>
  </div>
</template>
