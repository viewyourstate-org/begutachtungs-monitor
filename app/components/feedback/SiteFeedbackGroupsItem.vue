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
 * (`siteFeedbackByStatus`).
 *
 * FIXED PLACES (01.12.2026, the maintainer). Every card has the same four:
 * the head (the title, and at its top right the month the current answer
 * was given in, muted; on a phone the month stands above the title), the
 * description, „Was daraus wurde" as a small headline with the answer's
 * sentence, and the fold as the foot. Until then the lines moved with what
 * a concern carried, and no two cards read alike. The title comes first in
 * the source, so a screen reader meets it before the month.
 *
 * NO DAY, AND ONLY THE CURRENT ANSWER. The rounds are monthly, and the
 * month is all a reader needs. When an answer changes, the new one replaces
 * it; the repository's history keeps what stood. What the card showed
 * before and why it went: `docs/decisions/ui.md`, „Rejected alternatives".
 *
 * An `umgesetzt` answer is a record written once, so it says in the past
 * where it was done, in the same paragraph as its sentence: „Umgesetzt auf
 * der Seite „Entwürfe“." Until then a present-tense „Zu sehen auf …" stood
 * there, which nothing re-checks.
 */
import type { SiteFeedbackGroupView } from '#shared/utils/siteFeedbackRounds'
import { dayMonthLabelDe, namedTimesDe, pageNameDe, SITE_FEEDBACK_DONE_ON_DE, SITE_FEEDBACK_OUTCOME_DE } from '~/utils/siteFeedbackPage'

defineProps<{ concern: SiteFeedbackGroupView }>()
</script>

<template>
  <article :aria-labelledby="`anliegen-${concern.group.id}`" class="p-4">
    <!-- The title first in the source; on a phone the month stands above it. -->
    <div class="flex flex-col-reverse gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
      <h4 :id="`anliegen-${concern.group.id}`" class="card-heading">
        {{ concern.group.title }}
      </h4>
      <p class="shrink-0 text-sm text-ink-muted">{{ dayMonthLabelDe(concern.group.since) }}</p>
    </div>
    <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ concern.group.summary }}</p>
    <dl class="mt-3 text-sm leading-relaxed">
      <dt class="font-semibold text-ink">{{ SITE_FEEDBACK_OUTCOME_DE }}</dt>
      <dd class="mt-0.5 text-ink">
        {{ concern.group.reason }}
        <template v-if="concern.group.status === 'umgesetzt' && concern.group.where">
          {{ SITE_FEEDBACK_DONE_ON_DE }}
          <NuxtLink :to="concern.group.where" class="link-inline [overflow-wrap:anywhere]">{{ pageNameDe(concern.group.where) }}</NuxtLink>.
        </template>
      </dd>
    </dl>
    <Disclosure v-if="concern.entries.length" size="sm" tone="secondary" class="mt-2">
      <template #summary>{{ namedTimesDe(concern.entries.length) }}</template>
      <SiteFeedbackGroupsEntries :entries="concern.entries" class="mt-2 mb-1 pl-6" />
    </Disclosure>
  </article>
</template>
