/**
 * Which subscription a fetch of `/feed.xml` or `/kalender.ics` was for
 * (13.12.2026): the same counter as the page views, split by subscription,
 * so the count says which sources are followed — the Bund, one ministry,
 * Parliament's open items or one Land — and nothing about who follows them.
 *
 * THE ROUTE NAMES THE SUBSCRIPTION, not the counter. Each route sets the key
 * (`merkeAbo`) from what it has already checked and resolved, and the
 * plugin (`server/plugins/zaehlung.ts`) reads it from the event. A second
 * reading of the address in the counter would have to follow every option
 * a route learns, and a ministry's code cannot be checked from the address
 * at all: any well-formed code answers, an empty feed for a quiet ministry.
 * Only the route knows whether the code named a ministry of the period
 * (`scopeToRessort` found its name); a code that did not is written as
 * `bund/andere`, so no word from an address reaches the day file, and the
 * keys stay a closed set: about thirty, bounded by the period's ministries.
 *
 * The key is `<klasse>:<quelle>` and, where the route takes one,
 * `/<detail>`: the ministry's code for the Bund, the half for Parliament.
 * The per-draft deadline files (`frist-kalender`) are not split: the key
 * would name the draft, and the count never says which draft someone
 * follows (`klassen.ts`).
 */
import type { H3Event } from 'h3'
import type { LandCode } from '#shared/types'
import type { ListFeedListe } from '#shared/utils/draftList/listFeed'
import type { VorlagenFeedPart } from '../feeds'

export type AboArt = 'feed' | 'kalender'

/** A ministry's code the route did not find in the period's drafts. */
export const ANDERES_MINISTERIUM = 'andere'

export type AboQuelle =
  | { quelle: 'bund'; ressort?: { code: string; bekannt: boolean } }
  | { quelle: 'parlament'; art?: VorlagenFeedPart }
  | { quelle: LandCode }
  /* A list's feed (`?liste=`, 22.12.2026) by its list alone: its filters
   * are not part of the key, so the keys stay a closed set of eleven. */
  | { quelle: 'liste'; liste: ListFeedListe }

/** The key's start for a list's feed: its subscriber counts are not kept (`abonnentenGelten`). */
export const LISTEN_FEED_PREFIX = 'feed:liste/'

export function aboSchluessel(art: AboArt, abo: AboQuelle): string {
  if (abo.quelle === 'bund') {
    if (!abo.ressort) return `${art}:bund`
    return `${art}:bund/${abo.ressort.bekannt ? abo.ressort.code.toUpperCase() : ANDERES_MINISTERIUM}`
  }
  if (abo.quelle === 'parlament') return abo.art ? `${art}:parlament/${abo.art}` : `${art}:parlament`
  if (abo.quelle === 'liste') return `${art}:liste/${abo.liste}`
  return `${art}:${abo.quelle}`
}

/** Called by the route once it has checked the address, before it answers. */
export function merkeAbo(event: H3Event, art: AboArt, abo: AboQuelle): void {
  event.context.zaehlAbo = aboSchluessel(art, abo)
}

/**
 * Whether a feed service's subscriber count is kept for a key. Not for a
 * list's feed: every filter is an address of its own, and a service states
 * its subscribers per address, so a median per day under the one key of
 * the list would mix the counts of different subscriptions.
 */
export function abonnentenGelten(key: string): boolean {
  return !key.startsWith(LISTEN_FEED_PREFIX)
}

/** The key the route set, or null for any other request. */
export function gemerktesAbo(event: H3Event): string | null {
  const key: unknown = event.context.zaehlAbo
  return typeof key === 'string' ? key : null
}
