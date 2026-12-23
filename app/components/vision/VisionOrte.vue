<script setup lang="ts">
/** „Was künftig wo steht": the four places of the goal, a row each, with what it holds and in which format. */
import { VISION_AENDERN_DE as DE, VISION_ORTE } from '~/utils/visionAenderungen'
</script>

<template>
  <div>
    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.orte }}</h3>
    <p class="mt-2 leading-relaxed text-ink-secondary">{{ DE.orteText }}</p>
    <ul role="list" class="mt-4 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <li v-for="o in VISION_ORTE" :key="o.ort" class="grid gap-x-8 gap-y-2 px-5 py-4 text-sm leading-relaxed text-ink-secondary sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h4 class="card-heading">{{ o.ort }}</h4>
          <p>{{ o.was }}</p>
        </div>
        <p class="text-base leading-relaxed text-ink">{{ o.teile.join(', ') }}</p>
        <p class="sm:col-start-2 lg:col-start-3"><span class="font-medium text-ink">{{ o.formate.join(', ') }}:</span> <VisionText :text="o.worte" /></p>
      </li>
    </ul>
  </div>
</template>
