<script setup lang="ts">
/**
 * The body of `/feedback#anliegen` below its state line (30.11.2026): the
 * figures of each round and the concerns. The view comes whole from
 * `siteFeedbackView`; this component lays it out and holds what the reader
 * chose.
 *
 * ONE LIST, THE SITE'S GRAMMAR (01.12.2026, the maintainer; until then a
 * heading and a sheet per answer). The tabs choose the answer, in the
 * contract's order, the select in the tool row the month, and the pager is
 * `ListMore`, as on `/entwuerfe`. No tab „Alle": a card does not carry its
 * answer, and the three would mix. The tabs do not fold into a select on a
 * phone: all three counts stay in sight, standstill beside change.
 *
 * THE MONTH is the one on the card, in which the current answer was given.
 * The tabs count within it, so a tab with nothing there says so and the
 * others say where the month's concerns stand; no tab is disabled.
 *
 * THE FIRST TAB is the first answer that has a concern at all, so the page
 * never opens on an empty list. Tab and month stand in the address
 * (`?stand=offen&monat=2026-10`), as on the other lists; a value it does
 * not know is ignored.
 *
 * A rewrite no concern gathers yet is not shown: it appears with the round
 * that answers it, as the form says („Einmal im Monat"). The figures are a
 * table, newest round first, after the list: at one a month that is twelve
 * rows a year; a fold for older ones waits until it is long. A row names
 * its month only (01.12.2026): the month is all a reader needs.
 */
import { SITE_FEEDBACK_FIGURES_DE, SITE_FEEDBACK_LIST_DE, SITE_FEEDBACK_STATUS_DE, SITE_FEEDBACK_STATUS_NOTE_DE, monthLabelDe, siteFeedbackShowsExpired } from '~/utils/siteFeedbackPage'
import { TABLE, TABLE_BODY, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'
import type { SiteFeedbackStatus } from '#shared/utils/siteFeedbackData'
import { siteFeedbackAnswerMonths, siteFeedbackInMonth, type SiteFeedbackView } from '#shared/utils/siteFeedbackRounds'
import { formatNumberDe } from '#shared/utils/format'
import { firstQueryValue } from '#shared/utils/queryParams'

const props = defineProps<{ view: SiteFeedbackView }>()

const COPY = SITE_FEEDBACK_FIGURES_DE
const showsExpired = computed(() => siteFeedbackShowsExpired(props.view.rounds))
const droppedWords = COPY.dropped.split(' ')

const LIST = SITE_FEEDBACK_LIST_DE
const PAGE_STEP = 10
const route = useRoute()

const hasConcerns = computed(() => props.view.byStatus.some((b) => b.groups.length > 0))
const months = computed(() => siteFeedbackAnswerMonths(props.view.byStatus))
const month = computed(() => {
  const asked = firstQueryValue(route.query.monat) ?? ''
  return months.value.includes(asked) ? asked : ''
})
const status = computed<SiteFeedbackStatus>(() => {
  const asked = firstQueryValue(route.query.stand)
  const blocks = props.view.byStatus
  return (blocks.find((b) => b.status === asked) ?? blocks.find((b) => b.groups.length > 0) ?? blocks[0]!).status
})

/* The tab goes along with a chosen month even where it is the opening one: a link keeps its list when a later round changes which that is. */
function setQuery(next: { status?: SiteFeedbackStatus; month?: string }) {
  const query: Record<string, string> = { stand: next.status ?? status.value }
  const m = next.month ?? month.value
  if (m) query.monat = m
  navigateTo({ path: route.path, query }, { replace: true })
}
const statusModel = computed<SiteFeedbackStatus>({ get: () => status.value, set: (v) => setQuery({ status: v }) })
const monthModel = computed<string>({ get: () => month.value, set: (v) => setQuery({ month: v }) })

/* The button goes with the notice it stands in; the focus goes to the select it reset. */
function showAllMonths() {
  monthModel.value = ''
  document.getElementById('feedback-month')?.focus()
}

const inMonth = computed(() => siteFeedbackInMonth(props.view.byStatus, month.value))
const tabs = computed(() => inMonth.value.map((b) => ({ value: b.status, label: SITE_FEEDBACK_STATUS_DE[b.status], count: b.groups.length })))
const concerns = computed(() => inMonth.value.find((b) => b.status === status.value)?.groups ?? [])
const { visible, shown, more, all } = usePagedList(concerns, PAGE_STEP, [status, month])
</script>

<template>
  <div>
    <ListBox v-if="hasConcerns" class="mt-4">
      <template #tabs>
        <ListTabs v-model="statusModel" :options="tabs" :group-label="LIST.tabs" />
      </template>
      <template #header>
        <div class="sm:w-56">
          <label for="feedback-month" class="sr-only">{{ LIST.month }}</label>
          <TokenSelect id="feedback-month" v-model="monthModel" block>
            <TokenOption value="">{{ LIST.allMonths }}</TokenOption>
            <TokenOption v-for="m in months" :key="m" :value="m">{{ monthLabelDe(m) }}</TokenOption>
          </TokenSelect>
        </div>
        <p v-if="SITE_FEEDBACK_STATUS_NOTE_DE[status]" class="text-sm text-ink-secondary">
          {{ SITE_FEEDBACK_STATUS_NOTE_DE[status] }}
        </p>
        <!-- The tab's count says it to the eye. -->
        <p class="sr-only" aria-live="polite">{{ LIST.shown(concerns.length) }}</p>
      </template>
      <div v-if="concerns.length" class="divide-y divide-hairline">
        <SiteFeedbackGroupsItem v-for="concern in shown" :key="concern.group.id" :concern="concern" />
      </div>
      <ListBoxNotice v-else :title="LIST.empty(status, month)">
        <template v-if="month" #action>
          <button type="button" class="link-inline text-sm" @click="showAllMonths()">{{ LIST.allMonths }}</button>
        </template>
      </ListBoxNotice>
      <ListMore
        v-if="concerns.length"
        :visible="visible"
        :total="concerns.length"
        :step="PAGE_STEP"
        @more="more()"
        @all="all()"
      />
    </ListBox>

    <!-- Right under the list, as a credit line stands under its
         list (`SectionCredits`): it is about the concerns and nothing else
         on the page; the figures below are counted. -->
    <p v-if="hasConcerns" class="mt-3 text-xs leading-relaxed text-ink-muted">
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
