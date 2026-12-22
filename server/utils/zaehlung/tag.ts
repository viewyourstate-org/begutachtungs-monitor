/**
 * One UTC day of page-view counts, as kept in memory and on disk.
 * Counts and host names, nothing else: no address, no user agent, and of no single request a
 * time finer than the day. The one time a day carries is `stand`, when it was last written;
 * `/zugriffe` prints the newest, and `/datenschutz#zaehlung` says so (05.12.2026).
 *
 * `aufrufe` counts readers, `bots` the requests `programmArt` attributed to
 * programs — the two never overlap, so their sum is every counted request.
 * `programme` splits the day's `bots` by kind of program.
 */
import type { ProgrammSchluessel } from '#shared/utils/programme'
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
   * `<subscription key>@<service>`: every statement of the day, up to
   * `ANGABEN_HOECHSTENS`, so the summary can take their median
   * (`angabeDesTages`). A service polls a feed some 20 to 50 times a day and
   * states its whole number each time; anyone can send a user agent that
   * claims a figure, and the median does not move for a few of them, where
   * the largest figure would take the one forged (13.12.2026, maintainer).
   */
  abonnenten: Record<string, number[]>
  /**
   * The fetches of a filtered list's feed again, once per filter value they
   * carried (`filterZaehlSchluessel`, 22.12.2026): a fetch with three values
   * counts under three keys, so the map does not add up to the fetches.
   * Null in a day file written before.
   */
  filter: Record<string, Zaehler> | null
  /**
   * The `bots` requests again, by the kind of program its user agent claims
   * (`programmArt`, 15.12.2026): a key of `shared/utils/programme.ts`. Null
   * in a day file written before: those days hold the program total alone.
   */
  programme: Record<string, number> | null
  /** Readers' visits by referring host; bots carry none. */
  herkunft: Record<string, number>
  /** When the day was last written, ISO; null while it has never been. */
  stand: string | null
}

/** Distinct referring hosts kept per day; the rest add up under `ANDERE`. */
export const HERKUNFT_HOECHSTENS = 300
export const ANDERE = 'andere'
/** Statements kept per subscription, service and day: twice a poll every 15 minutes. */
export const ANGABEN_HOECHSTENS = 200

const TAG_RE = /^\d{4}-\d{2}-\d{2}$/

export function utcTag(now: Date): string {
  return now.toISOString().slice(0, 10)
}

export function istTag(tag: string): boolean {
  return TAG_RE.test(tag) && !Number.isNaN(Date.parse(`${tag}T00:00:00Z`))
}

export function leererTag(tag: string): Tagesstand {
  return { tag, seiten: {}, laender: {}, abos: {}, abonnenten: {}, filter: {}, programme: {}, herkunft: {}, stand: null }
}

export interface Erfassung extends Treffer {
  /** The program the request came from (`programmArt`), or null for a reader. */
  programm: ProgrammSchluessel | null
  /** The referring host (`herkunftHost`), or null. Ignored for programs. */
  herkunft: string | null
  /** The subscription key of a feed or calendar fetch (`aboSchluessel`), or null. */
  abo?: string | null
  /** What a feed service stated about its subscribers, or null; read only with `abo`. */
  abonnenten?: AbonnentenLautDienst | null
  /** The filter values of a filtered list's feed (`filterZaehlSchluessel`), or null. */
  filter?: readonly string[] | null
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

function addAbonnenten(map: Record<string, number[]>, key: string, ns: readonly number[]): void {
  const cur = own(map, key) ?? []
  map[key] = [...cur, ...ns.slice(0, Math.max(0, ANGABEN_HOECHSTENS - cur.length))]
}

/** The day's figure: the median of its statements, the lower of the two middle ones. */
export function angabeDesTages(angaben: readonly number[]): number | null {
  if (!angaben.length) return null
  const sorted = [...angaben].sort((a, b) => a - b)
  return sorted[Math.floor((sorted.length - 1) / 2)]!
}

/** Counts one request into `stand`, in place. */
export function erfasse(stand: Tagesstand, e: Erfassung): void {
  const z = e.programm ? { aufrufe: 0, bots: 1 } : { aufrufe: 1, bots: 0 }
  add(stand.seiten, e.klasse, z)
  if (e.land) add(stand.laender, e.land, z)
  // No cap as for the hosts: the routes name the keys from a closed set (`abos.ts`).
  if (e.abo) {
    stand.abos ??= {}
    add(stand.abos, e.abo, z)
    if (e.abonnenten) addAbonnenten(stand.abonnenten, `${e.abo}@${e.abonnenten.dienst}`, [e.abonnenten.anzahl])
  }
  // No cap: the route names the keys from closed sets (`filter.ts`).
  if (e.filter?.length) {
    stand.filter ??= {}
    for (const key of new Set(e.filter)) add(stand.filter, key, z)
  }
  // No cap either: the keys come from the closed lists of `shared/utils/programme.ts`.
  if (e.programm) {
    stand.programme ??= {}
    stand.programme[e.programm] = (own(stand.programme, e.programm) ?? 0) + 1
  }
  if (!e.programm && e.herkunft) addHerkunft(stand.herkunft, e.herkunft, 1)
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
    for (const [k, ns] of Object.entries(src.abonnenten)) addAbonnenten(out.abonnenten, k, ns)
  }
  // A day stays „not split" only while neither half was counted by subscription.
  if (a.abos === null && b.abos === null) out.abos = null
  else {
    const abos: Record<string, Zaehler> = {}
    for (const src of [a.abos, b.abos]) for (const [k, z] of Object.entries(src ?? {})) add(abos, k, z)
    out.abos = abos
  }
  // The same for the split by filter value.
  if (a.filter === null && b.filter === null) out.filter = null
  else {
    const filter: Record<string, Zaehler> = {}
    for (const src of [a.filter, b.filter]) for (const [k, z] of Object.entries(src ?? {})) add(filter, k, z)
    out.filter = filter
  }
  // The same for the split by program.
  if (a.programme === null && b.programme === null) out.programme = null
  else {
    const programme: Record<string, number> = {}
    for (const src of [a.programme, b.programme]) for (const [k, n] of Object.entries(src ?? {})) programme[k] = (own(programme, k) ?? 0) + n
    out.programme = programme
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

/** The subscriber statements; absent reads as empty. */
function angabenMap(v: unknown): Record<string, number[]> | null {
  if (v === undefined) return {}
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const out: Record<string, number[]> = {}
  for (const [k, ns] of Object.entries(v)) {
    if (!Array.isArray(ns)) return null
    const counts = ns.map(count)
    if (counts.some((c) => c === null)) return null
    out[k] = counts as number[]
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
  // Absent in a file from before the split, null when such a day was written back.
  const nichtAufgeteilt = r.abos === undefined || r.abos === null
  const abos = nichtAufgeteilt ? null : zaehlerMap(r.abos)
  if (!seiten || !laender || (!nichtAufgeteilt && !abos)) return null
  const abonnenten = angabenMap(r.abonnenten)
  if (!abonnenten) return null
  const filterNichtAufgeteilt = r.filter === undefined || r.filter === null
  const filter = filterNichtAufgeteilt ? null : zaehlerMap(r.filter)
  if (!filterNichtAufgeteilt && !filter) return null
  const herkunft = zahlMap(r.herkunft)
  if (!herkunft) return null
  const programmeNichtAufgeteilt = r.programme === undefined || r.programme === null
  const programme = programmeNichtAufgeteilt ? null : zahlMap(r.programme)
  if (!programmeNichtAufgeteilt && !programme) return null
  const stand = typeof r.stand === 'string' ? r.stand : null
  return { tag: r.tag, seiten, laender, abos, abonnenten, filter, programme, herkunft, stand }
}
