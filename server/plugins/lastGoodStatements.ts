/**
 * Deletes from the stored lists of Stellungnahmen, once at start, every name
 * today's classifier withholds (25.12.2026; `utils/parliament/lastgood.ts`,
 * `sweepLastGoodStatements`). No timer: the classifier only changes with a
 * new start.
 *
 * It says in the journal how many names went, never which.
 */
import { sweepLastGoodStatements } from '../utils/parliament/lastgood'

export default defineNitroPlugin(() => {
  void sweepLastGoodStatements().then(({ records, names, failed }) => {
    if (names > 0) console.info(`[last-good] deleted ${names} names today's classifier withholds from ${records} records`)
    if (failed > 0) console.warn(`[last-good] ${failed} stored files could not be checked for names that are withheld today`)
  })
})
