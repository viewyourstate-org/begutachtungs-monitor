/**
 * Every Initiativantrag of a period with its state — the Nuxt-aware glue of
 * `/api/antraege` around the pure decisions in `antraege.ts` — and since
 * 22.12.2026 every committee's own motion („Ausschussantrag") on which no
 * Stellungnahme is possible (`committeeMotionsOf`).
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
import type { AntraegeResponse, AntragRow, DraftChain } from '#shared/types'
import { gpHasEnded, periodAgainstSource } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { withinBudget } from '../http/budget'
import { mapWithConcurrency } from '../pool'
import { pickBgblIForCommitteeMotion, pickBgblIForItem } from '../ris/bgblVorlage'
import { getBgblTeil1Year } from '../ris/bgblService'
import type { BgblRecord } from '../ris/bgblJoin'
import { BGBL_AUTH_FROM, yearsOfPeriod } from '../ris/skippedLaws'
import { ANTRAG_AFTER_MOVING, afterMovingEntryFor } from './antragAfterMovingFile'
import { afterMovingMeasuredOf } from '#shared/utils/antragAfterMoving'
import { getAntragStatementCounts, type AntragStatementCounts } from './antragStatementCounts'
import { antragRowOf, classifyAntrag, committeeMotionRowOf, compareAntragRows, needsReading, readAntragDetail, type AntragReading } from './antraege'
import { getAntraegeForGp, getCurrentGp, getGegenstand, getItemsForGp } from './drafts'
import type { ItemRow } from './list101'
import { committeeOfDescription } from './vorlageDetailAssembly'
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
 * promulgated (2/ME → 416/A XXVIII). Since 22.12.2026 the committee's
 * motions too, whose text a draft's row names as its route („als
 * Ausschussantrag 684 d.B.", `committeeRouteCitation`): they are rows of
 * this list now, and Parliament's citations keep the two kinds apart
 * („416/A", „684 d.B.").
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
    .filter((c) => c.motionCitation)
    .map((c) => c.motionCitation!))
}

export async function getAntraege(gp: string): Promise<AntraegeResponse> {
  // The count enriches the rows; it must not be able to take them away, nor
  // hold up the readings below: started first, its budget running from
  // here, awaited only once the records are in (15.12.2026).
  const countedSoon = withinBudget(getAntragStatementCounts(gp), COUNTS_BUDGET_MS)
  const [rows, currentGp, chains, periodItems] = await Promise.all([
    getAntraegeForGp(gp),
    getCurrentGp(),
    withinBudget(getStationMapForGp(gp), STATION_MAP_BUDGET_MS),
    // The committees' motions: the period's item list, read for the
    // Vorlagen anyway. One that failed takes no Antrag away; the list says
    // it (`committeeMotionsUnread`).
    getItemsForGp(gp).catch(() => null),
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

  const motions = (periodItems ?? []).filter((row) => row.doktyp === 'BUA' && !carried.has(row.citation))
  const motionBgblOf = new Map(motions.map((row) => [row.inr, records ? pickBgblIForCommitteeMotion(records, gp, row.inr) : null]))

  // The records, as they arrive: what came within the budget counts, the
  // rest goes on into the leaf cache. Every committee's motion's record,
  // which names its committee, through the same pool and budget.
  const readings = new Map<number, AntragReading>()
  const motionReadings = new Map<number, AntragReading & { committee: string | null }>()
  const toRead = [
    ...own.filter((row) => needsReading(row, running, bgblOf.get(row.inr) !== null)).map((row) => ({ ityp: 'A' as const, row })),
    ...motions.map((row) => ({ ityp: 'I' as const, row })),
  ]
  await withinBudget(
    mapWithConcurrency(toRead, READ_CONCURRENCY, async ({ ityp, row }) => {
      try {
        const content = (await getGegenstand(gp, ityp, row.inr)).content
        if (ityp === 'A') readings.set(row.inr, readAntragDetail(content))
        else motionReadings.set(row.inr, { ...readAntragDetail(content), committee: committeeOfDescription(content?.description) })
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
    .concat(committeeMotionsOf(motions, { running, motionBgblOf, motionReadings }))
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
    committeeMotionsUnread: periodItems === null,
    coversFrom: BGBL_AUTH_FROM,
    statementCounts: countState,
    afterMovingMeasured: afterMovingMeasuredOf(ANTRAG_AFTER_MOVING[gp]),
  }
}

/**
 * The committee's motions as rows (22.12.2026), by the rule of the
 * Initiativanträge (`classifyAntrag`); the vote is the row's
 * (`ItemRow.voteCarried`). An open one stays out: it is the second round's
 * row (`getOpenVorlagen`), which carries its count and its Begutachtung,
 * and the list would hold it twice. One whose record did not arrive stays
 * in at the weakest state its row carries (`pending-unverified`, „in
 * Behandlung"); the page drops it where the second round lists it.
 */
function committeeMotionsOf(
  motions: readonly ItemRow[],
  o: { running: boolean; motionBgblOf: ReadonlyMap<number, BgblRecord | null>; motionReadings: ReadonlyMap<number, AntragReading & { committee: string | null }> },
): AntragRow[] {
  return motions.flatMap((row) => {
    const bgbl = o.motionBgblOf.get(row.inr) ?? null
    const reading = o.motionReadings.get(row.inr)
    const state = classifyAntrag(row, { running: o.running, promulgated: bgbl !== null, reading })
    if (state === 'open') return []
    const view = committeeMotionRowOf(row, state, bgbl, reading, reading?.committee ?? null)
    return [state === 'decided' || state === 'promulgated' ? { ...view, afterMoving: afterMovingEntryFor(row.gp, row.inr, bgbl?.datum ?? null, 'ausschussantrag') } : view]
  })
}

/** An Antrag's count from the period's: 0 where the read holds none for it, null where there is no count. */
function statementCountOf(counted: AntragStatementCounts | null, inr: number): number | null {
  return counted && !counted.tooMany ? counted.counts[inr] ?? 0 : null
}
