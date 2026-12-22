/**
 * Which filter values a fetch of a filtered list's feed carried
 * (`/feed.xml?liste=…`, 22.12.2026, maintainer): the counter of `abos.ts`
 * once more, split by filter value, so the count says what people look
 * for in the lists and nothing about who looks.
 *
 * THE ROUTE CALLS `merkeFilter`, after it has checked the address and read
 * the list's data: with the filters the list SETTLED on (`listDataFor`'s
 * `filters`, every write-back applied) and the vocabulary its answers hold
 * (`filterVokabularOf` over `listDataFor`'s `data`). The plugin
 * (`server/plugins/zaehlung.ts`) reads the keys from the event, as it reads
 * the subscription's.
 *
 * EACH VALUE COUNTS ON ITS OWN, once per fetch, never the combination: the
 * combinations multiply, and one of them could single out a single
 * subscription. A key is `<liste>|<param>=<wert>`, and every part comes
 * from a closed set, so no word from an address reaches the day file:
 *
 * - `<liste>`: `bund` or `laender`. A Land's list folds into `laender`, so
 *   the set stays small.
 * - `<param>`: the address's own name for the filter (`status`, `station`,
 *   `norm`, `begutachtung`, `wer`, `nachher`, `eu`, `thema`, `ministry`,
 *   `eingebracht`, `gp`, `landtag`, `zeitraum`, `q`).
 * - `<wert>`: the parsers' closed values for the first seven; a topic label
 *   the list's answers carry (or `ohne`), a ministry code of the period's
 *   drafts (as `?ressort=` is checked, `ressortScope.ts`), a Klub set the
 *   list offers — anything else `andere`; a period the calendars hold; a
 *   span of the reader's own only as `zeitraum=eigen`, never its days; the
 *   search term only as `q=gesetzt`, never its words.
 *
 * Every value is checked here again, whatever the parsers already did: the
 * guard of the day file is this function, not its callers.
 */
import type { H3Event } from 'h3'
import { DRAFT_STATION_ORDER } from '#shared/utils/draftStations'
import { type MoverFilter, moverSelectFor } from '#shared/utils/draftList/movers'
import type { ListFeedListe } from '#shared/utils/draftList/listFeed'
import type { ListRowsData, ListRowsFilters } from '#shared/utils/draftList/rows'
import { ROUTES } from '#shared/utils/draftList/view'
import { GP_STARTS, intToRoman, isPlausibleGp, romanToInt } from '#shared/utils/gp'
import { antragRouteCitation } from '#shared/utils/motionPath'
import { LAND_PERIODS, type LandPeriodCalendars, parseLandtag } from '#shared/utils/periodCalendar'
import { TOPIC_NONE } from '#shared/utils/topics'

/** A value outside the vocabulary. */
export const ANDERER_WERT = 'andere'
/** What is kept of a search term: that one was set. */
export const GESETZT = 'gesetzt'
/** What is kept of a span of the reader's own: that one was set. */
export const EIGENER_ZEITRAUM = 'eigen'

/**
 * The values only the list's answers name: its topic labels, the period's
 * ministries and the Klub sets it offers. Built by `filterVokabularOf`.
 */
export interface FilterVokabular {
  /** Topic labels, as Parliament writes them. `ohne` needs no entry. */
  themen: ReadonlySet<string>
  /** Ministry codes, upper case. */
  ministerien: ReadonlySet<string>
  /** Klub sets as the address writes them (`moverSetValue`), `ohne` among them where offered. */
  klubSets: ReadonlySet<MoverFilter>
  /** The Länder's period calendars; `LAND_PERIODS` by default. */
  kalender?: LandPeriodCalendars
}

const STATUS = new Set(['open', 'closed'])
const NORM = new Set(['gesetz', 'verordnung', 'staatsvertrag', 'andere'])
const BEGUTACHTUNG = new Set(['mit', 'ohne', 'unzugeordnet'])
const NACHHER = new Set(['neu', 'geaendert', 'unveraendert'])
const STATIONS = new Set<string>(DRAFT_STATION_ORDER)
const WEGE = new Set<string>(ROUTES)
/* The newest period the calendar has a row for; one past it is the highest a list answers (`parseGp`). */
const NEWEST_GP = intToRoman(Math.max(...Object.keys(GP_STARTS).map((g) => romanToInt(g) ?? 0)))

/** A GP in its one spelling that a list can be asked for, or null. */
function gpWert(gp: string): string | null {
  const n = romanToInt(gp)
  return n !== null && n > 0 && intToRoman(n) === gp && isPlausibleGp(gp, NEWEST_GP) ? gp : null
}

/**
 * The keys one fetch counts under, each once, sorted. Pure, so a test can
 * throw any filter values at it.
 */
export function filterZaehlSchluessel(liste: ListFeedListe, f: Partial<ListRowsFilters>, vocab: FilterVokabular): string[] {
  const art = liste === 'bund' ? 'bund' : 'laender'
  const keys = new Set<string>()
  const add = (param: string, wert: string) => keys.add(`${art}|${param}=${wert}`)
  const inSet = (set: ReadonlySet<string>, v: unknown): v is string => typeof v === 'string' && set.has(v)

  if (inSet(STATUS, f.status)) add('status', f.status)
  for (const s of f.stations ?? []) if (inSet(STATIONS, s)) add('station', s)
  if (inSet(NORM, f.norm)) add('norm', f.norm)
  if (inSet(BEGUTACHTUNG, f.begutachtung)) add('begutachtung', f.begutachtung)
  /* The kinds the reader ticked, as `activeFilterChips` shows them: a kind
   * that carries its value (a Ministerium, a Klub set) counts as that
   * value, whether the address wrote the kind out or the value implied it. */
  const implied = new Set<string>(f.impliedKinds ?? [])
  const carriesValue = (k: string) => (k === 'ministerien' && !!f.ministry) || (k === 'klubs' && !!f.eingebracht)
  for (const k of f.weg ?? []) if (inSet(WEGE, k) && !implied.has(k) && !carriesValue(k)) add('wer', k)
  if (inSet(NACHHER, f.nachher)) add('nachher', f.nachher)
  if (f.eu === 'umsetzung') add('eu', 'umsetzung')
  for (const t of f.thema ?? []) add('thema', t === TOPIC_NONE ? TOPIC_NONE : inSet(vocab.themen, t) ? t : ANDERER_WERT)
  if (f.ministry) {
    const code = String(f.ministry).toUpperCase()
    add('ministry', vocab.ministerien.has(code) ? code : ANDERER_WERT)
  }
  if (f.eingebracht) add('eingebracht', inSet(vocab.klubSets, f.eingebracht) ? f.eingebracht : ANDERER_WERT)
  // A span of the reader's own is THE span (`draftUrlQuery`): no period beside it.
  if (f.von) add('zeitraum', EIGENER_ZEITRAUM)
  else {
    const gp = typeof f.gp === 'string' ? gpWert(f.gp) : null
    if (gp) add('gp', gp)
    const landtag = typeof f.landtag === 'string' && f.landtag ? parseLandtag(f.landtag, vocab.kalender ?? LAND_PERIODS) : null
    if (landtag) add('landtag', landtag.value)
  }
  if (typeof f.q === 'string' && f.q.trim()) add('q', GESETZT)
  return [...keys].sort()
}

function ok<T>(a: { state: string; value?: T } | undefined): T | null {
  return a?.state === 'ok' ? (a.value ?? null) : null
}

/**
 * The vocabulary a list's answers hold (`listDataFor`'s `data`): the
 * topics of every row that carries them, the ministries both Bund halves
 * offer (`ministryFilterOptions`: lead and co-senders, the `?ressort=`
 * rule), and the Klub sets the list's select offers (`moverSelectFor` over
 * the Initiativanträge and the drafts a motion carried). A wider set than
 * one period's menu, never a word of an address: every entry is
 * Parliament's.
 */
export function filterVokabularOf(data: Partial<ListRowsData>, kalender?: LandPeriodCalendars): FilterVokabular {
  const drafts = ok(data.drafts)
  const ris = ok(data.ris)
  const antraege = ok(data.antraege)
  const vorlagen = ok(data.vorlagen)

  const themen = new Set<string>(drafts?.topicOptions.map((o) => o.label) ?? [])
  for (const row of [...(drafts?.items ?? []), ...(vorlagen?.items ?? []), ...(antraege?.items ?? [])]) {
    for (const t of row.topics ?? []) themen.add(t)
  }

  const ministerien = new Set<string>([...(drafts?.ministries ?? []), ...(ris?.ministries ?? [])].map((m) => m.code.toUpperCase()))

  const antragRows = antraege?.items ?? []
  const options = moverSelectFor({
    chosen: '',
    sets: [
      ...antragRows.map((a) => a.moverClubs ?? []),
      ...(drafts?.items ?? []).map((d) => (antragRouteCitation(d) !== null ? d.chain?.motionClubs ?? [] : [])),
    ],
    unnamed: antragRows.some((a) => a.moverClubs === null || a.moverClubs.length === 0),
  })
  const klubSets = new Set<MoverFilter>(options.map((o) => o.value).filter(Boolean))

  return { themen, ministerien, klubSets, ...(kalender ? { kalender } : {}) }
}

/**
 * Called by the route once it has read the list's data, before it
 * answers: the settled filters (`listDataFor(...).filters`) and the
 * vocabulary of its answers (`filterVokabularOf(listData.data)`).
 */
export function merkeFilter(event: H3Event, liste: ListFeedListe, filters: Partial<ListRowsFilters>, vocab: FilterVokabular): void {
  event.context.zaehlFilter = filterZaehlSchluessel(liste, filters, vocab)
}

/** The keys the route set, or null for any other request. */
export function gemerkteFilter(event: H3Event): string[] | null {
  const keys: unknown = event.context.zaehlFilter
  return Array.isArray(keys) && keys.every((k) => typeof k === 'string') ? (keys as string[]) : null
}

/** A stored key read back: its three parts, or null for a key of no known shape. */
export function filterSchluesselTeile(key: string): { liste: 'bund' | 'laender'; param: string; wert: string } | null {
  const m = /^(bund|laender)\|([a-z]+)=(.+)$/su.exec(key)
  return m ? { liste: m[1] as 'bund' | 'laender', param: m[2]!, wert: m[3]! } : null
}
