<script setup lang="ts">
/**
 * The body of `/feedback#anliegen` below its state line (30.11.2026): the
 * figures of each round, the concerns under their status, and the rewrites
 * no concern gathers yet. The view comes whole from
 * `siteFeedbackView`; this component only lays it out.
 *
 * ORDER. The four statuses in the contract's order, a status without a
 * concern without its heading; then what was read since the last round, so
 * the writer of an entry sees within days that it was read; the figures
 * last. Each status is a sheet with a row per concern (`ListBox`), as every
 * list of the site (01.12.2026). The figures are a table, newest round
 * first: at one a month that is twelve rows a year; a fold for older ones
 * waits until it is long.
 */
import { SITE_FEEDBACK_FIGURES_DE, SITE_FEEDBACK_STATUS_DE, SITE_FEEDBACK_UNGROUPED_DE, monthLabelDe, siteFeedbackShowsExpired } from '~/utils/siteFeedbackPage'
import { TABLE, TABLE_BODY, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'
import type { SiteFeedbackView } from '#shared/utils/siteFeedbackRounds'
import { formatNumberDe } from '#shared/utils/format'

const props = defineProps<{ view: SiteFeedbackView }>()

const COPY = SITE_FEEDBACK_FIGURES_DE
const showsExpired = computed(() => siteFeedbackShowsExpired(props.view.rounds))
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
      <ListBox class="mt-3">
        <div class="divide-y divide-hairline">
          <SiteFeedbackGroupsItem v-for="concern in block.groups" :key="concern.group.id" :concern="concern" />
        </div>
      </ListBox>
    </section>

    <!-- Right under the last concern, as a credit line stands under its
         list (`SectionCredits`): it is about the concerns and nothing else
         on the page; the rewrites below are the reader's, the figures are
         counted. -->
    <p v-if="view.byStatus.length" class="mt-3 text-xs leading-relaxed text-ink-muted">
      Die Anliegen und was aus ihnen wurde, hat ein KI-Dienst aus den
      Neufassungen entworfen. Jemand aus dem Verein hat es gelesen, bevor es
      hier erschien.
    </p>

    <section v-if="view.ungrouped.length" aria-labelledby="ungrouped-heading" class="mt-10">
      <h3 id="ungrouped-heading" class="text-lg font-semibold text-ink">{{ SITE_FEEDBACK_UNGROUPED_DE }}</h3>
      <p class="mt-1 leading-relaxed text-ink-secondary">
        Gelesen und neu gefasst. In der nächsten Auswertung werden sie einem
        Anliegen zugeordnet.
      </p>
      <ListBox class="mt-3">
        <SiteFeedbackGroupsEntries :entries="view.ungrouped" class="p-4" />
      </ListBox>
    </section>

    <!-- Last: a reader comes for what became of a concern; how many entries
         a month had is the bookkeeping behind it, and the table grows by a
         row every month. -->
    <section v-if="view.rounds.length" aria-labelledby="auswertungen-heading" class="mt-10">
      <h3 id="auswertungen-heading" class="text-lg font-semibold text-ink">{{ COPY.heading }}</h3>
      <TableFrame class="mt-3">
        <table :class="TABLE" class="max-sm:[&_thead]:text-xs max-sm:[&_:is(td,th)]:px-1.5 max-sm:[&_:is(td,th):first-child]:pl-2 max-sm:[&_:is(td,th):last-child]:pr-2">
          <caption class="sr-only">{{ COPY.caption }}</caption>
          <thead :class="TABLE_HEAD" class="text-left align-top">
            <tr>
              <th scope="col" :class="[TH, TABLE_HEAD_CELL]">{{ COPY.month }}</th>
              <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">{{ COPY.read }}</th>
              <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">{{ COPY.dropped }}</th>
              <th v-if="showsExpired" scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">{{ COPY.expired }}</th>
            </tr>
          </thead>
          <tbody :class="TABLE_BODY" class="text-ink">
            <tr v-for="round in view.rounds" :key="round.month">
              <th scope="row" :class="TD" class="text-left font-normal">
                {{ monthLabelDe(round.month) }}
                <span class="block text-xs text-ink-muted">{{ COPY.published(round.published) }}</span>
              </th>
              <td :class="TD" class="text-right align-top">{{ formatNumberDe(round.read) }}</td>
              <td :class="TD" class="text-right align-top">{{ formatNumberDe(round.dropped) }}</td>
              <td v-if="showsExpired" :class="TD" class="text-right align-top">{{ formatNumberDe(round.expired) }}</td>
            </tr>
          </tbody>
        </table>
      </TableFrame>
      <p class="mt-3 text-xs leading-relaxed text-ink-muted">
        {{ COPY.droppedNote }}<template v-if="showsExpired">{{ ' ' }}{{ COPY.expiredNote }}</template>
      </p>
    </section>
  </div>
</template>
