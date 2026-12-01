<script setup lang="ts">
/**
 * Rewrites of what readers wrote, as `/feedback` shows them (30.11.2026):
 * under a concern, behind its fold. Never the original: the original is
 * deleted once read (`shared/utils/siteFeedbackData.ts`).
 *
 * BY MONTH (01.12.2026, the maintainer). The rewrites stand under the month
 * they were written in, newest month first (`siteFeedbackEntriesByMonth`),
 * the month named once instead of at each. The page an entry was written on
 * stays in the data (`page`) and is no longer shown. What the section
 * called ours, when the entry came from „Fehler melden", stands as a small
 * line of its own over the rewrite; it breaks anywhere, so a long claim
 * never pushes the column wider than a phone.
 */
import type { SiteFeedbackEntry } from '#shared/utils/siteFeedbackData'
import { siteFeedbackEntriesByMonth } from '#shared/utils/siteFeedbackRounds'
import { monthLabelDe } from '~/utils/siteFeedbackPage'

const props = defineProps<{ entries: SiteFeedbackEntry[] }>()

const months = computed(() => siteFeedbackEntriesByMonth(props.entries))
</script>

<template>
  <div class="space-y-3">
    <div v-for="group in months" :key="group.month">
      <p class="text-xs leading-relaxed text-ink-muted [overflow-wrap:anywhere]">{{ monthLabelDe(group.month) }}</p>
      <ul class="mt-0.5 space-y-2">
        <li v-for="entry in group.entries" :key="entry.id">
          <p v-if="entry.claim" class="text-xs leading-relaxed text-ink-muted [overflow-wrap:anywhere]">Betrifft: {{ entry.claim }}</p>
          <p class="text-sm leading-relaxed text-ink">{{ entry.text }}</p>
        </li>
      </ul>
    </div>
  </div>
</template>
