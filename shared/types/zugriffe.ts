/**
 * GET /api/zugriffe — the public page-view counts. Sums per day, per kind of page (a Land's draft pages also per Land) and per referring host; nothing in
 * it can name or single out a visitor.
 */
import type { ProgrammArt } from '../utils/programme'
import type { LandCode } from './laender'

/**
 * One UTC day. Pages, the subscribed feed and calendars, and bots in three
 * columns that never overlap: a feed reader polls on a timer, so its fetches
 * are not page views and are not added to them.
 */
export interface ZugriffeTag {
  /** `YYYY-MM-DD` (UTC). */
  tag: string
  /** Reader requests for pages — every class except feed and calendars. */
  seiten: number
  /** `/feed.xml`, `/kalender.ics` and the per-draft deadline calendars. */
  feedKalender: number
  /** Requests attributed to programs, all classes together. */
  bots: number
}

/** One kind of page (a `Klasse` of `server/utils/zaehlung/klassen.ts`) since counting began. */
export interface ZugriffeSeite {
  klasse: string
  aufrufe: number
  /**
   * Only on `entwurf-land`: the same requests by Land (18.12.2026), every
   * Land of `LAND_CODES`, most first. They add up to `aufrufe`: the day file
   * counts both in one step (`erfasse`), and only a code a later release
   * dropped from `LAND_CODES` would be left out.
   */
  laender?: ZugriffeLand[]
}

export interface ZugriffeLand {
  land: LandCode
  aufrufe: number
}

export interface ZugriffeHerkunft {
  host: string
  aufrufe: number
}

/**
 * One subscription to the feed or the calendar (`aboSchluessel` in
 * `server/utils/zaehlung/abos.ts`), summed since the split began.
 */
export interface ZugriffeAbo {
  art: 'feed' | 'kalender'
  /** `bund`, `parlament`, a Land's code, or `liste` for a list's feed. */
  quelle: string
  /**
   * For `bund`, the ministry's code, or `andere` for a code the route found
   * no ministry for; for `parlament`, the half (`regierungsvorlagen`,
   * `antraege`); for `liste`, the list (`bund`, `laender` or a Land's code,
   * every filter summed). Null: the whole source.
   */
  teil: string | null
  /** The ministry's name, where `/abonnieren` offers its code; else null. */
  ministerium: string | null
  /** Reader requests, as in `ZugriffeTag.feedKalender`. */
  aufrufe: number
  /** Requests attributed to programs, feed services among them. */
  bots: number
  /**
   * Subscribers feed services stated in their user agent: for each service
   * the median of its statements on its newest day within the last seven,
   * summed over the services. Null when no service stated one, and always
   * for a list's feed, whose addresses differ by filter (`abonnentenGelten`).
   */
  abonnenten: number | null
}

export interface ZugriffeNachQuelle {
  /** The first full day counted by subscription, or null before there is one. */
  seit: string | null
  /** Most reader requests first. Every subscription with a request or a stated figure. */
  zeilen: ZugriffeAbo[]
  /** False when the ministries' names could not be read: their feeds then stand under `andere`. */
  ministerienLesbar: boolean
}

/** One kind of program, or one named provider within a kind (`shared/utils/programme.ts`). */
export interface ZugriffeProgramm {
  art: ProgrammArt
  /** A provider's code, or null for a kind counted as a whole. */
  anbieter: string | null
  aufrufe: number
}

export interface ZugriffeNachProgramm {
  /** The first full day counted by kind of program, or null before there is one. */
  seit: string | null
  /** Most requests first. */
  zeilen: ZugriffeProgramm[]
}

export interface ZugriffePayload {
  /** The first counted day, or null before anything was counted. */
  seit: string | null
  /** The three columns of `ZugriffeTag`, summed since `seit`. */
  gesamt: { seiten: number; feedKalender: number; bots: number }
  /** Every day from `seit` up to today, newest first; a day without a file reads 0. */
  tage: ZugriffeTag[]
  /** Reader requests per page class since `seit`, most first (ties in `KLASSEN` order, `sonstige` last), zeros included. */
  nachSeite: ZugriffeSeite[]
  /** The same for the feed and calendar classes. */
  nachAbo: ZugriffeSeite[]
  /** The feed and calendar requests again, by subscription, since the split began (13.12.2026). */
  nachQuelle: ZugriffeNachQuelle
  /** The program requests again, by kind of program, since the split began (15.12.2026). */
  nachProgramm: ZugriffeNachProgramm
  /** The 20 most frequent referring hosts since `seit`, each with at least `HERKUNFT_MINDESTENS` visits. */
  herkunft: ZugriffeHerkunft[]
  /** When the newest day file was written, ISO. */
  stand: string | null
}
