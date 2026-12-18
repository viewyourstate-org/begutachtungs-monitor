import type { AfterMoving } from '../utils/antragAfterMoving'

/**
 * Every selbständiger Antrag on a Bundesgesetz of one period (list 101,
 * `ITYP A`, `ART A`) — the rows of the list's option „Alle Initiativanträge"
 * (`/api/antraege`, decision 1 of 14.11.2026).
 *
 * A procedural state per row, and since 17.12.2026 who moved it, by the
 * Klubs Parliament records for the movers (`moverClubs`, maintainer's
 * decision): never a deputy, never a count per Klub (the framing rule,
 * `docs/decisions/framing.md`). How each state is decided:
 * `server/utils/parliament/antraege.ts`.
 */

/**
 * Where an Antrag stands.
 *
 *  - `open` — the Nationalrat takes Stellungnahmen on it: its own
 *    `statementsstate` read `1` and its period runs. Verified per item.
 *  - `pending` — still in the house, its flag read and not `1`.
 *  - `pending-unverified` — still in the house, its flag not read in time:
 *    no claim either way.
 *  - `rejected` — Parliament's record says „abgelehnt": a negative committee
 *    report adopted, or a second reading that failed.
 *  - `withdrawn` — „Zurückgezogen".
 *  - `merged` — „Miterledigt" with another item: dealt with in another
 *    report, no decision of its own. Never `rejected`, never `lapsed`
 *    (`shared/utils/miterledigung.ts`).
 *  - `decided` — the third-reading vote carried (list 101's `VOTE`), no
 *    Kundmachung found.
 *  - `promulgated` — RIS names the Antrag on a Teil-I Kundmachung.
 *  - `lapsed` — the period ended while it was still in the house.
 *  - `ended` — erledigt (list status `5`) and nothing above could be read:
 *    the weakest state the list column carries.
 */
export type AntragState =
  | 'open'
  | 'pending'
  | 'pending-unverified'
  | 'rejected'
  | 'withdrawn'
  | 'merged'
  | 'decided'
  | 'promulgated'
  | 'lapsed'
  | 'ended'

export interface AntragRow {
  gp: string
  inr: number
  /** „497/A". */
  citation: string
  /** Parliament's short title, the movers' clubs taken off (`mapAntragRow`). */
  title: string
  /**
   * The Klubs whose members moved it, as a set in German collation („NEOS,
   * ÖVP, SPÖ"), read off the suffix list 101 appends to the Betreff
   * (`clubsOfBetreff`, 17.12.2026). Null where the Betreff carries none:
   * the row then names no Klub and the Bund's list says why (`antragMoversGapDe`).
   */
  moverClubs: string[] | null
  /** Einlangen, ISO; '' where upstream has none. */
  date: string
  parliamentUrl: string
  state: AntragState
  /** The Kundmachung, where `promulgated`. */
  bgbl: { number: string; date: string } | null
  /** The item a `merged` Antrag was miterledigt with, as Parliament cites
   *  it („1637 d.B."); null where the record names none. */
  mergedWith: string | null
  /** Parliament's topics (list 101's `THEMEN`, 15.12.2026): absent unknown, `[]` not tagged yet. */
  topics?: string[]
  /**
   * The Stellungnahmen Parliament lists on it (15.12.2026,
   * `getAntragStatementCounts`): 0 where none. Null where the period's
   * count failed or was not made (`statementCountState`), never a 0 then.
   */
  statementCount: number | null
  /** How the period's count was read; the row says why it has none (`viewOfAntrag`). */
  statementCountState: AntragStatementCountState
  /**
   * What became of its text after it was moved (18.12.2026,
   * `shared/utils/antragAfterMoving.ts`): on a decided or promulgated
   * Antrag the period's file entry, null where the file holds none for it
   * (decided after the file's day, or the period not in the file); absent
   * on every other state, which has no later text to speak of.
   */
  afterMoving?: AfterMoving | null
}

/**
 * How the period's Stellungnahmen were counted (15.12.2026): `ok` every row
 * carries its number; `failed` the read did not answer, `tooMany` the period
 * holds more than one read can take (GP XXVII). The rows then carry none,
 * and the list says why (`antragGapNotes`).
 */
export type AntragStatementCountState = 'ok' | 'failed' | 'tooMany'

export interface AntraegeResponse {
  gp: string
  /** Whether the period runs — the only one in which a row can be `open`. */
  running: boolean
  items: AntragRow[]
  /**
   * The BGBl Jahrgänge could not be read: no row is `promulgated`, and a
   * carried vote reads `decided` — true, but short of the Kundmachung. The
   * list says so. Only a read that failed: a period before `coversFrom` is
   * no failure and leaves it false.
   */
  bgblUnread: boolean
  /**
   * The first day the Bundesgesetzblatt in RIS holds (ISO, `BGBL_AUTH_FROM`):
   * a period that ended before it cannot say whether an Antrag was
   * promulgated, one that began before it cannot for its early Anträge
   * (`periodAgainstSource`). Structural, not a failure — the list says so in
   * other words than „gerade nicht abrufbar".
   */
  coversFrom: string
  /** How the rows' `statementCount` was read (15.12.2026). */
  statementCounts: AntragStatementCountState
  /** The day the period's file of `afterMoving` was written (ISO), null where the file holds no such period. */
  afterMovingMeasured: string | null
}
