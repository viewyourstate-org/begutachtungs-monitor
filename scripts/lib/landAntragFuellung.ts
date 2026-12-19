/**
 * The pure parts of `corpus/landAntragFuellung.ts` (19.12.2026): how a
 * Landtag motion is tied to the law it became, how its fill is counted,
 * which cases are read by hand, and how the run paces and caches its
 * requests. Everything that reads or compares a text is the production
 * code the script imports; nothing here judges a text.
 */
import { createHash } from 'node:crypto'
import type { LandCode, LandLaw } from '../../shared/types'
import type { LandAntragRead, LandAntragReader } from '../../server/utils/laender/antraege/common'

/* ------------------------------- the tie ------------------------------- */

/** How a law was tied to a motion: the reader's `idOfRoute`, its `routeKeys` against `joinKeys`, or the Landesgesetzblatt the register names. */
export type TieBy = 'route' | 'routeKey' | 'lgbl'

export interface Tie {
  law: LandLaw
  by: TieBy[]
}

export interface TieResult {
  /** Motion id → the laws tied to it. */
  ties: Map<string, Tie[]>
  /** A law whose signals point at more than one motion: tied to none, named. */
  conflicts: { law: LandLaw; motions: string[] }[]
}

/**
 * Ties each law to the one motion its signals name, never by title: the
 * route's id (`idOfRoute`), a key the route names that exactly one motion
 * carries (`routeKeys`, `joinKeys`), the Landesgesetzblatt the register
 * names for exactly one motion. Signals that disagree tie nothing — a law
 * is never tied to two motions.
 */
export function tieMotions(motions: readonly LandAntragRead[], laws: readonly LandLaw[], reader: Pick<LandAntragReader, 'idOfRoute' | 'routeKeys'>): TieResult {
  const byId = new Map(motions.map((m) => [m.id, m]))
  const ties = new Map<string, Tie[]>()
  const conflicts: TieResult['conflicts'] = []
  for (const law of laws) {
    const found = new Map<string, TieBy[]>()
    const add = (id: string, by: TieBy) => found.set(id, [...(found.get(id) ?? []), by])
    const dates = { decidedAt: law.decidedAt ?? '', date: law.date }
    if (law.route) {
      const id = reader.idOfRoute(law.route, dates)
      if (id && byId.has(id)) add(id, 'route')
      for (const key of reader.routeKeys?.(law.route, dates) ?? []) {
        const holders = motions.filter((m) => m.joinKeys?.includes(key))
        if (holders.length === 1) add(holders[0]!.id, 'routeKey')
      }
    }
    const named = motions.filter((m) => m.lgbl && m.lgbl.number === law.number && m.lgbl.year === law.year)
    if (named.length === 1) add(named[0]!.id, 'lgbl')
    if (found.size > 1) conflicts.push({ law, motions: [...found.keys()] })
    else if (found.size === 1) {
      const [id, by] = [...found][0]!
      ties.set(id, [...(ties.get(id) ?? []), { law, by }])
    }
  }
  return { ties, conflicts }
}

/** One law per Landesgesetzblatt, the first answer's where two periods' answers both hold it. */
export function uniqueLaws(laws: readonly LandLaw[]): LandLaw[] {
  const seen = new Set<string>()
  return laws.filter((l) => {
    const key = `${l.land}:${l.year}:${l.number}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** Whether a motion lies in the span: brought in on or after `from`; `undated` where the register gives no day. */
export function spanOf(m: Pick<LandAntragRead, 'date'>, from: string): 'in' | 'before' | 'undated' {
  if (!m.date) return 'undated'
  return m.date >= from ? 'in' : 'before'
}

/* ------------------------------- the fill ------------------------------ */

export interface Fill {
  /** Units of the text as filed that the comparison read. */
  filed: number
  inserted: number
}

/** The thresholds of `antragFuellung.ts`: at least one, at least five, at least as many inserted as filed („mind. verdoppelt"). */
export function fillMarks(f: Fill): { any: boolean; five: boolean; doubled: boolean } {
  return { any: f.inserted >= 1, five: f.inserted >= 5, doubled: f.filed > 0 && f.inserted >= f.filed }
}

/** The median of a list of counts; null for none. */
export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2
}

/**
 * The cases a person reads (memo 5.8: a count cannot tell a new rule from a
 * technical one): up to `filled` with the most inserted units (at least
 * one), then up to `zero` with none inserted, the longest texts first.
 */
export function pickSamples<T extends Fill>(rows: readonly T[], filled = 3, zero = 2): { klass: 'gefüllt' | 'nichts eingefügt'; row: T }[] {
  const full = rows.filter((r) => r.inserted >= 1).sort((a, b) => b.inserted - a.inserted || b.filed - a.filed).slice(0, filled)
  const none = rows.filter((r) => r.inserted === 0).sort((a, b) => b.filed - a.filed).slice(0, zero)
  return [...full.map((row) => ({ klass: 'gefüllt' as const, row })), ...none.map((row) => ({ klass: 'nichts eingefügt' as const, row }))]
}

/** A reason as the summary groups it: digits and quoted names folded, so one cause is one line. */
export function reasonKey(reason: string): string {
  return reason.replace(/„[^“"]*[“"]/g, '„…“').replace(/https?:\/\/\S+/g, '<url>').replace(/\d+/g, 'n').slice(0, 200)
}

/**
 * Vorarlberg's motion text, for this measurement only (maintainer,
 * 19.12.2026): the LIS links each motion's PDF on its maker's host, which
 * also serves other customers' databases, so the server's list of hosts
 * (`UPSTREAM_HOSTS`) does not take it and the reader gives no `textUrl`.
 * The script follows the link the motion's own page carries
 * (`OpenPDF("…")`), and only over https to `agi-imc.de` under `/VLR/`,
 * Vorarlberg's Landtag's database there; anything else is null. Whether
 * the page was read live in this run (Vorarlberg's condition) is the
 * caller's check.
 */
export function vbgFiledPdfOf(html: string): string | null {
  const raw = /OpenPDF\("([^"]+)"\)/.exec(html)?.[1]
  if (!raw) return null
  let url: URL
  try {
    url = new URL(raw.replace(/&amp;/g, '&'))
  } catch {
    return null
  }
  return url.protocol === 'https:' && url.hostname === 'agi-imc.de' && !url.port && url.pathname.startsWith('/VLR/') ? url.href : null
}

/* ------------------------------- traffic ------------------------------- */

/** The hosts of each Land's register and documents, for the budget of a cold read. */
export const LAND_HOSTS: Readonly<Partial<Record<LandCode, readonly string[]>>> = {
  bgld: ['ltmobil.bgld-landtag.at'],
  noe: ['noe-landtag.gv.at'],
  ooe: ['www2.land-oberoesterreich.gv.at'],
  sbg: ['service.salzburg.gv.at', 'www.salzburg.gv.at'],
  stmk: ['pallast2.stmk.gv.at'],
  vbg: ['suche.vorarlberg.at', 'agi-imc.de'],
  w: ['www.wien.gv.at'],
}

export function landOfHost(host: string): LandCode | null {
  for (const [land, hosts] of Object.entries(LAND_HOSTS)) if (hosts.includes(host)) return land as LandCode
  return null
}

/** One request per host every five seconds; Steiermark's PALLAST every ten (`foundations.md`, „Upstream blocks are respected"). */
export function paceMsOf(host: string): number {
  return host === 'pallast2.stmk.gv.at' ? 10_000 : 5_000
}

/** The file name of one request's answer on disk: method, URL and body hashed. */
export function rawKeyOf(method: string, url: string, body: string): string {
  return createHash('sha256').update(`${method.toUpperCase()} ${url}\n${body}`).digest('hex').slice(0, 32)
}
