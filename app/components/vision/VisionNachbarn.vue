<script setup lang="ts">
/**
 * The doors to the part before and the next one, at the end of each of the
 * vision's three parts (`VisionRahmen`).
 */
import { VISION_TEILE, VISION_TEILE_DE as DE, type VisionTeil } from '~/utils/visionTexte'

const props = defineProps<{ teil: VisionTeil }>()
const at = VISION_TEILE.findIndex((t) => t.key === props.teil)
const zurueck = VISION_TEILE[at - 1]
const weiter = VISION_TEILE[at + 1]
</script>

<template>
  <nav :aria-label="DE.nachbarn" class="mt-14">
    <ul role="list" class="grid gap-3" :class="zurueck && 'sm:grid-cols-2'">
      <li v-if="zurueck"><VisionTuer :to="zurueck.path" :label="`${DE.zurueck}: ${zurueck.name}`" :text="zurueck.text" zurueck /></li>
      <li v-if="weiter"><VisionTuer :to="weiter.path" :label="`${DE.weiter}: ${weiter.name}`" :text="weiter.tuer" /></li>
    </ul>
  </nav>
</template>
