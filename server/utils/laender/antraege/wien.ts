/**
 * The Wiener Landtag's Initiativanträge (19.12.2026), read from Infodat
 * („Informationsdatenbank des Wiener Landtages und Gemeinderates",
 * `docs/research/landtagsregister.md`, „Wien").
 *
 * WHAT INFODAT HOLDS. Infodat is a Next.js site; a result list carries its
 * rows not as HTML but in the page's React payload (`self.__next_f`), the
 * search form's options likewise. Three pages are read, all GET, all what
 * the site's own form loads:
 *
 * - `/infodat/suche`: the Landtag's periods with their dates („22",
 *   from 2025-06-10, open; 21 „(vollständig)") and the ids of the
 *   Vorgangstypen. Both are read from the page, never written here.
 * - `/infodat/suchergebnisse?legislativePeriodNumber=22&committees=L&procedureTypeId=…&page=n`:
 *   20 rows a page with id (`detvid`), Betreff, Aktenzahl and session days,
 *   and the stated count („23 Vorgänge gefunden").
 * - `/infodat/ergdt?detvid=…`: one Vorgang, server-rendered HTML: Sitzung,
 *   Aktenzahl with the motion's PDF, Betreff, Beteiligte („Name (SPÖ) als
 *   LABG und Antragstellerin"), „Zugewiesen zu", where there is one
 *   „Erledigung".
 *
 * EVERY INITIATIVANTRAG OF THE LANDTAG CARRIES A DRAFT LAW. Read 19.12.2026:
 * all 89 of periods 21 and 22 stand under an Aktenzahl of the file group
 * „LG" (Landesgesetzgebung), and every Betreff names a law, many without
 * the words `isLawMotionTitle` looks for („Änderung der Verfassung der
 * Bundeshauptstadt Wien", „Novellierung des Wiener Museumsgesetzes"). A
 * motion asking the Landesregierung to act is a Beschlussantrag or Antrag in
 * Infodat, another type. So the register's type and file group are the flag
 * (`isWienLawMotion`); the title is the fallback for a row outside „LG".
 *
 * WHAT BECAME OF IT stands on a second Vorgang. The Initiativantrag's own
 * page records the filing and the Zuweisung, never an Erledigung (none of
 * the 23 of period 22). When the Landtag passes the law, Infodat adds a
 * Vorgang of type „Gesetzesentwurf (Erläuterungen und LGBl)" under the SAME
 * Aktenzahl, its Betreff ending „(LGBl 58/2026 kundgemacht am 15.12.2026)",
 * or „(Landesgesetzblatt folgt nach der Kundmachung)" until then, and
 * „(wurde als Initiativantrag eingebracht)". Its list is read per period
 * and joined by Aktenzahl (`gesetzesentwurfStates`): promulgated with the
 * LGBl, or decided. Without one, an Erledigung on the motion's own page
 * decides; without that, the motion is open while its period runs, and
 * `unknown` with the register's last word once the period closed (Infodat
 * marks the period „(vollständig)"): that it ended with the period is read
 * nowhere.
 *
 * RIS links the motion's own Vorgang for a law that came as an
 * Initiativantrag (`InitiativantragLink`, „ergdt?detvid=202279" for LGBl.
 * Nr. 58/2026, checked 19.12.2026), so the motion's id is its `detvid` and
 * `idOfRoute` reads it from the link.
 *
 * NO PERSON. The Beteiligte name the deputies who signed; the Klubs are the
 * Fraktion each row names in brackets, of the rows whose role is
 * „Antragsteller" or „Antragstellerin" (`legal.md`, „A holder of public
 * office is named …": the movers of an Antrag are named by the Klub). A
 * name never leaves `antragstellerClubs`.
 *
 * COST, cold: 1 (`suche`) + per period ⌈motions/20⌉ + ⌈Gesetzesentwürfe/20⌉
 * list pages (a closed period's Gesetzesentwürfe and the next one's) + 1 page per
 * motion. Period 22 on 19.12.2026: 1 + 2 + 2 + 23.
 *
 * THE GATE. A page without the form's options or the result payload is not
 * Infodat's (`LandSourceError`); a list whose rows do not reach its stated
 * count, or a row of another type, is a filter Infodat did not apply
 * (`LandSourceError`); a motion page without its Aktenzahl, or with
 * another, is an entry that could not be read (`LandEntryError`).
 *
 * Deliberately free of Nitro globals.
 */
import type { LandAntragState, LandLawRoute } from '#shared/types'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../../parliament/htmlText'
import { LandEntryError, LandSourceError } from '../gate'
import { antragIdOf, clubsOf, htmlText, isLawMotionTitle, isoDay, type AntragFetch, type LandAntragRead, type LandAntragReader } from './common'

export const INFODAT = 'https://www.wien.gv.at/infodat'

/** The Vorgangstypen read, by the name Infodat gives them; their ids come from the form. */
export const TYPE_INITIATIVANTRAG = 'Initiativantrag'
export const TYPE_GESETZESENTWURF = 'Gesetzesentwurf (Erläuterungen und LGBl)'

/* ------------------------------------------------------------------ *
 * The React payload
 * ------------------------------------------------------------------ */

const PUSH_RE = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g

/**
 * The page's React payload as one text: the strings the page pushes into
 * `self.__next_f`, decoded and joined. Rows are „id:value\n", a long text
 * „id:T<hex bytes>,<text>" without a line end.
 */
export function flightOf(html: string): string {
  let out = ''
  for (const m of html.matchAll(PUSH_RE)) {
    try {
      out += JSON.parse(m[1]!) as string
    } catch {
      // A push that is no JSON string is not one the page's data is in.
    }
  }
  return out
}

export interface Flight {
  /** The JSON rows, by id, unparsed. */
  rows: Map<string, string>
  /** The text rows („2b:T447,…"), by id; a string „$2b" in a row stands for one. */
  texts: Map<string, string>
}

/**
 * A payload → its rows. A JSON row ends at a line end; a text row is
 * „id:T<hex>,": that many bytes of UTF-8 and no line end, so a reader that
 * splits on lines runs it into the row after it.
 */
export function flightRows(flight: string): Flight {
  const bytes = new TextEncoder().encode(flight)
  const decoder = new TextDecoder()
  const rows = new Map<string, string>()
  const texts = new Map<string, string>()
  const NL = 10
  const COLON = 58
  let i = 0
  while (i < bytes.length) {
    if (bytes[i] === NL) {
      i++
      continue
    }
    const colon = bytes.indexOf(COLON, i)
    if (colon < 0) break
    const id = decoder.decode(bytes.subarray(i, colon))
    const t = /^T([0-9a-f]+),/.exec(decoder.decode(bytes.subarray(colon + 1, colon + 20)))
    if (t) {
      const start = colon + 1 + t[0].length
      const end = start + parseInt(t[1]!, 16)
      texts.set(id, decoder.decode(bytes.subarray(start, end)))
      i = end
      continue
    }
    let end = bytes.indexOf(NL, colon)
    if (end < 0) end = bytes.length
    rows.set(id, decoder.decode(bytes.subarray(colon + 1, end)))
    i = end + 1
  }
  return { rows, texts }
}

/** The JSON row that holds `"key":`, parsed; null where no row holds it. */
function flightRowWith(flight: Flight, key: string): unknown {
  for (const row of flight.rows.values()) {
    if (!row.includes(`"${key}":`)) continue
    try {
      return JSON.parse(row)
    } catch {
      return null
    }
  }
  return null
}

/** The first object under `value` that has `key`, depth first. */
function findWithKey(value: unknown, key: string): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null
  if (!Array.isArray(value) && key in value) return value as Record<string, unknown>
  for (const v of Object.values(value)) {
    const hit = findWithKey(v, key)
    if (hit) return hit
  }
  return null
}

/** A payload string as the page shows it: „$$…" is a „$", „$2b" the text row 2b. */
function resolved(v: unknown, texts: Map<string, string>): string | null {
  if (typeof v !== 'string') return null
  if (v.startsWith('$$')) return v.slice(1)
  if (!v.startsWith('$')) return v
  return texts.get(v.slice(1)) ?? null
}

/* ------------------------------------------------------------------ *
 * The search form: periods and types
 * ------------------------------------------------------------------ */

export interface InfodatPeriod {
  number: number
  /** ISO. */
  start: string
  /** ISO; null while the period runs. */
  end: string | null
}

export interface InfodatOptions {
  /** The Landtag's periods, newest first. */
  periods: InfodatPeriod[]
  /** Vorgangstyp name → id. */
  types: Map<string, number>
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/

/** `/infodat/suche` → the Landtag's periods and the Vorgangstypen. */
export function parseInfodatOptions(html: string): InfodatOptions {
  const row = findWithKey(flightRowWith(flightRows(flightOf(html)), 'searchFormOptions'), 'searchFormOptions')
  const options = row?.searchFormOptions as Record<string, unknown> | undefined
  const periodRows = options?.legislativePeriodOptions
  const typeRows = options?.procedureTypeOptions
  if (!Array.isArray(periodRows) || !Array.isArray(typeRows)) {
    throw new LandSourceError('w', 'Infodat-Suche ohne Perioden und Vorgangstypen')
  }
  const periods: InfodatPeriod[] = []
  for (const p of periodRows as Record<string, unknown>[]) {
    if (p.committee !== 'L') continue
    const start = typeof p.startDate === 'string' && ISO_RE.test(p.startDate) ? p.startDate : null
    const end = typeof p.endDate === 'string' && ISO_RE.test(p.endDate) ? p.endDate : null
    if (typeof p.number !== 'number' || !start || (p.endDate != null && !end)) {
      throw new LandSourceError('w', 'Periode des Landtags ohne Nummer oder Datum')
    }
    periods.push({ number: p.number, start, end })
  }
  const types = new Map<string, number>()
  for (const t of typeRows as Record<string, unknown>[]) {
    if (typeof t.longDescription === 'string' && typeof t.id === 'number') types.set(t.longDescription, t.id)
  }
  if (!periods.length || !types.has(TYPE_INITIATIVANTRAG) || !types.has(TYPE_GESETZESENTWURF)) {
    throw new LandSourceError('w', 'Infodat-Suche ohne Landtag, Initiativantrag oder Gesetzesentwurf')
  }
  periods.sort((a, b) => b.number - a.number)
  return { periods, types }
}

/* ------------------------------------------------------------------ *
 * A result list
 * ------------------------------------------------------------------ */

export interface InfodatRow {
  /** `detvid`. */
  id: number
  subject: string
  /** The Aktenzahl as written. */
  aktenzahl: string
  type: string
  /** ISO, as listed. */
  sessionDays: string[]
}

export interface InfodatPage {
  rows: InfodatRow[]
  total: number
  page: number
  pages: number
}

export function resultsUrl(period: number, typeId: number, page: number): string {
  const q = new URLSearchParams({ legislativePeriodNumber: String(period), committees: 'L', procedureTypeId: String(typeId) })
  if (page > 1) q.set('page', String(page))
  return `${INFODAT}/suchergebnisse?${q}`
}

/** One page of `/infodat/suchergebnisse` → its rows and the stated count. */
export function parseInfodatResults(html: string): InfodatPage {
  const flight = flightRows(flightOf(html))
  const props = findWithKey(flightRowWith(flight, 'results'), 'results')
  if (!props || !Array.isArray(props.results) || typeof props.totalResults !== 'number') {
    throw new LandSourceError('w', 'Infodat-Ergebnisliste ohne Ergebnisse und Anzahl')
  }
  const { texts } = flight
  const rows = (props.results as Record<string, unknown>[]).map((r): InfodatRow => {
    const subject = resolved(r.subject, texts)
    const aktenzahl = resolved(r.prz, texts)
    const type = resolved(r.procedureTypeName, texts)
    const days = Array.isArray(r.sessionDays) ? r.sessionDays.filter((d): d is string => typeof d === 'string' && ISO_RE.test(d)) : []
    if (typeof r.id !== 'number' || !subject || !aktenzahl || !type) {
      throw new LandEntryError('w', `Vorgang ${String(r.id)} ohne Betreff, Aktenzahl oder Typ`)
    }
    return { id: r.id, subject: clean(subject), aktenzahl: aktenzahl.trim(), type, sessionDays: days.sort() }
  })
  return {
    rows,
    total: props.totalResults,
    page: typeof props.currentPage === 'number' ? props.currentPage : 1,
    pages: typeof props.totalPages === 'number' ? props.totalPages : 1,
  }
}

/** Every row of one type in one period, page by page, held to the stated count and the type. */
async function readList(fetch: AntragFetch, period: number, type: string, typeId: number): Promise<InfodatRow[]> {
  const first = parseInfodatResults(await fetch.text(resultsUrl(period, typeId, 1)))
  const rows = [...first.rows]
  for (let page = 2; page <= first.pages; page++) {
    rows.push(...parseInfodatResults(await fetch.text(resultsUrl(period, typeId, page))).rows)
  }
  if (rows.length !== first.total || new Set(rows.map((r) => r.id)).size !== rows.length) {
    throw new LandSourceError('w', `${type}, Periode ${period}: ${rows.length} Zeilen gelesen, ${first.total} genannt`)
  }
  const other = rows.find((r) => r.type !== type)
  if (other) throw new LandSourceError('w', `${type}, Periode ${period}: Zeile vom Typ „${other.type}"`)
  return rows
}

/**
 * Whether an Initiativantrag row carries a draft law: the file group „LG"
 * (Landesgesetzgebung) of its Aktenzahl, else its title.
 */
export function isWienLawMotion(row: Pick<InfodatRow, 'aktenzahl' | 'subject'>): boolean {
  return /^LG-/.test(row.aktenzahl) || isLawMotionTitle(row.subject)
}

/* ------------------------------------------------------------------ *
 * The outcome: the Gesetzesentwurf under the same Aktenzahl
 * ------------------------------------------------------------------ */

export interface WienOutcome {
  state: LandAntragState
  stateLabel: string
  stateDate: string
  lgbl: { number: number; year: number } | null
}

const PROMULGATED_RE = /\((LGBl\.?\s*(?:Nr\.?\s*)?(\d+)\/(\d{4}) kundgemacht am (\d{1,2})\.(\d{1,2})\.(\d{4}))\)/
const PENDING_RE = /\((Landesgesetzblatt folgt nach der Kundmachung)\)/

/** A Gesetzesentwurf row → what became of the motion under its Aktenzahl. */
export function outcomeOfGesetzesentwurf(row: Pick<InfodatRow, 'subject' | 'sessionDays'>): WienOutcome {
  const decidedAt = row.sessionDays.at(-1) ?? ''
  const p = PROMULGATED_RE.exec(row.subject)
  if (p) {
    return {
      state: 'promulgated',
      stateLabel: p[1]!,
      stateDate: isoDay(p[4]!, p[5]!, p[6]!) ?? '',
      lgbl: { number: Number(p[2]), year: Number(p[3]) },
    }
  }
  const pending = PENDING_RE.exec(row.subject)
  if (pending) return { state: 'decided', stateLabel: pending[1]!, stateDate: decidedAt, lgbl: null }
  // A Gesetzesentwurf that names neither: the register's type, not a guess at its outcome.
  return { state: 'unknown', stateLabel: TYPE_GESETZESENTWURF, stateDate: decidedAt, lgbl: null }
}

/** Aktenzahl → outcome, the latest Gesetzesentwurf where one stands twice. */
export function gesetzesentwurfStates(rows: readonly InfodatRow[]): Map<string, WienOutcome> {
  const out = new Map<string, { at: string; outcome: WienOutcome }>()
  for (const r of rows) {
    const at = r.sessionDays.at(-1) ?? ''
    const had = out.get(r.aktenzahl)
    if (!had || at > had.at) out.set(r.aktenzahl, { at, outcome: outcomeOfGesetzesentwurf(r) })
  }
  return new Map([...out].map(([k, v]) => [k, v.outcome]))
}

/* ------------------------------------------------------------------ *
 * The motion's own page
 * ------------------------------------------------------------------ */

export interface WienVorgang {
  aktenzahl: string
  /** The type in brackets after the Aktenzahl. */
  type: string | null
  subject: string
  /** „16. Sitzung des Landtages vom 16.11.2026", verbatim. */
  session: string | null
  sessionDate: string
  /** The Aktenzahl's PDF. */
  textUrl: string | null
  clubs: string[] | null
  committee: string | null
  erledigung: string | null
}

function text(html: string): string {
  return htmlText(html.replace(/<!--[\s\S]*?-->/g, ''))
}

function clean(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

/** The HTML after `<h2 …>heading</h2>` up to the next heading or section. */
function section(html: string, heading: string): string | null {
  const m = new RegExp(`<h2[^>]*>\\s*${heading}\\s*</h2>([\\s\\S]*?)(?=<h2|</wm-section>)`).exec(html)
  return m ? m[1]! : null
}

/** The value after a `<strong>Label:</strong>` up to the end of its item. */
function labelled(html: string, label: string): string | null {
  const m = new RegExp(`<strong>\\s*${label}:\\s*</strong>([\\s\\S]*?)(?=</li>|</p>\\s*</li>|<strong>)`).exec(html)
  return m ? m[1]! : null
}

/** A deputy row's Fraktion: the last bracket before „als <role>". */
const PARTICIPANT_RE = /\(([^()]+)\)\s*als\s+(.+)$/
const MOVER_RE = /\bAntragsteller(?:in)?\b/
/** Infodat's word for a deputy without a Klub („Mandatare ohne Klubzugehörigkeit"): no Klub to name. */
const NO_CLUB_RE = /^ohne klub$/i

/**
 * The Beteiligte table → the Klubs of the movers. Reads the first cell of
 * each row and keeps only the bracket: the name before it never leaves.
 */
export function antragstellerClubs(html: string): string[] | null {
  const table = section(html, 'Beteiligte')
  if (!table) return null
  const clubs: string[] = []
  for (const [, cell] of table.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>/g)) {
    const m = PARTICIPANT_RE.exec(text(cell!))
    if (!m || !MOVER_RE.test(m[2]!)) continue
    const club = m[1]!.trim()
    if (!NO_CLUB_RE.test(club)) clubs.push(club)
  }
  return clubsOf(clubs)
}

/** `/infodat/ergdt?detvid=…` → the Vorgang. */
export function parseWienVorgang(html: string, detvid: number): WienVorgang {
  const akt = section(html, 'Aktenzahl')
  const aktenzahl = akt ? /<p[^>]*>([^<]+)<\/p>/.exec(akt)?.[1] : null
  const subjectHtml = section(html, 'Betreff')
  if (!akt || !aktenzahl || !subjectHtml) {
    throw new LandEntryError('w', `Vorgang ${detvid} ohne Aktenzahl oder Betreff`)
  }
  const link = /<a[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/.exec(akt)
  const typeText = link ? text(link[2]!) : text(akt.replace(/<p[^>]*>[^<]*<\/p>/, ''))
  const type = /^\((.+)\)$/.exec(typeText)?.[1] ?? null
  const sessionHtml = section(html, 'Sitzung')
  const session = sessionHtml ? /<span>([^<]*Sitzung[^<]*)<\/span>/.exec(sessionHtml)?.[1] ?? null : null
  const sd = session ? /vom (\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(session) : null
  const committeeHtml = labelled(html, 'Zugewiesen zu')
  const committees = committeeHtml ? [...committeeHtml.matchAll(/<wm-chip[^>]*>([\s\S]*?)<\/wm-chip>/g)].map((c) => text(c[1]!)).filter(Boolean) : []
  const erledigung = labelled(html, 'Erledigung')
  return {
    aktenzahl: clean(decodeEntities(aktenzahl)),
    type,
    subject: text(subjectHtml),
    session: session ? clean(decodeEntities(session)) : null,
    sessionDate: sd ? (isoDay(sd[1]!, sd[2]!, sd[3]!) ?? '') : '',
    textUrl: link ? safeExternalUrl(decodeEntities(link[1]!)) : null,
    clubs: antragstellerClubs(html),
    committee: committees.length ? committees.join('; ') : null,
    erledigung: erledigung ? text(erledigung) || null : null,
  }
}

/** Infodat's Erledigung → a state; a word not listed is `unknown`. */
export function stateOfErledigung(word: string): LandAntragState {
  if (/^angenommen\b/i.test(word)) return 'decided'
  if (/^abgelehnt\b/i.test(word)) return 'rejected'
  if (/^zurückgezogen\b/i.test(word)) return 'withdrawn'
  return 'unknown'
}

/**
 * The Erledigung as the page may carry it (`laender.md`, „A Landtag's vote
 * stands in the record's words"): only a vote word in the form read
 * („angenommen", „einstimmig abgelehnt", „zurückgezogen"); any other
 * Erledigung gives no label, so the page says the state word alone and
 * never passes a text the reader has not read.
 */
export function erledigungLabel(word: string): string {
  return /^(?:(?:einstimmig|mehrheitlich) )?(?:angenommen|abgelehnt|zurückgezogen)$/i.test(word.trim()) ? word.trim() : ''
}

/* ------------------------------------------------------------------ *
 * The row
 * ------------------------------------------------------------------ */

export function vorgangUrl(detvid: number): string {
  return `${INFODAT}/ergdt?detvid=${detvid}`
}

/**
 * A motion no Gesetzesentwurf followed: its own Erledigung where the page
 * has one; else nothing after the Zuweisung: open while the period runs,
 * and `unknown` with the register's last word once Infodat closed it — that
 * it ended with the period is read nowhere (as Steiermark's and Salzburg's
 * readers say it).
 */
function ownOutcome(page: WienVorgang, period: InfodatPeriod, date: string): WienOutcome {
  if (page.erledigung) {
    return { state: stateOfErledigung(page.erledigung), stateLabel: erledigungLabel(page.erledigung), stateDate: page.sessionDate, lgbl: null }
  }
  const stateLabel = page.committee ? `Zugewiesen zu: ${page.committee}` : (page.session ?? TYPE_INITIATIVANTRAG)
  return period.end === null
    ? { state: 'open', stateLabel, stateDate: date, lgbl: null }
    : { state: 'unknown', stateLabel, stateDate: '', lgbl: null }
}

/** A motion's row from its list row, its own page, its period and the Gesetzesentwürfe read. */
export function wienAntragOf(row: InfodatRow, page: WienVorgang, period: InfodatPeriod, outcomes: ReadonlyMap<string, WienOutcome>): LandAntragRead {
  if (page.aktenzahl !== row.aktenzahl) {
    throw new LandEntryError('w', `Vorgang ${row.id}: Aktenzahl ${page.aktenzahl}, in der Liste ${row.aktenzahl}`)
  }
  const date = row.sessionDays[0] ?? page.sessionDate
  const outcome = outcomes.get(row.aktenzahl) ?? ownOutcome(page, period, date)
  return {
    land: 'w',
    id: antragIdOf(row.id),
    number: row.aktenzahl,
    period: `${period.number}. Wahlperiode`,
    title: row.subject,
    date,
    clubs: page.clubs,
    state: outcome.state,
    stateLabel: outcome.stateLabel,
    stateDate: outcome.stateDate,
    committee: page.committee,
    url: vorgangUrl(row.id),
    lgbl: outcome.lgbl,
    textUrl: page.textUrl,
    // The Beilage stands on the Gesetzesentwurf's own page, one request more per law: not read.
    decidedTextUrl: null,
  }
}

/**
 * RIS's link for a law that came as an Initiativantrag is the motion's
 * Vorgang in Infodat (`InitiativantragLink`); its `detvid` is the id. RIS
 * names no number for Wien (`wienLabel`), so without the link nothing ties.
 */
export function wienIdOfRoute(route: LandLawRoute): string | null {
  if (route.kind !== 'antrag' || !route.url) return null
  let u: URL
  try {
    u = new URL(route.url)
  } catch {
    return null
  }
  if (u.hostname !== 'www.wien.gv.at' || u.pathname !== '/infodat/ergdt') return null
  const detvid = u.searchParams.get('detvid')
  return detvid && /^\d+$/.test(detvid) ? antragIdOf(Number(detvid)) : null
}

export const wAntragReader: LandAntragReader = {
  land: 'w',
  floor: 21,
  async read(fetch, asked) {
    const options = parseInfodatOptions(await fetch.text(`${INFODAT}/suche`))
    const iaType = options.types.get(TYPE_INITIATIVANTRAG)!
    const geType = options.types.get(TYPE_GESETZESENTWURF)!
    const period = options.periods.find((p) => p.number === asked.id)
    if (!period) throw new LandSourceError('w', `Infodat-Suche ohne die ${asked.id}. Wahlperiode`)
    const rows = (await readList(fetch, period.number, TYPE_INITIATIVANTRAG, iaType)).filter(isWienLawMotion)
    // The Gesetzesentwurf may stand in the next period, where the law was passed after the change.
    const next = options.periods.find((p) => p.number === period.number + 1)
    const entwuerfe: InfodatRow[] = []
    for (const p of next ? [period, next] : [period]) entwuerfe.push(...(await readList(fetch, p.number, TYPE_GESETZESENTWURF, geType)))
    const outcomes = gesetzesentwurfStates(entwuerfe)
    const items: LandAntragRead[] = []
    for (const row of rows) {
      const page = parseWienVorgang(await fetch.text(vorgangUrl(row.id)), row.id)
      items.push(wienAntragOf(row, page, period, outcomes))
    }
    return { items, completeFrom: null }
  },
  // A `detvid` names no period: a motion's page looks in every period followed.
  periodsOfId: () => null,
  idOfRoute: (route) => wienIdOfRoute(route),
}
