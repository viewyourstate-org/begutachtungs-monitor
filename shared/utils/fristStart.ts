/**
 * Which day a federal Ministerialentwurf's Begutachtungsfrist began — the one
 * rule, for the server that attaches it, the pages that count with it and
 * the corpus scripts that measure it.
 *
 * DECIDED 28.11.2026 (maintainer): the Frist is counted from the start the
 * ministry recorded in RIS (`BeginnBegutachtungsfrist`, `RisMapRow.risBeginn`
 * of the record the shipped join `joinRisToMe` pairs with the draft), and
 * from Parliament's Einlangen only where RIS has no record. § 9 Abs. 3
 * WFA-Grundsatz-Verordnung speaks of the Frist the ministry sets and the
 * invited bodies have at their disposal; they are invited when the ministry
 * sends the draft out, and Parliament logs it when it arrives there. Of the
 * 164 paired drafts of GP XXVIII, 141 start the same day in both sources, 21
 * earlier in RIS (up to 18 days: 12/ME was sent out 11.04.2025 and logged
 * 29.04.) and 2 one day later. The END stays Parliament's Fristende.
 *
 * PURE MODULE — no imports, so the app, the server, the tests and the
 * corpus scripts run the same lines.
 */

/**
 * The day a federal draft's Frist began: the start the ministry recorded in
 * RIS where the join pairs the draft with a record, else Parliament's
 * Einlangen. Null only where neither is known.
 */
export function fristStartOf(arrivedAt: string | null | undefined, risBeginn: string | null | undefined): string | null {
  return risBeginn || arrivedAt || null
}

/**
 * For a draft object: `fristStart` where the server attached RIS's start,
 * else `arrivedAt`. Every place that computes or shows the length, the class
 * or the date range of a list-81 draft's Frist asks this, never
 * `risDraft.risBeginn` or `arrivedAt` directly.
 */
export function draftFristStart(d: { arrivedAt?: string | null; fristStart?: string | null }): string | null {
  return fristStartOf(d.arrivedAt, d.fristStart)
}
