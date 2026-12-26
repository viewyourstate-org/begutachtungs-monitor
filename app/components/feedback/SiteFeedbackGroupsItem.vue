<script setup lang="ts">
/**
 * One concern on `/feedback` (30.11.2026), a row of the list's sheet:
 * what readers asked for, what became of it and why, named as such because
 * it is what a reader comes for, and the rewrites it gathers behind a
 * native fold (`Disclosure`), so a long month does not push the next
 * concern out of sight.
 *
 * How often it came in is the fold's label and orders
 * nothing: within a status the concerns stand by date
 * (`siteFeedbackByStatus`).
 *
 * FIXED PLACES (01.12.2026, the maintainer). Every card has the same
 * places: the head (the title, and at its top right the month the current
 * answer was given in, muted; on a phone the month stands above the
 * title), the description, the answer, and the fold as the foot. Until
 * then the lines moved with what a concern carried, and no two cards read
 * alike. The title comes first in the source, so a screen reader meets it
 * before the month.
 *
 * THE ANSWER BY STATUS (02.12.2026, the maintainer). Under „Umgesetzt" a
 * small headline „Was daraus wurde" with the answer's sentence, under
 * „Derzeit nicht geplant" the headline „Warum nicht" with the reason
 * (`SITE_FEEDBACK_ANSWER_HEADING_DE`). Under „Vorgemerkt" no headline:
 * nothing has become of the concern yet. Such a card is head, description
 * and fold; where the site already offers something that serves the need,
 * one plain sentence stands under the description and says what. Until
 * then every card carried „Was daraus wurde", and under „Vorgemerkt" a
 * required „Offen ist, ob …" sentence.
 *
 * NO DAY, AND ONLY THE CURRENT ANSWER. The rounds are monthly, and the
 * month is all a reader needs. When an answer changes, the new one replaces
 * it; the repository's history keeps what stood. What the card showed
 * before and why it went: `docs/decisions/ui.md`, „Rejected alternatives".
 *
 * An `umgesetzt` answer comes from the change that named the concern
 * (22.12.2026): its sentence, its page and its month are the change's,
 * the same words „Was sich geändert hat" shows above.
 *
 * An `umgesetzt` answer is a record written once, so it says in the past
 * where it was done, on a line of its own under its sentence as a change
 * does (26.12.2026, the maintainer): „Umgesetzt auf der Seite „Entwürfe des
 * Bundes“". Until 01.12.2026 a present-tense „Zu sehen auf …" stood there,
 * which nothing re-checks.
 */
import type { SiteFeedbackGroupView } from '#shared/utils/siteFeedbackRounds'
import { dayMonthLabelDe, receivedTimesDe, pageNameDe, SITE_FEEDBACK_ANSWER_HEADING_DE, SITE_FEEDBACK_DONE_ON_DE } from '~/utils/siteFeedbackPage'

defineProps<{ concern: SiteFeedbackGroupView }>()
</script>

<template>
  <article :aria-labelledby="`anliegen-${concern.group.id}`" class="p-4">
    <!-- The title first in the source; on a phone the month stands above it. -->
    <div class="flex flex-col-reverse gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
      <h3 :id="`anliegen-${concern.group.id}`" class="card-heading">
        {{ concern.group.title }}
      </h3>
      <p class="shrink-0 text-sm text-ink-muted">{{ dayMonthLabelDe(concern.since) }}</p>
    </div>
    <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ concern.group.summary }}</p>
    <dl v-if="SITE_FEEDBACK_ANSWER_HEADING_DE[concern.status]" class="mt-3 text-sm leading-relaxed">
      <dt class="font-semibold text-ink">{{ SITE_FEEDBACK_ANSWER_HEADING_DE[concern.status] }}</dt>
      <dd v-if="concern.change" class="mt-0.5 text-ink">
        <p>{{ concern.change.text }}</p>
        <p class="mt-2">
          {{ SITE_FEEDBACK_DONE_ON_DE }}
          <NuxtLink :to="concern.change.where" class="link-inline [overflow-wrap:anywhere]">{{ pageNameDe(concern.change.where) }}</NuxtLink>
        </p>
      </dd>
      <dd v-else class="mt-0.5 text-ink">{{ concern.group.reason }}</dd>
    </dl>
    <!-- „Vorgemerkt": no headline; at most one plain sentence on what the site already offers. -->
    <p v-else-if="concern.group.reason" class="mt-3 text-sm leading-relaxed text-ink">{{ concern.group.reason }}</p>
    <Disclosure v-if="concern.entries.length" size="sm" tone="secondary" class="mt-2">
      <template #summary>{{ receivedTimesDe(concern.entries.length) }}</template>
      <SiteFeedbackGroupsEntries :entries="concern.entries" class="mt-2 mb-1 pl-6" />
    </Disclosure>
  </article>
</template>
