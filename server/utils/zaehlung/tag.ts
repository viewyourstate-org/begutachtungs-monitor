/**
 * One UTC day of page-view counts, as kept in memory and on disk.
 * Counts and host names, nothing else: no address, no user agent, and of no single request a
 * time finer than the day. The one time a day carries is `stand`, when it was last written;
 * `/zugriffe` prints the newest, and `/datenschutz#zaehlung` says so (05.12.2026).
 *
 * `aufrufe` counts readers, `bots` the requests `istBot` attributed to
 * programs — the two never overlap, so their sum is every counted request.
 */
import type { AbonnentenLautDienst } from './bots'
import type { Klasse, Treffer } from './klassen'

export interface Zaehler {
  aufrufe: number
  bots: number
}

export interface Tagesstand {
  /** UTC day, `YYYY-MM-DD`. */
  tag: string
  seiten: Partial<Record<Klasse, Zaehler>> & Record<string, Zaehler>
  /** The `entwurf-land` requests again, by Land code. */
  laender: Record<string, Zaehler>
  /**
   * The `feed` and `kalender` requests again, by subscription (`aboSchluessel`,
   * 13.12.2026). Null in a day file written before: those days hold the two
   * totals alone, and are not read as „nothing subscribed".
   */
  abos: Record<string, Zaehler> | null
  /**
   * Subscribers a feed service stated that day (`abonnentenLautDienst`), by
   * `<subscription key>@<service>`, the largest figure of the day: a service
   * fetches many times a day and states its whole number each time.
   */
  abonnenten: Record<string, number>
  /** Readers' visits by referring host; bots carry none. */
  herkunft: Record<string, number>
  /** When the day was last written, ISO; null while it has never been. */
  stand: string | null
}

/** Distinct referring hosts kept per day; the rest add up under `ANDERE`. */
export const HERKUNFT_HOECHSTENS = 300
export const ANDERE = 'andere'
/**
 * Distinct subscription keys kept per day; the rest add up under
 * `<klasse>:andere`. Today some 30 keys exist; the cap bounds the one open
 * vocabulary, the ministry's code (`abos.ts`).
 */
export const ABOS_HOECHSTENS = 60

const TAG_RE = /^\d{4}-\d{2}-\d{2}$/

export function utcTag(now: Date): string {
  return now.toISOString().slice(0, 10)
}

export function istTag(tag: string): boolean {
  return TAG_RE.test(tag) && !Number.isNaN(Date.parse(`${tag}T00:00:00Z`))
}

export function leererTag(tag: string): Tagesstand {
  return { tag, seiten: {}, laender: {}, abos: {}, abonnenten: {}, herkunft: {}, stand: null }
}

export interface Erfassung extends Treffer {
  bot: boolean
  /** The referring host (`herkunftHost`), or null. Ignored for bots. */
  herkunft: string | null
  /** The subscription key of a feed or calendar fetch (`aboSchluessel`), or null. */
  abo?: string | null
  /** What a feed service stated about its subscribers, or null; read only with `abo`. */
  abonnenten?: AbonnentenLautDienst | null
}

/**
 * A key's own entry. The keys come from outside (a referring host above
 * all), and a plain object answers `constructor` with Object's own — read
 * as a count, that turned the day's file into one `lies` refuses.
 */
function own<T>(map: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined
}

function add(map: Record<string, Zaehler>, key: string, z: Zaehler): void {
  const cur = own(map, key) ?? { aufrufe: 0, bots: 0 }
  map[key] = { aufrufe: cur.aufrufe + z.aufrufe, bots: cur.bots + z.bots }
}

/** Adds `n` visits from `host`, under `ANDERE` once the day holds its cap of hosts. */
function addHerkunft(map: Record<string, number>, host: string, n: number): void {
  if (own(map, host) === undefined && host !== ANDERE) {
    const distinct = Object.keys(map).filter((h) => h !== ANDERE).length
    if (distinct >= HERKUNFT_HOECHSTENS) host = ANDERE
  }
  map[host] = (own(map, host) ?? 0) + n
}

/** The key itself, or `<klasse>:andere` once the day holds its cap of keys. */
function aboKey(map: Record<string, unknown>, key: string): string {
  if (own(map, key) !== undefined) return key
  const andere = `${key.split(':')[0]}:${ANDERE}`
  const distinct = Object.keys(map).filter((k) => !k.endsWith(`:${ANDERE}`)).length
  return distinct >= ABOS_HOECHSTENS ? andere : key
}

function addAbonnenten(map: Record<string, number>, key: string, n: number): void {
  map[key] = Math.max(own(map, key) ?? 0, n)
}

/** Counts one request into `stand`, in place. */
export function erfasse(stand: Tagesstand, e: Erfassung): void {
  const z = e.bot ? { aufrufe: 0, bots: 1 } : { aufrufe: 1, bots: 0 }
  add(stand.seiten, e.klasse, z)
  if (e.land) add(stand.laender, e.land, z)
  if (e.abo) {
    stand.abos ??= {}
    const key = aboKey(stand.abos, e.abo)
    add(stand.abos, key, z)
    if (e.abonnenten) addAbonnenten(stand.abonnenten, `${key}@${e.abonnenten.dienst}`, e.abonnenten.anzahl)
  }
  if (!e.bot && e.herkunft) addHerkunft(stand.herkunft, e.herkunft, 1)
}

/**
 * The sum of two aggregates of the same day — the file a restart found and
 * what the new process counted since. The cap holds over the sum; `stand`
 * is the later of the two.
 */
export function verbinde(a: Tagesstand, b: Tagesstand): Tagesstand {
  const out = leererTag(a.tag)
  for (const src of [a, b]) {
    for (const [k, z] of Object.entries(src.seiten)) add(out.seiten, k, z)
    for (const [k, z] of Object.entries(src.laender)) add(out.laender, k, z)
    for (const [k, n] of Object.entries(src.abonnenten)) addAbonnenten(out.abonnenten, k, n)
  }
  // A day stays „not split" only while neither half was counted by subscription.
  if (a.abos === null && b.abos === null) out.abos = null
  else {
    const abos: Record<string, Zaehler> = {}
    for (const src of [a.abos, b.abos]) for (const [k, z] of Object.entries(src ?? {})) add(abos, aboKey(abos, k), z)
    out.abos = abos
  }
  // Largest first, so the cap keeps the hosts that matter and folds the tail.
  const hosts = new Map<string, number>()
  for (const src of [a, b]) for (const [h, n] of Object.entries(src.herkunft)) hosts.set(h, (hosts.get(h) ?? 0) + n)
  for (const [h, n] of [...hosts].sort((x, y) => y[1] - x[1])) addHerkunft(out.herkunft, h, n)
  const stands = [a.stand, b.stand].filter((s): s is string => s !== null).sort()
  out.stand = stands.at(-1) ?? null
  return out
}

export function serialisiere(stand: Tagesstand): string {
  return `${JSON.stringify(stand, null, 1)}\n`
}

function count(v: unknown): number | null {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null
}

function zaehlerMap(v: unknown): Record<string, Zaehler> | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const out: Record<string, Zaehler> = {}
  for (const [k, z] of Object.entries(v)) {
    if (!z || typeof z !== 'object') return null
    const aufrufe = count((z as Zaehler).aufrufe)
    const bots = count((z as Zaehler).bots)
    if (aufrufe === null || bots === null) return null
    out[k] = { aufrufe, bots }
  }
  return out
}

/** A map of plain counts; absent reads as empty, as in files written before the field. */
function zahlMap(v: unknown): Record<string, number> | null {
  if (v === undefined) return {}
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const out: Record<string, number> = {}
  for (const [k, n] of Object.entries(v)) {
    const c = count(n)
    if (c === null) return null
    out[k] = c
  }
  return out
}

/** A day read back from its file, or null when the file is not one — a corrupt file is skipped, not half-read. */
export function lies(text: string): Tagesstand | null {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.tag !== 'string' || !istTag(r.tag)) return null
  const seiten = zaehlerMap(r.seiten)
  const laender = zaehlerMap(r.laender ?? {})
  const abos = r.abos === undefined ? null : zaehlerMap(r.abos)
  if (!seiten || !laender || (r.abos !== undefined && !abos)) return null
  const abonnenten = zahlMap(r.abonnenten)
  if (!abonnenten) return null
  const herkunft = zahlMap(r.herkunft)
  if (!herkunft) return null
  const stand = typeof r.stand === 'string' ? r.stand : null
  return { tag: r.tag, seiten, laender, abos, abonnenten, herkunft, stand }
}
