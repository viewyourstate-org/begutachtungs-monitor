<script setup lang="ts">
/** A box of the checklist with its name, and behind it, quieter, what the slot adds (in how many Vorlagen, or since when). The state is read out first. */
import { VISION_LISTE_DE as DE, type VisionListenzeichen } from '~/utils/visionHaekchen'

defineProps<{ stand: VisionListenzeichen; name: string }>()
</script>

<template>
  <span class="flex items-start gap-2">
    <VisionKaestchen :stand="stand" class="mt-0.5" />
    <span><span class="sr-only">{{ DE.legende[stand] }}: </span>{{ name }}<slot /></span>
  </span>
</template>
