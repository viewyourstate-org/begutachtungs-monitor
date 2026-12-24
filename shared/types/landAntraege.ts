/**
 * What the Länder lists and a motion's page are handed about the
 * Landtag motions (19.12.2026), beside the readers' contract
 * (`LandAntrag`, `LandAntraegeResponse` in `laender.ts`): the join of a
 * motion to the law it became, which only the server can make (the
 * readers' `idOfRoute` runs there), and a motion's page.
 */
import type { LandAntraegeResponse, LandAntrag, LandCode } from './laender'

/**
 * What became of a motion beyond the register's own words, by the
 * Landesgesetzblatt (`antraegeService.ts`): the law the route RIS names
 * ties it to (`LandAntragReader.idOfRoute`), else the law the register
 * names (`LandAntrag.lgbl`). Never by title. `draftId` where that law is
 * a draft's of the Land's register: the draft's row and page then stand
 * for the motion.
 */
export interface LandAntragJoin {
  law: { year: number; number: number }
  draftId: string | null
  /**
   * How the motion was tied to the law (19.12.2026, `join.ts`): `route`,
   * the motion RIS's route of the law names (`idOfRoute`); `key`, a key
   * the route names that exactly one motion carries (Burgenland's
   * committee report, `routeKeys`); `register`, the Landesgesetzblatt the
   * register itself names for the motion. The first two are the monitor's
   * tie, the third the register's own.
   */
  by: 'route' | 'key' | 'register'
}

/** Payload of /api/laender/antraege. */
export interface LandAntraegeListResponse extends LandAntraegeResponse {
  /** The Bund period used as the window; '' where the request named a Land's own period (`landtag`). */
  gp: string
  /** The Land period used as the window (`?landtag=sbg-17`); absent for a Bund period. */
  landtag?: string
  /** Per Land, the motions of `sources` that became a law, by motion id. */
  joins: Partial<Record<LandCode, Record<string, LandAntragJoin>>>
  /**
   * Per Land, what the answer does not show of the span and why, as data
   * (`LandAntraegeReason`); the sentences are built in
   * `shared/utils/landAntraege.ts` (`landAntraegeGapNotesDe`). A Land's
   * source may be `ok` and still carry one: the span reaches before the
   * periods the monitor follows.
   */
  reasons?: Partial<Record<LandCode, LandAntraegeReason[]>>
}

/**
 * Why a Land's motions of the span are not all shown (19.12.2026):
 *
 * - `beforeFloor`: the span reaches before the first Landtag period the
 *   monitor follows, which begins on `from` (its reader's `floor`);
 * - `olderForm`: the register shows the motions brought in before `from`
 *   only in an older page form, which the monitor does not read
 *   (Burgenland's XXII. period);
 * - `joinsUnread`: RIS's Landesgesetzblatt index could not be read, so
 *   which motions became law is not known for this answer.
 */
export type LandAntraegeReason =
  | { kind: 'beforeFloor'; from: string }
  | { kind: 'olderForm'; from: string }
  | { kind: 'joinsUnread' }

/** Payload of /api/laender/:land/antrag/:id — a motion's page. */
export interface LandAntragDetail {
  antrag: LandAntrag
  /** The page that stands for it, where it became a law: the law's, or its draft's. The page answers 301 there. */
  movedTo: string | null
  /** The law it became, where joined (for the facts frame while the page has not moved yet). */
  join: LandAntragJoin | null
  /** RIS's Landesgesetzblatt index could not be read: whether the motion became law is not known (`join` null). */
  joinsUnread?: true
}

/**
 * What the 404 of a motion's page carries where the Land's register is not
 * read (24.12.2026, `closedSources.ts`): the Land, and where its register
 * stands. Whether the motion exists is not known, so nothing says it.
 */
export interface RegisterClosedData {
  registerClosed: LandCode
  registerUrl: string
}
