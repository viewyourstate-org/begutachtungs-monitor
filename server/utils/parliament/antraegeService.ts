/**
 * Every Initiativantrag of a period with its state — the Nuxt-aware glue of
 * `/api/antraege` around the pure decisions in `antraege.ts`.
 *
 * WHAT IT READS, cached elsewhere already: list 101's Anträge of the period
 * (`getAntraegeForGp`, one call, read by the list of laws without a
 * Begutachtung too), the BGBl Teil-I Jahrgänge (the Verordnung join's
 * pages), and one detail JSON per Antrag whose row cannot answer
 * (`needsReading`) through the leaf cache `gegenstand` — about 100 for
 * GP XXVIII (its Anträge still in the house), about 80 for XXVII (the
 * erledigten ones whose vote did not carry).
 *
 * NO CACHE OF ITS OWN, as `zweite-runde` has none: the answer is a join of
 * cached reads, cheap to compute again, and a derived copy would be one more
 * memo on a 704 MB box (plan, „Cache, heap and cold start").
 *
 * A FAILURE IS NOT AN ANSWER. A record that did not arrive within the budget
 * leaves its row at the weakest state the list carries — `pending-unverified`
 * („in Behandlung", never „Stellungnahme möglich"), `ended` — and the reads
 * run on into the leaf cache, so the next request has them. The Jahrgänge
 * failing makes no row `promulgated` and says so (`bgblUnread`).
 */
import type { AntraegeResponse, DraftChain } from '#shared/types'
import { gpHasEnded, periodAgainstSource } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { withinBudget } from '../http/budget'
import { mapWithConcurrency } from '../pool'
import { pickBgblIForItem } from '../ris/bgblVorlage'
import { getBgblTeil1Year } from '../ris/bgblService'
import type { BgblRecord } from '../ris/bgblJoin'
import { BGBL_AUTH_FROM, yearsOfPeriod } from '../ris/skippedLaws'
import { ANTRAG_AFTER_MOVING, afterMovingEntryFor } from './antragAfterMovingFile'
import { getAntragStatementCounts, type AntragStatementCounts } from './antragStatementCounts'
import { antragRowOf, classifyAntrag, compareAntragRows, needsReading, readAntragDetail, type AntragReading } from './antraege'
import { getAntraegeForGp, getCurrentGp, getGegenstand } from './drafts'
import { getStationMapForGp } from './stationMap'

/** Detail reads at a time — the committee reads' limit (`skippedLawsService`). */
const READ_CONCURRENCY = 4
/** How long the list waits for the records before it answers with what came. */
const READ_BUDGET_MS = 20_000
/** How long it waits for the station map whose draft rows name the carried Anträge (`api/drafts`'s brake). */
const STATION_MAP_BUDGET_MS = 2_500
/** How long it waits for the period's count of Stellungnahmen (one read of list 142, `getAntragStatementCounts`). */
const COUNTS_BUDGET_MS = 8_000

/**
 * The Anträge a Ministerialentwurf's row names as the route its text took
 * („als Initiativantrag …", `antragRouteCitation`): they are that draft's
 * row, so no row of their own here. Both routes of `motionCitation`: the
 * inferred one (the motion carries the draft, `carriesDraft`, set by the
 * station map) and the stated successor of a Gesetzesbeschluss not
 * promulgated (2/ME → 416/A XXVIII). A committee's motion is no Antrag of
 * this list.
 *
 * ONLY WHERE THE DRAFT'S ROW NAMES IT (04.12.2026): the chains the rows
 * read decide, never the live routes on their own, so an Antrag is never
 * in neither list; an unread map (`chains` null) names none.
 *
 * BY THE CHAIN ALONE SINCE 18.12.2026 (maintainer's decision): before,
 * the routes had to carry the Antrag too, so 416/A, a stated successor,
 * stayed a row here and the page kept it out only beside the drafts that
 * happened to be in view — under a search or a set of „Eingebracht von"
 * it stood twice.
 */
export function carriedAntraege(chains: Readonly<Record<number, Pick<DraftChain, 'motionCitation' | 'motionRoute'>>> | null): Set<string> {
  return new Set(Object.values(chains ?? {})
    .filter((c) => c.motionCitation && c.motionRoute !== 'ausschussantrag')
    .map((c) => c.motionCitation!))
}

export async function getAntraege(gp: string): Promise<AntraegeResponse> {
  // The count enriches the rows; it must not be able to take them away, nor
  // hold up the readings below: started first, its budget running from
  // here, awaited only once the records are in (15.12.2026).
  const countedSoon = withinBudget(getAntragStatementCounts(gp), COUNTS_BUDGET_MS)
  const [rows, currentGp, chains] = await Promise.all([
    getAntraegeForGp(gp),
    getCurrentGp(),
    withinBudget(getStationMapForGp(gp), STATION_MAP_BUDGET_MS),
  ])
  const running = !gpHasEnded(gp, currentGp) && gp === currentGp
  const years = yearsOfPeriod(gp, todayIso()) ?? []
  let records: BgblRecord[] | null
  try {
    records = years.length ? (await Promise.all(years.map((y) => getBgblTeil1Year(y)))).flat() : null
  } catch {
    records = null
  }
  const carried = carriedAntraege(chains)
  const own = rows.filter((row) => !carried.has(row.citation))
  const bgblOf = new Map(own.map((row) => [row.inr, records ? pickBgblIForItem(records, gp, { ityp: 'A', inr: row.inr }) : null]))

  // The records, as they arrive: what came within the budget counts, the
  // rest goes on into the leaf cache.
  const readings = new Map<number, AntragReading>()
  const toRead = own.filter((row) => needsReading(row, running, bgblOf.get(row.inr) !== null))
  await withinBudget(
    mapWithConcurrency(toRead, READ_CONCURRENCY, async (row) => {
      try {
        readings.set(row.inr, readAntragDetail((await getGegenstand(gp, 'A', row.inr)).content))
      } catch {
        // One record that fails leaves its row at the weakest state.
      }
    }),
    READ_BUDGET_MS,
  )

  const counted = await countedSoon
  const countState = !counted ? 'failed' as const : counted.tooMany ? 'tooMany' as const : 'ok' as const
  const items = own
    .map((row) => {
      const bgbl = bgblOf.get(row.inr) ?? null
      const reading = readings.get(row.inr)
      const state = classifyAntrag(row, { running, promulgated: bgbl !== null, reading })
      const view = antragRowOf(row, state, bgbl, reading, { count: statementCountOf(counted, row.inr), state: countState })
      // What became of the text after it was moved: the committed file's
      // entry, never computed here (a cold period is some 500 requests).
      return state === 'decided' || state === 'promulgated' ? { ...view, afterMoving: afterMovingEntryFor(gp, row.inr, bgbl?.datum ?? null) } : view
    })
    .sort(compareAntragRows)
  // A period that ended before the Bundesgesetzblatt in RIS begins was
  // never read: no failure, and the list says it in its own words
  // (`coversFrom`, 15.11.2026) rather than „gerade nicht abrufbar".
  const beforeSource = periodAgainstSource(gp, BGBL_AUTH_FROM) === 'before'
  return {
    gp,
    running,
    items,
    bgblUnread: records === null && !beforeSource,
    coversFrom: BGBL_AUTH_FROM,
    statementCounts: countState,
    afterMovingMeasured: ANTRAG_AFTER_MOVING[gp]?.measured ?? null,
  }
}

/** An Antrag's count from the period's: 0 where the read holds none for it, null where there is no count. */
function statementCountOf(counted: AntragStatementCounts | null, inr: number): number | null {
  return counted && !counted.tooMany ? counted.counts[inr] ?? 0 : null
}
