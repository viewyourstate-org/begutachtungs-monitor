/**
 * Vorarlberg's Landtag motions that carry a draft law (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`, step 3).
 *
 * THE SOURCE is the Landtag's LIS (Domino), `suche.vorarlberg.at/VLR/vlr_gov.nsf`,
 * read the way its own search form reads it, three steps, each URL taken
 * from the page before it in the same run (Vorarlberg's condition,
 * `docs/decisions/foundations.md`: only a URL a public page links at that
 * moment):
 *
 * 1. the form (`frmSearch?OpenForm`): its list of Landtag periods, each
 *    label with its dates („32. Landtagsperiode (6. November 2024 -
 *    5. November 2029)"). The one period the service asks for is read.
 * 2. for that period the search the form builds for the type „Selbstständiger
 *    Antrag", 100 rows a page as the form asks („Insgesamt gefunden: 242
 *    Dokumente"). A row: year, title, type, session, Beilagennummer.
 * 3. per row that carries a draft law, the motion's page
 *    (`0/<unid>?OpenDocument`): period, the steps with their days
 *    („Eingelangt in der Landtagsdirektion", „Zugewiesen im Landtag",
 *    „Behandelt im Rechtsausschuss", „Behandelt im Landtag … Status:
 *    Angenommen", „(teilweise) zurückgezogen"), the Landesgesetzblatt in the
 *    heading („LGBI-Nr. 70/2025", the site's spelling), the Fraktionen and
 *    the PDF.
 *
 * THE COST: the state stands only on the motion's page, so a cold read is
 * one request per law motion on top of the form and the list pages. For the
 * 31st and 32nd periods (19.12.2026): 1 form, 8 list pages (448 and 242
 * motions), and one page per law motion (`vbgLawRows`).
 *
 * WHICH ROWS: only the type „Selbstständiger Antrag" itself; „Entschließung
 * Selbstständiger Antrag" asks for a resolution and carries no law. Of those
 * a title that is a law (`isLawMotionTitle`), or the name of a Sammelnovelle
 * („3. COVID-19-Sammelnovelle"), which RIS lists as laws from a motion.
 *
 * NEVER READ: the line „Person(en)" — the movers are named by their
 * Fraktion (`docs/decisions/legal.md`, „A holder of public office is named
 * …"), and the reader takes nothing from that line.
 *
 * THE NUMBER restarts each period: around the change the Landtag writes it
 * with the period („Beilagennummer 22/2024/XXXII. GP"), and a 31st-period
 * „22/2024" exists too. So the id carries the period's number
 * („32-22-2024"), and `idOfRoute` finds the period by the law's Beschluss.
 *
 * DATES: the motion's page writes them as `MM/DD/YYYY` to this client
 * („09/25/2025"; a browser was shown „25.09.2025", `landtagsregister.md`),
 * while its share title keeps „Eingelangt am 25.09.2025". Both forms are
 * read by their separator, and the share title is the check: a page whose
 * two days of arrival disagree is not read.
 *
 * Deliberately free of Nitro globals: the fetch is handed in (`common.ts`).
 */
import type { LandAntragState, LandLawRoute } from '#shared/types'
import { LAND_PERIODS, landPeriodWindow, landPeriodsOf, type LandPeriodCalendars } from '#shared/utils/periodCalendar'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../../parliament/htmlText'
import { landDate } from '../draftKind'
import { LandEntryError, LandSourceError } from '../gate'
import { antragIdOf, clubsOf, htmlText as text, isLawMotionTitle, type AntragFetch, type LandAntragRead, type LandAntragReader } from './common'

const ORIGIN = 'https://suche.vorarlberg.at'
export const VBG_LIS = `${ORIGIN}/VLR/vlr_gov.nsf`
export const VBG_LIS_FORM = `${VBG_LIS}/frmSearch?OpenForm`

/** The type as the form lists it and the search matches it. */
const MOTION_TYPE = 'Selbstständiger Antrag'
/** Rows per page, as the form asks („100 Rows per Page"). */
const PAGE_SIZE = 100
/** A period of 448 motions is five pages; fifty is a page that never ends. */
const MAX_PAGES = 50

export interface VbgPeriod {
  /** 32 */
  number: number
  /** The option's text, verbatim: the search matches it. */
  label: string
  /** ISO; month-only labels („Oktober 2009") run from the first to the last of the month. */
  from: string
  to: string
}

const MONTHS = ['jänner', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember']

function iso(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** „6. November 2024", „15.11.1923", or „Oktober 2009" (the month's first or last day). */
function periodDay(text: string, end: boolean): string | null {
  const t = text.replace(/\s+/g, ' ').trim()
  const full = landDate(t)
  if (full) return full
  const m = /^(\p{L}+) (\d{4})$/u.exec(t)
  if (!m) return null
  const month = MONTHS.indexOf(m[1]!.toLowerCase().replace(/^januar$/, 'jänner')) + 1
  if (!month) return null
  const y = Number(m[2])
  return end ? iso(y, month, new Date(Date.UTC(y, month, 0)).getUTCDate()) : iso(y, month, 1)
}

const PERIOD_RE = /^(\d+)\. Landtag(?:speriode)? \((.+?)\s+(?:-|–|bis)\s+(.+?)\)$/

/**
 * The form → its Landtag periods, newest first. THE GATE: the form must
 * offer the type and a list of periods whose newest one carries readable
 * dates; anything else is not the LIS's form.
 */
export function parseVbgPeriods(html: string): VbgPeriod[] {
  const start = html.indexOf('<select name="fdPeriodTX"')
  if (start < 0 || !html.includes(`>${MOTION_TYPE}`)) throw new LandSourceError('vbg', 'Suchformular des Landtags ohne Perioden oder ohne den Typ „Selbstständiger Antrag"')
  const select = html.slice(start, html.indexOf('</select>', start))
  const out: VbgPeriod[] = []
  let newest = true
  for (const [, raw] of select.matchAll(/<OPTION VALUE="([^"]*)"/gi)) {
    const label = decodeEntities(raw!)
    if (/^Alle /.test(label)) continue
    const m = PERIOD_RE.exec(label)
    const from = m ? periodDay(m[2]!, false) : null
    const to = m ? periodDay(m[3]!, true) : null
    if (m && from && to) out.push({ number: Number(m[1]), label, from, to })
    // An old period's label in another form is no matter; the newest one is.
    else if (newest) throw new LandSourceError('vbg', `Periode nicht lesbar: ${label}`)
    newest = false
  }
  if (!out.length) throw new LandSourceError('vbg', 'Suchformular ohne Landtagsperiode')
  return out
}

/** The search the form builds for one period's motions, newest first, from row `start` on. */
export function vbgSearchUrl(period: VbgPeriod, start: number): string {
  const query = `FIELD fd_TypeOfDocumentTX Contains "${MOTION_TYPE}" AND FIELD fd_PeriodeOfParliamentTX Contains "${period.label}"`
  return `${VBG_LIS}/alldocs_byDateDSC?SearchView&SearchMax=0&Count=${PAGE_SIZE}&Start=${start}&SearchWV=FALSE&SearchFuzzy=FALSE&SearchOrder=4&Query=${encodeURI(query)}`
}

export interface VbgListRow {
  /** The motion's page, as the row links it. */
  url: string
  title: string
  /** „Selbstständiger Antrag", „Entschließung Selbstständiger Antrag". */
  type: string
  /** „134/2025", „22/2024/XXXII. GP". */
  number: string
}

export interface VbgListPage {
  /** „Insgesamt gefunden: 242 Dokumente". */
  total: number
  rows: VbgListRow[]
}

const ROW_RE =
  /<tr><td valign=top class=regfont><b>\d*<\/b><\/td><td valign=top class=regfont><a href=([^ >]+)>([\s\S]*?)<\/a><\/td><td valign=top class=regfont>([\s\S]*?)<\/td><td valign=top class=regfont><div align=center>[^<]*<\/div><\/td><td valign=top class=regfont><div align=center>([^<]*)<\/div><\/td><\/tr>/g
const ENTRY_PATH_RE = /^\/VLR\/vlr_gov\.nsf\/0\/[0-9A-F]{32}\?OpenDocument$/

/**
 * One page of a search → its count and rows. THE GATE: the page must echo
 * the query for the type and name its count; else it is not the LIS's
 * result (`LandSourceError`). A row that is there and cannot be read, a
 * page shorter than its count says, or a count of zero the page does not
 * state in words, is `LandEntryError`.
 */
export function parseVbgAntragList(html: string, start = 1): VbgListPage {
  const count = /Insgesamt gefunden: (?:<\/b>)?\s*(\d+)/.exec(html)
  if (!count || !html.includes('fd_TypeOfDocumentTX')) throw new LandSourceError('vbg', 'Trefferliste des LIS ohne Abfrage oder Zahl')
  const total = Number(count[1])
  if (total === 0) {
    if (!/Keine Dokumente gefunden/.test(html)) throw new LandEntryError('vbg', 'Trefferliste mit 0 Treffern ohne „Keine Dokumente gefunden"')
    return { total, rows: [] }
  }
  const rows: VbgListRow[] = []
  for (const [, href, title, type, number] of html.matchAll(ROW_RE)) {
    const path = decodeEntities(href!)
    if (!ENTRY_PATH_RE.test(path)) throw new LandEntryError('vbg', `Zeile mit unbekanntem Link: ${path}`)
    rows.push({ url: `${ORIGIN}${path}`, title: text(title!), type: text(type!), number: text(number!) })
  }
  const shown = html.split('<tr><td valign=top').length - 1
  const expected = Math.min(PAGE_SIZE, total - start + 1)
  if (rows.length !== shown || rows.length !== expected) throw new LandEntryError('vbg', `Trefferliste ab ${start}: ${rows.length} Zeilen gelesen, ${shown} gezeigt, ${expected} erwartet`)
  return { total, rows }
}

/* „3. COVID-19-Sammelnovelle": the name of a law that changes several. */
const SAMMELNOVELLE_RE = /^(?:\d+\.\s*)?[\p{L}\d-]*Sammelnovelle\b/u

/** Whether a row is a motion that carries a draft law (the file's head, „WHICH ROWS"). */
export function isVbgLawRow(row: Pick<VbgListRow, 'type' | 'title'>): boolean {
  return row.type === MOTION_TYPE && (isLawMotionTitle(row.title) || SAMMELNOVELLE_RE.test(row.title))
}

/** The rows that carry a draft law, each once. */
export function vbgLawRows(rows: readonly VbgListRow[]): VbgListRow[] {
  const seen = new Set<string>()
  return rows.filter((r) => isVbgLawRow(r) && !seen.has(r.url) && (seen.add(r.url), true))
}

/** „09/25/2025" (as served to this client) or „25.09.2025". */
export function vbgDay(text: string): string | null {
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  if (m) return validDay(Number(m[3]), Number(m[1]), Number(m[2]))
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text)
  return m ? validDay(Number(m[3]), Number(m[2]), Number(m[1])) : null
}

function validDay(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? iso(y, m, d) : null
}

/** „134/2025", „22/2024/XXXII. GP" → its parts; null for any other form. */
const BEILAGE_RE = /^(\d+)\/(\d{4})(?:\/([IVXLC]+)\. GP)?$/

/** The motion's id: the period, then the Beilage („32-134-2025"); the number restarts each period. */
export function vbgAntragId(period: number, beilage: number, year: number): string {
  return antragIdOf(period, beilage, year)
}

const STEP_RE = /^(.*?)\s*(\d{1,2}[/.]\d{1,2}[/.]\d{4})\s*(.*)$/

interface Step {
  label: string
  day: string
  /** What follows the day: „Status: Angenommen", „Beilagennummer 134/2025". */
  rest: string
}

/** A plenary's „Status" → the state; null for a word the reader does not know. */
function stateOfStatus(status: string, lgbl: boolean): LandAntragState | null {
  const s = status.toLowerCase()
  if (/^angenommen\b/.test(s)) return lgbl ? 'promulgated' : 'decided'
  if (/^abgelehnt\b/.test(s)) return 'rejected'
  if (/zurückgezogen/.test(s)) return 'withdrawn'
  if (/miterledigt|verfallen/.test(s)) return 'ended'
  return null
}

/* „im Energiepolitischen Ausschuss" names the „Energiepolitische(r) Ausschuss": the adjective back in the nominative. */
function committeeName(dative: string): string {
  return dative.replace(/^(\p{L}+)en Ausschuss$/u, '$1er Ausschuss')
}

/**
 * A motion's page → the motion. `url` is the page's address as the list
 * linked it. A page without the LIS's heading is no motion's page
 * (`LandSourceError`); one with it whose number, period, day of arrival or
 * steps cannot be read is `LandEntryError`.
 */
export function parseVbgEntry(html: string, url: string): LandAntragRead {
  const head = /<font face=arial size=4><b>([\s\S]*?)<\/b><\/font>(?:<font face=arial size=4><b>([\s\S]*?)<\/b><\/font>)?/.exec(html)
  if (!head) throw new LandSourceError('vbg', `Keine Seite eines Gegenstands: ${url}`)
  const title = text(head[1]!)
  const facts = text(head[2] ?? '')
  const fail = (why: string): never => {
    throw new LandEntryError('vbg', `${title || url}: ${why}`)
  }
  const beilage = /Beilagennummer (\S+(?: GP)?)(?:,|$)/.exec(facts)?.[1]
  const parts = beilage ? BEILAGE_RE.exec(beilage) : null
  if (!title || !beilage || !parts) return fail('Beilagennummer nicht lesbar')
  const lg = /LGB[Il]-?Nr\.?\s*(\d+)\/(\d{4})/.exec(facts)
  const lgbl = lg ? { number: Number(lg[1]), year: Number(lg[2]) } : null

  // The block under the heading, one line per <br>, up to „Thema".
  const body = html.slice(head.index + head[0].length, html.indexOf('</td>', head.index))
  const lines = decodeEntities(body.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' '))
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const periodLine = lines.find((l) => /^\d+\. Landtagsperiode\b/.test(l))
  if (!periodLine || !periodLine.endsWith(`/ ${MOTION_TYPE}`)) return fail('Periode oder Typ nicht lesbar')
  const period = Number(/^(\d+)/.exec(periodLine)![1])

  const steps: Step[] = []
  for (const line of lines) {
    if (/^(?:Thema|Fraktion\(en\)|Person\(en\))\b/.test(line)) break
    const m = STEP_RE.exec(line)
    if (!m || line === periodLine) continue
    const day = vbgDay(m[2]!)
    if (!day) return fail(`Datum nicht lesbar: ${line}`)
    steps.push({ label: m[1]!, day, rest: m[3]! })
  }
  const arrival = steps.find((s) => s.label === 'Eingelangt in der Landtagsdirektion')
  if (!arrival) return fail('„Eingelangt in der Landtagsdirektion" fehlt')
  // The share title writes the day in the German form; a page whose two days disagree is read wrongly.
  const shared = /Eingelangt am (\d{1,2}\.\d{1,2}\.\d{4})/.exec(html)?.[1]
  if (shared && vbgDay(shared) !== arrival.day) return fail(`Eingangsdatum widersprüchlich: ${arrival.day} / ${shared}`)

  let committee: string | null = null
  for (const s of steps) {
    const c = /^Behandelt im (.+)$/.exec(s.label)?.[1]
    if (c && c !== 'Landtag') committee = committeeName(c)
  }
  const last = steps[steps.length - 1]!
  let state: LandAntragState
  let stateLabel: string
  if (last.label === 'Behandelt im Landtag') {
    const status = /^Status:\s*(.+)$/.exec(last.rest)?.[1]?.trim()
    stateLabel = status ?? last.label
    state = (status && stateOfStatus(status, lgbl !== null)) || 'unknown'
  } else if (/^Behandelt im /.test(last.label)) {
    state = 'committee'
    stateLabel = last.label
  } else if (last.label === 'Zugewiesen im Landtag' || last === arrival) {
    state = 'open'
    stateLabel = last.label
  } else {
    stateLabel = last.label
    state = stateOfStatus(last.label.replace(/^\(teilweise\)\s*/, ''), lgbl !== null) ?? 'unknown'
  }

  const fraktionen = lines.find((l) => l.startsWith('Fraktion(en):'))
  const pdf = /OpenPDF\("([^"]+)"\)/.exec(html)?.[1]

  return {
    land: 'vbg',
    id: vbgAntragId(period, Number(parts[1]), Number(parts[2])),
    number: `Beilage ${beilage}`,
    period: `${period}. Landtagsperiode`,
    title,
    date: arrival.day,
    clubs: clubsOf(fraktionen ? fraktionen.slice('Fraktion(en):'.length).split(';') : []),
    state,
    stateLabel,
    stateDate: last.day,
    committee,
    url,
    lgbl,
    // The LIS links its PDFs on its maker's host (agi-imc.de, 19.12.2026), which the server may not fetch yet.
    textUrl: pdf ? safeExternalUrl(decodeEntities(pdf)) : null,
    decidedTextUrl: null,
  }
}

/**
 * The periods `idOfRoute` knows: the Landtag calendar's (`LAND_PERIODS.vbg`,
 * a test holds them against the saved form), the running one open-ended. A
 * law decided outside them is not tied: its row and the motion's stand
 * apart, nothing is guessed.
 */
export function vbgKnownPeriods(calendars: LandPeriodCalendars = LAND_PERIODS): { number: number; from: string; to: string | null }[] {
  return landPeriodsOf('vbg', calendars).map((p) => ({ number: p.id, ...landPeriodWindow('vbg', p.id, calendars)! }))
}

/**
 * RIS's „Antrag" field („134/2025", `routeOf`) → the motion's id. The
 * period is the one the Landtag decided in: a motion lapses with its
 * period, so the Beschluss falls in the motion's own. Without the
 * Beschluss's day, the Kundmachung's serves where the number's year and it
 * lie in one period. Null where the number is in another form, its year
 * lies after the Beschluss (RIS's „139/2024" for a law decided on
 * 15.11.2023, the Landtag's 139/2023), or no known period holds both.
 */
export function vbgIdOfRoute(route: LandLawRoute, law: { decidedAt: string; date: string }, calendars: LandPeriodCalendars = LAND_PERIODS): string | null {
  if (route.kind !== 'antrag' || !route.number) return null
  const m = /^(\d+)\/(\d{4})$/.exec(route.number.trim())
  if (!m) return null
  const beilage = Number(m[1])
  const year = Number(m[2])
  const anchor = law.decidedAt || law.date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || year > Number(anchor.slice(0, 4))) return null
  const yearStart = `${year}-01-01`
  // The Kundmachung may follow the Beschluss into the next period: without the Beschluss, only where one period spans the number's year to it.
  const holding = vbgKnownPeriods(calendars).filter((p) => p.from <= anchor && (p.to === null || anchor <= p.to) && (law.decidedAt !== '' || p.from <= yearStart))
  if (holding.length !== 1) return null
  const p = holding[0]!
  // The motion came in within the period: its year cannot lie before the period's.
  if (year < Number(p.from.slice(0, 4))) return null
  return vbgAntragId(p.number, beilage, year)
}

export const vbgAntragReader: LandAntragReader = {
  land: 'vbg',
  floor: 31,
  async read(fetch: AntragFetch, asked) {
    const period = parseVbgPeriods(await fetch.text(VBG_LIS_FORM)).find((p) => p.number === asked.id)
    if (!period) throw new LandSourceError('vbg', `Suchformular ohne die ${asked.id}. Landtagsperiode`)
    const rows: VbgListRow[] = []
    let total = Infinity
    for (let page = 0, start = 1; start <= total; page++, start += PAGE_SIZE) {
      if (page >= MAX_PAGES) throw new LandEntryError('vbg', `Trefferliste der ${period.number}. Periode endet nicht`)
      const list = parseVbgAntragList(await fetch.text(vbgSearchUrl(period, start)), start)
      total = list.total
      rows.push(...list.rows)
    }
    const out = new Map<string, LandAntragRead>()
    for (const row of vbgLawRows(rows)) {
      const antrag = parseVbgEntry(await fetch.text(row.url), row.url)
      out.set(antrag.id, antrag)
    }
    return { items: [...out.values()].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)), completeFrom: null }
  },
  /* „32-134-2025": the period leads. */
  periodsOfId(id) {
    const m = /^(\d+)-\d+-\d{4}$/.exec(id)
    return m ? [Number(m[1])] : []
  },
  idOfRoute: (route, law) => vbgIdOfRoute(route, law),
}
