<script setup lang="ts">
/**
 * One concern on `/feedback` (30.11.2026): what readers asked for, what
 * became of it and why, and the rewrites it gathers behind a native fold
 * (`Disclosure`), so a long month does not push the next concern out of
 * sight.
 *
 * How often it was named stands as a fact in the line under it and orders
 * nothing: within a status the concerns stand by date
 * (`siteFeedbackByStatus`). „Stand vom" and not „umgesetzt am": the date is
 * the day the status was set, the same field for every status.
 */
import type { SiteFeedbackGroupView } from '#shared/utils/siteFeedbackRounds'
import { formatDateDe } from '#shared/utils/format'
import { namedTimesDe } from '~/utils/siteFeedbackPage'

defineProps<{ concern: SiteFeedbackGroupView }>()
</script>

<template>
  <article :aria-labelledby="`anliegen-${concern.group.id}`" class="border-t border-hairline pt-4">
    <h4 :id="`anliegen-${concern.group.id}`" class="text-base font-semibold text-ink">
      {{ concern.group.title }}
    </h4>
    <p class="mt-1 leading-relaxed text-ink-secondary">{{ concern.group.summary }}</p>
    <p class="mt-2 leading-relaxed text-ink">{{ concern.group.reason }}</p>
    <p v-if="concern.group.status === 'umgesetzt' && concern.group.where" class="mt-2 leading-relaxed text-ink-secondary">
      Zu sehen unter
      <NuxtLink :to="concern.group.where" class="link-inline [overflow-wrap:anywhere]">{{ concern.group.where }}</NuxtLink>
    </p>
    <p class="mt-2 text-sm text-ink-secondary">
      {{ namedTimesDe(concern.entries.length) }} · Stand vom {{ formatDateDe(concern.group.since) }}
    </p>
    <Disclosure v-if="concern.entries.length" size="sm" tone="ink" class="mt-2">
      <template #summary>
        {{ concern.entries.length === 1 ? 'Die Neufassung lesen' : `Die ${concern.entries.length} Neufassungen lesen` }}
      </template>
      <SiteFeedbackGroupsEntries :entries="concern.entries" class="mt-3 mb-2" />
    </Disclosure>
  </article>
</template>
