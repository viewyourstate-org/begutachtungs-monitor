<script setup lang="ts">
/**
 * The body of `/feedback#anliegen` below its state line (30.11.2026): the
 * figures of each round and the concerns under their status. The view comes
 * whole from `siteFeedbackView`; this component only lays it out.
 *
 * ORDER. The three answers in the contract's order (Umgesetzt,
 * Vorgemerkt, Derzeit nicht geplant; 01.12.2026, until then four), a status
 * without a concern without its heading, and under a heading the note it
 * carries, if any; the figures last. A rewrite no concern gathers yet is not
 * shown: until 01.12.2026 it stood under „Neu eingegangen"; it appears with
 * the round that answers it, as the form says („Einmal im Monat"). Each
 * status is a sheet with a row per concern (`ListBox`), as every list of
 * the site (01.12.2026). The figures are a table, newest round first: at
 * one a month that is twelve rows a year; a fold for older ones waits until
 * it is long. A row names its month only, not the day its round appeared
 * (01.12.2026): the month is all a reader needs.
 *
 * THE FOLD UNDER „UMGESETZT" (01.12.2026). Concerns answered „Umgesetzt"
 * more than a year ago stand behind one fold under the sheet, in a sheet of
 * their own, so the page does not grow forever (`older`). „Vorgemerkt" and
 * „Derzeit nicht geplant" never fold: standstill stays as visible as
 * change. With only old ones, the heading and the fold stand without an
 * empty sheet.
 */
import { SITE_FEEDBACK_FIGURES_DE, SITE_FEEDBACK_STATUS_DE, SITE_FEEDBACK_STATUS_NOTE_DE, monthLabelDe, siteFeedbackOlderDe, siteFeedbackShowsExpired } from '~/utils/siteFeedbackPage'
import { TABLE, TABLE_BODY, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'
import type { SiteFeedbackView } from '#shared/utils/siteFeedbackRounds'
import { formatNumberDe } from '#shared/utils/format'

const props = defineProps<{ view: SiteFeedbackView }>()

const COPY = SITE_FEEDBACK_FIGURES_DE
const showsExpired = computed(() => siteFeedbackShowsExpired(props.view.rounds))
const droppedWords = COPY.dropped.split(' ')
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
      <p v-if="SITE_FEEDBACK_STATUS_NOTE_DE[block.status]" class="mt-1 leading-relaxed text-ink-secondary">
        {{ SITE_FEEDBACK_STATUS_NOTE_DE[block.status] }}
      </p>
      <ListBox v-if="block.groups.length" class="mt-3">
        <div class="divide-y divide-hairline">
          <SiteFeedbackGroupsItem v-for="concern in block.groups" :key="concern.group.id" :concern="concern" />
        </div>
      </ListBox>
      <Disclosure v-if="block.older.length" size="sm" tone="secondary" class="mt-3">
        <template #summary>{{ siteFeedbackOlderDe(block.older.length) }}</template>
        <ListBox class="mt-2">
          <div class="divide-y divide-hairline">
            <SiteFeedbackGroupsItem v-for="concern in block.older" :key="concern.group.id" :concern="concern" />
          </div>
        </ListBox>
      </Disclosure>
    </section>

    <!-- Right under the last concern, as a credit line stands under its
         list (`SectionCredits`): it is about the concerns and nothing else
         on the page; the figures below are counted. -->
    <p v-if="view.byStatus.length" class="mt-3 text-xs leading-relaxed text-ink-muted">
      Die Anliegen und was aus ihnen wurde, hat ein KI-Dienst aus den
      Neufassungen entworfen. Jemand aus dem Verein hat es gelesen, bevor es
      hier erschien.
    </p>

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
              <!-- Each word a block of its own: the head breaks between its
                   words first, and at the soft hyphen in „übernommen" only
                   where the word alone is too wide (four columns at 320 px). -->
              <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">
                <template v-for="(word, i) in droppedWords" :key="word"><template v-if="i">{{ ' ' }}</template><span class="inline-block">{{ word }}</span></template>
              </th>
              <th v-if="showsExpired" scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">{{ COPY.expired }}</th>
            </tr>
          </thead>
          <tbody :class="TABLE_BODY" class="text-ink">
            <tr v-for="round in view.rounds" :key="round.month">
              <th scope="row" :class="TD" class="text-left font-normal">
                {{ monthLabelDe(round.month) }}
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
