/**
 * The Länder the monitor reads, and how one request reads them (22.10.2026).
 *
 * Each Land is read on its own and fails on its own: one Land's relaunch
 * takes that Land's rows away and says so (`LandSourceState`), never the
 * others' and never the Bund's.
 *
 * Layers as `cache/base.ts` prescribes: the PAGES are the fetched payload
 * and are cached; the parses are not, they run per request and cost
 * milliseconds — all but one, Salzburg's register, whose grouping is held
 * for the version of the page it was made from (`registerDrafts`). A failed
 * fetch throws and is therefore not cached — the next request asks again.
 */
import { createHash } from 'node:crypto'
import type {
  LandCode,
  LandConsultation,
  LandDraftDetail,
  LandDraftKind,
  LandEntryWithoutNumber,
  LandSourceState,
  LandUnreadEntry,
  LaenderResponse,
  LandStatement,
} from '#shared/types'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_DRAFTS_MISSING, LAND_LAW_DRAFTS_CLOSED, stageLgbl } from '#shared/utils/laender'
import { landDraftDate, landDraftInWindow } from '#shared/utils/draftOrder'
import { todayIso } from '#shared/utils/format'
import { landsNotWhole } from '#shared/utils/landUnreadEntries'
import { isLandDraftClosed, TIROL_VO_NUMBER_RE } from '#shared/utils/pageNumbers'
import { readDeadlineOf, type UpstreamPolicy, UpstreamHttpError, upstreamText } from '../upstream/fetch'
import { mapWithConcurrency } from '../pool'
import { DERIVED_CACHE } from '../cache/base'
import { DAY_SCALE_TTL_S, DAY_STALE_S, DERIVED_ANALYSIS_TTL_S, LIST_STALE_S, SETTLED_STALE_S, SETTLED_TTL_S, UPSTREAM_LIST_TTL_S } from '../cache/ttl'
import { storageKeyOf } from '../cache/key'
import { isWaitingForFresh, staleWithin } from '../cache/stale'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { withinBudget } from '../http/budget'
import {
  SALZBURG_FILING_EMAIL,
  SALZBURG_LISTS,
  SALZBURG_REGISTERS,
  documentNumber,
  parseSalzburgList,
  parseSalzburgRegister,
  parseSalzburgStatements,
  salzburgDrafts,
  salzburgStatementsUrl,
} from './salzburg'
import { WIEN_LIST, WIEN_NUMBER_RE, WIEN_STATEMENTS, parseWienList, parseWienStatements } from './wien'
import {
  OOE_GESETZE,
  OOE_GESETZE_ARCHIV,
  OOE_GESETZ_ID_RE,
  ooeDetailUrl,
  ooeFormUrl,
  parseOoeDetail,
  parseOoeGesetze,
  ooeLandtagOf,
  ooeStageOf,
} from './oberoesterreich'
import {
  OOE_VERORDNUNGEN,
  OOE_VERORDNUNGEN_ARCHIV,
  OOE_VERORDNUNG_ID_RE,
  ooeVerordnungDrafts,
  parseOoeArchivYear,
  parseOoeArchivYears,
  parseOoeVerordnungen,
  type OoeVerordnungEntry,
} from './ooeVerordnungen'
import {
  KTN_CURRENT,
  KTN_FILING_EMAIL,
  KTN_FIRST_YEAR,
  KTN_NUMBER_RE,
  KTN_VO_LIST,
  ktnArchiveUrl,
  ktnBeschluesseUrl,
  ktnChainOf,
  ktnNextStuecke,
  ktnPartsOfNumber,
  ktnVoDeadline,
  ktnVoDetailUrl,
  ktnVoLetter,
  ktnLandtagLetter,
  ktnVorlagenUrl,
  parseKtnBeschluesse,
  parseKtnVoDetail,
  parseKtnVoList,
  parseKtnList,
  parseKtnStatements,
  parseKtnVorlagen,
  type KtnEntry,
} from './kaernten'
import { TIROL_LIST, TIROL_NUMBER_RE, TIROL_VO_PAGE, parseTirolList, parseTirolVoSearch, tirolFilingEmail, tirolLandtagPage, tirolVoOf, tirolVoSearchUrl, type TirolVoDraft } from './tirol'
import { BGLD_CURRENT, BGLD_FILING_EMAIL, BGLD_FIRST_YEAR, BGLD_NUMBER_RE, BGLD_ORIGIN, bgldArchiveUrl, bgldNextPage, bgldUnidYear, parseBgldPage, type BgldEntry } from './burgenland'
import { bgldStands, type BgldStand } from './bgldKundmachung'
import { NOE_FILING_EMAIL, NOE_LIST, NOE_NUMBER_RE, NOE_RETENTION, noeDraftUrl, noeStatementsPlace, parseNoeDraftPage, parseNoeList } from './niederoesterreich'
import { STMK_LIST, STMK_NUMBER_RE, STMK_PERIODS, holdStmkAnswer, parseStmkDraft, readStmkSearch, stmkDetailUrl, stmkJson, stmkNumber, stmkPartsOf, stmkRowsOf, stmkSearchBody, stmkSearchUrl, type StmkDraft, type StmkLandtagType, type StmkPeriod } from './steiermark'
import { stmkLandtagFact, stmkPastDrafts } from './stmkPastStore'
import {
  parseStmkBeschluss,
  parseStmkEntwurf,
  parseStmkVorlage,
  stmkBeschlussRowsOf,
  stmkChainOf,
  stmkEntwurfKey,
  stmkLandtagIndexOf,
  stmkLandtagRowsOf,
  stmkListStages,
  stmkSkipsRead,
  stmkStageOn,
  stmkVorlageFinds,
  stmkVorlageOf,
  type StmkChain,
  type StmkIndexRead,
  type StmkLandtagMatch,
  type StmkLandtagReads,
} from './stmkLandtag'
import { VBG_FORM, VBG_LIST, VBG_NUMBER_RE, VBG_RETENTION, VBG_STATEMENTS_GAP, VBG_STATEMENTS_GONE, VBG_STATEMENTS_UNCLEAR, VBG_STATEMENTS_UNREAD, VBG_STATEMENTS_UNREADABLE, isVbgUrl, parseVbgFormUrl, parseVbgList, readVbg } from './vorarlberg'
import { VBG_PROJECTS, parseVbgProject, parseVbgProjects, vbgBegutachtungen, vbgCoversFrom, vbgDraftOf, vbgLawUntold, vbgProcedure, type VbgListed, type VbgProject, type VbgRead } from './vbgVorhaben'
import { LandEntryError, LandNotReadError, LandReadingError, LandSourceError, landSourceStateOf } from './gate'
import { coldReads } from './coldReads'
import { draftKindOfTitle } from './draftKind'
import { LandSession } from './session'
import { pdfPages } from './texts/read'
import { fetchLgblIndex } from './lgblIndex'
import { hasTgu } from './landTguService'
import { resolveKundmachung } from './texts/kundmachung'
import { listVerdictOf, withListVerdicts, withVerdict, type VerdictsRead } from './verdicts'
import { comparisonsOf, type LandDraftRecord } from './texts/stations'
import { lawDecidedAt, lgblSearchDay, matchLgbl, type LgblResult } from './lgblSearch'
import { lgblNrKey, registerCoversFrom } from './landLaws'

const LAND_POLICY: UpstreamPolicy = {
  timeoutMs: 15_000,
  retries: 1,
  backoffMs: () => 2_000,
  accept: 'text/html',
  maxBytes: 4 * 1024 * 1024,
  // Every hop held to the allowlist: a Land's page redirecting to
  // 127.0.0.1 or anywhere else ends the read instead of following it.
  upstreamHostsOnly: true,
}

/*
 * Every key below is a URL, and a URL is never a key as it stands: unstorage
 * cuts a key at its first „?" — Oberösterreich's Landtag pages differ only in
 * `?jahr=…&nummer=…`, and every one of them was served the first one's
 * content (22.10.2026). `storageKeyOf` (`cache/key.ts`) encodes it.
 */

/**
 * One list page, or a draft's page that names no Stellungnahmen, as the Land
 * served it (UTF-8). Served up to three hours old while it refreshes
 * (`LIST_STALE_S`).
 */
export const fetchLandPage = defineCachedFunction(
  async (url: string): Promise<string> =>
    isVbgUrl(url) ? new TextDecoder().decode(await readVbg(url, LAND_POLICY)) : upstreamText(url, LAND_POLICY),
  { name: 'land-list-page', getKey: storageKeyOf, ...staleWithin(UPSTREAM_LIST_TTL_S, LIST_STALE_S) },
)

/**
 * Every page a Land's Stellungnahmen are read from — their own page, or the
 * draft's page that lists them — as the Land served it. `swr: false`, the
 * rule list 142 follows for the Bund: a stale list of Stellungnahmen is a
 * claim the page makes about now (`cache/ttl.ts`, stale limits). It also
 * keeps the order the Landtag pages rely on: a draft's own page is never
 * older than the list's copy of it (`fetchLandRecord`).
 */
const fetchLandStatementsPage = defineCachedFunction(
  (url: string): Promise<string> => upstreamText(url, LAND_POLICY),
  { name: 'land-statements-page', getKey: storageKeyOf, maxAge: UPSTREAM_LIST_TTL_S, swr: false },
)

/**
 * A Land's whole register (Salzburg: every draft since 2004, 1,7 MB and
 * 12,7 s for the Verordnungen on 22.10.2026).
 *
 * Served stale while it refreshes — the first cache here to be, on
 * purpose: a register a few hours old is still correct for every draft it
 * holds, and a draft too new for it comes from the current list. Without
 * SWR the first request after expiry would wait thirteen seconds. Bounded
 * since 12.11.2026 (`staleWithin`, a day): Nitro's plain SWR served it at
 * any age, the failure `ttl.ts` describes.
 */
const REGISTER_POLICY: UpstreamPolicy = { ...LAND_POLICY, timeoutMs: 45_000, maxBytes: 16 * 1024 * 1024 }
export const fetchLandRegister = defineCachedFunction(
  (url: string): Promise<string> => upstreamText(url, REGISTER_POLICY),
  { name: 'land-register-page', getKey: storageKeyOf, ...staleWithin(DAY_SCALE_TTL_S, DAY_STALE_S) },
)

/**
 * One draft's Landtag page, for the LIST only (Oberösterreich, 22.10.2026):
 * what station each of the Land's 91 drafts reached. Held like the register
 * — two hours, then served stale up to a day while it refreshes — because
 * the list reads every one of them, and with the page cache's 30 minutes
 * and no SWR every period list after half an hour waited five seconds for 91
 * pages again. The draft's own page reads the same document fresh
 * (`fetchLandStatementsPage`), so the list can trail the page by up to that
 * day and never the other way.
 */
const RECORD_TTL_S = 60 * 60 * 2
export const fetchLandRecord = defineCachedFunction(
  (url: string): Promise<string> => upstreamText(url, LAND_POLICY),
  { name: 'land-record-page', getKey: storageKeyOf, ...staleWithin(RECORD_TTL_S, DAY_STALE_S) },
)

/** How long a LIST waits for what only garnishes it: start dates. */
const GARNISH_BUDGET_MS = 1_500

/**
 * 410 with the Land's reason. The reason travels in the body (`data`), not
 * in the status message: that one is a header, and a header loses every
 * umlaut on the way („verffentlicht", 22.10.2026).
 */
const gone = (reason: string) => createError({ statusCode: 410, statusMessage: 'Gone', data: { reason } })

const unavailable = (land: string) => createError({ statusCode: 503, statusMessage: `${land} gerade nicht abrufbar` })

/**
 * From which Kundmachung on a Land's register holds every law's draft: a
 * day, null for no day, and `coversUnread` where nobody can say, because a page of
 * it did not read. Not the same: the first is the register's limit, the
 * other a failure of the read.
 */
interface LandReach { coversFrom: string | null; coversUnread?: LandUnreadEntry['state'] }

interface LandReader {
  /** The page a reader is sent to when the Land cannot be read. */
  listUrl: string
  /** The list a reader is sent to for the drafts of `all`, where that is another page (Vorarlberg's Gesetzesvorhaben). */
  wholeUrl?: string
  /** Every draft on the Land's current lists, running or not. */
  current: () => Promise<LandConsultation[]>
  /**
   * Every draft the Land still publishes, running and closed — what the
   * lists show for a period (`readLaenderInWindow`). Unlike `current` it
   * waits for a register: a period's list that left out the closed drafts
   * of one Land would claim they do not exist.
   */
  all: () => Promise<LandConsultation[]>
  /**
   * Every draft that may still be running, where that is a cheaper read
   * than `all` — what the lists ask for under „Frist läuft". Without it,
   * that tab reads `all`.
   */
  open?: () => Promise<LandConsultation[]>
  /**
   * The entries the Land's list names without the number a draft is
   * carried under (Tirol, 23.12.2026): no row, a sentence beside the rows
   * (`LandSourceState.withoutNumber`). Read beside every list read, from the
   * same cached page; a Land without it has none.
   */
  withoutNumber?: () => Promise<LandEntryWithoutNumber[]>
  /** The entries behind `all` whose own page did not read, or its archive that did not (`LandSourceState.unreadEntries`); asked beside `all` alone, of the same reads. */
  unreadEntries?: () => Promise<LandUnreadEntry[]>
  /** The Land's own page says what became of every draft (Vorarlberg): none is searched for in the Landesgesetzblatt (`lgblAssigned`). */
  stagesKnown?: true
  /**
   * From which Kundmachung on `all` holds every law's draft, where the
   * Land's list says it better than its drafts' dates
   * (`registerCoversFrom`): Vorarlberg's drops its oldest closed entries by
   * hand.
   */
  reach?: () => Promise<LandReach>
  /** One draft by the Land's number; null when unknown (404). */
  detail: (number: string) => Promise<LandDraftRecord | null>
  /**
   * What the Land's own join adds to a list's rows once the title search is
   * laid on (`readLaenderInWindow`), where the page's stage comes from a
   * join the reader does not run per row (Steiermark's chain index,
   * `stmkListStages`, 17.12.2026). Never a request per row; never more than
   * the page says.
   */
  listStages?: (rows: LandConsultation[]) => Promise<LandConsultation[]>
  /**
   * What the Land's own join adds to a draft's record once the title search
   * is laid on: Steiermark's chain through its Landtag (17.12.2026), read
   * only where a draft's page asks (`readLandDraft` with `chain`), never by
   * the readers that go through every draft — the maps, the calendar file.
   */
  chain?: (record: LandDraftRecord, number: string) => Promise<LandDraftRecord>
}

/**
 * One read for all who ask in the same moment: the promise under `key` while
 * it runs, nothing after it. Who waits for fresh values waits for a rebuild,
 * which a visitor must not, so the two are apart.
 */
function sharedWhileRunning<T>(running: Map<string, Promise<T>>, key: string, read: () => Promise<T>): Promise<T> {
  const of = `${key}:${isWaitingForFresh() ? 'fresh' : 'stale'}`
  const shared = running.get(of) ?? read().finally(() => running.delete(of))
  running.set(of, shared)
  return shared
}

/* ------------------------------------------------------------------ *
 * Salzburg
 * ------------------------------------------------------------------ */

const KINDS = ['gesetz', 'verordnung'] as const

async function salzburgCurrent(): Promise<LandConsultation[]> {
  const lists = await Promise.all(KINDS.map(async (kind) =>
    salzburgDrafts(parseSalzburgList(await fetchLandPage(SALZBURG_LISTS[kind]), SALZBURG_LISTS[kind]), kind)))
  return lists.flat()
}

/**
 * The register's drafts, grouped once per version of the page (23.10.2026).
 * Grouping 2.400 entries (`salzburgDrafts`) takes 125 ms, and every Salzburg
 * request ran it: the draft's page, each of its lazy sections, the
 * homepage's running drafts, the period lists — 0,8 s of blocked event loop
 * per page view, with every cache warm. The parse stays per request in
 * spirit (`cache/base.ts`: a fix to the parser reaches the next request) —
 * this holds the result only for the page it was made from, known by a hash,
 * so the 1,7 MB page is not held twice. The drafts are shared between
 * requests and must not be changed after they leave `salzburgDrafts`; nothing
 * here does.
 */
const registerMemo = new Map<LandDraftKind, { hash: string; drafts: LandConsultation[] }>()
function registerDrafts(kind: LandDraftKind, html: string): LandConsultation[] {
  const hash = createHash('sha1').update(html).digest('base64')
  const hit = registerMemo.get(kind)
  if (hit?.hash === hash) return hit.drafts
  const drafts = salzburgDrafts(parseSalzburgRegister(html, SALZBURG_REGISTERS[kind]), kind)
  registerMemo.set(kind, { hash, drafts })
  return drafts
}

async function salzburgRegister(): Promise<LandConsultation[]> {
  const registers = await Promise.all(KINDS.map(async (kind) => registerDrafts(kind, await fetchLandRegister(SALZBURG_REGISTERS[kind]))))
  return registers.flat()
}

/** The register's start date and documents laid onto a current entry. */
function withRegister(current: LandConsultation, registered: LandConsultation | undefined): LandConsultation {
  if (!registered) return current
  const urls = new Set(current.documents.map((d) => d.url))
  return {
    ...current,
    startedAt: registered.startedAt,
    documents: [...current.documents, ...registered.documents.filter((d) => !urls.has(d.url))],
  }
}

const salzburg: LandReader = {
  listUrl: SALZBURG_LISTS.gesetz,
  current: async () => {
    const [current, register] = await Promise.all([
      salzburgCurrent(),
      withinBudget(salzburgRegister(), GARNISH_BUDGET_MS),
    ])
    const byId = new Map((register ?? []).map((d) => [d.id, d]))
    return current.map((d) => withRegister(d, byId.get(d.id)))
  },
  all: async () => {
    const [current, register] = await Promise.all([salzburgCurrent(), salzburgRegister()])
    const running = new Map(current.map((d) => [d.id, d]))
    const merged = register.map((d) => {
      const live = running.get(d.id)
      return live ? withRegister(live, d) : d
    })
    // A draft newer than the register (it is held for hours) still counts.
    const known = new Set(register.map((d) => d.id))
    return [...merged, ...current.filter((d) => !known.has(d.id))]
  },
  detail: async (number) => {
    const id = `sbg-${number}`
    /* Both sources may fail on their own; the page needs one of them. The
     * current list alone knows the Frist, the register alone a closed draft. */
    const [current, register] = await Promise.all([
      salzburgCurrent().catch(() => null),
      salzburgRegister().catch(() => null),
    ])
    if (!current && !register) throw unavailable('Salzburg')
    /* By its own number, or — for a number the Land filed as a document of
       another draft, an annex once read as a draft of its own
       (`salzburgDrafts`, 23.10.2026) — as that draft, whose page the page
       then sends the reader to. */
    const find = (list: LandConsultation[] | null) =>
      list?.find((d) => d.id === id) ?? list?.find((d) => d.documents.some((doc) => documentNumber(doc.url) === number))
    const running = find(current)
    const registered = running ? register?.find((d) => d.id === running.id) : find(register)
    const draft = running ? withRegister(running, registered) : registered
    if (!draft) {
      // Unknown is a 404 only when BOTH sources answered.
      if (!current || !register) throw unavailable('Salzburg')
      return null
    }
    const statementsUrl = salzburgStatementsUrl(draft.id.slice('sbg-'.length))
    const statements: LandStatement[] | null = await fetchLandStatementsPage(statementsUrl)
      .then((html) => parseSalzburgStatements(html, statementsUrl))
      .catch(() => null)
    return {
      draft: withLandActiveOn([draft])[0]!,
      statements,
      statementsUrl,
      statementsGap: null,
      filing: { kind: 'email', address: SALZBURG_FILING_EMAIL, recipient: null },
      summary: null,
      procedure: null,
      landtag: null,
      retentionNote: null,
      listUrl: SALZBURG_LISTS[draft.kind],
    }
  },
}

/* ------------------------------------------------------------------ *
 * Wien
 * ------------------------------------------------------------------ */

const WIEN_RETENTION = 'Die Stadt Wien veröffentlicht einen Entwurf bis zum Beschluss des Landtags, höchstens ein Jahr lang.'

const wien: LandReader = {
  listUrl: WIEN_LIST,
  current: async () => parseWienList(await fetchLandPage(WIEN_LIST)).map((e) => e.draft),
  // The page is everything Wien still publishes: a year back at most.
  all: async () => parseWienList(await fetchLandPage(WIEN_LIST)).map((e) => e.draft),
  detail: async (number) => {
    const entries = parseWienList(await fetchLandPage(WIEN_LIST))
    const entry = entries.find((e) => e.draft.id === `w-${number}`)
    if (!entry) {
      /* A number Wien no longer lists was a draft once if it lies behind
       * the newest one Wien has numbered: Wien takes its drafts down after
       * a year. Said, as 410. A number beyond that never existed: 404. */
      const newest = entries.map((e) => e.draft.id.slice(2)).sort().at(-1) ?? ''
      if (WIEN_NUMBER_RE.test(number) && number < newest) {
        throw gone(`${WIEN_RETENTION} Diesen Entwurf führt sie nicht mehr.`)
      }
      return null
    }
    const statements: LandStatement[] | null = await fetchLandStatementsPage(WIEN_STATEMENTS)
      .then((html) => parseWienStatements(html, number))
      .catch(() => null)
    return {
      draft: withLandActiveOn([entry.draft])[0]!,
      statements,
      statementsUrl: entry.statementsUrl ?? (statements?.length ? WIEN_STATEMENTS : null),
      statementsGap: null,
      filing: { kind: 'email', address: entry.address, recipient: entry.recipient },
      summary: null,
      procedure: null,
      landtag: null,
      retentionNote: WIEN_RETENTION,
      listUrl: WIEN_LIST,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Oberösterreich
 * ------------------------------------------------------------------ */

const OOE_GESETZE_HEADING = /Begutachtungsentw(?:ü|&uuml;)rfe von Landesgesetzen/
const OOE_ARCHIV_HEADING = /Archiv der Begutachtungsentw/

/**
 * How many Landtag pages one reader of the whole list takes from the cache at
 * once — as many as the host's slots let through (`DEFAULT_HOST_CONCURRENCY`),
 * so a cold list is no slower. One deadline holds for all of them, as when
 * they all began together: with one for each portion, a Landtag that does not
 * answer held the list for 128 seconds instead of 33. All 91 at once, eight
 * readers decoding them together put 89 MB of HTML on the heap in one breath
 * (26.12.2026, 721 pages of 120 KB in the snapshot); live heap at that moment
 * 272 MB, now 199.
 */
const OOE_RECORDS_AT_ONCE = 24

const ooeGesetzeListed = async () => parseOoeGesetze(await fetchLandPage(OOE_GESETZE), OOE_GESETZE_HEADING)
const ooeVerordnungenListed = async () => parseOoeVerordnungen(await fetchLandPage(OOE_VERORDNUNGEN))

async function ooeCurrent(): Promise<LandConsultation[]> {
  const [gesetze, verordnungen] = await Promise.all([ooeGesetzeListed(), ooeVerordnungenListed()])
  return [...gesetze, ...ooeVerordnungDrafts(verordnungen).map((v) => v.draft)]
}

/**
 * A past year of the Verordnungen's archive, parsed and held a week, as
 * Burgenland's (`bgldPastYear`): the page passes its gate before it is kept.
 */
const ooePastYear = defineCachedFunction(
  async (year: number, url: string): Promise<OoeVerordnungEntry[]> => parseOoeArchivYear(await upstreamText(url, LAND_POLICY), year, url),
  { name: 'land-ooe-past-year', base: DERIVED_CACHE, getKey: (_year: number, url: string) => storageKeyOf(url), ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S) },
)

/**
 * The archive of Verordnungsentwürfe, one page after the other: eleven
 * requests cold. The Land moves a draft there months after its Frist (one of
 * November 2024 stands under 2025), so the year just past is read like the
 * running one, hours old.
 *
 * All of them share one deadline, a single read's worst case, as the
 * Landtag's pages do (`withOoeRecords`). Past it the archive counts as not
 * read; the pages still under way go on and fill their caches, so a slow
 * archive is there for the next request.
 */
function ooeVerordnungArchiv(): Promise<OoeVerordnungEntry[]> {
  return sharedWhileRunning(readingOoeArchive, 'alle', readOoeVerordnungArchivInTime)
}

/** The archive being read, one read for all who ask in the same moment: the list and the gap beside it must not differ about it. */
const readingOoeArchive = new Map<string, Promise<OoeVerordnungEntry[]>>()

async function readOoeVerordnungArchivInTime(): Promise<OoeVerordnungEntry[]> {
  let failure: unknown
  const entries = await withinBudget(readOoeVerordnungArchiv().catch((err: unknown) => {
    failure = err
    throw err
  }), readDeadlineOf(LAND_POLICY))
  if (!entries) throw failure ?? new LandSourceError('ooe', 'Archiv der Verordnungen antwortet nicht rechtzeitig')
  return entries
}

async function readOoeVerordnungArchiv(): Promise<OoeVerordnungEntry[]> {
  const today = todayIso()
  const out: OoeVerordnungEntry[] = []
  for (const { year, url } of parseOoeArchivYears(await fetchLandRecord(OOE_VERORDNUNGEN_ARCHIV), today)) {
    out.push(...(year < Number(today.slice(0, 4)) - 1 ? await ooePastYear(year, url) : parseOoeArchivYear(await fetchLandRecord(url), year, url)))
  }
  return out
}

/** One of the two places that hold the Verordnungsentwürfe, null where it could not be read. */
const ooeOrNull = (what: string, read: Promise<OoeVerordnungEntry[]>) => read.catch((err: unknown) => {
  console.warn(`[laender] ooe ${what} nicht abrufbar:`, err instanceof Error ? err.message : err)
  return null
})

/**
 * Each Gesetz's station from its Landtag page (`ooeStageOf`) — at most
 * one page per draft on the Land's lists, 91 on 22.10.2026, cached like
 * every page. A page that fails leaves the station unknown, never the
 * first one. Verordnungen have no Landtag page: the title search finds
 * their Kundmachung (`withLgblSearch`).
 *
 * The same page dates the Begutachtung's start (its first document, as
 * in `current`), taken along since 06.11.2026: until then only a
 * running Gesetz had it, under the garnish budget, and the EU map drew
 * every Upper Austrian lane from its end alone — six of six, while
 * each draft's own page named both days.
 */
async function withOoeRecords(drafts: LandConsultation[]): Promise<LandConsultation[]> {
  const until = Date.now() + readDeadlineOf(LAND_POLICY)
  return mapWithConcurrency(drafts, OOE_RECORDS_AT_ONCE, async (d) => {
    if (d.kind !== 'gesetz') return d
    const left = until - Date.now()
    if (left <= 0) return { ...d, stage: 'unknown' as const }
    const read = await withinBudget(fetchLandRecord(d.url).then((html) => parseOoeDetail(html, d.url)), left)
    return { ...d, stage: read ? ooeStageOf(read.procedure) : ('unknown' as const), startedAt: read?.startedAt ?? d.startedAt }
  })
}

/** Every Gesetzesentwurf, the running list's before the archive's, with its record. */
async function ooeGesetze(): Promise<LandConsultation[]> {
  const [current, archive] = await Promise.all([
    ooeGesetzeListed(),
    fetchLandPage(OOE_GESETZE_ARCHIV).then((html) => parseOoeGesetze(html, OOE_ARCHIV_HEADING)),
  ])
  const known = new Set(current.map((d) => d.id))
  return withOoeRecords([...current, ...archive.filter((d) => !known.has(d.id))])
}

const oberoesterreich: LandReader = {
  listUrl: OOE_GESETZE,
  current: async () => {
    const items = withLandActiveOn(await ooeCurrent())
    /* The start of a running Gesetz's Begutachtung is its first document's
     * date on the Landtag's page — a garnish here, so under a budget. */
    const started = await withinBudget(Promise.all(items
      .filter((d) => d.active && d.kind === 'gesetz')
      .map(async (d) => [d.id, parseOoeDetail(await fetchLandRecord(d.url), d.url)?.startedAt ?? null] as const)), GARNISH_BUDGET_MS)
    const byId = new Map(started ?? [])
    return items.map((d) => ({ ...d, startedAt: byId.get(d.id) ?? d.startedAt }))
  },
  // The running lists alone: what still runs stands on them, so neither a slow archive nor a failed one touches this tab.
  open: async () => withOoeRecords(withLandActiveOn(await ooeCurrent()).filter((d) => d.active)),
  all: async () => {
    /* Side by side: the Landtag's pages and the Verordnungen's archive, each
     * under a deadline of its own. The archive may fail alone: it holds
     * nothing of the Gesetze, and `unreadEntries` names it. */
    const [gesetze, listed, archived] = await Promise.all([ooeGesetze(), ooeVerordnungenListed(), ooeOrNull('Archiv der Verordnungen', ooeVerordnungArchiv())])
    return [...gesetze, ...ooeVerordnungDrafts([...listed, ...(archived ?? [])]).map((v) => v.draft)]
  },
  unreadEntries: async () => {
    const [archive] = await Promise.allSettled([ooeVerordnungArchiv()])
    if (archive.status === 'fulfilled') return []
    const state = archive.reason instanceof LandEntryError ? 'unreadable' : 'unavailable'
    return [{ title: 'Archiv der Verordnungsentwürfe', url: OOE_VERORDNUNGEN_ARCHIV, state, archiveOf: 'verordnung' }]
  },
  detail: async (number) => {
    const verordnung = OOE_VERORDNUNG_ID_RE.exec(number)
    if (verordnung) {
      /* Either place may fail alone: the page needs the one that holds the
       * draft. The other is still asked, for only both together show a file
       * another draft has taken over (`ooeVerordnungDrafts`); without it the
       * page shows the documents as the Land links them. A listed draft gives
       * the archive no more than an extra's time. */
      const archive = ooeOrNull('Archiv der Verordnungen', ooeVerordnungArchiv())
      const listed = await ooeOrNull('Liste der Verordnungen', ooeVerordnungenListed())
      const isListed = listed?.some((e) => `v${e.linkId}` === number)
      const archived = await (isListed ? withinBudget(archive, GARNISH_BUDGET_MS) : archive)
      const found = ooeVerordnungDrafts([...(listed ?? []), ...(archived ?? [])]).find((v) => v.draft.id === `ooe-${number}`)
      if (!found) {
        // Gone only where both were read and neither has it.
        if (!listed || !archived) throw unavailable('Oberösterreich')
        throw gone('Das Land Oberösterreich führt diesen Verordnungsentwurf weder auf seiner Liste noch in seinem Archiv (mehr).')
      }
      return {
        draft: withLandActiveOn([found.draft])[0]!,
        ...(found.replaced.length ? { documentsReplaced: found.replaced } : {}),
        ...(found.note ? { landNote: found.note } : {}),
        ...(found.revision ? { revision: found.revision } : {}),
        statements: found.statements.length ? found.statements : null,
        statementsUrl: found.statements.length ? found.page : null,
        statementsGap: null,
        // The Verordnungen page names no address: it stands in the draft.
        filing: { kind: 'document' },
        summary: null,
        procedure: null,
        landtag: null,
        retentionNote: null,
        listUrl: found.page,
      }
    }
    const gesetz = OOE_GESETZ_ID_RE.exec(number)
    if (!gesetz) return null
    const [, jahr, nummer] = gesetz
    const url = ooeDetailUrl(jahr!, nummer!)
    /* The Landtag's page holds everything but the Frist; the Frist stands on
     * the current list or, once closed, on the archive. A page whose Frist
     * neither knows is still the draft — it then shows without one. */
    const [detail, listed] = await Promise.all([
      fetchLandStatementsPage(url).then((html) => parseOoeDetail(html, url)),
      Promise.all([
        fetchLandPage(OOE_GESETZE).then((h) => parseOoeGesetze(h, OOE_GESETZE_HEADING)).catch(() => []),
        fetchLandPage(OOE_GESETZE_ARCHIV).then((h) => parseOoeGesetze(h, OOE_ARCHIV_HEADING)).catch(() => []),
      ]).then((lists) => lists.flat().find((d) => d.id === `ooe-${number}`)),
    ])
    if (!detail) {
      // The Land's lists know it, so the Landtag's system is down, not wrong.
      if (listed) throw unavailable('Oberösterreich')
      return null
    }
    const draft: LandConsultation = {
      id: `ooe-${number}`,
      land: 'ooe',
      kind: 'gesetz',
      title: detail.title || listed?.title || '',
      startedAt: detail.startedAt,
      deadline: listed?.deadline ?? null,
      url,
      documents: detail.documents,
      active: false,
      stage: ooeStageOf(detail.procedure),
    }
    return {
      draft: withLandActiveOn([draft])[0]!,
      statements: detail.statements,
      statementsUrl: url,
      statementsGap: null,
      filing: { kind: 'form', url: ooeFormUrl(jahr!, nummer!) },
      summary: detail.summary,
      procedure: detail.procedure,
      landtag: ooeLandtagOf(detail.procedure),
      retentionNote: null,
      listUrl: OOE_GESETZE,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Kärnten
 * ------------------------------------------------------------------ */

/** The years the Land keeps pages for, newest first (`KTN_FIRST_YEAR`). */
function ktnYears(today: string = todayIso()): number[] {
  const now = Number(today.slice(0, 4))
  return Array.from({ length: now - KTN_FIRST_YEAR + 1 }, (_, i) => now - i)
}

/**
 * One of the Land's yearly pages. The current year's may not exist yet in
 * January — that one, and only that one, reads as empty when it fails; an
 * earlier year's failing is Kärnten failing.
 */
async function ktnYearly<T>(url: (year: number) => string, parse: (html: string) => T[]): Promise<T[]> {
  const years = ktnYears()
  const pages = await Promise.all(years.map((year, i) =>
    fetchLandRecord(url(year)).then(parse, (err: unknown) => {
      if (i === 0) return []
      throw err
    })))
  return pages.flat()
}

async function ktnCurrent(): Promise<KtnEntry[]> {
  return parseKtnList(await fetchLandPage(KTN_CURRENT), { requireFrist: true })
}

/**
 * Every draft the Land keeps, with its chain (`ktnChainOf`). A draft on
 * both the running list and an archive (closed this week) is one draft: the
 * archive's, with the running list's Frist.
 */
async function ktnAll(): Promise<{ entry: KtnEntry; draft: LandConsultation; chain: ReturnType<typeof ktnChainOf> }[]> {
  const [current, archive, vorlagen, beschluesse, index] = await Promise.all([
    ktnCurrent(),
    ktnYearly(ktnArchiveUrl, (h) => parseKtnList(h, { requireFrist: false })),
    ktnYearly(ktnVorlagenUrl, parseKtnVorlagen),
    ktnYearly(ktnBeschluesseUrl, parseKtnBeschluesse),
    fetchLgblIndex('ktn').catch(() => null),
  ])
  const running = new Map(current.map((e) => [e.draft.id, e]))
  const archived = new Set(archive.map((e) => e.draft.id))
  const entries = [
    ...archive.map((e) => {
      const live = running.get(e.draft.id)
      // On both: closed this week — unless the running list still holds it without a Frist (`listedRunning`).
      return live ? { ...e, draft: { ...e.draft, deadline: live.draft.deadline, ...(live.draft.listedRunning ? { listedRunning: true as const } : {}) } } : e
    }),
    ...current.filter((e) => !archived.has(e.draft.id)),
  ].filter((e, i, all) => all.findIndex((o) => o.draft.id === e.draft.id) === i)
  const numbers = entries.map((e) => e.draft.id.slice('ktn-'.length))
  const next = ktnNextStuecke(numbers)
  return Promise.all(entries.map(async (entry, i) => {
    const number = numbers[i]!
    /* The Landtag's own Begutachtung (`runBy`): a Selbständiger Antrag has
     * no Vorlage, and its Akt's Stücke are the Land's — a join could only
     * hand it someone else's. Placed by the day the committee decided it,
     * read off the letter; a letter without text leaves it undated. */
    if (entry.draft.runBy === 'landtag') {
      const letter = await ktnLandtagLetterOf(entry.draft.url).catch(() => null)
      const draft: LandConsultation = { ...entry.draft, ...(letter?.decidedAt ? { placedAt: letter.decidedAt } : {}) }
      return { entry, draft, chain: KTN_NO_CHAIN }
    }
    const chain = ktnChainOf({ ...ktnPartsOfNumber(number), nextStueck: next.get(number)!, title: entry.draft.title }, vorlagen, beschluesse, index)
    // Without the Landesgesetzblatt a decided draft may well be kundgemacht: unknown, not „im Landtag".
    const stage = !index && chain.stage?.station === 'parlament' ? ('unknown' as const) : chain.stage
    const rv = chain.procedure.find((s) => s.station === 'rv')
    // A draft whose Akt shows nothing after the Begutachtung is not followed — its pages may simply not record it.
    const draft: LandConsultation = {
      ...entry.draft,
      ...(stage ? { stage } : {}),
      ...(!entry.draft.startedAt && !entry.draft.deadline && rv?.date ? { placedAt: rv.date } : {}),
    }
    return { entry, draft, chain }
  }))
}

const KTN_NO_CHAIN: ReturnType<typeof ktnChainOf> = { procedure: [], stage: null, landtag: null, documents: [] }

/** The Landtag president's letter, for the day its committee decided the Begutachtung (`ktnLandtagLetter`). A day, as the Verordnungen' letters. */
const ktnLandtagLetterOf = defineCachedFunction(
  async (url: string) => ktnLandtagLetter((await pdfPages(url)).join('\n')),
  { name: 'ktn-landtag-letter', base: DERIVED_CACHE, getKey: storageKeyOf, ...staleWithin(DERIVED_ANALYSIS_TTL_S, SETTLED_STALE_S) },
)

/**
 * A Verordnung's cover letter as the draft needs it: its date and the span
 * of its Frist (`ktnVoLetter`). Held a day in the derived layer — a letter
 * does not change, the reader may.
 */
const ktnVoLetterOf = defineCachedFunction(
  async (url: string) => ktnVoLetter((await pdfPages(url)).join('\n')),
  { name: 'ktn-vo-letter', base: DERIVED_CACHE, getKey: storageKeyOf, ...staleWithin(DERIVED_ANALYSIS_TTL_S, SETTLED_STALE_S) },
)

/** Every Verordnung draft on the Land's tiles, with the Frist its page or its letter sets (`kaernten.ts`, „Verordnungen"). */
async function ktnVerordnungen(): Promise<{ draft: LandConsultation; email: string | null }[]> {
  const tiles = parseKtnVoList(await fetchLandRecord(KTN_VO_LIST))
  const read = await Promise.all(tiles.map(async ({ detail }) => {
    const url = ktnVoDetailUrl(detail)
    const vo = parseKtnVoDetail(await fetchLandRecord(url))
    if (!vo) return null
    // A letter that cannot be read leaves the draft without its date, not without the draft.
    const letter = vo.letterUrl ? await ktnVoLetterOf(vo.letterUrl).catch(() => null) : null
    const reckoned = vo.deadline ? null : letter ? ktnVoDeadline(letter) : null
    const draft: LandConsultation = {
      id: `ktn-v${detail}`,
      land: 'ktn',
      kind: 'verordnung',
      title: vo.title,
      // The cover letter's date is the day the Land sent the draft out.
      startedAt: letter?.date ?? null,
      deadline: vo.deadline ?? reckoned,
      ...(reckoned && letter?.date && letter.weeks ? { deadlineFrom: { letterDate: letter.date, weeks: letter.weeks } } : {}),
      url,
      documents: vo.documents,
      active: false,
    }
    return { draft, email: vo.email }
  }))
  return read.filter((r): r is NonNullable<typeof r> => r !== null)
}

const kaernten: LandReader = {
  listUrl: KTN_CURRENT,
  /* The Verordnungen as a garnish under a budget: cold, their letters are
   * eighteen PDFs, and the running Gesetze must not wait for them. */
  current: async () => {
    const [gesetze, verordnungen] = await Promise.all([ktnCurrent(), withinBudget(ktnVerordnungen(), GARNISH_BUDGET_MS * 2)])
    return [...gesetze.map((e) => e.draft), ...(verordnungen ?? []).map((v) => v.draft)]
  },
  all: async () => {
    const [gesetze, verordnungen] = await Promise.all([ktnAll(), ktnVerordnungen()])
    return [...gesetze.map((k) => k.draft), ...verordnungen.map((v) => v.draft)]
  },
  detail: async (number) => {
    if (/^v\d{1,6}$/.test(number)) {
      const found = (await ktnVerordnungen()).find((v) => v.draft.id === `ktn-${number}`)
      if (!found) {
        // A tile still listed is no draft (an information page); one gone from the list was one.
        const listed = parseKtnVoList(await fetchLandRecord(KTN_VO_LIST)).some((t) => `v${t.detail}` === number)
        if (listed) return null
        throw gone('Das Land Kärnten führt diesen Verordnungsentwurf nicht mehr auf seiner Seite.')
      }
      return {
        draft: withLandActiveOn([found.draft])[0]!,
        statements: null,
        statementsUrl: null,
        statementsGap: null,
        // The page names an address where the department gives one; else the letter does.
        filing: found.email ? { kind: 'email', address: found.email, recipient: null } : { kind: 'document' },
        summary: null,
        procedure: null,
        landtag: null,
        retentionNote: null,
        listUrl: KTN_VO_LIST,
      }
    }
    if (!KTN_NUMBER_RE.test(number)) return null
    const found = (await ktnAll()).find((k) => k.draft.id === `ktn-${number}`)
    if (!found) return null
    const { entry, draft, chain } = found
    // The running list publishes no Stellungnahmen; the archive links their page.
    const { statementsUrl } = entry
    const statements: LandStatement[] | null = statementsUrl
      ? await fetchLandStatementsPage(statementsUrl).then((html) => parseKtnStatements(html, statementsUrl)).catch(() => null)
      : []
    return {
      draft: withLandActiveOn([{ ...draft, documents: [...draft.documents, ...chain.documents] }])[0]!,
      statements,
      statementsUrl,
      statementsGap: null,
      filing: { kind: 'email', address: KTN_FILING_EMAIL, recipient: 'Verfassungsdienst' },
      summary: null,
      procedure: chain.procedure.length ? chain.procedure : null,
      landtag: chain.landtag,
      retentionNote: null,
      listUrl: KTN_CURRENT,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Tirol
 * ------------------------------------------------------------------ */

const TIROL_FILING_FALLBACK = 'verfassungsdienst@tirol.gv.at'

/**
 * Tirol's Verordnungsentwürfe from the IFG-Informationsregister
 * (`tirol.ts`, „Verordnungen"): every page of the search, held like a
 * Landtag record. The answer must hold as many datasets as it counts — a
 * short read would make drafts disappear without a word.
 */
const TIROL_VO_MAX_PAGES = 20
/**
 * Every Verordnung in Tirol's Informationsregister. The list reads it as it
 * reads a Landtag page (`fetchLandRecord`, served stale while it refreshes);
 * a draft's page reads it as the page of its Stellungnahmen, which it is
 * (`fetchLandStatementsPage`).
 */
async function tirolVerordnungen(read: (url: string) => Promise<string> = fetchLandRecord): Promise<TirolVoDraft[]> {
  const first = parseTirolVoSearch(JSON.parse(await read(tirolVoSearchUrl(0))))
  const pages = Math.min(Math.ceil(first.count / 50), TIROL_VO_MAX_PAGES)
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, async (_, i) =>
    parseTirolVoSearch(JSON.parse(await read(tirolVoSearchUrl(i + 1)))).results))
  const all = [...first.results, ...rest.flat()]
  if (all.length < first.count) throw new Error(`Tirol: Informationsregister ${all.length} von ${first.count} gelesen`)
  return all.map(tirolVoOf).filter((v): v is TirolVoDraft => v !== null)
}

/** Tirol's list of Gesetzentwürfe: its drafts, and the entries it names without their Landtag number. */
const tirolList = async () => parseTirolList(await fetchLandPage(TIROL_LIST))
/** Whether that list is read (`gesetzentwuerfe-t` in `closedSources.ts`, closed since 26.12.2026); the Verordnungen stand elsewhere and always are. */
const tirolListRead = !LAND_LAW_DRAFTS_CLOSED.includes('t')
/** The drafts that may be running, the list's alone; without it nobody can say what runs, and the Land is „Nicht im Monitor" there. */
const tirolRunning = async () => {
  if (!tirolListRead) throw new LandNotReadError('t')
  return (await tirolList()).drafts
}

const tirol: LandReader = {
  listUrl: TIROL_LIST,
  // Its Verordnungen have no Frist, so none of them is running (`fristUnknown`).
  current: tirolRunning,
  open: tirolRunning,
  withoutNumber: async () => (tirolListRead ? (await tirolList()).withoutNumber : []),
  /* The list is everything the Land still lists — weeks back, no archive.
   * No station from the Landtag's record since 15.12.2026: the Landtag does
   * not let programs read its Landtagsevidenz (`tirol.ts`). Without a stage
   * each entry goes to the title search, as Salzburg's and Wien's do
   * (`withLgblSearch`, `matchLgbl`), which joins a closed draft to its
   * Landesgesetzblatt from RIS. */
  all: async () => {
    const [gesetze, verordnungen] = await Promise.all([tirolListRead ? tirolRunning() : [], tirolVerordnungen()])
    return [...gesetze, ...verordnungen.map((v) => v.draft)]
  },
  detail: async (number) => {
    if (TIROL_VO_NUMBER_RE.test(number)) {
      const found = (await tirolVerordnungen(fetchLandStatementsPage)).find((v) => v.draft.id === `t-${number}`)
      if (!found) return null
      return {
        draft: withLandActiveOn([found.draft])[0]!,
        statements: found.statements,
        statementsUrl: found.draft.url,
        statementsGap: null,
        filing: found.email ? { kind: 'email', address: found.email, recipient: found.recipient } : { kind: 'document' },
        summary: null,
        procedure: null,
        landtag: null,
        retentionNote: null,
        listUrl: TIROL_VO_PAGE,
      }
    }
    if (!TIROL_NUMBER_RE.test(number)) return null
    /* The list's entry alone (15.12.2026): its documents, its Stellungnahmen
     * and its way through the Landtag stand in the Landtagsevidenz, which
     * the Landtag does not let programs read. The page says so in one
     * row (`documentsElsewhere`) and links the draft's page there for the
     * Stellungnahmen (`statementsElsewhere`). A draft the Land no longer
     * lists is not known here any more: a 410 that says why, as for
     * Vorarlberg and Wien. */
    const listHtml = await fetchLandPage(TIROL_LIST)
    const listed = parseTirolList(listHtml).drafts.find((d) => d.id === `t-${number}`)
    if (!listed) throw gone('Auf der Liste des Landes Tirol steht unter dieser Nummer kein Entwurf (mehr), und die Landtagsevidenz lässt der Tiroler Landtag Programme nicht lesen.')
    return {
      draft: withLandActiveOn([listed])[0]!,
      statements: null,
      statementsUrl: null,
      statementsGap: null,
      statementsElsewhere: tirolLandtagPage(listed.url),
      documentsElsewhere: tirolLandtagPage(listed.url),
      filing: { kind: 'email', address: tirolFilingEmail(listHtml) || TIROL_FILING_FALLBACK, recipient: 'Abteilung Verfassungsdienst' },
      summary: null,
      procedure: null,
      landtag: null,
      retentionNote: null,
      listUrl: TIROL_LIST,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Burgenland
 * ------------------------------------------------------------------ */

/** A view has at most six pages a year (30.10.2026); twenty is a different source. */
const BGLD_MAX_PAGES = 20

/**
 * Every page of one of Burgenland's views: the first by GET, each further one
 * by a postback of the view (`bgldNextPage`), in one session. A postback that
 * answers with the page it was sent from would loop; it is refused.
 */
async function readBgldPages(url: string): Promise<string[]> {
  const session = new LandSession(BGLD_ORIGIN, LAND_POLICY)
  let page = await session.text(url)
  const pages = [page.html]
  for (let i = 0; i < BGLD_MAX_PAGES; i++) {
    const next = bgldNextPage(page.html)
    if (!next) return pages
    page = await session.text(new URL(next.action, page.url).href, { form: next.form })
    const titles = (html: string) => [...html.matchAll(/computedField1">([^<]*)/g)].map((m) => m[1]).join('|')
    if (titles(page.html) === titles(pages.at(-1)!)) throw new LandSourceError('bgld', `Blättern ohne neue Seite: ${url}`)
    pages.push(page.html)
  }
  throw new LandSourceError('bgld', `mehr als ${BGLD_MAX_PAGES} Seiten: ${url}`)
}

/**
 * The running list and this year's archive, as the Land served them.
 * `swr: false`: the archive lists each closed draft's Stellungnahmen, and
 * this year's drafts are still collecting them (`fetchLandStatementsPage`).
 */
const fetchBgldPages = defineCachedFunction(readBgldPages, { name: 'land-bgld-pages', getKey: storageKeyOf, maxAge: UPSTREAM_LIST_TTL_S, swr: false })

async function readBgldYear(year: number, kind: LandDraftKind): Promise<BgldEntry[]> {
  const url = bgldArchiveUrl(year, kind)
  return (await readBgldPages(url)).flatMap((html) => parseBgldPage(html, url, kind))
}

const bgldYearKey = (year: number, kind: LandDraftKind) => `${year}-${kind}`

/**
 * A past year of the archive, parsed — held a week, in the derived layer:
 * a closed year does not change, and its pages are 5 MB of HTML over
 * 2007–2026 against the fetched layer's 64 MB, for 0,4 MB of drafts (the
 * trade Salzburg's register makes, `registerDrafts`). The current year is
 * read fresh, as pages (`fetchBgldPages`).
 */
const bgldPastYear = defineCachedFunction(
  readBgldYear,
  // -2 since 26.12.2026: an entry carries the Land's line on what became of it (`BgldEntry.outcome`).
  { name: 'land-bgld-past-year-2', base: DERIVED_CACHE, getKey: bgldYearKey, ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S) },
)

/**
 * The year just past, held six hours: the Land adds the line on what became
 * of a draft months after the Kundmachung, so this year is not closed yet
 * (26.12.2026: 32 of 56 drafts of 2026 still without it, none of 2025; six
 * pages to read).
 */
const bgldLastYear = defineCachedFunction(
  readBgldYear,
  { name: 'land-bgld-last-year', base: DERIVED_CACHE, getKey: bgldYearKey, ...staleWithin(DAY_SCALE_TTL_S, DAY_STALE_S) },
)

async function bgldYear(year: number, kind: LandDraftKind): Promise<BgldEntry[]> {
  const now = Number(todayIso().slice(0, 4))
  if (year < now - 1) return bgldPastYear(year, kind)
  if (year < now) return bgldLastYear(year, kind)
  const url = bgldArchiveUrl(year, kind)
  return (await fetchBgldPages(url)).flatMap((html) => parseBgldPage(html, url, kind))
}

async function bgldCurrent(): Promise<BgldEntry[]> {
  return (await fetchBgldPages(BGLD_CURRENT)).flatMap((html) => parseBgldPage(html, BGLD_CURRENT))
}

/**
 * The archive's years, newest first, each kind — two views at a time, each
 * a session of the Land's one Domino server: a cold read is some 130 pages
 * (half a minute), and the past years are then held a week (`bgldPastYear`).
 */
async function bgldArchive(years: readonly number[]): Promise<BgldEntry[]> {
  const views = years.flatMap((year) => KINDS.map((kind) => [year, kind] as const))
  return (await mapWithConcurrency(views, 2, ([year, kind]) => bgldYear(year, kind))).flat()
}

function bgldYears(): number[] {
  const now = Number(todayIso().slice(0, 4))
  return Array.from({ length: now - BGLD_FIRST_YEAR + 1 }, (_, i) => now - i)
}

/** Running first: a draft whose Frist ended today may stand on both. */
function bgldMerged(...lists: BgldEntry[][]): BgldEntry[] {
  const seen = new Set<string>()
  return lists.flat().filter((e) => !seen.has(e.draft.id) && !!seen.add(e.draft.id))
}

/** The Land's lines under these entries, as a key: a line the Land adds or corrects is another answer at once. */
function bgldLinesKey(entries: readonly BgldEntry[]): string {
  return storageKeyOf(entries.flatMap(({ draft, outcome: o }) => (o ? [`${draft.id} ${o === 'unread' ? o : `${o.organ} ${o.decidedAt} ${o.nr}`}`] : [])).join('\n'))
}

/**
 * What became of the entries that carry the Land's line, held against RIS
 * (`bgldStands`, 26.12.2026): the whole archive for the lists, one entry for
 * its page, with the same answer. 0.1 s over the archive, from the index
 * alone, so half an hour and never stale. Null where RIS's index could not
 * be read: the drafts then say so (`bgldDraft`).
 */
const bgldStandsHeld = defineCachedFunction(
  async (entries: BgldEntry[]): Promise<Record<string, BgldStand>> => bgldStands(entries, await fetchLgblIndex('bgld'), todayIso()),
  { name: 'land-bgld-stands', base: DERIVED_CACHE, getKey: bgldLinesKey, maxAge: UPSTREAM_LIST_TTL_S, swr: false },
)

const bgldStandsOf = (entries: BgldEntry[]) => bgldStandsHeld(entries).catch((err: unknown) => {
  console.warn('[laender] Kundmachungen bgld nicht abrufbar:', err instanceof Error ? err.message : err)
  return null
})

/**
 * An entry's draft with its stage. No line: left to the title search
 * (`withLgblSearch`), for the Land adds the line months after the
 * Kundmachung. A line without RIS's answer is a record that could not be
 * read (`unknown`), never „no Kundmachung".
 */
function bgldDraft(entry: BgldEntry, stands: Record<string, BgldStand> | null): LandConsultation {
  if (!entry.outcome) return entry.draft
  return { ...entry.draft, stage: stands?.[entry.draft.id]?.stage ?? 'unknown' }
}

const burgenland: LandReader = {
  listUrl: BGLD_CURRENT,
  current: async () => (await bgldCurrent()).map((e) => e.draft),
  all: async () => {
    const entries = bgldMerged(...await Promise.all([bgldCurrent(), bgldArchive(bgldYears())]))
    const stands = await bgldStandsOf(entries)
    return entries.map((e) => bgldDraft(e, stands))
  },
  detail: async (number) => {
    if (!BGLD_NUMBER_RE.test(number)) return null
    const id = `bgld-${number}`
    /* The running list first; then the archive's year the draft's document
     * id names (`bgldUnidYear`) and its neighbours — the Land files a draft
     * by the year it was published, which can be the year after; only then
     * the whole archive. */
    const find = (entries: BgldEntry[]) => entries.find((e) => e.draft.id === id)
    let entry = find(await bgldCurrent())
    const hinted = bgldUnidYear(number)
    const years = bgldYears()
    if (!entry && hinted) entry = find(await bgldArchive([hinted + 1, hinted, hinted - 1].filter((y) => years.includes(y))))
    if (!entry) entry = find(await bgldArchive(years))
    if (!entry) return null
    const stands = entry.outcome ? await bgldStandsOf([entry]) : null
    const stand = stands?.[id]
    const draft = withLandActiveOn([bgldDraft(entry, stands)])[0]!
    return {
      draft,
      // The running list publishes none; the archive lists them under the draft.
      statements: entry.statements,
      statementsUrl: draft.active ? null : draft.url,
      statementsGap: null,
      filing: { kind: 'email', address: BGLD_FILING_EMAIL, recipient: 'Stabsabteilung Verfassung und Recht' },
      summary: null,
      procedure: stand?.procedure ?? null,
      landtag: stand?.landtag ?? null,
      ...(stand?.enacted ? { enacted: stand.enacted } : {}),
      retentionNote: null,
      listUrl: BGLD_CURRENT,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Niederösterreich
 * ------------------------------------------------------------------ */

const noeList = async () => parseNoeList(await fetchLandPage(NOE_LIST))

const niederoesterreich: LandReader = {
  listUrl: NOE_LIST,
  current: noeList,
  // The Land keeps no archive: what runs is all it publishes (`niederoesterreich.ts`).
  all: noeList,
  detail: async (number) => {
    if (!NOE_NUMBER_RE.test(number)) return null
    const url = noeDraftUrl(number)
    const [html, listed] = await Promise.all([
      fetchLandPage(url).catch((err: unknown) => {
        if (err instanceof UpstreamHttpError && err.status === 404) return null
        throw err
      }),
      noeList().then((list) => list.find((d) => d.id === `noe-${number}`), () => undefined),
    ])
    if (html === null) {
      if (listed) throw unavailable('Niederösterreich')
      throw gone(`${NOE_RETENTION} Unter dieser Adresse führt es keinen Entwurf (mehr).`)
    }
    const page = parseNoeDraftPage(html, url)
    if (!page) return null
    const draft: LandConsultation = {
      id: `noe-${number}`,
      land: 'noe',
      kind: listed?.kind ?? draftKindOfTitle(page.title),
      title: page.title,
      startedAt: null,
      deadline: page.deadline,
      url,
      documents: page.documents,
      active: false,
    }
    return {
      draft: withLandActiveOn([draft])[0]!,
      statements: null,
      statementsUrl: null,
      ...noeStatementsPlace(draft.kind),
      filing: { kind: 'email', address: page.email ?? NOE_FILING_EMAIL, recipient: 'Abteilung Landesamtsdirektion/Service' },
      summary: null,
      procedure: null,
      landtag: null,
      retentionNote: NOE_RETENTION,
      listUrl: NOE_LIST,
    }
  },
}

/* ------------------------------------------------------------------ *
 * Steiermark
 * ------------------------------------------------------------------ */

/**
 * PALLAST's web pages sit behind a firewall that blocks a client asking too
 * much too fast, and since 25.11.2026 the monitor at any pace; the REST
 * interface is read instead (07.12.2026, `steiermark.ts`). Every call still
 * goes through one pace (`STMK_PACER`: one every ten seconds, silence after
 * a 403). Every answer is checked before it is cached, so a bad one is not
 * served for hours.
 */
const STMK_TTL_S = 60 * 60 * 6
const STMK_CONCURRENCY = 2
/** How long a request waits for a cold read of a whole period: it goes on in the background and fills the cache. */
const STMK_COLD_BUDGET_MS = 2_000
/** The newest drafts a reader's view of the Land reads (`stmkCurrent`). */
const STMK_NEWEST = 10

/**
 * One draft's answer as it came, once it is shown to answer for its own
 * UUID; parsed per request, so a fix to the parser reaches the next one.
 */
async function readStmkDetail(url: string): Promise<unknown> {
  const answer = await stmkJson(url)
  const ref = url.slice(url.lastIndexOf('/') + 1)
  if (typeof answer !== 'object' || answer === null || (answer as { uuid?: unknown }).uuid !== ref) throw new LandSourceError('stmk', `Antwort zu anderer Begutachtung: ${ref}`)
  return answer
}

/**
 * The current period's search, whole: one call, some 16 KB for 40 drafts
 * (07.12.2026), so it is asked every half hour and a draft filed since
 * shows within that.
 */
const fetchStmkSearch = defineCachedFunction(async () => {
  const answer = await readStmkSearch(STMK_PERIODS[0]!)
  stmkRowsOf(answer)
  return answer
}, { name: 'land-stmk-search', getKey: () => 'current', ...staleWithin(UPSTREAM_LIST_TTL_S, DAY_STALE_S) })

/** A draft as its own page is served; its answer then serves the documents read for that page (`holdStmkAnswer`). `swr: false`: it lists the draft's Stellungnahmen. */
const fetchStmkDetail = defineCachedFunction(async (url: string): Promise<unknown> => {
  const answer = await readStmkDetail(url)
  holdStmkAnswer(url, answer)
  return answer
}, { name: 'land-stmk-detail', getKey: storageKeyOf, maxAge: UPSTREAM_LIST_TTL_S, swr: false })

/** A draft as the lists read it, held for hours. */
const fetchStmkListedDetail = defineCachedFunction(readStmkDetail, { name: 'land-stmk-listed-detail', getKey: storageKeyOf, ...staleWithin(STMK_TTL_S, DAY_STALE_S) })

async function stmkDrafts(refs: readonly string[]): Promise<StmkDraft[]> {
  return mapWithConcurrency(refs, STMK_CONCURRENCY, async (ref) => {
    const parsed = parseStmkDraft(await fetchStmkListedDetail(stmkDetailUrl(ref)), ref)
    if (!parsed) throw new LandSourceError('stmk', `keine Begutachtung: ${ref}`)
    return parsed
  })
}

/**
 * A closed period's drafts, parsed — held a week in the derived layer, as
 * Burgenland's past years (`bgldPastYear`), and on disk, where a restart
 * does not lose them (`stmkPastStore.ts`): nothing in a closed period moves.
 * Read one call at a time, at PALLAST's pace (`STMK_PACER`): the first read
 * ever is some 170 drafts for XVIII. and XVII., a later one the two searches.
 */
const stmkPastPeriod = defineCachedFunction(
  async (key: string): Promise<LandConsultation[]> => {
    const period = STMK_PERIODS.find((p) => p.key === key)!
    const rows = stmkRowsOf(await readStmkSearch(period), period)
    return stmkPastDrafts(rows.map((r) => r.ref), period, async (ref) => {
      const parsed = parseStmkDraft(await stmkJson(stmkDetailUrl(ref, period)), ref, period)
      if (!parsed) throw new LandSourceError('stmk', `${period.gp}: keine Begutachtung: ${ref}`)
      return parsed.draft
    })
  },
  { name: 'land-stmk-past-period', base: DERIVED_CACHE, getKey: (key: string) => key, ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S) },
)

/**
 * Whether PALLAST lists `ref` in its period, asked of the cached searches
 * before the draft itself is fetched: a made-up UUID would otherwise cost
 * a request at PALLAST's pace, and a loop of them queue every reader behind
 * it. Null while the search that would know is still being read.
 */
async function stmkKnows(ref: string, period: StmkPeriod): Promise<boolean | null> {
  if (period.key) {
    const drafts = await withinBudget(stmkPastPeriod(period.key), STMK_COLD_BUDGET_MS)
    if (drafts === null) return null
    const id = `stmk-${stmkNumber(ref, period)}`
    return drafts.some((d) => d.id === id)
  }
  const search = await withinBudget(fetchStmkSearch(), STMK_COLD_BUDGET_MS)
  return search === null ? null : stmkRowsOf(search).some((r) => r.ref === ref)
}

/* The newest ten by the day they were filed, and the whole period when the
 * oldest of them still runs. Where the interface gives no Frist
 * (`datEvaluation`; delivered since 14.12.2026 at the latest), none is known
 * to run, and the ten stand alone. */
async function stmkCurrent(): Promise<LandConsultation[]> {
  const rows = stmkRowsOf(await fetchStmkSearch())
  const first = await stmkDrafts(rows.slice(0, STMK_NEWEST).map((r) => r.ref))
  const oldest = first.at(-1)?.draft.deadline
  const drafts = oldest && oldest >= todayIso() ? await stmkDrafts(rows.map((r) => r.ref)) : first
  return drafts.map((d) => d.draft)
}

/* What became of a draft in the Landtag (17.12.2026, `stmkLandtag.ts`). */

/**
 * A period's Landtag documents of one type — its Regierungsvorlagen or its
 * Beschlüsse — as the search answers, whole: one call per period and type
 * for every draft. Gated before it is kept; parsed per request.
 */
const fetchStmkLandtagSearch = defineCachedFunction(
  async (key: string, type: StmkLandtagType): Promise<unknown> => {
    const period = STMK_PERIODS.find((p) => p.key === key)!
    const answer = await stmkJson(stmkSearchUrl(period), stmkSearchBody(type))
    stmkLandtagRowsOf(answer, type, period)
    return answer
  },
  { name: 'land-stmk-landtag-search', getKey: (key: string, type: StmkLandtagType) => `${key || 'aktuell'}-${type}`, ...staleWithin(STMK_TTL_S, DAY_STALE_S) },
)

/**
 * A Beschluss's answer of the current period, once shown to answer for its
 * own UUID, held for hours as a draft's answer is (`fetchStmkListedDetail`).
 * Parsed per request. A closed period's, and every Vorlage, is read once and
 * kept parsed, without its names; a Beschluss with its vote by Klub (`stmkLandtagFact`).
 */
const fetchStmkLandtagDocument = defineCachedFunction(
  async (url: string): Promise<unknown> => {
    const answer = await stmkJson(url)
    const ref = url.slice(url.lastIndexOf('/') + 1)
    if (typeof answer !== 'object' || answer === null || (answer as { uuid?: unknown }).uuid !== ref) throw new LandSourceError('stmk', `Antwort zu anderem Dokument: ${ref}`)
    return answer
  },
  { name: 'land-stmk-landtag-document', getKey: storageKeyOf, ...staleWithin(STMK_TTL_S, DAY_STALE_S) },
)

/**
 * How the chain's index is read (`stmkLandtagIndexOf`): a closed period's
 * searches and every document from disk, read once (`stmkLandtagFact`);
 * the current period's searches through the caches above — its
 * Begutachtungen the lists' own search and answers —, its Vorlagen from
 * disk for one to two weeks (`stmkCurrentMaxAgeMs`).
 */
const STMK_LANDTAG_READS: StmkLandtagReads = {
  rows: async (period, type) => {
    if (period.key) return stmkLandtagFact(period, `suche-${type}`, async () => stmkLandtagRowsOf(await stmkJson(stmkSearchUrl(period), stmkSearchBody(type)), type, period))
    if (type === 'BEGUTACHTUNGSVERFAHREN') return stmkRowsOf(await fetchStmkSearch()).map((r) => ({ ref: r.ref, ez: null, oz: null, title: r.title }))
    return stmkLandtagRowsOf(await fetchStmkLandtagSearch(period.key, type), type, period)
  },
  entwurf: async (period, ref) => period.key
    ? stmkLandtagFact(period, `entwurf-${ref}`, async () => parseStmkEntwurf(await stmkJson(stmkDetailUrl(ref, period)), ref, period))
    : parseStmkEntwurf(await fetchStmkListedDetail(stmkDetailUrl(ref)), ref, period),
  vorlage: (period, ref) => stmkLandtagFact(period, ref, async () => parseStmkVorlage(await stmkJson(stmkDetailUrl(ref, period)), ref, period)),
}

/** The documents left out of the index (`stmkSkipsRead`), each said once per process rather than at every rebuild. */
const stmkSkippedSaid = new Set<string>()
function stmkSkipRead(err: unknown, read: StmkIndexRead): boolean {
  if (!stmkSkipsRead(err, read)) return false
  const reason = err instanceof Error ? err.message : String(err)
  if (!stmkSkippedSaid.has(reason)) {
    stmkSkippedSaid.add(reason)
    console.warn('[laender] stmk Landtag: Dokument nicht gelesen, Index ohne es:', reason)
  }
  return true
}

/**
 * Every Begutachtung's Geschäftszahl and every law's Vorlage, of all three
 * periods, with every Begutachtung's Vorlage worked out once
 * (`stmkVorlageFinds`) — what the lists and the pages look up, read in the
 * background. Cold, about 500 requests one at a time at PALLAST's pace,
 * some 85 minutes, each fact on disk as it arrives; a fill a block or a
 * restart breaks off goes on at the next call. A single document PALLAST
 * does not serve is left out (`stmkSkipsRead`). No page waits for it
 * (`STMK_CHAIN_BUDGET_MS`); the lists start it too (`all`). Warm, a
 * rebuild every six hours asks for the current period's two searches and
 * whatever is new.
 */
const stmkLandtagIndex = defineCachedFunction(
  async (): Promise<StmkLandtagMatch> => {
    const { entwuerfe, vorlagen } = await stmkLandtagIndexOf(STMK_LANDTAG_READS, STMK_PERIODS, stmkSkipRead)
    return { entwuerfe, vorlagen, finds: stmkVorlageFinds({ entwuerfe, vorlagen }) }
  },
  { name: 'land-stmk-landtag-index', base: DERIVED_CACHE, getKey: () => 'alle', ...staleWithin(STMK_TTL_S, DAY_STALE_S) },
)

/** A period's Beschlüsse: a closed period's from disk, the current's through the cache. */
const stmkBeschlussRows = (period: StmkPeriod) => (period.key
  ? STMK_LANDTAG_READS.rows(period, 'BESCHLUSS')
  : fetchStmkLandtagSearch('', 'BESCHLUSS').then((answer) => stmkLandtagRowsOf(answer, 'BESCHLUSS', period)))
const stmkBeschluss = (period: StmkPeriod, ref: string) => (period.key
  ? stmkLandtagFact(period, ref, async () => parseStmkBeschluss(await stmkJson(stmkDetailUrl(ref, period)), ref, period))
  : fetchStmkLandtagDocument(stmkDetailUrl(ref, period)).then((answer) => parseStmkBeschluss(answer, ref, period)))

/**
 * How long a draft's page waits for its chain: the index (`stmkLandtagIndex`)
 * and then the Beschluss, each a request at PALLAST's pace when cold. A
 * read not in time goes on behind the page; until it is in, the page says
 * which part is „gerade nicht abrufbar".
 */
const STMK_CHAIN_BUDGET_MS = 3_000

/**
 * A draft's chain: its Vorlage as the index found it (`finds`), the
 * Beschluss under the Vorlage's EZ, the Landesgesetzblatt its day dates
 * (`stmkChainOf`). A part not read in time is said as such. A draft filed
 * since the index was built is matched on its own, over the same index.
 */
async function stmkChain(period: StmkPeriod, ref: string): Promise<StmkChain> {
  const index = await withinBudget(stmkLandtagIndex(), STMK_CHAIN_BUDGET_MS)
  if (!index) return stmkChainOf(undefined, undefined, undefined, null, STMK_PERIODS, lawDecidedAt)
  const find = index.finds[stmkEntwurfKey({ period: period.key, ref })] ??
    stmkVorlageOf(parseStmkEntwurf(await fetchStmkDetail(stmkDetailUrl(ref, period)), ref, period), index)
  if (find.state !== 'gefunden') return stmkChainOf(find, undefined, undefined, null, STMK_PERIODS, lawDecidedAt)
  const vp = STMK_PERIODS.find((p) => p.key === find.vorlage.period)!
  const landtag = await withinBudget((async () => {
    const rows = stmkBeschlussRowsOf(find.vorlage, await stmkBeschlussRows(vp))
    if (rows.length !== 1) return { rows, beschluss: undefined, lgbl: null }
    const [beschluss, lgbl] = await Promise.all([stmkBeschluss(vp, rows[0]!.ref), fetchLgblIndex('stmk').catch(() => null)])
    return { rows, beschluss, lgbl }
  })(), STMK_CHAIN_BUDGET_MS)
  return stmkChainOf(find, landtag?.rows, landtag?.beschluss, landtag?.lgbl ?? null, STMK_PERIODS, lawDecidedAt)
}

/** The reads of `all`: the running list's and each closed period's. */
const stmkColdReads = coldReads('stmk', STMK_COLD_BUDGET_MS)

/** How long a list waits for the chain's index: only a warm one is used, a cold one goes on behind the list (`stmkLandtagIndex`). */
const STMK_LIST_INDEX_BUDGET_MS = 200

const steiermark: LandReader = {
  listUrl: STMK_LIST,
  listStages: async (rows) => {
    const index = await withinBudget(stmkLandtagIndex(), STMK_LIST_INDEX_BUDGET_MS)
    if (!index) return rows
    return stmkListStages(rows, index.finds, (id) => {
      const p = stmkPartsOf(id.slice('stmk-'.length))
      return p ? { period: p.period.key, ref: p.ref } : null
    })
  },
  current: stmkCurrent,
  /* A closed period runs nothing: „Frist läuft" need not wait for their
   * cold read after a restart, which kept the tab „nicht abrufbar" for
   * minutes (06.11.2026). */
  open: stmkCurrent,
  all: async () => {
    /* A cold read of a period takes minutes at PALLAST's pace — about
     * seven for the current one's 40 drafts, half an hour for the closed
     * ones' 170 — and a draft's page
     * waits for this list (its Kundmachung search). No request waits for it:
     * it goes on in the background, and until it is in, Steiermark is „nicht
     * abrufbar" rather than a list that leaves drafts out without a word.
     * Whether it is still coming or has failed is told apart (`coldReads`). */
    const read = await Promise.all([
      stmkColdReads.within('laufende Periode', fetchStmkSearch().then((search) => stmkDrafts(stmkRowsOf(search).map((r) => r.ref))).then((ds) => ds.map((d) => d.draft))),
      ...STMK_PERIODS.filter((p) => p.key).map((p) => stmkColdReads.within(p.gp, stmkPastPeriod(p.key))),
    ])
    // The chain's index, filled behind every read of the lists, never waited for (`stmkLandtagIndex`).
    void withinBudget(stmkLandtagIndex(), 0)
    if (read.some((r) => r === null)) throw stmkColdReads.notIn()
    return read.flatMap((r) => r ?? [])
  },
  detail: async (number) => {
    const parts = stmkPartsOf(number)
    if (!parts) return null
    const known = await stmkKnows(parts.ref, parts.period)
    if (known === null) throw new LandSourceError('stmk', 'Liste wird gerade gelesen')
    if (!known) return null
    const answer = await fetchStmkDetail(stmkDetailUrl(parts.ref, parts.period))
    const parsed = parseStmkDraft(answer, parts.ref, parts.period)
    if (!parsed) return null
    const hasLetter = parsed.draft.documents.some((d) => /versendeschreiben/i.test(d.title))
    return {
      draft: withLandActiveOn([parsed.draft])[0]!,
      statements: parsed.statements,
      statementsUrl: parsed.draft.url,
      statementsGap: null,
      ...(parsed.bundles ? { statementBundles: parsed.bundles } : {}),
      // The Landtag's page names no address: the Land's cover letter does.
      filing: { kind: 'document', in: hasLetter ? 'im Versendeschreiben unter den Dokumenten' : 'in den Dokumenten des Landes' },
      summary: null,
      procedure: null,
      landtag: null,
      retentionNote: null,
      listUrl: STMK_LIST,
    }
  },
  /* The Landtag's part, once the Begutachtung is over — a Gesetz only: a
   * Verordnung does not go to the Landtag. Within a budget; a cold read
   * goes on behind the page (`STMK_CHAIN_BUDGET_MS`). Its stage over the
   * title search's by the lists' rule (`stmkStageOn`); its steps either way. */
  chain: async (record, number) => {
    const parts = stmkPartsOf(number)
    if (!parts || record.draft.active || record.draft.kind !== 'gesetz') return record
    const chain = await stmkChain(parts.period, parts.ref)
    return {
      ...record,
      draft: stmkStageOn(record.draft, chain),
      procedure: chain.procedure.length ? chain.procedure : record.procedure,
      landtag: chain.landtag ?? record.landtag,
      ...(chain.gap ? { chainGap: chain.gap } : {}),
    }
  },
}

/* ------------------------------------------------------------------ *
 * Vorarlberg
 * ------------------------------------------------------------------ */

const vbgList = async () => parseVbgList(await fetchLandPage(VBG_LIST))

/** The form behind the Land's form page; that page where it cannot be read
 *  (`parseVbgFormUrl`). A failed fetch costs the door one click, not the draft. */
const vbgFormUrl = async () => {
  try {
    return parseVbgFormUrl(await fetchLandPage(VBG_FORM)) ?? VBG_FORM
  } catch {
    return VBG_FORM
  }
}

/*
 * The pages per Gesetzesvorhaben (26.12.2026, `vbgVorhaben.ts`): one list
 * and, on that day, 35 pages, asked one after the other (`readVbg`). The
 * pages carry the submitters' names, so the page itself is held nowhere,
 * only what the parser gives out (the rule of list 142, `cache/base.ts`).
 */
const readVbgProject = async (entry: Pick<VbgListed, 'title' | 'url'>): Promise<VbgProject> =>
  parseVbgProject(new TextDecoder().decode(await readVbg(entry.url, LAND_POLICY)), entry)

/** A project's page as its draft's page shows it. `swr: false`: it lists the Stellungnahmen, and the Land lets the monitor fetch only a document its page links now (`foundations.md`). */
const fetchVbgProject = defineCachedFunction(readVbgProject, { name: 'land-vbg-project', base: DERIVED_CACHE, getKey: (entry: Pick<VbgListed, 'url'>) => storageKeyOf(entry.url), maxAge: UPSTREAM_LIST_TTL_S, swr: false })

/**
 * Each listed page's last good reading, for a renewal that gets no answer:
 * one 403 ends every read for hours, and the pages behind it would empty the
 * list (36 rows became 11). For a day at most, for the current list's
 * entries alone, and never for a page that answered and did not read.
 */
const vbgLastRead = new Map<string, { at: number; project: VbgProject }>()

/**
 * The same page as the lists read it, without its Stellungnahmen, held for
 * hours. A page that did not answer, or not as the page the reader knows, is
 * an answer too, kept for half an hour: else every read of the list would
 * ask for it again. `swr: false`: a renewal behind the answer would book a
 * turn per page at once, and a draft's page would wait behind all of them.
 */
const fetchVbgListed = defineCachedFunction(
  async (entry: VbgListed): Promise<Gathered<VbgProject | LandUnreadEntry['state']>> => {
    try {
      const project = { ...await readVbgProject(entry), statements: [] }
      vbgLastRead.set(entry.url, { at: Date.now(), project })
      return { value: project, complete: true }
    } catch (err) {
      console.warn('[laender] vbg Gesetzesvorhaben nicht gelesen:', entry.url, err instanceof Error ? err.message : err)
      if (err instanceof LandEntryError) return { value: 'unreadable', complete: false }
      const last = vbgLastRead.get(entry.url)
      return { value: last && Date.now() - last.at < DAY_STALE_S * 1000 ? last.project : 'unavailable', complete: false }
    }
  },
  { name: 'land-vbg-listed', base: DERIVED_CACHE, getKey: (entry: VbgListed) => storageKeyOf(entry.url), maxAge: DAY_SCALE_TTL_S, swr: false, validate: keepIncompleteFor(UPSTREAM_LIST_TTL_S * 1000) },
)

interface VbgArchive { read: VbgRead[]; unread: LandUnreadEntry[] }

/** The whole list with its pages, one after the other; renewed behind the answer, so a visitor waits for it after a start alone. */
const fetchVbgArchive = defineCachedFunction(
  async (): Promise<VbgArchive> => {
    const read: VbgRead[] = []
    const unread: LandUnreadEntry[] = []
    const listed = parseVbgProjects(await fetchLandPage(VBG_PROJECTS))
    const urls = new Set(listed.map((e) => e.url))
    for (const url of vbgLastRead.keys()) if (!urls.has(url)) vbgLastRead.delete(url)
    for (const entry of listed) {
      const { value } = await fetchVbgListed(entry)
      if (typeof value === 'string') unread.push({ title: entry.title, url: entry.url, state: value })
      else read.push({ ...entry, project: value })
    }
    if (!read.length) throw new LandSourceError('vbg', 'keine Seite eines Gesetzesvorhabens gelesen')
    return { read, unread }
  },
  { name: 'land-vbg-archive', base: DERIVED_CACHE, getKey: () => 'alle', ...staleWithin(UPSTREAM_LIST_TTL_S, DAY_STALE_S) },
)

/** How long a visitor waits for the pages. The first read after a start takes about a minute and goes on behind the answer. */
const VBG_COLD_BUDGET_MS = 2_000
const vbgColdReads = coldReads('vbg', VBG_COLD_BUDGET_MS)
/** A request that waits for fresh values (the prewarm, the archive job) waits that read out: 52 s measured (26.12.2026), and well under the 120 s the prewarm gives `/api/dashboard/laender`, whose failure would end the lines after it. */
const VBG_WHOLE_READ_MS = 90_000

/** The projects; while they are being read after a start Vorarlberg's closed drafts are „nicht abrufbar", never fewer without a word (as Steiermark's periods, `coldReads`). */
async function vbgArchive(): Promise<VbgArchive> {
  const archive = await vbgColdReads.settled('Gesetzesvorhaben', fetchVbgArchive(), isWaitingForFresh() ? VBG_WHOLE_READ_MS : VBG_COLD_BUDGET_MS)
  if (archive.state === 'answered') return archive.value
  throw archive.state === 'failed' ? archive.error : vbgColdReads.notIn()
}

/** `null` and a line in the log where the read fails: what depends on it is then said to be open. */
const vbgOr = <T>(what: string, read: Promise<T>): Promise<T | null> => read.catch((err: unknown) => {
  console.warn(`[laender] vbg ${what}:`, err instanceof Error ? err.message : err)
  return null
})
const vbgLgblIndex = () => vbgOr('Landesgesetzblatt im RIS nicht gelesen', fetchLgblIndex('vbg'))
const vbgProjects = ({ read, unread }: VbgArchive) => vbgBegutachtungen(read, unread)

/**
 * The drafts of the page of the running Begutachtungen, by what is unread of
 * the projects (`vbgUnreadKind`). Nothing came of a draft whose Frist runs.
 * One the page still shows after its Frist, and no project has: the Land
 * opened none yet, which only a list read in full can say.
 */
const vbgRunning = async (unread: LandUnreadEntry['state'] | null) => {
  const why: Pick<LandConsultation, 'stageGap'> = unread === null ? { stageGap: 'noPage' } : unread === 'unreadable' ? { stageGap: 'pageUnread' } : {}
  return withLandActiveOn(await vbgList()).map((d): LandConsultation => ({ ...d, ...(d.active ? { stage: null } : { stage: 'unknown', ...why }) }))
}

/** Why the projects' list is not whole: a page without an answer before one in a form the reader does not know; null where every page was read. */
const vbgUnreadKind = ({ unread }: VbgArchive): LandUnreadEntry['state'] | null =>
  unread.some((e) => e.state === 'unavailable') ? 'unavailable' : unread.length ? 'unreadable' : null

const VBG_STATEMENTS_NOT_READ = { unavailable: VBG_STATEMENTS_UNREAD, unreadable: VBG_STATEMENTS_UNREADABLE } as const

const vorarlberg: LandReader = {
  listUrl: VBG_LIST,
  wholeUrl: VBG_PROJECTS,
  stagesKnown: true,
  // Only the drafts whose Frist runs are kept of these, and nothing came of them: no project is read for it.
  current: () => vbgRunning('unavailable'),
  open: () => vbgRunning('unavailable'),
  /* The Land opens a draft's project page some time after its Begutachtung
   * began: two of two running drafts had none on 26.12.2026. */
  all: async () => {
    const [archive, index] = await Promise.all([vbgArchive(), vbgLgblIndex()])
    const running = await vbgRunning(vbgUnreadKind(archive))
    const projects = vbgProjects(archive).map((b) => vbgDraftOf(b, index))
    const known = new Set(projects.map((d) => d.id))
    return [...running.filter((d) => !known.has(d.id)), ...projects]
  },
  unreadEntries: async () => (await vbgArchive()).unread,
  // With a page unread, or one that does not say what became of its draft, a law could be called without a draft whose draft is there.
  reach: async () => {
    const [archive, index] = await Promise.all([vbgArchive(), vbgLgblIndex()])
    const unread = vbgUnreadKind(archive) ?? (archive.read.some((r) => vbgLawUntold(r, index)) ? 'unreadable' as const : null)
    return unread ? { coversFrom: null, coversUnread: unread } : { coversFrom: vbgCoversFrom(archive.read) }
  },
  /* The projects first: the running list is asked only for a draft they do
   * not have, or whose own page does not read now, so its failure takes no
   * closed draft's page down, and theirs no running one's. */
  detail: async (number) => {
    if (!VBG_NUMBER_RE.test(number)) return null
    const rest = async () => ({ filing: { kind: 'form' as const, url: await vbgFormUrl() }, summary: null, retentionNote: VBG_RETENTION })
    const archive = await vbgOr('Gesetzesvorhaben nicht gelesen', vbgArchive())
    const found = archive && vbgProjects(archive).find((b) => b.number === number)
    let unread = archive ? vbgUnreadKind(archive) : 'unavailable'
    if (found) {
      const [project, index] = await Promise.all([
        fetchVbgProject(found.main).catch((err: unknown) => {
          console.warn('[laender] vbg Gesetzesvorhaben nicht gelesen:', found.main.url, err instanceof Error ? err.message : err)
          return err instanceof LandEntryError ? 'unreadable' as const : 'unavailable' as const
        }),
        vbgLgblIndex(),
      ])
      if (typeof project !== 'string') {
        const main = { ...found.main, project }
        const draft = withLandActiveOn([vbgDraftOf({ ...found, main }, index)])[0]!
        const statementsGap = project.statements.length
          ? null
          : project.unknownDocuments ? VBG_STATEMENTS_UNCLEAR : project.deadline ? null : VBG_STATEMENTS_GONE
        return {
          ...await rest(),
          draft,
          statements: statementsGap ? null : project.statements,
          statementsUrl: main.url,
          statementsGap,
          ...(project.unknownDocuments ? { documentsUnread: project.unknownDocuments } : {}),
          ...vbgProcedure(main, draft.stage, index),
          listUrl: VBG_PROJECTS,
        }
      }
      unread = project
    }
    const draft = (await vbgRunning(unread)).find((d) => d.id === `vbg-${number}`)
    if (!draft) {
      if (unread) throw unavailable('Vorarlberg')
      throw gone(`${VBG_RETENTION} Unter dieser Nummer führt es keinen Entwurf (mehr).`)
    }
    return {
      ...await rest(),
      draft,
      statements: null,
      statementsUrl: null,
      statementsGap: unread ? VBG_STATEMENTS_NOT_READ[unread] : VBG_STATEMENTS_GAP,
      procedure: null,
      landtag: null,
      listUrl: VBG_LIST,
    }
  },
}

const READERS: Record<LandCode, LandReader> = {
  bgld: burgenland,
  ktn: kaernten,
  noe: niederoesterreich,
  ooe: oberoesterreich,
  sbg: salzburg,
  stmk: steiermark,
  t: tirol,
  vbg: vorarlberg,
  w: wien,
}

/**
 * The reader of a Land that is read. Whoever asks a Land for its drafts
 * takes the reader from here: for a Land whose drafts are not read
 * (`LAND_DRAFTS_CLOSED`) it throws before anything is asked. `READERS`
 * itself is for the address of the Land's list alone.
 */
function readerOf(land: LandCode): LandReader {
  if (LAND_DRAFTS_CLOSED.includes(land)) throw new LandNotReadError(land)
  return READERS[land]
}

/* ------------------------------------------------------------------ *
 * The Kundmachung, searched where the Land records none
 * ------------------------------------------------------------------ */

/** What the search found, by draft; not complete where drafts of the Land were not read, and so not searched for. */
type LgblAssignment = Gathered<Record<string, LgblResult>>

/** How long a search stands that lacks a kind of drafts, its archive not read. */
const INCOMPLETE_ASSIGNMENT_MS = 5 * 60 * 1000

/**
 * One Land's drafts against its Landesgesetzblatt, all at once and held like
 * the index it reads: the list and the draft page read the same answer,
 * and a page view does not redo two thousand comparisons. Where an archive
 * did not read, none of its kind is searched for: a missing draft can be the
 * one a Landesgesetzblatt belongs to (`settleDoubleClaims`).
 */
const lgblAssignment = defineCachedFunction(
  async (land: LandCode): Promise<LgblAssignment> => {
    const reader = readerOf(land)
    const [drafts, unread, index] = await Promise.all([reader.all(), reader.unreadEntries?.() ?? [], fetchLgblIndex(land)])
    const searched = drafts.filter((d) => !unread.some((e) => e.archiveOf === d.kind))
    return { value: Object.fromEntries(matchLgbl(searched, index, todayIso())), complete: !unread.length }
  },
  // The shape changed on 26.12.2026 (a bare record before), and with it the name.
  { name: 'land-lgbl-assignment-2', base: DERIVED_CACHE, getKey: (land: LandCode) => land, ...staleWithin(DAY_SCALE_TTL_S, DAY_STALE_S, keepIncompleteFor(INCOMPLETE_ASSIGNMENT_MS)) },
)

/** `lgblAssignment`; nothing is searched where the Land's own page says what became of each draft (`stagesKnown`). */
const lgblAssigned = async (land: LandCode): Promise<LgblAssignment> => (readerOf(land).stagesKnown ? { value: {}, complete: true } : lgblAssignment(land))

/** `lgblAssigned`, null where it failed. */
const lgblSearched = (land: LandCode) => lgblAssigned(land).catch((err: unknown) => {
  console.warn(`[laender] LGBl ${land} nicht abrufbar:`, err instanceof Error ? err.message : err)
  return null
})

/**
 * How long a draft's page waits for the search, which reads the Land's
 * whole list: one read's worst case. Then the page says „gerade nicht
 * abrufbar", and the search goes on behind it for the next reader.
 */
const LGBL_SEARCH_BUDGET_MS = readDeadlineOf(LAND_POLICY)

/**
 * The search's answer laid onto each draft: a find becomes its station, a
 * miss says which kind of miss. Where the search failed, or left a draft's
 * kind out, every closed draft it would have covered says so rather than
 * „not followed". The drafts' read and the search run side by side: both can
 * rest on RIS's index (Burgenland), and one that does not answer is then
 * waited for once. The search reads every draft of the Land, its archive with
 * them, so it is waited for only where one of these drafts can have an answer
 * (`lgblSearchDay`).
 */
async function withLgblSearch(read: Promise<LandConsultation[]>, search: Promise<LgblAssignment | null>): Promise<LandConsultation[]> {
  const drafts = await read
  const today = todayIso()
  if (!drafts.some((d) => lgblSearchDay(d, today))) return drafts
  const results = await search
  return drafts.map((d) => {
    if (d.stage !== undefined) return d
    const r = results?.value[d.id]
    if (r?.state === 'gefunden') return { ...d, stage: r.stage }
    if (r) return { ...d, lgblSearch: r.state }
    return !results?.complete && !d.active && lgblSearchDay(d, today) ? { ...d, lgblSearch: 'nicht-abrufbar' as const } : d
  })
}

/**
 * Whether a Frist runs on `day`: the Land's Frist decides, and a draft
 * without one (closed, read from a register) is not running — unless the
 * Land lists it as running (`listedRunning`). Decided per request, never
 * inside a cache (`withRisActiveOn`).
 */
export function withLandActiveOn(items: LandConsultation[], day: string = todayIso()): LandConsultation[] {
  return items.map((item) => ({ ...item, active: item.deadline !== null ? landFristRunsOn(item.deadline, day) : item.listedRunning === true }))
}

/** The entries a Land's list names without a number, with `active` by the drafts' rule (`withLandActiveOn`). */
export function withLandEntriesActiveOn(entries: LandEntryWithoutNumber[], day: string = todayIso()): LandEntryWithoutNumber[] {
  return entries.map((entry) => ({ ...entry, active: landFristRunsOn(entry.deadline, day) }))
}

/** Whether a Land's Frist still runs on `day`: its last day included. */
function landFristRunsOn(deadline: string, day: string): boolean {
  return deadline >= day
}

/**
 * What the readers return: `LaenderResponse` before the API adds each
 * row's `path` (`server/api/laender/index.get.ts`) — the services that read
 * the Länder here need no page path.
 */
export interface LaenderRead {
  items: LandConsultation[]
  sources: LandSourceState[]
  undated?: LaenderResponse['undated']
  /** The decisions laid on the drafts: whoever keeps them keeps this with them (`onCurrentVerdicts`). */
  verdicts?: VerdictsRead
}

interface LandRowsRead {
  rows: LandConsultation[]
  withoutNumber: LandEntryWithoutNumber[]
  unreadEntries: LandUnreadEntry[]
}

/**
 * One Land's rows for a list, and the entries its list names without a
 * number (`LandReader.withoutNumber`), read together: both come from the
 * same cached page, and a failure of either fails the Land. An entry's
 * `active` is decided here, per request, as the rows' is by their caller.
 * `whole`: the rows are read by `all`, whose unread entries stand beside them.
 */
async function readLandRows(land: LandCode, rows: (reader: LandReader) => Promise<LandConsultation[]>, whole: (reader: LandReader) => boolean = () => false): Promise<LandRowsRead> {
  const reader = readerOf(land)
  const [read, withoutNumber, unreadEntries] = await Promise.all([rows(reader), reader.withoutNumber?.() ?? [], whole(reader) ? reader.unreadEntries?.() ?? [] : []])
  return { rows: read, withoutNumber: withLandEntriesActiveOn(withoutNumber), unreadEntries }
}

/** A Land's state after its read: the entries without a number only where it read, and only those of what was asked (`keep`). */
function landSourceOf(land: LandCode, result: PromiseSettledResult<LandRowsRead>, keep: (entry: LandEntryWithoutNumber) => boolean, whole = false): LandSourceState {
  const state = landSourceStateOf(result)
  if (result.status === 'rejected' && state !== 'outOfScope') console.warn(`[laender] ${land} nicht abrufbar:`, result.reason instanceof Error ? result.reason.message : result.reason)
  const withoutNumber = result.status === 'fulfilled' ? result.value.withoutNumber.filter(keep) : []
  const reading = result.status === 'rejected' && result.reason instanceof LandReadingError
  const unreadEntries = result.status === 'fulfilled' ? result.value.unreadEntries : []
  return { land, state, listUrl: (whole && READERS[land].wholeUrl) || READERS[land].listUrl, ...(reading ? { reading: true as const } : {}), ...(withoutNumber.length ? { withoutNumber } : {}), ...(unreadEntries.length ? { unreadEntries } : {}) }
}

/**
 * Every Land, one that is not read by its state alone. Only RUNNING Begutachtungen leave here:
 * Wien and Oberösterreich keep expired entries on their lists.
 */
export async function readLaender(): Promise<LaenderRead> {
  const results = await Promise.allSettled(LAND_CODES.map((land) => readLandRows(land, (reader) => reader.current())))
  const items: LandConsultation[] = []
  const sources: LandSourceState[] = LAND_CODES.map((land, i) => {
    const result = results[i]!
    if (result.status === 'fulfilled') items.push(...result.value.rows)
    return landSourceOf(land, result, (entry) => entry.active)
  })
  return {
    items: withLandActiveOn(items).filter((item) => item.active),
    sources,
  }
}

/* The date that places a Land's draft in a period: `landDraftDate`, shared
 * since 18.11.2026 — the list cuts a span of the reader's own by the same
 * day (`rowDay`). */

/**
 * The Länder's drafts for a Bund Gesetzgebungsperiode, used as a TIME
 * WINDOW (22.10.2026): a Land has its own legislative periods, so a draft
 * belongs to GP XXVIII when its Begutachtung began between 24.10.2024 and
 * that period's end, both bounds inclusive. The list's period select states
 * these dates (`gpSpanLabelDe`), so keep the two bounds in step.
 */
export async function readLaenderInWindow(
  window: { from: string; to: string | null },
  status: 'open' | 'closed' | 'all',
  /** The Länder to read; one for a Land's own feed (`feed.xml?quelle=`). */
  lands: readonly LandCode[] = LAND_CODES,
  /** Keep a draft whose Frist still runs, whatever its date (`landDraftInWindow`). */
  keepRunning = false,
): Promise<Required<LaenderRead>> {
  const whole = (reader: LandReader) => status !== 'open' || !reader.open
  const results = await Promise.allSettled(lands.map((land) => readLandRows(land, async (reader) => {
    // Read through `open`, the tab keeps the running drafts alone, and none of them can have a Landesgesetzblatt: no search, which would read `all`.
    const rows = whole(reader)
      ? await withLgblSearch(reader.all().then((drafts) => withLandActiveOn(drafts)), lgblSearched(land))
      : withLandActiveOn(await reader.open!())
    return reader.listStages ? reader.listStages(rows) : rows
  }, whole)))
  /* The tab: a draft without a Frist is neither open nor closed and stands
   * under „Alle" only (`fristUnknown`). */
  const inTab = (d: Pick<LandConsultation, 'active' | 'fristUnknown'>) => status === 'all' || (!d.fristUnknown && (status === 'open') === d.active)
  /* An entry without a number by the drafts' own rules: in the window by its
   * date, in the tab by its Frist. */
  const keep = (entry: LandEntryWithoutNumber) => landDraftInWindow(entry, window, keepRunning) && inTab(entry)
  const items: LandConsultation[] = []
  const sources: LandSourceState[] = lands.map((land, i) => {
    const result = results[i]!
    if (result.status === 'fulfilled') items.push(...result.value.rows)
    return landSourceOf(land, result, keep, whole(READERS[land]))
  })
  const { items: inWindow, verdicts } = await withListVerdicts(
    withLandActiveOn(items).filter((d) => landDraftInWindow(d, window, keepRunning)),
    `${window.from}_${window.to ?? 'laufend'}${keepRunning ? '_mit-offenen' : ''}`,
    landsNotWhole(sources),
  )
  const undated: Partial<Record<LandCode, number>> = {}
  for (const d of items) if (landDraftDate(d) === null) undated[d.land] = (undated[d.land] ?? 0) + 1
  return {
    items: inWindow.filter(inTab),
    sources,
    undated,
    verdicts,
  }
}

/**
 * The Land's other drafts its own record sends into the same Kundmachung —
 * two Begutachtungen of one law, enacted together (2023-16039 and
 * 2024-16064, both LGBl. Nr. 95/2024). The comparison of either says so, or
 * the other's changes read as changes made to this one after its
 * Begutachtung. Only the Land's record counts, never our title search.
 */
export async function draftsSharingKundmachung(land: LandCode, nr: string, exceptId: string): Promise<LandConsultation[]> {
  const all = await readerOf(land).all()
  return all.filter((d) =>
    d.id !== exceptId && d.stage && d.stage !== 'unknown' && d.stage.station === 'bgbl' && d.stage.via !== 'suche' && d.stage.detail === nr)
}

/* Salzburg and Wien number with digits; Oberösterreich with `2026-16124`
 * (Landtag year and number) or `v560198` (a Verordnung's link id); Tirol
 * as Oberösterreich (`2026-722`); Kärnten with its Geschäftszahl,
 * `113253-2025-38` or, before 2022, `1994-6`, and a Verordnung by its
 * tile, `v1631`, and a Begutachtung of its Landtag by the Landtag Zahl,
 * `lt17-2-33`; a Tirol Verordnung by its register id, `v` + 32 hex digits. */
export const LAND_NUMBER_RE = /^(?:\d{1,9}|20\d{2}-\d{1,6}|v\d{1,9}|v[0-9a-f]{32}|\d{1,7}-(?:20\d{2}-)?\d{1,4}|lt\d{1,3}-\d{1,3}-\d{1,4})$/

/**
 * The four Länder read since 30.10.2026 number their own way, each held to
 * its own pattern rather than widening the one above: Burgenland by an
 * attachment's document id (32 hex digits), Niederösterreich by the name of
 * the draft's page (`NOe_KJHG_Aenderung1`), Steiermark by the Landtag's
 * UUID, Vorarlberg by a folder id.
 */
const NUMBER_RE: Partial<Record<LandCode, RegExp>> = { bgld: BGLD_NUMBER_RE, noe: NOE_NUMBER_RE, stmk: STMK_NUMBER_RE, vbg: VBG_NUMBER_RE }

/** Whether `number` can be a draft of `land` at all — the routes answer 404 before reading anything. */
export function isLandNumber(land: LandCode, number: string): boolean {
  return (NUMBER_RE[land] ?? LAND_NUMBER_RE).test(number)
}

/**
 * One draft, as its page reads it: the Land's record, the title search's
 * Kundmachung — decided by text where the Land names none
 * (`resolveKundmachung`, which for Salzburg also brings the Landtag's
 * procedure) — and the comparisons its texts allow (`comparisonsOf`).
 * `chain`: the Land's own join a page asks for (`LandReader.chain`); the
 * readers that go through every draft leave it off. Throws for a Land
 * whose drafts are not read (`LandNotReadError`); a page's route refuses
 * it first (`refuseUnreadDraft`).
 */
export async function readLandDraft(land: LandCode, number: string, opts: { chain?: boolean } = {}): Promise<LandDraftDetail | null> {
  if (isLandDraftClosed(land, number)) throw new LandNotReadError(land)
  const reader = readerOf(land)
  const record = await reader.detail(number)
  if (!record) return null
  // Where the Land's record has the stage, or the Frist still runs, the search has nothing to add and is not asked.
  const draft = lgblSearchDay(record.draft, todayIso())
    ? (await withLgblSearch(Promise.resolve([record.draft]), withinBudget(lgblSearched(land), LGBL_SEARCH_BUDGET_MS)))[0]!
    : record.draft
  let detail: LandDraftRecord = { ...record, draft }
  if (opts.chain && reader.chain) detail = await reader.chain(detail, number)
  const resolved = await resolveKundmachung(land, detail.draft).then((r) => r.value, (err: unknown) => {
    console.warn(`[laender] Kundmachung ${land}/${number}:`, err instanceof Error ? err.message : err)
    return null
  })
  const stage = detail.draft.stage
  // Refuted, the find goes and the page says which one the search had;
  // decided, the stage names the decided Landesgesetzblatt — one rule with
  // the lists (`withVerdict`).
  if (stage && stage !== 'unknown') {
    detail = { ...detail, draft: withVerdict(detail.draft, listVerdictOf(resolved, stage)) }
  }
  if (resolved && resolved !== 'widerlegt' && resolved.landtag && !detail.procedure) {
    detail = { ...detail, procedure: resolved.landtag.procedure, landtag: resolved.landtag.landtag }
  }
  return { ...detail, comparisons: comparisonsOf(land, detail, hasTgu(land, detail.draft.documents)) }
}

type LandJoins = { drafts: LandConsultation[]; joins: Map<string, string> } & LandReach

/**
 * The joins being read (`sharedWhileRunning`, 26.12.2026): a read unpacks
 * the Land's whole register, and the lists of laws and of motions both ask.
 * The answer is shared: read it, never change it.
 */
const joining = new Map<string, Promise<LandJoins>>()

/**
 * Which Landesgesetzblätter a draft of the Land's register is joined to: those the Land's own record names (Oberösterreich,
 * Burgenland, Kärnten's chain) and those the title search found (`lgblAssignment`) —
 * keyed by the LGBl number („57/2026", `lgblNrKey`), valued by the draft. A law here keeps its
 * draft's page; a law not here gets one of its own.
 *
 * The title search's find, not the page's decision about it
 * (`withListVerdicts` is per window and budgeted): a find the page refutes
 * still counts as joined here — the law then has neither row nor statement,
 * the under-claiming side — and one the page moves to another
 * Landesgesetzblatt leaves that one without a join, where Salzburg's
 * Vorlage heading still says „consulted". Throws where the register or the
 * index could not be read: then nothing about joins is known. Null where
 * the Land's Gesetzesentwürfe are not read (`LAND_DRAFTS_MISSING`): nothing is known
 * either, and that is no failure.
 */
export async function landJoins(land: LandCode): Promise<LandJoins | null> {
  if (LAND_DRAFTS_MISSING.includes(land)) return null
  return sharedWhileRunning(joining, land, () => readLandJoins(land))
}

async function readLandJoins(land: LandCode): Promise<LandJoins> {
  // First, and for itself: a reader whose stages rest on the index goes on without it (Burgenland, `bgldStandsOf`), and its joins would be missing in silence.
  await fetchLgblIndex(land)
  const reader = readerOf(land)
  const [drafts, assigned] = await Promise.all([reader.all(), lgblAssigned(land)])
  const joins = new Map<string, string>()
  for (const d of drafts) {
    for (const s of [d.stage, ...(d.furtherLaws ?? []).map((l) => l.stage)]) {
      const lgbl = stageLgbl(s)
      if (lgbl) joins.set(`${lgbl.number}/${lgbl.year}`, d.id)
    }
  }
  for (const [id, r] of Object.entries(assigned.value)) {
    const key = r.state === 'gefunden' && r.stage.detail ? lgblNrKey(r.stage.detail) : null
    if (key && !joins.has(key)) joins.set(key, id)
  }
  return { drafts, joins, ...(reader.reach ? await reader.reach() : { coversFrom: registerCoversFrom(drafts) }) }
}
