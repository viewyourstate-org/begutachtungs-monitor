<script setup lang="ts">
/**
 * The body of `/feedback#anliegen` below its state line (30.11.2026): the
 * figures of each round, the concerns under their status, and the rewrites
 * no concern gathers yet. The view comes whole from
 * `siteFeedbackView`; this component only lays it out.
 *
 * ORDER. The figures first, so a reader knows how much was read before the
 * concerns made of it; then the four statuses in the contract's order, a
 * status without a concern without its heading; last what was read since
 * the last round, so the writer of an entry sees within days that it was
 * read.
 *
 * The rounds stand newest first in a plain list. At one a month that is
 * twelve lines a year; a fold for older ones waits until the list is long.
 */
import { SITE_FEEDBACK_STATUS_DE, SITE_FEEDBACK_UNGROUPED_DE, monthLabelDe, siteFeedbackFiguresDe } from '~/utils/siteFeedbackPage'
import type { SiteFeedbackView } from '#shared/utils/siteFeedbackRounds'
import { formatDateDe } from '#shared/utils/format'

defineProps<{ view: SiteFeedbackView }>()
</script>

<template>
  <div>
    <section
      v-for="block in view.byStatus"
      :key="block.status"
      :aria-labelledby="`status-${block.status}-heading`"
      class="mt-10"
    >
      <h3 :id="`status-${block.status}-heading`" class="text-lg font-semibold text-ink">
        {{ SITE_FEEDBACK_STATUS_DE[block.status] }}
      </h3>
      <div class="mt-3 space-y-6">
        <SiteFeedbackGroupsItem v-for="concern in block.groups" :key="concern.group.id" :concern="concern" />
      </div>
    </section>

    <!-- Under the concerns, because it is about them and nothing else on
         the page: the rewrites below are the reader's, the figures are
         counted. A caption at the foot, as a source line stands under its
         table (`SectionCredits`). -->
    <p v-if="view.byStatus.length" class="mt-6 text-xs leading-relaxed text-ink-muted">
      Die Anliegen und was aus ihnen wurde, hat ein KI-Dienst aus den
      Neufassungen entworfen. Jemand aus dem Verein hat es gelesen, bevor es
      hier erschien.
    </p>

    <section v-if="view.ungrouped.length" aria-labelledby="ungrouped-heading" class="mt-10">
      <h3 id="ungrouped-heading" class="text-lg font-semibold text-ink">{{ SITE_FEEDBACK_UNGROUPED_DE }}</h3>
      <p class="mt-1 leading-relaxed text-ink-secondary">
        Gelesen und neu gefasst seit der letzten Auswertung. In der nächsten
        werden sie einem Anliegen zugeordnet.
      </p>
      <SiteFeedbackGroupsEntries :entries="view.ungrouped" class="mt-4 border-t border-hairline pt-4" />
    </section>

    <!-- Last: a reader comes for what became of a concern; how many entries
         a month had is the bookkeeping behind it, and the list grows by a
         line every month. -->
    <section v-if="view.rounds.length" aria-labelledby="auswertungen-heading" class="mt-10">
      <h3 id="auswertungen-heading" class="text-lg font-semibold text-ink">Gelesen je Monat</h3>
      <ul class="mt-3 space-y-2 leading-relaxed text-ink-secondary">
        <li v-for="round in view.rounds" :key="round.month">
          <span class="font-medium text-ink">{{ monthLabelDe(round.month) }}</span>
          (Auswertung vom {{ formatDateDe(round.published) }}):
          {{ siteFeedbackFiguresDe(round) }}
        </li>
      </ul>
    </section>
  </div>
</template>
