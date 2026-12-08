<script setup lang="ts">
/**
 * The debates in plenary at one step (08.12.2026): at the step where they
 * happened — in „Im Parlament" (`ParliamentStationSection`) under the frame
 * of the step's sub-section („Erste Lesung", „Im Nationalrat", „Im
 * Bundesrat", since the section got one per step the same day; under the
 * step's row of one frame before), on an Anliegen in the row „Debatte" of
 * its step — so a frame keeps its few facts to consult
 * (docs/decisions/ui.md, „A box says what one does with it").
 *
 * THE FORM. Each debate is one line in the row, its short fact: „Debatte am
 * 14.10.2021 in der 127. Sitzung: 12 Wortmeldungen". The line is a fold
 * (`Disclosure`, closed): the speeches are a list of objects and up to 52
 * long in one debate (495 d.B. XXVIII), which open would bury the frame's
 * other facts, and the budget's sixteen debates would make the frame a page.
 * Opened, the list stands on the white sheet a list stands on (`ListBox`,
 * „A sheet holds rows"), in Parliament's order, one speech per row: the
 * speaker's name, linked to their page at Parliament, with Klub (and Land in
 * the Bundesrat), the Wortmeldungsart in Parliament's word, and the links to
 * the Stenographisches Protokoll's page and to the video. Above the sheet
 * the term „Wortmeldungsart" opens its definition (`TermNote`): it is how
 * the speaker registered, not how they voted. Rejected: a table with a
 * head (four columns do not fit a phone's frame, and a stacked table is a
 * list again); the list open under the row (the frame would no longer be a
 * few facts); a sub-section „Debatte" of its own under a frame of all steps
 * (the debate would leave the step where it happened, the maintainer's
 * placement — a step's own sub-section keeps it there).
 *
 * Where the Bundesrat's record lists the debate's protocol pages and no
 * speeches, the line links those pages and says nothing about speakers.
 *
 * Several debates of ONE sitting at one step (08.12.2026, the budget's
 * fifteen, 495 d.B. XXVIII) are one fold: „15 Debatten in der 91. Sitzung,
 * 08. bis 10.07.2026: 372 Wortmeldungen". The record does not say what each
 * was about (each links the same agenda), so fifteen identical lines could
 * not be told apart; inside the fold a „Nicht im Monitor" sentence says so
 * and links the agenda, and each debate stands under its label „Debatte 1 ·
 * 08.07.2026 · 28 Wortmeldungen" with its list, no fold inside the fold.
 * Debates of different sittings stay lines of their own.
 *
 * ONE FOLD PER STEP (08.12.2026, maintainer: the lines „floated" between the
 * frame and the comparison). In „Im Parlament" a step's debates stand in one
 * fold like „Dokumente (2)", at the level of the step's other labels
 * (`FoldSection` `sm`, h4): „Debatte (6 Wortmeldungen)" for one debate,
 * „Debatten (15)" for several (one debate per step on 2,225 of 2,245 steps
 * with debates in the caches; two on 4; the budget's 15 to 17 on 16).
 * Inside, a single debate opens with its day and sitting; several stand as
 * before, each under its line. On an Anliegen the same fold stands under the
 * step's frame as an h3 (`level` 3), at the size of the chapter's other
 * sub-sections (08.12.2026, maintainer: the record stood in the frame there
 * and outside it in „Im Parlament", which read as two forms of one thing).
 *
 * No figure per person or per Klub, no order but Parliament's, no filter.
 */
import type { ParliamentDebate } from '#shared/types'
import { type DebateGroup, debateGroupsOf, debateLeadDe, debateSummaryDe, protocolLabelDe, protocolPageDe, sittingDebateLabelDe, sittingGapPartsDe, sittingSummaryDe, speechCountDe } from '~/utils/parliamentRecord'

const props = withDefaults(defineProps<{
  debates: readonly ParliamentDebate[]
  /** One fold for the step's debates; false draws a line per debate (no page uses it since 08.12.2026, kept for a row that names them). */
  fold?: boolean
  /** The fold's heading: an h4 label under a step's h3 („Im Parlament"), an h3 under a step's chapter (an Anliegen). */
  level?: 3 | 4
}>(), { fold: true, level: 4 })

/* „Debatte (6 Wortmeldungen)", „Debatte" without speeches, „Debatten (15)". */
const foldHeading = computed(() => {
  if (props.debates.length !== 1) return `Debatten (${props.debates.length})`
  const n = props.debates[0]!.speeches.length
  return n ? `Debatte (${speechCountDe(n)})` : 'Debatte'
})
/* One debate in the fold: its day and sitting open it, its list follows unfolded. */
const single = computed(() => (props.fold && props.debates.length === 1 && props.debates[0]!.speeches.length ? props.debates[0]! : null))

/* A debate alone, or the debates of one sitting together (`debateGroupsOf`). */
const groups = computed(() => debateGroupsOf(props.debates))
/* The gap's words around the agenda's link, from the sitting's first debate (all link the same agenda). */
const gapOf = (g: Extract<DebateGroup, { kind: 'sitting' }>) => sittingGapPartsDe(g.sitting, g.debates[0]!.agenda)
</script>

<template>
  <!-- „Im Parlament": one fold for the step, its content open inside it (no fold in the fold). -->
  <FoldSection v-if="fold" :heading="foldHeading" :size="level === 3 ? 'lg' : 'sm'" :level="level">
    <div class="space-y-4 pb-2">
      <div class="flex flex-wrap items-center text-sm text-ink-secondary">
        <TermNote term="wortmeldungsart" />
      </div>
      <template v-if="single">
        <p class="text-sm text-ink">{{ debateLeadDe(single) }}</p>
        <SpeechList :speeches="single.speeches" />
      </template>
      <template v-for="(group, i) in groups" v-else :key="i">
        <div v-if="group.kind === 'sitting'" class="space-y-3">
          <p class="text-sm font-medium text-ink">{{ sittingSummaryDe(group) }}</p>
          <GapNote kind="outOfScope" class="text-sm text-ink-secondary">
            {{ gapOf(group).before }}<ExternalLink v-if="gapOf(group).href" :href="gapOf(group).href!" class="link-inline">{{ gapOf(group).link }}</ExternalLink>{{ gapOf(group).after }}
          </GapNote>
          <div v-for="(debate, j) in group.debates" :key="j" class="space-y-2">
            <p class="text-sm font-medium text-ink">{{ sittingDebateLabelDe(j, debate) }}</p>
            <SpeechList :speeches="debate.speeches" />
          </div>
        </div>
        <div v-else-if="group.debate.speeches.length" class="space-y-2">
          <p class="text-sm font-medium text-ink">{{ debateSummaryDe(group.debate) }}</p>
          <SpeechList :speeches="group.debate.speeches" />
        </div>
        <p v-else class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-ink">
          <span>{{ debateLeadDe(group.debate) }}:</span>
          <ExternalLink v-for="(page, k) in group.debate.protocol" :key="k" :href="page.url" class="link-quiet tap-target">{{ k === 0 ? protocolLabelDe(page) : protocolPageDe(page) }}</ExternalLink>
        </p>
      </template>
    </div>
  </FoldSection>
  <!-- On an Anliegen, where the row „Debatte" names them: a line per debate, folded. -->
  <div v-else class="space-y-1">
    <template v-for="(group, i) in groups" :key="i">
      <!-- Several debates of one sitting (the budget's fifteen): one fold,
           the gap first — the record does not say what each was about —,
           then each debate under its label, no fold inside the fold. -->
      <Disclosure v-if="group.kind === 'sitting'">
        <template #summary>{{ sittingSummaryDe(group) }}</template>
        <div class="mt-1 space-y-3 pb-2">
          <GapNote kind="outOfScope" class="text-sm text-ink-secondary">
            {{ gapOf(group).before }}<ExternalLink v-if="gapOf(group).href" :href="gapOf(group).href!" class="link-inline">{{ gapOf(group).link }}</ExternalLink>{{ gapOf(group).after }}
          </GapNote>
          <div class="flex flex-wrap items-center text-sm text-ink-secondary">
            <TermNote term="wortmeldungsart" />
          </div>
          <div v-for="(debate, j) in group.debates" :key="j" class="space-y-2">
            <p class="text-sm font-medium text-ink">{{ sittingDebateLabelDe(j, debate) }}</p>
            <SpeechList :speeches="debate.speeches" />
          </div>
        </div>
      </Disclosure>
      <Disclosure v-else-if="group.debate.speeches.length">
        <template #summary>{{ debateSummaryDe(group.debate) }}</template>
        <div class="mt-1 pb-2">
          <div class="flex flex-wrap items-center text-sm text-ink-secondary">
            <TermNote term="wortmeldungsart" />
          </div>
          <SpeechList class="mt-2" :speeches="group.debate.speeches" />
        </div>
      </Disclosure>
      <!-- The Bundesrat's debate without a speakers' table: its pages, nothing about who spoke. -->
      <p v-else class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-ink">
        <span>{{ debateLeadDe(group.debate) }}:</span>
        <ExternalLink v-for="(page, k) in group.debate.protocol" :key="k" :href="page.url" class="link-quiet tap-target">{{ k === 0 ? protocolLabelDe(page) : protocolPageDe(page) }}</ExternalLink>
      </p>
    </template>
  </div>
</template>
