/**
 * Salzburg's Landtag motions that carry a draft law (19.12.2026), read off
 * the Landtag's LPI („Landespolitisches Informationssystem",
 * `service.salzburg.gv.at/lpi/searchExtern`), a GET form whose result is
 * one server-rendered list.
 *
 * WHAT THE LIST GIVES. Per hit the „Meldung vom" date, the title, the
 * Beilagennummer, the item's page (`viewExtern?id=<n>`) and its PDF, whose
 * path names period and session (`…/17Gesetzgebungsperiode/4Session/335.pdf`):
 * the Beilagennummer restarts each session (Nr. 22 stands in the 1st and
 * the 2nd session of the 17th period), so a motion is period, session and
 * number. Under a motion its committee report stands as „Referenz Meldung"
 * („Bericht des Verfassungs- und Verwaltungsausschusses zum Antrag … (Nr.
 * 335 der Beilagen) …"); read over the 17th and 16th periods on 19.12.2026,
 * the motions' references and the report list (Dokumentart
 * „Ausschussbericht") agreed on 188 of 190 motions, and the two others had
 * their report in the motion's row only. The report list is therefore not
 * asked. The plenary's vote is not on the list: it is in the report's text
 * (`texts/salzburgLandtag.ts`), which the list does not carry.
 *
 * WHAT IT DOES NOT GIVE. A Klub: the title names the deputies who moved it
 * („Antrag der Abg. … betreffend …"), never shown (`docs/decisions/legal.md`,
 * the movers of an Antrag are named by their Klub). The Klub comes from the
 * form's Fraktion filter: every motion stood in exactly one Fraktion's list
 * (91 of 91, 17th period). „Mehrere Abgeordnete" — 23 of the 42 law
 * motions of the 17th period, signed across Klubs — and „Keine Angaben"
 * name no Klub, so such a motion has none (`clubs: null`). No Landesgesetzblatt
 * either: the join to the law runs over RIS's route (`idOfRoute`).
 *
 * WHICH MOTIONS CARRY A LAW. The list's titles open with the movers, then
 * „betreffend" and the subject. The subject alone says it where it opens
 * with the law („ein Gesetz, mit dem …", `isLawMotionTitle`), but not
 * every law motion's title does: „eine Änderung des Raumordnungsgesetzes
 * 2009" (17th period, 4th session, Nr. 109) became LGBl. Nr. 105/2025, and
 * „Verlängerung der Nichteinrechnung der Wohnbeihilfe …" (16th, 3rd, Nr.
 * 191) LGBl. Nr. 83/2019. The stronger signal is the motion's text: the
 * LPI's full-text search for the enacting clause of the law it carries,
 * „Der Salzburger Landtag hat beschlossen:" (a motion asking the
 * government closes with „wolle beschließen"). Read on 19.12.2026: 42 hits
 * in the 17th period and 55 in the 16th, every one a law motion; the title
 * alone finds 41 and 45 of them. Three motions of the 16th period with a
 * law in their title are no hit (two of them became law), so the title
 * stays a signal of its own. A motion is a row where either says so.
 * What both miss: of RIS's 96 routes into these two periods, three name a
 * motion the reader does not hold — two whose title names no law and
 * whose text the search does not find (16th, 1st session Nr. 38, 2nd Nr.
 * 94), one titled „eine Änderung des … Wohnbauförderungsgesetzes 2015"
 * (16th, 5th, Nr. 192), a form resolutions take as well („Änderung des
 * Altstadterhaltungsgesetzes zur Eindämmung von Mikrohotels …"). The law
 * still stands from RIS; it just has no motion row to join.
 *
 * THE COLD READ asks list pages only, never one page per motion: the form
 * (its periods, sessions and Fraktionen), then per period the motions whose
 * title holds „esetz" (the candidates, with their reports), the full-text
 * hits, and the Fraktion lists until every law motion is placed, „Mehrere
 * Abgeordnete" first. Measured 19.12.2026: the 17th period costs 6
 * requests (form, 2 lists, 3 Fraktionen), the 16th 15 (2 lists, 13
 * Fraktion lists: one law motion found by its text alone and one by its
 * title alone kept both kinds of Fraktion list going through seven
 * Fraktionen), pages of 20 to 200 KB.
 *
 * THE GATE. The form page must carry the period select, a result page its
 * results table („Suchergebnisse", `#mySearchTable`); anything else is
 * `LandSourceError`. The LPI cuts a result at 500 hits and says so („auf
 * 500 beschränkt"): such a list is asked again per session, and a session
 * that is cut still is `LandEntryError`, as is a law motion whose row lacks
 * its number, date, subject or PDF. An empty results table is the proof
 * that a period holds none.
 *
 * Pure but for `sbgAntragReader.read`, which is handed its fetch.
 */
import type { LandAntrag, LandAntragState, LandLawRoute } from '#shared/types'
import { decodeEntities } from '../../parliament/htmlText'
import { LandEntryError, LandSourceError } from '../gate'
import { antragIdOf, clubsOf, isLawMotionTitle, type AntragFetch, type LandAntragReader } from './common'

const LPI = 'https://service.salzburg.gv.at/lpi/'

/** The search form: its selects name the periods, sessions and Fraktionen. */
export const SBG_LPI_FORM = `${LPI}searchExtern`

/** Dokumentart „Antrag". */
const ART_ANTRAG = '10'

/** What a candidate's title holds: „Gesetz", „Landesgesetz", „…gesetzes". */
export const SBG_TITLE_FILTER = 'esetz'

/** The enacting clause of a draft law in the motion's text, for the LPI's full-text search. */
export const SBG_LAW_CLAUSE = 'Landtag hat beschlossen'

export interface LpiQuery {
  periode: number
  session?: number
  fraktionId?: string
  titel?: string
  text?: string
}

/** The form's GET address for a query of motions, every field in the form's order. */
export function lpiSearchUrl(q: LpiQuery): string {
  const params = new URLSearchParams({
    datumVon: '',
    datumBis: '',
    artId: ART_ANTRAG,
    fraktionId: q.fraktionId ?? '',
    periode: String(q.periode),
    session: q.session === undefined ? '' : String(q.session),
    beilage: '',
    titel: q.titel ?? '',
    text: q.text ?? '',
    search: '',
  })
  return `${SBG_LPI_FORM}?${params}`
}

export interface LpiFraktion {
  id: string
  label: string
}

export interface LpiForm {
  /** Newest first; the first is the running period. */
  periods: number[]
  sessions: number[]
  fraktionen: LpiFraktion[]
}

function text(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function optionsOf(html: string, name: string): { value: string; label: string }[] | null {
  const select = new RegExp(`<select[^>]*\\bname="${name}"[^>]*>([\\s\\S]*?)</select>`).exec(html)
  if (!select) return null
  return [...select[1]!.matchAll(/<option value="([^"]*)"[^>]*>([\s\S]*?)<\/option>/g)]
    .map(([, value, label]) => ({ value: value!, label: text(label!) }))
    .filter((o) => o.value !== '')
}

/** The LPI's form, from any of its pages; `LandSourceError` where the page is not the LPI's. */
export function parseLpiForm(html: string): LpiForm {
  if (!/Parlamentarische Materialien/.test(html)) throw new LandSourceError('sbg', 'LPI: Seite ohne „Parlamentarische Materialien"')
  const periods = optionsOf(html, 'periode')?.map((o) => Number(o.value)).filter((n) => Number.isInteger(n) && n > 0)
  const sessions = optionsOf(html, 'session')?.map((o) => Number(o.value)).filter((n) => Number.isInteger(n) && n > 0)
  const fraktionen = optionsOf(html, 'fraktionId')?.map((o) => ({ id: o.value, label: o.label }))
  if (!periods?.length || !sessions?.length || !fraktionen?.length) throw new LandSourceError('sbg', 'LPI: Suchformular ohne Perioden, Sessionen oder Fraktionen')
  return { periods: [...periods].sort((a, b) => b - a), sessions: [...sessions].sort((a, b) => a - b), fraktionen }
}

/** One item as the result list shows it: a hit, or a report under it. */
export interface LpiItem {
  /** `viewExtern?id=<n>` */
  id: string
  /** „Meldung vom", ISO. */
  date: string
  /** The title as listed, deputies' names included: never shown as it is. */
  title: string
  /** „176", „093", as listed. */
  beilage: string
  /** The PDF, https. */
  pdf: string | null
}

export interface LpiRow extends LpiItem {
  /** The items under it („Referenz Meldung"): a motion's committee report. */
  refs: LpiItem[]
}

export interface LpiList {
  rows: LpiRow[]
  /** The LPI cut the result at 500 („aus technischen Gründen auf 500 beschränkt"). */
  capped: boolean
}

const ROW_RE = /<tr>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g
const DATE_RE = /vom\s+(\d{1,2})\.(\d{1,2})\.(\d{4})/
const TITLE_RE = /<p class="h6">([\s\S]*?)<\/p>/
const BEILAGE_RE = /Beilagennummer:\s*(\d+)\s*</
const VIEW_RE = /href="viewExtern\?id=(\d+)"/
const PDF_RE = /href="https?:\/\/(www\.salzburg\.gv\.at\/00201lpi\/[^"]+?\.pdf)"/i

function isoOf(d: string, m: string, y: string): string | null {
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

function itemOf(block: string): LpiItem | null {
  const date = DATE_RE.exec(block)
  const iso = date ? isoOf(date[1]!, date[2]!, date[3]!) : null
  const id = VIEW_RE.exec(block)?.[1]
  const title = TITLE_RE.exec(block)
  const beilage = BEILAGE_RE.exec(block)?.[1]
  if (!iso || !id || !title || !beilage) return null
  const pdf = PDF_RE.exec(block)?.[1]
  return { id, date: iso, title: text(title[1]!), beilage, pdf: pdf ? `https://${pdf}` : null }
}

/**
 * One result page → its rows, each with the items under it. `LandSourceError`
 * where the page carries no results table, `LandEntryError` where a row
 * lacks its date, title, number or page.
 */
export function parseLpiList(html: string): LpiList {
  if (!/Suchergebnisse/.test(html) || !/id="mySearchTable"/.test(html)) throw new LandSourceError('sbg', 'LPI: Seite ohne Suchergebnisse')
  const capped = /auf 500 beschr(?:ä|&auml;)nkt/.test(html)
  const table = html.slice(html.indexOf('id="mySearchTable"'))
  const rows: LpiRow[] = []
  for (const [, cell] of table.matchAll(ROW_RE)) {
    const [main, ...refs] = cell!.split(/Referenz Meldung/)
    const item = itemOf(main!)
    if (!item) throw new LandEntryError('sbg', 'LPI: Treffer ohne Datum, Titel, Beilagennummer oder Seite')
    rows.push({ ...item, refs: refs.map(itemOf).filter((r): r is LpiItem => r !== null) })
  }
  return { rows, capped }
}

/* „Antrag der Abg. … betreffend <subject>": the subject, without the movers. */
const SUBJECT_RE = /^Antrag\b[\s\S]*?\bbetreffend\s+([\s\S]+)$/
const ARTICLE_RE = /^(?:ein|eine|einen|einer|eines|das|die|der|den|des)\s+/

/** The subject a motion's title names after „betreffend", its article dropped; null where it has none. */
export function subjectOf(title: string): string | null {
  const subject = SUBJECT_RE.exec(title)?.[1]?.replace(ARTICLE_RE, '').trim()
  return subject ? subject.charAt(0).toUpperCase() + subject.slice(1) : null
}

/** Whether a motion carries a draft law: its text holds the enacting clause (`fullTextHit`), or its subject opens with the law. */
export function isSbgLawMotion(row: LpiItem, fullTextHit: boolean): boolean {
  if (fullTextHit) return true
  const subject = subjectOf(row.title)
  return subject !== null && isLawMotionTitle(subject)
}

const PDF_PATH_RE = /\/(\d+)Gesetzgebungsperiode\/(\d+)Session\/0*(\d+)\.pdf$/i

/** Period, session and number from a Landtag PDF's address; null for any other. */
export function lpiKeyOf(url: string): { period: number; session: number; number: number } | null {
  const m = PDF_PATH_RE.exec(url)
  return m ? { period: Number(m[1]), session: Number(m[2]), number: Number(m[3]) } : null
}

/*
 * A committee report's head: „Bericht des Verfassungs- und
 * Verwaltungsausschusses zum Antrag …", and once (16th period, Nr. 348)
 * „Bericht des Verfassungs- und Verwaltungsausschusses Abg. Klubobleute …
 * (Nr. 348 der Beilagen)", without „zum"; and once „Berichtdes …".
 */
const REPORT_RE = /^Bericht\s*(?:des|der) ([^()]*?[Aa]usschusses\b[^()]*?)(?=\s+(?:zum|zur|zu den|über|Abg\.)\s|\s+\()/

/** The committee a report names, in the nominative: „Verfassungs- und Verwaltungsausschuss", „Ausschuss für Umwelt-, Natur- und Klimaschutz". */
export function committeeOf(reportTitle: string): string | null {
  const genitive = REPORT_RE.exec(reportTitle)?.[1]
  return genitive ? genitive.replace(/(a|A)usschusses\b/, '$1usschuss') : null
}

interface StateOf {
  state: LandAntragState
  stateLabel: string
  stateDate: string
  committee: string | null
}

/**
 * A motion's state from the reports under it: a committee report proves
 * the committee reported („committee", labelled with the report's own head,
 * „Bericht des Verfassungs- und Verwaltungsausschusses"). The plenary's
 * decision is not on the list. Without a report: „open" in the running
 * period, where nothing has been decided yet that the list would show;
 * „unknown" in an ended one, where the list does not say what became of it.
 */
export function stateOf(refs: readonly LpiItem[], running: boolean): StateOf {
  const report = refs.find((r) => REPORT_RE.test(r.title))
  if (report) {
    return { state: 'committee', stateLabel: REPORT_RE.exec(report.title)![0], stateDate: report.date, committee: committeeOf(report.title) }
  }
  return { state: running ? 'open' : 'unknown', stateLabel: '', stateDate: '', committee: null }
}

/* A Fraktion the LPI offers that is no Klub. */
const NOT_A_KLUB = /^(?:Mehrere Abgeordnete|Keine Angaben)$/

/**
 * A law motion's row, its Klubs still unset. `LandEntryError` where the
 * row lacks its subject or its PDF, or the PDF is of another period.
 */
export function motionOf(row: LpiRow, period: number, running: boolean): LandAntrag {
  const title = subjectOf(row.title)
  const key = row.pdf ? lpiKeyOf(row.pdf) : null
  if (!title) throw new LandEntryError('sbg', `LPI: Antrag ${row.id} ohne Gegenstand`)
  if (!key || key.period !== period || key.number !== Number(row.beilage)) {
    throw new LandEntryError('sbg', `LPI: Antrag ${row.id} ohne PDF seiner Periode und Beilagennummer`)
  }
  return {
    land: 'sbg',
    id: antragIdOf(key.period, key.session, key.number),
    number: `Nr. ${key.number} der Beilagen (${key.session}. Session)`,
    period: `${period}. GP`,
    title,
    date: row.date,
    clubs: null,
    ...stateOf(row.refs, running),
    url: `${LPI}viewExtern?id=${row.id}`,
    lgbl: null,
    textUrl: row.pdf,
    decidedTextUrl: null,
  }
}

/** The motion's id a RIS route names: its URL is the motion's PDF (`routeOf`). A number without that URL does not say the session. */
export function sbgIdOfRoute(route: LandLawRoute): string | null {
  if (route.kind !== 'antrag' || !route.url) return null
  const key = lpiKeyOf(route.url)
  return key ? antragIdOf(key.period, key.session, key.number) : null
}

/** A query's rows; a list the LPI cut is asked again per session. */
async function listAll(fetch: AntragFetch, form: LpiForm, q: LpiQuery): Promise<LpiRow[]> {
  const first = parseLpiList(await fetch.text(lpiSearchUrl(q)))
  if (!first.capped) return first.rows
  const rows: LpiRow[] = []
  for (const session of form.sessions) {
    const list = parseLpiList(await fetch.text(lpiSearchUrl({ ...q, session })))
    if (list.capped) throw new LandEntryError('sbg', `LPI: mehr als 500 Treffer in der ${session}. Session der ${q.periode}. Periode`)
    rows.push(...list.rows)
  }
  return rows
}

/** „Mehrere Abgeordnete" first (most law motions stand there), the Klubs in the form's order, „Keine Angaben" last. */
function fraktionOrder(fraktionen: readonly LpiFraktion[]): LpiFraktion[] {
  const rank = (f: LpiFraktion) => (f.label === 'Mehrere Abgeordnete' ? 0 : f.label === 'Keine Angaben' ? 2 : 1)
  return [...fraktionen].sort((a, b) => rank(a) - rank(b))
}

/** One period's law motions with their Klubs. */
async function readPeriod(fetch: AntragFetch, form: LpiForm, period: number, candidates: readonly LpiRow[]): Promise<LandAntrag[]> {
  const running = period === form.periods[0]
  const hits = await listAll(fetch, form, { periode: period, text: SBG_LAW_CLAUSE })
  const hitIds = new Set(hits.map((r) => r.id))
  const candidateIds = new Set(candidates.map((r) => r.id))
  const rows = new Map<string, LpiRow>()
  for (const row of [...hits, ...candidates]) {
    if (!rows.has(row.id) && isSbgLawMotion(row, hitIds.has(row.id))) rows.set(row.id, row)
  }

  // The Fraktion lists, until every law motion is placed: by title where it is a candidate, else by the full text.
  const fraktionen = new Map<string, string[]>()
  const unplaced = new Set(rows.keys())
  for (const f of fraktionOrder(form.fraktionen)) {
    if (!unplaced.size) break
    const queries: LpiQuery[] = []
    if ([...unplaced].some((id) => candidateIds.has(id))) queries.push({ periode: period, fraktionId: f.id, titel: SBG_TITLE_FILTER })
    if ([...unplaced].some((id) => !candidateIds.has(id))) queries.push({ periode: period, fraktionId: f.id, text: SBG_LAW_CLAUSE })
    for (const q of queries) {
      for (const row of await listAll(fetch, form, q)) {
        if (!rows.has(row.id)) continue
        fraktionen.set(row.id, [...(fraktionen.get(row.id) ?? []), f.label])
        unplaced.delete(row.id)
      }
    }
  }

  return [...rows.values()].map((row) => ({
    ...motionOf(row, period, running),
    clubs: clubsOf((fraktionen.get(row.id) ?? []).filter((label) => !NOT_A_KLUB.test(label))),
  }))
}

export const sbgAntragReader: LandAntragReader = {
  land: 'sbg',
  async read(fetch, span) {
    const form = parseLpiForm(await fetch.text(SBG_LPI_FORM))
    const out: LandAntrag[] = []
    for (const period of form.periods) {
      const candidates = await listAll(fetch, form, { periode: period, titel: SBG_TITLE_FILTER })
      const earliest = candidates.reduce<string | null>((min, r) => (min === null || r.date < min ? r.date : min), null)
      // A period that begins after the span holds none of its motions.
      if (!(span.to && earliest && earliest > span.to)) out.push(...(await readPeriod(fetch, form, period, candidates)))
      // The span reaches no further back than this period's first motion.
      if (earliest && earliest <= span.from) break
    }
    return out
  },
  idOfRoute(route) {
    return sbgIdOfRoute(route)
  },
}
