import { gpOfDay } from './gp'

/**
 * The Klubs whose parties formed the federal government, per legislative
 * period (17.12.2026, maintainer's decision). Configuration, not logic:
 * a copy for another country, or the next period, changes this table and
 * nothing else.
 *
 * What it is used for, and only for that (18.12.2026): to choose which
 * recorded set of movers `/bund`'s block of open motions collects and its
 * link sets in „Eingebracht von" (`openMotionsPreview`, `motionsQuery` in
 * `app/utils/levelPages.ts`). Only `/bund` reads it; the list's select
 * offers every recorded set by name and knows no government. It never
 * attributes an act: a row names the Klubs Parliament records for its
 * movers (`AntragRow.moverClubs`), never „the government" or a coalition
 * (`docs/decisions/framing.md`, „A Klub is named where the source names
 * it").
 *
 * Source, read 17.12.2026: Bundeskanzleramt, „Regierungen seit 1945"
 * (`BKA_REGIERUNGEN` in `shared/utils/quellenAdressen.ts`, the address's one
 * home; `/bund`'s block names it):
 * Regierung Bierlein 03.06.2019 to 07.01.2020 (no party named); Kurz II from
 * 07.01.2020, Schallenberg from 11.10.2021, Nehammer from 06.12.2021 and the
 * einstweilige Regierung Schallenberg from 10.01.2025, each ÖVP and Die
 * Grünen with one non-party minister; Regierung Stocker since 03.03.2025,
 * ÖVP, SPÖ and NEOS. The periods' first days are `GP_STARTS`'.
 *
 * Each span runs from its day to the next span's; the names are the Klubs'
 * as the site writes them (`CLUB_NAMES`), in German collation. A span
 * without Klubs is a government no Klub formed.
 *
 * THE RULE (maintainer's decision 18.12.2026): the block and its link
 * use the period's LAST span (`governingKlubsOf`) and collect the Anträge
 * whose recorded set is exactly its Klubs, whatever day they came in. Not
 * a part of the set: in GP XXVIII the only Anträge of part of NEOS, ÖVP and
 * SPÖ (4/A, 21/A, 22/A) came in before that government took office, and a
 * Klub acting alone is not the majority's vehicle the block is for; its
 * set has its own option in the list's select. Not a cut by Einlangen: six Anträge of exactly NEOS,
 * ÖVP and SPÖ came in on 26.02.2025, five days before the government took
 * office, and would be lost. Not a set with other Klubs beside them: a
 * motion signed beyond the majority is no majority's vehicle. Measured
 * 17.12.2026 over GP XXVIII's 196 Anträge: 65 of exactly the set, 3 of part
 * of it, 10 of it with others. The heading names the Klubs it collects, so
 * what it shows stays exactly what it says.
 */

/** One government's span within a period. */
export interface GoverningSpan {
  /** The first day, ISO. */
  from: string
  /** The Klubs of its parties, in German collation; empty where no Klub formed it. */
  klubs: readonly string[]
}

export const GOVERNING_KLUBS: Readonly<Record<string, readonly GoverningSpan[]>> = {
  XXVII: [
    { from: '2019-10-23', klubs: [] },
    { from: '2020-01-07', klubs: ['GRÜNE', 'ÖVP'] },
  ],
  XXVIII: [
    { from: '2024-10-24', klubs: ['GRÜNE', 'ÖVP'] },
    { from: '2025-03-03', klubs: ['NEOS', 'ÖVP', 'SPÖ'] },
  ],
}

/**
 * The Klubs of the period's last government — in a running period the one
 * in office — or null where the table holds none for the period. The set
 * `/bund`'s block collects by (see the rule above).
 */
export function governingKlubsOf(gp: string, table: Readonly<Record<string, readonly GoverningSpan[]>> = GOVERNING_KLUBS): readonly string[] | null {
  const last = table[gp]?.at(-1)
  return last?.klubs.length ? last.klubs : null
}

/**
 * The period whose governing Klubs a page collects by: the one the reader
 * chose, else the one the Anträge answered for, else the calendar's
 * running one (`gpOfDay`). `/bund` asks it, so its block's heading and
 * link stand from the first paint, even where the answers that name the
 * periods did not come.
 */
export function governingGpOf(o: { chosen?: string | null; answered?: string | null; today: string }): string {
  return o.chosen || o.answered || gpOfDay(o.today) || ''
}
