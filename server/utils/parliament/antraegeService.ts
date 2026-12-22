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
 * erledigten ones whose vote did not carry). And „Gesetzestext seit der
 * Einbringung" for a decided Antrag of either kind the period's file holds
 * nothing for, counted live (`antragAfterMovingLive.ts`, 22.12.2026): the
 * few decided or promulgated since the file's day.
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
import type { AntraegeResponse, AntragKind, DraftChain } from '#shared/types'
import type { AntragListRow } from './list101'
import { gpHasEnded, periodAgainstSource } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { withinBudget } from '../http/budget'
import { mapWithConcurrency } from '../pool'
import { pickBgblIForItem } from '../ris/bgblVorlage'
import { getBgblTeil1Year } from '../ris/bgblService'
import type { BgblRecord } from '../ris/bgblJoin'
import { BGBL_AUTH_FROM, yearsOfPeriod } from '../ris/skippedLaws'
import { ANTRAG_AFTER_MOVING, afterMovingEntryFor } from './antragAfterMovingFile'
import { afterMovingMeasuredOf } from '#shared/utils/antragAfterMoving'
import { countAfterMovingLive } from './antragAfterMovingLive'
import type { LiveAfterMoving } from './antragAfterMovingOutcome'
import { getAntragStatementCounts, type AntragStatementCounts } from './antragStatementCounts'
import { antragRowOf, classifyAntrag, committeeMotionsOf, compareAntragRows, needsReading, readAntragDetail, type AntragReading } from './antraege'
import { getAntraegeForGp, getCurrentGp, getGegenstand, getItemsForGp } from './drafts'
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
 * „Gesetzestext seit der Einbringung" counted live (22.12.2026,
 * `antragAfterMovingLive.ts`), for the decided Anträge the file holds
 * nothing for: two at a time, since each is three or four comparisons one
 * after the other, each several documents. The wait ends 6 s after the
 * records are in, and never later than 24 s after the request began, so
 * that the lists, the records and the count stay inside the page's 30 s
 * for `/api/antraege` (`LEVEL_BUDGET_MS`; branch review, 22.12.2026: a
 * second 6 s after the records' 20 s could pass it). What is not counted
 * in time goes on into the cache for the next request.
 */
const LIVE_CONCURRENCY = 2
const LIVE_BUDGET_MS = 6_000
const LIVE_DEADLINE_MS = 24_000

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
  const started = Date.now()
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
  const motionBgblOf = new Map(motions.map((row) => [row.inr, records ? pickBgblIForItem(records, gp, { ityp: 'I', inr: row.inr, committeeMotion: true }) : null]))

  // „Gesetzestext seit der Einbringung" where the period's file holds
  // nothing for a decided Antrag of either kind: counted live, as it
  // arrives within its budget. The Initiativanträge whose state needs no
  // record start now, beside the records; the ones a record shows decided,
  // and every committee's motion (each is read), once read. Only for a
  // kind the period's file holds a run of: the file itself says so (a
  // period never counted is some 500 requests, `lists.md`).
  type Live = { kind: AntragKind; row: Pick<AntragListRow, 'inr' | 'status' | 'voteCarried'>; bgbl: { nummer: string; datum: string } | null }
  const liveKey = (kind: AntragKind, inr: number) => `${kind}-${inr}`
  const live = new Map<string, LiveAfterMoving>()
  const countLive = (list: Live[]) => mapWithConcurrency(list, LIVE_CONCURRENCY, async ({ kind, row, bgbl }) => {
    const found = await countAfterMovingLive(gp, kind, row.inr, bgbl?.nummer ?? null).catch(() => null)
    if (found) live.set(liveKey(kind, row.inr), found)
  })
  const wantsLive = ({ kind, row, bgbl }: Live, reading: AntragReading | undefined): boolean => {
    if (ANTRAG_AFTER_MOVING[gp]?.[kind] === undefined) return false
    const state = classifyAntrag(row, { running, promulgated: bgbl !== null, reading })
    return (state === 'decided' || state === 'promulgated') && afterMovingEntryFor(gp, kind, row.inr, bgbl?.datum ?? null) === null
  }
  const ownLive = (row: (typeof own)[number]): Live => ({ kind: 'initiativantrag', row, bgbl: bgblOf.get(row.inr) ?? null })

  // The records, as they arrive: what came within the budget counts, the
  // rest goes on into the leaf cache. Every committee's motion's record,
  // which names its committee, through the same pool and budget.
  const readings = new Map<number, AntragReading>()
  const motionReadings = new Map<number, AntragReading & { committee: string | null }>()
  const toRead = [
    ...own.filter((row) => needsReading(row, running, bgblOf.get(row.inr) !== null)).map((row) => ({ ityp: 'A' as const, row })),
    ...motions.map((row) => ({ ityp: 'I' as const, row })),
  ]
  const unread = new Set(toRead.map((t) => t.row))
  const liveSoon = countLive(own.filter((row) => !unread.has(row)).map(ownLive).filter((t) => wantsLive(t, undefined)))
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
  const liveLater = [
    ...own.filter((row) => readings.has(row.inr)).map(ownLive).filter((t) => wantsLive(t, readings.get(t.row.inr))),
    // Every motion, read or not: list 101 alone can show one decided
    // (`committeeMotionsOf` reads its state the same way).
    ...motions.map((row): Live => ({ kind: 'ausschussantrag', row, bgbl: motionBgblOf.get(row.inr) ?? null }))
      .filter((t) => wantsLive(t, motionReadings.get(t.row.inr))),
  ]
  const liveLeft = Math.min(LIVE_BUDGET_MS, started + LIVE_DEADLINE_MS - Date.now())
  await withinBudget(Promise.all([liveSoon, countLive(liveLater)]), Math.max(0, liveLeft))

  const counted = await countedSoon
  const countState = !counted ? 'failed' as const : counted.tooMany ? 'tooMany' as const : 'ok' as const
  const items = own
    .map((row) => {
      const bgbl = bgblOf.get(row.inr) ?? null
      const reading = readings.get(row.inr)
      const state = classifyAntrag(row, { running, promulgated: bgbl !== null, reading })
      const view = antragRowOf(row, state, bgbl, reading, { count: statementCountOf(counted, row.inr), state: countState })
      // What became of the text after it was moved: the committed file's
      // entry for the past (a cold period is some 500 requests); the live
      // count fills in below where it holds none.
      return state === 'decided' || state === 'promulgated' ? { ...view, afterMoving: afterMovingEntryFor(gp, 'initiativantrag', row.inr, bgbl?.datum ?? null) } : view
    })
    .concat(committeeMotionsOf(motions, {
      running,
      bgblOf: motionBgblOf,
      readings: motionReadings,
      afterMovingOf: (inr, promulgatedOn) => afterMovingEntryFor(gp, 'ausschussantrag', inr, promulgatedOn),
    }))
    // A decided row the file holds nothing for: the live count where it
    // came within its budget, dated by its day. Null otherwise: the list
    // says it was not counted this time (`afterMovingGapNotes`).
    .map((row) => {
      if (row.afterMoving !== null) return row
      const fresh = live.get(liveKey(row.kind, row.inr))
      return fresh ? { ...row, afterMoving: fresh.fact, afterMovingCountedOn: fresh.on } : row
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
    committeeMotionsUnread: periodItems === null,
    coversFrom: BGBL_AUTH_FROM,
    statementCounts: countState,
    afterMovingMeasured: afterMovingMeasuredOf(ANTRAG_AFTER_MOVING[gp]),
  }
}

/** An Antrag's count from the period's: 0 where the read holds none for it, null where there is no count. */
function statementCountOf(counted: AntragStatementCounts | null, inr: number): number | null {
  return counted && !counted.tooMany ? counted.counts[inr] ?? 0 : null
}
