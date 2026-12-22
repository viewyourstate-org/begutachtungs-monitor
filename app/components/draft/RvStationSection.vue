<script setup lang="ts">
import { SECTION_ID } from '~/utils/detailPage'
import { comparisonValuesClaimDe, type OwnClaim } from '#shared/utils/sectionClaims'
import type { DraftDetail, RvStatementsResponse } from '#shared/types'
import type { RvStationView } from '~/utils/outcomes'
import { COMMITTEE_MOTION_NOT_COMPARED_DE, motionComparedOnDraftRoot, motionPagePath, routeWordDe } from '#shared/utils/motionPath'
import { formatDateDe } from '#shared/utils/format'
import { moversNoteDe } from '#shared/utils/clubs'
import { lawsBeyondLeadDe, type LawsBeyondDraft } from '~/utils/soleMotion'
import {
  namedInRvSourceDe,
  relatedGpSuffixDe,
} from '~/utils/outcomes'
import { CHECK_DE, checkLinkDe } from '#shared/utils/bedingungen'
import { parliamentDocumentSource, risSource } from '#shared/utils/provenance'
import { listSeparatorDe } from '~/utils/geltendeFassung'
import { PARLIAMENT_HISTORY_SOURCES } from '~/utils/spine'
import { TERMS } from '~/utils/terms'
import { blgNrDe, citeLineDe } from '#shared/utils/citations'

/**
 * „Die Regierungsvorlage" of the draft page, in both outcomes
 * (04.10.2026, out of the page).
 *
 * The station that had no home: the Regierungsvorlage lived as a
 * sub-heading inside the Begutachtung, which made the outcome read as an
 * appendix to the stage before it. The bar's "bisher keine" row links here,
 * where the base rate explains what waiting means. Present in both outcomes
 * — that is the framing rule: the win and the non-win get the same section,
 * the same form, the same weight.
 *
 * The page decides whether it renders (`sections.rv`, which the bar's
 * anchors read too); what it shows is `view` (`rvStationView`).
 */
const props = defineProps<{
  draft: DraftDetail
  view: RvStationView
  /** The Vorlage's own Stellungnahmen; client-side, absent until loaded. */
  rvStatements: RvStatementsResponse | null | undefined
  /** Parliament takes Stellungnahmen on the Vorlage (for `RvStatements`; the door itself is the page's `PageDoor`). */
  filingOpen: boolean
  /** An Antrag that is this draft (`MotionRecord.sole`): the laws it changes beyond the draft, client-side, null while loading or where none. */
  lawsBeyond?: LawsBeyondDraft | null
}>()

/* An Antrag that is this one draft (22.12.2026, `MotionRecord.sole`): its
 * page leads here, so the row links Parliament's page of it — the monitor's
 * would lead back — and says who moved it, as its byline did and the list's
 * row does (`moversNoteDe`). */
const sole = computed(() => props.draft.motionRecord?.sole ?? null)
const soleMovers = computed(() => (sole.value?.moverClubs ? moversNoteDe(sole.value.moverClubs) : null))

/* The Vorlage as a footnote cites it (21.10.2026): „RV 525 BlgNR 28. GP" —
 * the period read off the Vorlage's own address, which may lie after the
 * draft's. */
const rvBeilage = computed(() => {
  const e = props.draft.enactment
  const gp = /\/gegenstand\/([IVXLC]+)\//.exec(e?.rvUrl ?? '')?.[1] ?? props.draft.gp
  return e ? { citation: e.rvCitation, gp } : null
})
const rvCite = computed(() => {
  const b = rvBeilage.value
  const cited = b ? blgNrDe('RV', b.citation, b.gp) : null
  return cited && props.draft.enactment ? citeLineDe(cited, props.draft.enactment.rvUrl) : null
})
/* When the Vorlage came against the Frist is its own row since 29.11.2026,
 * under `/zahlen`'s question (`vorlageTimingView`); a Vorlage tabled while
 * the Frist still ran says when there (115/ME), before the comparison shows
 * how little it changed. */

/* The wait's bar stands under the last waiting row: „Beim Ministerium" where
 * the handoff is dated, „Stand" where it is not. */
const wait = computed(() => {
  const rate = props.view.noRvBaseRate
  return rate ? { slot: props.view.facts.some((f) => f.key === 'ressort') ? 'after-ressort' : 'after-stand', rate } : null
})
/* What on the frame is ours, and which „Methode" opens under the credit
 * line (14.11.2026, `SectionCredits` `#method`; until then links to
 * /so-funktionierts):
 *  - `genannt`: the match of title and sentence. „In 298 d.B. genannt" is
 *    a fact row, not a tag, so its definition (`TERMS`) opens here rather
 *    than at the word — and with it how a Vorlage comes to carry two
 *    drafts while Parliament links it to one, which the station's rows
 *    show and do not explain.
 *  - none for the waiting bar's yardstick: its explanation — how many drafts
 *    of the period got a Vorlage at all — left the site on 14.11.2026 by the
 *    maintainer's decision (kept in docs/research/wartezeit-bis-regierungsvorlage.md).
 *    The bar labels its own marks, and the credit still names the period.
 *  - `antrag`: the frame names an Antrag that carried the draft's text
 *    (04.12.2026). The pair is ours, found by wording; how, and with what
 *    share, opens here (`MethodAntragZuordnung`) instead of standing under
 *    the line as a paragraph of its own. */
const credit = computed<{ own: OwnClaim; method: 'genannt' | 'antrag' | null } | null>(() => {
  const v = props.view
  if (v.named) return { own: 'Abgleich der Titel', method: 'genannt' }
  if (v.viaMotion && props.draft.motionPath) return { own: 'Zuordnung', method: 'antrag' }
  if (v.noRvBaseRate) return { own: comparisonValuesClaimDe(v.noRvBaseRate.gp), method: null }
  // „Sagt die Regierungsvorlage, was sie übernommen hat?": the reading or the search is ours; how it
  // was done opens at the fact, the way on to `/zahlen#uebernommen`.
  if (v.takenUp?.own) return { own: v.takenUp.own, method: null }
  return null
})

/* The motion route's note under the frame (`MotionPathNote`): a partial
 * route always; a whole one only for its Einlangen during the Frist, since
 * the frame names it and „Methode" says how it was matched (04.12.2026). */
const motionNote = computed(() => {
  const p = props.draft.motionPath
  return !!p && (!props.view.viaMotion || p.duringFrist)
})
/* Whether anything explains the verdict under „Stand": only beside a verdict, never beside a Vorlage or a running Frist. */
const verdictNotes = computed(() => !props.draft.enactment && !props.draft.active && !!(props.view.context || props.view.motionCheck || motionNote.value))

/* „In 298 d.B. genannt" (14.11.2026): the quote is the Vorlage's
 * Erläuterungen — a free work, the Vorlage's station — beside the Verlauf
 * the frame rests on, and the match of title and sentence is ours. */
/* „Sagt die Regierungsvorlage, was sie übernommen hat?" quotes the same document, where it shows a passage or a search of it. */
/* An Antrag route the frame names (04.12.2026): the match read both
 * Gesetzestexte from Parliament (`routePathsService.ts`), so the line that
 * names the „Zuordnung" ours names them too, each under its own terms. */
/* The laws an Antrag changes beyond the draft are RIS's names and links
 * (22.12.2026, `lawsBeyondDraft`): credited where they stand, as the frame
 * credits the draft's own (`fassungSources`). */
const sources = computed(() =>
  props.view.named || props.view.takenUp?.own
    ? [...PARLIAMENT_HISTORY_SOURCES, parliamentDocumentSource('Erläuterungen', 'rv')]
    : props.view.viaMotion
      ? [
          ...PARLIAMENT_HISTORY_SOURCES,
          parliamentDocumentSource('Gesetzestext des Entwurfs', 'me'),
          parliamentDocumentSource('Gesetzestext des Antrags', 'antrag'),
          ...(props.lawsBeyond?.kind === 'laws' ? [risSource('Geltende Fassung')] : []),
        ]
      : PARLIAMENT_HISTORY_SOURCES,
)
</script>

<template>
  <DetailSection :id="SECTION_ID.rv" heading="Die Regierungsvorlage">
    <!-- The station frame (a card from 01.10.2026, the frame since
         03.10.2026), in both outcomes — the win and the non-win get
         the same form and the same weight (framing rule). Rows only:
         the box carries facts, never prose (the reason the prose box
         went on 18.09.2026), so whatever explains a row stands under
         that row (`after-<key>`; under the frame until 12.12.2026).

         `id="ergebnis"` stays on the frame: the anchor is in circulation.

         No Stellungnahmen count here: the section above IS that number
         (18.09.2026). ME→RV is 1:n, so a split draft's further Vorlagen
         get a row (4 of 132 in the GP-XXVIII corpus). -->
    <!-- The frame and its credit line are one block: the section body
         spaces blocks. `empty:hidden`: with neither, the block would
         still take a gap. -->
    <div class="empty:hidden">
      <FactList
        v-if="view.facts.length"
        id="ergebnis"
        :facts="view.facts"
      >
        <template v-if="draft.enactment" #value-rv>
          <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <ExternalLink
                :href="draft.enactment.rvUrl"
                class="link-inline"
              >Regierungsvorlage {{ draft.enactment.rvCitation }}</ExternalLink><template v-if="draft.enactment.rvDate">, am {{ formatDateDe(draft.enactment.rvDate) }}</template>
            </span>
            <CiteButton v-if="rvCite" :text="rvCite" subject="Die Regierungsvorlage" />
          </p>
        </template>
        <!-- „Kam die Regierungsvorlage vor dem Ende der Begutachtungsfrist?", as
             `/zahlen#vorlage` counts it (`CountedCheck`). -->
        <template v-if="view.vorlageTiming" #value-vorlage-frist>
          <CountedCheck :yardstick="CHECK_DE.vorlage.yardstick" :to="`/zahlen#${CHECK_DE.vorlage.anchor}`" :link-text="checkLinkDe('vorlage', draft.gp)">
            <p>{{ view.vorlageTiming.fact }}</p>
            <p class="mt-0.5 text-ink-secondary">{{ view.vorlageTiming.deadline }}<template v-if="view.vorlageTiming.when"> · {{ view.vorlageTiming.when }}</template></p>
          </CountedCheck>
        </template>
        <!-- „Sagt die Regierungsvorlage, was sie übernommen hat?"
             (29.11.2026): what the Vorlage's Erläuterungen say about the
             Begutachtung, opening its passages in place (`TakenUpFact`). -->
        <template v-if="view.takenUp" #value-uebernommen>
          <TakenUpFact :view="view.takenUp" :gp="draft.gp" />
        </template>
        <template v-if="draft.enactment?.furtherRv.length" #value-weitere>
          <p>
            <template
              v-for="(rv, i) in draft.enactment.furtherRv"
              :key="rv.url"
            ><span v-if="i > 0">, </span><ExternalLink :href="rv.url" class="link-inline">{{ rv.label }}</ExternalLink></template>
          </p>
        </template>
        <template v-if="draft.motionPath && view.viaMotion" #value-antrag>
          <p>
            <!-- The motion's page in the monitor (22.12.2026), which carries Parliament's link itself.
                 Its day of Einlangen, as the Vorlage's row gives its day: the
                 Kundmachung stands in „Im Bundesgesetzblatt", which follows
                 a motion that carries the draft whole (22.12.2026). -->
            <ExternalLink v-if="sole" :href="sole.parliamentUrl" class="link-inline">{{ routeWordDe(draft.motionPath) }} {{ draft.motionPath.motion.citation }}</ExternalLink>
            <NuxtLink v-else :to="motionPagePath(draft.gp, draft.motionPath)" class="link-inline">{{ routeWordDe(draft.motionPath) }} {{ draft.motionPath.motion.citation }}</NuxtLink><template v-if="draft.motionPath.motion.einlangen">, am {{ formatDateDe(draft.motionPath.motion.einlangen) }}</template><template v-if="soleMovers">, {{ soleMovers }}</template>
          </p>
          <!-- What the Antrag changes beyond the draft (22.12.2026): its
               own page listed its laws; here only those the draft does not
               change, once both lists have arrived (`lawsBeyondDraft`). -->
          <p v-if="lawsBeyond?.kind === 'laws'" class="mt-0.5 text-ink-secondary">
            {{ `${lawsBeyondLeadDe(lawsBeyond.laws.length)} ` }}<template v-for="(law, i) in lawsBeyond.laws" :key="law.risUrl ?? law.title">{{ listSeparatorDe(i, lawsBeyond.laws.length) }}<ExternalLink v-if="law.risUrl" :href="law.risUrl" class="link-inline">{{ law.title }}</ExternalLink><span v-else>{{ law.title }}</span></template>
          </p>
          <GapNote v-else-if="lawsBeyond?.kind === 'gap'" :text="lawsBeyond.text" class="mt-0.5" />
        </template>
        <!-- The win side of the same mechanism: the draft that finds a
             lapsed one also finds the one that took its place. -->
        <!-- How long the draft has waited, against how long the last
             closed period waited (`RvWaitBar`), its marks labelled at
             the bar. -->
        <!-- What explains the verdict, under its row „Stand" (12.12.2026:
             until then a block under the frame): what is open, how far the
             search for a motion reaches, a motion that carried part of the
             text or was filed during the Frist, or for „genannt" why no
             comparison follows. Then, where the handoff has no date, the
             wait's bar, which hangs under „Stand" too. -->
        <template v-if="verdictNotes || wait?.slot === 'after-stand'" #after-stand>
          <div v-if="verdictNotes" class="mt-1 space-y-2 text-ink-secondary">
            <GapNote v-if="view.context" :text="view.context" />
            <GapNote v-if="view.motionCheck" :text="view.motionCheck" />
            <MotionPathNote
              v-if="motionNote && draft.motionPath"
              :path="draft.motionPath"
              :gp="draft.gp"
              :deadline="draft.deadline"
            />
          </div>
          <RvWaitBar v-if="wait?.slot === 'after-stand'" :deadline="draft.deadline" :rate="wait.rate" />
        </template>
        <template v-if="wait?.slot === 'after-ressort'" #after-ressort>
          <RvWaitBar :deadline="draft.deadline" :rate="wait.rate" />
        </template>
        <!-- „In 298 d.B. genannt" (14.11.2026): another draft's
             Vorlage names this one. The frame carries the state, never
             prose — and a quote and a link are facts: the sentence that
             names the draft with the document it stands in, and the
             draft Parliament links the Vorlage to, where the Vorlage's
             way on is told. Why no comparison follows is the sentence
             under the frame (`view.context`); how a Vorlage comes to
             carry two drafts is „Methode" in the credit line. -->
        <template v-if="view.named" #value-zitat>
          <p>„{{ view.named.quote }}“</p>
          <p class="mt-1">
            <ExternalLink :href="view.named.explanationsUrl" class="link-inline">{{ namedInRvSourceDe(view.named) }}</ExternalLink>
          </p>
        </template>
        <template v-if="view.named" #value-weiter>
          <template v-if="view.named.linkedDrafts.length">
            <p v-for="l in view.named.linkedDrafts" :key="`${l.gp}-${l.inr}`">
              <NuxtLink
                :to="`/entwuerfe/${l.gp}/${l.inr}`"
                class="link-inline"
              >{{ l.citation }}</NuxtLink>{{ relatedGpSuffixDe(l.gp, draft.gp) }}, {{ l.title }}
            </p>
            <p class="mt-1 text-ink-secondary">Dort steht, wie es mit der Vorlage weiterging.</p>
          </template>
          <p v-else>
            <ExternalLink :href="view.named.rv.url" class="link-inline">Regierungsvorlage {{ view.named.rv.citation }}</ExternalLink>
          </p>
        </template>
        <template v-if="draft.successor" #value-nachfolger>
          <p>
            <NuxtLink
              :to="`/entwuerfe/${draft.successor.gp}/${draft.successor.inr}`"
              class="link-inline"
            >{{ draft.successor.citation }}</NuxtLink>{{ relatedGpSuffixDe(draft.successor.gp, draft.gp) }}, eingelangt am
            {{ formatDateDe(draft.successor.arrivedAt) }}
          </p>
        </template>
      </FactList>
      <!-- No link: the frame's first fact is the Vorlage. -->
      <SectionCredits
        v-if="view.facts.length"
        :sources="sources"
        :marked="false"
        :own="credit?.own"
      >
        <template v-if="credit?.method === 'genannt'" #method>
          <p>{{ TERMS.genannt.definition }}</p>
        </template>
        <template v-else-if="credit?.method === 'antrag' && draft.motionPath" #method>
          <MethodAntragZuordnung :path="draft.motionPath" :also="draft.motionAlsoCarries" />
        </template>
      </SectionCredits>
    </div>
    <!-- The accountability core: what became of the draft, § by §, both
         ways — changed and unchanged alike (framing rule). Only
         once a Regierungsvorlage exists; before that there is nothing to
         hold the draft against. Before the Vorlage's own Stellungnahmen
         since 01.10.2026: the comparison is what led into this station,
         they are the input to the next one. -->
    <!-- Deferred (12.11.2026): asked once the reader comes near. The
         frame above asks for nothing of it since 17.11.2026. -->
    <LawDiffSection
      v-if="draft.enactment"
      :gp="draft.gp"
      :inr="draft.inr"
      deferred
    />
    <!-- Where the draft's text came as a motion that carries it whole
         (22.12.2026, `motionRecord`): the same step, into the motion — what
         is different between the two texts, never what the Antrag „took
         over" or why. The pair is ours, found by wording, and its credit
         line says so. Only an Initiativantrag: a committee's motion is
         not compared on the draft's root, and the sentence why stands in
         its place (`motionComparedOnDraftRoot`). -->
    <LawDiffSection
      v-else-if="draft.motionRecord && draft.motionPath && motionComparedOnDraftRoot(draft.motionRecord.kind)"
      :gp="draft.gp"
      :inr="draft.inr"
      entry="antrag"
      :pairing="{ path: draft.motionPath, also: draft.motionAlsoCarries }"
      deferred
    />
    <GapNote
      v-else-if="draft.motionRecord && draft.motionPath"
      :text="COMMITTEE_MOTION_NOT_COMPARED_DE"
      class="text-sm text-ink-secondary"
    />
    <!-- The second window for input: what was filed on the Vorlage itself,
         through the same panel as the Begutachtung's. Client-side
         data, so the block appears once it is there and says nothing
         while it is not — an empty promise here would read as "none". -->
    <RvStatements
      v-if="draft.enactment && rvStatements"
      :data="rvStatements"
      :filing-open="filingOpen"
    />
    <!-- The second window's door once more, at the end of its station:
         the short card `DetailSection` draws from the page's door
         (`PageDoor.section` „regierungsvorlage"), present whether or
         not the list above has loaded. Where a Stellungnahme goes is
         neither a sentence nor a link here (03.10.2026): the consent to
         publication is asked on Parliament's form, and „kein eigenes
         Verfahren im Ausschuss" beside the button reads as „filing is
         pointless". It opens beside the list instead, next to its
         exception (`RvStatements`, „Was mit ihnen geschieht", since
         14.11.2026). -->
  </DetailSection>
</template>
