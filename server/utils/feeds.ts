/**
 * RSS 2.0 and iCalendar (RFC 5545) feed builders — the "subscribe" layer
 * (feeds now, e-mail alerts later).
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports, so vitest can
 * execute it directly. Both builders are deterministic for a given item
 * list: no `Date.now()`, all timestamps derive from item data — including
 * the RSS descriptions (absolute dates, never "noch N Tage" countdowns:
 * guid-keyed readers freeze the first-seen text forever, content-tracking
 * readers would surface daily phantom updates). Deterministic bodies are
 * also what make the routes' ETag/304 handling effective.
 */
import type { DraftSummary, LandCode, LandConsultation, LandEntryWithoutNumber, OpenVorlage, RisConsultation } from '../../shared/types'
import { RSS_MAX_ITEMS } from '../../shared/utils/feedCap'
import { formatDateDe } from '../../shared/utils/format'
import { RIS_KIND_LABEL, risFilingNote } from '../../shared/utils/risConsultations'
import { LAND_CODES, LAND_LAW_DRAFTS_CLOSED, LAND_NAME, landDraftPath } from '../../shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  BUND_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LAENDER_PATH,
  landListPath,
} from '../../shared/utils/levelPaths'
import { landDraftDate } from '../../shared/utils/draftOrder'
import { withoutNumberCalendarDe } from '../../shared/utils/landWithoutNumber'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH } from '../../shared/utils/visionAddress'
import { draftPath, itemPath, risDraftPath } from '../../shared/utils/procedureRoot'
import { SITE_NAME, SITE_NAME_INTRODUCED_DE } from '../../shared/utils/siteName'
import { SECOND_ROUND_CLAUSE, openVorlageWordDe, vorlageOfParliamentUrl } from '../../shared/utils/secondRound'

/** Draft page URL inside the monitor. */
function pageUrl(siteUrl: string, item: DraftSummary): string {
  return `${siteUrl}${draftPath(item.gp, item.inr)}`
}

/**
 * Page URL of a Begutachtung without a parliamentary Gegenstand — the same
 * namespace as a draft's since 18.09.2026, told apart by the RIS id instead
 * of by a second path. The feed UIDs below deliberately derive from neither
 * page's address, so a move (25.12.2026 the last) costs subscribers nothing.
 */
function risPageUrl(siteUrl: string, item: RisConsultation): string {
  return `${siteUrl}${risDraftPath(item.id)}`
}

/**
 * FROZEN — the feed UID domain token. Deliberately NOT derived from siteUrl:
 * UIDs must survive a domain move or product rename, otherwise every
 * subscriber gets 132 duplicate events after the switch. Treat as opaque.
 */
export const FEED_UID_DOMAIN = 'begutachtungs-monitor.at'

/**
 * ONE identity per Entwurf, in both feeds: the RSS guid and the ICS UID are
 * the same string. It is built from gp and inr, never from the URL — a
 * subscriber's read-state must not depend on our route scheme, which is
 * exactly what the rename of the detail route would otherwise have cost
 * them.
 */
const feedUid = (item: DraftSummary) =>
  `me-${item.gp}-${item.inr}@${FEED_UID_DOMAIN}`

/**
 * The same identity rule for a Begutachtung without a Gegenstand: built from
 * the RIS document ID, which is the only stable handle these records have —
 * they carry no Geschäftszahl. The `ris-` prefix keeps the two namespaces
 * apart forever, so a subscriber's read-state cannot collide.
 */
const risFeedUid = (item: RisConsultation) => `ris-${item.id}@${FEED_UID_DOMAIN}`

/**
 * The same rule once more for a Land's draft (22.10.2026): built from the
 * Land and its own number (`sbg-35442`, `ooe-2026-16124`), never from our
 * route. The `land-` prefix keeps it apart from both namespaces above.
 */
const landFeedUid = (item: LandConsultation) => `land-${item.id}@${FEED_UID_DOMAIN}`

/**
 * One entry, whatever it came from — the shape both builders sort and print.
 *
 * Introduced so the Verordnungsentwürfe reach the feeds by the same path as
 * the Ministerialentwürfe rather than by a parallel one: a subscriber asked
 * for "what is in Begutachtung", and answering that with only Parliament's
 * half is the very claim this work exists to correct.
 */
export interface FeedEntry {
  uid: string
  url: string
  /** Leading text of the RSS title, before the Frist suffix. */
  title: string
  /** The RSS description line and the ICS DESCRIPTION prefix. */
  meta: string
  /** ISO date the item first appeared; '' when upstream has none. */
  publishedAt: string
  /**
   * The day the feed orders it by: `publishedAt`, or for a Land's draft
   * without a start the date the list places it by (`landDraftDate`). Never
   * printed as a pubDate — that day is not when it appeared.
   */
  sortDate: string
  /** The Frist still runs: such an entry is never cut from the feed. */
  running: boolean
  deadline: string | null
  /** SUMMARY of the calendar event. */
  calendarSummary: string
  /**
   * DESCRIPTION of the calendar event, before the URL. Kept separate from
   * `meta`: the RSS description leads with the Frist, which is the fact a
   * reader triages by — inside a calendar entry ON that date it would only
   * repeat what the event already is.
   */
  calendarDescription: string
  /** Stable tie-break within one date. */
  tieBreak: string
}

/** What an RSS item needs of an entry; a calendar's fields only where there is a Frist. */
export type RssEntry = Omit<FeedEntry, 'calendarSummary' | 'calendarDescription'>

export function draftEntry(siteUrl: string, item: DraftSummary): FeedEntry {
  // Every Ressort that sent it, in the fold's order: a jointly issued Entwurf
  // stands in list 81 once per Ressort, and naming only the lead made the
  // sender of 302/ME a function of upstream's row order
  // (`parliament/draftList.ts`). The feed's own separator, because here the
  // ministries are one field among several rather than a prose line.
  const ministries = [item.ministryName, ...item.coMinistries.map((m) => m.name)].join(' · ')
  return {
    uid: feedUid(item),
    url: pageUrl(siteUrl, item),
    title: `${item.citation}: ${item.title}`,
    // No statement count: guid-keyed readers freeze first-seen text, and the
    // count is near zero at publication — frozen forever.
    meta: [
      ministries,
      item.deadline ? `Frist bis ${formatDateDe(item.deadline)}` : 'Ohne Frist',
    ].join(' · '),
    publishedAt: item.arrivedAt,
    sortDate: item.arrivedAt,
    running: item.active,
    deadline: item.deadline,
    calendarSummary: `Frist: ${item.title} (${item.citation})`,
    calendarDescription: ministries,
    tieBreak: String(item.inr).padStart(9, '0'),
  }
}

function risEntry(siteUrl: string, item: RisConsultation): FeedEntry {
  const kind = RIS_KIND_LABEL[item.kind]
  return {
    uid: risFeedUid(item),
    url: risPageUrl(siteUrl, item),
    // The type word leads, where a Ministerialentwurf has its citation:
    // in a reader's list view it is the only thing that says why this
    // entry has no Stellungnahmen and no parliamentary page.
    title: `${kind}: ${item.title}`,
    meta: [
      item.ministryName,
      item.deadline ? `Frist bis ${formatDateDe(item.deadline)}` : 'Ohne Frist',
      risFilingNote(item.active),
    ].join(' · '),
    publishedAt: item.startedAt ?? '',
    sortDate: item.startedAt ?? '',
    running: item.active,
    deadline: item.deadline,
    calendarSummary: `Frist: ${item.title} (${kind})`,
    // The ministry AND the reason there is no parliament page: a calendar
    // entry is often read without the page behind it, and "send it where?"
    // is the only open question these procedures leave.
    calendarDescription: `${item.ministryName} – ${risFilingNote(item.active)}`,
    tieBreak: item.id,
  }
}

export function landEntry(siteUrl: string, item: LandConsultation): FeedEntry {
  const kind = RIS_KIND_LABEL[item.kind]
  const land = `Land ${LAND_NAME[item.land]}`
  // Where it goes is on the draft's page: an address per office in Wien, a
  // form in Oberösterreich — too varied for one line.
  const filing = 'Stellungnahme direkt an das Land, der Weg steht auf der Entwurfsseite'
  // A Frist the monitor reckoned from the Land's letter (`deadlineFrom`) says so here too, as on the page.
  const reckoned = item.deadlineFrom
    ? ` – Frist vom Monitor gerechnet: ${item.deadlineFrom.weeks} Wochen ab dem Schreiben des Landes vom ${formatDateDe(item.deadlineFrom.letterDate)}; kann um ein, zwei Tage abweichen`
    : ''
  return {
    uid: landFeedUid(item),
    url: `${siteUrl}${landDraftPath(item.land, item.id)}`,
    title: `${kind}: ${item.title}`,
    meta: [land, item.deadline ? `Frist bis ${formatDateDe(item.deadline)}${item.deadlineFrom ? ' (gerechnet)' : ''}` : item.fristUnknown ? 'Frist unbekannt' : 'Ohne Frist', filing].join(' · '),
    publishedAt: item.startedAt ?? '',
    sortDate: landDraftDate(item) ?? '',
    running: item.active,
    deadline: item.deadline,
    calendarSummary: `Frist: ${item.title} (${kind}, ${land})`,
    calendarDescription: `${land} – ${filing}${reckoned}`,
    tieBreak: item.id,
  }
}

/**
 * An entry a Land's list names without the Landtag's number (23.12.2026),
 * for the calendar alone: an event at its Frist, its title as any Land
 * draft's, its description why it has no page, and the Land's list as its
 * address. Its identity is the Land, its Fassung and its title, apart from
 * the drafts' namespace: once the number comes, the draft's own event
 * replaces it in a subscription; a file imported once keeps both.
 */
export function landWithoutNumberEntry(land: LandCode, entry: LandEntryWithoutNumber, listUrl: string): FeedEntry {
  const kind = RIS_KIND_LABEL[entry.kind]
  const landName = `Land ${LAND_NAME[land]}`
  const { hi, lo } = fnv1a64(utf8.encode(entry.title))
  const titleKey = `${hi.toString(16).padStart(8, '0')}${lo.toString(16).padStart(8, '0')}`
  return {
    uid: `land-ohne-nummer-${land}-${entry.startedAt ?? entry.deadline}-${titleKey}@${FEED_UID_DOMAIN}`,
    url: listUrl,
    title: `${kind}: ${entry.title}`,
    meta: [landName, `Frist bis ${formatDateDe(entry.deadline)}`].join(' · '),
    publishedAt: entry.startedAt ?? '',
    sortDate: landDraftDate(entry) ?? '',
    running: entry.active,
    deadline: entry.deadline,
    calendarSummary: `Frist: ${entry.title} (${kind}, ${landName})`,
    calendarDescription: `${landName} – ${withoutNumberCalendarDe(land)}`,
    tieBreak: `ohne-nummer-${entry.title}`,
  }
}

/**
 * An item of Parliament's in the feeds' namespace, by period and number. A
 * committee's motion keeps it once decided (`listRowUid`): its number is
 * its Ausschussbericht's, open or decided.
 */
export function vorlageFeedUid(gp: string, inr: number | string): string {
  return `vorlage-${gp}-${inr}@${FEED_UID_DOMAIN}`
}

/**
 * An item taking Stellungnahmen in Parliament (`?quelle=parlament`,
 * 23.11.2026). RSS only: it publishes no Frist. The identity comes from
 * period and number, in a namespace of its own, and the description names no
 * statement count (frozen in guid-keyed readers, as on a draft).
 */
export function vorlageEntry(siteUrl: string, gp: string, v: OpenVorlage): RssEntry {
  const own = vorlageOfParliamentUrl(v.parliamentUrl)
  const c = v.consultation
  // The page the start page's row links (`viewOfVorlage`).
  const path = c.kind === 'draft' ? draftPath(c.gp, c.inr) : own ? itemPath(own.gp, v.kind, own.inr) : null
  return {
    uid: vorlageFeedUid(own?.gp ?? gp, own?.inr ?? encodeURIComponent(v.citation)),
    url: path ? `${siteUrl}${path}` : v.parliamentUrl,
    title: `${openVorlageWordDe(v)} ${v.citation}: ${v.title}`,
    meta: [
      ...(c.kind === 'committee' ? ['Ausschussbegutachtung'] : []),
      `Stellungnahme möglich ${SECOND_ROUND_CLAUSE}`,
      'keine veröffentlichte Frist',
    ].join(' · '),
    publishedAt: v.date,
    sortDate: v.date,
    running: true,
    deadline: null,
    tieBreak: v.citation.padStart(12, '0'),
  }
}

// --- Measured surface: exported for tests and harness scripts, not for the app. ---
/**
 * FNV-1a 64-bit, as two 32-bit halves.
 *
 * The readable implementation uses BigInt, and this one did — but BigInt
 * *literals* are ES2020 while the server bundle is transpiled to ES2019, so
 * esbuild warned "may crash at run-time" on every build. Writing `BigInt(…)`
 * instead would only silence the warning: the arithmetic needs ES2020 either
 * way. Four 16-bit limbs need nothing beyond ES5, and save allocating a
 * BigInt per byte of every feed response.
 *
 * The multiply is four products rather than sixteen because only two limbs
 * of the prime 0x100000001b3 are non-zero: 0x01b3 at 2^0 and 0x0100 at 2^32.
 * Every intermediate stays below 2^31, so the shifts are safe.
 */
export function fnv1a64(bytes: Uint8Array): { hi: number; lo: number } {
  // Offset basis 0xcbf29ce484222325, least significant limb first.
  let h0 = 0x2325
  let h1 = 0x8422
  let h2 = 0x9ce4
  let h3 = 0xcbf2
  for (const byte of bytes) {
    h0 ^= byte
    const t0 = h0 * 0x01b3
    const t1 = h1 * 0x01b3
    const t2 = h2 * 0x01b3 + h0 * 0x0100
    const t3 = h3 * 0x01b3 + h1 * 0x0100
    const s1 = t1 + (t0 >>> 16)
    const s2 = t2 + (s1 >>> 16)
    const s3 = t3 + (s2 >>> 16)
    h0 = t0 & 0xffff
    h1 = s1 & 0xffff
    h2 = s2 & 0xffff
    h3 = s3 & 0xffff
  }
  return { hi: h3 * 0x10000 + h2, lo: h1 * 0x10000 + h0 }
}

/**
 * Strong ETag for a deterministic feed body — dependency-free (the server
 * tsconfig has no Node types, so no node:crypto here). Cache validation
 * needs collision-unlikeliness, not cryptographic strength.
 *
 * The low half is padded to the 7 base-36 digits 2^32-1 occupies, so the two
 * halves cannot run together into an ambiguous string.
 */
export function bodyEtag(body: string): string {
  const { hi, lo } = fnv1a64(utf8.encode(body))
  return `"${hi.toString(36)}${lo.toString(36).padStart(7, '0')}-${body.length.toString(36)}"`
}

// ---------------------------------------------------------------------------
// RSS 2.0
// ---------------------------------------------------------------------------

// The cap, `RSS_MAX_ITEMS`, stands in shared/utils/feedCap.ts, so /abonnieren prints it.

/**
 * Characters that are illegal in XML 1.0 even when escaped (plus lone
 * surrogates). One such character anywhere makes the whole document not
 * well-formed — strict parsers reject the entire feed, not just one item.
 */
const XML_ILLEGAL_RE =
  // eslint-disable-next-line no-control-regex -- the control characters are the subject here: they are what XML forbids
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g

// --- Measured surface: exported for tests and harness scripts, not for the app. ---
export function escapeXml(s: string): string {
  return s
    .replace(XML_ILLEGAL_RE, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * "2025-04-08" → "Tue, 08 Apr 2025 00:00:00 GMT" (RFC 1123, as RSS expects).
 * Null for anything unparseable — the mapper falls back to '' for broken
 * upstream dates, and an omitted pubDate degrades far more gracefully in
 * readers than the literal string "Invalid Date".
 */
function rfc1123(isoDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null
  const d = new Date(`${isoDate}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : d.toUTCString()
}

/**
 * RSS feed of consultations, newest arrival first. Deterministic:
 * lastBuildDate is the newest item's arrival date, not "now".
 *
 * With `ressort` the channel is scoped to one ministry (entity-scoped
 * following): title and self-link carry the scope so a reader's
 * subscription list stays legible. Filtering the items is the caller's
 * job — the builder only labels what it is given.
 */
export function buildRssFeed(
  siteUrl: string,
  items: DraftSummary[],
  ressort?: { code: string; name: string | null },
  risItems: RisConsultation[] = [],
  /** A Land's own feed (`?quelle=`, 25.10.2026): its drafts alone, under its name. */
  land?: { code: LandCode; items: LandConsultation[]; gap?: string | null },
): string {
  const channelTitle = land
    ? `${SITE_NAME_INTRODUCED_DE} – Begutachtungen des Landes ${LAND_NAME[land.code]}`
    : ressort
      ? `${SITE_NAME_INTRODUCED_DE} – Begutachtungsverfahren (${ressort.name ?? ressort.code})`
      : `${SITE_NAME_INTRODUCED_DE} – Begutachtungsverfahren des Bundes`
  const selfUrl = land
    ? `${siteUrl}/feed.xml?quelle=${land.code}`
    : ressort
      ? `${siteUrl}/feed.xml?ressort=${encodeURIComponent(ressort.code)}`
      : `${siteUrl}/feed.xml`
  // "Gesetzes- und Verordnungsentwürfen": the feed stopped being about
  // Parliament's half only when the RIS records joined it, and a channel
  // description that names one half is the same wrong claim the homepage
  // heading carried. So a Land whose Gesetzesentwürfe are not read (Tirol,
  // 26.12.2026) is said to send its Verordnungsentwürfe alone, which name no Frist.
  const description = land
    ? `Neue Begutachtungen des Landes ${LAND_NAME[land.code]} zu ${LAND_LAW_DRAFTS_CLOSED.includes(land.code) ? 'Verordnungsentwürfen' : 'Gesetzes- und Verordnungsentwürfen: Fristen'} und was daraus wurde.${land.gap ? ` ${land.gap}` : ''}`
    : 'Neue Begutachtungsverfahren zu Gesetzes- und Verordnungsentwürfen des Bundes: Fristen, Stellungnahmen und was daraus wurde.'
  return renderRss(siteUrl, { title: channelTitle, description, selfUrl }, [
    ...items.map((i) => draftEntry(siteUrl, i)),
    ...risItems.map((i) => risEntry(siteUrl, i)),
    ...(land?.items ?? []).map((i) => landEntry(siteUrl, i)),
  ])
}

/**
 * One half of Parliament's feed (`?quelle=parlament&art=`, 11.12.2026), by
 * what an item IS, which never changes: the government's bills, or the
 * motions of the Nationalrat's committees and of the Bundesrat. Not by
 * where it stands (`/bund`'s tabs „Regierungsvorlage" and „Parlament"): a
 * Vorlage the plenary has debated moves to the second tab while its window
 * runs on, and in a feed cut that way it would leave one feed and arrive in
 * the other as new. Without `art` both halves, as before; its subscribers
 * keep what they have.
 */
export const VORLAGEN_FEED_PARTS = ['regierungsvorlagen', 'antraege'] as const
export type VorlagenFeedPart = (typeof VORLAGEN_FEED_PARTS)[number]

const VORLAGEN_FEED_CHANNEL: Readonly<Record<VorlagenFeedPart | 'beide', { title: string; what: string }>> = {
  beide: { title: 'Stellungnahme im Parlament möglich', what: 'Regierungsvorlagen und Anträge im Parlament' },
  regierungsvorlagen: { title: 'Regierungsvorlagen, Stellungnahme möglich', what: 'Regierungsvorlagen im Nationalrat' },
  antraege: { title: 'Anträge im Parlament, Stellungnahme möglich', what: 'Anträge der Ausschüsse des Nationalrats und Anträge im Bundesrat' },
}

export function vorlagenFeedPartOf(kind: OpenVorlage['kind']): VorlagenFeedPart {
  return kind === 'regierungsvorlage' ? 'regierungsvorlagen' : 'antraege'
}

/**
 * The feed of what takes Stellungnahmen in Parliament right now
 * (`/feed.xml?quelle=parlament`, 23.11.2026), newest Einlangen first.
 */
export function buildVorlagenRssFeed(siteUrl: string, gp: string, items: readonly OpenVorlage[], part?: VorlagenFeedPart): string {
  const channel = VORLAGEN_FEED_CHANNEL[part ?? 'beide']
  const shown = part ? items.filter((v) => vorlagenFeedPartOf(v.kind) === part) : items
  return renderRss(siteUrl, {
    title: `${SITE_NAME_INTRODUCED_DE} – ${channel.title}`,
    description: `${channel.what}, zu denen gerade eine Stellungnahme möglich ist: ${SECOND_ROUND_CLAUSE}, ohne veröffentlichte Frist.`,
    selfUrl: `${siteUrl}/feed.xml?quelle=parlament${part ? `&art=${part}` : ''}`,
  }, shown.map((v) => vorlageEntry(siteUrl, gp, v)))
}

/**
 * The entries a feed holds, in its order: newest `sortDate` first, then
 * `tieBreak`. The cap holds the feed's size, never a running Frist:
 * Burgenland's drafts have no start date, and three of its four open ones
 * fell behind the 50 (23.11.2026). The list's feed reads it to say what
 * the cap cut.
 */
export function rssEntriesKept<E extends RssEntry>(all: readonly E[]): E[] {
  const ordered = [...all]
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate) || b.tieBreak.localeCompare(a.tieBreak))
  return ordered.filter((entry, i) => i < RSS_MAX_ITEMS || entry.running)
}

/** An RSS document; the channel's `link` is the site's start page unless given (the list's feed links its list). */
export function renderRss(
  siteUrl: string,
  channel: { title: string; description: string; selfUrl: string; link?: string },
  all: readonly RssEntry[],
): string {
  const sorted = rssEntriesKept(all)

  const entries = sorted.map((entry) => {
    // Deadline into the TITLE: list views of most readers show titles
    // only, and the Frist is the one fact a subscriber triages by.
    const fristSuffix = entry.deadline
      ? ` – Frist ${entry.deadline.slice(8, 10)}.${entry.deadline.slice(5, 7)}.`
      : ''
    const pubDate = rfc1123(entry.publishedAt)
    return [
      '    <item>',
      `      <title>${escapeXml(`${entry.title}${fristSuffix}`)}</title>`,
      `      <link>${escapeXml(entry.url)}</link>`,
      // isPermaLink="false": the guid is an identity, not an address. It
      // was the page URL until the route rename, so subscribers see the
      // current items once more — a one-time cost, paid to make every later
      // URL change free.
      `      <guid isPermaLink="false">${escapeXml(entry.uid)}</guid>`,
      ...(pubDate ? [`      <pubDate>${pubDate}</pubDate>`] : []),
      `      <description>${escapeXml(entry.meta)}</description>`,
      '    </item>',
    ].join('\n')
  })

  // The newest day any entry really appeared: the first entry may have none.
  const newest = sorted.map((e) => e.publishedAt).filter((d) => rfc1123(d)).sort().at(-1)
  const lastBuild = newest ? rfc1123(newest) : null

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.link ?? siteUrl)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    '    <language>de-at</language>',
    `    <atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml"/>`,
    ...(lastBuild ? [`    <lastBuildDate>${lastBuild}</lastBuildDate>`] : []),
    ...entries,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
}

// ---------------------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------------------

/**
 * Sitemap of the static pages plus every draft detail page of the
 * current GP — organic search for a draft's name is how citizens who
 * submitted input find their consultation. Deterministic (no timestamps):
 * upstream provides no reliable per-item change date, and a wrong lastmod
 * is worse for crawlers than none.
 */
export function buildSitemap(
  siteUrl: string,
  items: DraftSummary[],
  risItems: RisConsultation[] = [],
  /**
   * The EU acts' pages (`euActPath`) from the period's EU map — empty where
   * no map is built; „EU-Recht in Österreich“, `/eu-recht`, stands either way.
   */
  euActPaths: string[] = [],
  /**
   * The Grundsatzgesetze' pages (`/bund/gesetze/2025/44`) from the period's
   * Bund-zu-Land map — empty where none is built; there is no overview to
   * stand either way.
   */
  bundesrechtPaths: string[] = [],
  /**
   * The pages of the period's laws without a draft: the Bund's laws without
   * a Ministerialentwurf (`/bund/antraege/XXVIII/408`) and the Länder's
   * laws without a draft in their register (`/laender/wien/gesetze/2026/44`)
   * — each the only page the monitor has for that law. Empty where their
   * lists are not built in time; never a precondition.
   */
  lawPaths: string[] = [],
  /**
   * The pages of the period's Anliegen an den Bund
   * (`/bund/petitionen/XXVIII/21`) from the rows of list 101 — empty where
   * the read failed or came late; the list `/bund/anliegen` stands either way.
   */
  anliegenPaths: string[] = [],
  /**
   * The pages of the initiatives with a window open on the Commission's
   * portal (`/eu/initiativen/18953`, 15.11.2026); empty where the
   * portal was not read in time.
   */
  euInitiativePaths: string[] = [],
  /**
   * The pages of the European Citizens' Initiatives in collection
   * (`/eu/buergerinitiativen/2026/9`, 15.11.2026); empty where the
   * register was not read in time.
   */
  eciPaths: string[] = [],
  /**
   * Static pages that exist only where a feature is switched on
   * (`/feedback`, 30.11.2026): a sitemap must not advertise a page that
   * answers 404.
   */
  optionalPaths: string[] = [],
  /**
   * The pages of the Länder's drafts of the period
   * (`/laender/salzburg/entwuerfe/35442`, `landDraftPath`, 08.12.2026): those the
   * Länder's list holds for the period's window, without the Länder the
   * route leaves out (`LAENDER_NOT_NAMED` in `sitemap.xml.get.ts`). Empty
   * where the Länder were not read in time; a Land whose list could not be
   * read is missing.
   * The page of a Land's draft was the one kind of draft page the sitemap
   * did not name, though it is found the same way: by the draft's title.
   */
  landDraftPaths: string[] = [],
): string {
  const urls = [
    siteUrl,
    // The levels, in the header's order (10.12.2026), each its own page
    // and then its lists: the EU's windows and Anliegen, „EU-Recht in
    // Österreich“, the Bund's drafts and Anliegen, the Länder's list and
    // each Land's. The old addresses `/anliegen` and `/entwuerfe` 301 to
    // the lists, and a sitemap must not advertise a redirect.
    `${siteUrl}${EU_PATH}`,
    `${siteUrl}${EU_VORHABEN_PATH}`,
    `${siteUrl}${EU_ANLIEGEN_PATH}`,
    `${siteUrl}${EU_COUNTRY_PATH}`,
    `${siteUrl}${BUND_PATH}`,
    `${siteUrl}${BUND_DRAFTS_PATH}`,
    `${siteUrl}${BUND_ANLIEGEN_PATH}`,
    `${siteUrl}${LAENDER_PATH}`,
    `${siteUrl}${LAENDER_DRAFTS_PATH}`,
    ...LAND_CODES.map((land) => `${siteUrl}${landListPath(land)}`),
    `${siteUrl}/wege`,
    `${siteUrl}${VISION_PATH}`,
    `${siteUrl}${VISION_GAPS_PATH}`,
    `${siteUrl}${VISION_CHANGES_PATH}`,
    `${siteUrl}/genauigkeit`,
    `${siteUrl}/zahlen`,
    `${siteUrl}/rechtslage`,
    `${siteUrl}/daten`,
    `${siteUrl}/quellen`,
    `${siteUrl}/abonnieren`,
    `${siteUrl}/ueber`,
    `${siteUrl}/impressum`,
    `${siteUrl}/datenschutz`,
    `${siteUrl}/zugriffe`,
    ...optionalPaths.map((path) => `${siteUrl}${path}`),
    ...euActPaths.map((path) => `${siteUrl}${path}`),
    ...euInitiativePaths.map((path) => `${siteUrl}${path}`),
    ...eciPaths.map((path) => `${siteUrl}${path}`),
    ...bundesrechtPaths.map((path) => `${siteUrl}${path}`),
    ...items.map((item) => pageUrl(siteUrl, item)),
    // The same reasoning as for the drafts: searching a Verordnung by name
    // is how someone affected by it finds the consultation at all — and for
    // these there is no parliament page competing for the result.
    ...risItems.map((item) => risPageUrl(siteUrl, item)),
    ...landDraftPaths.map((path) => `${siteUrl}${path}`),
    ...lawPaths.map((path) => `${siteUrl}${path}`),
    ...anliegenPaths.map((path) => `${siteUrl}${path}`),
  ]
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${escapeXml(u)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
}

// ---------------------------------------------------------------------------
// iCalendar (RFC 5545)
// ---------------------------------------------------------------------------

// --- Measured surface: exported for tests and harness scripts, not for the app. ---
/** TEXT escaping per RFC 5545 §3.3.11 — backslash first, then , ; newline.
 * TEXT values only; URI values (URL property) are emitted raw. */
export function escapeIcsText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
    // A lone CR ends a content line for some parsers: never let one through.
    .replace(/\r/g, '')
}

const utf8 = new TextEncoder()

/**
 * Content-line folding per RFC 5545 §3.1: lines longer than 75 octets are
 * split; continuation lines begin with a single space. Folding happens
 * between code points (never inside a UTF-8 sequence).
 */
export function foldIcsLine(line: string): string[] {
  const out: string[] = []
  let current = ''
  let bytes = 0
  // First line may carry 75 octets; continuations start with " " (1 octet).
  let limit = 75
  for (const ch of line) {
    const chBytes = utf8.encode(ch).length
    if (bytes + chBytes > limit) {
      out.push(current)
      current = ' '
      bytes = 1
      limit = 75
    }
    current += ch
    bytes += chBytes
  }
  out.push(current)
  return out
}

/** "2025-06-03" → "20250603" */
function icsDate(isoDate: string): string {
  return isoDate.replaceAll('-', '')
}

/** Day after an ISO date (all-day DTEND is exclusive per RFC 5545). */
function icsDateNextDay(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10).replaceAll('-', '')
}

/**
 * Calendar of Begutachtungsfristen as all-day events — every consultation
 * of the GP that has a deadline, past ones included (dropping them would
 * delete events from subscribed calendars). UIDs are stable per procedure.
 */
export function buildIcsCalendar(
  siteUrl: string,
  items: DraftSummary[],
  risItems: RisConsultation[] = [],
  landItems: LandConsultation[] = [],
  /** The calendar's name: the Bund's, or a Land's own (`?quelle=`, 25.10.2026). */
  name = 'Begutachtungsfristen',
  /** Events without a page of their own (`landWithoutNumberEntry`, 23.12.2026). */
  extra: FeedEntry[] = [],
  /** What the calendar does not hold, and why (`landFeedItems`); none where null. */
  gap: string | null = null,
): string {
  const withDeadline = [
    ...items.map((i) => draftEntry(siteUrl, i)),
    ...risItems.map((i) => risEntry(siteUrl, i)),
    ...landItems.map((i) => landEntry(siteUrl, i)),
    ...extra,
  ]
    .filter((e): e is FeedEntry & { deadline: string } => e.deadline !== null)
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.tieBreak.localeCompare(b.tieBreak))

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${SITE_NAME}//Fristen//DE`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(name)}`,
    ...(gap ? [`X-WR-CALDESC:${escapeIcsText(gap)}`] : []),
    // Refresh hints (RFC 7986 + de-facto): consultation windows run only
    // 2–6 weeks; the clients that honor these must not default to weekly.
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    'X-PUBLISHED-TTL:PT12H',
  ]

  for (const entry of withDeadline) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${entry.uid}`,
      // DTSTAMP derives from the DEADLINE, not the arrival date: when a
      // ministry extends a Frist, DTSTAMP moves forward with it, so
      // UID-merging import paths (Google/Outlook file import) accept the
      // update instead of silently keeping the stale deadline. Still
      // deterministic — no Date.now().
      `DTSTAMP:${icsDate(entry.deadline)}T000000Z`,
      `DTSTART;VALUE=DATE:${icsDate(entry.deadline)}`,
      `DTEND;VALUE=DATE:${icsDateNextDay(entry.deadline)}`,
      `SUMMARY:${escapeIcsText(entry.calendarSummary)}`,
      `DESCRIPTION:${escapeIcsText(`${entry.calendarDescription} – ${entry.url}`)}`,
      `URL:${entry.url}`,
      // Informational deadlines must not block subscribers' days as "busy".
      'TRANSP:TRANSPARENT',
      'X-MICROSOFT-CDO-BUSYSTATUS:FREE',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')
  // No content line may carry a raw CR or LF — `escapeIcsText` covers the
  // text properties, this covers the ones printed verbatim (UID, URL), so a
  // value from upstream can never start a property of its own.
  return `${lines.map((line) => line.replace(/[\r\n]/g, '')).flatMap(foldIcsLine).join('\r\n')}\r\n`
}
