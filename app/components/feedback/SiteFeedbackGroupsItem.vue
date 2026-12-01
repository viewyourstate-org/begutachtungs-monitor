<script setup lang="ts">
/**
 * One concern on `/feedback` (30.11.2026), a row of its status's sheet:
 * what readers asked for, what became of it and why, named as such because
 * it is what a reader comes for, and the rewrites it gathers behind a
 * native fold (`Disclosure`), so a long month does not push the next
 * concern out of sight.
 *
 * How often it was named is the fold's label and orders
 * nothing: within a status the concerns stand by date
 * (`siteFeedbackByStatus`). „Stand vom" and not „umgesetzt am": the date is
 * the day the status was set, the same field for every status.
 */
import type { SiteFeedbackGroupView } from '#shared/utils/siteFeedbackRounds'
import { formatDateDe } from '#shared/utils/format'
import { namedTimesDe, pageNameDe, SITE_FEEDBACK_OUTCOME_DE } from '~/utils/siteFeedbackPage'

defineProps<{ concern: SiteFeedbackGroupView }>()
</script>

<template>
  <article :aria-labelledby="`anliegen-${concern.group.id}`" class="p-4">
    <h4 :id="`anliegen-${concern.group.id}`" class="card-heading">
      {{ concern.group.title }}
    </h4>
    <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ concern.group.summary }}</p>
    <p class="mt-2 text-sm leading-relaxed text-ink">
      <strong class="font-medium">{{ SITE_FEEDBACK_OUTCOME_DE }}</strong>
      {{ concern.group.reason }}
      <template v-if="concern.group.status === 'umgesetzt' && concern.group.where">
        Zu sehen auf
        <NuxtLink :to="concern.group.where" class="link-inline [overflow-wrap:anywhere]">{{ pageNameDe(concern.group.where) }}</NuxtLink>.
      </template>
    </p>
    <p class="mt-2 text-sm text-ink-muted">Stand vom {{ formatDateDe(concern.group.since) }}</p>
    <Disclosure v-if="concern.entries.length" size="sm" tone="secondary" class="mt-1">
      <template #summary>{{ namedTimesDe(concern.entries.length) }}</template>
      <SiteFeedbackGroupsEntries :entries="concern.entries" class="mt-2 mb-1 pl-6" />
    </Disclosure>
  </article>
</template>
