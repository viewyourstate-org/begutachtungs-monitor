<script setup lang="ts">
import { BUND_BACK_DE, WEGE_PATH } from '#shared/utils/levelPaths'
import { SECTION_ID } from '~/utils/detailPage'
import { wegFor, wegHref, type MotionDraft } from '~/utils/wege'
import type { AmendedLawsResponse, RvStatementsResponse, VorlageDetail } from '#shared/types'
import type { ComparisonId, StationId } from '~/utils/spine'
import { STATEMENT_QUOTE_SOURCE, statementQuoteFor } from '~/utils/statementQuote'
import type { PageDoor } from '~/utils/pageDoors'
import { allRoutesLink, vorlageStations, vorlageStatusDe, SECOND_ROUND_CLAUSE } from '~/utils/spine'
import { citeLineDe } from '#shared/utils/citations'
import { parliamentComparisonAnchor } from '#shared/utils/lawStations'
import { itemStationOptions } from '~/utils/itemStations'
import { parliamentStepAnchor } from '~/utils/parliamentParts'
import { GP_RE, parseInr } from '#shared/utils/gp'
import { carriesDraft, draftRedirectOf } from '#shared/utils/motionPath'
import { itemPageKindOf } from '#shared/utils/pagePaths'
import { itemPath, itypOfItemKind, vorlageApiBase } from '#shared/utils/procedureRoot'
import { NOT_FOLLOWED_DE, notFollowedOf, type NotFollowed } from '~/utils/notFollowed'
import { carriedDraftsDe, itemBylineDe, itemCiteAsDe, itemCopyDe, noRvReasonDe } from '~/utils/itemKind'

/**
 * The page of a law that came to the Nationalrat without a Begutachtung — a
 * Regierungsvorlage (`/bund/vorlagen/<GP>/<nr>`), a selbständiger
 * Antrag (`/bund/antraege/<GP>/<nr>`) or, since 14.11.2026, a committee's
 * motion (`/bund/ausschussantraege/<GP>/<nr>`), a motion of the
 * Bundesrat (`/bund/bundesratsantraege/<GP>/<nr>`) or a treaty's Vorlage
 * (`/bund/staatsvertraege/<GP>/<nr>`, a Staatsvertrag or an
 * Art.-15a-Vereinbarung). The Bund's other pages stand in folders of their
 * own, which win over the changing `[kind]`.
 *
 * THE ADDRESS NAMES THE KIND (decision 4 of 14.11.2026). Every kind of type
 * `I` shares one number space, so `/vorlagen/…/14` and
 * `/ausschussantraege/…/14` read the same record; which one is the item's address only its document
 * type says, and once the record is there the other one 301s to it.
 *
 * ONE FILE FOR BOTH, with the kind as a validated segment: the two differ in
 * a handful of words and in which sections have something to show, not in
 * structure, and two thin files over one component would be a third file for
 * the same page. The draft page's sections stand in the draft page's order,
 * minus the ones that need a Ministerialentwurf: no Begutachtung, no Frist,
 * no draft documents.
 */
definePageMeta({
  // One address per item, as on the draft page: lowercased or zero-padded
  // links 301 to the canonical one, query and anchor kept.
  middleware: [
    (to) => {
      const gpParam = String(to.params.gp ?? '')
      const kindParam = String(to.params.kind ?? '')
      const inrParam = String(to.params.inr ?? '')
      const gp = gpParam.toUpperCase()
      const kind = itemPageKindOf(kindParam.toLowerCase())
      const inr = parseInr(inrParam)
      if (!GP_RE.test(gp) || !kind || inr === null) return
      if (gpParam !== gp || kindParam !== kindParam.toLowerCase() || inrParam !== String(inr)) {
        return navigateTo({ path: itemPath(gp, kind, inr), query: to.query, hash: to.hash }, { redirectCode: 301 })
      }
    },
  ],
  validate: (route) =>
    GP_RE.test(String(route.params.gp ?? '').toUpperCase()) &&
    itemPageKindOf(String(route.params.kind ?? '').toLowerCase()) !== null &&
    parseInr(String(route.params.inr ?? '')) !== null,
})

const route = useRoute()
const gp = computed(() => String(route.params.gp ?? ''))
/** What the address says the item is; its record has the last word (`itemKind`). */
const addressKind = computed(() => itemPageKindOf(String(route.params.kind ?? '')) ?? 'regierungsvorlage')
const ityp = computed(() => itypOfItemKind(addressKind.value))
const inr = computed(() => Number(route.params.inr ?? 0))
const url = computed(() => vorlageApiBase(gp.value, ityp.value, inr.value))
/** What the motion carries of a draft: one whole, only parts, or none the routes know (`wegFor`). */
const motionDraftOf = (drafts: readonly { path: Parameters<typeof carriesDraft>[0] }[]): MotionDraft =>
  drafts.some((c) => carriesDraft(c.path)) ? 'whole' : drafts.length ? 'part' : 'none'
/** The map card's way out: the overview of all paths; this page's own row
 *  only where the law came without a Begutachtung, or a committee's motion
 *  by whether it carries a draft (`wegFor`). */
const vorlageWeg = computed(() => {
  const d = data.value
  const id = d
    ? wegFor({ source: 'vorlage', ityp: d.ityp, withoutBegutachtung: d.withoutBegutachtung, itemKind: d.itemKind, motionDraft: motionDraftOf(d.carriedDrafts ?? []) })
    : null
  return id ? wegHref(id) : WEGE_PATH
})
/** What the item is, from its record — the route's segment until it arrives. */
const itemKind = computed(() => data.value?.itemKind ?? addressKind.value)
/** Its words, a third of the Bundesrat's members told from the Bundesrat (`itemCopyDe`). */
const kindCopy = computed(() => itemCopyDe({ itemKind: itemKind.value, variant: data.value?.variant, treatyKind: data.value?.treatyKind }))
/** A treaty's Vorlage (`RVS`, step 5 of 14.11.2026): no Stellungnahmen, no
 *  text comparison, no law in force it changes. */
const isTreaty = computed(() => itemKind.value === 'staatsvertrag')
const doorQuote = computed(() => statementQuoteFor(itemKind.value))
const isCommitteeMotion = computed(() => itemKind.value === 'ausschussantrag')
/** A motion of the Bundesrat (`GABR`, `GABR13`; 14.11.2026). */
const isBundesratMotion = computed(() => itemKind.value === 'bundesratsantrag')
/* What „Im Parlament" and „Im Bundesgesetzblatt" are drawn with
 * (`itemStationOptions`, 22.12.2026): the same for this motion on the page
 * of a draft it carries. */
const stationOptions = computed(() => itemStationOptions({
  itemKind: itemKind.value,
  variant: data.value?.variant,
  enactment: data.value?.enactment,
  textEvolution: data.value?.textEvolution ?? [],
}))
/** Whose text „Im Parlament" and the Stellungnahmen speak of. */
const parliamentItem = computed(() => stationOptions.value.item)
/* The term under the rail (`TERMS`): the committee's own consultation, the
 * budget procedure (10.12.2026), or „ohne Begutachtung" on the list's
 * evidence — the facts `vorlageStations` states; none where the rail says
 * „nicht feststellbar". */
const begutachtungTerm = computed(() => {
  const d = data.value
  if (!d) return null
  if (d.committeeConsultation) return 'ausschussbegutachtung' as const
  if (d.budgetProcedure) return 'bedingungen-budgetverfahren' as const
  return d.withoutBegutachtung ? 'ohne-begutachtung-bund' as const : null
})

const { data, error, refresh, status } = await useFetch<VorlageDetail>(url, { lazy: true })

/* A 404 is one of two things (14.11.2026): Parliament has no such item, or it
 * has one the monitor does not follow — then the refusal carries the item's
 * page at Parliament, and for an Einspruch of the Bundesrat the page of its
 * law, which this address leads to (`notFollowedOf`). */
const notFound = (refusal: NotFollowed | null) => createError({
  statusCode: 404,
  statusMessage: refusal ? NOT_FOLLOWED_DE.title : 'Gegenstand nicht gefunden',
  data: refusal ?? undefined,
  fatal: true,
})
if (error.value?.statusCode === 404 || error.value?.statusCode === 400) {
  const refusal = notFollowedOf(error.value)
  if (refusal?.followedAt) await navigateTo(refusal.followedAt, { redirectCode: 301, replace: true })
  else throw notFound(refusal)
}
watch(error, (e) => {
  if (e?.statusCode !== 404 && e?.statusCode !== 400) return
  const refusal = notFollowedOf(e)
  if (refusal?.followedAt) navigateTo(refusal.followedAt, { replace: true })
  else showError(notFound(refusal))
})

/* A Vorlage whose record names its Ministerialentwurf belongs to that
 * draft's page, which tells the Vorlage's story from the Begutachtung on —
 * a permanent redirect, so the item has one address. On the server before
 * anything renders; after a client-side click once the record arrives.
 *
 * So does an Initiativantrag that is one draft (22.12.2026,
 * `soleCarriedDraft`), with two differences, because that pair is ours, found
 * by wording, not Parliament's record (`draftPathMatch`): a pair of the
 * measured table is a 301 that browsers keep one day, so that a pair a later
 * measurement drops gets its page back within it; a pair only the live match
 * found is a 302 until the table holds it. The query goes along, as to the
 * canonical address below; the anchor the server never sees stays the browser's:
 * `#stellungnahmen` names the Antrag's Stellungnahmen on the draft's page
 * too (`ItemStatements`). */
if (data.value?.draftPath) {
  const redirect = draftRedirectOf(data.value.draftPathMatch)
  if (import.meta.server && redirect.cacheControl) useResponseHeader('cache-control').value = redirect.cacheControl
  await navigateTo({ path: data.value.draftPath, query: route.query }, { redirectCode: redirect.code, replace: true })
}
watch(() => data.value?.draftPath, (path) => {
  if (path) navigateTo({ path, query: route.query, hash: route.hash }, { replace: true })
})

/* The address names the kind: a committee's motion under `/vorlagen/`, or a
 * Regierungsvorlage under `/ausschussantraege/`, moves to its own address —
 * permanently, query and anchor kept. */
const canonicalPath = computed(() => {
  const d = data.value
  if (!d || d.draftPath) return null
  return addressKind.value === d.itemKind ? null : itemPath(d.gp, d.itemKind, d.inr)
})
if (canonicalPath.value) {
  await navigateTo({ path: canonicalPath.value, query: route.query, hash: route.hash }, { redirectCode: 301, replace: true })
}
watch(canonicalPath, (path) => {
  if (path) navigateTo({ path, query: route.query, hash: route.hash }, { replace: true })
})

/* The Stellungnahmen to the Nationalrat — client-side, like the draft
 * page's Vorlage block: list 142 must not sit in the SSR path. */
const { data: statements, error: statementsError } = await useFetch<RvStatementsResponse>(() => `${url.value}/stellungnahmen`, {
  lazy: true,
  server: false,
  // Parliament takes none on a treaty's Vorlage (`ItemFiling`): not asked.
  enabled: computed(() => !isTreaty.value),
})

/* The laws in force the item would change, read off its own first text —
 * client-side and lazy, as on the draft page. */
const { data: amendedLaws } = await useFetch<AmendedLawsResponse>(() => `${url.value}/geltendesrecht`, {
  lazy: true,
  server: false,
  // A Vertragstext amends no law in force: not asked for a treaty.
  enabled: computed(() => !isTreaty.value),
})

/* The item's own Textgegenüberstellung — a Vorlage's from the ressort, an
 * Antrag's Parliament's working copy (12.11.2026). The Erläuterungen only
 * for a Vorlage: an Antrag's Begründung stands inside the Antrag. A
 * committee's motion has neither (its record carries the Bericht and the
 * Gesetzestext, read 14.11.2026), nor has a motion of the Bundesrat (the
 * Gesetzestext and a Begründung, or the Gesetzesantrag alone: 21 and 1940
 * d.B. XXVII). */
const showsAnnex = computed(() => !isCommitteeMotion.value && !isBundesratMotion.value && !isTreaty.value && !amendedLaws.value?.createsNewLaw)
/* Why a kind shows no text comparison, where it shows none (`NO_COMPARISON_DE`). */
const noComparison = computed(() => stationOptions.value.comparisonGap)
/* The first text's own name in every comparison on the page — „Ausschussantrag",
 * „Gesetzesantrag des Bundesrates" —, where its station's („Regierungsvorlage")
 * would be false (`firstTextNameOf`). */
const firstText = computed(() => stationOptions.value.firstText)
/* The record lists no versions of the text (19.12.2026,
 * `itemVersionsUnlisted`): „Im Parlament" names the gap where a committee
 * report exists to point to, for the measured kinds. */
const versionsUnlisted = computed(() => stationOptions.value.versionsUnlisted)

const kindWord = computed(() => kindCopy.value.word)

const stationList = computed(() =>
  data.value
    ? vorlageStations(data.value, {
        createsNewLaw: amendedLaws.value?.createsNewLaw,
        amendedLawCount: amendedLaws.value?.laws.length,
        statementTotal: statements.value?.total,
        showsAnnex: showsAnnex.value,
      })
    : [],
)
const parliamentTextList = computed(() => stationOptions.value.parliamentTexts)
/* The procedure's first text, where every comparison on this page starts. */
const origin = computed(() => stationOptions.value.origin)
/* What „Im Parlament" draws its sub-sections from, once: the section reads
 * it, and so does the rail's anchor, which must see the sub-sections the
 * page draws (`parliamentStepAnchor`). */
const parliamentOptions = computed(() => ({
  parliamentTexts: parliamentTextList.value,
  showDiff: stationOptions.value.showDiff,
  origin: origin.value,
}))
const comparisonAnchors = computed<Partial<Record<ComparisonId, string>>>(() => ({
  ...(showsAnnex.value ? { vorschlag: '#gegenueberstellung' } : {}),
  // The first step's comparison, in its sub-section of „Im Parlament" (`parliamentComparisonAnchor`, 08.12.2026).
  ...(parliamentOptions.value.showDiff ? { parlament: parliamentComparisonAnchor(parliamentTextList.value) ?? undefined } : {}),
}))

/* Which station sections render — the bar's anchors read the same. */
/* A step not reached gets no section (`docs/decisions.md`, „The detail
 * pages"): each entry is null until its station has happened. */
const sections = computed(() => {
  const d = data.value
  const e = d?.enactment ?? null
  return {
    parlament: e,
    bgbl: e && (e.bgblNumber || e.successor?.bgblNumber) ? e : null,
  }
})
const stationAnchors = computed<Partial<Record<StationId, string>>>(() => {
  if (!data.value) return {}
  return {
    ...(data.value.committeeConsultation ? { begutachtung: '#stellungnahmen' } : {}),
    // A motion's „Regierungsvorlage" is pale (16.11.2026, `noRvReasonDe`):
    // no section of its own, so no link; its text stands under „Im
    // Parlament" (`ItemOwnBlocks`), where its row leads.
    ...(noRvReasonDe(data.value) ? {} : { rv: `#${SECTION_ID.entwurf}` }),
    // To the sub-section of the step the row names, else the section
    // (08.12.2026, `parliamentStepAnchor`). A motion's page keeps the
    // section: its own text and Stellungnahmen stand right under „Stand",
    // and they are what a reader of this page came for.
    ...(sections.value.parlament
      ? {
          parlament: noRvReasonDe(data.value)
            ? `#${SECTION_ID.parlament}`
            : parliamentStepAnchor(data.value, parliamentOptions.value),
        }
      : {}),
    ...(sections.value.bgbl ? { bgbl: `#${SECTION_ID.bgbl}` } : {}),
  }
})

/* Who brought it in, as one sentence (`itemBylineDe`) — never a deputy's name. */
const byline = computed(() => (data.value ? itemBylineDe(data.value) : null))

/* The citation a footnote uses (`itemCiteAsDe`): „RV 589 BlgNR 28. GP", „AB
 * 14 BlgNR 28. GP"; an Antrag is no Beilage. */
const citeAs = computed(() => (data.value ? itemCiteAsDe(data.value) : ''))

/* An Antrag that carries consulted drafts' text: the frame's row naming
 * the drafts (decision 9 of 14.11.2026, `carriedDraftsDe`) — the one place
 * the sentence stands; the rail's Begutachtung station keeps its short fact
 * (`vorlageStations`). */
const carried = computed(() => (data.value ? carriedDraftsDe(data.value)?.view ?? null : null))

const filingOpen = computed(() => Boolean(data.value?.enactment.filingOpen))

/* The section that holds the item's own blocks, the Stellungnahmen among
 * them (`ItemOwnBlocks`): a Vorlage's or a treaty's own station, „Im
 * Parlament" for a motion, which enters there. */
const ownSection = computed(() => (kindCopy.value.section ? SECTION_ID.entwurf : SECTION_ID.parlament))

/* The door while the Nationalrat takes Stellungnahmen, as on the draft
 * page for an open Vorlage: no date, because upstream publishes none. What
 * a Stellungnahme brings, in Parliament's words, only for the kinds whose
 * form was read (`statementQuoteFor`). It stands once more at the end of
 * the section that holds the Stellungnahmen (`ownSection`), drawn by that
 * `DetailSection`, whether or not the list has loaded. */
const doors = computed<PageDoor[]>(() => {
  const d = data.value
  if (!d || !filingOpen.value) return []
  const quote = doorQuote.value
  return [{
    id: 'vorlage',
    section: ownSection.value,
    frist: false,
    heading: `Stellungnahme ${kindCopy.value.zum} ${d.citation} möglich`,
    note: `Ohne Frist – ${SECOND_ROUND_CLAUSE}.`,
    quote: quote ? { text: quote, source: STATEMENT_QUOTE_SOURCE } : null,
    expectation: quote ? 'parlament' : null,
    actions: [{ kind: 'forms', itemUrl: d.parliamentUrl }],
  }]
})

useSeoMeta({
  title: () => (data.value ? `${data.value.citation}: ${data.value.title}` : kindWord.value),
  description: () =>
    data.value
      ? `${kindWord.value} ${data.value.citation}: Verlauf im Nationalrat${data.value.filing.possible ? ', Stellungnahmen' : ''} und Kundmachung.`
      : 'Ein Gesetzesvorschlag im Nationalrat.',
  ogTitle: () => data.value?.title ?? kindWord.value,
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    :loading-label="`${kindWord} wird geladen …`"
    :back="BUND_BACK_DE"
    :doors="doors"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="BUND_BACK_DE" />
    </template>
    <template #header="{ data }">
      <DraftHeader :title="data.title">
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink :href="data.parliamentUrl" class="link-inline tap-target">Auf parlament.gv.at ansehen</ExternalLink>
            <CiteButton
              :text="citeLineDe(citeAs, data.officialTitle ?? data.title, data.parliamentUrl)"
              :subject="kindCopy.subject"
            />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            <span class="text-ink">{{ kindWord }}</span> {{ data.citation }}
          </span>
        </template>
        <p v-if="data.officialTitle && data.officialTitle !== data.title" class="mt-1 text-sm text-ink-secondary">
          {{ data.officialTitle }}
        </p>
        <p v-if="byline" class="mt-2 text-sm text-ink-secondary">{{ byline }}</p>
      </DraftHeader>
    </template>

    <template #state="{ data }">
      <!-- What is known about a Begutachtung stands once, as the card's
           first station (`vorlageStations`, 10.11.2026): pale „keine ·
           kein Ministerialentwurf" on the list's evidence, the committee's
           own consultation as an ordinary station, pale „nicht
           feststellbar" otherwise. The sentence that stood here said the
           same fact a second time. -->
      <ProcedureCard
        :status="vorlageStatusDe(data)"
        :stations="stationList"
        :link="allRoutesLink(vorlageWeg)"
        :anchors="stationAnchors"
        :comparison-anchors="comparisonAnchors"
      >
        <!-- What the rail's first station rests on, opening in place
             (14.11.2026, `TERMS`): it stood as a note over the list's
             „Ohne Entwurf" until then, where no row needed it. The rail's
             rows are links, so the term sits under the rail, not in it;
             only where the rail states a fact („nicht feststellbar"
             claims none). -->
        <template #footer>
          <div v-if="begutachtungTerm" class="mt-3 flex flex-wrap items-center text-sm text-ink-secondary">
            <TermNote :term="begutachtungTerm" />
          </div>
        </template>
      </ProcedureCard>
    </template>

    <template #default="{ data }">
      <!-- One section per station of the rail (16.11.2026,
           `ItemOwnBlocks`): a Vorlage's or a treaty's own blocks under
           its station's name; a motion's inside „Im Parlament", where it
           enters. Until then „Der Entwurf" and „Stellungnahmen an den
           Nationalrat" stood here on every kind — two sections the rail
           does not have. `#entwurf` stays the Vorlage's anchor. -->
      <DetailSection v-if="kindCopy.section" :id="SECTION_ID.entwurf" :heading="kindCopy.section">
        <ItemOwnBlocks
          :item="data"
          :copy="kindCopy"
          :api-base="url"
          :cite-as="citeAs"
          :amended-laws="amendedLaws"
          :carried="carried"
          :shows-annex="showsAnnex"
          :statements="statements"
          :statements-failed="Boolean(statementsError)"
          :filing-open="filingOpen"
          :statements-item="parliamentItem"
        />
      </DetailSection>

      <ParliamentStationSection
        v-if="sections.parlament"
        :draft="data"
        :enactment="sections.parlament"
        :item="parliamentItem"
        :show-diff="parliamentOptions.showDiff"
        :parliament-texts="parliamentOptions.parliamentTexts"
        :api-base="url"
        :origin="parliamentOptions.origin"
        :first-text="firstText"
        :doors-inline="!kindCopy.section"
        :versions-unlisted="versionsUnlisted"
      >
        <template v-if="!kindCopy.section" #item>
          <ItemOwnBlocks
            :item="data"
            :copy="kindCopy"
            :api-base="url"
            :cite-as="citeAs"
            :amended-laws="amendedLaws"
            :carried="carried"
            :shows-annex="showsAnnex"
            :statements="statements"
            :statements-failed="Boolean(statementsError)"
            :filing-open="filingOpen"
            :statements-item="parliamentItem"
            named-documents
          />
        </template>
      </ParliamentStationSection>

      <BgblStationSection
        v-if="sections.bgbl"
        :enactment="sections.bgbl"
        :gp="data.gp"
        :inr="data.inr"
        :parliament-texts="parliamentTextList"
        :api-base="url"
        :origin="origin"
        :first-text="firstText"
        :comparison-gap="noComparison"
      />
    </template>
  </DetailPage>
</template>
