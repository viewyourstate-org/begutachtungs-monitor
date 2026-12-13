<script setup lang="ts">
import type { AnliegenDetail, RvStatementsResponse } from '#shared/types'
import { anliegenApiBase, anliegenKindOfSegment, anliegenRootOf } from '#shared/utils/anliegen'
import { ANLIEGEN_BACK_DE, ANLIEGEN_LIST_DE, ANLIEGEN_PAGE_DE, anliegenLoadingLabelDe, anliegenView, type AnliegenStationSection } from '~/utils/anliegenView'
import { NOT_FOLLOWED_DE, notFollowedOf, type NotFollowed } from '~/utils/notFollowed'
import type { PageDoor } from '~/utils/pageDoors'
import type { SourceEntry } from '#shared/utils/provenance'
import { PARLIAMENT_RECORD_DE, placedByMonitor, recordSources, type RowRecord } from '~/utils/parliamentRecord'

/**
 * The page of one Anliegen an den Bund — a Petition
 * (`/anliegen/<GP>/petition/<nr>`), a parlamentarische Bürgerinitiative
 * (`…/buergerinitiative/<nr>`), a Volksbegehren (`…/volksbegehren/<nr>`,
 * its d.B. number), or a Petition an den Bundesrat
 * (`/anliegen/BR/petition-bundesrat/<nr>`: the Bundesrat has no period). Step 2 of
 * `docs/research/umsetzungsplan-petitionen-volksbegehren.md`.
 *
 * A DIFFERENT OBJECT FROM A DRAFT: no law has to result and none of the
 * three walks the five stations, so the page has a rail of its own
 * (`AnliegenRail`) and borrows the draft page's grammar, not its components
 * where those take a draft's types. Its order: header, the rail under the
 * one-line state, the door while the item's own flag is open, then ONE
 * SECTION PER STEP, under the rail row's own name and in its order
 * (15.11.2026; `anliegenSections`). The rail carries each step's summary
 * and links into its section; the section carries the rest, and what it
 * cannot show as gap sentences under its facts (`section.gaps`). A stage
 * the monitor could not place is a gap of the whole course and closes the
 * state card under the rail. Until 06.12.2026 the gaps stood together in
 * a last chapter, „Was diese Seite nicht zeigt" (`#nicht-gezeigt`), the
 * one chapter that was no step of the rail. The Einbringung's section holds the documents and the
 * Unterstützungen with their door, the committee's the Stellungnahmen with
 * theirs (`statementsAt`) — each door once more at the end of the section
 * where one decides to act (docs/decisions.md, „The door stands twice").
 * The frame, the door cards and the sections are the detail pages' shared
 * skeleton (`DetailPage`, `DetailSection`, 05.12.2026).
 *
 * Every word comes from `anliegenView` (`app/utils/anliegenView.ts`), so a
 * second language replaces that module, not this template.
 */
definePageMeta({
  // One address per item, as on the item page of a Vorlage: lowercased,
  // uppercased or zero-padded links 301 to the canonical one.
  middleware: [
    (to) => {
      const gpParam = String(to.params.gp ?? '')
      const kindParam = String(to.params.kind ?? '')
      const nrParam = String(to.params.nr ?? '')
      const root = anliegenRootOf(gpParam.toUpperCase(), kindParam.toLowerCase(), nrParam)
      if (!root) return
      if (gpParam !== root.gp || kindParam !== root.kind || nrParam !== String(root.inr)) {
        return navigateTo({ path: `/anliegen/${root.gp}/${root.kind}/${root.inr}`, query: to.query, hash: to.hash }, { redirectCode: 301 })
      }
    },
  ],
  validate: (route) =>
    anliegenRootOf(String(route.params.gp ?? '').toUpperCase(), String(route.params.kind ?? '').toLowerCase(), String(route.params.nr ?? '')) !== null,
})

const route = useRoute()
const root = computed(() => anliegenRootOf(String(route.params.gp ?? ''), String(route.params.kind ?? ''), String(route.params.nr ?? '')))
const url = computed(() => (root.value ? anliegenApiBase(root.value) : ''))
const loadingLabel = computed(() => anliegenLoadingLabelDe(anliegenKindOfSegment(String(route.params.kind ?? ''))))

const { data, error, refresh, status } = await useFetch<AnliegenDetail>(url, { lazy: true })

/* A 404 is one of two things, as on the page of a Vorlage: Parliament has no
 * such item, or the record is another item (a Beilage that is no
 * Volksbegehren) — then the refusal carries the item's page at Parliament. */
const notFound = (refusal: NotFollowed | null) => createError({
  statusCode: 404,
  statusMessage: refusal ? NOT_FOLLOWED_DE.title : 'Gegenstand nicht gefunden',
  data: refusal ?? undefined,
  fatal: true,
})
if (error.value?.statusCode === 404 || error.value?.statusCode === 400) {
  throw notFound(notFollowedOf(error.value))
}
watch(error, (e) => {
  if (e?.statusCode !== 404 && e?.statusCode !== 400) return
  showError(notFound(notFollowedOf(e)))
})

/* The record and its words together, so every slot of the skeleton reads
 * both under one narrowing (`DetailPage` hands its `data` back). */
const page = computed(() => (data.value ? { item: data.value, view: anliegenView(data.value) } : null))

/* The door, built by the view (`anliegenParticipation`): one card while the
 * item's own flag is open, each action repeating as the short card at the
 * end of its section — Unterstützen with the Einbringung, the
 * Stellungnahme's forms under the Stellungnahmen. */
const doors = computed<PageDoor[]>(() => {
  const door = page.value?.view.participation.door
  return door ? [door] : []
})

/** The Wortlaut's credit: Parliament's Beilage, for which no licence is claimed (`/quellen`, Volksbegehren). */
const WORTLAUT_SOURCES: SourceEntry[] = [{ what: 'Wortlaut', publisher: 'parlament', terms: 'keine-lizenz' }]

/* Everything a section draws beside its documents and Stellungnahmen, read
 * once per section: the frame's facts (`FactList`; the value is the fact
 * line in the slot), the rows a hearing stands under, the step's debates
 * and articles under the frame (08.12.2026, as in „Im Parlament"), on the
 * last section what found no step, and the credit line — the
 * Parlamentskorrespondenz and the Stenographische Protokolle where the
 * section shows them (`recordSources`), the „Zuordnung" where the monitor
 * placed an article, the „Methode" where any of it or a hearing is shown. */
function partsOf(section: AnliegenStationSection) {
  const unplaced = section.unplaced
  const shown: RowRecord = {
    debates: [...section.record.debates, ...(unplaced?.debates ?? [])],
    articles: [...section.record.articles, ...(unplaced?.articles ?? [])],
  }
  const recorded = shown.debates.length > 0 || shown.articles.length > 0
  /* What the step cannot show stands as rows of its frame after its facts
   * (12.12.2026, maintainer: under the credit line the sentences floated
   * apart from what they qualify), each named after what is missing. */
  const gapRows = section.gaps.map((gap, i) => ({ key: `gap-${i}`, gap }))
  /* Under a row: the committee's hearing, or why it is not known (`withHearing`), and a note that
   * explains the row (`noteAfter`) — one slot per row, so neither can replace the other. */
  const afterRows = section.rows.flatMap((r) => {
    const note = section.noteAfter === r.key ? section.note : null
    return r.hearing || note ? [{ key: r.key, hearing: r.hearing ?? null, note }] : []
  })
  return {
    section,
    facts: [
      ...section.rows.map((r) => ({ key: r.key, title: r.title })),
      ...section.gaps.map((g, i) => ({ key: `gap-${i}`, title: g.title })),
    ],
    factRows: section.rows.filter((r) => r.facts.length > 0),
    gapRows,
    afterRows,
    record: section.record,
    unplaced,
    recorded,
    credits: {
      sources: recordSources(shown),
      placed: placedByMonitor(shown.articles),
      articles: shown.articles.length > 0,
      debates: shown.debates.length > 0,
      shown: recorded || section.hearing !== null,
    },
  }
}
const sectionParts = computed(() => (page.value ? page.value.view.sections.map(partsOf) : []))
/* Where an arrival's article stands, for the „Methode": the first step, as the rail names it. */
const arrivalAtDe = (kind: string) => PARLIAMENT_RECORD_DE.arrivalAt[kind === 'volksbegehren' ? 'volksbegehren' : 'anliegen']

/* The Stellungnahmen — client-side and lazy, as on the page of a Vorlage:
 * list 142 must not sit in the SSR path. Registered here only, where it is
 * read, so no other call site shares its options. */
const { data: statements, error: statementsError } = await useFetch<RvStatementsResponse>(() => `${url.value}/stellungnahmen`, {
  lazy: true,
  server: false,
  enabled: computed(() => Boolean(root.value)),
})
/* Shown where it says something the section's rows do not: rows, or an
 * open window with none yet. A closed item with none has the row
 * „Stellungnahmen: 0" instead (`statementsCountRow`), or, on a Volksbegehren
 * before 01.08.2021, „Stellungnahmen: erst ab 01.08.2021 möglich"
 * (`AnliegenDetail.predatesFiling`); for the other kinds whether one was
 * ever possible is not read (`CLOSED_BOTH`). */
const statementsShown = computed(() => {
  if (statementsError.value) return true
  const s = statements.value
  if (!s) return false
  return s.total > 0 || data.value?.participation.statements === 'open'
})

useSeoMeta({
  title: () => page.value?.view.seo.title ?? loadingLabel.value,
  description: () => page.value?.view.seo.description ?? ANLIEGEN_LIST_DE.seoFallback,
  ogTitle: () => page.value?.view.seo.ogTitle ?? loadingLabel.value,
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="page"
    :loading-label="loadingLabel"
    :back="ANLIEGEN_BACK_DE"
    :doors="doors"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <AnliegenSkeleton :label="label" />
    </template>
    <template #header="{ data: { item, view } }">
      <DraftHeader :title="item.title">
        <!-- „Zitieren" beside the link, as on a draft's page: the citation
             and the same address the link opens, for a footnote. -->
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink :href="item.parliamentUrl" class="link-inline tap-target">{{ ANLIEGEN_PAGE_DE.parliamentLink }}</ExternalLink>
            <CiteButton :text="view.cite.text" :subject="view.cite.subject" />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            <span class="text-ink">{{ view.identity.kind }}</span> {{ view.identity.rest }}
          </span>
        </template>
        <!-- What the Anliegen is about, in Parliament's topics (08.12.2026),
             as under a Ministerialentwurf's title (`TopicLinks`): each a
             link into the list under that topic, commas between them. -->
        <p v-if="view.topics" class="mt-2 text-sm text-ink-secondary">
          {{ view.topics.lead }}<template v-for="(t, i) in view.topics.links" :key="t.label">
            <NuxtLink :to="t.to" :aria-label="t.title" :title="t.title" class="link-inline">{{ t.label }}</NuxtLink><template v-if="i < view.topics.links.length - 1">, </template>
          </template>
        </p>
        <!-- A Volksbegehren's demand in its own words (08.12.2026,
             `SummaryLead`): what it asks for, before the card. -->
        <SummaryLead v-if="view.lead" :lead="view.lead.lead" :href="view.lead.href" :link-name="view.lead.linkName" />
      </DraftHeader>
    </template>

    <!-- The state card of every detail page (`ProcedureCard`), with the
         Anliegen's own rail in place of the five stations. One weight for
         every state — success and shelving get one colour (framing rule). -->
    <template #state="{ data: { view } }">
      <ProcedureCard
        :status="view.headline.text"
        :link="view.headline.link ? { to: view.headline.link.href, label: view.headline.link.label } : null"
      >
        <template #rail>
          <AnliegenRail class="mt-4" :rows="view.rail" :label="view.railLabel" />
        </template>
        <!-- A stage the monitor could not place belongs to no step: it is
             said under the rail, as on the EU Citizens' Initiative's page. -->
        <template #footer>
          <GapNote v-if="view.unreadStages" :kind="view.unreadStages.kind" class="mt-3 text-sm text-ink-secondary">
            <AnliegenFactText :fact="view.unreadStages" />
          </GapNote>
        </template>
      </ProcedureCard>
    </template>

    <!-- The door (`doors`) only on the item's own open flag; closed, one
         muted line and no blue. The line states the procedure, not a gap:
         nothing is missing from the record, the window is shut. Where a
         Volksbegehren's Unterstützung happens is its first station,
         „Eintragung". -->
    <template #notes="{ data: { view } }">
      <p v-if="view.participation.closedLine" class="mt-6 text-sm text-ink-muted">
        {{ view.participation.closedLine }}
      </p>
    </template>

    <!-- One section per step, under the rail row's name: the rail is the
         table of contents, the rows here what its summary leaves out. -->
    <template #default="{ data: { item, view } }">
      <DetailSection
        v-for="{ section, facts, factRows, gapRows, afterRows, record, unplaced, recorded, credits } in sectionParts"
        :id="section.anchor"
        :key="section.id"
        :heading="section.heading"
      >
        <div v-if="facts.length || section.note || recorded">
          <!-- The course's last section keeps the old chapter's anchor
               (`#nicht-gezeigt`, until 06.12.2026) on its frame, which holds
               its gap rows. -->
          <FactList
            v-if="facts.length"
            :id="section === view.sections.at(-1) && gapRows.length ? 'nicht-gezeigt' : undefined"
            :facts="facts"
            class="scroll-mt-6"
          >
            <template v-for="r in factRows" :key="r.key" #[`value-${r.key}`]>
              <p class="leading-snug"><AnliegenFactLine :facts="r.facts" /></p>
            </template>
            <!-- Under the row that names the committee's report or its
                 deliberation, whether it heard Auskunftspersonen (08.12.2026)
                 or why that is not known; under the row it explains, a note,
                 quieter than its fact. -->
            <template v-for="r in afterRows" :key="`after-${r.key}`" #[`after-${r.key}`]>
              <CommitteeHearingNote v-if="r.hearing" :hearing="r.hearing.value" :sammelbericht="r.hearing.sammelbericht" gap />
              <p v-if="r.note" class="mt-1 text-sm text-ink-secondary">{{ r.note }}</p>
            </template>
            <!-- What the step cannot show, as rows of its facts: named after
                 what is missing, the gap sentence with its lead word as the
                 value. -->
            <template v-for="r in gapRows" :key="r.key" #[`value-${r.key}`]>
              <GapNote :kind="r.gap.kind" class="leading-snug">
                <AnliegenFactText :fact="r.gap" />
              </GapNote>
            </template>
          </FactList>
          <!-- A step's debates and the Parlamentskorrespondenz's articles
               (08.12.2026), under the frame as in „Im Parlament": the debate
               a fold, the articles under their heading, both h3 under the
               step's chapter. What found no step closes the course's last
               section under „Weitere Meldungen", debates and articles
               alike, so none reads as that step's. -->
          <div v-if="recorded" class="mt-6 space-y-6">
            <DebateList v-if="record.debates.length" :debates="record.debates" :level="3" />
            <PageSubsection v-if="record.articles.length" :heading="PARLIAMENT_RECORD_DE.articlesLabel">
              <CorrespondenceList :articles="record.articles" :more-href="item.parliamentUrl" />
            </PageSubsection>
            <PageSubsection v-if="unplaced" :heading="PARLIAMENT_RECORD_DE.unplacedTitle">
              <div class="space-y-4">
                <DebateList v-if="unplaced.debates.length" :debates="unplaced.debates" />
                <CorrespondenceList v-if="unplaced.articles.length" :articles="unplaced.articles" :more-href="item.parliamentUrl" />
              </div>
            </PageSubsection>
          </div>
          <!-- An explanation, not a fact: under the facts, quieter. -->
          <p v-if="section.note && !section.noteAfter" class="text-sm text-ink-secondary" :class="facts.length || recorded ? 'mt-3' : ''">{{ section.note }}</p>
          <!-- Each section's credit as the view decides it (`sectionCredit`), with
               the record's sources and the „Methode" where the step shows
               debates, articles or a hearing (08.12.2026). -->
          <SectionCredits v-if="section.credit" :sources="[]" :marked="false" :own="credits.placed ? PARLIAMENT_RECORD_DE.creditPlacement : undefined">
            <span>{{ section.credit.before }}<ExternalLink :href="section.credit.href" class="link-muted">{{ section.credit.label }}</ExternalLink></span>
            <span v-for="source in credits.sources" :key="source.what">{{ source.what }}</span>
            <template v-if="credits.shown" #method>
              <MethodParlamentsbericht
                :articles="credits.articles"
                :placed="credits.placed"
                :debates="credits.debates"
                :hearing="section.hearing !== null"
                :sammelbericht="section.hearing === 'sammelbericht'"
                :arrival-at="arrivalAtDe(item.root.kind)"
              />
            </template>
          </SectionCredits>
        </div>

        <!-- A Volksbegehren's demand, whole (08.12.2026), where the lead's
             „mehr" leads: the text people signed, in the Beilage's words.
             Its Begründung is not shown (long, with third parties' words
             and in one case a private person's name); a row of the frame
             above says where it stands (`elsewhereRows`). -->
        <PageSubsection
          v-if="section.id === 'eingebracht' && view.wortlaut"
          id="wortlaut"
          :heading="ANLIEGEN_PAGE_DE.wortlautHeading"
        >
          <DraftDescription :blocks="view.wortlaut.blocks" />
          <SectionCredits :sources="WORTLAUT_SOURCES" :marked="false">
            <ExternalLink :href="view.wortlaut.url" class="link-muted">{{ ANLIEGEN_PAGE_DE.wortlautSource }}</ExternalLink>
          </SectionCredits>
        </PageSubsection>

        <!-- The item's own documents, with the step that brought it in.
             „Keine Veröffentlichung der Dokumente" (14 Petitionen an den
             Bundesrat) is a row of the frame (`GAPS_DE.documentsWithheld`). -->
        <PageSubsection
          v-if="section.id === 'eingebracht' && item.documents.length"
          id="dokumente"
          :heading="ANLIEGEN_PAGE_DE.documentsHeading"
        >
          <DocumentList :documents="item.documents" />
        </PageSubsection>

        <!-- The Stellungnahmen as on a Regierungsvorlage: the same panel,
             the same classification, persons counted and never named. -->
        <PageSubsection
          v-if="section.id === view.statementsAt && statementsShown"
          id="stellungnahmen"
          :heading="view.statementsHeading"
        >
          <GapNote v-if="statementsError" kind="unavailable" class="text-sm text-ink-secondary">
            {{ ANLIEGEN_PAGE_DE.statementsFailed }}
            <ExternalLink :href="item.parliamentUrl" class="link-muted">{{ ANLIEGEN_PAGE_DE.statementsFailedLink }}</ExternalLink>.
          </GapNote>
          <RvStatements
            v-else-if="statements"
            :data="statements"
            :filing-open="item.participation.statements === 'open'"
            :item="item.root.kind"
            bare
          />
        </PageSubsection>
        <!-- The door once more stands at the section's end by itself
             (`DetailSection`, the action's `section`). -->
      </DetailSection>
    </template>
  </DetailPage>
</template>
