/**
 * The public summary of the day files (`/api/zugriffe`),
 * pure so a test can hold it to its sums.
 */
import type { ZugriffeAbo, ZugriffeFilter, ZugriffeLand, ZugriffeNachFilter, ZugriffeNachProgramm, ZugriffeNachQuelle, ZugriffePayload, ZugriffeProgramm, ZugriffeSeite, ZugriffeTag } from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { istProgrammAnbieter, istProgrammArt } from '#shared/utils/programme'
import { KLASSEN, KLASSE_VORHER, type Klasse } from './klassen'
import { ANDERES_MINISTERIUM } from './abos'
import { ANDERER_WERT, filterSchluesselTeile, GESETZT } from './filter'
import { ANDERE, angabeDesTages, utcTag, type Tagesstand } from './tag'

export const ZUGRIFFE_HERKUNFT = 20
/**
 * Visits a referring host needs before it is published: a single link from
 * someone's own page or an intranet stays off the public page, and putting
 * a name on it takes more than a handful of requests.
 */
export const HERKUNFT_MINDESTENS = 5

/** Fetched by subscribed apps on a timer — counted apart from the pages, and listed in this order. */
const ABOS: readonly Klasse[] = ['feed', 'kalender', 'frist-kalender']
const FEED_KALENDER = new Set<string>(ABOS)

function zeile(tag: string, d: Tagesstand | undefined): ZugriffeTag {
  const row: ZugriffeTag = { tag, seiten: 0, feedKalender: 0, bots: 0 }
  for (const [klasse, z] of Object.entries(d?.seiten ?? {})) {
    row.bots += z.bots
    if (FEED_KALENDER.has(klasse)) row.feedKalender += z.aufrufe
    else row.seiten += z.aufrufe
  }
  return row
}

/**
 * Most views first; a tie keeps the given order, so equal counts do not
 * shuffle. `sonstige` is a bucket, not a page, and stays last.
 */
function rangiere(order: readonly Klasse[], counts: ReadonlyMap<string, number>): ZugriffeSeite[] {
  return order
    .map((klasse, i) => ({ klasse, aufrufe: counts.get(klasse)!, i }))
    .sort((a, b) => Number(a.klasse === 'sonstige') - Number(b.klasse === 'sonstige') || b.aufrufe - a.aufrufe || a.i - b.i)
    .map(({ klasse, aufrufe }) => ({ klasse, aufrufe }))
}

/** How far back a feed service's figure still counts: it states it on every fetch, several times a day. */
export const ABONNENTEN_TAGE = 7

const DAY_MS = 86_400_000

/**
 * A subscription key (`aboSchluessel`) read back as a row's identity. The
 * route wrote a ministry's code only after it found the ministry, so the
 * code is shown where `/abonnieren` has no name for it (a ministry with no
 * draft for twelve months), never a word from an address.
 */
function aboZeile(key: string, ministerien: ReadonlyMap<string, string>): Pick<ZugriffeAbo, 'art' | 'quelle' | 'teil' | 'ministerium'> | null {
  const m = /^(feed|kalender):([a-z]+)(?:\/(.+))?$/.exec(key)
  if (!m) return null
  const art = m[1] as ZugriffeAbo['art']
  const [quelle, teil] = [m[2]!, m[3] ?? null]
  const ministerium = quelle === 'bund' && teil !== null && teil !== ANDERES_MINISTERIUM ? (ministerien.get(teil) ?? null) : null
  return { art, quelle, teil, ministerium }
}

/**
 * The feed and calendar requests by subscription. Only days whose file
 * holds the split count, and the first of them is left out when counting
 * ran before it, for the reason the oldest day file is (`fasseZusammen`):
 * the split began inside that day. The days before are not zero, they
 * were counted as totals alone.
 */
function nachQuelle(
  days: readonly Tagesstand[],
  /** The oldest day file, already left out: when it held the split, the split began with counting. */
  oldest: Tagesstand | undefined,
  today: Date,
  ministerien: ReadonlyMap<string, string> | null,
): ZugriffeNachQuelle {
  const split = days.filter((d) => d.abos !== null).sort((a, b) => a.tag.localeCompare(b.tag))
  if (oldest?.abos === null) split.shift()
  const names = ministerien ?? new Map<string, string>()
  const rows = new Map<string, ZugriffeAbo>()
  const row = (key: string): ZugriffeAbo | null => {
    const id = aboZeile(key, names)
    if (!id) return null
    let r = rows.get(key)
    if (!r) rows.set(key, (r = { ...id, aufrufe: 0, bots: 0, abonnenten: null }))
    return r
  }
  for (const d of split) for (const [key, z] of Object.entries(d.abos!)) {
    const r = row(key)
    if (r) {
      r.aufrufe += z.aufrufe
      r.bots += z.bots
    }
  }
  // Each service's figure of its newest day within the window, then summed per row.
  const from = utcTag(new Date(today.getTime() - (ABONNENTEN_TAGE - 1) * DAY_MS))
  const newest = new Map<string, number>()
  for (const d of split) {
    if (d.tag < from) continue
    for (const [k, angaben] of Object.entries(d.abonnenten)) {
      const n = angabeDesTages(angaben)
      if (n !== null) newest.set(k, n)
    }
  }
  for (const [k, n] of newest) {
    const at = k.lastIndexOf('@')
    const r = at > 0 ? row(k.slice(0, at)) : null
    if (r) r.abonnenten = (r.abonnenten ?? 0) + n
  }
  const zeilen = [...rows.values()]
    .filter((r) => r.aufrufe + r.bots > 0 || r.abonnenten !== null)
    .sort((a, b) => b.aufrufe - a.aufrufe || b.bots - a.bots || (b.abonnenten ?? 0) - (a.abonnenten ?? 0))
  return { seit: split[0]?.tag ?? null, zeilen, ministerienLesbar: ministerien !== null }
}

/**
 * The filtered lists' feeds by filter value (22.12.2026). Only days whose
 * file holds the split count, and the first of them is left out when
 * counting ran before it, as for the subscriptions (`nachQuelle`).
 *
 * THE KLUB SETS ARE SUMMED INTO ONE ROW, `eingebracht=gesetzt`, here and
 * not in the page: the day file keeps each set, the public figure says
 * only that one was chosen. A row per set would be a figure per Klub
 * without an official yardstick, read as their ranking
 * (`docs/decisions/framing.md`; maintainer, 22.12.2026).
 */
export function nachFilter(
  days: readonly Tagesstand[],
  oldest: Tagesstand | undefined,
  ministerien: ReadonlyMap<string, string> | null,
): ZugriffeNachFilter {
  const split = days.filter((d) => d.filter !== null).sort((a, b) => a.tag.localeCompare(b.tag))
  if (oldest !== undefined && oldest.filter === null) split.shift()
  const rows = new Map<string, ZugriffeFilter>()
  for (const d of split) for (const [key, z] of Object.entries(d.filter!)) {
    const teile = filterSchluesselTeile(key)
    if (!teile) continue
    const wert = teile.param === 'eingebracht' ? GESETZT : teile.wert
    const id = `${teile.liste}|${teile.param}=${wert}`
    let r = rows.get(id)
    if (!r) {
      const ministerium = teile.param === 'ministry' && wert !== ANDERER_WERT ? (ministerien?.get(wert) ?? null) : null
      rows.set(id, (r = { liste: teile.liste, param: teile.param, wert, ministerium, aufrufe: 0, bots: 0 }))
    }
    r.aufrufe += z.aufrufe
    r.bots += z.bots
  }
  const zeilen = [...rows.values()]
    .filter((r) => r.aufrufe + r.bots > 0)
    .sort((a, b) => b.aufrufe - a.aufrufe || b.bots - a.bots || a.liste.localeCompare(b.liste) || a.param.localeCompare(b.param) || a.wert.localeCompare(b.wert, 'de'))
  return { seit: split[0]?.tag ?? null, zeilen }
}

/** The buckets: a row of what could not be told apart, last whatever its count, as `sonstige` in `rangiere`. */
const PROGRAMM_EIMER = new Set<string>(['sonstige', 'ohne-kennung'])

/** A stored key as a row's identity; a kind or provider this release does not know folds into the nearest it does. */
function programmZeile(key: string): Pick<ZugriffeProgramm, 'art' | 'anbieter'> {
  const slash = key.indexOf('/')
  const art = slash < 0 ? key : key.slice(0, slash)
  if (!istProgrammArt(art)) return { art: 'sonstige', anbieter: null }
  const anbieter = slash < 0 ? null : key.slice(slash + 1)
  return { art, anbieter: anbieter !== null && istProgrammAnbieter(anbieter) ? anbieter : null }
}

/**
 * The program requests by kind of program. A day counts only when its rows
 * add up to its program column: the day the split began holds the requests
 * of the release before under the total alone, and so would a day a
 * rollback wrote. Days before the split are not zero, they were counted as
 * the total alone. A key this release no longer knows is not dropped, since
 * the rows must still add up (`programmZeile`).
 */
function nachProgramm(days: readonly Tagesstand[]): ZugriffeNachProgramm {
  const ganz = days
    .filter((d) => d.programme !== null)
    .filter((d) => sum(Object.values(d.programme!)) === sum(Object.values(d.seiten).map((z) => z.bots)))
    .sort((a, b) => a.tag.localeCompare(b.tag))
  const rows = new Map<string, ZugriffeProgramm>()
  for (const d of ganz) for (const [key, n] of Object.entries(d.programme!)) {
    const id = programmZeile(key)
    const k = `${id.art}/${id.anbieter ?? ''}`
    const r = rows.get(k) ?? { ...id, aufrufe: 0 }
    r.aufrufe += n
    rows.set(k, r)
  }
  const zeilen = [...rows.values()]
    .filter((r) => r.aufrufe > 0)
    .sort(
      (a, b) =>
        Number(PROGRAMM_EIMER.has(a.art)) - Number(PROGRAMM_EIMER.has(b.art)) ||
        b.aufrufe - a.aufrufe ||
        `${a.art}/${a.anbieter}`.localeCompare(`${b.art}/${b.anbieter}`),
    )
  return { seit: ganz[0]?.tag ?? null, zeilen }
}

/** Every Land, zeros included, most views first; a tie keeps `LAND_CODES` order. */
function nachLand(counts: ReadonlyMap<string, number>): ZugriffeLand[] {
  return LAND_CODES.map((land, i) => ({ land, aufrufe: counts.get(land)!, i }))
    .sort((a, b) => b.aufrufe - a.aufrufe || a.i - b.i)
    .map(({ land, aufrufe }) => ({ land, aufrufe }))
}

function sum(ns: readonly number[]): number {
  return ns.reduce((s, n) => s + n, 0)
}

/**
 * `days` in any order; `today` is the last day of the window, the first
 * counted day its first. Every day since counting began (14.11.2026): until
 * then the window was the last 30 days. The day files are kept, so the
 * window is what the page chooses to show, not what the server stores.
 *
 * THE OLDEST DAY FILE IS LEFT OUT, of every sum (14.11.2026). Counting
 * starts when a server first runs, somewhere inside a day, so that day is
 * always cut short — on this site a Friday with hardly a view, the first bar
 * of the chart reading as „nobody came". A rule, not a date, so a copy run
 * elsewhere drops its own first day; `seit` is the first full day, and the
 * page says the starting day is not in the figures.
 */
export function fasseZusammen(
  days: readonly Tagesstand[],
  today: Date,
  /** Code to name of the ministries `/abonnieren` offers; null when they could not be read. */
  ministerien: ReadonlyMap<string, string> | null,
): ZugriffePayload {
  const byTag = new Map(days.map((d) => [d.tag, d]))
  const oldestTag = [...byTag.keys()].sort()[0]
  const oldest = oldestTag === undefined ? undefined : byTag.get(oldestTag)
  if (oldestTag !== undefined) byTag.delete(oldestTag)
  const sorted = [...byTag.keys()].sort()

  const gesamt = { seiten: 0, feedKalender: 0, bots: 0 }
  for (const d of byTag.values()) {
    const r = zeile(d.tag, d)
    gesamt.seiten += r.seiten
    gesamt.feedKalender += r.feedKalender
    gesamt.bots += r.bots
  }

  const tage: ZugriffeTag[] = []
  const hosts = new Map<string, number>()
  const klassen = new Map<string, number>(KLASSEN.map((k) => [k, 0]))
  const laender = new Map<string, number>(LAND_CODES.map((l) => [l, 0]))
  const seit = sorted[0] ?? null
  for (let i = 0; seit !== null; i++) {
    const tag = utcTag(new Date(today.getTime() - i * DAY_MS))
    // Days before counting began are not zero, they are unknown.
    if (tag < seit) break
    const d = byTag.get(tag)
    tage.push(zeile(tag, d))
    for (const [h, n] of Object.entries(d?.herkunft ?? {})) hosts.set(h, (hosts.get(h) ?? 0) + n)
    // A class a later release dropped still has its count; it is not shown.
    for (const [stored, z] of Object.entries(d?.seiten ?? {})) {
      const k = KLASSE_VORHER[stored] ?? stored
      if (klassen.has(k)) klassen.set(k, klassen.get(k)! + z.aufrufe)
    }
    for (const [land, z] of Object.entries(d?.laender ?? {})) {
      if (laender.has(land)) laender.set(land, laender.get(land)! + z.aufrufe)
    }
  }

  const nachSeite = rangiere(KLASSEN.filter((k) => !FEED_KALENDER.has(k)), klassen)
  // The Länder's draft pages again, by Land: rows under their class, not
  // ranked beside it, so nothing is counted twice (18.12.2026, maintainer).
  const entwurfLand = nachSeite.find((r) => r.klasse === 'entwurf-land')
  if (entwurfLand) entwurfLand.laender = nachLand(laender)
  const nachAbo = rangiere(ABOS, klassen)

  // `andere` is a bucket, not a host: it is not ranked.
  hosts.delete(ANDERE)
  const herkunft = [...hosts]
    .filter(([, n]) => n >= HERKUNFT_MINDESTENS)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, ZUGRIFFE_HERKUNFT)
    .map(([host, aufrufe]) => ({ host, aufrufe }))

  const stand = [...byTag.values()].map((d) => d.stand).filter((s): s is string => s !== null).sort().at(-1) ?? null
  return { seit, gesamt, tage, nachSeite, nachAbo, nachQuelle: nachQuelle([...byTag.values()], oldest, today, ministerien), nachFilter: nachFilter([...byTag.values()], oldest, ministerien), nachProgramm: nachProgramm([...byTag.values()]), herkunft, stand }
}
