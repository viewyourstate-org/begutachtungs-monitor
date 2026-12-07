import type { LandCode } from './laender'

/**
 * The count behind two tables of `/datenlage` (03.12.2026): what the
 * monitor's own lists of the Länder say, counted on one day. Written by
 * `scripts/corpus/datenlage.ts` into `shared/data/datenlage.json` from saved
 * answers of `/api/laender`, never typed by hand; `shared/utils/datenlage.ts`
 * puts it into words, and `tests/datenlageRecord.test.ts` holds the states
 * kept by hand in that module against it.
 *
 * Counts only: no title, no name. A count is `n` of the `rows` of its group,
 * which stands beside it.
 */

/** The station a draft reached, as the list's `stage` says, with how many of them the monitor itself found. */
export interface DatenlageStationCount {
  rows: number
  /** The station is the monitor's join of the Land's lists (`stage.joined`). */
  joined: number
  /** Found by the monitor's own search (`stage.via === 'suche'`). */
  bySearch: number
}

/** The rows of one kind in one state of the Frist, and what each carries. */
export interface DatenlageGroupCount {
  rows: number
  /** The Frist: rows with a start, with an end, and with an end the monitor reckoned from a letter (`deadlineFrom`). */
  frist: { startedAt: number; deadline: number; deadlineFrom: number }
  /** The oldest start and the oldest end the list still holds, `YYYY-MM-DD`; null where no row has one. */
  oldest: { startedAt: string | null; deadline: string | null }
  /**
   * The Kundmachung (`stage.station === 'bgbl'`): found, found by the
   * monitor's search, of those with more than one candidate
   * (`stage.unique === false`), found from the Land's own record; and per
   * reason why a search left none (`lgblSearch`).
   */
  kundmachung: {
    found: number
    bySearch: number
    notUnique: number
    byLand: number
    /** By value of `lgblSearch`: `nicht-gefunden`, `vor-ris`, `nicht-abrufbar`, `widerlegt`. */
    lgblSearch: Record<string, number>
  }
  /**
   * The furthest station: `notFollowed` where the list carries no `stage`
   * (the monitor does not follow the Land's drafts past the Begutachtung),
   * `none` where it follows and nothing came yet (`null`), `unknown` where
   * the record could not be read.
   */
  stations: {
    notFollowed: number
    none: number
    unknown: number
    rv: DatenlageStationCount
    parlament: DatenlageStationCount
    bgbl: DatenlageStationCount
  }
  /** Rows whose list carries any document, and rows with a Textgegenüberstellung among them (`isDraftTgu`). */
  tgu: { withDocuments: number; withTgu: number }
}

/** One kind of draft: open, closed, and neither (`fristUnknown`: no Frist the monitor can read). */
export interface DatenlageKindCount {
  rows: number
  open: DatenlageGroupCount
  closed: DatenlageGroupCount
  fristUnknown: DatenlageGroupCount
}

/** A Land the answers could read, counted. */
export interface DatenlageLandCount {
  read: true
  rows: number
  gesetz: DatenlageKindCount
  verordnung: DatenlageKindCount
}

/** A Land the answers could not read: no counts, never a zero. */
export interface DatenlageLandUnread {
  read: false
}

export interface DatenlageRecord {
  /** The day the answers were fetched, `YYYY-MM-DD`. */
  date: string
  /** The periods whose lists were read. */
  gps: string[]
  /** Each answer read: the request and its rows. */
  answers: { query: string; rows: number }[]
  /** Rows after de-duplication by Land and id. */
  rows: number
  lands: Record<LandCode, DatenlageLandCount | DatenlageLandUnread>
}
