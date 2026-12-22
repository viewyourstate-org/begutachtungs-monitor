/**
 * An Initiativantrag that is one draft, on the draft's page (22.12.2026,
 * `MotionRecord.sole`, docs/decisions/routes.md „One law's path, one
 * page"): what its own page showed, which now leads here. The laws it
 * changes beyond the draft are the comparison's sentence (`mergedLawsNote`),
 * not said a second time.
 */
import { gapDe } from '#shared/utils/gaps'

/** The Antrag's Stellungnahmen could not be asked just now. */
export const STATEMENTS_UNAVAILABLE_DE = gapDe('unavailable', 'die Stellungnahmen zum Antrag.')
