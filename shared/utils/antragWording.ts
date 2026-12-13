/**
 * What the wording check of Anträge read, by period (13.12.2026): written
 * by `pnpm corpus:antrag-wording` (`scripts/corpus/antragWording.ts`) into
 * `shared/data/antrag-wording.json`, read by the list of laws without a
 * Begutachtung (`wordingClears` in `server/utils/ris/skippedLaws.ts`). A
 * period the file does not hold, and a pair it does not cover, keeps the
 * title's doubt.
 */
import antragWording from '../data/antrag-wording.json'

/**
 * One period: the Anträge and drafts whose Gesetzestext the check read and
 * could judge, and per Antrag the drafts it shares a passage of
 * `SHARED_PASSAGE` words with, word for word.
 */
export interface AntragWording {
  motions: readonly number[]
  drafts: readonly number[]
  sharedPassage: Readonly<Record<string, readonly number[]>>
}

export const ANTRAG_WORDING: Readonly<Record<string, AntragWording | undefined>> = antragWording
