/**
 * How many Stellungnahmen each Initiativantrag of a period has, for the
 * rows of the list and of `/bund` (15.12.2026). Until then an Antrag's row
 * left its column empty (`unasked`): its count stood on its own page only,
 * and one request per Antrag was too many for a list of a thousand.
 *
 * ONE READ PER PERIOD (maintainer): list 142 with `BEZUG_ITYP: ['A']`, every
 * Stellungnahme on any Antrag of the period, counted by its parent's
 * number (`BEZUG_INR`, column 8). Measured 15.12.2026: GP XXVIII holds 799
 * such rows, two requests (the sizing answer, then the whole list);
 * GP XXVII 180,709, past the 100,000 rows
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
 * `count`"): the read and its checks are the Stellungnahmen's own
 * (`readWholeList142`), glitch retry included. A failed read gives no number,
 * never a 0.
 */
import { asNumber, asString } from './rowCells'
import { BEZUG_GP_COLUMN, BEZUG_INR_COLUMN, BEZUG_ITYP_COLUMN } from './list142'
import { listCountOf, readWholeList142 } from './statements'
import { assertListHeader, fetchFilterList } from '../upstream/parliament'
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

/** The Antrag a row of the period's read belongs to, or null where the filter did not grip. */
function antragOf(row: unknown, gp: string): number | null {
  if (!Array.isArray(row)) return null
  const inr = asNumber(row[BEZUG_INR_COLUMN])
  const ok = asString(row[BEZUG_GP_COLUMN]).trim() === gp && asString(row[BEZUG_ITYP_COLUMN]).trim() === 'A' && Number.isInteger(inr) && inr >= 1
  return ok ? inr : null
}

/** Every row names an Antrag of the period as its parent — or a 502, before anything is counted or cached. */
export function assertAntragRows(rows: readonly unknown[], gp: string): void {
  if (rows.some((row) => antragOf(row, gp) === null)) {
    throw createError({ statusCode: 502, statusMessage: `Upstream-Filter hat nicht gegriffen (Liste 142, Anträge der GP ${gp})` })
  }
}

/** The rows per Antrag, of rows `assertAntragRows` let through. Pure: `tests/antragStatementCounts.test.ts`. */
export function countByAntrag(rows: readonly unknown[], gp: string): Record<number, number> {
  const counts: Record<number, number> = {}
  for (const row of rows) {
    const inr = antragOf(row, gp)
    if (inr !== null) counts[inr] = (counts[inr] ?? 0) + 1
  }
  return counts
}

export const getAntragStatementCounts = defineCachedFunction(
  async (gp: string): Promise<AntragStatementCounts> => {
    const body = { BEZUG_GP_CODE: [gp], BEZUG_ITYP: ['A'] }
    const head = await fetchFilterList(142, body, {}, { all: false })
    assertListHeader(142, head)
    const total = listCountOf(head)
    if (total > ANTRAG_STATEMENTS_CAP) return { gp, tooMany: true, counts: {} }
    if (total === 0) return { gp, tooMany: false, counts: {} }
    const rows = await readWholeList142(body, head, (r) => assertAntragRows(r, gp))
    return { gp, tooMany: false, counts: countByAntrag(rows, gp) }
  },
  {
    name: 'antrag-statement-counts',
    base: DERIVED_CACHE,
    getKey: (gp: string) => gp,
    maxAge: UPSTREAM_LIST_TTL_S,
    swr: false,
  },
)
