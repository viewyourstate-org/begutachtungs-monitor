<script setup lang="ts">
/** Under „Wer was ändern kann" on `/vision`: who each institution is there, what it gets from the others and what it passes on. */
import { VISION_AENDERN_DE as DE, VISION_INSTITUTIONEN } from '~/utils/visionAenderungen'
</script>

<template>
  <div>
    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.austausch }}</h3>
    <ul role="list" class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface text-sm leading-relaxed text-ink-secondary">
      <li v-for="i in VISION_INSTITUTIONEN" :key="i.name" class="grid gap-x-8 gap-y-3 px-5 py-4" :class="i.gibt && 'sm:grid-cols-3'">
        <div>
          <h4 class="card-heading">{{ i.name }}</h4>
          <p class="mt-1">{{ i.wer }}</p>
        </div>
        <div v-if="i.bekommt">
          <p class="font-medium text-ink">{{ DE.felder.bekommt }}</p>
          <ul class="mt-1 list-disc pl-4">
            <li v-for="b in i.bekommt" :key="b">{{ b }}</li>
          </ul>
        </div>
        <div v-if="i.gibt">
          <p class="font-medium text-ink">{{ DE.felder.gibt }}</p>
          <ul class="mt-1 list-disc pl-4">
            <li v-for="g in i.gibt" :key="g">{{ g }}</li>
          </ul>
        </div>
      </li>
    </ul>
  </div>
</template>
