/**
 * Steiermark's Landtag motions that carry a draft law (19.12.2026): the
 * „Selbstständiger Antrag von Abgeordneten (§ 21 GeoLT)" in PALLAST, read
 * through the REST interface the monitor reads the Begutachtungen through
 * (`../steiermark.ts`), at its pace.
 *
 * WHAT IS READ, per Landtag period the span overlaps (`STMK_PERIODS`: XIX.,
 * XVIII., XVII. GP):
 * - the search with `type` SELBSTAENDIGER_ANTRAG, whole (no `pageSize`, as
 *   for the Begutachtungen): per row `uuid`, `subject`, `ez`, `oz`, the first
 *   Klub as `fraction` and `status` (`parseStmkAntragRows`). 492, 1093 and
 *   703 motions, measured 19.12.2026. No date, no law flag;
 * - for the current period only, the searches for BERICHT and BESCHLUSS,
 *   whole: their EZ say which motions a committee reported on or the plenary
 *   decided (`stmkAntragStateOf`);
 * - the answer of every motion whose title names a law
 *   (`isStmkLawCandidate`): the day it was brought in, the committee, the
 *   Beilage and the sentence that says whether a draft law is attached
 *   (`parseStmkAntrag`).
 *
 * WHICH MOTION CARRIES A DRAFT LAW. The search has no law flag: asked with
 * `indLaw: true` it answers the same 492 rows, and a motion's own `indLaw`
 * is false on „Gesetz vom […], mit dem das Steiermärkische Kultur- und
 * Sportförderungsabgabegesetz geändert wird" (EZ 1784/1, 19.12.2026). What
 * says it is the motion's proposal: „Der Landtag wolle beschließen: (siehe
 * angeschlossenen Gesetzestext)" or „(s. beiliegenden Gesetzestext)", where
 * a motion that asks the Landesregierung to act says „Die Landesregierung
 * wird aufgefordert, …" (`stmkProposalCarriesLaw`). A motion is kept where
 * its title is a law's (`isLawMotionTitle`) or its proposal points to the
 * law text. The title alone missed two of four law motions read
 * („Änderung des Steiermärkischen Stellenbesetzungsgesetzes", EZ 1780/1;
 * „Steiermärkisches Campingplatzgesetz 2025", EZ 303/1). A motion whose
 * title names no law is not asked („Zweitwohnsitze", EZ 167/1 XVIII. GP,
 * became LGBl. Nr. 46/2022): asking all would be some 2300 requests.
 *
 * THE KLUBS. `fraction` names only the first: EZ 1784/1 is ÖVP's in the row
 * and moved by deputies of ÖVP and FPÖ. Each mover in `proposers` ends in
 * the Klub in brackets; that bracket is read and nothing else of the entry,
 * and only where it is a Klub the period's search names (`stmkClubsOf`).
 * No deputy's name leaves this module.
 *
 * THE STATE (`stmkAntragStateOf`). The row's `status` is the register's
 * word: „Zurückgezogen" (withdrawn), „Sitzung zugeordnet" (pending) and
 * „Abgeschlossen" (done). What „Abgeschlossen" ended in only the
 * Beschluss's own answer says: a passed law's head reads „Das beiliegende
 * Gesetz wurde zum Beschluss erhoben." with the Gesetzestext as its Beilage
 * (1784/9), a motion turned down „Der Bericht des Ausschusses … wird zur
 * Kenntnis genommen." with none (303/6). Every closed motion has a Bericht
 * and a Beschluss under its EZ, law or not, so the rows tell nothing. That
 * is one more request per closed motion (27, 73 and 73 of the candidates),
 * not made here: a closed motion is `unknown` with its word „Abgeschlossen",
 * and one that became law is the row of its law (`idOfRoute`). A pending
 * motion of the current period is `open` where no Bericht and no Beschluss
 * stand under its EZ, `committee` where only a Bericht does; the word alone
 * is not enough: „Sitzung zugeordnet" stayed on EZ 422/1 of the XVIII.
 * period, which became LGBl. Nr. 35/2020, a Bericht and a Beschluss under
 * its EZ. A pending motion of a closed period is `unknown`: that it ended
 * with the period is not read anywhere.
 *
 * THE ID is the period and the EZ/OZ, „xix-1784-1" (`stmkAntragId`); the
 * link is the motion's web page (`stmkDraftUrl`), its text the Beilage's
 * `#dok=` link by its file name, the interface naming no label for it.
 *
 * THE GATE: a search that is no list, holds a row of another type, holds a
 * row twice or none at all is not the register's list (`LandSourceError`);
 * a row of the type without UUID, EZ or title, or a motion's answer that is
 * not the motion asked for, is an entry not read (`LandEntryError`).
 *
 * Pure over its fetch (`./common.ts`); free of Nitro globals.
 */
import type { LandAntrag, LandAntragState, LandLawRoute } from '#shared/types'
import { LAND_PERIODS, type LandPeriod, type LandPeriodCalendars } from '#shared/utils/periodCalendar'
import { decodeEntities } from '../../parliament/htmlText'
import { landDate } from '../draftKind'
import { LandEntryError, LandSourceError } from '../gate'
import { documentLink } from '../session'
import { STMK_PERIODS, stmkDetailUrl, stmkDraftUrl, stmkSearchUrl, type StmkPeriod } from '../steiermark'
import { antragIdOf, clubsOf, isLawMotionTitle, type AntragFetch, type LandAntragReader } from './common'

export const STMK_ANTRAG_TYPE = 'SELBSTAENDIGER_ANTRAG'
export type StmkStepType = 'BERICHT' | 'BESCHLUSS'

/** A search's body: every document of the type in the period, unpaged (`STMK_SEARCH_BODY`). */
export function stmkAntragSearchBody(type: typeof STMK_ANTRAG_TYPE | StmkStepType): Record<string, unknown> {
  return { type, sortField: 'TS_SUBMIT', sortReverse: true }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
const typeOf = (v: Record<string, unknown>): unknown => (isRecord(v.type) ? v.type.value : undefined)
const clean = (s: string): string => s.replace(/\s+/g, ' ').trim()
const intOf = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null)
const textOf = (v: unknown): string => (typeof v === 'string' ? clean(v) : '')

/** A motion's row in the search. */
export interface StmkAntragRow {
  ref: string
  ez: number
  oz: number
  title: string
  /** The first Klub, as the row names it; null where it names none. */
  fraction: string | null
  /** `status.value` and `status.text`: „CLOSED"/„Abgeschlossen", „ASSIGNED_MEETING"/„Sitzung zugeordnet", „WITHDRAWN"/„Zurückgezogen". */
  status: { value: string; text: string }
}

/** A period's search for the motions → its rows, held to the gate (see the module's head). */
export function parseStmkAntragRows(json: unknown, period: StmkPeriod): StmkAntragRow[] {
  if (!Array.isArray(json)) throw new LandSourceError('stmk', `${period.gp}: Suche nach Anträgen antwortet ohne Liste`)
  const rows = json.map((row): StmkAntragRow => {
    if (!isRecord(row) || typeOf(row) !== STMK_ANTRAG_TYPE) throw new LandSourceError('stmk', `${period.gp}: Suche nach Anträgen liefert anderes`)
    const ref = typeof row.uuid === 'string' ? row.uuid : ''
    const ez = intOf(row.ez)
    const oz = intOf(row.oz)
    const title = textOf(row.subject)
    if (!UUID_RE.test(ref) || ez === null || oz === null || !title) throw new LandEntryError('stmk', `${period.gp}: Antrag ohne UUID, EZ oder Betreff`)
    const status = isRecord(row.status) ? { value: textOf(row.status.value), text: textOf(row.status.text) } : { value: '', text: '' }
    return { ref, ez, oz, title, fraction: textOf(row.fraction) || null, status }
  })
  if (!rows.length) throw new LandSourceError('stmk', `${period.gp}: Suche ohne Antrag`)
  if (new Set(rows.map((r) => r.ref)).size !== rows.length) throw new LandSourceError('stmk', `${period.gp}: Antrag doppelt in der Suche`)
  return rows
}

/**
 * A period's search for Berichte or Beschlüsse → the EZ they stand under,
 * with the type's own word („Bericht (§ 36 GeoLT)"). The gate as the
 * motions': a list, every row of the type, at least one.
 */
export function parseStmkStepRows(json: unknown, type: StmkStepType, period: StmkPeriod): { ez: Set<number>; label: string } {
  if (!Array.isArray(json)) throw new LandSourceError('stmk', `${period.gp}: Suche nach ${type} antwortet ohne Liste`)
  const ez = new Set<number>()
  let label = ''
  for (const row of json) {
    if (!isRecord(row) || typeOf(row) !== type) throw new LandSourceError('stmk', `${period.gp}: Suche nach ${type} liefert anderes`)
    label ||= isRecord(row.type) ? textOf(row.type.text) : ''
    const n = intOf(row.ez)
    if (n !== null) ez.add(n)
  }
  if (!json.length) throw new LandSourceError('stmk', `${period.gp}: Suche ohne ${type}`)
  return { ez, label }
}

/**
 * Whether a motion's title names a law, so its answer is asked whether it
 * carries one: a Gesetz, an Ordnung that is one (Gemeindeordnung,
 * Geschäftsordnung, Wahlordnung; not a Verordnung), the Landesverfassung, a
 * Statut. The answer decides (`stmkProposalCarriesLaw`).
 */
export function isStmkLawCandidate(title: string): boolean {
  return isLawMotionTitle(title) || /gesetz|(?<!ver)ordnung|verfassung|statut/i.test(title)
}

/** A motion's proposal (`attachmentProposal`, HTML) as text. */
function proposalText(html: unknown): string {
  return typeof html === 'string' ? clean(decodeEntities(html.replace(/<[^>]+>/g, ' '))) : ''
}

/**
 * Whether the proposal moves a law: what the Landtag is to resolve is the
 * attached law text („(siehe angeschlossenen Gesetzestext)", „(s.
 * beiliegenden Gesetzestext)") or a law set out in the proposal itself
 * („Gesetz vom …, mit dem …").
 */
export function stmkProposalCarriesLaw(html: unknown): boolean {
  const text = proposalText(html)
  const resolved = /beschlie(?:ß|ss)en\s*:\s*(.*)$/i.exec(text)?.[1] ?? ''
  if (/^\(?\s*(?:siehe|s\.)\s+(?:\p{L}+\s+)?Gesetzestext\b/iu.test(resolved)) return true
  return isLawMotionTitle(resolved.slice(0, 300))
}

/**
 * The Klubs of a motion: the row's `fraction` and each mover's Klub in
 * brackets at the end of its entry („… (FPÖ)"), each held to the Klubs the
 * period's search names (`known`). Nothing else of a mover's entry is read.
 */
export function stmkClubsOf(fraction: string | null, proposers: unknown, known: ReadonlySet<string>): string[] | null {
  const brackets = (Array.isArray(proposers) ? proposers : []).flatMap((p) => {
    const name = isRecord(p) && typeof p.displayName === 'string' ? p.displayName : ''
    const klub = /\(([^()]+)\)\s*$/.exec(name)?.[1]?.trim()
    return klub && known.has(klub) ? [klub] : []
  })
  return clubsOf([...(fraction ? [fraction] : []), ...brackets])
}

/** What a motion's answer adds to its row. */
export interface StmkAntragDetail {
  /** Einbringung, ISO; '' where the answer gives none. */
  date: string
  clubs: string[] | null
  committee: string | null
  /** Whether the proposal moves a law (`stmkProposalCarriesLaw`). */
  carriesLaw: boolean
  /** The Beilage that holds the motion's law text, by its file name; null where none or several could be it. */
  textFile: string | null
}

/** A Beilage that is not the law text: a Textgegenüberstellung or the Erläuterungen. */
const NOT_LAW_TEXT_RE = /tg[üu]|textgegen|erl[äa]uter/i

/** The Beilage that is the law text: the one whose name says „Gesetzestext", else the only one that is not a comparison or Erläuterungen. */
function textFileOf(attachments: unknown): string | null {
  const files = (Array.isArray(attachments) ? attachments : []).flatMap((a) => {
    if (!isRecord(a)) return []
    const name = textOf(a.label) || textOf(a.filename)
    return name ? [name] : []
  })
  const named = files.filter((f) => /gesetzestext/i.test(f))
  if (named.length === 1) return named[0]!
  const rest = files.filter((f) => !NOT_LAW_TEXT_RE.test(f))
  return named.length === 0 && rest.length === 1 ? rest[0]! : null
}

/** A motion's answer (`GET …/documents/<uuid>`), held to answer for the row's UUID. */
export function parseStmkAntrag(json: unknown, row: StmkAntragRow, known: ReadonlySet<string>): StmkAntragDetail {
  if (!isRecord(json) || json.uuid !== row.ref || typeOf(json) !== STMK_ANTRAG_TYPE) throw new LandEntryError('stmk', `kein selbständiger Antrag: ${row.ref}`)
  const committee = isRecord(json.committee) ? textOf(json.committee.name) || null : null
  return {
    // „04.11.2026 19:19:36", the day the web page calls „eingebracht am".
    date: (typeof json.tsSubmit === 'string' ? landDate(json.tsSubmit.split(' ')[0]!) : null) ?? '',
    clubs: stmkClubsOf(row.fraction, json.proposers, known),
    committee,
    carriesLaw: stmkProposalCarriesLaw(json.attachmentProposal),
    textFile: textFileOf(json.attachments),
  }
}

/** What the current period's Berichte and Beschlüsse say of the motions (null for a closed period: not read). */
export interface StmkSteps {
  berichte: { ez: ReadonlySet<number>; label: string }
  beschluesse: { ez: ReadonlySet<number>; label: string }
}

/** The motion's state by its row and the documents under its EZ (see the module's head). */
export function stmkAntragStateOf(row: StmkAntragRow, steps: StmkSteps | null, date: string): { state: LandAntragState; stateLabel: string; stateDate: string } {
  const word = row.status.text || row.status.value
  if (row.status.value === 'WITHDRAWN') return { state: 'withdrawn', stateLabel: word, stateDate: '' }
  if (row.status.value === 'ASSIGNED_MEETING' && steps) {
    const reported = steps.berichte.ez.has(row.ez)
    const decided = steps.beschluesse.ez.has(row.ez)
    if (!reported && !decided) return { state: 'open', stateLabel: word, stateDate: date }
    if (reported && !decided) return { state: 'committee', stateLabel: steps.berichte.label || word, stateDate: '' }
  }
  return { state: 'unknown', stateLabel: word, stateDate: '' }
}

/** „xix-1784-1": the period and the EZ/OZ. */
export function stmkAntragId(period: StmkPeriod, ez: number, oz: number): string {
  return antragIdOf(period.gp, ez, oz)
}

/** One motion as the list shows it. */
export function stmkAntragOf(row: StmkAntragRow, detail: StmkAntragDetail, steps: StmkSteps | null, period: StmkPeriod): LandAntrag {
  const url = stmkDraftUrl(row.ref, period)
  return {
    land: 'stmk',
    id: stmkAntragId(period, row.ez, row.oz),
    number: `EZ ${row.ez}/${row.oz}`,
    period: `${period.gp}. GP`,
    title: row.title,
    date: detail.date,
    clubs: detail.clubs,
    ...stmkAntragStateOf(row, steps, detail.date),
    committee: detail.committee,
    url,
    lgbl: null,
    textUrl: detail.textFile ? documentLink(url, detail.textFile) : null,
    decidedTextUrl: null,
  }
}

/* ------------------------------ periods ------------------------------ */

const ROMAN: Record<string, number> = { XVII: 17, XVIII: 18, XIX: 19 }

/** A period read (`STMK_PERIODS`) with its days from the Landtag calendar; null where the calendar lacks it. */
function windowOf(period: StmkPeriod, calendars: LandPeriodCalendars): { start: string; end: string | null } | null {
  const all = calendars.stmk ?? []
  const i = all.findIndex((p) => p.id === ROMAN[period.gp])
  if (i < 0) return null
  return { start: all[i]!.start, end: all[i + 1]?.start ?? null }
}

/** The periods read whose days overlap the span. */
export function stmkPeriodsOverlapping(span: { from: string; to: string | null }, calendars: LandPeriodCalendars = LAND_PERIODS): StmkPeriod[] {
  return STMK_PERIODS.filter((p) => {
    const w = windowOf(p, calendars)
    return w !== null && (span.to === null || w.start <= span.to) && (w.end === null || w.end > span.from)
  })
}

/** The Landtag period a day falls in; null before the calendar. */
function periodAt(day: string, calendars: LandPeriodCalendars): LandPeriod | null {
  return [...(calendars.stmk ?? [])].filter((p) => p.start <= day).at(-1) ?? null
}

/**
 * How long after a period began a law known only by its Kundmachung may
 * still be the previous period's: the Kundmachung followed the Beschluss by
 * 82 days at most for 123 of Steiermark's laws in RIS since 2019
 * (19.12.2026); a year is the margin.
 */
export const STMK_KUNDMACHUNG_MARGIN_DAYS = 365

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * RIS's route → the motion's id. RIS names „EZ 1409/1" without the period
 * (`routeOf`); the Beschluss's day places it (a motion is decided in the
 * period it was brought in: an EZ is a period's own), else the
 * Kundmachung's, where it falls more than `STMK_KUNDMACHUNG_MARGIN_DAYS`
 * after its period began. Null where the route is not a motion's EZ, the
 * law carries neither day, the day is too near a period's start to tell, or
 * the period is not read.
 */
export function stmkIdOfRoute(route: LandLawRoute, law: { decidedAt: string; date: string }, calendars: LandPeriodCalendars = LAND_PERIODS): string | null {
  if (route.kind !== 'antrag' || !route.number) return null
  const m = /^EZ\s+(\d+)\/(\d+)$/.exec(route.number.trim())
  if (!m) return null
  let landPeriod: LandPeriod | null = null
  if (law.decidedAt) landPeriod = periodAt(law.decidedAt, calendars)
  else if (law.date) {
    const p = periodAt(law.date, calendars)
    if (p && (Date.parse(law.date) - Date.parse(p.start)) / DAY_MS > STMK_KUNDMACHUNG_MARGIN_DAYS) landPeriod = p
  }
  const period = landPeriod ? STMK_PERIODS.find((p) => ROMAN[p.gp] === landPeriod.id) : undefined
  return period ? stmkAntragId(period, Number(m[1]), Number(m[2])) : null
}

/* ------------------------------- reader ------------------------------- */

async function jsonOf(fetch: AntragFetch, url: string, body?: unknown): Promise<unknown> {
  const text = await fetch.text(url, { accept: 'application/json', ...(body === undefined ? {} : { method: 'POST' as const, body }) })
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new LandSourceError('stmk', `Antwort ist kein JSON: ${url}`)
  }
}

/** One period's motions that carry a draft law. */
async function readPeriod(fetch: AntragFetch, period: StmkPeriod, from: string): Promise<LandAntrag[]> {
  const rows = parseStmkAntragRows(await jsonOf(fetch, stmkSearchUrl(period), stmkAntragSearchBody(STMK_ANTRAG_TYPE)), period)
  // Only the current period's pending motions can be told open or reported from these (`stmkAntragStateOf`).
  const steps: StmkSteps | null = period.key
    ? null
    : {
        berichte: parseStmkStepRows(await jsonOf(fetch, stmkSearchUrl(period), stmkAntragSearchBody('BERICHT')), 'BERICHT', period),
        beschluesse: parseStmkStepRows(await jsonOf(fetch, stmkSearchUrl(period), stmkAntragSearchBody('BESCHLUSS')), 'BESCHLUSS', period),
      }
  const known = new Set(rows.flatMap((r) => (r.fraction ? [r.fraction] : [])))
  const out: LandAntrag[] = []
  // One at a time: at PALLAST's pace a second request in flight only waits.
  // The search answers newest first (`TS_SUBMIT`, reversed), so the first
  // motion brought in before the span ends the read (19.12.2026): a span
  // that touches a closed period's end no longer opens that period's every
  // candidate, some 120 requests at PALLAST's pace for the XVIII.
  for (const row of rows.filter((r) => isStmkLawCandidate(r.title))) {
    const detail = parseStmkAntrag(await jsonOf(fetch, stmkDetailUrl(row.ref, period)), row, known)
    if (detail.date && detail.date < from) break
    if (isLawMotionTitle(row.title) || detail.carriesLaw) out.push(stmkAntragOf(row, detail, steps, period))
  }
  return out
}

export const stmkAntragReader: LandAntragReader = {
  land: 'stmk',
  async read(fetch, span) {
    const out: LandAntrag[] = []
    for (const period of stmkPeriodsOverlapping(span)) out.push(...(await readPeriod(fetch, period, span.from)))
    return out
  },
  idOfRoute: (route, law) => stmkIdOfRoute(route, law),
}
