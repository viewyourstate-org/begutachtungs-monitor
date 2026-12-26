<script setup lang="ts">
import { WEGE_PATH, landBackDe } from '#shared/utils/levelPaths'
import { SECTION_ID } from '~/utils/detailPage'
import { wegFor, wegHref } from '~/utils/wege'
import { originTokens, withOrigin } from '~/utils/origin'
import type { DraftDocument, LandCode, LandDraftDetail } from '#shared/types'
import type { Fact } from '~/components/ui/FactList.vue'
import { LAND_HOST, LAND_NAME, landDraftPath, landPublicationNote, landPublisherDe, landShortTitle } from '#shared/utils/laender'
import { RIS_KIND_LABEL } from '#shared/utils/risConsultations'
import { citeLineDe } from '#shared/utils/citations'
import { formatDateDe, todayIso } from '#shared/utils/format'
import { LAND_GAP_ROWS_DE, landFristElsewhere, landFristElsewhereRows, landDocumentGapRows, landFristGapRows, landNoteRows, landTguDocument, type LandGap, type LandGapRow } from '~/utils/landDraftFacts'
import { sourceClosedOf } from '~/utils/notFollowed'
import type { EuTimelineContext } from '~/utils/euRecht'
import { fristFact, fristStateDe } from '~/utils/deadlines'
import type { StationId } from '~/utils/spine'
import { allRoutesLink, landStations, landStatusDe } from '~/utils/spine'
import { landStationAnchors, landStationView } from '~/utils/landStationView'
import { landStatementRound } from '~/utils/statementQuote'
import type { DoorAction, PageDoor } from '~/utils/pageDoors'
import { landSummaryBlocks } from '~/utils/landSummary'
import { leadLinkNameDe, summaryLead } from '~/utils/summaryLead'

/**
 * A Land's draft (22.10.2026), behind `/laender/<land>/entwuerfe/<number>`.
 *
 * The RIS page's anatomy where the facts are the same kind — header,
 * procedure card, door card while the Frist runs, „Der Entwurf", „Die
 * Begutachtung" — and nothing measured on the Bund's procedure: no Frist bar
 * (its Regelfall and medians are measured on Bund drafts and would be the
 * wrong yardstick here). Its bar runs to the Kundmachung where the monitor
 * follows the draft that far, and names the gap where it does not
 * (`landStations`).
 *
 * What a Land publishes differs, and the page shows each part only where
 * the Land has it: Oberösterreich's Kurzinformation and its Landtag's
 * record (`LandStationSections`), Wien's filing address per Magistratsabteilung and
 * its one-year limit. Everything here is the Land's own statement; the
 * monitor adds no reading of its own.
 *
 * A page that the Land has stopped publishing answers 410 with the Land's
 * reason (Wien keeps a draft a year) — never a bare 404 for something that
 * existed.
 */
const props = defineProps<{
  land: LandCode
  number: string
}>()

/* The way back leads to the Land's own list. */
const back = computed(() => landBackDe(props.land))

/* Whether the draft implements EU law — the Bund's fact in the same card,
 * read from the Land's own documents (`EntwurfFrame`). Both facts need only
 * the address, so they start before the two awaits below, as on the
 * Ministerialentwurf's page: after them their server deadline began only
 * once the draft had arrived. */
const { data: euRecht } = useEuRecht(() => ({ land: props.land, number: props.number }))
/* What of the Bund's the draft carries out — a Grundsatzgesetz, an Art.-15a
 * agreement — under the EU fact, read from the same documents
 * (`EntwurfFrame`). */
const { data: bundesrecht } = useLandBundesrecht(() => ({ land: props.land, number: props.number }))

const { data, error, refresh, status } = await useFetch<LandDraftDetail>(
  () => `/api/laender/${props.land}/${props.number}`,
  { lazy: true },
)

/* 404 and 410 become the site's error page; 410 carries the Land's reason,
   in the body (`data.reason`) because a status message loses its umlauts,
   and the 404 of a Land that is not read its own (`sourceClosedOf`). */
function raise(e: { statusCode?: number; data?: unknown } | null | undefined): void {
  if (e?.statusCode === 404) throw createError({ statusCode: 404, statusMessage: 'Entwurf nicht gefunden', data: sourceClosedOf(e) ?? undefined, fatal: true })
  if (e?.statusCode === 410) {
    const reason = (e.data as { data?: { reason?: string } } | undefined)?.data?.reason
    throw createError({ statusCode: 410, statusMessage: 'Gone', data: { reason: reason ?? 'Diesen Entwurf führt das Land nicht mehr.' }, fatal: true })
  }
}
raise(error.value)
watch(error, (e) => {
  try {
    raise(e)
  } catch (err) {
    showError(err as Error)
  }
})

/* A number the Land filed as a document of another draft — an annex once
   read as a draft of its own (`salzburgDrafts`, 23.10.2026) — answers with
   that draft, and the address moves to the draft's own: one page per draft,
   and an old link still lands on it. */
const canonicalPath = computed(() => (data.value ? landDraftPath(props.land, data.value.draft.id) : null))
function toCanonical() {
  const path = canonicalPath.value
  return path && path !== landDraftPath(props.land, `${props.land}-${props.number}`)
    ? navigateTo(path, { redirectCode: 301, replace: true })
    : undefined
}
await toCanonical()
watch(canonicalPath, () => {
  void toCanonical()
})

const landName = computed(() => LAND_NAME[props.land])
const publicationNote = computed(() => landPublicationNote(props.land, draft.value?.kind))
const draft = computed(() => data.value?.draft ?? null)
/* The Land's own summary as the blocks of „Worum geht es?": one entry a paragraph, several a list. */
const summaryBlocks = computed(() => landSummaryBlocks(data.value?.summary))
/* The Land's summary's sub-section and the lead under the title
 * (`SummaryLead`, 05.12.2026): one heading for both, so the link's name
 * says where it goes. */
const SUMMARY_HEADING_DE = 'Kurzinformation des Landes'
const lead = computed(() => summaryLead(summaryBlocks.value))
const leadLinkName = leadLinkNameDe(SUMMARY_HEADING_DE)
/* The row's short name as the heading where the title ends with one; the
   whole title then stands under it, as on the RIS page. */
const shortTitle = computed(() => (draft.value ? landShortTitle(draft.value.title) : null))
/** The map card's way out: the overview of all paths, with this draft's own row marked. */
const wegLink = computed(() => (draft.value ? wegHref(wegFor({ source: 'land', kind: draft.value.kind }) ?? 'landesgesetz') : WEGE_PATH))

const kindLabel = computed(() => (draft.value ? RIS_KIND_LABEL[draft.value.kind] : ''))
const citeAs = computed(() => (draft.value ? `${kindLabel.value} „${draft.value.title}“ (${landPublisherDe(draft.value)})` : ''))

/* The Land's Textgegenüberstellung, where the server offers it (`LandDraftDetail.comparisons`). */
const hasTgu = computed(() => (data.value?.comparisons ?? []).some(([a, b]) => a === 'geltend' && b === 'entwurf'))
/* An amending draft asks „Was ändert der Entwurf?" whether or not the Land
   answers it, as on the Bund's page (23.10.2026): without a
   Textgegenüberstellung the section says so, instead of being missing. Not
   where the title says one is inside the draft („inkl.
   Textgegenüberstellung"), which the monitor does not read. */
const amends = computed(() => {
  const title = draft.value?.title ?? ''
  return /geändert (?:wird|werden)|Änderung|Novelle/.test(title) && !/gegenüberstellung|\bTGÜ/i.test(title)
})

/* A Textgegenüberstellung the Land published in a form the monitor does
   not read yet (Kärnten, Tirol, 23.10.2026): said so, never „keine". */
const tguDocument = computed(() => landTguDocument(draft.value?.documents ?? []))
/* That document as a row of the frame (08.12.2026, maintainer): linked
   where it stands; where the monitor finds none among the documents, the
   row holds that gap (12.12.2026, `landDraftFacts.ts`). */
const TGU_ROW: Fact[] = [{ key: 'tgu', title: 'Textgegenüberstellung des Landes' }]
/** Where the documents stand when the monitor may not read them (`documentsElsewhere`): the row the Stellungnahmen use. */
const DOCUMENTS_ELSEWHERE_ROW: Fact[] = [{ key: 'veroeffentlicht', title: 'Veröffentlichung' }]

/* The span of a reckoned Frist, as the Land's letter writes it. */
/** Steiermark's Frist where the interface the monitor reads gives none (`fristUnknown`, `fristGap`): on the Landtag's page — a row saying where it stands. */
const FRIST_ELSEWHERE_DE = { before: 'auf der ', link: 'Seite des Landtags' } as const
const WEEKS_DE: Record<number, string> = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 8: 'acht' }

/* What the list of documents lacks, as rows whose value is that gap (`landDocumentGapRows`). */
const documentGapRows = computed(() => (data.value ? landDocumentGapRows(data.value) : []))
const documents = computed<DraftDocument[]>(() =>
  (draft.value?.documents ?? []).map((d) => ({ title: d.title, formats: [{ type: 'pdf', url: d.url }] })))

const fristFacts = computed<(Fact & Pick<LandGapRow, 'gap'>)[]>(() => {
  const d = draft.value
  return data.value && d?.deadline ? [fristFact(d.startedAt, d.deadline), ...landNoteRows(data.value)] : []
})

/* Steiermark's Frist as a row saying where it stands (08.12.2026,
 * `landFristElsewhere`): on the Landtag's page, the draft's own. */
const fristElsewhere = computed(() => !!draft.value && landFristElsewhere(draft.value))
const fristElsewhereFacts = computed<Fact[]>(() => (draft.value ? landFristElsewhereRows(draft.value) : []))
/* No Frist the Land names, and none elsewhere: the frame with the gap in the Frist's row (`landFristGapRows`). */
const fristGapRows = computed(() => {
  const rows = data.value ? landFristGapRows(data.value.draft) : null
  return rows && [...rows, ...landNoteRows(data.value!)]
})
/* The rows of either frame whose value is a gap, for their slots. */
const gapsOf = (rows: readonly Pick<LandGapRow, 'key' | 'gap'>[]) => rows.flatMap((r) => (r.gap ? [{ key: r.key, gap: r.gap as LandGap }] : []))
const fristFactGaps = computed(() => gapsOf(fristFacts.value))
const fristGaps = computed(() => gapsOf(fristGapRows.value ?? []))
/* Where the Frist and the remark were read: the draft's own page. Oberösterreich's Verordnungsentwürfe have none,
   their `url` is the PDF, and both stand on the Land's list or its archive's page of a year (`listUrl`). */
const fristSource = computed(() => (props.land === 'ooe' && draft.value?.kind === 'verordnung'
  ? { href: data.value!.listUrl, label: 'Liste des Landes' }
  : { href: draft.value?.url ?? '', label: 'Entwurf beim Land' }))
/* Its credit line only beside a fact the Land gives, as under the other frames; a frame of gaps alone has no source to name. */
const fristGapSourced = computed(() => (fristGapRows.value ?? []).some((r) => !r.gap))

const stationList = computed(() =>
  draft.value ? landStations(draft.value, data.value?.statements?.length ?? null, data.value?.procedure, data.value?.comparisons, data.value?.statementBundles ?? 0, data.value?.chainGap ?? null, data.value?.enacted ?? null, data.value?.landNote ? `#${SECTION_ID.begutachtung}` : null) : [])
/* Where the bar's comparison links land: the Landtag's is the committee's
   (Oberösterreich) or the way to the Kundmachung (Salzburg). */
const comparisonAnchors = computed(() => ({
  begutachtung: '#textvergleich-rv',
  parlament: (data.value?.comparisons ?? []).some(([a, b]) => a === 'rv' && b === 'ausschuss') ? '#textvergleich-ausschuss' : '#textvergleich-landtag',
}))
/* The sections after the Begutachtung (`LandStationSections`), decided
   once: the rail links into exactly those (`landStationAnchors`), as on
   the Ministerialentwurf's page; a station without a section stays plain
   text. */
const stationView = computed(() => landStationView({
  procedure: data.value?.procedure ?? null,
  stage: draft.value?.stage,
  stageGap: draft.value?.stageGap,
  enacted: data.value?.enacted,
  recordFrom: data.value?.procedureFrom,
}))
/* What RIS says of a law whose Land names its Landesgesetzblatt under the draft: how it came to the Landtag. */
const enactedLaw = computed(() => (data.value?.enacted?.by === 'landtag' ? { route: data.value.enacted.route } : undefined))
const stationAnchors = computed<Partial<Record<StationId, string>>>(() => ({
  entwurf: `#${SECTION_ID.entwurf}`,
  begutachtung: `#${SECTION_ID.begutachtung}`,
  ...landStationAnchors(stationView.value),
}))

/* The page's one door, while the Frist runs — the RIS page's card
 * (`DoorCard`, drawn by `DetailPage`), and once more at the end of „Die
 * Begutachtung" (`DetailSection`), where the decision to file is made: a
 * Land's draft never had that second card until the skeleton (05.12.2026).
 * Where it goes is the Land's: an address (a mail link in the card's
 * sentence, copied by the button), the Land's own form, or — where the
 * Land's page names neither — the draft, said in the sentence; then the card
 * has no button, and the short card, which is its buttons, is not drawn. */
const doors = computed<PageDoor[]>(() => {
  const d = data.value
  if (!d?.draft.active) return []
  const f = d.filing
  const actions: DoorAction[] = f.kind === 'form'
    ? [{ kind: 'link', href: f.url, label: 'Formular des Landes öffnen' }]
    // Both ways to the address: the link in the sentence opens the mail
    // program, the button copies it for wherever one writes.
    : f.kind === 'email'
      ? [{ kind: 'copy', text: f.address, what: 'E-Mail-Adresse', label: 'E-Mail-Adresse kopieren' }]
      : []
  return [{
    id: 'begutachtung',
    section: SECTION_ID.begutachtung,
    frist: true,
    deadline: d.draft.deadline,
    icsHref: `${landDraftPath(props.land, d.draft.id)}/frist.ics`,
    expectation: landStatementRound(props.land, d.draft.kind),
    actions,
  }]
})

/* Who published what the fact read, for its credit line. */
const landPublisher = computed(() => `Land ${landName.value}`)
/* Where the draft comes from — EU law, a Grundsatzgesetz, an agreement — as
 * Entwurf facts, each jumping to its block in the card (`utils/origin.ts`). */
const spineStations = computed(() => withOrigin(stationList.value, originTokens(euRecht.value, bundesrecht.value)))
/* The page's side of the EU timeline: its Begutachtung, and where the
 * procedure stands — the Landesgesetzblatt where the draft reached it with
 * a date, else the Landtag's Beschluss where its record dates one (OÖ),
 * else today. No bar without a start: Burgenland dates none, and the fact
 * then keeps its row of text. */
const euTimelineCtx = computed<EuTimelineContext | null>(() => {
  const d = draft.value
  if (!d?.startedAt) return null
  const stage = d.stage && d.stage !== 'unknown' ? d.stage : null
  const beschluss = data.value?.landtag?.decision?.date ?? null
  const stand = stage?.station === 'bgbl' && stage.date
    ? { date: stage.date, label: 'Landesgesetzblatt' }
    : beschluss
      ? { date: beschluss, label: 'Beschluss' }
      : { date: todayIso(), label: 'Heute' }
  return { begutachtung: { start: d.startedAt, end: d.deadline }, stand }
})

usePageSeo({
  title: () => truncate(shortTitle.value ?? draft.value?.title ?? 'Entwurf', 60),
  description: () => {
    const d = draft.value
    if (!d) return undefined
    return `${kindLabel.value} des Landes ${landName.value}, ${fristStateDe(d.active, d.deadline, 'clause')}`
  },
})
useSeoMeta({ ogTitle: () => draft.value?.title ?? 'Entwurf', ogType: 'article' })
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    loading-label="Entwurf wird geladen …"
    :back="back"
    :doors="doors"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="back" />
    </template>
    <template #header="{ data: detail }">
      <DraftHeader :title="shortTitle ?? detail.draft.title">
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink
              :href="detail.draft.url"
              class="link-inline tap-target"
            >Beim Land {{ landName }} ansehen</ExternalLink>
            <CiteButton :text="citeLineDe(citeAs, detail.draft.url)" subject="Den Entwurf" />
          </span>
        </template>
        <!-- The Land stands where a Bund draft names its Ministerium — or
             its Landtag, where the Begutachtung is the Landtag's (`runBy`). -->
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            {{ kindLabel }} ·&nbsp;{{ draft ? landPublisherDe(draft) : `Land ${landName}` }}
          </span>
        </template>
        <p v-if="shortTitle" class="mt-1 text-sm text-ink-secondary">
          {{ detail.draft.title }}
        </p>
        <!-- The first lines of the Land's own summary, where it writes one
             (05.12.2026, `SummaryLead`), as on a Ministerialentwurf. -->
        <SummaryLead v-if="lead" :lead="lead" href="#kurzinformation" :link-name="leadLinkName" />
      </DraftHeader>
    </template>

    <!-- The ME page's card, in the same place, on every Land's draft:
         where the monitor does not follow the draft past its
         Begutachtung, the last row says so (`landStations`). -->
    <template #state="{ data: detail }">
      <ProcedureCard
        :status="landStatusDe(detail.draft)"
        :stations="spineStations"
        :anchors="stationAnchors"
        :comparison-anchors="comparisonAnchors"
        :link="allRoutesLink(wegLink)"
      />
    </template>

    <!-- The door card's body (`doors`): where a Stellungnahme goes, in the
         Land's terms. No sentence for a form (02.11.2026): „Stellungnahmen
         gehen über das Formular des Landes" stood over a button that said
         the same; the button names the form itself. -->
    <template #door-begutachtung="{ data: detail }">
      <p v-if="detail.filing.kind !== 'form'" class="mt-2 text-sm text-ink">
        <template v-if="detail.filing.kind === 'email'">
          Stellungnahmen gehen per E-Mail an
          <template v-if="detail.filing.recipient">die {{ detail.filing.recipient }}</template><template v-else>das Land</template>:
          <a :href="`mailto:${detail.filing.address}`" class="link-inline font-medium">{{ detail.filing.address }}</a>.
        </template>
        <template v-else>
          Wohin eine Stellungnahme geht, steht {{ detail.filing.in ?? 'im Entwurf' }}.
        </template>
      </p>
      <!-- A line of its own, secondary (02.11.2026): whether the Land
           publishes a Stellungnahme — and a private person's name — is
           worth knowing before submitting, but it is not where to submit,
           and appended to that sentence it pushed the address down. -->
      <p v-if="publicationNote" class="mt-2 text-sm text-ink-secondary">
        {{ publicationNote }}
      </p>
    </template>

    <template #default="{ data: detail }">
      <DetailSection :id="SECTION_ID.entwurf" heading="Der Entwurf">
        <!-- The section's lede (`EntwurfFrame`), first, as every station
             section opens with its facts (03.12.2026, maintainer's
             decision; the Land's summary stood above it until then):
             where the draft comes from — EU law, a Grundsatzgesetz it
             carries out, an Art.-15a agreement it implements — one
             credit line under it. -->
        <EntwurfFrame :eu="euRecht" :bundesrecht="bundesrecht" :timeline="euTimelineCtx" :publisher="landPublisher" />
        <!-- The Land's own summary, where it writes one (OÖ), the first
             sub-section after the frame, as „Worum geht es?" on a
             Ministerialentwurf's page (03.12.2026). Its words, point by
             point, as the Landtag's page lists them, drawn by the
             component of „Worum geht es?" (`DraftDescription`): one entry
             is a paragraph, several a list (`landSummaryBlocks`). What
             it costs: the
             frame's rows arrive in the browser after first paint and the
             frame renders nothing until then, so the summary moves down
             when they come. On the Ministerialentwurf's page this happens
             below the first screen (measured 03.12.2026); a reader who
             lands on `#entwurf` by a link can see it. Accepted.
             A credit line under it (05.12.2026), as under „Worum geht
             es?": the text is the Land's, printed in its words, and a
             text on a draft page says where it comes from. It names the
             Land and links the draft's page there, the address „Beim
             Land … ansehen" uses. -->
        <PageSubsection v-if="summaryBlocks.length" id="kurzinformation" :heading="SUMMARY_HEADING_DE">
          <DraftDescription :blocks="summaryBlocks" />
          <SectionCredits :sources="[]" :marked="false">
            <span>Quelle: Land {{ landName }}</span>
            <ExternalLink :href="detail.draft.url" class="link-muted">Kurzinformation</ExternalLink>
          </SectionCredits>
        </PageSubsection>
        <!-- What the draft would do to the law in force, § by §, read
             from the Land's own Textgegenüberstellung — where the
             Ministerialentwurf's page asks the same question, after the
             summary and before the documents (22.10.2026). -->
        <LandLawDiffSection v-if="hasTgu" :land="land" :number="number" from="geltend" to="entwurf" :cite-as="citeAs" :kind="draft?.kind" />
        <!-- Not where the documents stand at a place the monitor may not
             read (`documentsElsewhere`, Tirol since 15.12.2026): there
             „Dokumente" names that place, and a row here would blame a
             reading that never happened. -->
        <PageSubsection v-else-if="amends && !detail.documentsElsewhere" id="gegenueberstellung" heading="Was ändert der Entwurf?">
          <!-- Found or not, the row of the frame: where it is not found, its
               value is the gap (12.12.2026). -->
          <FactList :facts="TGU_ROW">
            <template #value-tgu>
              <p v-if="tguDocument">im Dokument <ExternalLink :href="tguDocument.url" class="link-inline">{{ tguDocument.title }}</ExternalLink></p>
              <GapNote v-else kind="unreadable" :text="LAND_GAP_ROWS_DE.tguNotFound" />
            </template>
          </FactList>
        </PageSubsection>
        <!-- The Land's reasons, after what the draft changes — the order of
             the Ministerialentwurf's page. -->
        <LandExplanationsSection v-if="!detail.documentsElsewhere" :land="land" :number="number" />
        <!-- Named like the Dokumente of the other draft pages, and OPEN
             where they fold (22.10.2026): there the documents follow the
             comparison and the Erläuterungen, here they are the only way
             to read the draft — folded, a Salzburg or Wien page would show
             a heading over a closed fold where its content belongs. -->
        <PageSubsection id="dokumente" heading="Dokumente">
          <!-- Where the documents stand, as a row like the Stellungnahmen's,
               in the place of the list where the monitor may not read them
               (`documentsElsewhere`, Tirol, 15.12.2026; ui.md, „What exists
               elsewhere is a row of the facts frame"). -->
          <FactList v-if="detail.documentsElsewhere" :facts="DOCUMENTS_ELSEWHERE_ROW">
            <template #value-veroeffentlicht>
              <p>{{ detail.documentsElsewhere.before }}<ExternalLink :href="detail.documentsElsewhere.href" class="link-inline">{{ detail.documentsElsewhere.label }}</ExternalLink>{{ detail.documentsElsewhere.after }}</p>
            </template>
          </FactList>
          <template v-else>
            <FactList v-if="documentGapRows.length" :facts="documentGapRows" class="mb-3">
              <template v-for="r in documentGapRows" :key="r.key" #[`value-${r.key}`]>
                <GapNote :kind="r.gap.kind">
                  {{ r.gap.text }}<template v-if="r.gap.link"><ExternalLink :href="r.gap.link.href" class="link-inline">{{ r.gap.link.label }}</ExternalLink>{{ r.gap.link.after }}</template>
                </GapNote>
              </template>
            </FactList>
            <DocumentList :documents="documents" :source="LAND_HOST[land]" :cite-as="citeAs" author="des Landes" />
          </template>
          <p class="mt-3 text-sm text-ink-secondary">
            Quelle: Land {{ landName }} · Nummer
            <span class="font-mono text-xs text-ink">{{ number }}</span>.
            <template v-if="detail.retentionNote">{{ detail.retentionNote }}</template>
          </p>
        </PageSubsection>
      </DetailSection>

      <!-- The Begutachtung; the door's short card stands at its end
           (`doors`, `DetailSection`). -->
      <DetailSection :id="SECTION_ID.begutachtung" heading="Die Begutachtung">
        <!-- The Frist in the frame, with the credit line the
             Ministerialentwurf's frame has (05.12.2026): the Land's page
             the date is read from. No Regelfall and no median: those are
             measured on the Bund's drafts, and a Land's Frist has no
             yardstick of its own (`docs/decisions/framing.md`). -->
        <div v-if="fristFacts.length">
          <FactList :facts="fristFacts">
            <template v-for="r in fristFactGaps" :key="r.key" #[`value-${r.key}`]>
              <GapNote :kind="r.gap.kind" :text="r.gap.text" />
            </template>
            <!-- A Frist the monitor reckoned from the Land's cover letter
                 (Kärnten's Verordnungen, `ktnVoLetter`): measured against the
                 drafts where page and letter both speak, it can be off by two
                 days — said under the Frist's row, so the date is read as
                 what it is. The Land's gap: it names no day. -->
            <template v-if="detail.draft.deadlineFrom" #after-frist>
              <GapNote kind="notPublished" class="mt-1 text-ink-secondary">
                Einen Tag nennt das Land nicht. Es ersucht um Stellungnahme innerhalb von
                {{ WEEKS_DE[detail.draft.deadlineFrom.weeks] ?? detail.draft.deadlineFrom.weeks }} Wochen ab Zustellung
                seines Schreibens vom {{ formatDateDe(detail.draft.deadlineFrom.letterDate) }}. Das Ende der Frist ist
                danach gerechnet und kann um ein, zwei Tage abweichen.
              </GapNote>
            </template>
          </FactList>
          <!-- A reckoned Frist is the monitor's own claim, said as the
               median is under a Ministerialentwurf's bar. -->
          <SectionCredits :sources="[]" :marked="false" :own="detail.draft.deadlineFrom ? 'Berechnung' : undefined">
            <span>Quelle: Land {{ landName }}</span>
            <ExternalLink :href="fristSource.href" class="link-muted">{{ fristSource.label }}</ExternalLink>
          </SectionCredits>
        </div>
        <!-- Steiermark (`fristElsewhere`): the Frist stands on the
             Landtag's page, the draft's own; a row says where, with the link
             (08.12.2026, maintainer). -->
        <div v-else-if="fristElsewhere">
          <FactList :facts="fristElsewhereFacts">
            <template #value-frist>
              <p>{{ FRIST_ELSEWHERE_DE.before }}<ExternalLink :href="detail.draft.url" class="link-inline">{{ FRIST_ELSEWHERE_DE.link }}</ExternalLink></p>
            </template>
          </FactList>
          <!-- The way to file, which the door card above gives only for a
               running Frist (07.12.2026, as Tirol's below). -->
          <p v-if="detail.draft.fristUnknown === 'outOfScope' && detail.filing.kind === 'document'" class="mt-3 text-sm text-ink-secondary">
            Wohin eine Stellungnahme geht, steht {{ detail.filing.in ?? 'im Entwurf' }}.
          </p>
          <SectionCredits :sources="[]" :marked="false">
            <span>Quelle: Land {{ landName }}</span>
            <ExternalLink :href="detail.draft.url" class="link-muted">Entwurf beim Land</ExternalLink>
          </SectionCredits>
        </div>
        <!-- No Frist the Land names (`landFristGapRows`, 12.12.2026): what
             it does give — Tirol's day in the register, a closed draft's
             start, the Landtag that runs it (Kärnten, § 18a K-LTGO) — and
             the Frist's row holding the Land's gap. Until then each case
             was a paragraph of its own. -->
        <div v-else-if="fristGapRows">
          <FactList :facts="fristGapRows">
            <template v-for="r in fristGaps" :key="r.key" #[`value-${r.key}`]>
              <GapNote :kind="r.gap.kind" :text="r.gap.text" />
            </template>
          </FactList>
          <!-- The way to file, which the door card above gives only for
               a running Frist (24.10.2026). -->
          <p v-if="detail.draft.fristUnknown && detail.filing.kind === 'email'" class="mt-3 text-sm text-ink-secondary">
            Stellungnahmen nimmt <template v-if="detail.filing.recipient">das {{ detail.filing.recipient }}</template><template v-else>das Land</template>
            per E-Mail an <a :href="`mailto:${detail.filing.address}`" class="link-inline font-medium">{{ detail.filing.address }}</a> entgegen.
          </p>
          <!-- The credit line its siblings have, where it shows a fact the Land gives. -->
          <SectionCredits v-if="fristGapSourced" :sources="[]" :marked="false">
            <span>Quelle: Land {{ landName }}</span>
            <ExternalLink :href="fristSource.href" class="link-muted">{{ fristSource.label }}</ExternalLink>
          </SectionCredits>
        </div>

        <LandStatements
          :statements="detail.statements"
          :statements-url="detail.statementsUrl"
          :statements-gap="detail.statementsGap"
          :statements-elsewhere="detail.statementsElsewhere ?? null"
          :statement-bundles="detail.statementBundles ?? 0"
          :active="detail.draft.active || !!detail.draft.fristUnknown"
          :publication-note="publicationNote"
          :land-name="landName"
        />
      </DetailSection>

      <!-- The stations after the Begutachtung, one section each, where
           the Land records them or the monitor finds the Kundmachung. -->
      <LandStationSections
        :view="stationView"
        :landtag="detail.landtag"
        :chain-gap="detail.chainGap ?? null"
        :land-name="landName"
        :land="land"
        :number="number"
        :comparisons="detail.comparisons"
        :kind="detail.draft.kind"
        :cite-as="citeAs"
        :frist="{ startedAt: detail.draft.startedAt, deadline: detail.draft.deadline }"
        :enacted="detail.enacted"
        :further-laws="detail.draft.furtherLaws"
        :lgbl-search="detail.draft.lgblSearch"
        :law="enactedLaw"
      />
    </template>
  </DetailPage>
</template>
