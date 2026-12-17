import { gpOfDay } from './gp'

/**
 * The Klubs whose parties formed the federal government, per legislative
 * period (17.12.2026, maintainer's decision). Configuration, not logic:
 * a copy for another country, or the next period, changes this table and
 * nothing else.
 *
 * What it is used for, and only for that: to choose which recorded sets of
 * movers the Bund's list collects under one option of „Eingebracht von"
 * and `/bund`'s preview of open motions (`app/utils/movers.ts`). It never
 * attributes an act: a row names the Klubs Parliament records for its
 * movers (`AntragRow.moverClubs`), never „the government" or a coalition
 * (`docs/decisions/framing.md`, „A Klub is named where the source names
 * it").
 *
 * Source, read 17.12.2026: Bundeskanzleramt, „Regierungen seit 1945"
 * (https://www.bundeskanzleramt.gv.at/bundeskanzleramt/geschichte/regierungen-seit-1945.html):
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
 * THE LIMIT, named: the option and the preview use the period's LAST span
 * (`governingKlubsOf`) and collect by the recorded set, whatever day an
 * Antrag came in. In GP XXVIII ÖVP and GRÜNE governed until 03.03.2025, so
 * an open Antrag of GRÜNE and ÖVP from those months is not collected, and
 * one of the ÖVP alone from them is. A cut by Einlangen would have to label
 * the option with two sets of Klubs and two spans, for a handful of Anträge
 * of the first four months; the label names the Klubs it collects, so what
 * it shows stays exactly what it says.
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
 * the option and the preview collect by (see the limit above).
 */
export function governingKlubsOf(gp: string, table: Readonly<Record<string, readonly GoverningSpan[]>> = GOVERNING_KLUBS): readonly string[] | null {
  const last = table[gp]?.at(-1)
  return last?.klubs.length ? last.klubs : null
}

/**
 * Whether a recorded set of movers lies within the governing Klubs: one
 * Klub or more, every one of them among those Klubs (maintainer's decision
 * 17.12.2026: an Antrag of part of the coalition counts too). A set that
 * could not be read, or names none, never does.
 */
export function movedWithin(movers: readonly string[] | null | undefined, klubs: readonly string[]): boolean {
  return !!movers?.length && movers.every((k) => klubs.includes(k))
}

/**
 * The period whose governing Klubs a page collects by: the one the reader
 * chose, else the one the Anträge answered for, else the calendar's
 * running one (`gpOfDay`). The Bund's list and `/bund` both ask it, so a
 * link from one to the other filters from the first paint, and does even
 * where the drafts' answers that name the periods did not come.
 */
export function governingGpOf(o: { chosen?: string | null; answered?: string | null; today: string }): string {
  return o.chosen || o.answered || gpOfDay(o.today) || ''
}
