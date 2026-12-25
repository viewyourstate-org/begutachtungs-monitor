<script setup lang="ts">
import { BUND_BACK_DE, WEGE_PATH } from '#shared/utils/levelPaths'
import { toCanonicalAddress } from '~/composables/toCanonicalAddress'
import { SECTION_ID } from '~/utils/detailPage'
import { wegFor, wegHref } from '~/utils/wege'
import { LONG_TITLE_CLAMP_CHARS, ledeLongTitle } from '~/utils/longTitle'
import { originTokens, withOrigin } from '~/utils/origin'
import type { BgblLawsResponse, BgblOutcome, DraftDocument, RisConsultationDetail, RisDocumentFormats } from '#shared/types'
import type { ComparisonId, StationId } from '~/utils/spine'
import { risDraftPath } from '#shared/utils/procedureRoot'
import { RIS_ID_RE, RIS_KIND_HINT } from '#shared/utils/risConsultations'
import { citeLineDe } from '#shared/utils/citations'
import type { Fact } from '~/components/ui/FactList.vue'
import { ministryLinkFor } from '~/components/draft/MinistryLinks.vue'
import { fristMedianDays, fristRowFact, fristStateDe } from '~/utils/deadlines'
import { allRoutesLink, regulationStations, regulationStatusDe } from '~/utils/spine'
import type { EuTimelineContext } from '~/utils/euRecht'
import { todayIso } from '#shared/utils/format'
import { VORBLATT_LEAD_LINK_DE, VORBLATT_LEAD_LINK_TEXT_DE, vorblattLead } from '~/utils/summaryLead'
import type { PageDoor } from '~/utils/pageDoors'
import { risSource, type SourceEntry } from '#shared/utils/provenance'

/**
 * One Begutachtung without a Gegenstand at Parliament.
 *
 * ONE LINK SHAPE FOR EVERY ENTWURF since 18.09.2026: this page lives at
 * `/bund/entwuerfe/:id`, next to the Ministerialentwurf's
 * `/bund/entwuerfe/:gp/:inr`, and the id shape decides which of the two renders. A reader never has to
 * know which half of the corpus a draft is in to guess its URL, and a link
 * we hand out never carries the word „weitere" about two thirds of the
 * data. The difference is real and stays visible — in the page, not in the
 * path.
 *
 * WHAT THIS PAGE DELIBERATELY DOES NOT HAVE: the five-station bar, the Stellungnahmen
 * panel, the submitter counts, the ME→RV comparison. Not one of them is
 * "missing" in the sense of not built yet — they cannot exist here, because
 * every one of them is fed by a parliamentary Gegenstand and there is none.
 * Rendering them empty would say "nobody filed" where the truth is "nobody
 * publishes who filed". So the page says that once, plainly, and then gives
 * what the procedure does publish: the documents, and where a Stellungnahme
 * goes.
 *
 * The Erläuterungen sit ABOVE the draft text, against the document order at
 * RIS. That is the reading order the persona described: the Allgemeiner Teil
 * first, to decide whether the draft is relevant at all, and only then the
 * text. On these pages it carries more weight still — there is no
 * parliamentary Kurzinformation ("Worum geht es?") to fall back on, so the
 * Erläuterungen are the only orientation the procedure offers.
 */
definePageMeta({
  middleware: [
    (to) => {
      const id = String(to.params.id ?? '')
      if (RIS_ID_RE.test(id)) return toCanonicalAddress(to, risDraftPath(id))
    },
  ],
  // The only thing separating this route from a typo under `/bund/entwuerfe`:
  // anything that is not a RIS document id 404s here instead of rendering
  // an error state for a draft that never existed.
  validate: (route) => RIS_ID_RE.test(String(route.params.id ?? '')),
})

const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))

/* Whether the draft implements EU law — the same fact as on a
 * Ministerialentwurf's card, read from this record. A Verordnung
 * has a Vorblatt too. Above the awaited fetch, as on the
 * Ministerialentwurf's page: it needs only the id, and after the await its
 * server deadline would start only once the record had arrived. */
const { data: euRecht } = useEuRecht(() => ({ risId: id.value }))
/* What the ministry's Vorblatt names as significant effects — the row
 * „Wesentliche Auswirkungen", read from the same PDF and fetched as late. */
const { fact: vorblatt, data: vorblattData } = useVorblatt(() => ({ risId: id.value }))
/* The lead under the title (05.12.2026): the Vorblatt's „Ziele", as the
 * Ministerialentwurf's page shows Parliament's — which are the same
 * Vorblatt's goals. These records have no Kurzinformation, so the Vorblatt
 * is the one place the ministry says in a line what the draft is for.
 * Arrives with the Vorblatt's answer: in the server's render where it is
 * cached, else after first paint, and then the header grows by its lines. */
const zieleLead = computed(() => vorblattLead(vorblattData.value?.ziele))

/* `lazy` (04.10.2026), as on the Ministerialentwurf's page and for its
 * reason: a click shows this page at once as `DraftSkeleton`, and the server
 * still waits for the data, so a shared link and a crawler get it whole. */
const { data, error, refresh, status } = await useFetch<RisConsultationDetail>(
  () => `/api/ris-drafts/${id.value}`,
  { lazy: true },
)

/* An id of the right shape that the corpus does not hold is a page that
 * does not exist — 404, as on the Ministerialentwurf's page. Until
 * 22.10.2026 it answered 200 with „Daten konnten nicht geladen werden" and
 * a retry that could only ask again. */
const notFound = () => createError({
  statusCode: 404,
  statusMessage: 'Entwurf nicht gefunden',
  fatal: true,
})
if (error.value?.statusCode === 404) throw notFound()
// After a click the answer arrives once the page is already on screen.
watch(error, (e) => {
  if (e?.statusCode === 404) showError(notFound())
})

/* What became of a Verordnung, for the heading and the bar's last station.

   Normally it comes along in the page's own response. Null there means
   „not determined inside the page's budget", not „nicht kundgemacht" — so
   the page asks for it once more from the browser, and a cold cache only
   delays the information instead of swallowing it. One value for both
   readers: the heading and the bar cannot disagree about the outcome. */
const needsOutcome = computed(() => data.value?.kind === 'verordnung' && !data.value.outcome)
const { data: fetchedOutcome } = await useFetch<BgblOutcome>(
  () => `/api/ris-drafts/${id.value}/kundmachung`,
  // Follows `needsOutcome` instead of reading it once: after a click the
  // draft arrives after this line has run.
  { lazy: true, server: false, enabled: needsOutcome, watch: [needsOutcome] },
)
const outcome = computed(() => data.value?.outcome ?? fetchedOutcome.value ?? null)

const euTimelineCtx = computed<EuTimelineContext | null>(() => (data.value
  ? {
      begutachtung: { start: data.value.startedAt, end: data.value.deadline },
      stand: outcome.value?.state === 'kundgemacht' && outcome.value.datum
        ? { date: outcome.value.datum, label: 'Bundesgesetzblatt' }
        : { date: todayIso(), label: 'Heute' },
    }
  : null))

/** The map card's way out: the overview of all paths, with this draft's own row marked. */
const wegLink = computed(() => {
  const id = data.value ? wegFor({ source: 'ris', kind: data.value.kind }) : null
  return id ? wegHref(id) : WEGE_PATH
})

/* The long title as the lede: what the heading does not already say, clamped when long. */
const lede = computed(() => (data.value ? ledeLongTitle(data.value.longTitle, data.value.title, data.value.ministryName) : null))
const ledeClamped = computed(() => (lede.value?.length ?? 0) > LONG_TITLE_CLAMP_CHARS)

/* „Verordnungsentwurf „…"" — what the „Zitieren" buttons name the record as. */
const citeAs = computed(() => (data.value ? `${RIS_KIND_LABEL[data.value.kind]} „${data.value.title}“` : ''))

/* Only a Verordnung has a path the monitor follows to its end. A Gesetz
   without a Gegenstand would need the five stations, and none of the three
   after the Begutachtung can be read for it; `unbestimmt` has no path to
   draw at all. Those two keep the card in words. */
/* The Verordnung's geltende Fassung, once it is kundgemacht — for
   „Im Bundesgesetzblatt" (21.10.2026). Client-side and lazy like the outcome:
   the RIS search must not hold up the page. */
const kundgemacht = computed(() => outcome.value?.state === 'kundgemacht')
const { data: fassung } = await useFetch<BgblLawsResponse>(
  () => `/api/ris-drafts/${id.value}/geltende-fassung`,
  { lazy: true, server: false, enabled: kundgemacht, watch: [kundgemacht] },
)

const stationList = computed(() =>
  data.value?.kind === 'verordnung' ? regulationStations(data.value, outcome.value) : [])
/* Where the draft comes from, as Entwurf facts (`utils/origin.ts`). */
const spineStations = computed(() => withOrigin(stationList.value, originTokens(euRecht.value)))

/* The Frist as a fact, as on the draft page: „Wie lang war die Begutachtungsfrist?"
   with the range and its bar against the Regelfall (in the frame since
   04.12.2026), the range alone where no bar can be drawn — running or
   closed since 13.10.2026, as there. */
const fristFacts = computed<Fact[]>(() => {
  const d = data.value
  if (!d || !d.deadline) return []
  return [fristRowFact(d.startedAt, d.deadline, d.active)]
})

/* Whose practice the bar's median is: the Verordnungen', else the
   Ministerialentwürfe' (`DraftFristChart`'s `kind`). */
const fristKind = computed(() => (data.value?.kind === 'verordnung' ? 'verordnung' : 'entwurf'))

/* The credit line under the Frist (05.12.2026), as on the draft page: both
   dates are the RIS record's (BeginnBegutachtungsfrist,
   EndeBegutachtungsfrist), so RIS alone is named, and the item links the
   record. The median is ours, and the line says so only where the bar
   draws it: with the bar, and for a counted period (`fristMedianDays`, the
   same question the bar asks). */
const FRIST_SOURCES: SourceEntry[] = [risSource('Begutachtungsfrist')]
const medianShown = computed(() =>
  fristFacts.value.some((f) => f.key === 'frist-dauer') && fristMedianDays(data.value?.startedAt, fristKind.value) !== null)

/* Same contract as on the draft page: only a section this page renders.
   „Die Begutachtung" is unconditional, as there. */
const stationAnchors = computed<Partial<Record<StationId, string>>>(() => ({
  entwurf: '#dokumente',
  begutachtung: `#${SECTION_ID.begutachtung}`,
  // The Kundmachung has its own section since 21.10.2026.
  ...(kundgemacht.value ? { bgbl: `#${SECTION_ID.bgbl}` } : {}),
}))
const comparisonAnchors = computed<Partial<Record<ComparisonId, string>>>(() =>
  data.value?.textComparison ? { vorschlag: '#gegenueberstellung' } : {})

usePageSeo({
  // Capped like the draft page's: a tab and a search result show ~60
  // characters, and some RIS titles run to three lines.
  title: () => truncate(data.value?.title ?? 'Entwurf', 60),
  // The Ressort after a separator, not in the genitive: „des
  // Bundesministerium für …" read wrong, and inflecting the names
  // (Bundeskanzleramt → -amts) is a table nobody should keep. The Frist in
  // the draft page's words, so a closed one does not read „in Begutachtung".
  description: () => {
    const d = data.value
    if (!d) return undefined
    return `${RIS_KIND_LABEL[d.kind]}, ${fristStateDe(d.active, d.deadline, 'clause')} · ${d.ministryName}`
  },
})

useSeoMeta({
  // The full official title for shares, as on the draft page.
  ogTitle: () => data.value?.longTitle ?? data.value?.title ?? 'Entwurf',
  ogType: 'article',
})

/** RIS formats → the shape DocumentList renders, so both sources look alike. */
function toDocument(
  title: string,
  formats: RisDocumentFormats | null,
): DraftDocument | null {
  if (!formats) return null
  const out: DraftDocument['formats'] = []
  if (formats.pdf) out.push({ type: 'pdf', url: formats.pdf })
  if (formats.html) out.push({ type: 'html', url: formats.html })
  return out.length ? { title, formats: out } : null
}

/* Reading order, not RIS's document order: reasoning first, then the text,
 * then what changes against current law. The sub-lines are DocumentList's
 * DOC_HINTS, so the same document reads the same on both pages. */
const documents = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    toDocument('Erläuterungen', d.explanations),
    toDocument('Entwurfstext', d.mainDocument),
    toDocument('Textgegenüberstellung', d.textComparison),
  ].filter((x): x is DraftDocument => x !== null)
})

/* Who sent it, as on the draft page. One Stelle per RIS record — the joint
 * submission of two ressorts exists only in list 81. */
const ministryLinks = computed(() => {
  const d = data.value
  if (!d?.ministryCode) return []
  return [ministryLinkFor(d.ministryCode, d.ministryName ?? d.ministryCode, { art: 'verordnung' })]
})

/* The page's one door (`PageDoor`): the Begutachtung while its Frist runs,
 * in the slot and the shape the draft page uses for its Stellungnahme-CTA.
 * Only while the Frist runs: an expired window with a button is an
 * invitation to waste an afternoon.
 *
 * The Begleitschreiben is the door: it names where a Stellungnahme goes.
 * Without one the RIS record is (02.11.2026): it names the responsible
 * office, and a card that sends the reader there needs the way there.
 *
 * Linked, never read out. Measured 2026-09-17 over 40 records: 34 of 40
 * Begleitschreiben are scanned images with no text layer at all, so an
 * extracted address would be absent exactly where it is needed most — and
 * the six readable ones name an individual official's work address, which
 * is a decision of its own, not a side effect of a parser.
 *
 * The door once more at the end of „Die Begutachtung" only with a
 * Begleitschreiben: without one the card's fallback is the RIS record, and
 * a second way to it there is not an action. */
const doors = computed<PageDoor[]>(() => {
  const d = data.value
  if (!d?.active) return []
  const c = d.coverLetter
  return [{
    id: 'begutachtung',
    section: SECTION_ID.begutachtung,
    frist: true,
    deadline: d.deadline,
    icsHref: `${risDraftPath(d.id)}/frist.ics`,
    expectation: 'ministerium',
    actions: [c
      ? { kind: 'link', href: c.pdf ?? c.html ?? d.risUrl, label: 'Begleitschreiben öffnen' }
      // The header's own „Im RIS ansehen" once more: no action at the
      // section's end.
      : { kind: 'link', href: d.risUrl, label: 'RIS-Eintrag öffnen', repeat: false }],
  }]
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    loading-label="Entwurf wird geladen …"
    :back="BUND_BACK_DE"
    :doors="doors"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="BUND_BACK_DE" />
    </template>
    <template #header="{ data }">
      <!-- Same header anatomy as the Ministerialentwurf page. The identity
           slot holds the type word where a draft holds its Geschäftszahl —
           these records have none, and the type is what identifies them to a
           reader. -->
      <DraftHeader
        :title="data.title"
      >
        <template #source>
          <!-- `link-inline`, i.e. the same link as „Auf parlament.gv.at
               ansehen" on the draft page — this one was hand-rolled and had
               every part of it EXCEPT the colour, so the page's one way out
               to its source rendered as grey body text while the draft
               page's rendered blue. Two pages, one anatomy: the provenance
               link may not differ by half a utility class. -->
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink
              :href="data.risUrl"
              class="link-inline tap-target"
            >Im RIS ansehen</ExternalLink>
            <!-- As on the draft page (21.10.2026). No Geschäftszahl to cite,
                 so the type word and the title name it. -->
            <CiteButton
              :text="citeLineDe(citeAs, data.risUrl)"
              subject="Den Entwurf"
            />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            {{ RIS_KIND_LABEL[data.kind] }}
          </span>
        </template>
        <!-- The long title only when it says more than the heading already
             does; on a Verordnung it is where the subject matter lives.
             Without the „(Kurztitel – Abkürzung)" the heading already says,
             and clamped to three lines above `LONG_TITLE_CLAMP_CHARS`: a
             Sammelverordnung lists every act it amends, two thousand
             characters and more (`app/utils/longTitle.ts`, 14.11.2026). The
             toggle sits under the text it opens; a native <details>, so no
             hydration is needed, and the clamp lifts by `:has([open])`. -->
        <div v-if="lede" class="group/lede mt-1">
          <p
            class="text-sm text-ink-secondary"
            :class="ledeClamped && 'line-clamp-3 group-has-[details[open]]/lede:line-clamp-none'"
          >
            {{ lede }}
          </p>
          <Disclosure v-if="ledeClamped" size="sm" tone="secondary">
            <template #summary>
              <span class="group-open/disclosure:hidden">Ganzen Langtitel lesen</span>
              <span class="hidden group-open/disclosure:inline">Weniger anzeigen</span>
            </template>
          </Disclosure>
        </div>
        <p v-if="data.ministryCode" class="mt-2 text-sm text-ink-secondary">
          <MinistryLinks :ministries="ministryLinks" />
        </p>
        <p v-else-if="data.ministryName" class="mt-2 text-sm text-ink-secondary">
          Vom {{ data.ministryName }}
        </p>
        <!-- The Vorblatt's goals (`SummaryLead`, 05.12.2026); „mehr" opens
             the Vorblatt they were read from. -->
        <SummaryLead v-if="zieleLead" :lead="zieleLead.lead" :href="zieleLead.href" :link-text="VORBLATT_LEAD_LINK_TEXT_DE" :link-name="VORBLATT_LEAD_LINK_DE" external />
      </DraftHeader>
    </template>

    <template #state="{ data }">
      <!-- The map, in the slot the draft page gives its station bar.

           A BAR OF ITS OWN SINCE 26.09.2026, for a Verordnung: Entwurf ·
           Begutachtung · Bundesgesetzblatt II. Until then the card said
           „Station 2 von 3" in words, on the argument that a last station
           the monitor did not follow would be a promise rather than a map.
           Since the BGBl-II match of 19.09.2026 it is followed, so the
           argument had lapsed and the card was the counter the draft page
           dropped on 18.09.2026, standing in for rows it never drew
           (`regulationStations`). A Gesetz or an untyped record has no
           path here that can be read to its end: its card is the heading
           alone. Its dates sentence and kind hint stood under that heading
           until 15.11.2026 and moved to the sections (`ProcedureCard`, (1)).

           The link leads to the overview of all paths (`/wege`, since
           14.11.2026): „why three stations and not five" is answered there,
           and the card no longer says it itself (the sentence that did went
           on 26.09.2026). Which path to open (`?weg=`) is set where the page
           is integrated. -->
      <ProcedureCard
        :status="regulationStatusDe(data.active, outcome?.state === 'kundgemacht')"
        :stations="spineStations"
        :anchors="stationAnchors"
        :comparison-anchors="comparisonAnchors"
        :link="allRoutesLink(wegLink)"
      />
    </template>

    <template #door-begutachtung="{ data }">
      <!-- „Ministerium" rather than „Ressort", here and in
           `risFilingNote`: one word per thing. The page carried both side by
           side, and „Ressort" is the administration's word, not the
           reader's. -->
      <!-- One sentence since 30.09.2026, and it knows whether there is a
           Begleitschreiben: the address is in it, or it is published
           nowhere. „es gibt kein Formular des Parlaments" went — the button
           below is the Begleitschreiben, not a form. Without one the button
           opens the RIS record, so the sentence no longer has to send the
           reader there (02.11.2026). -->
      <p class="mt-2 text-sm text-ink">
        <template v-if="data.coverLetter">
          Stellungnahmen gehen hier direkt an das Ministerium – an die Adresse
          im Begleitschreiben.
        </template>
        <template v-else>
          <GapNote as="span" kind="notPublished" text="eine Einreichadresse." />
          Stellungnahmen gehen hier direkt an das Ministerium.
        </template>
      </p>
    </template>

    <template #default="{ data }">
      <!-- ONE chapter, „Der Entwurf", with h3 blocks — the draft page's
           anatomy. Until 30.09.2026 comparison, reasoning and documents were
           three h2 sections of their own here, so the folded document list
           stood as a chapter heading of the same weight as the diff.

           FIRST what the draft changes, then why, and the documents last,
           folded — the order of the draft page since 30.09.2026, for the same
           reason: a reader who opens a draft wants the diff, and nobody comes
           for the PDFs. Until then the Erläuterungen led here. -->
      <DetailSection :id="SECTION_ID.entwurf" heading="Der Entwurf">
        <!-- What kind of record this is, where it is no Verordnung
             (`RIS_KIND_HINT`). It stood in the state card under the
             heading until 15.11.2026; the card carries the state and
             nothing under it (`ProcedureCard`), so the hint opens the
             section on the draft it describes. The dates it stood with
             are the Frist fact in „Die Begutachtung". -->
        <p v-if="RIS_KIND_HINT[data.kind]" class="text-sm text-ink-secondary">
          {{ RIS_KIND_HINT[data.kind] }}
        </p>

        <!-- The ressort's own comparison, from day one — and on these pages it
             carries more weight than on a Ministerialentwurf's. There is no
             Regierungsvorlage to compare against later and no parliamentary
             Kurzinformation above it, so this is the only place the procedure
             says what would change. Shown since 26.09.2026; until then both
             services were keyed on (GP, Nummer) and two thirds of the corpus
             had no section at all. -->
        <!-- The section's lede (`EntwurfFrame`): what the Vorblatt names as
             significant effects, then where the draft comes from — EU law,
             with its deadlines, only with a named act. -->
        <EntwurfFrame :vorblatt="vorblatt" :eu="euRecht" :timeline="euTimelineCtx" />

        <PageSubsection id="gegenueberstellung" heading="Was ändert der Entwurf?">
          <TextComparisonSection anchor="gegenueberstellung" :ris-id="data.id" :cite-as="citeAs" :kind="data.kind" />
        </PageSubsection>

        <!-- It weighs more here than on the draft page: this Verfahren has no
             Kurzbeschreibung from Parliament, because it never reaches
             Parliament. The Erläuterungen are therefore the only information
             about its purpose the Verfahren publishes at all — and 72,1 % of
             the Verordnung records carry them (`pnpm corpus:verordnungen`).
             Still second: its Besonderer Teil hangs at the §§ of the comparison
             above anyway. -->
        <PageSubsection id="erlaeuterungen" heading="Was das Ministerium begründet">
          <ExplanationsSection :ris-id="data.id" />
        </PageSubsection>

        <!-- The house fold (`FoldSection`), as on the draft page and in
             DraftDescription: the outline does not depend on what is open,
             find-in-page still opens it, and nothing above it moves when it
             opens. -->
        <FoldSection
          :heading="documents.length ? `Dokumente (${documents.length})` : 'Dokumente'"
          heading-id="dokumente"
        >
          <div class="pb-2">
            <!-- THE ZITIERFORM, since 26.09.2026 — the one deliberate gap the
                 anatomy comparison of 17.09.2026 left open.

                 These Verfahren have no Geschäftszahl, so „132/ME" — the string
                 a reader quotes and a lawyer cites — had no counterpart on the
                 page. The RIS Dokumentnummer is it: how RIS addresses the
                 record, what „Im RIS ansehen" resolves, and this page's own URL.
                 Until now it was on screen only in the address bar, with nothing
                 saying what it was.

                 HERE AND NOT IN THE HEADER, and the first two attempts are the
                 reason. In the Metazeile beside the type word it cost the phone
                 TWO EXTRA LINES above the h1 (three meta rows at 500 px against
                 the draft page's one). Moved one line down into the
                 Herkunftszeile it was worse in kind rather than in size: that
                 line is human-readable facts separated by „·" — a ministry, a
                 link label — and a 42-character GUID at the same size, weight
                 and colour is not the same kind of thing, so it read as noise
                 and pushed the link onto its own line.

                 The mistake behind both was reasoning from the anatomy table
                 instead of from the string. „137/ME" belongs in the header
                 because it is short and people say it out loud; `BEGUT_C7697…`
                 is a lookup key nobody carries in their head. So it keeps the
                 JOB, not the slot: it stands with the sentence that already
                 names the source, at the bottom, where whoever wants to cite or
                 download is looking anyway — and in its own typographic class,
                 so it reads as a key and not as prose. -->
            <p class="mt-1 text-sm text-ink-secondary">
              <!-- Source and key as a caption since 30.09.2026, not two
                   sentences: „Aus dem Rechtsinformationssystem des Bundes (RIS),
                   CC BY 4.0. Im RIS steht dieser Entwurf unter der
                   Dokumentnummer …". The licence went on 02.10.2026, as in
                   every credit line: what may be claimed per source is
                   `/quellen`'s, linked from the footer of every page. -->
              Quelle: RIS · Dokumentnummer
              <!-- Not a link: it would be the second element on this page
                   pointing at the RIS page the header already links, and the
                   draft page makes the same split — the Geschäftszahl is text,
                   its resolver stands elsewhere. `break-all` because 42
                   characters do not fit a phone column unbroken. -->
              <span class="break-all font-mono text-xs text-ink">{{ data.id }}</span>.
            </p>
            <div class="mt-3">
              <DocumentList :documents="documents" source="ris.bka.gv.at" :cite-as="citeAs" />
            </div>
            <!-- No second "Datensatz im RIS" link here: the header line already
                 carries it, in the slot where the draft page puts "Auf
                 parlament.gv.at ansehen" — provenance belongs next to the
                 item's identity, not mid-page as an action it is not. -->
          </div>
        </FoldSection>
      </DetailSection>

      <!-- The Begutachtung, as on the draft page and unconditional as there:
           it is what the page is about, running or closed (03.10.2026 — until
           then the page had no such section, and while the Frist ran the
           station had nothing below the bar to lead to). What it holds is
           what this procedure publishes: the closed Frist, and that the
           Stellungnahmen are not published — where the draft page has its
           list. -->
      <DetailSection :id="SECTION_ID.begutachtung" heading="Die Begutachtung">
        <!-- In both states, as on the draft page: the action card counts
             down, the bar measures the window against the Regelfall. -->
        <!-- „Wie lang war die Begutachtungsfrist?" is the frame's row: the range and the bar
             against the Regelfall and the period's median
             (`DraftFristChart`), as on the draft page. -->
        <div v-if="fristFacts.length">
          <FactList :facts="fristFacts">
            <template #value-frist-dauer>
              <DraftFristChart :start="data.startedAt" :deadline="data.deadline" :kind="fristKind" />
            </template>
          </FactList>
          <!-- The dates are the RIS record's, the bar's median is ours
               (`FRIST_SOURCES`, `medianShown`). -->
          <SectionCredits
            :sources="FRIST_SOURCES"
            :marked="false"
            :own="medianShown ? 'Median' : undefined"
          >
            <ExternalLink :href="data.risUrl" class="link-muted">Begutachtungsfrist</ExternalLink>
            <!-- What the Frist is held against, as under a
                 Ministerialentwurf's bar; both dates are the record's. -->
            <template #method>
              <MethodFrist start-source="ris-record" :median="medianShown ? fristKind : null" />
            </template>
          </SectionCredits>
        </div>
        <PageSubsection heading="Stellungnahmen">
          <!-- Why there is no list opens in place (14.11.2026; on
               /so-funktionierts#ohne-stellungnahmen from 30.09.2026). In
               both states: it is as true while the Frist runs, and the
               action card above only says where they go. A row, not a
               <p>: the `TermNote` is a <details> and opens beneath it.
               The Verordnung's definition names a Verordnung; a Gesetz or
               an untyped record of this page gets the same reason without
               the word — its Stellungnahme goes to the ministry too (the
               card above), and no list of them is published. -->
          <div class="flex flex-wrap items-center gap-x-1 text-sm text-ink-secondary">
            <GapNote as="span" kind="notPublished">die Stellungnahmen&nbsp;–</GapNote>
            <TermNote v-if="data.kind === 'verordnung'" term="nicht-gezaehlt-verordnung">warum?</TermNote>
            <TermNote v-else>
              warum?
              <template #note>
                <p class="hyphens-auto text-sm leading-relaxed text-ink-secondary">
                  Eine Stellungnahme geht hier direkt an das Ministerium, und
                  eine öffentliche Liste der Einreichungen gibt es nicht.
                </p>
              </template>
            </TermNote>
          </div>
        </PageSubsection>
      </DetailSection>

      <!-- The end of a Verordnung's path, where it was found (21.10.2026):
           the Kundmachung, its citation and the geltende Fassung — the
           law's section on the draft page, in the same anatomy. -->
      <RegulationBgblSection
        v-if="outcome?.state === 'kundgemacht' && outcome.nummer"
        :outcome="outcome"
        :fassung="fassung ?? null"
      />
    </template>
  </DetailPage>
</template>
