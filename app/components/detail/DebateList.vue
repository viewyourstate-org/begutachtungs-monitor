<script setup lang="ts">
/**
 * The debates in plenary at one step (08.12.2026), at the step where they
 * happened: in „Im Parlament" (`ParliamentStationSection`) in the step's
 * sub-section („Erste Lesung", „Im Nationalrat", „Im Bundesrat"), on an
 * Anliegen in its step's section (or, placed at no step, under „Weitere
 * Meldungen" at the course's end).
 *
 * ONE FOLD PER STEP. A step's debates stand in one `FoldSection`, like
 * „Dokumente (2)", headed by what it holds (`debateFoldHeadingDe`):
 * „Debatte (6 Wortmeldungen)" for one debate, „Debatte" for one without
 * speeches, „Debatten (15)" for several (one debate per step on 2,225 of
 * 2,245 steps with debates in the caches; two on 4; the budget's 15 to 17
 * on 16). In „Im Parlament" and under „Weitere Meldungen" the fold is a
 * label of the step (`level` 4, h4, `sm`); on an Anliegen's step it is a
 * sub-section of the chapter (`level` 3, h3, `lg`), at the size of the
 * chapter's others. Folded: up to 52 speeches in one debate (495 d.B.
 * XXVIII) would bury the step's other facts and its comparison.
 *
 * INSIDE. The term „Wortmeldungsart" opens its definition first
 * (`TermNote`): how the speaker registered, not how they voted. One debate
 * opens with its day and sitting, its speeches under it. Several stand
 * each under its line „Debatte am 14.10.2021 in der 127. Sitzung: 12
 * Wortmeldungen"; several of ONE sitting (the budget's fifteen) stand
 * together under „15 Debatten in der 91. Sitzung, 08. bis 10.07.2026: 372
 * Wortmeldungen", with a „Nicht im Monitor" sentence that the record does
 * not say what each was about (each links the same agenda, which the
 * sentence links), and each debate under its label „Debatte 1 ·
 * 08.07.2026 · 28 Wortmeldungen". Where the Bundesrat's record lists the
 * debate's protocol pages and no speeches, the line links those pages and
 * says nothing about speakers. No fold inside the fold.
 *
 * SEVERAL DEBATES OF ONE SITTING draw their tables only once the fold has
 * been opened, and keep them after (08.12.2026, maintainer). The budget's
 * page (495 d.B. XXVIII) carried 444 speeches in these tables, some 2,000
 * components a phone had to hydrate before the page answered; the fold's
 * summary, the gap sentence with the agenda, the term and each debate's
 * label stay in the server's HTML. Accepted cost: find-in-page and a
 * reader without JavaScript see the names only once it is opened. A single
 * debate, and debates of different sittings, render as before.
 *
 * THE SPEECHES are a table (`SpeechList`): a row per speech in
 * Parliament's order, its columns name, Klub (and Land), Wortmeldungsart,
 * protocol page and video, under a head; below a sheet of 36rem the rows
 * stack and the head goes. It replaced, the same day, a list of one
 * wrapping line per speech, which was hard to scan: a reader looks down a
 * column for who spoke for or against, or where a speech stands in the
 * minutes. Replaced too: one closed line per debate under the step's frame
 * (`Disclosure`), which floated between the frame and the comparison.
 *
 * No figure per person or per Klub, no order but Parliament's, no filter.
 */
import type { ParliamentDebate } from '#shared/types'
import { type DebateGroup, debateFoldHeadingDe, debateGroupsOf, debateLeadDe, debateSummaryDe, protocolLabelDe, protocolPageDe, sittingDebateLabelDe, sittingGapPartsDe, sittingSummaryDe } from '~/utils/parliamentRecord'

const props = withDefaults(defineProps<{
  debates: readonly ParliamentDebate[]
  /** The fold's heading: an h4 label of a step (`Im Parlament`, „Weitere Meldungen"), an h3 under an Anliegen's step. */
  level?: 3 | 4
}>(), { level: 4 })

const foldHeading = computed(() => debateFoldHeadingDe(props.debates))
/* One debate with speeches: its day and sitting open the fold, its list follows. */
const single = computed(() => (props.debates.length === 1 && props.debates[0]!.speeches.length ? props.debates[0]! : null))

/* Whether the fold has been opened once: the tables of a sitting's several debates wait for it (header). */
const opened = ref(false)
const onToggle = (open: boolean) => {
  if (open) opened.value = true
}

/* A debate alone, or the debates of one sitting together (`debateGroupsOf`). */
const groups = computed(() => debateGroupsOf(props.debates))
/* The gap's words around the agenda's link, from the sitting's first debate (all link the same agenda). */
const gapOf = (g: Extract<DebateGroup, { kind: 'sitting' }>) => sittingGapPartsDe(g.sitting, g.debates[0]!.agenda)
</script>

<template>
  <!-- One fold for the step, its content open inside it (no fold in the fold). -->
  <FoldSection :heading="foldHeading" :size="level === 3 ? 'lg' : 'sm'" :level="level" @toggle="onToggle">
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
            <SpeechList v-if="opened" :speeches="debate.speeches" />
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
</template>
