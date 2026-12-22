<script setup lang="ts">
import { SECTION_ID } from '~/utils/detailPage'
import type { BgblLawsResponse, EnactmentInfo, LawStationId, MotionPath } from '#shared/types'
import type { FirstTextName } from '#shared/utils/lawStations'
import type { Fact } from '~/components/ui/FactList.vue'
import { bgblEliUrl, bgblLinkSetAsideDe, bgblShortDe, citeLineDe } from '#shared/utils/citations'
import { formatDateDe } from '#shared/utils/format'
import { fassungFacts, fassungSources } from '~/utils/geltendeFassung'
import { parliamentDocumentSource } from '#shared/utils/provenance'

/**
 * „Im Bundesgesetzblatt" of the draft page (04.10.2026, out of the page).
 *
 * Short by design: the end of the story, and one line is all of it. It used
 * to be a line inside the Regierungsvorlage card, where the law itself was a
 * footnote to the draft for it. Since 21.10.2026 it also carries the
 * "so steht das Gesetz heute" link into RIS Bundesrecht it was planned for:
 * „Geltende Fassung", one link per law the BGBl changed.
 *
 * Also where the Vorlage's own Beschluss was not promulgated and Parliament
 * names the Antrag that replaced it, once that Antrag is in the
 * Bundesgesetzblatt (80 d.B. → 416/A → BGBl. I Nr. 65/2025,
 * 03.10.2026): the text did become law, on a route Parliament states. The
 * section says which route.
 *
 * The page decides whether it renders (`sections.bgbl`, which the bar's
 * anchors read too) and hands in the Vorlage it renders for.
 */
const props = defineProps<{
  /** The draft's Regierungsvorlage, with its own or its successor's BGBl number. */
  enactment: EnactmentInfo
  gp: string
  inr: number
  /** Parliament's versions, in order (`parliamentTexts`). */
  parliamentTexts: LawStationId[]
  /** The item's API base — a draft's by default; the page of a Vorlage or
   *  Antrag without a Begutachtung passes its own (10.11.2026). */
  apiBase?: string
  /** The first text of the procedure, where the whole-way comparison starts
   *  (`lawDiffSteps`): the draft by default. */
  origin?: 'me' | 'rv' | 'antrag'
  /** The text the Nationalrat got from the draft: an Initiativantrag that
   *  carried it whole (22.12.2026), or its Regierungsvorlage by default —
   *  so no sentence of a pair from the draft names a Vorlage there was
   *  none of (`LawDiffSection`'s `entry`). */
  entry?: 'rv' | 'antrag'
  /** The first text's own name for the comparison, on the page of a
   *  committee's or the Bundesrat's motion (`firstTextNameOf`). */
  firstText?: FirstTextName | null
  /** No whole-way comparison, and the one sentence that says why, in its
   *  place: a treaty or an Art.-15a-Vereinbarung, whose Vertragstext the
   *  § comparison does not read (`NO_COMPARISON_DE`,
   *  `treatyComparisonGapDe`). */
  comparisonGap?: string | null
  /** The Initiativantrag that carried the draft whole, matched by wording
   *  (22.12.2026): the Kundmachung here is the Antrag's, so the pair is
   *  ours — „Zuordnung: Begutachtungs-Monitor" with its „Methode", as
   *  under „Die Regierungsvorlage" (`MethodAntragZuordnung`). Null on every
   *  other page. */
  pairing?: { path: MotionPath; also?: { gp: string; inr: number }[] } | null
}>()

const base = computed(() => props.apiBase ?? `/api/drafts/${props.gp}/${props.inr}`)

/* „BGBl. I Nr. 69/2026, https://www.ris.bka.gv.at/eli/bgbl/I/2026/69" — the
 * ELI address, where the link beside it opens the same document through
 * RIS's internal number; the link the reader already has where ELI has none
 * (21.10.2026). */
/* The laws the BGBl changed, each at its geltende Fassung in RIS
 * (21.10.2026; „Kundgemacht" led to the Bundesgesetzblatt alone). Asked
 * for by readers who work with the law as it stands, not with the
 * amendment. Client-side and lazy like „Geltendes Recht" on the draft: the
 * RIS search behind it walks pages for a Sammelgesetz. Read from the BGBl,
 * not the draft's list — Artikel come and go between the two
 * (`ris/bgblLaws.ts`).
 *
 * Asked once the section nears the viewport (12.11.2026,
 * `useNearViewportSection`): the last section of the page, and nothing
 * above it reads the answer. Its facts appear when it arrives, as before. */
const section = useTemplateRef<{ el: HTMLElement | null }>('section')
const root = computed(() => section.value?.el ?? null)
const { data: fassung, status: fassungStatus, execute: executeFassung } = await useFetch<BgblLawsResponse>(
  () => `${base.value}/geltende-fassung`,
  { lazy: true, server: false, immediate: false },
)
useNearViewportSection(root, () => void executeFassung(), () => fassungStatus.value !== 'idle')

/* What „Geltende Fassung" counts, one word for its title and the list's
 * fold (`GeltendeFassungList`); the Verordnung's section counts
 * „Verordnungen". */
const FASSUNG_NOUN = 'Gesetze'

/* „Geltende Fassung", „Aufgehoben", or the note that RIS has not
 * consolidated yet — the same three cases on the Verordnung's section
 * (`app/utils/geltendeFassung.ts`). */
const facts = computed<Fact[]>(() => [{ key: 'kundmachung', title: 'Kundgemacht' }, ...fassungFacts(fassung.value, FASSUNG_NOUN)])
/* With a pairing, the two texts the match read, each under its own terms,
 * as the line under „Die Regierungsvorlage" names them. */
const credits = computed(() => [
  ...fassungSources(fassung.value),
  ...(props.pairing ? [parliamentDocumentSource('Gesetzestext des Entwurfs', 'me'), parliamentDocumentSource('Gesetzestext des Antrags', 'antrag')] : []),
])

function bgblCite(number: string | null, risUrl: string | null): string | null {
  if (!number) return null
  const url = bgblEliUrl(number) ?? risUrl
  return url ? citeLineDe(bgblShortDe(number) ?? number, url) : null
}
</script>

<template>
  <DetailSection :id="SECTION_ID.bgbl" ref="section" heading="Im Bundesgesetzblatt">
    <div>
      <FactList :facts="facts">
        <template #value-kundmachung>
          <!-- Flex rows like every line with „Zitieren": the button's
               overhang (`CiteButton`) centres on the line only in one. -->
          <p v-if="enactment.bgblNumber" class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <ExternalLink
                v-if="enactment.bgblRisUrl"
                :href="enactment.bgblRisUrl"
                class="link-inline"
              >{{ enactment.bgblNumber }}</ExternalLink><span v-else>{{ enactment.bgblNumber }}</span><template v-if="enactment.bgblDate">, {{ formatDateDe(enactment.bgblDate) }}</template>
            </span>
            <CiteButton
              v-if="bgblCite(enactment.bgblNumber, enactment.bgblRisUrl)"
              :text="bgblCite(enactment.bgblNumber, enactment.bgblRisUrl)!"
              subject="Das Bundesgesetzblatt"
            />
          </p>
          <p v-else-if="enactment.successor?.bgblNumber" class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <ExternalLink
                v-if="enactment.successor.bgblRisUrl"
                :href="enactment.successor.bgblRisUrl"
                class="link-inline"
              >{{ enactment.successor.bgblNumber }}</ExternalLink><span v-else>{{ enactment.successor.bgblNumber }}</span><template v-if="enactment.successor.bgblDate">, {{ formatDateDe(enactment.successor.bgblDate) }}</template>,
              über Initiativantrag
              <ExternalLink :href="enactment.successor.url" class="link-inline">{{ enactment.successor.citation }}</ExternalLink>
            </span>
            <CiteButton
              v-if="bgblCite(enactment.successor.bgblNumber, enactment.successor.bgblRisUrl)"
              :text="bgblCite(enactment.successor.bgblNumber, enactment.successor.bgblRisUrl)!"
              subject="Das Bundesgesetzblatt"
            />
          </p>
          <!-- RIS's key against Parliament's link (`bgblLinkSetAside`): both
               sources named, so the law the comparison reads is explained. -->
          <p v-if="enactment.bgblNumber && enactment.bgblLinkSetAside" class="mt-1 text-sm text-ink-secondary">
            {{ bgblLinkSetAsideDe(enactment.bgblLinkSetAside, enactment.bgblNumber) }}
          </p>
        </template>
        <!-- Only with laws to list. A slot passed at all wins over the
             fact's text (`FactList`), so after a fresh Kundmachung, when
             RIS has not consolidated yet, the title stood over an empty
             list and „Im RIS noch nicht eingearbeitet" never showed. -->
        <template v-if="fassung?.laws.length" #value-fassung>
          <GeltendeFassungList :laws="fassung.laws" :noun="FASSUNG_NOUN" />
        </template>
      </FactList>
      <!-- Which version the links open is provenance: the credit line under
           the frame, as under „Geltendes Recht" on the draft. Today's, so the
           change this BGBl made is in it — and every one after it. -->
      <SectionCredits v-if="credits.length" :sources="credits" :marked="false" :own="pairing ? 'Zuordnung' : undefined">
        <span v-if="fassung?.laws.length">Verlinkt in der heute geltenden Fassung</span>
        <template v-if="pairing" #method>
          <MethodAntragZuordnung :path="pairing.path" :also="pairing.also" />
        </template>
      </SectionCredits>
    </div>
    <!-- The one comparison that is no step: the whole way from the draft
         to the law, at the station where „what became of it" can first
         be answered in full (`lawDiffSteps`, 01.10.2026). The steps and
         who took them stand in the sections above. Deferred, as the
         parliament's. -->
    <!-- Only for the Vorlage's own Kundmachung. The comparison finds
         it by the same rule as this section (`kundmachungOfItem`,
         `risSetsAsideLink`), and a successor Antrag is a text of its own: holding the
         Vorlage against it would compare two different bills. -->
    <!-- What the Länder made of it, where the draft's Grundsatzgesetz
         names it as its origin: the page's own block for it,
         passed in by the page. -->
    <slot />
    <!-- Where it cannot run, the sentence that says why stands in its
         place, under the Kundmachung it would have compared against. -->
    <GapNote v-if="enactment.bgblNumber && comparisonGap" :text="comparisonGap" class="text-sm text-ink-secondary" />
    <LawDiffSection
      v-else-if="enactment.bgblNumber"
      :gp="gp"
      :inr="inr"
      scope="bgbl"
      :parliament-texts="parliamentTexts"
      :api-base="apiBase"
      :origin="origin"
      :entry="entry"
      :first-text="firstText"
      :pairing="pairing"
      deferred
    />
  </DetailSection>
</template>
