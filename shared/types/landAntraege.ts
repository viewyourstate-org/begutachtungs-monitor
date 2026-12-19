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
   * Per Land whose source is `notFollowed` because its reader does not
   * follow the span (`LandAntragNotFollowedError`), what is not followed,
   * as the rest of a „Nicht im Monitor" sentence („die Anträge im Landtag
   * vor der XXII. Gesetzgebungsperiode").
   */
  reasons?: Partial<Record<LandCode, string>>
}

/** Payload of /api/laender/:land/antrag/:id — a motion's page. */
export interface LandAntragDetail {
  antrag: LandAntrag
  /** The page that stands for it, where it became a law: the law's, or its draft's. The page answers 301 there. */
  movedTo: string | null
  /** The law it became, where joined (for the facts frame while the page has not moved yet). */
  join: LandAntragJoin | null
}
