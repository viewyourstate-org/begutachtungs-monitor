/**
 * GET /api/zugriffe — the public page-view counts. Sums per day, per kind of page and per referring host; nothing in
 * it can name or single out a visitor.
 */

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
  /**
   * `bund`, `parlament`, a Land's code, or `andere`: a ministry's
   * subscription whose code `/abonnieren` does not offer, or one past the
   * day's cap of keys.
   */
  quelle: string
  /** For `bund`, the ministry's name (null: the whole Bund); for `parlament`, the half (`regierungsvorlagen`, `antraege`; null: both). */
  teil: string | null
  /** Reader requests, as in `ZugriffeTag.feedKalender`. */
  aufrufe: number
  /**
   * Subscribers feed services stated in their user agent: each service's
   * newest figure within the last seven days, summed over the services.
   * Null when no service stated one.
   */
  abonnenten: number | null
}

export interface ZugriffeNachQuelle {
  /** The first full day counted by subscription, or null before there is one. */
  seit: string | null
  /** Most requests first. Only subscriptions with a request or a stated figure. */
  zeilen: ZugriffeAbo[]
  /** False when the ministries' names could not be read: their feeds then stand under `andere`. */
  ministerienLesbar: boolean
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
  /** The 20 most frequent referring hosts since `seit`, each with at least `HERKUNFT_MINDESTENS` visits. */
  herkunft: ZugriffeHerkunft[]
  /** When the newest day file was written, ISO. */
  stand: string | null
}
