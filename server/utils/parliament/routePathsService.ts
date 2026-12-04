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
 * Gesetzestext per draft without a Vorlage and per such law
 * (`fetchDocument`, the `documents` layer on disk: a published text does not
 * change, so a deploy does not read them again). Measured for GP XXVIII on
 * 04.12.2026: about 60 drafts and 70 laws, a few hundred reads once, then
 * one per new law.
 *
 * THE TABLE IS THE FLOOR. Live results are added to it, never in its place:
 * a read that fails takes no link away. Closed periods read the table alone
 * — their laws are all in it.
 *
 * HOW FAR IT REACHES is part of the answer (`checkedThrough`): null where
 * every law of the period was read; the table's day where the live match
 * did not finish, so the page can say up to when the search reaches
 * (`antragCheckDe`).
 *
 * The same measure as the script (`lawtext/textMatch.ts`), and the
 * formulae it filtered (`shared/data/law-text-formulae.json`, written by
 * `scripts/corpus/meAntragTable.ts`).
 */
import type { AntragPath } from '#shared/types'
import { ANTRAG_PARTIAL, ANTRAG_PATHS, ANTRAG_PATHS_MEASURED } from '#shared/utils/antragPathTable'
import { bgblLong, todayIso } from '#shared/utils/format'
import { draftFristStart } from '#shared/utils/fristStart'
import formulaeList from '../../../shared/data/law-text-formulae.json'
import { DERIVED_CACHE } from '../cache/base'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { staleWithin } from '../cache/stale'
import { DAY_STALE_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { gesetzestextLink, plainLawText, shinglesOf } from '../lawtext/textMatch'
import { mapWithConcurrency } from '../pool'
import { getBgblTeil1Year } from '../ris/bgblService'
import { isLawOfPeriod, yearsOfPeriod } from '../ris/skippedLaws'
import { fetchDocument } from '../upstream/fetchDocument'
import { findRvLinks, parseStages } from './detailJson'
import { getAntraegeForGp, getCurrentGp, getDraftsForGp, getGegenstand, getItemsForGp } from './drafts'
import { absolutizeUrl } from './htmlText'
import { matchRoutes, type RouteDraft, type RouteMotion } from './routeMatch'

/** What a page may say about the motion routes of one period. */
export interface RoutePaths {
  /** By draft number: the motion that carries (all or part of) the draft's text. */
  paths: Readonly<Record<number, AntragPath>>
  /** Motions with a part of a consulted text, by number. */
  partial: { initiativantrag: ReadonlySet<number>; ausschussantrag: ReadonlySet<number> }
  /**
   * Null where every law of the period was matched — live, or a closed
   * period's measured table. Otherwise the day the table was measured: laws
   * after it may carry a draft that is not named yet.
   */
  checkedThrough: string | null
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
  }
}

interface LiveRoutes {
  paths: Record<number, AntragPath>
  partial: { initiativantrag: number[]; ausschussantrag: number[] }
}

/** A Gegenstand's Gesetzestext as shingles, or null where it has none or it could not be read. */
async function shinglesOfItem(gp: string, ityp: string, inr: number): Promise<Uint32Array | null> {
  const detail = await getGegenstand(gp, ityp, inr)
  const link = gesetzestextLink(detail.content?.documents as Parameters<typeof gesetzestextLink>[0])
  const url = link ? absolutizeUrl(link) : null
  if (!url) return null
  return shinglesOf(plainLawText(await fetchDocument(url)), FORMULAE)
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
     * Vorlagen in RIS and is left out with them. */
    const antragRows = new Map(antraege.map((r) => [r.inr, r]))
    const buaRows = new Map(periodItems.filter((r) => r.doktyp === 'BUA').map((r) => [r.inr, r]))
    const wanted: Omit<RouteMotion, 'shingles'>[] = []
    for (const r of records) {
      if (!isLawOfPeriod(r, gp) || r.regierungsvorlagen.length) continue
      const bgblNumber = bgblLong(r.nummer)
      if (r.initiativantraege.length) {
        for (const inr of r.initiativantraege) {
          const row = antragRows.get(inr)
          if (row) wanted.push({ route: 'initiativantrag', inr, citation: row.citation, title: row.title, einlangen: row.date, bgblNumber })
        }
        continue
      }
      for (const inr of r.ausschussberichte) {
        const row = buaRows.get(inr)
        if (row) wanted.push({ route: 'ausschussantrag', inr, citation: row.citation, title: row.title, einlangen: row.date, bgblNumber })
      }
    }

    /* The drafts without a Vorlage of their own: the only ones a motion
     * can be the route of (`routeMatch.ts`). */
    const routeDrafts: RouteDraft[] = []
    await mapWithConcurrency(drafts, CONCURRENCY, async (d) => {
      try {
        const detail = await getGegenstand(gp, 'ME', d.inr)
        if (findRvLinks(parseStages(detail.content?.stages)).length) return
        const shingles = await shinglesOfItem(gp, 'ME', d.inr)
        const start = draftFristStart(d) ?? d.arrivedAt
        if (shingles && start) routeDrafts.push({ inr: d.inr, start, deadline: d.deadline, shingles })
      } catch {
        complete = false
      }
    })

    const motions: RouteMotion[] = []
    await mapWithConcurrency(wanted, CONCURRENCY, async (m) => {
      try {
        const shingles = await shinglesOfItem(gp, m.route === 'initiativantrag' ? 'A' : 'I', m.inr)
        if (shingles) motions.push({ ...m, shingles })
      } catch {
        complete = false
      }
    })

    // The order the reads finished in must not decide a tie.
    routeDrafts.sort((a, b) => a.inr - b.inr)
    motions.sort((a, b) => a.route.localeCompare(b.route) || a.inr - b.inr)
    return { value: matchRoutes(routeDrafts, motions), complete }
  },
  {
    name: 'route-paths-v1',
    base: DERIVED_CACHE,
    getKey: (gp: string) => gp,
    ...staleWithin(ROUTES_TTL_S, DAY_STALE_S, keepIncompleteFor(INCOMPLETE_ROUTES_TTL_MS)),
  },
)

/** The table with the live match on top; the live one wins for a draft both name. */
function merged(gp: string, live: Gathered<LiveRoutes>): RoutePaths {
  const table = tableRoutePaths(gp, null)
  return {
    paths: { ...table.paths, ...live.value.paths },
    partial: {
      initiativantrag: new Set([...table.partial.initiativantrag, ...live.value.partial.initiativantrag]),
      ausschussantrag: new Set(live.value.partial.ausschussantrag),
    },
    checkedThrough: live.complete ? null : (ANTRAG_PATHS_MEASURED[gp] ?? null),
  }
}

/**
 * The routes of one period, waited for. A closed period answers from the
 * table at once; the running one waits for the live match, and where that
 * fails, answers from the table with its day.
 */
export async function getRoutePaths(gp: string): Promise<RoutePaths> {
  if (gp !== await getCurrentGp()) return tableRoutePaths(gp, null)
  try {
    return merged(gp, await buildLiveRoutes(gp))
  } catch {
    return tableRoutePaths(gp, ANTRAG_PATHS_MEASURED[gp] ?? null)
  }
}

/**
 * The same within a budget, for a caller that must answer (a station map,
 * a page): past it the table answers with its day, and the match goes on
 * into the cache for the next request.
 */
export async function routePathsWithin(gp: string, ms: number): Promise<RoutePaths> {
  return (await withinBudget(getRoutePaths(gp), ms)) ?? tableRoutePaths(gp, ANTRAG_PATHS_MEASURED[gp] ?? null)
}

/** The draft's route, or null. */
export function routePathOf(routes: RoutePaths, inr: number): AntragPath | null {
  return routes.paths[inr] ?? null
}

/**
 * The other direction, for a motion's own page: the draft whose text the
 * motion carries, in whole or in part, or null. Which claim the page may
 * make is `carriesDraft(path)`.
 */
export function draftCarriedBy(
  routes: RoutePaths,
  gp: string,
  route: 'initiativantrag' | 'ausschussantrag',
  inr: number,
): { gp: string; inr: number; path: AntragPath } | null {
  for (const [draftInr, path] of Object.entries(routes.paths)) {
    if (path.antrag.inr === inr && (path.route === 'ausschussantrag') === (route === 'ausschussantrag')) return { gp, inr: Number(draftInr), path }
  }
  return null
}
