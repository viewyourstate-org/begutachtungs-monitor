/**
 * How many Stellungnahmen each Initiativantrag of a period has, for the
 * rows of the list and of `/bund` (15.12.2026). Until then an Antrag's row
 * left its column empty (`unasked`): its count stood on its own page only,
 * and one request per Antrag was too many for a list of a thousand.
 *
 * ONE READ PER PERIOD: list 142 with `BEZUG_ITYP: ['A']`, every
 * Stellungnahme on any Antrag of the period, counted by its parent's
 * number (`BEZUG_INR`, column 8). Measured 15.12.2026: GP XXVIII holds 799
 * such rows, one request; GP XXVII 180,709, past the 100,000 rows
 * `showAll` delivers at all. So the read is sized first, and a period
 * above `ANTRAG_STATEMENTS_CAP` is not counted here: its rows keep the
 * count on the Antrag's own page, and the list says so once
 * (`antragGapNotes`).
 *
 * What is kept is a number per Antrag and nothing else: the rows name
 * private persons and are never stored (`legal.md`, Privacy). A row whose
 * parent is not an Antrag of this period means the filter did not grip, and
 * the read is refused before it is cached, as every whole-list read is
 * (`foundations.md`, „Every whole-list read is checked against the
 * `count`").
 */
import { asNumber, asString } from './rowCells'
import { assertListHeader, fetchFilterList, type FilterListResponse } from '../upstream/parliament'
import { DERIVED_CACHE } from '../cache/base'
import { UPSTREAM_LIST_TTL_S } from '../cache/ttl'

/**
 * The most rows the period's read takes (15.12.2026): forty times the
 * running period's 799, a few megabytes, well under the 100,000 rows
 * `showAll` stops at. GP XXVII's 180,709 stay above it.
 */
export const ANTRAG_STATEMENTS_CAP = 30_000

/**
 * The counts of one period: per Antrag (`inr`) the Stellungnahmen
 * Parliament lists, an Antrag without any absent. `tooMany` where the
 * period holds more than the cap; `counts` is then empty and means nothing.
 */
export interface AntragStatementCounts {
  gp: string
  tooMany: boolean
  counts: Record<number, number>
}

/** The parent's period, number and type — list 142's columns 7, 8, 9. */
const BEZUG_GP = 7
const BEZUG_INR = 8
const BEZUG_ITYP = 9

function countOf(res: FilterListResponse): number {
  const { count } = res
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
    throw createError({ statusCode: 502, statusMessage: 'Stellungnahmen-Liste ohne Gesamtzahl geliefert (Liste 142)' })
  }
  return count
}

/**
 * The counts from the rows of one whole read: each row must name an
 * Antrag of the period as its parent, and the rows must be as many as the
 * answer's own `count`. Pure: `tests/antragStatementCounts.test.ts`.
 */
export function countByAntrag(rows: readonly unknown[], gp: string, count: number): Record<number, number> {
  if (rows.length !== count) {
    throw createError({ statusCode: 502, statusMessage: `Stellungnahmen-Liste unvollständig geliefert (${rows.length} von ${count} Zeilen)` })
  }
  const counts: Record<number, number> = {}
  for (const row of rows) {
    const inr = Array.isArray(row) ? asNumber(row[BEZUG_INR]) : Number.NaN
    if (!Array.isArray(row) || asString(row[BEZUG_GP]).trim() !== gp || asString(row[BEZUG_ITYP]).trim() !== 'A' || !Number.isInteger(inr) || inr < 1) {
      throw createError({ statusCode: 502, statusMessage: `Upstream-Filter hat nicht gegriffen (Liste 142, Anträge der GP ${gp})` })
    }
    counts[inr] = (counts[inr] ?? 0) + 1
  }
  return counts
}

export const getAntragStatementCounts = defineCachedFunction(
  async (gp: string): Promise<AntragStatementCounts> => {
    const body = { BEZUG_GP_CODE: [gp], BEZUG_ITYP: ['A'] }
    const head = await fetchFilterList(142, body, {}, { all: false })
    assertListHeader(142, head)
    const total = countOf(head)
    if (total > ANTRAG_STATEMENTS_CAP) return { gp, tooMany: true, counts: {} }
    const whole = (head.rows ?? []).length >= total ? head : await fetchFilterList(142, body)
    if (whole !== head) assertListHeader(142, whole)
    return { gp, tooMany: false, counts: countByAntrag(whole.rows ?? [], gp, countOf(whole)) }
  },
  {
    name: 'antrag-statement-counts',
    base: DERIVED_CACHE,
    getKey: (gp: string) => gp,
    maxAge: UPSTREAM_LIST_TTL_S,
    swr: false,
  },
)
