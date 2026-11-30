<script setup lang="ts">
/**
 * Rewrites of what readers wrote, as `/feedback` shows them (30.11.2026):
 * under a concern, behind its fold, and on their own while no concern
 * gathers them yet. Never the original: the original is deleted once read
 * (`shared/utils/siteFeedbackData.ts`).
 *
 * The page an entry was written on stands as text, not as a link: the page
 * may be gone by the time a reader looks, and a dead link would read as the
 * monitor's fault. It breaks anywhere, so a long path never pushes the
 * column wider than a phone.
 */
import type { SiteFeedbackEntry } from '#shared/utils/siteFeedbackData'
import { monthLabelDe } from '~/utils/siteFeedbackPage'

defineProps<{ entries: SiteFeedbackEntry[] }>()
</script>

<template>
  <ul class="space-y-4">
    <li v-for="entry in entries" :key="entry.id">
      <p class="text-sm text-ink-secondary [overflow-wrap:anywhere]">
        {{ monthLabelDe(entry.month) }} · geschrieben auf {{ entry.page }}<template v-if="entry.claim">
          · betrifft: {{ entry.claim }}</template>
      </p>
      <p class="mt-1 leading-relaxed text-ink">{{ entry.text }}</p>
    </li>
  </ul>
</template>
