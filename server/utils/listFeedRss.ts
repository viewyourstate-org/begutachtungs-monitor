/**
 * The RSS of a list of drafts (`/feed.xml?liste=…`, 22.12.2026): exactly
 * the list's rows, one item per row, newest first.
 *
 * - **guid:** the row's key (`DraftListRow.key`) in the feeds' namespace,
 *   so a Ministerialentwurf, a RIS record and a Land's draft carry the guid
 *   they carry in the source feeds (`me-…`, `ris-…`, `land-…`). An open
 *   Vorlage keeps the Parliament feed's (`vorlage-<gp>-<inr>`), not its row
 *   key (`rv-<citation>`): one item, one identity in every feed. A
 *   committee's motion keeps that guid once decided, as its own row and as
 *   its law's row while the Anträge are not in (`ausschussantrag-…` is the
 *   row key only), as an Initiativantrag keeps its own from open to
 *   decided: a reader shows it once, not again as a new item (22.12.2026).
 * - **pubDate:** the day the item appeared (Einlangen, the Begutachtung's
 *   start, a law's Kundmachung); under a station tab the day the row
 *   reached that station (`rowStationDay`), and under „Begutachtung", which
 *   dates no step, the day it appeared. Never `landDraftDate`, which is the
 *   list's place for an undated row, not a day it appeared. No day, no
 *   pubDate.
 * - **description:** stable facts only (who sent or moved it, its Frist,
 *   under a station tab the station and its day): a guid-keyed reader keeps
 *   the first text it saw for good.
 *
 * PURE MODULE: relative imports only, as `feeds.ts`.
 */
import type { AntragRow, DraftStation, FederalLaw, LandAntrag, LandLaw, OpenVorlage, RisConsultation, TreatyRow } from '../../shared/types'
import { committeeMovedByDe, moversNoteDe } from '../../shared/utils/clubs'
import { antragKindOfLaw, type DraftListRow, isLandLaw, landDraftDate, rowOrderKey, rowPathOf, rowStationDay } from '../../shared/utils/draftOrder'
import { antragMoversDe } from '../../shared/utils/draftList/movers'
import { listGapOf, type ListGap } from '../../shared/utils/draftList/notes'
import { LIST_FEED_DE } from '../../shared/utils/draftList/listFeed'
import { draftStationLabel, type StationLevel } from '../../shared/utils/draftStations'
import { bgblShort, formatDateDe } from '../../shared/utils/format'
import { itemCopyDe } from '../../shared/utils/itemKindCopy'
import { LAND_NAME, landLawName } from '../../shared/utils/laender'
import { LAND_ANTRAG_DE } from '../../shared/utils/landAntraege'
import { itemKindOfLawItem } from '../../shared/utils/procedureRoot'
import { RIS_KIND_LABEL } from '../../shared/utils/risConsultations'
import { lawMoversDe } from '../../shared/utils/searchHaystack'
import { RSS_MAX_ITEMS } from '../../shared/utils/feedCap'
import { draftEntry, FEED_UID_DOMAIN, landEntry, renderRss, rssEntriesKept, type RssEntry, vorlageEntry, vorlageFeedUid } from './feeds'

/** The facts of a row's description, empty ones dropped. */
const metaOf = (...facts: (string | null | undefined | false)[]): string => facts.filter(Boolean).join(' · ')

/** The day a row's item appeared: Einlangen, the Begutachtung's start, a law's Kundmachung. */
export function rowAppearedDay(row: DraftListRow): string | null {
  switch (row.kind) {
    case 'me': return row.draft.arrivedAt || null
    case 'ris':
    case 'land': return row.item.startedAt || null
    case 'vorlage': return row.vorlage.date || null
    case 'antrag': return row.antrag.date || null
    case 'treaty': return row.treaty.date || null
    case 'landAntrag': return row.antrag.date || null
    case 'law': return (isLandLaw(row.law) ? row.law.date : row.law.bgblDate) || null
  }
}

/** The day a row's item stands in the feed by: the station's under a station tab, else the day it appeared. */
export function rowFeedDay(row: DraftListRow, station: DraftStation | null): string | null {
  if (!station || station === 'begutachtung') return rowAppearedDay(row)
  return rowStationDay(row, station)
}

/** A RIS record without the filing note, which changes once its Frist ends. */
function risItem(siteUrl: string, item: RisConsultation): Pick<RssEntry, 'url' | 'title' | 'meta' | 'deadline'> {
  return {
    url: `${siteUrl}/entwuerfe/${encodeURIComponent(item.id)}`,
    title: `${RIS_KIND_LABEL[item.kind]}: ${item.title}`,
    meta: metaOf(item.ministryName, item.deadline ? `Frist bis ${formatDateDe(item.deadline)}` : 'Ohne Frist'),
    deadline: item.deadline,
  }
}

/** An open Vorlage: the Parliament feed's identity, link and title; who moved it and its Einlangen, not „Stellungnahme möglich", which ends. */
function vorlageItem(siteUrl: string, gp: string, v: OpenVorlage): Pick<RssEntry, 'uid' | 'url' | 'title' | 'meta' | 'deadline'> {
  const e = vorlageEntry(siteUrl, gp, v)
  return {
    uid: e.uid,
    url: e.url,
    title: e.title,
    meta: metaOf(
      v.consultation.kind === 'committee' && 'Ausschussbegutachtung',
      v.kind === 'ausschussantrag' && committeeMovedByDe(v.committee),
      v.date && `eingelangt am ${formatDateDe(v.date)}`,
    ),
    deadline: null,
  }
}

/* Its own kind, as the row names it: a committee's motion by its word and its committee (main, 22.12.2026; `viewOfAntrag`). */
function antragItem(a: AntragRow): Pick<RssEntry, 'title' | 'meta' | 'deadline'> {
  return {
    title: `${itemCopyDe({ itemKind: a.kind }).word} ${a.citation}: ${a.title}`,
    meta: metaOf(antragMoversDe(a), a.date && `eingebracht am ${formatDateDe(a.date)}`),
    deadline: null,
  }
}

function treatyItem(t: TreatyRow): Pick<RssEntry, 'title' | 'meta' | 'deadline'> {
  return {
    title: `${itemCopyDe({ itemKind: 'staatsvertrag', treatyKind: t.treatyKind }).word} ${t.citation}: ${t.title}`,
    meta: metaOf(t.date && `eingelangt am ${formatDateDe(t.date)}`),
    deadline: null,
  }
}

function federalLawItem(law: FederalLaw): Pick<RssEntry, 'title' | 'meta' | 'deadline'> {
  const kind = itemCopyDe({ itemKind: itemKindOfLawItem(law.item.kind), variant: law.item.variant }).word
  return {
    title: `${bgblShort(law.bgblNumber)}: ${law.title}`,
    meta: metaOf(`${kind} ${law.item.citation}`, lawMoversDe(law.item), `kundgemacht am ${formatDateDe(law.bgblDate)}`),
    deadline: null,
  }
}

function landLawItem(law: LandLaw, motion: LandAntrag | undefined): Pick<RssEntry, 'title' | 'meta' | 'deadline'> {
  return {
    title: `${law.typ}: ${landLawName(law)}`,
    meta: metaOf(
      `Land ${LAND_NAME[law.land]}`,
      law.nr,
      motion && `${LAND_ANTRAG_DE.one} ${motion.number}`,
      motion && moversNoteDe(motion.clubs ?? []),
      law.date && `kundgemacht am ${formatDateDe(law.date)}`,
    ),
    deadline: null,
  }
}

/**
 * A list row as a feed item. `gp` names the period of an open Vorlage
 * whose address carries none (`vorlageEntry`). Under a station tab the
 * description ends with the station and the day the row reached it.
 */
export function listRowEntry(siteUrl: string, gp: string, row: DraftListRow, station: DraftStation | null, level: StationLevel): RssEntry {
  const path = rowPathOf(row)
  const base: Pick<RssEntry, 'title' | 'meta' | 'deadline'> & { url?: string; uid?: string } = (() => {
    switch (row.kind) {
      case 'me': return draftEntry(siteUrl, row.draft)
      case 'ris': return risItem(siteUrl, row.item)
      case 'land': return landEntry(siteUrl, row.item)
      case 'vorlage': return vorlageItem(siteUrl, gp, row.vorlage)
      case 'antrag': return antragItem(row.antrag)
      case 'treaty': return treatyItem(row.treaty)
      case 'law': return isLandLaw(row.law) ? landLawItem(row.law, row.antrag) : federalLawItem(row.law)
      case 'landAntrag': return {
        title: `${LAND_ANTRAG_DE.one} ${row.antrag.number}: ${row.antrag.title}`,
        meta: metaOf(`Landtag ${LAND_NAME[row.antrag.land]}`, moversNoteDe(row.antrag.clubs ?? []), row.antrag.date && `eingebracht am ${formatDateDe(row.antrag.date)}`),
        deadline: null,
      }
    }
  })()
  const day = rowFeedDay(row, station)
  const stationFact = station && station !== 'begutachtung'
    ? `${draftStationLabel(station, level)}${day ? ` (${formatDateDe(day)})` : ''}`
    : null
  return {
    uid: listRowUid(row, base.uid),
    // The page the list's row links; a Vorlage without one keeps Parliament's (`vorlageEntry`).
    url: path ? `${siteUrl}${path}` : base.url ?? siteUrl,
    title: base.title,
    meta: metaOf(base.meta, stationFact),
    publishedAt: day ?? '',
    // An undated row keeps the place the list gives it, never printed as its pubDate.
    sortDate: day ?? rowAppearedDay(row) ?? (row.kind === 'land' ? landDraftDate(row.item) : null) ?? '',
    running: rowOrderKey(row).active,
    deadline: base.deadline,
    tieBreak: row.key,
  }
}

/**
 * A gap sentence without the page's own actions („– erneut versuchen"): a
 * feed has no button. A sentence that ends in a link's words („Noch ohne
 * Thema ansehen") gets its full stop, so the next one does not run on.
 */
export function feedGapText(gap: ListGap): string {
  const parts = gap.parts.filter((p) => !(p.link && 'action' in p.link)).map((p) => ({ ...p }))
  if (parts.length < gap.parts.length) {
    const last = parts.at(-1)
    const before = parts.at(-2)
    if (last && before && /^[.;]$/.test(last.text.trim())) before.text = before.text.replace(/\s*–\s*$/, '')
  }
  const text = (parts.length < gap.parts.length ? listGapOf(gap.id, gap.place, gap.kind, parts) : gap).text.trim()
  return /[.!?…:]$/.test(text) ? text : `${text}.`
}

export interface ListFeedInput {
  siteUrl: string
  /** The list's name (`listFeedNameDe`). */
  name: string
  /** The filters by name (`listFeedFilterLabelsDe`). */
  labels: readonly string[]
  /** The feed's own path with its query (`listFeedPathFor`). */
  selfPath: string
  /** The list's page with the same filters (`listFeedListPath`). */
  listPath: string
  /** The period of an open Vorlage whose address names none. */
  gp: string
  station: DraftStation | null
  level: StationLevel
  rows: readonly DraftListRow[]
  gaps: readonly ListGap[]
  /** What the count line says failed, each a gap sentence with its lead word (`draftCountFailedDe`). */
  countFailed: readonly string[]
}

/** A row's guid (module header, „guid"). */
export function listRowUid(row: DraftListRow, vorlageUid?: string): string {
  if (row.kind === 'vorlage' && vorlageUid) return vorlageUid
  if (row.kind === 'antrag' && row.antrag.kind === 'ausschussantrag') return vorlageFeedUid(row.antrag.gp, row.antrag.inr)
  // The same motion's law, standing as its own row while the Anträge are not in (`federalLawRowKey`).
  if (row.kind === 'law' && !isLandLaw(row.law) && antragKindOfLaw(row.law) === 'ausschussantrag') return vorlageFeedUid(row.law.item.gp, row.law.item.inr)
  return `${row.key}@${FEED_UID_DOMAIN}`
}

/**
 * The list's feed: its rows newest first, at most `RSS_MAX_ITEMS` and every
 * running Frist; the channel names the list and its filters, and its
 * description says what the cap cut and every gap sentence of the page, in
 * the page's order: over the controls, under them, the count line's
 * failures, over the rows; last where the sources and their licences
 * stand (`/quellen`). The motions of the Landtage ride along as the page's
 * rows do (maintainer, 22.12.2026).
 */
export function buildListRssFeed(input: ListFeedInput): string {
  const { siteUrl } = input
  const entries = input.rows.map((row) => listRowEntry(siteUrl, input.gp, row, input.station, input.level))
  const kept = rssEntriesKept(entries)
  const listUrl = `${siteUrl}${input.listPath}`
  const cut = kept.length < entries.length
    ? LIST_FEED_DE.cut(Math.min(RSS_MAX_ITEMS, kept.length), Math.max(0, kept.length - RSS_MAX_ITEMS), entries.length, listUrl)
    : null
  const above = input.gaps.filter((g) => g.place !== 'notes').map(feedGapText)
  const notes = input.gaps.filter((g) => g.place === 'notes').map(feedGapText)
  // The cut and the credit last: each ends in an address, which no sentence should follow.
  const description = [LIST_FEED_DE.lead(input.name, input.labels.length > 0), ...above, ...input.countFailed, ...notes, cut, LIST_FEED_DE.credit(siteUrl)].filter(Boolean).join(' ')
  return renderRss(siteUrl, {
    title: LIST_FEED_DE.title(input.name, input.labels),
    description,
    selfUrl: `${siteUrl}${input.selfPath}`,
    link: listUrl,
  }, kept)
}
