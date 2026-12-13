/**
 * Which subscription a fetch of `/feed.xml` or `/kalender.ics` was for
 * (13.12.2026): the same counter as the page views, split by the address's
 * own options, so the count says which sources are followed — the Bund,
 * one ministry, Parliament's open items or one Land — and nothing about
 * who follows them.
 *
 * The key is built from the options the routes accept and nothing else:
 * `<klasse>:<quelle>` and, where the route takes one, `/<detail>` — the
 * ministry's code for the Bund (`?ressort=`), the half for Parliament
 * (`?art=`). Only answered requests are counted (`server/plugins/zaehlung.ts`),
 * and the routes answer an unknown source, ministry or half with a 404, so
 * a key names a subscription that exists. The one open vocabulary is the
 * ministry's code: any well-formed code answers, an empty calendar for a
 * quiet ministry. The day's cap (`ABOS_HOECHSTENS` in `tag.ts`) bounds it.
 *
 * The per-draft deadline files (`frist-kalender`) are not split: the key
 * would name the draft, and the count never says which draft someone
 * follows (`klassen.ts`).
 */
import { LAND_CODES } from '#shared/utils/laender'
import { firstQueryValue } from '#shared/utils/queryParams'
import { VORLAGEN_FEED_PARTS } from '../feeds'
import { RESSORT_RE } from '../ressortScope'
import type { Klasse } from './klassen'

export type AboKlasse = Extract<Klasse, 'feed' | 'kalender'>

export function istAboKlasse(klasse: Klasse): klasse is AboKlasse {
  return klasse === 'feed' || klasse === 'kalender'
}

/**
 * The subscription key of an answered fetch, read as the routes read the
 * address (`feedSourceOf`, `feed.xml.get.ts`, `kalender.ics.get.ts`): an
 * option a route ignores is ignored here too (`?art=` outside Parliament).
 * Null for options no route answers, which only a request the routes
 * refused can carry; such a request is not counted at all.
 */
export function aboSchluessel(klasse: AboKlasse, query: Record<string, unknown>): string | null {
  const quelle = firstQueryValue(query.quelle) ?? 'bund'
  const ressort = firstQueryValue(query.ressort)
  if (quelle === 'bund') {
    if (ressort === undefined) return `${klasse}:bund`
    return RESSORT_RE.test(ressort) ? `${klasse}:bund/${ressort.toUpperCase()}` : null
  }
  if (ressort !== undefined) return null
  if (quelle === 'parlament') {
    if (klasse !== 'feed') return null
    const art = firstQueryValue(query.art)
    if (art === undefined) return 'feed:parlament'
    return (VORLAGEN_FEED_PARTS as readonly string[]).includes(art) ? `feed:parlament/${art}` : null
  }
  return (LAND_CODES as readonly string[]).includes(quelle) ? `${klasse}:${quelle}` : null
}
