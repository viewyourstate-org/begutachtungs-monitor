<script setup lang="ts">
import { BUND_BACK_DE } from '#shared/utils/levelPaths'
import { SECTION_ID } from '~/utils/detailPage'
import type { AmendedLawsResponse, DraftDetail, RvStatementsResponse } from '#shared/types'
import type { ComparisonId, StationContext, StationId } from '~/utils/spine'
import type { Fact } from '~/components/ui/FactList.vue'
import { fristMedianDays, fristRowFact } from '~/utils/deadlines'
import { draftFristStart } from '#shared/utils/fristStart'
import { draftVersionsUnlisted, parliamentComparisonAnchor } from '#shared/utils/lawStations'
import { parliamentStepAnchor } from '~/utils/parliamentParts'
import { STATEMENT_QUOTE_BEGUTACHTUNG, STATEMENT_QUOTE_PARLAMENT, STATEMENT_QUOTE_SOURCE } from '~/utils/statementQuote'
import type { PageDoor } from '~/utils/pageDoors'
import {
  SECOND_ROUND_CLAUSE,
  allRoutesLink,
  lastParliamentStation,
  parliamentTexts,
  procedureStatusDe,
  stations,
} from '~/utils/spine'
import { relatedGpSuffixDe, rvStationView } from '~/utils/outcomes'
import type { EuTimelineContext } from '~/utils/euRecht'
import { bundesrechtCreditItems, withBundesrechtFollowUp } from '~/utils/bundesrecht'
import { originTokens, withOrigin } from '~/utils/origin'
import { withoutMainPoints } from '~/utils/kurzinfo'
import { leadLinkNameDe, summaryLead } from '~/utils/summaryLead'
import { wegFor, wegHref } from '~/utils/wege'
import { ITEM_KIND_DE, itemCiteAsDe, statementsUnavailableDe, treatyComparisonGapDe } from '~/utils/itemKind'
import { itemStationOptions } from '~/utils/itemStations'
import { itypOfItemKind, vorlageApiBase } from '#shared/utils/procedureRoot'
import { draftTookAntragRoute, draftTookCommitteeRoute, motionComparedOnDraftRoot } from '#shared/utils/motionPath'
import { ministryLinkFor } from '~/components/draft/MinistryLinks.vue'
import { aliasesFor } from '#shared/utils/draftAliases'
import { citeLineDe, draftCitationDe } from '#shared/utils/citations'
import { countLabelDe, formatDateDe, todayIso } from '#shared/utils/format'
import { GP_RE, parseInr } from '#shared/utils/gp'
import { PUBLISHER_NAME_DE, mixedPublishers, risSource, sourceItemsDe, type SourceEntry } from '#shared/utils/provenance'

definePageMeta({
  // One address per draft (one URL truth for SEO). Messenger/autocorrect
  // lowercasing kills valid shared links, and `/00088` rendered a second
  // copy of 88 that named itself canonical — both 301 to the canonical URL
  // instead. The query and the anchor go along: a comparison's
  // `?von=…&bis=…` and a section's `#…` are what the link was shared for
  // (both were dropped until 22.10.2026).
  middleware: [
    (to) => {
      const gpParam = String(to.params.gp ?? '')
      const inrParam = String(to.params.inr ?? '')
      const gp = gpParam.toUpperCase()
      const inr = parseInr(inrParam)
      if (!GP_RE.test(gp) || inr === null) return
      if (gpParam !== gp || inrParam !== String(inr)) {
        return navigateTo(
          { path: `/entwuerfe/${gp}/${inr}`, query: to.query, hash: to.hash },
          { redirectCode: 301 },
        )
      }
    },
  ],
  // Case-insensitive so the middleware gets to redirect regardless of
  // middleware/validate ordering; non-GP garbage still 404s. The number by
  // the API's own rule (`parseInr`), so `/0` is a 404 too rather than a page
  // whose request can only fail.
  validate: (route) =>
    GP_RE.test(String(route.params.gp ?? '').toUpperCase()) &&
    parseInr(String(route.params.inr ?? '')) !== null,
})

const route = useRoute()

const gp = computed(() => String(route.params.gp ?? ''))
const inr = computed(() => Number(route.params.inr ?? 0))
const url = computed(() => `/api/drafts/${gp.value}/${inr.value}`)

/* The four fetches with a server deadline (`useExplanations`, `useEuRecht`,
 * `useVorblatt`, `useMeBundesrecht`) need nothing but the address, so they start BEFORE the
 * draft's awaited fetch (12.11.2026): on the server that await holds setup,
 * and registered after it each began its ~800 ms deadline only once the
 * draft had arrived — the page waited for the sum, not the longer of the two.
 *
 * The Erläuterungen: read by `kurzinfoBlocks` below and by
 * ExplanationsSection under the same key — one request. */
const { data: explanations } = useExplanations(() => ({ gp: gp.value, inr: inr.value }))
/* Whether the draft implements EU law — one bare fact in the ProcedureCard,
 * a row of „Der Entwurf"'s opening frame (`EntwurfFrame`). */
const { data: euRecht } = useEuRecht(() => ({ gp: gp.value, inr: inr.value }))
/* What the ministry's Vorblatt names as significant effects, or its
 * sentence that none arise — the row „Wesentliche Auswirkungen" of the same
 * frame, read from the same PDF. */
const { fact: vorblatt } = useVorblatt(() => ({ gp: gp.value, inr: inr.value }))
/* Once the draft's Grundsatzgesetz is kundgemacht: the Land drafts that
 * carry it out, as a detail line of the Bundesgesetzblatt station — the
 * procedure after the Kundmachung, not a property of the draft. Its sources join the card's credit line. */
const { line: bundesrechtLine } = useMeBundesrecht(() => ({ gp: gp.value, inr: inr.value }))

/* `lazy` (04.10.2026): a click shows this page at once, as `DraftSkeleton`,
 * instead of holding the previous one until the draft has arrived — on a
 * cold cache a second or more in which the click looked like it had done
 * nothing. `lazy` does not reach the server: there `useFetch` waits all the
 * same, so a shared link, a crawler and a link preview get the whole page,
 * and the 404 below still answers with its status code. Everything that
 * reads `data` at setup must therefore also be right when it is still null
 * — the two Vorlage fetches below follow it instead of reading it once. */
const { data, error, refresh, status } = await useFetch<DraftDetail>(url, { lazy: true })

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

/* Whether a Vorlage exists: the endpoints of the two fetches below have
 * nothing to answer otherwise. A ref, not a value read once — after a click
 * it turns true only when the draft arrives. */
const hasVorlage = computed(() => Boolean(data.value?.enactment))

/* The laws in force the draft would change. Its own request: it has to
 * parse the draft text and ask RIS once per law, which costs seconds on a
 * cold cache (13 s for a Sammelgesetz naming forty). Client-side, so the
 * page renders at its usual speed and the head of the timeline fills in —
 * exactly as the comparisons do. */
const { data: amendedLaws } = await useFetch<AmendedLawsResponse>(
  () => `${url.value}/geltendesrecht`,
  { lazy: true, server: false },
)

/* The Stellungnahmen on the Regierungsvorlage itself — the second window
 * for input, on parliament's side, which the Begutachtung's count does not
 * include. Its own client-side request like the laws in force: it enriches
 * a station the page already draws, and the list-142 call behind it must
 * not sit in the SSR path of every detail page. Asked only once a Vorlage
 * exists; the endpoint answers 404 otherwise. */
const { data: rvStatements } = await useFetch<RvStatementsResponse>(
  () => `${url.value}/rv-stellungnahmen`,
  { lazy: true, server: false, enabled: hasVorlage, watch: [hasVorlage] },
)

/* An Antrag that is this one draft (22.12.2026, `MotionRecord.sole`): its
 * page leads here, so its Stellungnahmen are read here, client-side like the
 * Vorlage's above, through its own endpoint. The laws it changes beyond the
 * draft need no request of their own: the comparison under „Die
 * Regierungsvorlage" names them (`mergedLawsNote`). Null and not asked for
 * any other draft. */
const sole = computed(() => {
  const d = data.value
  const record = d && !d.enactment ? d.motionRecord ?? null : null
  if (!d?.motionPath || !record?.sole) return null
  return {
    motion: record.sole,
    apiBase: vorlageApiBase(d.gp, 'A', d.motionPath.motion.inr),
    citeAs: itemCiteAsDe({ itemKind: 'initiativantrag', citation: d.motionPath.motion.citation, gp: d.gp }),
  }
})
const hasSole = computed(() => sole.value !== null)
const { data: soleStatements, error: soleStatementsError } = await useFetch<RvStatementsResponse>(
  () => `${sole.value?.apiBase ?? ''}/stellungnahmen`,
  { lazy: true, server: false, enabled: hasSole, watch: [hasSole] },
)
/* The Antrag's words for its two blocks (`ItemDocuments`, `ItemStatements`). */
const SOLE_COPY = ITEM_KIND_DE.initiativantrag
const soleStatementsFailed = computed(() => (soleStatementsError.value ? statementsUnavailableDe(SOLE_COPY) : null))

/* The Regierungsvorlage station, in both outcomes: whether it renders, its
 * frame's rows, and what explains them (`rvStationView`). */
const rvView = computed(() => rvStationView(data.value))

/* The two windows for input, as booleans the card below reads. Both can be
 * open at once: in GP XXVIII 7 of 91 Regierungsvorlagen arrived before the
 * draft's Frist had ended (median lead 14 days; GP XXVII: 1 of 296). Then
 * both are real options, and the one in parliament is arguably the one
 * that still matters — the government has fixed its text, only the
 * Ausschuss can change it — so neither hides the other. The Vorlage's flag
 * is upstream's `statementsstate`, already gated on the GP still running. */
const windows = computed(() => ({
  begutachtung: Boolean(data.value?.active),
  vorlage: Boolean(data.value?.enactment?.filingOpen),
}))

/* The page's doors, one card per open window (`DoorCard`, 20.11.2026): the
 * Begutachtung while its Frist runs; the Regierungsvorlage while the
 * Nationalrat takes Stellungnahmen on it (the second window most readers do
 * not know exists); both when both are open — see `windows` above for why
 * neither hides the other. Two windows, two cards: the Frist's tone and its
 * calendar belong to the Begutachtung only, and the Vorlage's pair is as
 * solid as the draft's. Each stands once more at the end of its station
 * (`section`), drawn by that `DetailSection`.
 *
 * What a Stellungnahme brings, in the words of Parliament's form, stands
 * above each card's buttons (`statementQuote.ts`): the Begutachtung's form
 * on its card, the Vorlage's on the Vorlage's.
 *
 * The second window: parliament still listens. No date, because upstream
 * publishes none — the form closes with the end of the parliamentary
 * procedure, the Bundesrat's Beschluss, and the card says exactly that.
 * Beside the Begutachtung's card it says, as a fact and not as a verdict on
 * the ministry (framing rule), that the Vorlage is already in the
 * Nationalrat. The target is the Vorlage's page, where parliament renders
 * the form. */
const doors = computed<PageDoor[]>(() => {
  const d = data.value
  if (!d) return []
  const list: PageDoor[] = []
  if (windows.value.begutachtung) {
    list.push({
      id: 'begutachtung',
      section: SECTION_ID.begutachtung,
      frist: true,
      deadline: d.deadline,
      station: 'Begutachtung',
      icsHref: `/entwuerfe/${gp.value}/${inr.value}/frist.ics`,
      quote: { text: STATEMENT_QUOTE_BEGUTACHTUNG, source: STATEMENT_QUOTE_SOURCE },
      expectation: 'begutachtung',
      // Two doors, one per Parliament form, each landing in its form opened
      // (`StatementFormDoors`, 15.11.2026).
      actions: [{ kind: 'forms', itemUrl: d.parliamentUrl }],
    })
  }
  if (windows.value.vorlage && d.enactment) {
    list.push({
      id: 'vorlage',
      section: SECTION_ID.rv,
      frist: false,
      heading: `Stellungnahme zur Regierungsvorlage ${d.enactment.rvCitation} möglich`,
      note: `${windows.value.begutachtung ? 'Liegt schon im Nationalrat, ohne Frist' : 'Ohne Frist'} – ${SECOND_ROUND_CLAUSE}.`,
      quote: { text: STATEMENT_QUOTE_PARLAMENT, source: STATEMENT_QUOTE_SOURCE },
      expectation: 'parlament',
      actions: [{ kind: 'forms', itemUrl: d.enactment.rvUrl }],
    })
  }
  return list
})

/* The motion that carried the draft's text whole, where there is no Vorlage
 * (22.12.2026, `MotionRecord`): „Im Parlament" and „Im Bundesgesetzblatt"
 * follow it exactly as its own page draws them — its record, its API for
 * the comparisons, its first text (`itemStationOptions`) —, and „Die
 * Regierungsvorlage" above keeps saying that there was none and which
 * motion it was. The motion enters at „Parlament" (routes.md). Its
 * Stellungnahmen and documents stay on its page — unless it is this one
 * draft, whose page leads here and brings them along (`sole`). Null for a partial
 * match, which stays a link under „Stand"; the server sends a record only
 * where the motion carries the draft (`motionRecordOf`). */
const motion = computed(() => {
  const d = data.value
  const record = d && !d.enactment ? d.motionRecord ?? null : null
  if (!d?.motionPath || !record) return null
  /* An Initiativantrag stands on the draft's own root (22.12.2026,
   * `draftMotion.ts`): the comparisons run through the draft's endpoint,
   * the parliamentary steps from the Antrag, the whole way from the draft
   * (`entwurf → antrag → … → bgbl`). A committee's motion is read through
   * its own page's endpoint, as that page draws it. */
  const own = motionComparedOnDraftRoot(record.kind)
  const options = itemStationOptions({ itemKind: record.kind, enactment: record.enactment, textEvolution: record.textEvolution })
  const inr = own ? d.inr : d.motionPath.motion.inr
  return {
    enactment: record.enactment,
    /* What the station sections read of the item: the motion's record, under the root's number. */
    facts: { gp: d.gp, inr, enactment: record.enactment, textEvolution: record.textEvolution },
    apiBase: own ? undefined : vorlageApiBase(d.gp, itypOfItemKind(record.kind), d.motionPath.motion.inr),
    options,
    /* Where the whole way under „Im Bundesgesetzblatt" starts. */
    bgblOrigin: own ? 'me' as const : options.origin,
    /* The step into the Antrag stands under „Die Regierungsvorlage". */
    comparesDraft: own,
    /* The text the Nationalrat got from the draft, for the sentences of a
     * pair from the draft further on: no Vorlage to name (`lawPackage.ts`). */
    entry: own ? 'antrag' as const : undefined,
    /* The pair of draft and Initiativantrag is ours, found by wording: „Im
     * Bundesgesetzblatt" credits it, as „Die Regierungsvorlage" does. A
     * committee's motion is drawn as its own page draws it. */
    pairing: own ? { path: d.motionPath, also: d.motionAlsoCarries } : null,
  }
})

/* Which station sections render after the Begutachtung — each one's `v-if`,
 * named ONCE (04.10.2026). The template and the bar's anchors below read
 * the same entries; until then the anchors copied every section's condition
 * by hand, and a paraphrase would have had the bar promise chapters the
 * page did not render. The two parliamentary stations carry the Vorlage
 * they render for, null where they do not render. */
/* A step not reached gets no section (`docs/decisions.md`, „The detail
 * pages"): each entry is null until its station has happened. */
const sections = computed(() => {
  // The Vorlage's, or the motion's that carried the draft (`motion`).
  const e = data.value?.enactment ?? motion.value?.enactment ?? null
  return {
    rv: rvView.value.showOutcome,
    parlament: e,
    // Also the Antrag that replaced a Beschluss never promulgated, once it
    // is in the Bundesgesetzblatt.
    bgbl: e && (e.bgblNumber || e.successor?.bgblNumber) ? e : null,
  }
})

/* Where each station of the bar leads. Every station has a section of its
 * own; an entry exists exactly where `sections` renders it. A station
 * without an entry stays plain text. */
const stationAnchors = computed<Partial<Record<StationId, string>>>(() => {
  if (!data.value) return {}
  const s = sections.value
  return {
    // Both sections are unconditional — the draft and its Begutachtung are
    // what the page is about, even when neither has produced anything yet.
    entwurf: `#${SECTION_ID.entwurf}`,
    begutachtung: `#${SECTION_ID.begutachtung}`,
    ...(s.rv ? { rv: `#${SECTION_ID.rv}` } : {}),
    // To the sub-section of the step the row names, else the section (08.12.2026, `parliamentStepAnchor`).
    ...(s.parlament && parliamentFacts.value ? { parlament: parliamentStepAnchor(parliamentFacts.value, parliamentOptions.value) } : {}),
    ...(s.bgbl ? { bgbl: `#${SECTION_ID.bgbl}` } : {}),
  }
})

/* The station bar's three context values, named ONCE. They come from two
 * lazily loaded endpoints, so this is the one place that names that
 * dependency; the bar gets the finished list. (The „Station n von 5" header
 * that counted the same list was removed on 18.09.2026, so the bar is the
 * only reader left.) */
const stationContext = computed<StationContext>(() => ({
  createsNewLaw: amendedLaws.value?.createsNewLaw,
  amendedLawCount: amendedLaws.value?.laws.length,
  rvStatementTotal: rvStatements.value?.total,
}))
const stationList = computed(() => (data.value ? stations(data.value, stationContext.value) : []))

/* The comparisons, keyed by the question they answer. All three exist since
 * 17.09.2026: the ressort's annex, the ME→RV diff, and — where parliament
 * published a changed text — the same comparison section with the pair
 * preselected. The first leads to the annex, or for a draft that creates a
 * law to that law's text (`#gesetzestext`, 23.11.2026).
 *
 * The parliament link leads into „Im Parlament" since 01.10.2026, where that
 * station's steps stand now (`lawDiffSteps`): to the first step's comparison
 * since 08.12.2026, when each step got its own in its sub-section — the
 * committee's where there is one (`parliamentComparisonAnchor`). */
/* What „Im Parlament" reads: the draft, whose `enactment` is its Vorlage,
 * or the motion that carried it (`motion`). */
const parliamentFacts = computed(() => motion.value?.facts ?? data.value)
const parliamentStation = computed(() =>
  parliamentFacts.value ? lastParliamentStation(parliamentFacts.value) : null,
)
const parliamentTextList = computed(() => (parliamentFacts.value ? parliamentTexts(parliamentFacts.value) : []))
/* What „Im Parlament" draws its sub-sections from, once: the section reads
 * it, and so does the rail's anchor, which must see the sub-sections the
 * page draws (`parliamentStepAnchor`). A motion's comparisons start at its
 * own text (`origin`), as on its page. */
const parliamentOptions = computed(() =>
  motion.value
    ? { parliamentTexts: parliamentTextList.value, showDiff: motion.value.options.showDiff, origin: motion.value.options.origin }
    : { parliamentTexts: parliamentTextList.value, showDiff: Boolean(parliamentStation.value) })
/* The Vorlage's record lists no versions of the text and the draft's own
 * list names none either (20.12.2026, `draftVersionsUnlisted`): „Im
 * Parlament" names the gap, as on the Vorlage's own page; for a motion as
 * on the motion's page. */
const versionsUnlisted = computed(() =>
  motion.value ? motion.value.options.versionsUnlisted : draftVersionsUnlisted(data.value?.enactment, parliamentTextList.value))
const comparisonAnchors = computed<Partial<Record<ComparisonId, string>>>(() => ({
  vorschlag: amendedLaws.value?.createsNewLaw ? '#gesetzestext' : '#gegenueberstellung',
  ...(data.value?.enactment || motion.value?.comparesDraft ? { begutachtung: '#textvergleich' } : {}),
  ...(parliamentOptions.value.showDiff
    ? { parlament: parliamentComparisonAnchor(parliamentTextList.value) ?? undefined }
    : {}),
}))

// Array.isArray guards: cached payloads (dev disk cache, future upstream
// drift) can predate the current DescriptionBlock[] shape — degrade to
// "no description" instead of crashing SSR.
const description = computed(() =>
  Array.isArray(data.value?.description) ? data.value.description : [],
)

/* Where the draft comes from, as Entwurf facts beside „ändert N Gesetze" (`utils/origin.ts`). */
const spineStations = computed(() => withOrigin(withBundesrechtFollowUp(stationList.value, bundesrechtLine.value), originTokens(euRecht.value)))
const bundesrechtCredits = computed(() => bundesrechtCreditItems(bundesrechtLine.value))
/* The page's side of the EU timeline: its Begutachtung, and where the
 * procedure stands — today while it runs; once a law came out of it, the
 * Kundmachung where its day is known (the detail reads it since 04.11.2026,
 * `enactment.bgblDate`; the list's chain carries it too), else the
 * Beschluss. */
const euTimelineCtx = computed<EuTimelineContext | null>(() => {
  const d = data.value
  if (!d) return null
  const e = d.enactment
  const beschluss = e?.bundesratDecidedAt ?? e?.decidedAt ?? null
  const bgblDate = d.chain?.bgblDate ?? e?.bgblDate ?? null
  const stand = bgblDate
    ? { date: bgblDate, label: 'Bundesgesetzblatt' }
    : e?.bgblNumber && beschluss
      ? { date: beschluss, label: 'Beschluss' }
      : { date: todayIso(), label: 'Heute' }
  return { begutachtung: { start: draftFristStart(d), end: d.deadline }, stand }
})
/* The Kurzinformation's „Hauptgesichtspunkte" is, on most drafts, the
 * Allgemeiner Teil of the Erläuterungen in shorter words — and that part
 * stands in „Was das Ministerium begründet" further down, from the ministry's own
 * document. Two versions of one text on one page (30.09.2026), so the
 * section goes where the Erläuterungen are there to carry it
 * (`withoutMainPoints`); Ziele and Inhalt stay as the quick overview. Only
 * the rendered blocks: the SEO snippet still reads the whole Kurzinformation.
 *
 * Same key as ExplanationsSection, so one request (`useExplanations`, at
 * the top). „Hauptgesichtspunkte" is folded by default (`DraftDescription`,
 * OPEN_SECTIONS), so where the Erläuterungen arrive only after hydration,
 * what disappears is one closed row of „Worum geht es?", the first
 * sub-section of „Der Entwurf". */
const kurzinfoBlocks = computed(() => {
  const e = explanations.value
  return e?.available && e.passages.length ? withoutMainPoints(description.value) : description.value
})
/* Whose text „Worum geht es?" is (05.12.2026): Parliament's Kurzinformation,
 * its editorial work on the ministry's material and part of the
 * Begutachtung's data, so it is named and nothing is claimed about it
 * (`provenance.ts`, rule three). Until then the sub-section carried no line,
 * its heading names nobody, and `/quellen` says that under every text of a
 * draft's page stands where it comes from. The link is Parliament's page of
 * the draft, where the Kurzinformation stands whole. */
const KURZINFO_SOURCES: SourceEntry[] = [{ what: 'Kurzinformation', publisher: 'parlament', terms: 'keine-lizenz' }]

/* The sub-section that shows the Kurzinformation, and the lead under the
 * title (`SummaryLead`, 05.12.2026): its first section, „Ziele", from what
 * that sub-section shows, so „mehr" always has a place to lead to. One
 * heading for both, so the link's name says where it goes. */
const SUMMARY_HEADING_DE = 'Worum geht es?'
const lead = computed(() => summaryLead(kurzinfoBlocks.value))
const leadLinkName = leadLinkNameDe(SUMMARY_HEADING_DE)

const divergence = computed(() =>
  fristDivergence(data.value?.risDraft ?? null, Boolean(data.value?.active)),
)

/* The credit line under the Begutachtung's frame (02.10.2026): Parliament's
 * Verlauf of the draft — Begutachtung data, which no open data grant covers.
 * The other frames name their own sources (`EntwurfFrame`,
 * `PARLIAMENT_HISTORY_SOURCES`, `DraftStatementsBlock`). */
const DRAFT_HISTORY_SOURCES: SourceEntry[] = [{ what: 'Verlauf des Entwurfs', publisher: 'parlament', terms: 'keine-lizenz' }]
/* Where the Frist counts from RIS's start (`fristStart`, 28.11.2026), the
 * range and the bar carry a date from RIS, so the line names RIS for it;
 * otherwise Parliament alone, as before. Mixed, the line opens „Quellen:"
 * and each item names its publisher (`sourceLineDe`, `sourceItemsDe`). */
const RIS_FRIST_START_SOURCE = risSource('Beginn der Frist')
const begutachtungSources = computed<SourceEntry[]>(() =>
  data.value?.fristStart ? [...DRAFT_HISTORY_SOURCES, RIS_FRIST_START_SOURCE] : DRAFT_HISTORY_SOURCES)
const historyTag = computed(() => (mixedPublishers(begutachtungSources.value) ? ` (${PUBLISHER_NAME_DE.parlament})` : ''))
const risFristStartItem = computed(() => sourceItemsDe(begutachtungSources.value).at(1) ?? null)

/** Debate names for this procedure, if any (`shared/utils/draftAliases.ts`). */
const aliases = computed(() => (data.value ? aliasesFor(data.value.gp, data.value.inr) : []))

/* The one fact the upstream stage list holds that no other surface does:
 * when parliament handed the Stellungnahmen to the ressort. That is where
 * the ministry's clock starts and where the Begutachtung ends — temporal,
 * no causality claimed (framing rule). */
const handoffFact = computed<Fact | null>(() => {
  const d = data.value
  const h = d?.handoff
  if (!d || !h?.date) return null
  // While no Vorlage exists and the GP runs, the Vorlage's own station says
  // it — „Beim Ministerium" in its frame (`rvStationView`, 05.10.2026), as the
  // bar's row does (`spine.ts`); here the row only repeated it (30.09.2026).
  if (!d.enactment && !d.gpEnded) return null
  return { key: 'uebermittelt', title: 'Übermittelt', text: `${formatDateDe(h.date)} an ${h.recipient}` }
})

/* The Begutachtung's own dates, before the Stellungnahmen. The Frist in
 * both states (13.10.2026; until then only once closed): the action card
 * counts down how long is left, the bar measures whether the window is
 * fair — two questions, and the second matters most while it can still be
 * raised. Its length and dates stand here although the rail names them too:
 * the bar under them needs the value it draws beside it (01.10.2026; the
 * sentence that stood here alone compared nothing a reader could see). */
/* Where the Frist is counted from (28.11.2026): the start the ministry
 * recorded in RIS where the server attached it, else Einlangen
 * (`draftFristStart`). The range, the bar, its period's median and the EU
 * timeline all read this one value; the method under the bar says which. */
const fristStart = computed(() => (data.value ? draftFristStart(data.value) : null))
const begutachtungFacts = computed<Fact[]>(() => {
  const d = data.value
  if (!d) return []
  const facts: Fact[] = []
  // „Wie lang war die Begutachtungsfrist?" with the range and its bar in the row's slot;
  // the range alone where no bar can be drawn.
  if (d.deadline) facts.push(fristRowFact(fristStart.value, d.deadline, windows.value.begutachtung))
  if (handoffFact.value) facts.push(handoffFact.value)
  return facts
})

/* Whether the bar draws the period's median, which the credit line then
 * names as ours: only with the bar, and only for a counted period. */
const medianShown = computed(() =>
  begutachtungFacts.value.some((f) => f.key === 'frist-dauer') && fristMedianDays(fristStart.value) !== null)

useDraftSeo(data, description)

/**
 * The Ressorts of the byline: the lead and every co-ressort, each with its
 * own link into that Ressort's list. Two of them only on a jointly
 * issued Entwurf — three drafts of GP XXVII
 * (`server/utils/parliament/draftList.ts`).
 */
const ministryLinks = computed(() => {
  const d = data.value
  if (!d) return []
  return [{ code: d.ministryCode, name: d.ministryName }, ...d.coMinistries]
    .map((m) => ministryLinkFor(m.code, m.name, { gp: d.gp }))
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    loading-label="Begutachtung wird geladen …"
    :back="BUND_BACK_DE"
    :doors="doors"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="BUND_BACK_DE" />
    </template>
    <template #header="{ data }">
      <DraftHeader
        :title="data.shortTitle ?? data.title"
      >
        <!-- `link-inline`, underlined at rest (WCAG 1.4.1), and tap-target
             for the hit area. The mid-page CTA stays the only door; this is
             the receipt. -->
        <!-- „Zitieren" beside it (21.10.2026): the citation and the same
             address the link opens, for a footnote — never this page's. -->
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink
              :href="data.parliamentUrl"
              class="link-inline tap-target"
            >Auf parlament.gv.at ansehen</ExternalLink>
            <CiteButton
              :text="citeLineDe(draftCitationDe(data.citation, data.gp), data.title, data.parliamentUrl)"
              subject="Den Ministerialentwurf"
            />
          </span>
        </template>
        <template #identity>
          <!-- The type word leads, exactly as on the row — and the row's
               reasoning (`EntryItem.vue`) always held here too: „132/ME"
               explains itself only to whoever knows the system, the word
               explains it. Until 18.09.2026 the row followed the argument
               and the detail page did not, although it is the page a shared
               link opens. -->
          <span class="text-sm font-medium text-ink-muted">
            <span class="text-ink">Ministerialentwurf</span> {{ data.citation }}
          </span>
        </template>
        <!-- The official Sammeltitel stays on the page (and in og:title)
             so citations remain exact — it just no longer IS the h1. -->
        <p v-if="data.shortTitle" class="mt-1 text-sm text-ink-secondary">
          {{ data.title }}
        </p>
        <!-- The debate's name for the thing, where it has one — findable by
             search, and stated as what it is. The heading stays the official
             title: the framing rule forbids adopting a campaign term as the
             tool's own naming (`shared/utils/draftAliases.ts`). -->
        <p v-if="aliases.length" class="mt-1 text-sm text-ink-secondary">
          In der öffentlichen Debatte:
          <span class="text-ink">{{ aliases.map((a) => `„${a}“`).join(' · ') }}</span>
        </p>
        <!-- One sentence about who sent the draft: the Ressort and the
             Minister are one fact. Eingelangt/Frist stay absent — the bar
             below states both, the pill above repeats the Frist — and the
             provenance link stands in the identity row (`#source`). -->
        <p class="mt-2 text-sm text-ink-secondary">
          <MinistryLinks :ministries="ministryLinks" /><template v-if="data.invitedBy">, übermittelt von <span class="inline-block">{{ data.invitedBy }}</span></template>
        </p>
        <!-- What the draft is about, in Parliament's words (03.12.2026):
             one line under who sent it, each topic a link into the
             period's list under it. Nothing where the draft is untagged
             or its topics unknown (`TopicLinks`). -->
        <TopicLinks v-if="data.topics?.length" :topics="data.topics" :gp="data.gp" class="mt-1 text-sm text-ink-secondary" />
        <!-- The first lines of Parliament's Kurzinformation (05.12.2026,
             `SummaryLead`): what the draft is for, before the card. -->
        <SummaryLead v-if="lead" :lead="lead" href="#worum-geht-es" :link-name="leadLinkName" />
      </DraftHeader>
    </template>

    <template #state="{ data }">
      <!-- The map. Five stations, read vertically, so it needs no more
           width than a paragraph and lives in the prose column like
           everything else. Each station links into the section below that
           holds it, and each comparison into the section that answers it —
           the bar is this page's table of contents, in the page's order. -->
      <ProcedureCard
        :status="procedureStatusDe(data)"
        :stations="spineStations"
        :link="allRoutesLink(wegHref(wegFor({ source: 'ministerialentwurf', viaAntrag: draftTookAntragRoute(data), viaAusschussantrag: draftTookCommitteeRoute(data) }) ?? 'gesetz'))"
        :anchors="stationAnchors"
        :comparison-anchors="comparisonAnchors"
      >
        <!-- The "second attempt" fact, in both lifecycle states: a same-title
             draft ran before and produced no Regierungsvorlage. Same title
             is all that is claimed (the sentence says "gleichlautend"); the
             link lets the reader judge whether it is the same text. A part
             of the card, so divided from the rail as the card's facts are
             from each other (02.10.2026): without the hairline it read as
             the card's footnote. -->
        <template #footer>
          <p v-if="data.predecessor" class="mt-4 border-t border-hairline pt-4 text-sm text-ink-secondary">
            Ein gleichlautender Entwurf war bereits in Begutachtung:
            <NuxtLink
              :to="`/entwuerfe/${data.predecessor.gp}/${data.predecessor.inr}`"
              class="link-inline"
            >{{ data.predecessor.citation }}</NuxtLink>{{ relatedGpSuffixDe(data.predecessor.gp, data.gp) }}<template v-if="data.predecessor.deadline">, Frist bis {{ formatDateDe(data.predecessor.deadline) }}</template> – ohne Regierungsvorlage.
          </p>
        </template>
      </ProcedureCard>
      <!-- The card's source line names only what the card shows: the
           Bundesgesetzblatt station's Bund-zu-Land line. The
           EU fact moved into „Der Entwurf" with its own line. -->
      <SectionCredits v-if="bundesrechtCredits.length" :sources="[]" :marked="false">
        <span>Quellen:</span>
        <span v-for="item in bundesrechtCredits" :key="item">{{ item }}</span>
        <template #method>
          <MethodBundLand />
        </template>
      </SectionCredits>

    </template>

    <!-- The door cards (`doors`) are the ONE deliberate break with the
         station order below: the Entwurf section with its
         Gegenüberstellung can run long, and the page's action must not sink
         below it. They stand directly under the spine, above „Worum geht
         es?" too, as on the RIS page (30.09.2026). The RIS divergence of
         the Frist stands directly under the date it qualifies, above the
         buttons: whoever is about to submit reads it before acting, and the
         sentence ends by naming the date that governs. -->
    <template #door-begutachtung="{ data }">
      <p v-if="divergence" class="mt-2 text-sm text-ink">
        Das RIS nennt als Fristende
        <ExternalLink
          v-if="divergence.url"
          :href="divergence.url"
          class="tap-target link-inline font-medium"
        >
          {{ formatDateDe(divergence.date) }}</ExternalLink><span v-else class="font-medium text-ink">{{
          formatDateDe(divergence.date)
        }}</span>
        ({{ countLabelDe(divergence.days, 'Tag', 'Tage') }}
        {{ divergence.later ? 'später' : 'früher' }}).<template v-if="data.deadline">
          Maßgeblich ist der {{ formatDateDe(data.deadline) }}: eingebracht
          wird beim Parlament.</template><template v-else> Eingebracht wird beim Parlament.</template>
      </p>
    </template>

    <template #default="{ data }">
      <!-- From here the page follows the STATIONS of the bar, in the bar's
           order, and each section exists exactly when its station has
           something to say — the bar is this page's table of contents, so
           every link in it has to find a chapter. The CTA card above is the
           one stated exception. Since 03.12.2026 that holds without a gap:
           „Worum geht es?" was a chapter of its own between the door card
           and „Der Entwurf", the one h2 the rail had no station for, and is
           now a sub-section of „Der Entwurf", after its frame. -->

      <!-- The draft and everything that IS the draft: the law it would
           change, Parliament's summary of it, its own documents, the second
           official copy of them, and the ressort's own comparison.
           "Geltendes Recht" had a section of its own until the bar became
           five stations — it is not a step of the procedure, it is what
           this draft would do to the law. -->
      <DetailSection :id="SECTION_ID.entwurf" heading="Der Entwurf">

        <!-- The section's lede (`EntwurfFrame`), first, as every station
             section opens with its facts (03.12.2026, maintainer's
             decision): the law in force the draft would change, then
             what the ministry's Vorblatt names as significant effects,
             then where it comes from — the EU acts it implements, their
             deadlines beside the Begutachtung — in the order of the
             Entwurf station's line, one credit line under the frame.
             Above the state card was tried and rejected on 05.12.2026:
             the quick scan of where the draft stands comes first. -->
        <EntwurfFrame :laws="amendedLaws" :vorblatt="vorblatt" :eu="euRecht" :timeline="euTimelineCtx" :documents="data.documents" :cite-as="draftCitationDe(data.citation, data.gp)" />

        <!-- „Worum geht es?", Parliament's Kurzinformation whole, the
             first sub-section after the frame (03.12.2026); its first
             lines also stand under the title (`SummaryLead`, 05.12.2026),
             whose link leads here. What it costs: the frame's rows arrive
             in the browser after first paint, so this summary moves down
             when they come; below the first screen, accepted. Its parts
             („Ziele", „Inhalt", the folded rest) are h4 under this h3
             (`DraftDescription`). -->
        <PageSubsection v-if="kurzinfoBlocks.length" id="worum-geht-es" :heading="SUMMARY_HEADING_DE">
          <DraftDescription :blocks="kurzinfoBlocks" />
          <SectionCredits :sources="KURZINFO_SOURCES" :marked="false">
            <ExternalLink :href="data.parliamentUrl" class="link-muted">Kurzinformation</ExternalLink>
          </SectionCredits>
        </PageSubsection>

        <!-- Then what the draft changes, then why, and the documents last,
             folded. The order in which a reader actually uses the
             section: a reader who opens a draft wants the diff, and nobody comes for the PDFs — feedback from a user
             conversation in September 2026, and the Verordnung page had
             already put its documents last. Until 30.09.2026 the reasoning
             led („was soll das Gesetz?" before the text) and two document
             lists stood between it and the comparison, so the diff was the
             fifth block of its own section. The reasoning lost little by
             moving: its Besonderer Teil already hangs at the §§ of the
             comparison.

             Not under „Worum geht es?", although that sub-section now
             stands in this chapter too (03.12.2026): it is Parliament's
             Kurzbeschreibung, written for the parliamentary process. The
             Erläuterungen are the Ressort's own reasoning, and they keep
             their own sub-section, „Was das Ministerium begründet". -->

        <!-- The ressort's own comparison, available from day one.
             `#gegenueberstellung` is kept as the anchor because that link is
             already in circulation. A new law has nothing to be held
             against, so it gets the question its text answers, and the
             text (23.11.2026). `amendedLaws` arrives on the client, so
             for the rare Stammgesetz this block swaps after first paint;
             that is accepted, the alternative is asking a question we
             know is wrong on every other draft's first paint. -->
        <PageSubsection v-if="amendedLaws?.createsNewLaw" id="gesetzestext" heading="Was regelt der Entwurf?">
          <NewLawSection :gp="data.gp" :inr="data.inr" />
        </PageSubsection>
        <PageSubsection v-else id="gegenueberstellung" heading="Was ändert der Entwurf?">
          <TextComparisonSection anchor="gegenueberstellung" :gp="data.gp" :inr="data.inr" :cite-as="draftCitationDe(data.citation, data.gp)" />
        </PageSubsection>

        <PageSubsection id="erlaeuterungen" heading="Was das Ministerium begründet">
          <ExplanationsSection :gp="data.gp" :inr="data.inr" />
        </PageSubsection>

        <!-- Both document lists in ONE fold, the house fold with the
             heading in the <summary> (`FoldSection`, as in
             DraftDescription): the outline does not depend on what is
             open, find-in-page still opens it, and nothing above it moves
             when it opens. Folded because the documents are what a citing
             or downloading reader looks for, and that reader expects them
             at the end. -->
        <FoldSection
          v-if="data.documents.length || data.risDraft"
          :heading="data.documents.length ? `Dokumente (${data.documents.length})` : 'Dokumente'"
        >
          <div class="pb-2">
            <DocumentList v-if="data.documents.length" :documents="data.documents" :cite-as="draftCitationDe(data.citation, data.gp)" />
            <!-- The same draft at the other official source, as one line
                 (30.09.2026). A heading „Zweite Quelle", a sentence and a
                 second list with the RIS text stood here; the RIS-Eintrag
                 carries text, Erläuterungen and Gegenüberstellung itself,
                 and whoever works from RIS needs the door, not a copy of
                 its catalogue. "Not in RIS" is a state worth showing, not
                 an error (docs/decisions.md, Joins). -->
            <p v-if="data.risDraft" class="mt-4 text-sm text-ink-secondary">
              <ExternalLink
                v-if="data.risDraft.risUrl"
                :href="data.risDraft.risUrl"
                class="link-nav"
              >Derselbe Entwurf im RIS</ExternalLink>
              <GapNote v-else as="span" kind="notPublished" text="Diesen Entwurf führt das RIS nicht." />
            </p>
          </div>
        </FoldSection>
      </DetailSection>

      <!-- The Begutachtung: the Stellungnahmen ARE this station's content,
           and the moment the ressort takes the file over ends it. What came
           of it has its own section now — an outcome is a station, not a
           sub-heading of the stage before it. -->
      <DetailSection :id="SECTION_ID.begutachtung" heading="Die Begutachtung">
        <!-- Before the Stellungnahmen: how long the window was is the
             condition under which every one of them was written. The
             handoff to the ressort is the stage's other date: under the
             list it read as the pagination's footnote and moved with every
             „Weitere" (01.10.2026). In the frame (03.10.2026): the Frist
             with its bar is a measurement with a scale, and without an
             edge it floated — the bar ended mid-column with nothing to
             align to. The frame gives it that edge without the white sheet
             of the instruments you operate. -->
        <div v-if="begutachtungFacts.length">
          <FactList :facts="begutachtungFacts">
            <!-- „Wie lang war die Begutachtungsfrist?": one bar against the Regelfall
                 and the period's median (`DraftFristChart`), a row of the
                 frame like the checks under „Die Regierungsvorlage"
                 (04.12.2026; a subsection under the frame from
                 29.11.2026, a single dot on a line in it before). -->
            <template #value-frist-dauer>
              <DraftFristChart :start="fristStart" :deadline="data.deadline" />
            </template>
          </FactList>
          <!-- The bar's median is ours, computed over Parliament's
               drafts of the period; the Regelfall is the regulation's.
               „Methode" opens what the Frist is held against
               (`MethodFrist`, 14.11.2026). -->
          <SectionCredits
            :sources="begutachtungSources"
            :marked="false"
            :own="medianShown ? 'Median' : undefined"
          >
            <ExternalLink :href="data.parliamentUrl" class="link-muted">Verlauf{{ historyTag }}</ExternalLink>
            <template v-if="risFristStartItem">
              <ExternalLink v-if="data.risDraft?.risUrl" :href="data.risDraft.risUrl" class="link-muted">{{ risFristStartItem }}</ExternalLink>
              <span v-else>{{ risFristStartItem }}</span>
            </template>
            <template #method>
              <MethodFrist :start-source="data.fristStart ? 'ris' : 'parlament'" :median="medianShown ? 'entwurf' : null" />
            </template>
          </SectionCredits>
        </div>
        <DraftStatementsBlock :draft="data" :list-url="`${url}/statements`" />
      </DetailSection>

      <!-- The stations after the Begutachtung, one section each, rendered
           where `sections` says — the entries the bar's anchors read. -->
      <RvStationSection
        v-if="sections.rv"
        :draft="data"
        :view="rvView"
        :rv-statements="rvStatements"
        :filing-open="windows.vorlage"
      />

      <!-- A Vorlage's, with the draft's own defaults; or the motion's that
           carried the draft (`motion`), as its own page draws it. -->
      <ParliamentStationSection
        v-if="sections.parlament"
        :draft="motion?.facts ?? data"
        :enactment="sections.parlament"
        :item="motion?.options.item"
        :show-diff="parliamentOptions.showDiff"
        :parliament-texts="parliamentOptions.parliamentTexts"
        :api-base="motion?.apiBase"
        :origin="motion?.options.origin"
        :entry="motion?.entry"
        :first-text="motion?.options.firstText"
        :versions-unlisted="versionsUnlisted"
      >
        <!-- An Antrag that is this one draft (`sole`): its documents and
             Stellungnahmen, the two blocks its own page showed here
             (`ItemOwnBlocks`), which now leads here; where the motion
             enters, after the state and before what Parliament did to it.
             Not its frame of laws (the comparison's sentence names the
             laws beyond the draft, `mergedLawsNote`), not its comparison
             (the draft's runs through the Antrag), not a door: Parliament
             took the Antrag's text into a promulgated law, the only kind of
             motion the routes match, so its window has closed. -->
        <template v-if="sole" #item>
          <ItemDocuments
            :documents="sole.motion.documents"
            :heading="`Dokumente ${SOLE_COPY.zum} (${sole.motion.documents.length})`"
            :cite-as="sole.citeAs"
            :author="SOLE_COPY.author"
          />
          <ItemStatements
            :statements="soleStatements"
            :filing-open="Boolean(motion?.enactment.filingOpen)"
            item="antrag"
            :failed-text="soleStatementsFailed"
          />
        </template>
      </ParliamentStationSection>

      <!-- A treaty's or an Art.-15a-Vereinbarung's Kundmachung is a
           Vertragstext, which the whole-way comparison cannot read: one
           sentence in its place (`treatyComparisonGapDe`). -->
      <BgblStationSection
        v-if="sections.bgbl"
        :enactment="sections.bgbl"
        :gp="data.gp"
        :inr="motion?.facts.inr ?? data.inr"
        :parliament-texts="parliamentTextList"
        :api-base="motion?.apiBase"
        :origin="motion?.bgblOrigin"
        :entry="motion?.entry"
        :first-text="motion?.options.firstText"
        :pairing="motion?.pairing"
        :comparison-gap="motion ? motion.options.comparisonGap : sections.bgbl.treaty ? treatyComparisonGapDe(sections.bgbl.treaty) : null"
      >
        <BgblLaenderBlock v-if="bundesrechtLine" :line="bundesrechtLine" />
      </BgblStationSection>
    </template>
  </DetailPage>
</template>
