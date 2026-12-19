/**
 * The Landtag motions for the Länder lists and a motion's page
 * (19.12.2026, `docs/research/umsetzungsplan-landtag-initiativantraege.md`,
 * section 0): each Land's reader (`index.ts`) over the one HTTP client, at
 * its site's pace, cached per Land and span, joined to the laws the
 * motions became (`join.ts`).
 *
 * PACE. Every request of every reader goes through the fetch it is handed
 * here: the allowlist on every hop (`upstreamHostsOnly`), one request per
 * host every `ANTRAG_GAP_MS` at most (`SitePacer`), and after a 403 none
 * to that host for two hours, kept on disk (`pauseFile`). Steiermark's
 * PALLAST shares the pacer of its Begutachtungen (`STMK_PACER`, one
 * request every ten seconds), so the two reads never add up to more than
 * the operator asked for. One read per Land at a time (`oneAtATime`): a
 * second span waits for the first, and Oberösterreich's search, whose
 * session breaks once a motion's page is opened, gets a fresh cookie
 * session per read (`COOKIE_LANDS`, `LandSession`).
 *
 * CACHE. A Land's motions for a span, as the reader parsed them, in the
 * derived layer (`cache/base.ts`): a span that runs is held like a Land's
 * list page (`fetchLandPage`), half an hour, then served up to three hours
 * stale while it refreshes; a span that ended, whose motions are
 * finished, a week (`SETTLED_TTL_S`). A read that throws is held nowhere.
 *
 * NEVER BLOCKS A PAGE. The list asks for the motions late, on the client
 * (`useDraftList`), and the endpoint waits for each Land at most
 * `ANTRAEGE_BUDGET_MS`: a cold read (Burgenland's some 125 requests at
 * five seconds each) answers „Gerade nicht abrufbar" for that Land and
 * goes on filling the cache, as Steiermark's cold drafts do (`stmkDrafts`).
 */
import type { LandAntrag, LandAntragDetail, LandAntragJoin, LandAntraegeListResponse, LandAntraegeSource, LandCode } from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { landAntraegeInWindow, landAntragMovedTo } from '#shared/utils/landAntraege'
import { landPeriodWindow, landPeriodsOf, type DateWindow } from '#shared/utils/periodCalendar'
import { todayIso } from '#shared/utils/format'
import { type UpstreamPolicy, UpstreamHttpError, upstreamText } from '../../upstream/fetch'
import { DERIVED_CACHE } from '../../cache/base'
import { staleWithin } from '../../cache/stale'
import { LIST_STALE_S, SETTLED_STALE_S, SETTLED_TTL_S, UPSTREAM_LIST_TTL_S } from '../../cache/ttl'
import { withinBudget } from '../../http/budget'
import { landSourceStateOf } from '../gate'
import { fetchLgblIndex } from '../lgblIndex'
import { isLawEntry, lgblParts, routeOf } from '../landLaws'
import { lawDecidedAt } from '../lgblSearch'
import { pauseFile } from '../pauseFile'
import { LandSession, SitePacer } from '../session'
import { landJoins } from '../sources'
import { STMK_ORIGIN, STMK_PACER } from '../steiermark'
import { type AntragFetch, type AntragFetchInit, type LandAntragReader, LandAntragNotFollowedError } from './common'
import { devStubReaders } from './devStub'
import { LAND_ANTRAG_READERS } from './index'
import { joinMotionsToLaws, type JoinLaw } from './join'

/** At most one request per host this often (coordinator's pace, 19.12.2026: at least five seconds). */
const ANTRAG_GAP_MS = 5_000
/** No request to a host for this long after it answered 403. */
const ANTRAG_PAUSE_MS = 2 * 60 * 60 * 1000
/** The longest a request waits for its turn. One read per Land at a time, so the queue is the read itself. */
const ANTRAG_MAX_WAIT_MS = 5 * 60 * 1000
/** How long the list waits for one Land's motions. */
const ANTRAEGE_BUDGET_MS = 8_000
/** How long a motion's page waits for its Land's motions. */
const PAGE_BUDGET_MS = 15_000
/** How long the join waits for the Land's drafts (`landJoins`); without them no motion is tied to a draft. */
const JOIN_DRAFTS_BUDGET_MS = 3_000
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

/* One read per Land at a time, every span: the last read's promise, which the next one waits for. */
const lastRead = new Map<LandCode, Promise<unknown>>()
function oneAtATime<T>(land: LandCode, read: () => Promise<T>): Promise<T> {
  const next = (lastRead.get(land) ?? Promise.resolve()).catch(() => {}).then(read)
  lastRead.set(land, next.catch(() => {}))
  return next
}

async function readMotions(land: LandCode, from: string, to: string): Promise<LandAntrag[]> {
  const reader = readers()[land]
  if (!reader) throw new LandAntragNotFollowedError(land, 'die Anträge in diesem Landtag')
  return oneAtATime(land, () => reader.read(COOKIE_LANDS.has(land) ? sessionFetch() : pacedFetch, { from, to: to || null }))
}

const spanKey = (land: LandCode, from: string, to: string) => `${land}-${from}-${to || 'offen'}`

/** A Land's motions for the Landtag periods a running span overlaps; `to` '' for open-ended. */
const readRunning = defineCachedFunction(readMotions, { name: 'land-antraege', base: DERIVED_CACHE, getKey: spanKey, ...staleWithin(UPSTREAM_LIST_TTL_S, LIST_STALE_S) })
/** The same for a span that ended: its motions are finished, held a week. */
const readEnded = defineCachedFunction(readMotions, { name: 'land-antraege-beendet', base: DERIVED_CACHE, getKey: spanKey, ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S) })

function readCached(land: LandCode, window: DateWindow): Promise<LandAntrag[]> {
  const to = window.to ?? ''
  return to && to < todayIso() ? readEnded(land, window.from, to) : readRunning(land, window.from, to)
}

type Outcome<T> = { state: 'ok'; value: T } | { state: 'failed'; error: unknown } | { state: 'pending' }

/** The read's outcome after at most `ms`, its error kept for its state; the read goes on behind it. */
async function settle<T>(promise: Promise<T>, ms: number): Promise<Outcome<T>> {
  const settled = promise.then((value): Outcome<T> => ({ state: 'ok', value }), (error: unknown): Outcome<T> => ({ state: 'failed', error }))
  return (await withinBudget(settled, ms)) ?? { state: 'pending' }
}

/** The Land's laws in RIS as the join needs them; empty where the index could not be read (then nothing is joined). */
async function joinLawsOf(land: LandCode): Promise<JoinLaw[]> {
  const index = await fetchLgblIndex(land).catch((err: unknown) => {
    console.warn(`[laender] Anträge ${land}: Landesgesetzblatt nicht abrufbar, nichts zugeordnet:`, err instanceof Error ? err.message : err)
    return []
  })
  const out: JoinLaw[] = []
  for (const e of index) {
    if (!isLawEntry(e)) continue
    const parts = lgblParts(e.nr)
    if (parts) out.push({ ...parts, route: routeOf(land, e.meta), decidedAt: lawDecidedAt(e), date: e.datum })
  }
  return out
}

/** The motions' joins to their laws (`join.ts`), by motion id. */
async function joinsOf(land: LandCode, reader: LandAntragReader, motions: readonly LandAntrag[]): Promise<Record<string, LandAntragJoin>> {
  if (!motions.length) return {}
  const [laws, drafts] = await Promise.all([joinLawsOf(land), withinBudget(landJoins(land), JOIN_DRAFTS_BUDGET_MS)])
  return joinMotionsToLaws(reader, motions, laws, drafts?.joins ?? null)
}

/** One Land's motions in `window`, or why there are none. */
async function readLand(land: LandCode, window: DateWindow): Promise<{ source: LandAntraegeSource; joins: Record<string, LandAntragJoin>; reason?: string }> {
  const reader = readers()[land]
  if (!reader) return { source: { land, state: 'notFollowed', items: [] }, joins: {} }
  const read = await settle(readCached(land, window), ANTRAEGE_BUDGET_MS)
  if (read.state === 'pending') return { source: { land, state: 'unavailable', items: [] }, joins: {} }
  if (read.state === 'failed') {
    // A span the reader does not follow: „Nicht im Monitor", with its reason.
    if (read.error instanceof LandAntragNotFollowedError) return { source: { land, state: 'notFollowed', items: [] }, joins: {}, reason: read.error.reason }
    console.warn(`[laender] Anträge ${land} nicht abrufbar:`, read.error instanceof Error ? read.error.message : read.error)
    return { source: { land, state: landSourceStateOf({ status: 'rejected', reason: read.error }) === 'unreadable' ? 'unreadable' : 'unavailable', items: [] }, joins: {} }
  }
  const items = landAntraegeInWindow(read.value, window)
  return { source: { land, state: 'ok', items }, joins: await joinsOf(land, reader, items) }
}

/** Every Land's motions for a span (`/api/laender/antraege`), each Land on its own: one failing takes only its rows. */
export async function readLandAntraege(gp: string, window: DateWindow, lands: readonly LandCode[] = LAND_CODES): Promise<LandAntraegeListResponse> {
  const read = await Promise.all(lands.map((land) => readLand(land, window)))
  const joins: LandAntraegeListResponse['joins'] = {}
  const reasons: NonNullable<LandAntraegeListResponse['reasons']> = {}
  read.forEach((r, i) => {
    if (Object.keys(r.joins).length) joins[lands[i]!] = r.joins
    if (r.reason) reasons[lands[i]!] = r.reason
  })
  return { gp, sources: read.map((r) => r.source), joins, ...(Object.keys(reasons).length ? { reasons } : {}) }
}

/**
 * The spans a motion's page looks in, in order: the Land's running
 * Landtag period, then the one before, each with the window a Land's own
 * list asks for (`?landtag=`), so the page finds the list's cache;
 * without a calendar, the running GP's (`fallback`).
 */
function pageSpans(land: LandCode, fallback: DateWindow): DateWindow[] {
  const periods = landPeriodsOf(land).slice(0, 2)
  const windows = periods.map((p) => landPeriodWindow(land, p.id)).filter((w): w is DateWindow => w !== null)
  return windows.length ? windows : [fallback]
}

/**
 * One motion's page, by its id: null where the Land has no reader or its
 * register holds no such motion in the running and the previous Landtag
 * period (404). Throws where the register did not answer within the
 * page's budget (503).
 */
export async function readLandAntragPage(land: LandCode, id: string, fallback: DateWindow): Promise<LandAntragDetail | null> {
  const reader = readers()[land]
  if (!reader) return null
  for (const window of pageSpans(land, fallback)) {
    const read = await settle(readCached(land, window), PAGE_BUDGET_MS)
    if (read.state === 'failed' && read.error instanceof LandAntragNotFollowedError) continue
    if (read.state !== 'ok') throw createError({ statusCode: 503, statusMessage: 'Anträge des Landtags gerade nicht abrufbar' })
    const antrag = read.value.find((a) => a.id === id)
    if (!antrag) continue
    // Joined among all the span's motions: a key ties a law only to the one motion that carries it.
    const join = (await joinsOf(land, reader, read.value))[antrag.id] ?? null
    return { antrag, join, movedTo: landAntragMovedTo(land, join) }
  }
  return null
}
