<script setup lang="ts">
/**
 * The original as the sender wrote it, after the endpoint's cleaner
 * (`shown` in `reading.ts`). What the request carried as page or claim and
 * the site does not know stands here, inside the original, marked as not
 * published (02.12.2026).
 */
import MarkedText from './MarkedText.vue'
import { T } from '../text'
import type { ReadingEntry } from '../../../types'

defineProps<{ entry: ReadingEntry; marks?: readonly string[] }>()
</script>

<template>
  <div>
    <p class="text-sm">
      <span class="font-semibold">{{ T.original }}</span>
      <span class="text-ink-secondary"> ({{ T.originalNote }})</span>
    </p>
    <p v-if="entry.senderPage" class="mt-2 text-sm text-ink-secondary">
      {{ T.senderPage }} <span class="break-all text-ink">{{ entry.senderPage }}</span>
    </p>
    <p v-if="entry.senderClaim" class="mt-2 text-sm text-ink-secondary">
      {{ T.senderClaim }} <span class="text-ink">{{ entry.senderClaim }}</span>
    </p>
    <p class="mt-2 break-words whitespace-pre-wrap">
      <MarkedText :text="entry.text" :marks="marks" />
    </p>
  </div>
</template>
