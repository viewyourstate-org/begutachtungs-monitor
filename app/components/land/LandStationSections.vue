<script setup lang="ts">
import type { LandChainGap, LandCode, LandConsultation, LandDraftKind, LandEnacted, LandLandtag, LandLawLinkedDoc, LandLawOfDraft, LandLawRoute, LandTextStation } from '#shared/types'
import type { Fact } from '~/components/ui/FactList.vue'
import { SECTION_ID } from '~/utils/detailPage'
import type { LandStationView } from '~/utils/landStationView'
import { citeLineDe } from '#shared/utils/citations'
import { formatDateDe } from '#shared/utils/format'
import { LAND_LGBL_NOT_COMPARED, LAND_NAMES_LGBL, landtagPairOf, landVoteGapDe, lgblByBeschlussDe } from '#shared/utils/laender'
import { risSource } from '#shared/utils/provenance'
import { LAND_ADDRESSES, type LandAddresses } from '#shared/utils/quellenAdressen'
import { afterFristDe, landFirstTextToLgbl, landRouteNumberDe } from '~/utils/spine'
import { LAND_GAP_ROWS_DE, landEnactedRow, landFurtherLaws, landLgblFoundDe, landStageGapOf, landVorlageGap, type LandGap } from '~/utils/landDraftFacts'

/**
 * The stations after a Land's Begutachtung, one section each, as the
 * Ministerialentwurf's page has them (22.10.2026): „Die Regierungsvorlage",
 * „Im Landtag", „Im Landesgesetzblatt" — so each row of the bar lands on a
 * heading with its own name.
 * Which of them render, the page's view says (`landStationView`), and the
 * page's rail links exactly those (`landStationAnchors`); whether this is a
 * law's page and whether the record is RIS's fields, the view says too.
 *
 * The page of a Land's draft and the page of a Land's law without a draft
 * (`LandLawPage`) both draw these sections, since 06.12.2026: until then the
 * law page drew its own „Im Landtag" and „Im Landesgesetzblatt", with other
 * row names for the same facts („Beschluss" for „Stand" and „Abstimmung"),
 * its Vorlage as a row „Eingebracht" under „Im Landtag" and no chapter of
 * its own, and the Landtag's record as a bare list. What RIS adds to a law
 * comes in `law`: how it came in where it was no Vorlage, and on a law's
 * page the Landtag's materials.
 *
 * Until 22.10.2026 the three stood in one section, the Landtag's record
 * as it lists itself. Two reasons took them apart: the Vorlage carries a
 * fact the list only implied — how it stood to the Frist, which on
 * 16120 was ten days BEFORE it ended — and the Kundmachung will exist
 * without any Landtag record once the Landesgesetzblatt is searched for the
 * other Länder. „Im Landtag" then became
 * what „Im Parlament" is (22.10.2026): a frame of the facts — committee,
 * report, motions, vote — with the whole record folded under it, in the
 * Landtag's order and words.
 *
 * No reading of ours: the record's words, its dates, its links — with one
 * exception, said where it stands: a Kundmachung the monitor found itself
 * (`via: 'suche'`).
 */
const props = defineProps<{
  /** Which sections render (`landStationView`). */
  view: LandStationView
  land: LandCode
  landName: string
  /** The page's address in the comparison API: a draft's number, or a law's `lgbl/<year>/<nr>`. */
  number: string
  /** What the Landtag did, read from the record (`ooeLandtagOf`, `salzburgLandtag`, RIS's fields). */
  landtag: LandLandtag | null
  /** The comparisons the texts allow (`LandDraftDetail.comparisons`, `LandLawDetail.comparisons`): rendered where their station is, and only these. */
  comparisons: [LandTextStation, LandTextStation][]
  kind?: LandDraftKind
  /** The page's item as it cites it, for „Zitieren" at a unit of the comparisons. */
  citeAs?: string
  /** The draft's Begutachtung, for how the Vorlage stood to its Frist; a law's page has none. */
  frist?: { startedAt: string | null; deadline: string | null }
  /**
   * Where the monitor's join of the Landtag's documents stopped short
   * (`LandDraftDetail.chainGap`, Steiermark): said in the section of the
   * station it stopped at, where that section has nothing else to show.
   */
  chainGap?: LandChainGap | null
  /** How the draft was enacted, where the Land names its Landesgesetzblatt under it (`LandDraftDetail.enacted`, Burgenland). */
  enacted?: LandEnacted | null
  /** The other laws of the same draft (`LandConsultation.furtherLaws`). */
  furtherLaws?: readonly LandLawOfDraft[]
  /** Whether RIS answered for the draft's Landesgesetzblatt (`LandConsultation.lgblSearch`). */
  lgblSearch?: LandConsultation['lgblSearch']
  /** What RIS says of the law: on a law's page, and on a draft's whose Land names its Landesgesetzblatt (`enacted`). */
  law?: {
    route: LandLawRoute | null
    materials?: LandLawLinkedDoc | null
    materialsText?: string | null
  }
}>()

/* Whether the server offers this pair. */
const offers = (from: LandTextStation, to: LandTextStation) => props.comparisons.some(([a, b]) => a === from && b === to)
const isLaw = computed(() => props.view.page === 'law')
const fromRis = computed(() => props.view.recordFrom === 'ris')
const landCreditDe = computed(() => `Quelle: Land ${props.landName}, beim Entwurf`)
/* The Land names a Landesgesetzblatt RIS does not hold (`LandEnacted.from`): its number and file are the Land's, and nothing is read from it. */
const lgblNotInRis = computed(() => props.view.recordFrom === 'land')
/* The Land's page of the draft, with a document per station and the days of none but the Kundmachung (Vorarlberg). */
const ofProject = computed(() => props.view.recordFrom === 'project')
/* Where the record's facts come from, under „Im Landtag" and under the
   Vorlage's facts, which come from the same record. */
const recordCreditDe = computed(() => {
  // Where no Landtag document is read: RIS's fields about the Landesgesetzblatt, or the Land's line under the draft.
  if (fromRis.value) return 'Quelle: RIS, Angaben zum Landesgesetzblatt'
  if (lgblNotInRis.value) return landCreditDe.value
  // Oberösterreich's Landtag keeps a record of every step; Salzburg's facts
  // are read off the Landesgesetzblatt's links in RIS and the committee's
  // report (`texts/salzburgLandtag.ts`).
  if (props.land === 'sbg') return 'Quelle: Bericht des Ausschusses, mit Regierungsvorlage und Landesgesetzblatt im Rechtsinformationssystem verknüpft'
  // Kärnten's Vorlagen and Beschlüsse stand on the Land's own pages, joined to the draft by its Geschäftszahl (`kaernten.ts`).
  if (props.land === 'ktn') return 'Quelle: Seiten des Verfassungsdienstes des Landes Kärnten, über die Geschäftszahl des Entwurfs zugeordnet'
  // Steiermark's Vorlage and Beschluss stand in its Landtag's PALLAST, joined to the draft by its Geschäftszahl and title (`stmkLandtag.ts`).
  if (props.land === 'stmk') return 'Quelle: Landtag Steiermark, über die Geschäftszahl und den Titel des Entwurfs zugeordnet'
  if (ofProject.value) return `Quelle: Land ${props.landName}, Seite des Gesetzesvorhabens`
  return `Quelle: Landtag ${props.landName}, wie er das Verfahren selbst verzeichnet`
})

const rvStep = computed(() => props.view.rv?.step ?? null)
/* How the Vorlage is cited: from the record's own words — „Beilage
   1454/2026" (Oberösterreich), „Nr 148 der Beilagen (6. Session der 16. GP)"
   (Salzburg) — or, on a law's page from RIS, by the number RIS gives
   („Nr. 36", „EZ 1409/1", as the rail writes it, `landLawStations`). */
const vorlageName = computed(() => {
  const label = rvStep.value?.label ?? ''
  const ooe = /Beilage\s+(\d+\/\d{4})/.exec(label)?.[1]
  if (ooe) return `Beilage ${ooe}`
  const sbg = /(Nr\s+\d+ der Beilagen(?: \([^)]*\))?)/.exec(label)?.[1]
  if (sbg) return sbg
  // Steiermark: „EZ 1409/1", the Landtag's Einlagezahl (`stmkChainOf`).
  const stmk = /\bEZ\s+\d+(?:\/\d+)?/.exec(label)?.[0]
  if (stmk) return stmk
  // Vorarlberg: „Nr. 162/2026", the number of the Beilage.
  const vbg = /\bNr\. \d+\/\d{4}$/.exec(label)?.[0]
  if (vbg) return vbg
  const n = props.law?.route?.kind === 'vorlage' ? props.law.route.number : null
  return n ? landRouteNumberDe(n) : null
})
const rvFacts = computed<Fact[]>(() => {
  const step = rvStep.value
  if (!step) return []
  const span = props.frist ? afterFristDe(props.frist.deadline, step.date, props.frist.startedAt) : null
  return [
    ...(step.date
      // Kärnten dates its Vorlage by the government's sitting, not by its arrival (`kaernten.ts`).
      ? [{ key: 'eingelangt', title: props.land === 'ktn' ? 'Beschlossen von der Landesregierung' : 'Eingelangt im Landtag', text: span ? `${formatDateDe(step.date)}, ${span}` : formatDateDe(step.date) }]
      : ofProject.value ? [{ key: 'eingelangt', title: 'Eingelangt im Landtag' }] : []),
    // Always: it links the Vorlage, names it, or holds why it has no link
    // (`vorlageGap`). Never „Regierungsvorlage" alone, which repeats the heading.
    { key: 'vorlage', title: 'Die Vorlage' },
  ]
})
/* Why the Vorlage's row has no link, in that row (`landVorlageGap`). */
const vorlageGap = computed(() => (rvStep.value
  ? landVorlageGap({ url: rvStep.value.url ?? null, withheld: withheldLinkDe('zur Regierungsvorlage'), fromRis: fromRis.value })
  : null))
const VORLAGE_ROW: Fact[] = [{ key: 'vorlage', title: 'Die Vorlage' }]
const STAND_ROW: Fact[] = [{ key: 'stand', title: 'Stand' }]
/* The join's gap, where its station's section has nothing else to say (`chainGap`).
   A pure miss (`notFound`) is the search's state, no gap: set plain, never through GapNote. */
const rvGap = computed(() => (!props.view.rv && props.chainGap?.station === 'rv' ? props.chainGap : null))
const landtagGap = computed(() => (!props.view.landtag && props.chainGap?.station === 'parlament' ? props.chainGap : null))
const enactedRow = computed(() => landEnactedRow(props.enacted))
const lgblFacts = computed<Fact[]>(() => [
  ...(enactedRow.value ? [enactedRow.value] : []),
  { key: 'kundmachung', title: 'Kundgemacht' },
  ...(furtherLgbls.value.length ? [{ key: 'weiteres', title: LAND_GAP_ROWS_DE.furtherLaw }] : []),
])
const kundmachung = computed(() => props.view.lgbl?.kundmachung ?? null)
/* Vorarlberg's own file, where RIS was not read or does not hold the number yet (`LandStage.from`). */
const lgblAtLand = computed(() => kundmachung.value?.from === 'land')
/* RIS did not answer: what only it could say is „gerade nicht abrufbar", never the Land's gap. */
const risUnread = computed(() => props.lgblSearch === 'nicht-abrufbar')
/* Where the days stand that the Land's page of the draft does not give (Vorarlberg): the row links there, for a day one click away is no gap (`docs/decisions/ui.md`, „What exists elsewhere is a row of the facts frame, not a gap sentence"). */
const landtagRecord = computed(() => {
  const { landtag }: LandAddresses = LAND_ADDRESSES[props.land]
  return landtag ?? null
})
/* The day of a Beschluss the page knows without it: RIS gives it for a law kundgemacht, the Landtag for any. */
const decisionDayUnread = computed(() => risUnread.value && !!kundmachung.value)
/* What the section takes from the Land's line beside RIS's Landesgesetzblatt: which one it is, and for a Verordnung who enacted it. */
const lgblLandCreditDe = computed(() => {
  if (lgblNotInRis.value) return landCreditDe.value
  if (ofProject.value) return lgblAtLand.value ? recordCreditDe.value : `Zuordnung: Land ${props.landName}`
  return props.enacted ? `${enactedRow.value ? 'Erlassung und Zuordnung' : 'Zuordnung'}: Land ${props.landName}` : null
})
/* Why nothing on a draft's page is held against its Kundmachung, where that is not a matter of how certain it is. */
const lgblNotCompared = computed((): LandGap | null => {
  if (lgblAtLand.value && risUnread.value) return { kind: 'unavailable', text: LAND_GAP_ROWS_DE.lgblTextUnread }
  if (lgblNotInRis.value || lgblAtLand.value) return { kind: 'outOfScope', text: LAND_GAP_ROWS_DE.lgblTextNotInRis }
  return !isLaw.value && LAND_LGBL_NOT_COMPARED.includes(props.land) ? { kind: 'outOfScope', text: LAND_GAP_ROWS_DE.lgblNotCompared } : null
})
const FURTHER_LAW_ROWS: Fact[] = [{ key: 'gesetz', title: 'Gesetz' }, { key: 'stand', title: 'Stand' }, { key: 'vergleich', title: 'Vergleich mit dem Entwurf' }]
const further = computed(() => landFurtherLaws(props.land, props.furtherLaws))
const furtherLgbls = computed(() => further.value.filter((l) => l.lgbl))
/* Why nobody can say what became of the draft (`LandConsultation.stageGap`). */
const stageGap = computed(() => (props.view.lgbl?.gap ? landStageGapOf(props.view.lgbl.gap) : null))
const UNNAMED_LGBL_ROW: Fact[] = [{ key: 'kundgemacht', title: 'Kundgemacht' }]

/* The frame of „Im Landtag", in „Im Parlament"'s order: where it stands,
   how it came in (from RIS's fields, where that is no Vorlage), the committee,
   the motions, the vote, the Landtag's materials. A row is missing where
   the record names nothing — never „keine", which a step the record files
   under another wording would turn into a false negative. The vote is the
   exception (05.12.2026): once the Landtag has decided, the row stays, and
   where the monitor has no vote it says why (`landVoteGapDe`). A committee's
   vote stands in its own row, never as the plenary's (Tirol). A law is
   decided by being one, and a Kundmachung proves the Beschluss
   (`view.landtagDecided`): the section has „Stand" and „Abstimmung" whatever
   the record names. */
const decided = computed(() => !!props.landtag?.decision || props.view.landtagDecided)
const landtagFacts = computed<Fact[]>(() => {
  const l = props.landtag
  if (!l && !props.view.landtagDecided) return []
  const date = l?.decision?.date
  return [
    { key: 'stand', title: 'Stand', text: decided.value ? (date ? `Beschlossen am ${formatDateDe(date)}` : 'Beschlossen') : 'In Behandlung' },
    // A Vorlage has its own section; an Initiativantrag is a step of the Landtag.
    ...(props.law && props.law.route?.kind !== 'vorlage' ? [{ key: 'weg', title: 'Eingebracht' }] : []),
    ...(l?.committee || l?.report ? [{ key: 'ausschuss', title: 'Im Ausschuss' }] : []),
    ...(l?.committeeVote ? [{ key: 'abstimmung-ausschuss', title: 'Abstimmung im Ausschuss', text: l.committeeVote }] : []),
    ...(l?.motions.length ? [{ key: 'antraege', title: l.motions.length > 1 ? 'Anträge' : 'Antrag' }] : []),
    // With its vote, or with the reason for its absence: never an empty row.
    ...(ofProject.value && decided.value && !date ? [{ key: 'tag', title: LAND_GAP_ROWS_DE.decisionDay }] : []),
    ...(decided.value ? [{ key: 'abstimmung', title: 'Abstimmung', text: l?.decision?.vote ?? undefined }] : []),
    ...(props.law?.materials || props.law?.materialsText ? [{ key: 'materialien', title: 'Unterlagen des Landtags' }] : []),
  ]
})
/* Why the Beschluss stands without its vote, in the Land's terms. */
const voteGap = computed(() => (decided.value && !props.landtag?.decision?.vote
  ? landVoteGapDe(props.land, props.landtag ?? { report: null, decision: null }, fromRis.value)
  : null))
/* What the report is cited by, after „Bericht": „Beilage 1420/2026", or Tirol's
   „und Antrag, GZ 396/2026" (`linkText`, the end of its label). */
const reportName = computed(() => {
  const r = props.landtag?.report
  return r ? (r.linkText ?? r.label.replace(/^Ausschussbericht,?\s*/, '')) : null
})
/* „Initiativantrag 547" — how a law came in where it was no Vorlage, in RIS's words. */
const antragName = computed(() => {
  const r = props.law?.route
  return r?.kind === 'antrag' ? (r.number ? `Initiativantrag ${r.number}` : 'Initiativantrag') : ''
})
/* Which text the Vorlage is held against after it (`landtagPairOf`), for the „Methode" of Entwurf → Regierungsvorlage. */
const landtagPair = computed(() => landtagPairOf(props.comparisons))
/* What the Landtag changed against the Kundmachung: from the Vorlage, or from the Initiativantrag (a law's page). */
const toLgbl = computed(() => landFirstTextToLgbl(props.comparisons))
/* A Kundmachung the rail marks reached whose number the record does not give: its day, where it has one. */
const unnamedLgblDate = computed(() => (props.view.lgbl && !props.view.lgbl.kundmachung ? props.view.lgbl.date : null))
/* Why a link RIS gives is not offered (`LandLawRoute.withheld`): it does not land on this item. */
function withheldLinkDe(to: 'zur Regierungsvorlage' | 'zum Initiativantrag'): string | null {
  const w = props.law?.route?.withheld
  if (!w) return null
  return `der Link, den das RIS ${to} angibt. Er führt ${w === 'jahresliste' ? 'zur Liste aller Regierungsvorlagen des Jahres' : 'zu einer Suche im Archiv des Landtags'}.`
}
</script>

<template>
  <!-- „Die Regierungsvorlage", as on the Bund's pages (05.12.2026;
       „Regierungsvorlage" until then). -->
  <DetailSection v-if="view.rv" :id="SECTION_ID.rv" heading="Die Regierungsvorlage">
    <!-- The frame and the sentence that says what it lacks are one block. -->
    <div v-if="rvStep">
      <FactList :facts="rvFacts">
        <!-- The Land's page dates no Vorlage; where the day stands is a row of
             the frame (ui.md, „What exists elsewhere is a row of the facts frame"). -->
        <template v-if="ofProject && !rvStep.date && landtagRecord" #value-eingelangt>
          im <ExternalLink :href="landtagRecord.href" class="link-inline">{{ landtagRecord.label }}</ExternalLink>
        </template>
        <template #value-vorlage>
          <ExternalLink v-if="rvStep.url" :href="rvStep.url" class="link-inline">
            Regierungsvorlage<template v-if="vorlageName">, {{ vorlageName }}</template>
          </ExternalLink>
          <p v-else-if="vorlageName">Regierungsvorlage, {{ vorlageName }}</p>
          <GapNote v-if="vorlageGap" :kind="vorlageGap.kind" :text="vorlageGap.text" :class="vorlageName ? 'text-ink-secondary' : ''" />
          <!-- Its Erläuterungen where the source files them beside it
               (Steiermark's Beilage, `LandProcedureStep.explanations`):
               the Vorlage's, under the Vorlage and its credit, never among
               the draft's documents, which are the Land's. -->
          <p v-if="rvStep.explanations">
            <ExternalLink :href="rvStep.explanations.url" class="link-inline">{{ rvStep.explanations.label }}</ExternalLink>
          </p>
        </template>
      </FactList>
      <!-- The Vorlage's facts are the record's, credited as under „Im
           Landtag" (06.12.2026): on a law's page they stood under that
           credit until they had a section of their own. -->
      <SectionCredits :sources="[]" :marked="false">
        <span>{{ recordCreditDe }}</span>
      </SectionCredits>
    </div>
    <!-- The rail marks the Vorlage reached (a later station is), and the
         record the monitor reads lists none (06.12.2026): the Vorlage's
         row says so (12.12.2026), rather than the rail's row standing
         without one. A record that lists no document proves no absence. -->
    <FactList v-else :facts="VORLAGE_ROW">
      <template #value-vorlage>
        <GapNote kind="unreadable" :text="LAND_GAP_ROWS_DE.vorlageNotFound" />
      </template>
    </FactList>
    <!-- What changed after the Begutachtung: the draft against the
         Vorlage, the comparison the Bund's drafts lead with. -->
    <LandLawDiffSection v-if="offers('entwurf', 'rv')" :land="land" :number="number" :cite-as="citeAs" from="entwurf" to="rv" :kind="kind" :against="landtagPair" :further-laws="further" />
  </DetailSection>

  <!-- Where the monitor's join found no Vorlage, or not one (Steiermark,
       `chainGap`): the section says so in the Vorlage's row, never silence. -->
  <DetailSection v-else-if="rvGap" :id="SECTION_ID.rv" heading="Die Regierungsvorlage">
    <FactList :facts="VORLAGE_ROW">
      <template #value-vorlage>
        <p v-if="rvGap.kind === 'notFound'">{{ rvGap.text }}</p>
        <GapNote v-else :text="rvGap.text" />
      </template>
    </FactList>
  </DetailSection>

  <!-- What the Landtag did, as „Im Parlament" says what Parliament did: a
       frame of facts to consult, each in the record's words, and
       the record itself folded under it — until 22.10.2026 the record WAS
       the section, a ruled log of sittings and agendas in which the
       committee and the vote had to be found. -->
  <DetailSection v-if="view.landtag" :id="SECTION_ID.landtag" heading="Im Landtag">
    <div v-if="landtagFacts.length">
      <FactList :facts="landtagFacts">
        <template v-if="isLaw && !landtag?.decision?.date" #after-stand>
          <GapNote kind="notPublished" text="Den Tag des Beschlusses nennt das RIS für dieses Gesetz nicht." class="mt-1 text-ink-secondary" />
        </template>
        <template v-if="ofProject" #value-tag>
          <GapNote v-if="decisionDayUnread" kind="unavailable" :text="LAND_GAP_ROWS_DE.decisionDayUnread" />
          <template v-else-if="landtagRecord">im <ExternalLink :href="landtagRecord.href" class="link-inline">{{ landtagRecord.label }}</ExternalLink></template>
        </template>
        <template v-if="law" #value-weg>
          <p v-if="law.route">
            Als
            <!-- One string with its space: Vue's whitespace condensing dropped the
                 space before a nested <template> („Initiativantrag547"). -->
            <ExternalLink v-if="law.route.url" :href="law.route.url" class="link-inline">{{ antragName }}</ExternalLink><template v-else>{{ antragName }}</template>
          </p>
          <!-- A missing link proves no absence: the sentence names what RIS lacks and takes no lead word. -->
          <GapNote v-if="law.route && !law.route.url && withheldLinkDe('zum Initiativantrag')" kind="outOfScope" :text="withheldLinkDe('zum Initiativantrag')!" class="text-ink-secondary" />
          <p v-else-if="law.route && !law.route.url" class="text-ink-secondary">Der Initiativantrag ist im RIS nicht verlinkt.</p>
          <!-- What RIS does not name is the source's gap (`GapNote`). -->
          <GapNote v-if="!law.route && lgblNotInRis" kind="outOfScope" :text="LAND_GAP_ROWS_DE.routeNotInRis" class="text-ink-secondary" />
          <GapNote v-else-if="!law.route" kind="notPublished" class="text-ink-secondary">
            Ob das Gesetz als Regierungsvorlage oder als Initiativantrag in den Landtag kam, nennt das RIS {{ land === 'w' ? 'nur bei Initiativanträgen' : 'für dieses Gesetz nicht' }}.
          </GapNote>
        </template>
        <template #value-ausschuss>
          <p v-if="landtag?.committee">
            {{ landtag.committee }}<template v-if="landtag.subcommittee">, mit Unterausschuss</template>
          </p>
          <p v-if="landtag?.report && reportName">
            Bericht
            <ExternalLink v-if="landtag.report.url" :href="landtag.report.url" class="link-inline">{{ reportName }}</ExternalLink><template v-else>{{ reportName }}</template><template v-if="landtag.report.date">, {{ formatDateDe(landtag.report.date) }}</template>
          </p>
          <p v-if="fromRis && landtag?.report && !landtag.report.url" class="text-ink-secondary">Der Bericht ist im RIS nicht verlinkt.</p>
        </template>
        <template v-if="landtag?.motions.length" #value-antraege>
          <ul class="space-y-1">
            <li v-for="(m, i) in landtag.motions" :key="i">
              <LandStepText :step="m" />
            </li>
          </ul>
        </template>
        <template v-if="voteGap" #value-abstimmung>
          <GapNote :text="voteGap" class="text-ink-secondary" />
        </template>
        <template v-if="law" #value-materialien>
          <p v-if="law.materials">
            <ExternalLink :href="law.materials.url" class="link-inline">{{ law.materials.label }}</ExternalLink>
          </p>
          <p v-else-if="law.materialsText">{{ law.materialsText }}</p>
        </template>
      </FactList>
      <SectionCredits :sources="[]" :marked="false">
        <span>{{ recordCreditDe }}</span>
        <!-- The Land's page dates no Beschluss: a law's is RIS's (`vbgProcedure`). -->
        <span v-if="ofProject && landtag?.decision?.date">Tag des Beschlusses: RIS, Angaben zum Landesgesetzblatt</span>
      </SectionCredits>
    </div>
    <!-- What the committee changed: the Vorlage against the text in its
         report. Not against the Kundmachung, which adds the editing for
         publication („Hektar" → „ha") — not the committee's. -->
    <LandLawDiffSection v-if="offers('rv', 'ausschuss')" :land="land" :number="number" :cite-as="citeAs" from="rv" to="ausschuss" :kind="kind" />
    <!-- Where the report carries no text and the Landtag publishes the text
         it passed (Tirol, 12.12.2026), what the Landtag changed: the Vorlage
         against that text, the Plenarfassung, before the editing for
         publication. -->
    <LandLawDiffSection v-if="offers('rv', 'plenum')" :land="land" :number="number" :cite-as="citeAs" from="rv" to="plenum" :kind="kind" />
    <!-- Where neither text is read (Salzburg), what the Landtag changed is
         read against the Kundmachung, the Landtag's own text with the
         editing for publication in it (`texts/stations.ts`); on a law's page
         from the Vorlage or the Initiativantrag. -->
    <LandLawDiffSection v-if="toLgbl" :land="land" :number="number" :cite-as="citeAs" :from="toLgbl" to="lgbl" :kind="kind" />
    <!-- Every step, in the Landtag's order and words: the sittings,
         agendas and Wortprotokolle the frame leaves out — on the sheet the
         Land's Stellungnahmen stand on (`DatedRecord`). The link stays
         where the record puts it, inside the sentence — a step linked as a
         whole has no name a column of its own could carry. Not where the
         record is RIS's fields, which the frame says whole. -->
    <DatedRecord
      v-if="view.record.length"
      :heading="`Alle Schritte im Landtag (${view.record.length})`"
      :rows="view.record"
      :iso-of="(step) => step.date"
      :date-of="(step) => formatDateDe(step.date)"
      :key-of="(_, i) => i"
    >
      <template #row="{ row }">
        <LandStepText :step="row" />
      </template>
    </DatedRecord>
  </DetailSection>

  <!-- Where the join found the Vorlage and no Beschluss on it, or not one
       (Steiermark, `chainGap`): the Landtag's „Stand" holds the gap. -->
  <DetailSection v-else-if="landtagGap" :id="SECTION_ID.landtag" heading="Im Landtag">
    <FactList :facts="STAND_ROW">
      <template #value-stand>
        <p v-if="landtagGap.kind === 'notFound'">{{ landtagGap.text }}</p>
        <GapNote v-else :text="landtagGap.text" />
      </template>
    </FactList>
  </DetailSection>

  <!-- The Kundmachung in RIS, citable, as the Bund's „Im
       Bundesgesetzblatt". From the Landtag's record, the monitor's search,
       or on a law's page RIS itself. -->
  <DetailSection v-if="view.lgbl" :id="SECTION_ID.lgbl" heading="Im Landesgesetzblatt">
    <!-- The rail marks the Kundmachung reached and the record gives its
         day without its number (06.12.2026): the row says so (12.12.2026), rather
         than the row standing without one. -->
    <FactList v-if="stageGap" :facts="STAND_ROW">
      <template #value-stand>
        <GapNote :kind="stageGap.kind" :text="stageGap.text" />
      </template>
    </FactList>
    <div v-else-if="!kundmachung">
      <FactList :facts="UNNAMED_LGBL_ROW">
        <template #value-kundgemacht>
          <p v-if="unnamedLgblDate">am {{ formatDateDe(unnamedLgblDate) }}</p>
          <GapNote kind="unreadable" :text="LAND_GAP_ROWS_DE.lgblNumberNotFound" :class="unnamedLgblDate ? 'text-ink-secondary' : ''" />
        </template>
      </FactList>
      <SectionCredits v-if="unnamedLgblDate" :sources="[]" :marked="false">
        <span>{{ recordCreditDe }}</span>
      </SectionCredits>
    </div>
    <!-- The frame and the sentence that says whose finding it is are one block. -->
    <div v-else>
      <FactList :facts="lgblFacts">
        <template #value-kundmachung>
          <!-- Flex row like every line with „Zitieren" (`CiteButton`). -->
          <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <ExternalLink v-if="kundmachung.url" :href="kundmachung.url" class="link-inline">{{ kundmachung.detail }}</ExternalLink><template v-else>{{ kundmachung.detail }}</template><template v-if="kundmachung.date">, am {{ formatDateDe(kundmachung.date) }}</template>
            </span>
            <CiteButton
              v-if="kundmachung.url"
              :text="citeLineDe(kundmachung.detail, kundmachung.url)"
              subject="Das Landesgesetzblatt"
            />
          </p>
          <GapNote v-if="lgblNotInRis" kind="outOfScope" :text="LAND_GAP_ROWS_DE.lgblDayNotInRis" class="text-ink-secondary" />
        </template>
        <!-- The draft's other laws have a chapter of their own below. -->
        <template v-if="furtherLgbls.length" #value-weiteres>
          <template v-for="(l, i) in furtherLgbls" :key="l.id"><template v-if="i">, </template><a :href="`#${l.id}`" class="link-inline">{{ l.lgbl!.nr }}</a></template>
        </template>
      </FactList>
      <!-- The Landesgesetzblatt is RIS's (CC BY 4.0), its number and link on
           either page kind (06.12.2026; on a draft's page without a credit
           until then). -->
      <SectionCredits :sources="lgblNotInRis || lgblAtLand ? [] : [risSource('Landesgesetzblatt')]" :marked="false">
        <span v-if="lgblLandCreditDe">{{ lgblLandCreditDe }}</span>
      </SectionCredits>
      <!-- Whose finding it is, where the Land does not name it: ours. -->
      <template v-if="kundmachung.via === 'suche'">
        <p v-if="kundmachung.searched" class="mt-3 text-sm text-ink-secondary">
          Die Suche über den Titel fand {{ kundmachung.searched }}. Kundgemacht wurde
          dieser Entwurf aber als {{ kundmachung.detail }}:
          <template v-if="kundmachung.certainBy === 'vorlage'">Die Regierungsvorlage, die das
            Rechtsinformationssystem mit diesem Landesgesetzblatt verknüpft, enthält
            den Text des Entwurfs.</template><template v-else>Dieses Landesgesetzblatt enthält den Text des Entwurfs.</template>
        </p>
        <p v-else-if="kundmachung.certainBy === 'vorlage'" class="mt-3 text-sm text-ink-secondary">
          Vom Monitor über den Titel im Rechtsinformationssystem gefunden und bestätigt:
          Die Regierungsvorlage, die das Rechtsinformationssystem mit diesem
          Landesgesetzblatt verknüpft, enthält den Text des Entwurfs.
        </p>
        <p v-else-if="kundmachung.certainBy === 'wortlaut'" class="mt-3 text-sm text-ink-secondary">
          Vom Monitor über den Titel im Rechtsinformationssystem gefunden und bestätigt:
          Das Landesgesetzblatt enthält den Text des Entwurfs.
        </p>
        <p v-else-if="kundmachung.certainBy === 'kette'" class="mt-3 text-sm text-ink-secondary">
          Vom Monitor über den Titel im Rechtsinformationssystem gefunden und bestätigt:
          Entwurf und Landesgesetzblatt nennen dieselbe letzte Änderung des Gesetzes.
        </p>
        <!-- Kärnten (`ktnKundmachung`): the Land records the Beschluss;
             Steiermark (`lgblOfBeschluss`): the monitor found it in the
             Landtag. Its laws are kundgemacht under that date. The sentence
             per Land: `lgblByBeschlussDe`. -->
        <p v-else-if="kundmachung.certainBy === 'beschluss' && lgblByBeschlussDe(land)" class="mt-3 text-sm text-ink-secondary">
          {{ lgblByBeschlussDe(land) }}
        </p>
        <!-- The search's single candidate, nothing in the texts against it
             (`followsOn`): compared, and said on what it rests. -->
        <p v-else-if="kundmachung.certainBy === 'treffer'" class="mt-3 text-sm text-ink-secondary">
          Vom Monitor über den Titel im Rechtsinformationssystem gefunden: der
          einzige Treffer der Suche, und nichts in den Texten spricht dagegen.
        </p>
        <!-- By title alone, no text confirms it: why the Land does not say
             it (`landLgblFoundDe`), and that it can be wrong where the same
             law changed twice within two years.
             And why nothing is compared against it (23.10.2026): the
             comparisons below it on other drafts would otherwise make its
             absence here read as a gap. -->
        <p v-else class="mt-3 text-sm text-ink-secondary">
          {{ landLgblFoundDe(kundmachung, LAND_NAMES_LGBL.includes(land), kind) }}
          <!-- The missing comparison is the monitor's rule, for every
               Kundmachung of its kind: its gap, by the lead word. -->
          <GapNote v-if="!lgblNotCompared" as="span" kind="outOfScope">
            der Vergleich mit dem Entwurf. Der Monitor vergleicht nur eine
            Kundmachung, deren Zuordnung die Texte bestätigen; diese ist nicht
            bestätigt.
          </GapNote>
        </p>
      </template>
      <GapNote v-if="lgblNotCompared" :kind="lgblNotCompared.kind" :text="lgblNotCompared.text" class="mt-3 text-sm text-ink-secondary" />
    </div>
    <!-- What became of the draft, § by § — only where the Kundmachung is
         certain (`landLawDiffService`): named by the Land, or for Salzburg
         found by us and confirmed by the texts (Regierungsvorlage, the
         Landesgesetzblatt's own text, the promulgation clause). Which, the
         server decides after reading, and
         says so where it does not compare; against a wrong match the
         comparison would report a whole law rewritten. -->
    <LandLawDiffSection v-if="kundmachung && offers('entwurf', 'lgbl')" :land="land" :number="number" :cite-as="citeAs" from="entwurf" to="lgbl" :kind="kind" :further-laws="further" />
  </DetailSection>

  <!-- One Begutachtung, several laws (Vorarlberg, 26.12.2026): the page
       follows the first, and each other stands here with how far it came.
       No station of the rail, where a second „Im Landesgesetzblatt" would
       read as a step after the first; and last, since it tells a way of its
       own from the Vorlage on. -->
  <DetailSection v-for="l in further" :id="l.id" :key="l.id" :heading="LAND_GAP_ROWS_DE.furtherLaw">
    <div>
      <FactList :facts="FURTHER_LAW_ROWS">
        <template #value-gesetz>
          <ExternalLink :href="l.url" class="link-inline">{{ l.title }}</ExternalLink>
        </template>
        <template #value-stand>
          <p v-if="l.stand">
            {{ l.stand }}<template v-if="l.lgbl">:
              <NuxtLink v-if="l.lgbl.path" :to="l.lgbl.path" class="link-inline">{{ l.lgbl.nr }}</NuxtLink><ExternalLink v-else-if="l.lgbl.file" :href="l.lgbl.file" class="link-inline">{{ l.lgbl.nr }}</ExternalLink><template v-else>{{ l.lgbl.nr }}</template><template v-if="l.lgbl.date">, am {{ formatDateDe(l.lgbl.date) }}</template></template>
            <template v-if="l.vorlage"> · Regierungsvorlage Nr. {{ l.vorlage }}</template>
          </p>
          <GapNote v-if="l.gap" :kind="l.gap.kind" :text="l.gap.text" :class="l.stand ? 'text-ink-secondary' : ''" />
        </template>
        <template #value-vergleich>
          <GapNote kind="outOfScope" :text="LAND_GAP_ROWS_DE.furtherLawNotCompared" />
        </template>
      </FactList>
      <SectionCredits :sources="l.lgbl?.path ? [risSource('Landesgesetzblatt')] : []" :marked="false">
        <span>{{ recordCreditDe }}</span>
      </SectionCredits>
    </div>
  </DetailSection>
</template>
