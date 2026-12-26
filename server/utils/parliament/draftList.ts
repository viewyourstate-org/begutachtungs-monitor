/**
 * The filter and the order of `/api/drafts` — the two decisions about a
 * list of Ministerialentwürfe that are not about fetching one.
 *
 * Pure, so both are under test: what a query shows and what leads a page
 * are product decisions, and a handler is the wrong place to keep them
 * where nothing can read them back.
 */
// Pure module, relative imports only (`ris/risRecord.ts`): what a query shows is
// a rule vitest has to be able to execute without Nuxt's aliases.
import type { DraftChain, DraftStation, DraftStatus, DraftSummary } from '../../../shared/types'
import { draftMatches } from '../../../shared/utils/searchHaystack'
import { canParticipate, draftMinistryCodes } from '../../../shared/utils/draftStations'
import { topicMatches } from '../../../shared/utils/topics'
import { passesEuFilter, type EuFilter } from '../eu/euFilter'

export interface DraftListFilter {
  status: DraftStatus
  /** Empty means "every station". */
  stations: readonly DraftStation[]
  ministry: string | undefined
  /** Already lowercased. */
  q: string | undefined
  /**
   * Whether the station map was readable AND the period may be spoken
   * about (`chainCoverageOf`/`mayClaimOutcome`). False turns the station
   * filter off rather than applying it to rows that carry no station.
   */
  stationsUsable: boolean
  /** `?eu=umsetzung`; applied only where `euUsable`. */
  eu?: EuFilter
  /**
   * Whether the EU map was readable, so every row of the period carries
   * `eu`. False turns the EU filter off rather than applying it to rows
   * nobody looked up — the response says so (`euAvailable`).
   */
  euUsable?: boolean
  /** `?thema=`: labels and `ohne`, any of them (OR); applied only where `topicsUsable`. */
  thema?: readonly string[]
  /**
   * Whether the station map, which carries the topics, was at hand. False
   * turns the topic filter off rather than applying it to rows nobody
   * looked up — the response says so (`topicsAvailable`).
   */
  topicsUsable?: boolean
}

/**
 * One row per Entwurf, however many ressorts sent it — and it names them all.
 *
 * List 81 carries a draft with two responsible ministries TWICE, identical in
 * everything but the Ressort column: GP XXVII 302/ME (BMFFIM ∥ BMJ), 266/ME
 * (BMF ∥ BMFFIM) and 114/ME (BMJ ∥ BMDW) — three of 350 drafts, and GP XXVIII
 * has none today. The archive list rendered each of them twice and counted
 * 353, which reads as a bug in our own aggregation on the page whose job is
 * to be counted on. The chain builders already fold the same way
 * (`stationMap.ts`, `enacted.ts`, `related.ts`); this is the list's copy of
 * that rule, and it sits here rather than in `getDraftsForGp` because the
 * leaf holds the rows as upstream sent them and the corpus scripts count
 * those.
 *
 * TWO THINGS THE FOLD OWES THE READER, both added on 23.09.2026:
 *
 *  - **The lead is ours, not upstream's.** Keeping the first row made the
 *    Ressort on the card a function of the order Parliament happened to
 *    return — and the detail page picked its own first row, so list and page
 *    could name different ministries for the same draft. Sorted by code, the
 *    same Ressort leads everywhere, today and after the next relaunch. The
 *    transmitting Ministerium does not lead; that changes only where a page
 *    visibly names the wrong one.
 *  - **The other ressorts are not dropped.** They stand in `coMinistries`,
 *    because „BMJ" alone on a draft the BMJ and the BMFFIM sent together is
 *    an incomplete answer to „von wem", not a shorter one.
 */
export function foldJointDraft<T extends DraftSummary>(rows: readonly T[]): T {
  // Plain code-point order, not `localeCompare`: the lead must not depend on
  // the ICU data of whichever machine renders the page. Ressort codes are
  // upper-case ASCII, where the two orders agree anyway.
  const sorted = [...rows].sort((a, b) =>
    a.ministryCode < b.ministryCode ? -1 : a.ministryCode > b.ministryCode ? 1 : 0,
  )
  const lead = sorted[0]!
  return {
    ...lead,
    coMinistries: sorted
      .slice(1)
      .map((row) => ({ code: row.ministryCode, name: row.ministryName })),
  }
}

export function dedupeDraftList<T extends DraftSummary>(items: readonly T[]): T[] {
  // Insertion order of the FIRST row of each draft, so the fold changes which
  // Ressort a row names and never where the row stands: the sort below is the
  // one place the list's order is decided.
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = `${item.gp}-${item.inr}`
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return [...groups.values()].map((group) => foldJointDraft(group))
}

/**
 * Whether a draft stands at one of the chosen stations: the furthest its
 * chain reached, the Begutachtung where none was read. A draft whose
 * Begutachtungsfrist still runs stands at the Begutachtung too (11.12.2026),
 * whatever came after: the government can table its Regierungsvorlage
 * before the Frist ends (170/ME, Pflegefondsgesetz, 824 d.B. on 09.12.2026
 * with the Frist to 08.01.2027), and the draft then dropped out of „in
 * Begutachtung" while the homepage and `/bund` counted it there, as a
 * Stellungnahme to it is still possible.
 */
function atStation(item: Pick<DraftSummary, 'active' | 'chain'>, stations: ReadonlySet<DraftStation>): boolean {
  if (stations.has(item.chain?.station ?? 'begutachtung')) return true
  return item.active && stations.has('begutachtung')
}

export function filterDraftList<T extends DraftSummary>(
  items: readonly T[],
  filter: DraftListFilter,
): T[] {
  const { status, ministry, q, stationsUsable } = filter
  const stationFilter = filter.stations.length ? new Set<DraftStation>(filter.stations) : null

  return items.filter((item) => {
    if (status === 'open' && !canParticipate(item)) return false
    if (status === 'closed' && canParticipate(item)) return false
    // No station map, no station filter — the response says so, rather than
    // silently filtering away everything we could not look up.
    if (stationFilter && stationsUsable && !atStation(item, stationFilter)) {
      return false
    }
    // Lead OR co-ressort: on a jointly issued draft both ministries sent it,
    // so „Alle Entwürfe des Ministeriums BMJ" has to contain 302/ME whichever
    // of the two the fold put first.
    if (ministry && !draftMinistryCodes(item).includes(ministry)) return false
    // No map, no EU filter. With one, a row without `eu` (a carried-over
    // row of the period before, which this map does not cover) is unknown
    // and does not pass: the filter shows what is known to implement.
    if (filter.eu && filter.euUsable && !passesEuFilter(item.eu, filter.eu)) return false
    // The EU filter's rule for the topics (03.12.2026): no map, no filter;
    // with one, a row whose topics are unknown (a record not read, a
    // carried-over row whose period's map was not at hand) does not pass —
    // under „ohne" neither: unknown is not untagged (`topicMatches`).
    if (filter.thema?.length && filter.topicsUsable && !topicMatches(item.topics, filter.thema)) return false
    // What the term is matched against — title, citation, every Ressort
    // code, the debate names, never the Ressort name — and how: in
    // `shared/utils/searchHaystack.ts` since 12.11.2026, because `/entwuerfe`
    // filters the same rows in the browser and must find what this finds.
    // The page no longer sends `q`; feeds and scripts may.
    //
    // SEVERAL WORDS ARE JOINED BY AND, since 22.09.2026: „klima gesetz"
    // used to search for those eleven characters in one piece and found
    // nothing, while the full-text block under the same field showed two
    // drafts (`shared/utils/textMatch.ts`). AND READ FOLDED, since the same
    // day: „oekostrom" finds the Ökostromförderung. Folded OR raw — folded
    // alone would have cost matches inside a word.
    if (q && !draftMatches(item, q)) return false
    return true
  })
}

/**
 * Open first, nearest Frist leading (the acting audience's order: "which
 * deadline ends next?"); closed after, most recently ended first. A dead
 * item must never lead the page while consultations end this week.
 */
export function sortDraftList<T extends DraftSummary>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1
    if (a.active) {
      if (a.deadline && b.deadline) {
        return a.deadline.localeCompare(b.deadline) || b.inr - a.inr
      }
      // Open without Frist has no urgency — after the dated ones.
      if (a.deadline !== b.deadline) return a.deadline ? -1 : 1
      return b.arrivedAt.localeCompare(a.arrivedAt) || b.inr - a.inr
    }
    const aEnd = a.deadline ?? a.arrivedAt
    const bEnd = b.deadline ?? b.arrivedAt
    return bEnd.localeCompare(aEnd) || b.inr - a.inr
  })
}

/**
 * The Klubs of the period's Anträge by citation („1162/A" → NEOS, ÖVP,
 * SPÖ), from list 101's rows; null where the list was not read.
 */
export function motionClubsByCitation(rows: readonly { citation: string; moverClubs: string[] | null }[] | null): ReadonlyMap<string, string[] | null> | null {
  return rows ? new Map(rows.map((r) => [r.citation, r.moverClubs])) : null
}

/**
 * A chain with the Klubs of the Initiativantrag it names as its route
 * (`DraftChain.motionClubs`, 18.12.2026): only on that route, never on a
 * committee's motion; null where the list was not read or does not hold
 * the Antrag (`antragMoversGapDe` counts the row).
 */
export function withMotionClubs(chain: DraftChain | undefined, clubsOf: ReadonlyMap<string, string[] | null> | null): DraftChain | undefined {
  if (!chain?.motionCitation || chain.motionRoute === 'ausschussantrag') return chain
  return { ...chain, motionClubs: clubsOf?.get(chain.motionCitation) ?? null }
}

/**
 * A chain with the committee of the committee's motion it names as its
 * route (`DraftChain.motionCommittee`, 18.12.2026): only on that route;
 * null where it was not read.
 */
export function withMotionCommittee(chain: DraftChain | undefined, committeeOf: ReadonlyMap<string, string | null>): DraftChain | undefined {
  if (!chain?.motionCitation || chain.motionRoute !== 'ausschussantrag') return chain
  return { ...chain, motionCommittee: committeeOf.get(chain.motionCitation) ?? null }
}
