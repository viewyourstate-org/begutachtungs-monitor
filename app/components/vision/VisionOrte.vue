<script setup lang="ts">
/** „Was künftig wo steht": the four places of the goal, what each holds and in which format. */
import { VISION_AENDERN_DE as DE, VISION_ORTE } from '~/utils/visionAenderungen'
</script>

<template>
  <div>
    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.orte }}</h3>
    <p class="mt-2 max-w-prose leading-relaxed text-ink-secondary">{{ DE.orteText }}</p>
    <ul role="list" class="mt-4 grid gap-3 sm:grid-cols-2">
      <li v-for="o in VISION_ORTE" :key="o.ort" class="rounded-xl border border-hairline bg-surface px-5 py-4 text-sm leading-relaxed">
        <h4 class="card-heading">{{ o.ort }}</h4>
        <p class="text-ink-secondary">{{ o.was }}</p>
        <ul class="mt-2 list-disc pl-4 text-ink">
          <li v-for="t in o.teile" :key="t">{{ t }}</li>
        </ul>
        <p class="mt-2 text-ink-secondary"><span class="font-medium text-ink">{{ o.formate.join(', ') }}:</span> <VisionText :text="o.worte" /></p>
      </li>
    </ul>
  </div>
</template>
