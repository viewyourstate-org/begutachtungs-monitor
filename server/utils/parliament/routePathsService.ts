/**
 * The motions that carried a draft's text, for the period that is running —
 * matched by wording as the laws arrive (04.12.2026), on top of the measured
 * table (`shared/utils/antragPathTable.ts`).
 *
 * WHY LIVE: the table is measured by hand. 123/ME XXVIII read „Bisher keine
 * Regierungsvorlage" for seven weeks after 1162/A had become law, and the
 * committee's own motion was not matched at all (129/ME → 684 d.B.). A page
 * that says a draft is waiting while its text is law tells the story the
 * framing rule forbids.
 *
 * WHAT IT READS, all cached elsewhere already: the period's drafts (list 81)
 * and each draft's record (`gegenstand`), the Bundesgesetzblatt Teil I of the
 * period's years from RIS (the laws, keyed by the Antrag or the
 * Ausschussbericht that carried them), list 101's Anträge and items, and one
 * Gesetzestext per draft — every draft, as the script reads them
 * (`routeMatch.ts`) — and per such law (`fetchDocument`, the `documents`
 * layer on disk: a published text does not change, so a deploy does not
 * read them again). GP XXVIII on 04.12.2026: about 60 drafts without a
 * Vorlage, the ones with one besides, and 70 laws; a few hundred reads
 * once, then one per new law.
 *
 * THE TABLE IS THE FLOOR. Live results are added to it, never in its place:
 * a read that fails takes no link away. Closed periods read the table alone:
 * it holds their Initiativanträge; their committees' motions were never
 * measured (`meAntragJoin.ts` reads `A` only).
 *
 * HOW FAR IT REACHES is part of the answer (`checkedThrough`): null where
 * every law of the period was read; where the live match did not finish,
 * the table's day — or, for a period the table has no day for, the day the
 * period began — so the page can say up to when the search reaches
 * (`motionCheckDe`). Never null for a match that did not finish.
 *
 * The same constants and text reading as the script (`lawtext/textMatch.ts`),
 * and the formulae it filtered (`shared/data/law-text-formulae.json`,
 * written by `scripts/corpus/meAntragTable.ts`).
 */
import type { MotionPath, MotionRoute } from '#shared/types'
import { ANTRAG_PARTIAL, ANTRAG_PATHS, ANTRAG_PATHS_MEASURED } from '#shared/utils/antragPathTable'
import { bgblLong, todayIso } from '#shared/utils/format'
import { draftFristStart } from '#shared/utils/fristStart'
import { GP_STARTS } from '#shared/utils/gp'
import formulaeList from '../../../shared/data/law-text-formulae.json'
import { DERIVED_CACHE } from '../cache/base'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { staleWithin } from '../cache/stale'
import { DAY_STALE_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { gesetzestextLink, plainLawText, shingleSequence, shinglesOf } from '../lawtext/textMatch'
import { mapWithConcurrency } from '../pool'
import { getBgblTeil1Year } from '../ris/bgblService'
import { BGBL_AUTH_FROM, isLawOfPeriod, yearsOfPeriod } from '../ris/skippedLaws'
import { fetchDocument } from '../upstream/fetchDocument'
import { findRvLinks, parseStages } from './detailJson'
import { getAntraegeForGp, getCurrentGp, getDraftsForGp, getGegenstand, getItemsForGp } from './drafts'
import { dedupeDraftList } from './draftList'
import { absolutizeUrl } from './htmlText'
import { matchRoutes, type RouteDraft, type RouteMotion } from './routeMatch'

/** What a page may say about the motion routes of one period. */
export interface RoutePaths {
  /** By draft number: the motion that carries (all or part of) the draft's text. */
  paths: Readonly<Record<number, MotionPath>>
  /** Motions with a part of a consulted text, by number. */
  partial: { initiativantrag: ReadonlySet<number>; ausschussantrag: ReadonlySet<number> }
  /**
   * Null where every law of the period was matched — live, or a closed
   * period's measured table. Otherwise the day the search reaches
   * (`tableReachOf`): laws after it may carry a draft that is not named yet.
   */
  checkedThrough: string | null
  /**
   * What could not be read for good (a document that answers 4xx, is too
   * large or refused, a motion whose record names no Gesetzestext, or a
   * report outside list 101 whose own record answers 4xx): a
   * draft so named is matched by nothing, and a motion so named carries
   * nothing — its law is no law „ohne Begutachtung" (`skippedLawsService`).
   * The match still counts as whole: asking again changes nothing.
   */
  unreadable: { drafts: ReadonlySet<number>; motions: Readonly<Record<MotionRoute, ReadonlySet<number>>> }
}

/**
 * How far the measured table reaches for a period whose live match did not
 * finish: the day it was measured, else the day the period began (nothing
 * of it is checked), else the first day RIS's Bundesgesetzblatt is read
 * from. Never null: null would claim every law was matched.
 */
export function tableReachOf(gp: string): string {
  return ANTRAG_PATHS_MEASURED[gp] ?? GP_STARTS[gp] ?? BGBL_AUTH_FROM
}

/** Reads at a time: Parliament's records and documents. */
const CONCURRENCY = 4
/** A complete match is fresh for an hour: a new law shows the next hour. */
const ROUTES_TTL_S = 60 * 60
/** One with a gap is kept ten minutes, then built again. */
const INCOMPLETE_ROUTES_TTL_MS = 10 * 60 * 1000

const FORMULAE: ReadonlySet<number> = new Set(formulaeList as number[])

/** The measured table for a period, as the answer's shape. */
export function tableRoutePaths(gp: string, checkedThrough: string | null): RoutePaths {
  return {
    paths: ANTRAG_PATHS[gp] ?? {},
    partial: { initiativantrag: new Set(ANTRAG_PARTIAL[gp] ?? []), ausschussantrag: new Set() },
    checkedThrough,
    unreadable: { drafts: new Set(), motions: { initiativantrag: new Set(), ausschussantrag: new Set() } },
  }
}

export interface LiveRoutes {
  paths: Record<number, MotionPath>
  partial: Record<MotionRoute, number[]>
  unreadable: { drafts: number[]; motions: Record<MotionRoute, number[]> }
}

/**
 * A read that fails the same way every time: `fetchDocument`'s refusals (a
 * 4xx, a document too large, an address refused) and a record the
 * Parliament API answers with a 4xx (`parliamentJson`: „Gegenstand nicht
 * gefunden" is a 404). A timeout or a 5xx is not: it may answer next time.
 */
export function failsForGood(err: unknown): boolean {
  const e = err as { statusCode?: unknown; statusMessage?: unknown; message?: unknown } | null
  if (typeof e?.statusCode === 'number' && e.statusCode >= 400 && e.statusCode < 500) return true
  return /zu groß|abgelehnt|Status 4\d\d/.test(String(e?.statusMessage ?? e?.message ?? ''))
}

/**
 * Report kinds that are no motion, as measured: the Budgetausschuss's report
 * on a Bericht (`AUB`), which carries the Bundesrechnungsabschluss (208 and
 * 610 d.B. XXVIII, 05.12.2026). A list of what was seen, not of what is
 * excluded: a kind not on it is no proof that no draft's text came that way.
 */
const REPORT_KINDS_NO_MOTION: ReadonlySet<string> = new Set(['AUB'])

/**
 * What a report is that RIS keys a law by and list 101 holds no `BUA` for,
 * read on its own record: `no-motion` for a measured kind
 * (`REPORT_KINDS_NO_MOTION`), `unreadable` where the record fails for good
 * (named like a motion whose text cannot be read), `open` for everything
 * else — a `BUA` newer than the list, a kind not measured, a record of
 * another item or without a kind, a read that may answer next time.
 */
async function reportVerdict(gp: string, inr: number): Promise<'no-motion' | 'unreadable' | 'open'> {
  let content
  try {
    content = (await getGegenstand(gp, 'I', inr)).content
  } catch (err) {
    if (!failsForGood(err)) return 'open'
    console.warn(`[routes] Bericht ${inr} d.B. ${gp} nicht lesbar, für den Abgleich übergangen`)
    return 'unreadable'
  }
  if (content?.ityp !== 'I' || Number(content.inr) !== inr || (content.gp_code && content.gp_code !== gp)) {
    console.warn(`[routes] Bericht ${inr} d.B. ${gp}: die Antwort ist ein anderer Gegenstand, der Abgleich bleibt offen`)
    return 'open'
  }
  const kind = content.doktyp?.trim() ?? ''
  if (REPORT_KINDS_NO_MOTION.has(kind)) return 'no-motion'
  // A `BUA` is a motion the cached list is too old to hold: no news.
  if (!kind) console.warn(`[routes] Bericht ${inr} d.B. ${gp} nennt keine Art, der Abgleich bleibt offen`)
  else if (kind !== 'BUA') console.warn(`[routes] Bericht ${inr} d.B. ${gp} hat die nicht gemessene Art „${kind}", der Abgleich bleibt offen`)
  return 'open'
}

/** A Gesetzestext's shingles as the match needs them (`routeMatch.ts`). */
interface RecordShingles {
  /** Without the formulae: what the shares count. */
  shingles: Uint32Array
  /** With them, sorted: where a motion's passage is looked up. */
  every: Uint32Array
  /** In reading order: a motion's side of a shared passage. */
  sequence: Uint32Array
}

/**
 * A Gegenstand's Gesetzestext as shingles; `none` where its record names
 * none, `unreadable` where the document fails for good (`failsForGood`).
 * Any other failure throws.
 */
async function shinglesOfRecord(detail: { content?: { documents?: unknown } | null }): Promise<RecordShingles | 'none' | 'unreadable'> {
  const link = gesetzestextLink(detail.content?.documents as Parameters<typeof gesetzestextLink>[0])
  const url = link ? absolutizeUrl(link) : null
  if (!url) return 'none'
  try {
    const text = plainLawText(await fetchDocument(url))
    return { shingles: shinglesOf(text, FORMULAE), every: shinglesOf(text), sequence: shingleSequence(text) }
  } catch (err) {
    if (!failsForGood(err)) throw err
    console.warn(`[routes] Gesetzestext nicht lesbar, für den Abgleich übergangen: ${url}`)
    return 'unreadable'
  }
}

const buildLiveRoutes = defineCachedFunction(
  async (gp: string): Promise<Gathered<LiveRoutes>> => {
    let complete = true
    const years = yearsOfPeriod(gp, todayIso()) ?? []
    const [{ items: drafts }, antraege, periodItems, records] = await Promise.all([
      getDraftsForGp(gp),
      getAntraegeForGp(gp),
      getItemsForGp(gp),
      Promise.all(years.map((y) => getBgblTeil1Year(y))).then((r) => r.flat()),
    ])

    /* The laws that came without a Vorlage, and the motion that carried
     * each: an Initiativantrag RIS names, else the committee's motion
     * filed under the Ausschussbericht. A Bundesrat motion stands among the
     * Vorlagen in RIS and is left out with them. A motion RIS names and
     * Parliament's cached list does not hold yet (the list is older than
     * the law) is not judged, and the match is not whole. */
    const antragRows = new Map(antraege.map((r) => [r.inr, r]))
    const buaRows = new Map(periodItems.filter((r) => r.doktyp === 'BUA').map((r) => [r.inr, r]))
    const wanted: Omit<RouteMotion, 'shingles' | 'sequence'>[] = []
    const unlistedReports: number[] = []
    for (const r of records) {
      if (!isLawOfPeriod(r, gp) || r.regierungsvorlagen.length) continue
      const bgblNumber = bgblLong(r.nummer)
      const route = r.initiativantraege.length ? 'initiativantrag' : 'ausschussantrag'
      const rows = route === 'initiativantrag' ? antragRows : buaRows
      for (const inr of route === 'initiativantrag' ? r.initiativantraege : r.ausschussberichte) {
        const row = rows.get(inr)
        if (row) wanted.push({ route, inr, citation: row.citation, title: row.title, einlangen: row.date, bgblNumber })
        else if (route === 'ausschussantrag') unlistedReports.push(inr)
        else complete = false
      }
    }

    const unreadable: LiveRoutes['unreadable'] = { drafts: [], motions: { initiativantrag: [], ausschussantrag: [] } }

    /* A report the list holds no `BUA` for is a committee's motion newer
     * than the list, or no motion at all: the Budgetausschuss's report on
     * the Bundesrechnungsabschluss (`AUB`, BGBl. I Nr. 55/2025 and 83/2026)
     * carries a law RIS keys by that report alone. Its own record says
     * which (05.12.2026, `reportVerdict`). Until then the two held every
     * match of GP XXVIII open, and every page said „Gerade nicht abrufbar:
     * der Abgleich …". */
    await mapWithConcurrency(unlistedReports, CONCURRENCY, async (inr) => {
      const verdict = await reportVerdict(gp, inr)
      if (verdict === 'unreadable') unreadable.motions.ausschussantrag.push(inr)
      else if (verdict === 'open') complete = false
    })

    /* Every draft of the period, as in the script: one with a Vorlage
     * competes for a motion and is the route of none (`routeMatch.ts`). A
     * draft without a Vorlage whose Gesetzestext fails for good is named,
     * so its page can say the match could not reach it. */
    const routeDrafts: RouteDraft[] = []
    await mapWithConcurrency(dedupeDraftList(drafts), CONCURRENCY, async (d) => {
      try {
        const detail = await getGegenstand(gp, 'ME', d.inr)
        const hasVorlage = findRvLinks(parseStages(detail.content?.stages)).length > 0
        const start = draftFristStart(d) ?? d.arrivedAt
        const read = await shinglesOfRecord(detail)
        // A record with no Gesetzestext at all is no failed read.
        if (read === 'unreadable') {
          if (!hasVorlage) unreadable.drafts.push(d.inr)
        } else if (read !== 'none' && start) {
          routeDrafts.push({ inr: d.inr, start, deadline: d.deadline, hasVorlage, shingles: read.shingles, every: read.every })
        }
      } catch {
        complete = false
      }
    })

    /* A motion whose Gesetzestext cannot be read for good, or whose
     * record names none, carries nothing the match can see. */
    const motions: RouteMotion[] = []
    await mapWithConcurrency(wanted, CONCURRENCY, async (m) => {
      try {
        const read = await shinglesOfRecord(await getGegenstand(gp, m.route === 'initiativantrag' ? 'A' : 'I', m.inr))
        if (typeof read === 'string') unreadable.motions[m.route].push(m.inr)
        else motions.push({ ...m, shingles: read.shingles, sequence: read.sequence })
      } catch {
        complete = false
      }
    })

    // The order the reads finished in must not decide a tie.
    routeDrafts.sort((a, b) => a.inr - b.inr)
    motions.sort((a, b) => a.route.localeCompare(b.route) || a.inr - b.inr)
    unreadable.drafts.sort((a, b) => a - b)
    unreadable.motions.initiativantrag.sort((a, b) => a - b)
    unreadable.motions.ausschussantrag.sort((a, b) => a - b)
    return { value: { ...matchRoutes(routeDrafts, motions), unreadable }, complete }
  },
  {
    // `-v2` since 04.12.2026: the value names what could not be read.
    // `-v3` since 05.12.2026: the texts are compared without the frame of
    // an amendment (`withoutAmendmentFrame`), so a v2 value is the old measure.
    name: 'route-paths-v3',
    base: DERIVED_CACHE,
    getKey: (gp: string) => gp,
    ...staleWithin(ROUTES_TTL_S, DAY_STALE_S, keepIncompleteFor(INCOMPLETE_ROUTES_TTL_MS)),
  },
)

/** The table with the live match on top; the live one wins for a draft both name. */
export function mergedRoutePaths(gp: string, live: Gathered<LiveRoutes>): RoutePaths {
  const table = tableRoutePaths(gp, null)
  return {
    paths: { ...table.paths, ...live.value.paths },
    partial: {
      initiativantrag: new Set([...table.partial.initiativantrag, ...live.value.partial.initiativantrag]),
      ausschussantrag: new Set(live.value.partial.ausschussantrag),
    },
    checkedThrough: live.complete ? null : tableReachOf(gp),
    unreadable: {
      drafts: new Set(live.value.unreadable.drafts),
      motions: { initiativantrag: new Set(live.value.unreadable.motions.initiativantrag), ausschussantrag: new Set(live.value.unreadable.motions.ausschussantrag) },
    },
  }
}

/**
 * The routes of one period, waited for. A closed period answers from the
 * table at once; the running one waits for the live match, and where that
 * fails, answers from the table with its reach.
 */
export async function getRoutePaths(gp: string): Promise<RoutePaths> {
  if (gp !== await getCurrentGp()) return tableRoutePaths(gp, null)
  try {
    return mergedRoutePaths(gp, await buildLiveRoutes(gp))
  } catch {
    return tableRoutePaths(gp, tableReachOf(gp))
  }
}

/**
 * The same within a budget, for a caller that must answer (a station map,
 * a page): past it the table answers with its reach, and the match goes on
 * into the cache for the next request.
 */
export async function routePathsWithin(gp: string, ms: number): Promise<RoutePaths> {
  return (await withinBudget(getRoutePaths(gp), ms)) ?? tableRoutePaths(gp, tableReachOf(gp))
}
