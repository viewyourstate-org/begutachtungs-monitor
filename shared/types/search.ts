import type { FederalLaw } from './dashboard'
import type { DraftStation, DraftSummary } from './drafts'
import type { RisConsultation } from './ris'

/* ------------------------------------------------------------------ *
 * Full-text search over a period's Begutachtungen and Regierungsvorlagen
 * (the running Begutachtungen only until 10.12.2026)
 * ------------------------------------------------------------------ */

/**
 * The snippet around a hit, in three parts.
 *
 * Three parts and no finished markup: the server delivers text, the page sets
 * the mark. A `<mark>` from the server would be HTML built from user input,
 * and there is no safe version of that.
 */
export interface BegutSearchSnippet {
  before: string
  match: string
  after: string
}

/**
 * A hit as what it is: a draft — with a Gegenstand at Parliament or without.
 * No shared row type with empty fields; the two kinds differ in what EXISTS
 * about them.
 */
export type BegutSearchEntry =
  | { kind: 'draft'; draft: DraftSummary }
  | { kind: 'ris'; consultation: RisConsultation }
  /* A Regierungsvorlage RIS found (10.12.2026), as the row the list shows
     for it: its law where it is one of the list's law rows, else the Vorlage
     itself. One that a Ministerialentwurf preceded is that draft's row. */
  | { kind: 'law'; law: FederalLaw }
  | { kind: 'vorlage'; vorlage: SearchVorlage }

/** A Regierungsvorlage or a treaty's Vorlage as a hit's row: list 101's row of it. */
export interface SearchVorlage {
  gp: string
  inr: number
  /** „405 d.B." */
  citation: string
  /** Parliament's short title. */
  title: string
  /** Einlangen im Nationalrat, ISO; null where the list gives none. */
  date: string | null
  itemKind: 'regierungsvorlage' | 'staatsvertrag'
  /** Where its row stands, by list 101's status (`stationFor`), as an open Vorlage's row does. */
  station: DraftStation
  /** Open for Stellungnahmen by its own record (`getOpenVorlagen`); false outside the running period; null where the record did not answer. */
  open: boolean | null
}

export interface BegutSearchHit {
  entry: BegutSearchEntry
  /**
   * The document the word stands in: „im Entwurfstext", „in den
   * Erläuterungen", … Null when we found it in no readable document of the
   * record — RIS also searches Anhänge and PDFs that we do not parse
   * (measured: 72,2 % of hits can be named).
   */
  place: string | null
  /** The place in the document, as the document names it: „§ 5.", „Zu § 5:". */
  designation: string | null
  snippet: BegutSearchSnippet | null
  /**
   * The word stands EXCLUSIVELY in a mention of a Ressort — in a signature
   * line, a list of ministries. Until 10.12.2026 mostly the
   * Begleitschreiben's Verteiler, which the search no longer reads
   * (`docs/decisions/legal.md`).
   *
   * Every Begleitschreiben lists all ministries as recipients, so every
   * portfolio word hits every draft: „klima" returns a
   * Druckgeräteaufstellungsverordnung. Measured 21.09.2026, 3 of 7 hits for
   * „klima" are of this kind. The row stays anyway — RIS delivered the
   * record, and for the UVP-G-Novelle, which swaps the Ressort's name in
   * dozens of §§, the name IS the subject.
   */
  ministryOnly: boolean
  /**
   * False where the hit's documents were not read for a place (10.12.2026):
   * past `LOCATE_CAP`, so place and snippet are null without the documents
   * having been searched — no sentence about where the word stands.
   */
  located: boolean
}

export interface BegutSearchResponse {
  /** The query as it went to RIS — normalised, with the asterisk. */
  query: string
  /** The Gesetzgebungsperiode searched (10.12.2026; the running one until then). */
  gp: string
  /** How many Begutachtungen of the period the corpus holds, open and closed, i.e. were searched. */
  corpusSize: number
  /** How many Regierungsvorlagen of the period RIS publishes, i.e. were searched; null where they could not be. */
  vorlagenListed: number | null
  /** Hits according to RIS, including the ones we could not resolve. */
  total: number
  hits: BegutSearchHit[]
  /**
   * Regierungsvorlagen RIS found that the monitor joins to no page of its own
   * (`regvJoin.ts`): counted and said, never shown as a row.
   */
  vorlagenUnjoined: number
  /**
   * Regierungsvorlagen RIS found whose page cannot be told just now
   * (10.12.2026): the index that joins them, or the station map that leads
   * one to its draft, did not answer in time or was built incomplete. A gap
   * of the moment, never counted as „no page" (`vorlagenUnjoined`).
   */
  vorlagenUnplaced: number
  /** The Vorlagen could not be searched just now (RIS did not answer): said, never a „kommt nicht vor". */
  vorlagenUnread: boolean
  /** The Begutachtungen' hits ran past what one search reads (`BEGUT_MAX_PAGES`): said, so „kommt nicht vor" never stands on a cut. */
  truncated: boolean
  /** How many Begutachtungen one search reads at most, for the sentence that says a cut. */
  readLimit: number
  /**
   * Whether the draft hits carry their chain (the period's station map in
   * time, and a period whose links exist, `mayClaimOutcome`). Without it the
   * list does not filter its drafts by station, and neither does the page
   * its hits.
   */
  chainsKnown: boolean
}
