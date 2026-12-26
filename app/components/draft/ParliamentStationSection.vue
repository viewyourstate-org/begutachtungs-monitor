<script setup lang="ts">
import { SECTION_ID } from '~/utils/detailPage'
import type { DraftDetail, EnactmentInfo, LawStationId } from '#shared/types'
import type { Fact } from '~/components/ui/FactList.vue'
import { LAW_STATION_LABEL, lawStationOf, unlistedVersionsDe, type FirstTextName, type UnlistedSubject } from '#shared/utils/lawStations'
import { beilageCitationDe, blgNrDe, buaCitationDe, citeLineDe, rvCitationDe } from '#shared/utils/citations'
import { PARLIAMENT_RECORD_DE, placedByMonitor, recordSources, recordSubjectDe } from '~/utils/parliamentRecord'
import { PARLIAMENT_PARTS_DE, parliamentParts, type ParliamentPart } from '~/utils/parliamentParts'
import { committeeHearingShown } from '~/utils/committeeHearing'
import { PARLIAMENT_HISTORY_SOURCES, mergedStandDe, parliamentOutcome, parliamentStandDe, type ParliamentFacts, type ParliamentItem } from '~/utils/spine'

/**
 * „Im Parlament" of the draft page (04.10.2026, out of the page).
 *
 * The station exists as soon as a Regierungsvorlage does, not only when
 * parliament amended it: "der Nationalrat hat den Text unverändert
 * beschlossen" IS a finding, and it had no place on this page before. Where
 * change does happen it is the majority case — 52 of the 91 GP-XXVIII
 * drafts that reached a Vorlage were changed again afterwards — and the
 * section carries the texts and, since 01.10.2026, their comparison.
 *
 * ONE SUB-SECTION PER STEP (08.12.2026, maintainer). The section opens with
 * „Stand", the one-glance answer; a motion's own blocks follow (`#item`);
 * then „Erste Lesung", „Im Ausschuss", „Im Nationalrat", „Im Bundesrat",
 * each only where its step happened and has something to say
 * (`parliamentParts`), each in one order — its facts, its debates, the
 * comparison of the text it changed, its articles —; „Weitere Meldungen";
 * the documents; the credit line. It was one frame of rows until then, with
 * the debates and articles under the rows and one comparison of both steps
 * behind a switch under the frame: too long as one frame, and a step's
 * table stood apart from the step.
 *
 * The page decides whether it renders (`sections.parlament`, which the
 * bar's anchors read too) and hands in the Vorlage it renders for.
 */
const props = defineProps<{
  /** What the section reads of the page's item — a draft's `DraftDetail`, or
   *  the record of a Vorlage or Antrag without a Begutachtung (10.11.2026). */
  draft: ParliamentFacts & Pick<DraftDetail, 'gp' | 'inr'>
  /** Whose text parliament had: a Regierungsvorlage (every draft's), an
   *  Antrag or a committee's motion — the frame's sentence and the
   *  documents' citation name it. */
  item?: ParliamentItem
  /** The draft's Regierungsvorlage — `draft.enactment`, known to be there. */
  enactment: EnactmentInfo
  /** Parliament published a changed text, so the bar links the comparison
   *  (`lastParliamentStation`); the page's `comparisonAnchors` reads the same. */
  showDiff: boolean
  /** Parliament's versions, in order (`parliamentTexts`). */
  parliamentTexts: LawStationId[]
  /** The root's API base and first text for the comparison — a draft's by
   *  default (`LawDiffSection`). */
  apiBase?: string
  origin?: 'me' | 'rv' | 'antrag'
  /** The text the Nationalrat got from the draft: an Initiativantrag that
   *  carried it whole (22.12.2026), or its Regierungsvorlage by default —
   *  so no sentence of a pair from the draft names a Vorlage there was
   *  none of (`LawDiffSection`'s `entry`). */
  entry?: 'rv' | 'antrag'
  /** The first text's own name for the comparison, on the page of a
   *  committee's or the Bundesrat's motion (`firstTextNameOf`). */
  firstText?: FirstTextName | null
  /**
   * The item's own blocks stand in `#item` (a motion's page), its
   * Stellungnahmen among them: the door's short card stands under them
   * (`SectionDoors` in `ItemOwnBlocks`), not after the comparison and the
   * documents below (06.12.2026, maintainer).
   */
  doorsInline?: boolean
  /**
   * Where the item's record lists no versions of its text (19.12.2026): the
   * item as the gap names it, with its preposition (`itemVersionsUnlisted`,
   * `draftVersionsUnlisted`); null or absent where it lists them.
   */
  versionsUnlisted?: UnlistedSubject | null
}>()

/* A Miterledigung (14.11.2026): the row „Stand" with the item it joined
 * linked, where the monitor has a page of it (`mergedStandDe`). */
const mergedRow = computed(() => {
  if (parliamentOutcome(props.draft) !== 'merged') return null
  const row = mergedStandDe(props.enactment, props.item)
  return row.link ? row : null
})

/* The one-glance answer (08.12.2026): what Parliament did, in a frame of
 * its own at the section's top — the function the bar's fact line reads
 * (`parliamentStandDe`), so the row and the bar cannot disagree. Everything
 * else stands at its step, below. Where the Vorlage's record could not be
 * read just now, a row „Verlauf" holds that gap (12.12.2026: until then a
 * sentence under the frame). */
const standFacts = computed<Fact[]>(() => [
  { key: 'stand', title: PARLIAMENT_PARTS_DE.stand, text: parliamentStandDe(props.draft, undefined, props.item) },
  ...(props.enactment.rvRecordUnread ? [{ key: 'verlauf', title: 'Verlauf' }] : []),
])

/* The gap where the record lists no versions, after the Nationalrat's
 * Beschluss only: before it, a list not yet there says nothing. */
const unlistedNote = computed(() => {
  if (!props.versionsUnlisted) return null
  const outcome = parliamentOutcome(props.draft)
  return outcome === 'decided' || outcome === 'amended' ? unlistedVersionsDe(props.versionsUnlisted) : null
})

/* One sub-section per step that happened and has something to say
 * (08.12.2026, maintainer; `parliamentParts`): „Erste Lesung", „Im
 * Ausschuss", „Im Nationalrat", „Im Bundesrat". Each in one order: its
 * facts (a frame where it has any), its debates, the comparison of the text
 * it changed, its articles. The articles placed at no step close the record
 * under „Weitere Meldungen". An item not debated yet has no debate and no
 * sentence about it: no gap. */
const view = computed(() => parliamentParts(props.enactment, {
  parliamentTexts: props.parliamentTexts,
  showDiff: props.showDiff,
  origin: props.origin,
}))
/* The facts whose value carries links or is a gap fill the frame's value slot. */
const linkedFacts = (part: ParliamentPart) => part.facts.filter((f) => f.parts?.length)
const gapFacts = (part: ParliamentPart) => part.facts.filter((f) => f.gap)

const allArticles = computed(() => props.enactment.articles ?? [])
const allDebates = computed(() => props.enactment.debates ?? [])
/* Each list carries its source in the credit line beside the Verlauf: the
 * Parlamentskorrespondenz, the Stenographische Protokolle (`recordSources`). */
const recordCredits = computed(() => recordSources({ debates: allDebates.value, articles: allArticles.value }))
const creditSources = computed(() => [...PARLIAMENT_HISTORY_SOURCES, ...recordCredits.value])
/* „Zuordnung: Gesetzgebungsmonitor" only where an article shown was placed by the monitor. */
const placed = computed(() => placedByMonitor(allArticles.value))
/* Whether the committee heard Auskunftspersonen (08.12.2026): its „Methode"
 * entry where the committee's sub-section says it, or says why it cannot —
 * not where the report does not mention a hearing, since the sub-section
 * then says nothing. Only with the report's row: the reading is of that
 * report. */
const hearingShown = computed(() => Boolean(props.enactment.committeeReport) && committeeHearingShown(props.enactment.committeeHearing))
/* How the committee voted (26.12.2026), or why it is not known: wherever its row stands. */
const committeeVoteShown = computed(() => view.value.parts.some((part) => part.facts.some((f) => f.key === 'abstimmung')))
const committeeRefused = computed(() => {
  const vote = props.enactment.committeeVote
  return Boolean(vote?.votes && vote.refused)
})

/* Parliament's versions under the names the comparisons above them use —
 * „Ausschussfassung", not upstream's „Geändert im Ausschuss" (01.10.2026):
 * in a fold under comparisons whose source lines say „Ausschussfassung",
 * the same document must not carry a second name. A title upstream gives
 * that is no station keeps its own. */
/* What the versions are cited as: they are the Vorlage's texts, not the
 * draft's. Its period read off its own address — a Vorlage can come in the
 * period after its draft (`rvInLaterGp`). */
const citeAs = computed(() => {
  const e = props.enactment
  if (!e.rvCitation) return undefined
  const gp = /\/gegenstand\/([IVXLC]+)\//.exec(e.rvUrl)?.[1] ?? props.draft.gp
  // An Antrag is no Beilage: no „BlgNR" form to cite it by. A committee's
  // motion is, cited as the Bundesgesetzblatt cites it (`buaCitationDe`).
  if (props.item === 'ausschussantrag') return buaCitationDe(e.rvCitation, gp)
  // A motion of the Bundesrat: the bare Beilage, never „RV" (`beilageCitationDe`).
  if (props.item === 'bundesratsantrag') return beilageCitationDe(e.rvCitation, gp)
  return props.item === 'antrag' ? `Antrag ${e.rvCitation} ${gp}. GP` : rvCitationDe(e.rvCitation, gp)
})

/* „AB 567 BlgNR 28. GP, <link>" — the committee report as a footnote
 * cites it, the period read off its own address (21.10.2026). */
const abCite = computed(() => {
  const r = props.enactment.committeeReport
  const gp = /\/gegenstand\/([IVXLC]+)\//.exec(r?.url ?? '')?.[1] ?? props.draft.gp
  const cited = r ? blgNrDe('AB', r.label, gp) : null
  return cited && r ? citeLineDe(cited, r.url) : null
})

const documents = computed(() =>
  (props.draft.textEvolution ?? []).map((doc) => {
    const station = lawStationOf(doc.title)
    return station ? { ...doc, title: LAW_STATION_LABEL[station] } : doc
  }),
)
</script>

<template>
  <DetailSection :id="SECTION_ID.parlament" heading="Im Parlament" :doors-inline="doorsInline">
    <!-- „Stand", the one-glance answer (a frame of its own since
         08.12.2026; the station frame's first row from 01.10.2026).

         The outcome is the same function the bar's fact line uses
         (`app/utils/spine.ts`), so the two can never disagree. "lapsed"
         says what happened and not why: we observe the end of the GP,
         never the reason for it. The same holds for the four outcomes
         read off the house status since 23.09.2026 — each names the
         step, none of them a motive, and upstream's own wording for it
         is never printed. -->
    <FactList :facts="standFacts">
      <template v-if="mergedRow?.link" #value-stand>
        {{ mergedRow.lead }}<NuxtLink :to="mergedRow.link.href" class="link-inline">{{ mergedRow.link.label }}</NuxtLink>{{ mergedRow.tail }}
      </template>
      <!-- The Vorlage's record could not be read just now: what Parliament
           did after its arrival is missing for that reason, said once. -->
      <template v-if="enactment.rvRecordUnread" #value-verlauf>
        <GapNote kind="unavailable" :text="PARLIAMENT_RECORD_DE.recordUnread(recordSubjectDe(item))" />
      </template>
    </FactList>
    <!-- No list of the text's versions on the item's record (19.12.2026):
         „Stand" then says nothing about the text (framing.md, „Text
         unverändert beschlossen" needs a text list), and this says why —
         once the Nationalrat decided, where a committee's text would be. -->
    <GapNote v-if="unlistedNote" :text="unlistedNote" class="mt-3 text-sm" />
    <!-- On a motion's own page (16.11.2026): the motion itself — what it
         would change, its documents, the Stellungnahmen on it and the door
         (`ItemOwnBlocks`). A motion enters at this station, so its text
         stands in this section, after the state and before what
         Parliament did to it. Empty on every other page. -->
    <slot name="item" />
    <!-- Each step that happened and has something to say (08.12.2026,
         `parliamentParts`), in one order: its facts, its debates, the
         comparison of the text it changed, its articles. An id each, so a
         step can be linked; no `#` link at a sub-section's h3
         (`SectionHeading`). -->
    <PageSubsection v-for="part in view.parts" :id="part.id" :key="part.key" :heading="part.heading">
      <div class="space-y-5">
        <!-- The step's facts. The plenary's vote names the reading: one vote
             on the whole bill at the end. The committee's own stands under
             its step (26.12.2026) and is often another; nothing says so in
             words, because why is not in the data. A club can vote against
             the bill and still have put a change into the text compared
             below, so the two facts are neighbours, never a cause and its
             effect. A row is missing rather than vaguer where upstream kept
             no club list and not its word „Einstimmig" (`parseVote`), and
             where the Verlauf names no motion — never „keine". -->
        <FactList v-if="part.facts.length" :facts="part.facts">
          <template v-if="part.key === 'ausschuss' && enactment.committeeReport" #value-bericht>
            <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ExternalLink :href="enactment.committeeReport.url" class="link-inline">{{ enactment.committeeReport.label }}</ExternalLink>
              <CiteButton v-if="abCite" :text="abCite" subject="Den Ausschussbericht" />
            </span>
            <!-- Whether the committee heard Auskunftspersonen, read from this
                 report (08.12.2026): the sentence, or why it is not known. -->
            <CommitteeHearingNote v-if="enactment.committeeHearing" :hearing="enactment.committeeHearing" gap />
          </template>
          <!-- A vote that is not known, and why. -->
          <template v-for="fact in gapFacts(part)" :key="fact.key" #[`value-${fact.key}`]>
            <GapNote :kind="fact.gap!.kind" :text="fact.gap!.text" />
          </template>
          <!-- Each Abänderungsantrag by number and its movers by Klub, the
               Klubs' shared act (docs/decisions/legal.md, „A holder of
               public office is named …"); the Bundesrat's Einspruch with
               its own item linked. -->
          <template v-for="fact in linkedFacts(part)" :key="fact.key" #[`value-${fact.key}`]>
            <template v-for="(piece, i) in fact.parts" :key="i"><ExternalLink v-if="piece.href" :href="piece.href" class="link-inline">{{ piece.text }}</ExternalLink><template v-else>{{ piece.text }}</template></template>
          </template>
        </FactList>
        <!-- Its debates in plenary, one fold for the step (`DebateList`). -->
        <DebateList v-if="part.record.debates.length" :debates="part.record.debates" />
        <!-- The text this step changed, exactly its pair (`lawDiffSteps`):
             the committee's Vorlage → Ausschussfassung, the plenary's
             Ausschussfassung → Plenarfassung. Deferred: below most readers'
             scroll, two more documents each. The note on a text changed
             after the Bundesrat's Einspruch over the last one only. -->
        <LawDiffSection
          v-if="part.comparison"
          :gp="draft.gp"
          :inr="draft.inr"
          :scope="part.comparison"
          :level="4"
          :parliament-texts="parliamentTexts"
          :api-base="apiBase"
          :origin="origin"
          :entry="entry"
          :first-text="firstText"
          :changed-after-objection="part.changedAfterObjection"
          deferred
        />
        <!-- Its articles, open (`CorrespondenceList`), under their label. -->
        <PageSubsection v-if="part.record.articles.length" :heading="PARLIAMENT_RECORD_DE.articlesLabel" :level="4">
          <CorrespondenceList :articles="part.record.articles" :more-href="enactment.rvUrl" />
        </PageSubsection>
      </div>
    </PageSubsection>
    <!-- The articles placed at no step, so none is dropped. -->
    <PageSubsection v-if="view.unplaced" :heading="PARLIAMENT_RECORD_DE.unplacedTitle">
      <CorrespondenceList :articles="view.unplaced.articles" :more-href="enactment.rvUrl" />
    </PageSubsection>
    <!-- The versions themselves, folded at the end as under „Der
         Entwurf" (01.10.2026): the documents are what a citing or
         downloading reader looks for, and that reader expects them
         last. Named as the comparisons name them (`documents` above).
         The Regierungsvorlage itself is not among them: the section
         above offers it. -->
    <FoldSection
      v-if="documents.length"
      :heading="`Dokumente (${documents.length})`"
    >
      <div class="pb-2">
        <DocumentList :documents="documents" :cite-as="citeAs" />
      </div>
    </FoldSection>
    <!-- Where the section's facts, debates and articles come from: ONE
         credit line under the whole section (08.12.2026). Every frame of
         it reads Parliament's Verlauf, the debates the Stenographische
         Protokolle, the articles the Parlamentskorrespondenz, and the
         „Methode" explains how they are placed across the steps; a line
         per sub-section would repeat the same sources up to five times.
         The comparisons carry their own, at their tables. Under the frame
         (one frame) until then. -->
    <SectionCredits :sources="creditSources" :marked="false" :own="placed ? PARLIAMENT_RECORD_DE.creditPlacement : undefined">
      <ExternalLink :href="enactment.rvUrl" class="link-muted">Verlauf</ExternalLink>
      <span v-for="source in recordCredits" :key="source.what">{{ source.what }}</span>
      <template v-if="allArticles.length || allDebates.length || hearingShown || committeeVoteShown" #method>
        <MethodParlamentsbericht
          :articles="allArticles.length > 0"
          :placed="placed"
          :debates="allDebates.length > 0"
          :hearing="hearingShown"
          :committee-vote="committeeVoteShown"
          :committee-refused="committeeRefused"
          :arrival-at="PARLIAMENT_RECORD_DE.arrivalAt.parlament"
        />
      </template>
    </SectionCredits>
  </DetailSection>
</template>
