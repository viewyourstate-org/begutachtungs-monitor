/**
 * The Landtag motions for the Länder lists and a motion's page
 * (19.12.2026, `docs/research/umsetzungsplan-landtag-initiativantraege.md`,
 * section 0): each Land's reader (`index.ts`) over the one HTTP client, at
 * its site's pace, cached per Land and Landtag period, joined to the laws
 * the motions became (`join.ts`). What the answer says for what the reads
 * came back with is `outcome.ts`.
 *
 * PACE. Every request of every motions reader goes through the fetch it
 * is handed here: the allowlist on every hop (`upstreamHostsOnly`), one
 * motions request per host every `ANTRAG_GAP_MS` at most (`SitePacer`),
 * and after a 403 none to that host for two hours, kept on disk
 * (`pauseFile`). The pace holds for the motions only: the drafts' readers
 * on the same hosts (Oberösterreich's LIS, `www.wien.gv.at`) use no pacer,
 * and the upstream client limits how many requests are in flight per
 * host, not how they are spaced (`upstream/fetch.ts`, `HOST_CONCURRENCY`). Steiermark's
 * PALLAST shares the pacer of its Begutachtungen (`STMK_PACER`, one
 * request every ten seconds), so the two reads never add up to more than
 * the operator asked for. One read per Land at a time (`oneAtATime`): a
 * second period waits for the first, and Oberösterreich's search, whose
 * session breaks once a motion's page is opened, gets a fresh cookie
 * session per read (`COOKIE_LANDS`, `LandSession`).
 *
 * CACHE. A Land's motions per Landtag period of its calendar
 * (`LAND_PERIODS`), each period read whole and kept on its own key, as the
 * reader parsed it, in the derived layer (`cache/base.ts`); a window (a
 * Bund GP, `?landtag=`, a motion's page) is cut from the periods it
 * overlaps (`landAntraegeInWindow`), so every window that touches a period
 * shares one read of it (19.12.2026: until then each window was its own
 * key, re-read every half hour, 70 to 95 requests per refresh per Land,
 * Vorarlberg 72, 50 of them for motions before the window). The running
 * period is fresh `ANTRAG_RUNNING_TTL_S`, three hours, then served stale up
 * to `ANTRAG_RUNNING_STALE_S` while it refreshes; a closed period is
 * settled, a week (`SETTLED_TTL_S`, stale to `SETTLED_STALE_S`). A read
 * that throws is held per period for `FAILURE_HOLD_MS` and asks nothing
 * meanwhile (`failures`). A reader follows the register from its `floor`;
 * a window before it asks nothing and says „Nicht im Monitor".
 *
 * NEVER BLOCKS A PAGE. The list asks for the motions late, on the client
 * (`useDraftList`), and the endpoint waits for each Land at most
 * `ANTRAEGE_BUDGET_MS`: a cold read (Burgenland's some 125 requests at
 * five seconds each) answers `pending` for that Land and goes on filling
 * the cache, as Steiermark's cold drafts do (`stmkDrafts`).
 */
import type { LandAntraegeReason, LandAntragDetail, LandAntragJoin, LandAntraegeListResponse, LandAntraegeSource, LandCode } from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { landAntragMovedTo } from '#shared/utils/landAntraege'
import type { DateWindow } from '#shared/utils/periodCalendar'
import { type UpstreamPolicy, UpstreamHttpError, upstreamText } from '../../upstream/fetch'
import { DERIVED_CACHE } from '../../cache/base'
import { staleWithin } from '../../cache/stale'
import { SETTLED_STALE_S, SETTLED_TTL_S } from '../../cache/ttl'
import { settleWithinBudget, withinBudget } from '../../http/budget'
import { fetchLgblIndex } from '../lgblIndex'
import { isLawEntry, lgblParts, routeOf } from '../landLaws'
import { lawDecidedAt } from '../lgblSearch'
import { pauseFile } from '../pauseFile'
import { LandSession, LandSiteBlockedError, SitePacer } from '../session'
import { landJoins } from '../sources'
import { STMK_ORIGIN, STMK_PACER } from '../steiermark'
import { antragPeriod, antragPeriodsIn, publicAntrag, type AntragFetch, type AntragFetchInit, type AntragPeriod, type AntragPeriodRead, type LandAntragReader } from './common'
import { devStubReaders } from './devStub'
import { LAND_ANTRAG_READERS } from './index'
import { joinMotionsToLaws, type JoinLaw } from './join'
import { FailureHold, pageOutcome, sourceOfOutcome, withJoins } from './outcome'

/** At most one request per host this often (coordinator's pace, 19.12.2026: at least five seconds). */
const ANTRAG_GAP_MS = 5_000
/** No request to a host for this long after it answered 403. */
const ANTRAG_PAUSE_MS = 2 * 60 * 60 * 1000
/** The longest a request waits for its turn. One read per Land at a time, so the queue is the read itself. */
const ANTRAG_MAX_WAIT_MS = 5 * 60 * 1000
/** How long the list waits for one Land's motions. */
const ANTRAEGE_BUDGET_MS = 8_000
/** How long a motion's page waits for its Land's motions: the list's budget, the periods its id may stand in read side by side. */
const PAGE_BUDGET_MS = ANTRAEGE_BUDGET_MS
/** How long the join waits for the Land's drafts (`landJoins`); without them no motion is tied to a draft. */
const JOIN_DRAFTS_BUDGET_MS = 3_000
/**
 * How long a running period's motions are fresh: three hours. Motions move
 * at the pace of the Landtag's sessions, weeks apart; half an hour, the
 * lists' pace, made a full read of a register every half hour
 * (19.12.2026, Vorarlberg 72 requests a refresh).
 */
const ANTRAG_RUNNING_TTL_S = 3 * 60 * 60
/** How long a running period's motions are served stale while they refresh: twice their freshness, a quiet night. */
const ANTRAG_RUNNING_STALE_S = 6 * 60 * 60
/** How long a period's failed read answers with its error and asks nothing. */
const FAILURE_HOLD_MS = 30 * 60 * 1000
/** The Länder whose reader needs the cookies its first page sets, a fresh session per read. */
const COOKIE_LANDS: ReadonlySet<LandCode> = new Set<LandCode>(['ooe'])

const ANTRAG_POLICY: UpstreamPolicy = {
  timeoutMs: 20_000,
  retries: 1,
  backoffMs: () => 5_000,
  accept: 'text/html',
  maxBytes: 8 * 1024 * 1024,
  // Every hop held to the allowlist, as `LAND_POLICY`.
  upstreamHostsOnly: true,
}

/**
 * The readers this process asks: the registry, and in development only
 * the stub `NUXT_DEV_LANDTAG_ANTRAEGE` names (`devStub.ts`), so the list
 * and the page can be looked at before a reader is in. `import.meta.dev`
 * is false in a build, so the stub never ships.
 */
function readers(): Partial<Record<LandCode, LandAntragReader>> {
  if (!import.meta.dev) return LAND_ANTRAG_READERS
  return { ...LAND_ANTRAG_READERS, ...devStubReaders(process.env.NUXT_DEV_LANDTAG_ANTRAEGE) }
}

const pacers = new Map<string, SitePacer>()
/** One pacer per host, for every reader in the process; PALLAST's is Steiermark's own. */
function pacerFor(host: string): SitePacer {
  if (host === new URL(STMK_ORIGIN).host) return STMK_PACER
  let p = pacers.get(host)
  if (!p) {
    p = new SitePacer(ANTRAG_GAP_MS, ANTRAG_PAUSE_MS, ANTRAG_MAX_WAIT_MS, pauseFile(`landtag-${host.replace(/[^a-z0-9.-]/gi, '_')}`))
    pacers.set(host, p)
  }
  return p
}

/** A form to send: `form`, or a string body read as one. */
function formOf(init: AntragFetchInit | undefined): URLSearchParams | undefined {
  return init?.form ?? (typeof init?.body === 'string' ? new URLSearchParams(init.body) : undefined)
}

/** The policy of one request: GET, or POST with a form (Burgenland's page turn) or a JSON body (PALLAST). */
function policyOf(init: AntragFetchInit | undefined): UpstreamPolicy {
  const p: UpstreamPolicy = { ...ANTRAG_POLICY, ...(init?.accept ? { accept: init.accept } : {}) }
  const form = formOf(init)
  if (form) return { ...p, method: 'POST', form }
  if (init?.method !== 'POST' && init?.body === undefined) return p
  return { ...p, method: 'POST', ...(init?.body === undefined ? {} : { body: init.body }) }
}

/** The fetch a reader is handed (`AntragFetch`): paced per host, held to the allowlist. */
const pacedFetch: AntragFetch = {
  async text(url: string, init?: AntragFetchInit): Promise<string> {
    const pacer = pacerFor(new URL(url).host)
    await pacer.turn()
    try {
      return await upstreamText(url, policyOf(init))
    } catch (err) {
      if (err instanceof UpstreamHttpError && err.status === 403) pacer.block()
      throw err
    }
  },
}

/**
 * A fetch that keeps the cookies each answer sets, one `LandSession` per
 * origin, for one read only (Oberösterreich, 19.12.2026): its search needs
 * the JSESSIONID its start page opens, and a session in which a motion's
 * page was opened answers no further search. The session holds every hop
 * to its origin, follows redirects by hand and paces as `pacedFetch`.
 */
function sessionFetch(): AntragFetch {
  const sessions = new Map<string, LandSession>()
  return {
    async text(url: string, init?: AntragFetchInit): Promise<string> {
      const { origin, host } = new URL(url)
      let session = sessions.get(origin)
      if (!session) {
        session = new LandSession(origin, ANTRAG_POLICY, pacerFor(host))
        sessions.set(origin, session)
      }
      const form = formOf(init)
      return (await session.text(url, { ...(form ? { form } : {}), ...(init?.accept ? { headers: { Accept: init.accept } } : {}) })).html
    },
  }
}

/* One read per Land at a time, every period: the last read's promise, which the next one waits for. */
const lastRead = new Map<LandCode, Promise<unknown>>()
function oneAtATime<T>(land: LandCode, read: () => Promise<T>): Promise<T> {
  const next = (lastRead.get(land) ?? Promise.resolve()).catch(() => {}).then(read)
  lastRead.set(land, next.catch(() => {}))
  return next
}

/**
 * A read that failed, per Land and period, held `FAILURE_HOLD_MS`
 * (`FailureHold`): while it holds, the period answers with its error and
 * asks nothing, so a read that throws late is not restarted from its first
 * request by the next visitor. A 403 keeps the pacer's own two hours
 * (`SitePacer`, `LandSiteBlockedError`) and is not held here as well.
 */
const failures = new FailureHold(FAILURE_HOLD_MS, (error) => error instanceof LandSiteBlockedError)

async function readPeriodUncached(land: LandCode, id: number): Promise<AntragPeriodRead> {
  const reader = readers()[land]
  const period = antragPeriod(land, id)
  // Only the periods `antragPeriodsIn` and `pagePeriods` give reach here, so the hold's keys stay bounded.
  if (!reader || !period) throw new Error(`[laender] Anträge ${land}: kein Leser oder keine Periode ${id}`)
  return failures.run(`${land}-${id}`, () => oneAtATime(land, () => reader.read(COOKIE_LANDS.has(land) ? sessionFetch() : pacedFetch, period)))
}

const periodKey = (land: LandCode, id: number) => `${land}-${id}`

/** A Land's running Landtag period, whole: fresh `ANTRAG_RUNNING_TTL_S`, then served stale up to `ANTRAG_RUNNING_STALE_S` while it refreshes. */
const readRunning = defineCachedFunction(readPeriodUncached, { name: 'land-antraege-periode', base: DERIVED_CACHE, getKey: periodKey, ...staleWithin(ANTRAG_RUNNING_TTL_S, ANTRAG_RUNNING_STALE_S) })
/** A closed period, whole: its motions no longer change, held a week (`SETTLED_TTL_S`). */
const readClosed = defineCachedFunction(readPeriodUncached, { name: 'land-antraege-periode-beendet', base: DERIVED_CACHE, getKey: periodKey, ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S) })

function readPeriod(land: LandCode, period: AntragPeriod): Promise<AntragPeriodRead> {
  return period.to === null ? readRunning(land, period.id) : readClosed(land, period.id)
}

/** The Land's laws in RIS as the join needs them; null where the index could not be read (the answer then says so). */
async function joinLawsOf(land: LandCode): Promise<JoinLaw[] | null> {
  let index: Awaited<ReturnType<typeof fetchLgblIndex>>
  try {
    index = await fetchLgblIndex(land)
  } catch (err) {
    console.warn(`[laender] Anträge ${land}: Landesgesetzblatt nicht abrufbar, nichts zugeordnet:`, err instanceof Error ? err.message : err)
    return null
  }
  const out: JoinLaw[] = []
  for (const e of index) {
    if (!isLawEntry(e)) continue
    const parts = lgblParts(e.nr)
    if (parts) out.push({ ...parts, route: routeOf(land, e.meta), decidedAt: lawDecidedAt(e), date: e.datum })
  }
  return out
}

/**
 * The joins of the periods read (`join.ts`), each period joined whole on
 * its own, so the list and a motion's page tie alike whatever their
 * window; null where RIS's laws could not be read. `draftsAnswered` says
 * whether the drafts' join (`landJoins`) came in within its budget.
 */
async function joinsOf(land: LandCode, reader: LandAntragReader, periods: readonly AntragPeriodRead[]): Promise<{ joins: Record<string, LandAntragJoin> | null; draftsAnswered: boolean }> {
  if (!periods.some((p) => p.items.length)) return { joins: {}, draftsAnswered: true }
  const [laws, drafts] = await Promise.all([joinLawsOf(land), withinBudget(landJoins(land), JOIN_DRAFTS_BUDGET_MS)])
  if (laws === null) return { joins: null, draftsAnswered: drafts !== null }
  const joins: Record<string, LandAntragJoin> = {}
  for (const p of periods) Object.assign(joins, joinMotionsToLaws(reader, p.items, laws, drafts?.joins ?? null))
  return { joins, draftsAnswered: drafts !== null }
}

/** One Land's motions in `window`, or why there are none (`outcome.ts`). */
async function readLand(land: LandCode, window: DateWindow): Promise<{ source: LandAntraegeSource; joins: Record<string, LandAntragJoin>; reasons: LandAntraegeReason[] }> {
  const reader = readers()[land]
  if (!reader) return { source: { land, state: 'notFollowed', items: [] }, joins: {}, reasons: [] }
  const { periods, floorFrom } = antragPeriodsIn(land, reader.floor, window)
  const read = periods.length ? await settleWithinBudget(Promise.all(periods.map((p) => readPeriod(land, p))), ANTRAEGE_BUDGET_MS) : null
  if (read?.state === 'failed') console.warn(`[laender] Anträge ${land} nicht abrufbar:`, read.error instanceof Error ? read.error.message : read.error)
  const outcome = sourceOfOutcome(land, window, read, floorFrom)
  if (outcome.source.state !== 'ok') return withJoins(outcome, {}, true)
  const { joins, draftsAnswered } = await joinsOf(land, reader, outcome.periods)
  return withJoins(outcome, joins, draftsAnswered)
}

/** Every Land's motions for a span (`/api/laender/antraege`), each Land on its own: one failing takes only its rows. */
export async function readLandAntraege(gp: string, window: DateWindow, lands: readonly LandCode[] = LAND_CODES): Promise<LandAntraegeListResponse> {
  const read = await Promise.all(lands.map((land) => readLand(land, window)))
  const joins: LandAntraegeListResponse['joins'] = {}
  const reasons: NonNullable<LandAntraegeListResponse['reasons']> = {}
  read.forEach((r, i) => {
    if (Object.keys(r.joins).length) joins[lands[i]!] = r.joins
    if (r.reasons.length) reasons[lands[i]!] = r.reasons
  })
  return { gp, sources: read.map((r) => r.source), joins, ...(Object.keys(reasons).length ? { reasons } : {}) }
}

/**
 * The periods a motion's page looks in: those its id's shape names
 * (`periodsOfId`: Steiermark's, Vorarlberg's, Salzburg's, Niederösterreich's
 * and Burgenland's ids carry the period, Oberösterreich's the year), else
 * every period the reader follows (Wien's `detvid`); never one before the
 * reader's floor or outside the calendar.
 */
function pagePeriods(land: LandCode, reader: LandAntragReader, id: string): AntragPeriod[] {
  const followed = antragPeriodsIn(land, reader.floor, { from: '0000-01-01', to: null }).periods
  const named = reader.periodsOfId?.(id) ?? null
  return named === null ? followed : followed.filter((p) => named.includes(p.id))
}

/**
 * One motion's page, by its id (`pageOutcome`): null where the Land has no
 * reader or none of the periods the id may stand in holds it (404); a 503
 * where such a period's read is still on its way or failed without an
 * answer, a 502 where its register answered and could not be read.
 */
export async function readLandAntragPage(land: LandCode, id: string): Promise<LandAntragDetail | null> {
  const reader = readers()[land]
  if (!reader) return null
  const periods = pagePeriods(land, reader, id)
  const reads = await Promise.all(periods.map((p) => settleWithinBudget(readPeriod(land, p), PAGE_BUDGET_MS)))
  const outcome = pageOutcome(id, reads)
  if ('status' in outcome) {
    if (outcome.status === 404) return null
    if (outcome.status === 502) throw createError({ statusCode: 502, statusMessage: 'Anträge des Landtags nicht lesbar' })
    throw createError({ statusCode: 503, statusMessage: 'Anträge des Landtags gerade nicht abrufbar' })
  }
  // Joined among the whole period's motions, as the list joins them: a key ties a law only to the one motion that carries it.
  const { joins } = await joinsOf(land, reader, [outcome.period])
  const join = joins?.[outcome.found.id] ?? null
  return { antrag: publicAntrag(outcome.found), join, movedTo: landAntragMovedTo(land, join), ...(joins === null ? { joinsUnread: true as const } : {}) }
}
