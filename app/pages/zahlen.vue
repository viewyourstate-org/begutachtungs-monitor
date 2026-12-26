<script setup lang="ts">
/**
 * Begutachtung im Bund in Zahlen (28.11.2026; „Begutachtung in Zahlen"
 * until 11.12.2026; decided 05.12.2026: it counts the Bund alone, and
 * mostly what happens before Parliament; done when the homepage linked it
 * under the three levels' tiles): the page
 * that lays out the count of
 * the conditions for taking part — whether there was a Begutachtung, how
 * much time a law without one had in Parliament (06.12.2026), how long the
 * Frist was, whether the Regierungsvorlage came before it ended, and
 * whether it says what it took up — counted once for the period, against
 * the yardsticks official bodies set, by ministry, and the Anträge by the
 * Klubs that moved them (06.12.2026). Its last section counts across
 * periods, without a yardstick: how often each way into the Bund's
 * lawmaking was taken (07.12.2026, `shared/utils/wegeNutzung.ts`). Between
 * the Vorlage's account and the ministries, what became of the period's
 * drafts on one day, each at the furthest station it reached, a draft
 * another draft's Vorlage names as a step of its own (17.12.2026,
 * `shared/utils/bedingungenStationen.ts`). The page is
 * named for the reader („Bedingungen" read as terms and conditions); the
 * count's module, record and tests keep the name of what they count, the
 * „Bedingungen" of `docs/decisions/framing.md`.
 *
 * THE FIGURES ARE NEVER TYPED HERE. Every number and every sentence that
 * carries one comes from `shared/utils/bedingungen.ts`, which reads the
 * dated record `shared/data/bedingungen.json`, or, for the last section,
 * from `shared/utils/wegeNutzung.ts` and its record
 * `shared/data/wege-nutzung.json`, or, for „Was aus den Entwürfen wurde",
 * from `shared/utils/bedingungenStationen.ts` and its record
 * `shared/data/bedingungen-stationen.json`, a count of its own day; this
 * page only lays them out. Since the sections are counted on different
 * days, the line under the lede names the first and leaves each section to
 * name its own in its credit line (`countedLineDe`, 17.12.2026).
 * The one outside figure (the APA's share) stands there too, as a typed
 * constant with its source. What may be counted and how it may be worded:
 * `docs/decisions/framing.md` („A figure or a mark may be set against a
 * yardstick only if an official body set it", „The conditions for taking
 * part may be shown; what taking part achieved may not").
 *
 * SCANNED, NOT READ (28.11.2026, restyled after `/genauigkeit`). Each
 * section is a `DataSection`, whose order is the page's order: the
 * yardstick, how to read the figure, the whole once as the caption
 * (`ChartFigure`), its parts as a stacked bar with the rows as its legend
 * (`StackChart`, 29.11.2026, maintainer: name, then the count in muted ink
 * and the percentage last, so the percentages line up on the right edge;
 * rounded by largest remainder, they add up to 100), the evidence folded,
 * the credits. No sentence repeats a figure the rows show. How something was counted is the
 * section's „Methode" (`app/components/method/MethodZahlen*.vue`); the
 * closing chapter „So wurde gezählt" dissolved into them, and the page's
 * own limits went into the lede.
 *
 * TWO LISTS BY MINISTRY, ordered by the displayed name (`ministryShortDe`),
 * a row with bars per ministry (29.11.2026, maintainer's decisions on three
 * mocks; a table until then). Under „Frist" the seven week classes as small
 * upright bars (`MeterColumns`) and the median against the Regelfall; under
 * „Regierungsvorlage" the two Vorlage shares („5 von 24 · 21 %", since N
 * differs from the row's drafts); every figure with its bar. One table of
 * five columns under a two-tier head was „very dense, the headers are not
 * easy to read"; split in two it is „way easier to digest", and the head
 * of one tier stays at phone width too. The share at six weeks or more
 * went the same day: it repeated the last upright bar. In the white table
 * box, each row one link to the ministry's drafts, as a draft's row is
 * (second mock). One markup at every width; no total row and no
 * sorting control. The table of the nine early Vorlagen is a table from
 * `md` and a stacked list below, one of the two `display: none` at any
 * width, so a screen reader meets one.
 *
 * THE SECTION BY MINISTRY WAS HELD BACK from 30.11.2026 until 16.12.2026
 * (maintainer's decision): `MINISTRIES_SECTION_LIVE`, a switch set by hand.
 * Each ministry was sent its row and had two weeks to report an error before
 * the row was public; why, and what the switch does not hide:
 * `shared/utils/bedingungenSections.ts`.
 *
 * UNTIL THEN A MINISTRY SAW ITS OWN ROW (30.11.2026; since the switch is set,
 * a key does nothing and the address opens the whole section): with its
 * key in the address (`?vorschau=<key>`) the section renders with that one
 * row, the Vorlagen it shares with other ministries, and a note that says what this
 * is. The address stands in the mail to the ministry and is linked nowhere.
 * Read from the route, so the server renders it and a change of the query
 * alone (the page stays mounted) is followed.
 *
 * THE KLUBS' SECTION THE SAME WAY (06.12.2026): „Anträge im Nationalrat,
 * nach Klubs" is the one part of the page that names Klubs, held back by
 * `KLUBS_SECTION_LIVE` and previewed by a Klub's own key on the same
 * parameter. A key is a ministry's or a Klub's, never both, so one key
 * never reveals the other section. Its rows are no links: the list
 * filters by a recorded set of Klubs, never by one Klub (`docs/decisions/lists.md`).
 */
import { KLUBS_SECTION_LIVE, MINISTRIES_SECTION_LIVE, MINISTRY_PREVIEW_PARAM, previewKlubNoteDe, previewKlubOf, previewMinistryOf, previewNoteDe } from '#shared/utils/bedingungenSections'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import type { Yardstick } from '~/components/data/YardstickFrame.vue'
import { columnsStyle, regelfallTone, type ChartColumn, type StackRow, type StackTone } from '~/utils/chart'
import { viewOfAccountExample, viewOfSharedVorlage } from '~/utils/accountExampleRow'
import { viewOfEarlyRow } from '~/utils/earlyRowView'
import { viewOfMoverLaw, viewOfTimeLaw } from '~/utils/lawRowView'
import { FRIST_CHECK_DE } from '~/utils/deadlines'
import { formatDateDe, formatNumberDe } from '#shared/utils/format'
import { BEDINGUNGEN_MASSSTAB } from '#shared/utils/massstab'
import { BUND_DUTY_DE, RECHTSLAGE_ANCHOR, RECHTSLAGE_PATH } from '#shared/utils/rechtslage'
import { parliamentDocumentSource, parliamentProcedureSource, risSource, type SourceEntry } from '#shared/utils/provenance'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import {
  APA_FRIST_COUNT,
  BEDINGUNGEN,
  CHECK_DE,
  MINISTRY_FIGURES_DE,
  MINISTRY_HEAD_DE,
  MINISTRY_NOTHING_DE,
  ministryLegendDe,
  ministryRestDe,
  SHARED_REASON_DE,
  accountExampleView,
  accountMeters,
  accountScopeDe,
  accountsWholeDe,
  apaComparisonDe,
  bedingungenDescriptionDe,
  bedingungenLedeDe,
  countedLineDe,
  earlySplit,
  earlyStatementsTile,
  earlyRowsByMinistry,
  earlySummaryDe,
  earlyWholeDe,
  EARLY_ROW_DE,
  endDiffersDe,
  examplesSummaryDe,
  passagesNoteDe,
  readAndCheckedDe,
  fristChart,
  fristExactDe,
  fristStartDe,
  fristWholeDe,
  LAW_ROUTES,
  lawRouteMeters,
  lawsWholeDe,
  leftOutHeadDe,
  leftOutViews,
  ministriesIntroDe,
  ministryRowsByShortName,
  notInListDe,
  readingDe,
  sharedHeadDe,
  sharedViews,
  startComparedDe,
} from '#shared/utils/bedingungen'
import { LAW_ROUTE_DE, type LawRoute } from '#shared/utils/lawRoutes'
import {
  GRECO_YARDSTICK,
  LAW_ROW_LEAD_DE,
  lawsInDetailDe,
  MOVERS_DE,
  moverClassesIn,
  moverRows,
  moversUnnamedGapDe,
  moversWholeDe,
  PARLIAMENT_TIME_DE,
  parliamentDecisionComparedDe,
  parliamentDecisionFallbackDe,
  parliamentTimeChart,
  parliamentTimeGapsDe,
  parliamentTimeRowViews,
  parliamentTimeWholeDe,
} from '#shared/utils/bedingungenGesetze'
import {
  WEGE_NUTZUNG,
  WEGE_NUTZUNG_ANCHOR,
  WEGE_NUTZUNG_HEADING_DE,
  WEGE_NUTZUNG_LEAD_DE,
  WEGE_NUTZUNG_NAME_HEAD_DE,
  WEGE_NUTZUNG_READING_DE,
  wegeNutzungCaptionDe,
  wegeNutzungDescriptionDe,
  wegeNutzungGroups,
  wegeNutzungLedeDe,
  wegeNutzungUnreadableDe,
  type WegeNutzungRow,
} from '#shared/utils/wegeNutzung'
import {
  BEDINGUNGEN_STATIONEN,
  STATIONEN_ANCHOR,
  STATIONEN_HEADING_DE,
  stationListQuery,
  stationMeters,
  stationenIntroDe,
  stationenRestGapDe,
  type StationClass,
} from '#shared/utils/bedingungenStationen'
import { gpYearsShortDe } from '#shared/utils/gp'
import { BUND_DRAFTS_PATH, WEGE_PATH } from '#shared/utils/levelPaths'
import { SUBGROUP_HEAD } from '~/utils/subgroupHead'

usePageSeo({
  title: DATEN_TITLE_DE.zahlen,
  description: `${bedingungenDescriptionDe()} ${wegeNutzungDescriptionDe()}`,
})

const r = BEDINGUNGEN

/*
 * The yardstick of each section (`DataSection`, `YardstickFrame`). The
 * Begutachtung: our sentence on the legal position (`BUND_DUTY_DE`, the
 * words of `/rechtslage`), no single text sets it, so nothing is quoted
 * (29.11.2026); „Maßstab: keiner" was rejected, the circulars of the
 * Verfassungsdienst are a yardstick of the administration
 * (`docs/decisions/framing.md`). The Vorlage's timing (`CHECK_DE.vorlage`):
 * no text read sets it in general; the box says what is ruled in part and
 * links the texts read on `/rechtslage`, so the absence carries its proof.
 */
const YARDSTICK_LAWS: Yardstick = {
  text: `${BUND_DUTY_DE} Rundschreiben des Verfassungsdienstes setzen sie voraus.`,
  source: 'Rechtslage',
  to: `${RECHTSLAGE_PATH}#${RECHTSLAGE_ANCHOR.bund}`,
}
// The two checks a draft's Vorlage shows too: question and yardstick from
// one place (`CHECK_DE`, 29.11.2026).
const YARDSTICK_VORLAGE: Yardstick = CHECK_DE.vorlage.yardstick
const YARDSTICK_UEBERNOMMEN: Yardstick = CHECK_DE.uebernommen.yardstick

/** The list of the period's laws without a Ministerialentwurf: the Bund's laws under „Alle ohne Entwurf" at the Bundesgesetzblatt. */
const lawsWithoutLink = { path: BUND_DRAFTS_PATH, query: { begutachtung: 'ohne', station: 'bgbl', gp: r.gp } }

/*
 * The two sections whose classes make one whole, as one stacked bar each
 * (`StackChart`, 29.11.2026). One grammar for both, the station rail's:
 * the fullest class in ink, the in-between ones in grey, the class where
 * nothing took place or nothing is said hollow, the gap of the sources
 * dashed and set apart. The order is the record's (`LAW_ROUTES`,
 * `ACCOUNT_CLASS_DE`): ways and statements, never actors.
 */
const LAW_STACK: Record<LawRoute, Pick<StackRow, 'term' | 'apart'> & { tone: StackTone }> = {
  consulted: { tone: 'ink' },
  committee: { tone: 'dark', term: 'bedingungen-ausschussbegutachtung' },
  exempt: { tone: 'mid', term: 'bedingungen-budgetverfahren' },
  none: { tone: 'hollow', term: 'bedingungen-ohne-begutachtung' },
  unknown: { tone: 'dashed', term: 'bedingungen-nicht-feststellbar', apart: true },
}
const ACCOUNT_STACK: Record<string, Pick<StackRow, 'tone' | 'apart'>> = {
  k1: { tone: 'ink' },
  k2: { tone: 'dark' },
  k3: { tone: 'mid' },
  k4: { tone: 'hollow' },
  k5: { tone: 'dashed', apart: true },
}
const lawStack: StackRow[] = lawRouteMeters().map((m) => ({ ...m, ...LAW_STACK[m.key as LawRoute] }))

/*
 * WHAT BECAME OF THE DRAFTS (17.12.2026), in the order of the procedure and
 * the station rail's grammar: the law in ink, the Beschluss and the Vorlage
 * in the two greys, „Bisher keine Regierungsvorlage" hollow — the class
 * where nothing followed so far. The running Begutachtung dotted, the
 * outline of a check that could not run yet: whether a Vorlage follows
 * cannot be said while the Frist runs. „genannt" (maintainer, 17.12.2026,
 * a class of its own) in the Vorlage's grey: its content stands in a
 * Regierungsvorlage, another draft's, so the tone says the step reached
 * and the label says how. Dashed, the one tone left, was rejected: on this
 * page it means „nicht feststellbar", and no mark carries two meanings. Each label links the list at its station
 * where a filter holds exactly the class (`stationListQuery`); the figures
 * stay text.
 */
const STATION_TONE: Record<StationClass, StackTone> = {
  running: 'dotted',
  noVorlage: 'hollow',
  named: 'mid',
  rv: 'mid',
  parlament: 'dark',
  bgbl: 'ink',
}
const stationStack: StackRow[] = stationMeters().map((m) => ({
  ...m,
  tone: STATION_TONE[m.key as StationClass],
  ...linkOf(stationListQuery(m.key as StationClass)),
}))
function linkOf(query: ReturnType<typeof stationListQuery>) {
  return query ? { to: { path: BUND_DRAFTS_PATH, query } } : {}
}
const stationRest = stationenRestGapDe()

/*
 * THE FRIST SPLIT AT THE REGELFALL (29.11.2026, maintainer: the columns
 * read faster as zones than under a bracket alone). The columns under six
 * weeks in the light grey, the Regelfall in ink: the tones carry the
 * yardstick's own split, so the chart's clearest boundary is the official
 * one. Grey is no colour of alarm (`docs/decisions/framing.md`). Rejected
 * the same day: three zones with the median as a boundary. Its
 * light-to-dark step was the strongest in the chart and fell on our own
 * statistic, while the Regelfall's step (dark grey to ink, about 2:1) was
 * the faintest. The median keeps its dashed rule and label, no tone. The
 * ministries' small columns take the same split (`weekColumns`).
 */
const frist = fristChart()
const fristColumns: ChartColumn[] = frist.columns.map((c, week) => ({ ...c, tone: regelfallTone(week) }))
const fristSides: StackRow[] = [
  { key: 'under', ...frist.under, tone: 'mid' },
  { key: 'regelfall', ...frist.regelfall, tone: 'ink' },
]
const weekColumns = (weeks: readonly Omit<ChartColumn, 'tone'>[]): ChartColumn[] =>
  weeks.map((w, week) => ({ ...w, tone: regelfallTone(week) }))
/*
 * THE TIME IN PARLIAMENT IN ONE TONE (06.12.2026). GRECO names no length,
 * so no week is set apart: every column in the dark grey. Not ink and not
 * the light grey: in the Frist's chart below they are the two sides of the
 * Regelfall, a split by a yardstick, and either would read as one side of a
 * split this chart does not have. The dark grey is not free either: section
 * 1 gives it to the Ausschussbegutachtung (`LAW_STACK`). It stays because
 * there it is one segment of a bar among five, named in that bar's legend,
 * while here every column has it and the chart has its own caption: one
 * tone throughout marks no class, and nothing in this chart is a law with
 * an Ausschussbegutachtung to confuse it with. One column per week, from 0
 * to the longest, none open (`parliamentTimeChart`).
 */
const time = parliamentTimeChart()
const timeColumns: ChartColumn[] = time.columns.map((c) => ({ ...c, tone: 'dark' }))
const timeGaps = parliamentTimeGapsDe()
const timeRows = parliamentTimeRowViews().map(viewOfTimeLaw)
const decisionFallback = parliamentDecisionFallbackDe()
const earlyWhole = earlyWholeDe()
const split = earlySplit()
/*
 * After the end of the Frist in ink, the side the ministries' column
 * „nach Fristende im Parlament" counts; the early ones in the light grey,
 * not hollow: a Vorlage tabled early is a fact of time, not a step that
 * did not take place (`docs/decisions/framing.md`, „The label stays a
 * statement of time").
 */
const splitStack: StackRow[] = [
  { key: 'after', ...split.after, part: split.part, tone: 'ink' },
  { key: 'early', ...split.early, part: split.whole - split.part, tone: 'mid' },
]
const statementsTile = earlyStatementsTile()
const earlyRows = earlyRowsByMinistry().map(viewOfEarlyRow)
const accounts: StackRow[] = accountMeters().map((m) => ({ ...m, ...(ACCOUNT_STACK[m.key] ?? { tone: 'mid' }) }))
const examples = r.accounts.examples.map((e) => accountExampleView(e))
const exampleRows = examples.map(viewOfAccountExample)
const passages = Object.fromEntries(examples.map((e) => [e.citation, e]))
/* A ministry's preview of its own row (header). `previewRow` is the record's
 * row behind the key in the address, if there is one and the section is not
 * live yet (always null since the switch was set on 16.12.2026); the two
 * tables and the Vorlagen of several ministries then hold that ministry
 * alone. The Vorlagen left out name no ministry and stay whole. */
const route = useRoute()
const previewRow = computed(() => {
  const code = previewMinistryOf(route.query[MINISTRY_PREVIEW_PARAM])
  return code ? r.ministries.rows.find((row) => row.code === code) ?? null : null
})
const previewNote = computed(() => (previewRow.value ? previewNoteDe(previewRow.value.name) : null))
const showMinistries = computed(() => MINISTRIES_SECTION_LIVE || previewRow.value !== null)
/* A Klub's preview of its rows (header): the Klub behind the key, while the section is held back. */
const previewKlub = computed(() => previewKlubOf(route.query[MINISTRY_PREVIEW_PARAM]))
const previewKlubNote = computed(() => (previewKlub.value ? previewKlubNoteDe(previewKlub.value) : null))
const showKlubs = computed(() => KLUBS_SECTION_LIVE || previewKlub.value !== null)
/* Not for a search engine: one ministry's row or one Klub's rows are not the page (`suche.vue` does the same for a query). */
useSeoMeta({ robots: () => (previewRow.value || previewKlub.value ? 'noindex' : undefined) })

const allMinistries = ministryRowsByShortName()
const ministries = computed(() => (previewRow.value ? allMinistries.filter((m) => m.code === previewRow.value?.code) : allMinistries))
/* The Vorlagen of several ministries as the list's rows of a Vorlage (06.12.2026, `docs/decisions/ui.md`, „The rows behind a figure are the list's rows"). */
const shared = computed(() => sharedViews(r, previewRow.value?.name).map(viewOfSharedVorlage))
const leftOut = leftOutViews()

/*
 * The Klubs' table (06.12.2026), in the grammar of the Vorlage table: one
 * share per row, „mit Begutachtung oder Ausschussbegutachtung", its count at
 * the left, its percentage at the right, and a bar in section 1's tones
 * (`LAW_STACK`), so a class reads the same here as in the whole above. The
 * head's legend names only the classes some shown row has, so a Klub's
 * preview names none that only other rows have (`moverClassesIn`). The rows without Klubs
 * (a committee's motion, the Bundesrat's) stand last, set apart as the gap
 * of the sources is in a legend: space and a hairline.
 */
const allMovers = moverRows()
const movers = computed(() => (previewKlub.value ? moverRows(undefined, previewKlub.value) : allMovers))
const klubRows = computed(() => movers.value.filter((m) => m.klubs.length))
const otherRows = computed(() => movers.value.filter((m) => !m.klubs.length))
const klubLegend = computed(() => moverClassesIn(movers.value).map((k) => ({ key: k, label: LAW_ROUTE_DE[k], tone: LAW_STACK[k].tone })))
const moverSegments = (m: (typeof allMovers)[number]) => LAW_ROUTES.map((k) => ({ key: k, part: m[k], tone: LAW_STACK[k].tone }))
const moversUnnamed = moversUnnamedGapDe()
const moverLawCount = computed(() => movers.value.reduce((n, m) => n + m.items.length, 0))
/* The fold's laws as the list's rows, one list in the table's order, each row naming the Klubs that moved it where section 3's rows name their ministry. */
const moverEntries = computed(() => movers.value.flatMap((m) => m.items.map((l) => viewOfMoverLaw(l, m.klubs))))

/* Each section names who published what it counts; the licence follows
 * from publisher and kind (`shared/utils/provenance.ts`) and stands on
 * `/quellen`, never here. The Begutachtung's own data of Parliament carries
 * no grant; its lists of the stations after it are CC BY. */
/* Each item links the publisher's list it was counted from (29.11.2026):
 * the page counts whole lists, so a reader checks a figure there, not in
 * one document. The lists themselves, not a search filtered to the
 * period: Parliament's search keeps its filter in a script, and an
 * address that relies on it cannot be checked to filter. The Bund's two
 * lists of drafts come from the one home of the sources' addresses
 * (`shared/utils/quellenAdressen.ts`, 05.12.2026); the lists of the
 * stations after the Begutachtung are this page's alone. */
const PARLIAMENT_ME_LIST = BUND_ADDRESSES.parlament.href
const PARLIAMENT_RV_LIST = 'https://www.parlament.gv.at/recherchieren/gegenstaende/gesetzesinitiativen/'
const RIS_BGBL = 'https://www.ris.bka.gv.at/Bgbl-Auth/'
const RIS_BEGUT = BUND_ADDRESSES.ris.href
const at = (source: SourceEntry, href: string): SourceEntry => ({ ...source, href })

const MINISTERIALENTWUERFE: SourceEntry = { what: 'Ministerialentwürfe', publisher: 'parlament', terms: 'keine-lizenz', href: PARLIAMENT_ME_LIST }
// Counted by date, never named; no grant (`/quellen`).
const STELLUNGNAHMEN: SourceEntry = { what: 'Stellungnahmen', publisher: 'parlament', terms: 'keine-lizenz' }
const REGIERUNGSVORLAGEN = at(parliamentProcedureSource('Regierungsvorlagen'), PARLIAMENT_RV_LIST)
const BEGUTACHTUNGEN = at(risSource('Begutachtungen'), RIS_BEGUT)
const SOURCES_LAWS: SourceEntry[] = [MINISTERIALENTWUERFE, at(parliamentProcedureSource('Gesetzesvorschläge'), PARLIAMENT_RV_LIST), at(risSource('Bundesgesetzblatt'), RIS_BGBL), BEGUTACHTUNGEN]
const SOURCES_FRIST: SourceEntry[] = [MINISTERIALENTWUERFE, BEGUTACHTUNGEN]
const SOURCES_VORLAGE: SourceEntry[] = [MINISTERIALENTWUERFE, REGIERUNGSVORLAGEN, STELLUNGNAHMEN]
const SOURCES_ACCOUNTS: SourceEntry[] = [at(parliamentDocumentSource('Erläuterungen der Regierungsvorlagen', 'rv'), PARLIAMENT_RV_LIST), STELLUNGNAHMEN]
const SOURCES_MINISTRIES: SourceEntry[] = [MINISTERIALENTWUERFE, REGIERUNGSVORLAGEN, BEGUTACHTUNGEN]
/* What became of the drafts: the Ministerialentwürfe; Parliament's Gesetzesvorschläge, the Vorlagen they reached and the Anträge that carried their text, as `SOURCES_LAWS` names them; the Erläuterungen of the Vorlagen, which „genannt" is read from, as `SOURCES_ACCOUNTS` names them; and the Bundesgesetzblatt their laws stand in. */
const SOURCES_STATIONEN: SourceEntry[] = [
  MINISTERIALENTWUERFE,
  at(parliamentProcedureSource('Gesetzesvorschläge'), PARLIAMENT_RV_LIST),
  at(parliamentDocumentSource('Erläuterungen der Regierungsvorlagen', 'rv'), PARLIAMENT_RV_LIST),
  at(risSource('Bundesgesetzblatt'), RIS_BGBL),
]
/* The two figures of the laws one by one: Parliament's Gesetzesvorschläge (CC BY) give the Einlangen and name the movers, RIS's Bundesgesetzblatt the law and its Beschluss. */
const SOURCES_ONE_BY_ONE: SourceEntry[] = [at(parliamentProcedureSource('Gesetzesvorschläge'), PARLIAMENT_RV_LIST), at(risSource('Bundesgesetzblatt'), RIS_BGBL)]

/*
 * The two ministries' tables, one grid each for head and rows. On the phone
 * the name stands across the row and the two figures side by side under
 * it, so the head stays at every width and no figure repeats its label;
 * from lg the name takes the first column. From lg both tables share one
 * set of columns (`MINISTRY_COLUMNS_LG`, maintainer, 29.11.2026): the same
 * thirteen ministries stand in the same order in two boxes one under the
 * other, so name, first and second figure start at the same places and the
 * eye moves straight down from a ministry's Frist to its Vorlagen. The two
 * figure columns are equally wide, so the Vorlage shares' bars compare at
 * one length. Until then 1fr : 15rem : 9rem and 1.2 : 1 : 1, and nothing
 * lined up.
 */
const MINISTRY_COLUMNS_LG = 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]'
const FRIST_GRID = `grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-6 ${MINISTRY_COLUMNS_LG}`
const VORLAGE_GRID = `grid grid-cols-2 gap-x-6 ${MINISTRY_COLUMNS_LG}`
/* The Klubs' table: the ministries' columns from lg, so the names line up with theirs, its one share across the two figure columns; below lg the name across the row and the share under it. */
const KLUB_GRID = `grid grid-cols-1 gap-x-6 ${MINISTRY_COLUMNS_LG}`
const KLUB_SHARE = 'lg:col-span-2'
/* The head: sticks to the window, for the eye only (each figure names itself to a screen reader); its name cell only where the name has a column. */
/* The head's cells stretch: each name starts at the top, its info (the week ticks, a bar's legend) stands at the bottom, so names and infos each line up across the table (maintainer, 29.11.2026; bottom-aligned until then, which set wrapping names at different heights). */
const MINISTRY_HEAD = 'sticky top-0 z-10 items-stretch border-b border-hairline bg-surface px-3 pt-3 pb-2 font-medium text-ink'
const MINISTRY_ROW = 'group gap-y-2 px-3 py-3 hover:bg-hover'
const MINISTRY_NAME = 'col-span-full lg:col-span-1'
/*
 * HOW OFTEN EACH WAY WAS TAKEN (07.12.2026, maintainer: a section of this
 * page, by period). The Klubs' grid (name left from lg, across the row
 * below), the second column the periods as `MeterColumns`, one row per kind
 * under the two groups of `/wege`. A column's height is the count per year
 * of the period and the figure under it the period's count; each row on its
 * own scale (`whole` its highest rate), so no row is compared with another
 * by height (`shared/utils/wegeNutzung.ts`). The dark grey, as the time in
 * Parliament's chart (07.12.2026, maintainer): a plain count against no
 * yardstick, and on this page ink is one side of the Regelfall. Dashed
 * where the source starts inside the period: the gap of the sources, as in
 * the stacked bars, its key in the row under the name. The head
 * names each period and its years for the eye; each column names itself
 * to a screen reader, its rate after its count (`figure`).
 */
const WEGE_GRID = 'grid grid-cols-1 gap-x-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]'
/* The record's periods, oldest first (`tests/wegeNutzung.test.ts`): the head and every row's columns read the same list. */
const wegePeriods = WEGE_NUTZUNG.periods
/*
 * „2013–17" as two pieces that may wrap, after the dash or the space: the
 * browser does not break between a dash and digits, and on a phone
 * „2013–17" filled its column and touched its neighbour's (07.12.2026).
 * The years keep 4 px of the column on either side for the same reason;
 * the period's name never breaks. Split by hand, not by a lookbehind,
 * which Safari before 16.4 cannot parse.
 */
const spanPieces = (gp: string): string[] => (gpYearsShortDe(gp) ?? '').replace(/([– ])/g, '$1\n').split('\n')
const wegeGroups = wegeNutzungGroups()
/* The groups' headings: the one look of an in-between heading
 * (`SUBGROUP_HEAD`, 19.12.2026), sticking under the table's head, whose
 * height is measured (it wraps differently by width), until the next
 * group's heading covers it, one pixel higher so a stuck heading's top
 * hairline covers the head's bottom one instead of doubling it (the first
 * group's has none: in flow it stands right under the head). The rows'
 * 12 px side padding, not the
 * look's 16, so the heading's words stand over the rows' names. The rows
 * hold no link or other focusable part, so no scroll margin is needed. */
const wegeHead = ref<HTMLElement | null>(null)
const wegeHeadHeight = useElementHeight(wegeHead)
const wegeUnreadable = wegeNutzungUnreadableDe()
const wegeColumns = (row: WegeNutzungRow): ChartColumn[] =>
  row.columns.map((c) => ({ label: c.label, part: c.perYear, count: formatNumberDe(c.count), figure: c.figure, tone: c.inPart ? 'dashed' : 'dark' }))
const SOURCES_WEGE: SourceEntry[] = [
  MINISTERIALENTWUERFE,
  at(parliamentProcedureSource('Gesetzesvorschläge und Staatsverträge'), PARLIAMENT_RV_LIST),
  parliamentProcedureSource('Petitionen und Bürgerinitiativen'),
  // Parliament names no dataset and no licence for Volksbegehren (`/quellen`).
  { what: 'Volksbegehren', publisher: 'parlament', terms: 'keine-lizenz' },
  BEGUTACHTUNGEN,
]

/* A share's line: the count at the left end, the percentage at the right, so the percentages of a column line up on one edge. */
const SHARE_LINE = 'flex items-baseline justify-between gap-2 whitespace-nowrap tabular-nums'
/* The two Vorlage shares of a row, in the head row's order; the keys are literals (`as const`) so `MINISTRY_NOTHING_DE[f.key]` is typed. */
/*
 * Each share as the sections above draw its whole (29.11.2026, maintainer;
 * `StackBar`, the height of `MeterBar`): „nach Fristende im Parlament" in
 * ink, the early ones in light grey, as section 3; „nennt übernommene
 * Anregungen" in ink, those that only mention the Begutachtung in light grey,
 * those that say nothing hollow, as section 4. The head's share is ink in
 * both columns, so the two read alike; the record keeps „im Ganzen" and „bei
 * einzelnen Bestimmungen" together per ministry, so section 4's two tones
 * for them do not apply here.
 */
/* The head's columns: each name with the parts of its bar, in the bars' tones. */
const legend = ministryLegendDe()
const vorlageHead = [
  {
    key: 'afterFrist',
    name: MINISTRY_HEAD_DE.vorlage.afterFrist,
    parts: [
      { key: 'after', label: legend.afterFrist.after, tone: 'ink' as const },
      { key: 'early', label: legend.afterFrist.early, tone: 'mid' as const },
    ],
  },
  {
    key: 'says',
    name: MINISTRY_HEAD_DE.vorlage.says,
    parts: [
      { key: 'says', label: legend.says.says, tone: 'ink' as const },
      { key: 'mentions', label: legend.says.mentions, tone: 'mid' as const },
      { key: 'nothing', label: legend.says.nothing, tone: 'hollow' as const },
    ],
  },
]

const shareFigures = (m: (typeof allMinistries)[number]) => [
  {
    key: 'afterFrist' as const,
    label: MINISTRY_FIGURES_DE.afterFrist,
    share: m.afterFrist,
    rest: ministryRestDe('afterFrist', m),
    segments: [
      { key: 'after', part: m.afterFrist?.part ?? 0, tone: 'ink' as const },
      { key: 'early', part: m.early, tone: 'mid' as const },
    ],
  },
  {
    key: 'says' as const,
    label: MINISTRY_FIGURES_DE.says,
    share: m.says,
    rest: ministryRestDe('says', m),
    segments: [
      { key: 'says', part: m.says?.part ?? 0, tone: 'ink' as const },
      { key: 'mentions', part: m.mentions, tone: 'mid' as const },
      { key: 'nothing', part: m.nothing, tone: 'hollow' as const },
    ],
  },
]
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.zahlen }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      {{ bedingungenLedeDe() }} {{ wegeNutzungLedeDe() }}
    </p>
    <p class="mt-2 text-sm text-ink-secondary">
      {{ countedLineDe() }}
    </p>

    <!-- 1. A plain fact: there is no general duty, so „ohne Begutachtung", never „umgangen". -->
    <!-- The legal position first (29.11.2026): it is what makes the count
         readable, „ohne" is no breach. Then the whole as one bar, each
         class's definition under its own row. -->
    <DataSection id="begutachtung" heading="Gab es eine Begutachtung?" first :yardstick="YARDSTICK_LAWS">
      <ChartFigure :caption="lawsWholeDe()">
        <StackChart :rows="lawStack" />
      </ChartFigure>
      <!-- A sentence, not linked counts (maintainer, 29.11.2026): a blue
           number did not say where it led. The list holds the 60 and the
           8 together; its count line prints each apart, one press away
           under the total since 18.12.2026. -->
      <p class="text-sm">
        <NuxtLink :to="lawsWithoutLink" class="link-nav">Die Gesetze ohne Begutachtung und mit Ausschussbegutachtung in der Liste</NuxtLink>
      </p>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.laws.readOn)" :sources="SOURCES_LAWS" :marked="false" own="Zuordnung">
          <SourceItems :sources="SOURCES_LAWS" />
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 1a. The laws without a Begutachtung: their time in Parliament, the
         one place left to send a Stellungnahme. Against GRECO's
         recommendation, which names no length: one tone, no week marked. -->
    <DataSection id="parlament" :heading="PARLIAMENT_TIME_DE.heading" :yardstick="GRECO_YARDSTICK">
      <template #reading>
        <p>{{ PARLIAMENT_TIME_DE.reading }}</p>
      </template>
      <ChartFigure :caption="parliamentTimeWholeDe()">
        <HistogramChart
          :columns="timeColumns"
          :edges="time.edges"
          unit="Wochen"
          :marker="{ at: time.median.at, text: time.median.text }"
          :range="{ start: time.shortest, end: time.longest }"
        />
      </ChartFigure>
      <GapNotes :notes="timeGaps" class="mt-4 text-sm" />
      <!-- Every law of the chart as the list's row of a law (06.12.2026,
           maintainer; `docs/decisions/ui.md`, „The rows behind a figure are
           the list's rows"), in the chart's order (by its days): the days in
           the count, the two days that make them as the Stand. -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ lawsInDetailDe(timeRows.length) }}</template>
          <EntryList
            class="mt-3"
            :entries="timeRows"
            :lead="LAW_ROW_LEAD_DE"
            :count-column="PARLIAMENT_TIME_DE.countColumn"
            :state-column="PARLIAMENT_TIME_DE.stateColumn"
          />
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.laws.readOn)" :sources="SOURCES_ONE_BY_ONE" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_ONE_BY_ONE" />
          <template #method>
            <MethodZahlenZeit :decision="parliamentDecisionComparedDe()" :fallback="decisionFallback" />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 2. Against § 9 Abs. 3 WFA-Grundsatz-Verordnung, the yardstick first. -->
    <DataSection id="frist" :heading="FRIST_CHECK_DE.question.closed" :yardstick="BEDINGUNGEN_MASSSTAB.frist">
      <ChartFigure :caption="fristWholeDe()">
        <HistogramChart
          :columns="fristColumns"
          :edges="frist.edges"
          unit="Wochen"
          :marker="{ at: frist.median.at, text: frist.median.text }"
          :range="{ start: frist.shortest, end: frist.longest }"
          :legend="fristSides"
        />
        <p class="mt-4 text-sm text-ink-secondary">{{ fristExactDe() }}</p>
      </ChartFigure>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_FRIST" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_FRIST" />
          <template #method>
            <MethodZahlenFrist :start="fristStartDe()" :compared="startComparedDe()" :end-differs="endDiffersDe()" :apa="{ text: apaComparisonDe(), source: APA_FRIST_COUNT.source, href: APA_FRIST_COUNT.href }" />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 3. A plain fact, temporal: never read as whether statements were taken into account. -->
    <DataSection :id="CHECK_DE.vorlage.anchor" :heading="CHECK_DE.vorlage.question" :yardstick="YARDSTICK_VORLAGE">
      <!-- How to read the figure stands before it (maintainer, 29.11.2026;
           under the bar until then): seen first, 93 % invites a conclusion
           the data does not carry. Outside the box: the box holds the
           yardstick, this line the reading. -->
      <template #reading>
        <p>
          Gezählt wird, wann die Regierungsvorlage eingebracht wurde. Ob
          Stellungnahmen, die danach einlangten, noch berücksichtigt wurden,
          sagt die Zahl nicht.
        </p>
      </template>
      <!-- The two parts of the 127 as the other wholes of the page draw
           theirs (29.11.2026; until then one bar with both ends named on a
           line above it). -->
      <ChartFigure>
        <template #caption><FactLine :parts="earlyWhole" /></template>
        <StackChart :rows="splitStack" />
      </ChartFigure>
      <StatTiles v-if="statementsTile" class="mt-6" :tiles="[statementsTile]" />

      <!-- The drafts behind the bar, folded (29.11.2026, maintainer): the
           bar answers the question, the rows are its evidence, as the
           examples of #uebernommen. Grouped by ministry, so they read
           beside the „nach Fristende im Parlament" column of #ministerien; the rows
           stay here, as that column's rows are one link each. -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ earlySummaryDe() }}</template>
          <!-- The drafts list's rows (01.12.2026, maintainer; a table and a
               stacked list of its own until then): a draft is a draft, and
               the count and the Stand say here what came after the Vorlage
               and the two dates that make it early. -->
          <EntryList
            class="mt-3"
            :entries="earlyRows"
            :count-column="EARLY_ROW_DE.countColumn"
            :state-column="EARLY_ROW_DE.stateColumn"
          />
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_VORLAGE" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_VORLAGE" />
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 4. Against the Nationalrat's Entschließung of 2017, the yardstick first; read by hand. -->
    <DataSection :id="CHECK_DE.uebernommen.anchor" :heading="CHECK_DE.uebernommen.question" :yardstick="YARDSTICK_UEBERNOMMEN">
      <ChartFigure :caption="accountsWholeDe()">
        <StackChart :rows="accounts" />
      </ChartFigure>
      <!-- Who read is said, because `/ueber` says no language model
           produces what the monitor shows about a draft and names this
           page as the exception. What a person checked is said with
           its numbers, and never more than was checked (30.11.2026). -->
      <p class="text-sm">{{ readAndCheckedDe() }}</p>
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ examplesSummaryDe() }}</template>
          <!-- The note in the words a draft's page uses too
               (`passagesNoteDe`, 29.11.2026). -->
          <p class="mt-2 text-sm text-ink-secondary">{{ passagesNoteDe(examples.map((e) => e.quote)) }}</p>
          <!-- The drafts list's rows, as the nine above (01.12.2026,
               maintainer); the passage below the row and outside its link,
               because it brings a link of its own. -->
          <EntryList class="mt-3" :entries="exampleRows">
            <template #below="{ entry }">
              <figure v-if="passages[entry.key]" class="px-4 pb-4">
                <blockquote class="text-ink">„{{ passages[entry.key]!.quote }}“</blockquote>
                <figcaption class="mt-1 text-xs text-ink-muted">
                  <ExternalLink :href="passages[entry.key]!.sourceUrl" class="link-muted">{{ passages[entry.key]!.sourceLabel }}</ExternalLink>
                </figcaption>
              </figure>
            </template>
          </EntryList>
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.accounts.readOn)" :sources="SOURCES_ACCOUNTS" :marked="false" own="Lesung">
          <SourceItems :sources="SOURCES_ACCOUNTS" />
          <template #method>
            <MethodZahlenUebernommen :reading="readingDe()" :scope="accountScopeDe()" />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 4a. What became of the drafts on one day, each once at the furthest
         station it reached: a plain fact, no yardstick, the classes in the
         order of the procedure, never by size and never as the effect of a
         Stellungnahme. -->
    <DataSection :id="STATIONEN_ANCHOR" :heading="STATIONEN_HEADING_DE">
      <template #lead>
        <p>{{ stationenIntroDe() }}</p>
      </template>
      <div class="mt-6">
        <StackChart :rows="stationStack" />
      </div>
      <GapNote v-if="stationRest" class="mt-4 text-sm" :text="stationRest" />
      <template #credits>
        <SectionCredits :as-of="formatDateDe(BEDINGUNGEN_STATIONEN.countedOn)" :sources="SOURCES_STATIONEN" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_STATIONEN" />
          <template #method>
            <MethodZahlenStationen />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 5. By the body responsible: one row per ministry, by name, never a ranking.
         Held back until 16.12.2026 by the switch (`MINISTRIES_SECTION_LIVE`),
         then shown only as a ministry's preview of its own row (`previewRow`). -->
    <DataSection v-if="showMinistries" id="ministerien" heading="Nach Ministerium">
      <template #reading>
        <!-- The lead word in medium and the text's own ink, as a gap
             sentence's (`GapNote`): weight carries it, no colour and no box. -->
        <p v-if="previewNote"><span class="font-medium">{{ previewNote.lead }}</span> {{ previewNote.rest }}</p>
        <p>{{ ministriesIntroDe() }}</p>
      </template>

      <!-- Two tables in the white table box (29.11.2026, maintainer on a
           mock; one table of five columns until then): rows lead on, so the
           box is white (`docs/decisions/ui.md`, „A box says what one does
           with it"). Each row is ONE link to the ministry's drafts, in the
           idiom of a draft's row (`EntryItem`): the row is the link, it
           answers with the hover ground, the name underlines; nothing else
           in it is interactive. Every figure with its bar (maintainer). The
           head is one tier at every width, for the eye only; each figure
           carries its own label for a screen reader, so it hears „Median
           der Frist 3,0 Wochen" in every row. The head sticks to the
           window: the frame clips (`overflow-clip`) without scrolling. -->
      <h3 class="mt-8 text-lg font-semibold text-ink">{{ MINISTRY_HEAD_DE.frist.heading }}</h3>
      <p class="mt-1 text-sm text-ink-secondary">{{ MINISTRY_HEAD_DE.frist.lead }}</p>
      <TableFrame class="mt-3 text-sm">
        <div :class="[FRIST_GRID, MINISTRY_HEAD]" aria-hidden="true">
          <span class="hidden lg:block">{{ MINISTRY_HEAD_DE.frist.name }}</span>
          <span class="flex flex-col">
            {{ MINISTRY_HEAD_DE.frist.weeks }}
            <span class="mt-auto grid pt-1 text-center text-xs font-normal text-ink-muted" :style="columnsStyle(ministries[0]?.weeks.length ?? 0)">
              <span v-for="w in ministries[0]?.weeks" :key="w.tick">{{ w.tick }}</span>
            </span>
          </span>
          <span>{{ MINISTRY_HEAD_DE.frist.median }}</span>
        </div>
        <ul role="list" class="divide-y divide-hairline" :aria-label="`Frist der Ministerialentwürfe seit ${formatDateDe(r.ministries.since)} nach Ministerium, nach dem Namen geordnet`">
          <li v-for="m in ministries" :key="m.code">
            <NuxtLink :to="{ path: BUND_DRAFTS_PATH, query: m.query }" :class="[FRIST_GRID, MINISTRY_ROW]">
              <span :class="MINISTRY_NAME">
                <span class="block text-base font-medium text-ink group-hover:underline group-hover:decoration-2">{{ m.name }}</span>
                <span class="mt-0.5 block text-ink-muted">{{ m.drafts }}</span>
              </span>
              <!-- All weeks first, the last small bar the Regelfall, then the
                   median as the summary (maintainer, 29.11.2026). -->
              <span class="block">
                <span class="sr-only">{{ MINISTRY_FIGURES_DE.weeks }}</span>
                <MeterColumns :columns="weekColumns(m.weeks)" :whole="m.weeks[0]?.whole ?? 0" />
              </span>
              <span class="block">
                <span class="sr-only">{{ MINISTRY_FIGURES_DE.median }} </span>
                <span class="block font-medium whitespace-nowrap tabular-nums text-ink">{{ m.median.text }}</span>
                <MeterBar class="mt-1" :part="m.median.part" :whole="m.median.whole" />
              </span>
            </NuxtLink>
          </li>
        </ul>
      </TableFrame>

      <h3 class="mt-8 text-lg font-semibold text-ink">{{ MINISTRY_HEAD_DE.vorlage.heading }}</h3>
      <p class="mt-1 text-sm text-ink-secondary">{{ MINISTRY_HEAD_DE.vorlage.lead }}</p>
      <TableFrame class="mt-3 text-sm">
        <div :class="[VORLAGE_GRID, MINISTRY_HEAD]" aria-hidden="true">
          <span class="hidden lg:block">{{ MINISTRY_HEAD_DE.vorlage.name }}</span>
          <!-- Each column's name, and under it what the parts of its bar
               stand for (29.11.2026, maintainer): the head sticks, so the
               legend stays over every row. -->
          <span v-for="col in vorlageHead" :key="col.key" class="flex flex-col">
            {{ col.name }}
            <span class="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-xs font-normal text-ink-muted">
              <!-- An item may wrap; its swatch keeps to the first line. -->
              <span v-for="p in col.parts" :key="p.key" class="inline-flex items-start gap-1.5"><StackSwatch :tone="p.tone" size="sm" />{{ p.label }}</span>
            </span>
          </span>
        </div>
        <ul role="list" class="divide-y divide-hairline" :aria-label="`Regierungsvorlagen der Ministerialentwürfe seit ${formatDateDe(r.ministries.since)} nach Ministerium, nach dem Namen geordnet`">
          <li v-for="m in ministries" :key="m.code">
            <NuxtLink :to="{ path: BUND_DRAFTS_PATH, query: m.query }" :class="[VORLAGE_GRID, MINISTRY_ROW]">
              <span :class="MINISTRY_NAME" class="text-base font-medium text-ink group-hover:underline group-hover:decoration-2">{{ m.name }}</span>
              <span v-for="f in shareFigures(m)" :key="f.key" class="block">
                <span class="sr-only">{{ f.label }} </span>
                <template v-if="f.share">
                  <!-- On one line: Vue drops the space between two elements across a line break. -->
                  <span :class="SHARE_LINE"><span class="text-ink-muted">{{ f.share.count }}</span> <span class="font-medium text-ink">{{ f.share.percent }}</span></span>
                  <span v-if="f.rest" class="sr-only">; {{ f.rest }}</span>
                  <StackBar class="mt-1" :segments="f.segments" thin />
                </template>
                <span v-else class="text-ink-muted">{{ MINISTRY_NOTHING_DE[f.key] }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </TableFrame>

      <!-- No legend under the box (maintainer, 29.11.2026): what the two
           shares of the Vorlagen count stands in „Methode", and a cell with
           nothing to count says so in words (`MINISTRY_NOTHING_DE`). -->

      <!-- Nothing dropped: the Vorlagen in no row, one click down; those
           of several ministries as the list's rows, those left out in the
           rows of `/genauigkeit`'s „Im Einzelnen". -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ notInListDe(r, previewRow?.name) }}</template>
          <!-- A preview of a ministry without a shared Vorlage has none to list. -->
          <template v-if="shared.length">
            <p class="mt-2 text-sm font-medium text-ink">{{ sharedHeadDe(r, previewRow?.name) }}</p>
            <p class="mt-0.5 text-sm text-ink-secondary">{{ SHARED_REASON_DE }}</p>
            <!-- The list's rows of a Vorlage, as the passages' above
                 (06.12.2026, maintainer): its ministries in zone 2, its
                 class as the grey line. -->
            <EntryList class="mt-3" :entries="shared" />
          </template>
          <!-- A `dl`, not rows: what stands of each is why it is in no row,
               not the Vorlage (`docs/decisions/ui.md`, „The rows behind a
               figure are the list's rows"). -->
          <p class="text-sm font-medium text-ink" :class="shared.length ? 'mt-4' : 'mt-2'">{{ leftOutHeadDe() }}</p>
          <dl class="mt-1 divide-y divide-hairline border-y border-hairline text-sm">
            <div v-for="l in leftOut" :key="l.citation" class="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-x-4">
              <dt class="text-ink">{{ l.citation }}</dt>
              <dd class="mt-0.5 text-ink-secondary sm:mt-0">
                {{ l.reason }}:
                <template v-for="(d, i) in l.drafts" :key="d.citation"><template v-if="i">, </template><NuxtLink v-if="d.path" :to="d.path" class="link-inline">{{ d.citation }}</NuxtLink><template v-else>{{ d.citation }}</template></template>
              </dd>
            </div>
          </dl>
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_MINISTRIES" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_MINISTRIES" />
          <template #method>
            <MethodZahlenMinisterien />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 6. The Anträge by the Klubs whose members moved them: one row per
         group, by name, never a ranking. Not rendered until the switch is
         set (`KLUBS_SECTION_LIVE`), except as a Klub's preview of its rows
         (`previewKlub`). The structure of the ministries' section. -->
    <DataSection v-if="showKlubs" id="klubs" :heading="MOVERS_DE.heading" :yardstick="GRECO_YARDSTICK">
      <template v-if="previewKlubNote" #lead>
        <p class="mt-4"><span class="font-medium">{{ previewKlubNote.lead }}</span> {{ previewKlubNote.rest }}</p>
      </template>
      <template #reading>
        <p v-for="p in MOVERS_DE.intro" :key="p">{{ p }}</p>
      </template>

      <!-- One table in the white box. The rows hold figures and lead nowhere
           (no list is filtered by one Klub): no hover ground, no underline. The
           head is one tier, for the eye only, and sticks to the window; each
           share names itself to a screen reader, with its parts in words. -->
      <ChartFigure :caption="moversWholeDe(movers)">
        <TableFrame class="text-sm">
          <div :class="[KLUB_GRID, MINISTRY_HEAD]" aria-hidden="true">
            <span class="hidden lg:block">{{ MOVERS_DE.name }}</span>
            <span class="flex flex-col" :class="KLUB_SHARE">
              {{ MOVERS_DE.share }}
              <span class="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-xs font-normal text-ink-muted">
                <span v-for="p in klubLegend" :key="p.key" class="inline-flex items-start gap-1.5"><StackSwatch :tone="p.tone" size="sm" />{{ p.label }}</span>
              </span>
            </span>
          </div>
          <template v-for="(list, li) in [klubRows, otherRows]" :key="li">
            <ul v-if="list.length" role="list" class="divide-y divide-hairline" :class="li ? 'mt-4 border-t border-hairline' : ''" :aria-label="li ? MOVERS_DE.otherListLabel : MOVERS_DE.listLabel">
              <li v-for="m in list" :key="m.key" :class="[KLUB_GRID, 'gap-y-2 px-3 py-3']">
                <span :class="MINISTRY_NAME">
                  <span class="block text-base font-medium text-ink">{{ m.name }}</span>
                  <span class="mt-0.5 block text-ink-muted">{{ m.laws }}</span>
                  <span v-if="m.reason" class="mt-0.5 block text-ink-secondary">{{ m.reason }}</span>
                </span>
                <span class="block" :class="KLUB_SHARE">
                  <span class="sr-only">{{ MOVERS_DE.share }} </span>
                  <template v-if="m.share">
                    <!-- On one line: Vue drops the space between two elements across a line break. -->
                    <span :class="SHARE_LINE"><span class="text-ink-muted">{{ m.share.count }}</span> <span class="font-medium text-ink">{{ m.share.percent }}</span></span>
                    <span v-if="m.within" class="sr-only">; {{ m.within }}</span>
                    <span v-if="m.rest" class="sr-only">; {{ m.rest }}</span>
                    <StackBar class="mt-1" :segments="moverSegments(m)" thin />
                  </template>
                </span>
              </li>
            </ul>
          </template>
        </TableFrame>
      </ChartFigure>
      <GapNote v-if="moversUnnamed" class="mt-4 text-sm" :text="moversUnnamed" />

      <!-- Every law of the table, one click down, as the list's row of a
           law (06.12.2026, maintainer): ONE list in the table's order, as
           section 3's drafts, each row naming its Klubs where those name
           their ministry; each law's class in section 1's words as the
           Stand. One box per row of the table, each under its name, was
           built first and rejected the same day: seven heads for one list.
           No count and no count column: the fold counts none
           (`countColumn` null, 06.12.2026, maintainer). -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ lawsInDetailDe(moverLawCount) }}</template>
          <EntryList
            class="mt-3"
            :entries="moverEntries"
            :lead="LAW_ROW_LEAD_DE"
            :count-column="null"
            :state-column="MOVERS_DE.stateColumn"
          />
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.laws.readOn)" :sources="SOURCES_ONE_BY_ONE" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_ONE_BY_ONE" />
          <template #method>
            <MethodZahlenKlubs />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 7. How often each way was taken, every period since the first the record holds: a plain count, no yardstick. -->
    <DataSection :id="WEGE_NUTZUNG_ANCHOR" :heading="WEGE_NUTZUNG_HEADING_DE">
      <template #lead>
        <p>
          {{ WEGE_NUTZUNG_LEAD_DE.before }}
          <!-- On one line: Vue drops the space between two elements across a line break, and keeps none before the colon. -->
          <NuxtLink :to="WEGE_PATH" class="link-inline">{{ WEGE_NUTZUNG_LEAD_DE.link }}</NuxtLink>{{ WEGE_NUTZUNG_LEAD_DE.after }}
        </p>
      </template>
      <template #reading>
        <p>{{ WEGE_NUTZUNG_READING_DE }}</p>
      </template>
      <ChartFigure :caption="wegeNutzungCaptionDe()">
        <TableFrame class="text-sm">
          <div ref="wegeHead" :class="[WEGE_GRID, MINISTRY_HEAD]" aria-hidden="true">
            <span class="hidden lg:block">{{ WEGE_NUTZUNG_NAME_HEAD_DE }}</span>
            <span class="grid text-center" :style="columnsStyle(wegePeriods.length)">
              <span v-for="p in wegePeriods" :key="p.gp" class="flex flex-col whitespace-nowrap">
                {{ p.gp }}
                <span class="mt-auto flex flex-wrap justify-center px-1 pt-0.5 text-xs font-normal text-ink-muted"><span v-for="piece in spanPieces(p.gp)" :key="piece" class="whitespace-pre">{{ piece }}</span></span>
              </span>
            </span>
          </div>
          <section v-for="(g, gi) in wegeGroups" :key="g.key" :aria-labelledby="`wege-${g.key}`">
            <h3 :id="`wege-${g.key}`" :class="[SUBGROUP_HEAD, 'px-3!', gi === 0 && 'border-t-0']" :style="{ top: `${Math.max(wegeHeadHeight - 1, 0)}px` }">{{ g.label }}</h3>
            <ul role="list" class="divide-y divide-hairline">
              <li v-for="row in g.rows" :key="row.kind" :class="[WEGE_GRID, 'gap-y-2 px-3 py-3']">
                <span>
                  <span class="block text-base font-medium text-ink">{{ row.label }}</span>
                  <span class="mt-0.5 block text-ink-muted">{{ row.note }}</span>
                  <span v-if="row.partLegend" class="mt-1 flex items-start gap-2 text-ink-muted"><StackSwatch tone="dashed" />{{ row.partLegend }}</span>
                </span>
                <MeterColumns class="self-end" :columns="wegeColumns(row)" :whole="row.maxPerYear" />
              </li>
            </ul>
          </section>
        </TableFrame>
      </ChartFigure>
      <GapNote v-if="wegeUnreadable" class="mt-4 text-sm" :text="wegeUnreadable" />
      <template #credits>
        <SectionCredits :as-of="formatDateDe(WEGE_NUTZUNG.countedOn)" :sources="SOURCES_WEGE" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_WEGE" />
          <template #method>
            <MethodZahlenWege />
          </template>
        </SectionCredits>
      </template>
    </DataSection>
  </div>
</template>
