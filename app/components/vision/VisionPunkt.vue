<script setup lang="ts">
/**
 * A box of the checklist with its name, and behind it, quieter, what the
 * slot adds (in how many Vorlagen, or since when). The state is read out
 * first.
 *
 * WHAT IS EASIEST TO DO STANDS ON BLUE, its box as empty as any other
 * (maintainer, 24.12.2026): the box says what is there, the ground that one
 * can begin here. For an hour the box itself was blue with a plus in it,
 * and a box with something in it read as filled. The ground is
 * that of every place to act (`VISION_ANFANG_CLASS`).
 */
import { VISION_LISTE_DE as DE, type VisionListenzeichen } from '~/utils/visionHaekchen'
import { VISION_ANFANG_CLASS } from '~/utils/visionZeilen'

defineProps<{ stand: VisionListenzeichen; name: string }>()
</script>

<template>
  <span class="flex">
    <span class="flex items-start gap-2" :class="stand === 'anfang' && VISION_ANFANG_CLASS">
      <VisionKaestchen :stand="stand" class="mt-0.5" />
      <span><span class="sr-only">{{ DE.legende[stand] }}: </span>{{ name }}<slot /></span>
    </span>
  </span>
</template>
