<script setup lang="ts">
/**
 * „Vor allem zwei Wege führen ins Parlament": the way over the government
 * and the way over members of parliament side by side, then the stretch
 * both share, in the marks of `/wege` (`VisionStationen`). The heading over
 * the shared stretch says that both go on there, so the picture reads
 * without its two columns, on a phone and aloud.
 */
import { VISION_WEGE_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div class="mt-6 rounded-xl border border-hairline bg-surface">
    <div class="grid sm:grid-cols-2 sm:divide-x sm:divide-hairline">
      <div class="px-5 py-4">
        <h3 class="mb-3 card-heading">{{ DE.regierung.name }}</h3>
        <VisionStationen :stationen="DE.regierung.stationen" :label="DE.regierung.name" />
      </div>
      <div class="border-t border-hairline px-5 py-4 sm:border-t-0">
        <h3 class="mb-3 card-heading">{{ DE.abgeordnete.name }}</h3>
        <VisionStationen :stationen="DE.abgeordnete.stationen" :label="DE.abgeordnete.name" />
        <p class="mt-3 pl-6.5 text-sm leading-relaxed text-ink-secondary">{{ DE.abgeordnete.ohne }}</p>
      </div>
    </div>
    <div class="border-t border-hairline px-5 py-4">
      <h3 class="mb-3 card-heading">{{ DE.gemeinsam.name }}</h3>
      <VisionStationen :stationen="DE.gemeinsam.stationen" :label="DE.gemeinsam.name" />
    </div>
  </div>
</template>
