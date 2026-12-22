/**
 * Whose Stellungnahmen at the Nationalrat or the Bundesrat a block shows,
 * and the noun that names the item in its heading, its link, its credit
 * and its gap („Stellungnahmen zum Antrag"). One table, so the heading and
 * the gap sentence cannot name the item apart (22.12.2026; in
 * `RvStatements` until then).
 *
 * Pure module: vitest reads it directly.
 */
import { gapDe } from '#shared/utils/gaps'

export type StatementsItem = 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag' | 'petition' | 'buergerinitiative' | 'volksbegehren' | 'petition-bundesrat'

/** „Stellungnahmen zum Antrag": the noun per item. */
export const STATEMENTS_NOUN_DE: Readonly<Record<StatementsItem, string>> = {
  rv: 'zur Regierungsvorlage',
  antrag: 'zum Antrag',
  ausschussantrag: 'zum Ausschussantrag',
  bundesratsantrag: 'zum Gesetzesantrag',
  petition: 'zur Petition',
  buergerinitiative: 'zur Bürgerinitiative',
  volksbegehren: 'zum Volksbegehren',
  'petition-bundesrat': 'zur Petition',
}

/**
 * The gap where an item's Stellungnahmen could not be asked
 * (`ItemStatements`): „Gerade nicht abrufbar: die Stellungnahmen zum
 * Antrag."
 */
export function statementsUnavailableDe(item: StatementsItem): string {
  return gapDe('unavailable', `die Stellungnahmen ${STATEMENTS_NOUN_DE[item]}.`)
}
