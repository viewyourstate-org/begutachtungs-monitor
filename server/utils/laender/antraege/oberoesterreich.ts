/**
 * Oberösterreich's Initiativanträge that carry a draft law (19.12.2026),
 * read from the Landtag's information system (LIS), the same system the
 * drafts in Begutachtung are read from (`../oberoesterreich.ts`).
 *
 * THREE PAGES, measured 19.12.2026:
 *
 *  - THE LIST. The search `InternetLtgBeilagenSuche.jsp` with `beilageTyp=IA`,
 *    one period and one Beilagenjahr, 500 rows a page. A row has the number
 *    („986/2024"), the type and the Gegenstand, nothing else: no date, no
 *    state, no Klub. A whole period does not fit one page (XXIX: 641 rows,
 *    the second page only by the site's Ajax), a year does (at most 135), so
 *    the list is read per year. The search needs the session the start page
 *    opens (cookie `JSESSIONID…`); without it the site answers
 *    `SessionLost.jsp`.
 *  - THE MOTION'S PAGE, the one the row's click opens and RIS links as a
 *    law's route: `InternetLtgBeilagenAnzeige.jsp?jahr=…&nummer=…&gp=…`.
 *    It gives the period, the Eingang, the PDF, and either a sentence on
 *    the committee's outcome („In der Sitzung des Ausschusses am …
 *    abgelehnt." / „… mit Ausschussbericht Nr. 1515/2026 erledigt.") or a
 *    link to the law's record, or neither while nothing happened yet. The
 *    form without `gp` (`InternetLtgBeilagenAnzeige2020.jsp?jahr&nummer`)
 *    is the drafts' address and answers „FEHLER" for a Beilage; that is
 *    what was tried in November.
 *  - THE LAW'S RECORD (`InternetLtgBeilagenAnzeige2020.jsp?…&gp=…`), where
 *    the motion's page links it: the steps from Einlangen to the
 *    Kundmachung, read by the drafts' parser (`parseOoeDetail`). It names
 *    the movers as persons („Einbringer"); that line is never read.
 *
 * WHAT IS NOT READ. The Klubs: no page names them for a motion. The
 * „Fraktionen" filter of the search answered „keine Einträge" for every
 * Klub with type IA (NEOS, SPÖ, XXIX, 19.12.2026), and the record names
 * deputies only. `clubs` is null. The filter „Art des Beschlusses" lists
 * vote texts per period (some 40 in XXIX), not outcomes: a state from it
 * would cost more requests than a page per motion and still say nothing
 * of the Kundmachung. The filter that offers „angenommen / abgelehnt /
 * eingebracht" is the Dringlichkeitsstatus, the urgency vote, not the
 * motion's outcome.
 *
 * THE SESSION. A motion's page ends the search in that session: every
 * search after one answered „Ein unerwarteter Fehler ist aufgetreten!"
 * until the start page was opened again (19.12.2026, twice). So `read`
 * opens the start page first, reads every list, and only then the
 * motions' pages; and the fetch it is handed must keep the session's
 * cookie (`LandSession`).
 *
 * ONLY LAW MOTIONS. A row is kept where its Gegenstand, after
 * „Initiativantrag betreffend", is a law's title (`isLawMotionTitle`):
 * 46 of 641 in XXIX. The record link („Status dieses Landesgesetzes") is
 * the register's own flag, but only on the motion's page, one request per
 * row; and it is missing on motions of 2026 that are law motions by title.
 * The title under-claims: „Oö. Jagdgesetz-Novelle" (405/2022) is no row.
 *
 * THE KEY. Beilage numbers run through a period and restart with the
 * next; with the year they are unique („986/2024"), because a new
 * period's low numbers never meet the old one's in the same year. The id
 * is number and year, „986-2024", which RIS's route also gives.
 *
 * Deliberately free of Nitro globals.
 */
import type { LandAntrag, LandAntragState, LandLawRoute, LandProcedureStep } from '#shared/types'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../../parliament/htmlText'
import { LandEntryError, LandSourceError } from '../gate'
import { ooeBeilagePdf, ooeLandtagOf, parseOoeDetail } from '../oberoesterreich'
import { antragIdOf, isLawMotionTitle, type AntragFetch, type LandAntragReader } from './common'

const LIS = 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/'
const LIS_HOST = new URL(LIS).host

/** The search's start page: the periods, the years, and the session. */
export const OOE_LIS_START = `${LIS}Start.jsp`

/** One period's Initiativanträge of one Beilagenjahr, up to 500 rows (the most the form offers). */
export function ooeAntragListUrl(gp: string, year: number): string {
  const q = new URLSearchParams({
    such_gesetzgebungsperiode: gp,
    such_beilagennummer: '',
    such_beilagenjahr: String(year),
    beilageTyp: 'IA',
    such_gegenstand: '',
    such_volltext: '',
    such_RegMitg: '',
    such_abgeordnete: '',
    such_ausschuss: '',
    such_beschlussart: '',
    such_dringlichkeitsstatus: '',
    such_eingangsdatumVon: '',
    such_eingangsdatumBis: '',
    rowCount: '500',
    cmdSucheStarten: 'Suche starten',
    nummer: '',
    jahr: '',
  })
  return `${LIS}InternetLtgBeilagenSuche.jsp?${q}`
}

/** The motion's own page, as the result row opens it and RIS links it. */
export function ooeAntragPageUrl(gp: string, jahr: string, nummer: string): string {
  return `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=${jahr}&nummer=${nummer}&gp=${gp}`
}

const MONTHS: Record<string, string> = {
  jänner: '01', januar: '01', februar: '02', märz: '03', april: '04', mai: '05', juni: '06',
  juli: '07', august: '08', september: '09', oktober: '10', november: '11', dezember: '12',
}

function text(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim()
}

function isoOf(d: string, m: string, y: string): string | null {
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

/** „23. Oktober 2021" → `2021-10-23`. */
function isoOfLong(s: string): string | null {
  const m = /(\d{1,2})\.\s*([A-Za-zÄÖÜäöü]+)\s+(\d{4})/.exec(s)
  const month = m ? MONTHS[m[2]!.toLowerCase()] : undefined
  return m && month ? isoOf(m[1]!, month, m[3]!) : null
}

/** „14.11.2024" → `2024-11-14`. */
function isoOfDotted(s: string): string | null {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s)
  return m ? isoOf(m[1]!, m[2]!, m[3]!) : null
}

function selectBody(html: string, name: string): string | null {
  return new RegExp(`<select[^>]*\\bname="${name}"[^>]*>([\\s\\S]*?)</select>`).exec(html)?.[1] ?? null
}

/** The page answered with the site's error page, not with what was asked. */
function siteFailure(html: string): string | null {
  if (/SessionLost/.test(html) && !/name="aForm"/.test(html)) return 'Sitzung verloren'
  if (/Ein unerwarteter Fehler\s+ist aufgetreten/.test(html)) return 'Fehlerseite statt der Antwort'
  return null
}

export interface OoePeriod {
  /** The form's value, „XXIX". */
  gp: string
  /** As the Landtag names it on a motion: „XXIX. GP". */
  label: string
  from: string
  /** Null for the running period. */
  to: string | null
  /** The Beilagenjahre the period spans, as far as the form offers them. */
  years: number[]
}

/**
 * The start page → every period the search offers, with its dates as the
 * form names them („XXVIII. Gesetzgebungsperiode (23. Oktober 2015 bis 22.
 * Oktober 2021)", „XXIX. … (ab 23. Oktober 2021)") and its years. The
 * running period's last year is the newest the form offers, not a clock.
 */
export function parseOoeLisStart(html: string): OoePeriod[] {
  const failure = siteFailure(html)
  if (failure) throw new LandSourceError('ooe', `Landtagsmaterialien: ${failure}`)
  const gps = selectBody(html, 'such_gesetzgebungsperiode')
  const years = [...(selectBody(html, 'such_beilagenjahr') ?? '').matchAll(/value="(\d{4})"/g)].map((m) => Number(m[1]))
  if (!gps || !years.length || !/<option[^>]*value="IA"[^>]*>\s*Initiativantrag \(IA\)/.test(html)) {
    throw new LandSourceError('ooe', 'Landtagsmaterialien ohne Suchformular')
  }
  const newest = Math.max(...years)
  const out: OoePeriod[] = []
  for (const [, gp, label] of gps.matchAll(/<option[^>]*value="([IVXLC]+)"[^>]*>([^<]*)/g)) {
    const span = /\((?:ab\s+(.+?)|(.+?)\s+bis\s+(.+?))\s*\)/.exec(label!)
    const from = span ? isoOfLong(span[1] ?? span[2]!) : null
    const to = span?.[3] ? isoOfLong(span[3]) : null
    if (!from || (span?.[3] && !to)) throw new LandSourceError('ooe', `Gesetzgebungsperiode ${gp} ohne lesbare Daten`)
    const first = Number(from.slice(0, 4))
    const last = to ? Number(to.slice(0, 4)) : newest
    const range = years.filter((y) => y >= first && y <= last).sort((a, b) => a - b)
    if (range.length !== last - first + 1) throw new LandSourceError('ooe', `Gesetzgebungsperiode ${gp}: Jahre fehlen im Formular`)
    out.push({ gp: gp!, label: `${gp}. GP`, from, to, years: range })
  }
  if (!out.length) throw new LandSourceError('ooe', 'Landtagsmaterialien ohne Gesetzgebungsperiode')
  return out
}

export interface OoeListRow {
  nummer: string
  jahr: string
  /** The Gegenstand as the list writes it: „Initiativantrag betreffend …". */
  subject: string
}

/**
 * One year's list → its rows. The gate: the answer is the search that was
 * asked (period, year and type selected in the form it returns), and it is
 * whole — a pager whose total exceeds the rows read is refused, never
 * read as the list. „Es wurden keine Einträge gefunden." is an empty year,
 * stated by the register.
 */
export function parseOoeAntragList(html: string, asked: { gp: string; year: number }): OoeListRow[] {
  const failure = siteFailure(html)
  if (failure) throw new LandSourceError('ooe', `Initiativanträge ${asked.gp} ${asked.year}: ${failure}`)
  const selected = (name: string) => /<option selected value="([^"]*)"/.exec(selectBody(html, name) ?? '')?.[1] ?? null
  if (selected('such_gesetzgebungsperiode') !== asked.gp || selected('such_beilagenjahr') !== String(asked.year) || selected('beilageTyp') !== 'IA') {
    throw new LandSourceError('ooe', `Initiativanträge ${asked.gp} ${asked.year}: Antwort auf eine andere Abfrage`)
  }
  if (/Es wurden keine Eintr(?:ä|&auml;)ge gefunden/.test(html) && !/id="suchergebnisrow\d/.test(html)) return []
  const table = /<table[^>]*summary="Suchergebnis"[^>]*>([\s\S]*?)<\/table>/.exec(html)?.[1]
  if (!table || !/Blg\.-\/Dokumentnr\./.test(table) || !/>Gegenstand/.test(table)) {
    throw new LandSourceError('ooe', `Initiativanträge ${asked.gp} ${asked.year}: keine Ergebnistabelle`)
  }
  const rows: OoeListRow[] = []
  for (const [, row] of table.matchAll(/<tr id="suchergebnisrow\d+"[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cell = (label: string) => text(new RegExp(`<td data-label="${label}">([\\s\\S]*?)</td>`).exec(row!)?.[1] ?? '')
    const number = /^(\d{1,5})\/(\d{4})$/.exec(cell('Blg\\.-/Dokumentnr\\.'))
    const subject = cell('Gegenstand')
    if (!number || !subject || cell('Art') !== 'IA') {
      throw new LandEntryError('ooe', `Initiativantrag ${asked.gp} ${asked.year}: Zeile ohne Nummer, Art IA oder Gegenstand`)
    }
    if (number[2] !== String(asked.year)) throw new LandEntryError('ooe', `Initiativantrag ${number[0]} in der Liste von ${asked.year}`)
    rows.push({ nummer: number[1]!, jahr: number[2]!, subject })
  }
  const total = /Zeilen \d+ bis \d+ von (\d+)/.exec(html)?.[1]
  if (total && Number(total) !== rows.length) {
    throw new LandSourceError('ooe', `Initiativanträge ${asked.gp} ${asked.year}: ${rows.length} von ${total} Zeilen gelesen`)
  }
  if (!rows.length) throw new LandSourceError('ooe', `Initiativanträge ${asked.gp} ${asked.year}: Tabelle ohne Zeile`)
  return rows
}

/**
 * The draft law's title in a row's Gegenstand, or null where the row
 * carries none: „Initiativantrag betreffend das Landesgesetz, mit dem …" →
 * „Landesgesetz, mit dem …".
 */
export function ooeLawTitle(subject: string): string | null {
  const rest = subject.replace(/^Initiativantrag betreffend\s+/, '')
  if (rest === subject || !isLawMotionTitle(rest)) return null
  const title = rest.replace(/^(?:das|ein|den Entwurf eines)\s+(?=Landes)/, '')
  return title.charAt(0).toUpperCase() + title.slice(1)
}

export interface OoeAntragPage {
  /** „XXIX. GP". */
  period: string
  /** The Eingang in the Landtag's sitting, ISO; '' where the page names none yet. */
  date: string
  textUrl: string | null
  /** The law's record, where the page links one. */
  recordUrl: string | null
  /** The page's own sentence on the outcome, verbatim, where it has one. */
  outcome: string | null
}

const NOT_LOADED_RE = /Informationen zur Landtagsbeilage konnten nicht geladen werden/

/**
 * A motion's page. It is asked for a number the list named, so a page that
 * says it cannot load that number is an entry not read (`LandEntryError`);
 * a page that is not the Landtag's at all is the source failing.
 */
export function parseOoeAntragPage(html: string, url: string, asked: { nummer: string; jahr: string }): OoeAntragPage {
  const failure = siteFailure(html)
  if (failure) throw new LandSourceError('ooe', `Initiativantrag ${asked.nummer}/${asked.jahr}: ${failure}`)
  if (NOT_LOADED_RE.test(html)) throw new LandEntryError('ooe', `Initiativantrag ${asked.nummer}/${asked.jahr}: Seite nicht geladen`)
  const head = /<h2[^>]*>\s*Beilage\s+(\d+)\/\s*(\d{4})\s*\(\s*([IVXLC]+)\.\s*GP\)\s*<\/h2>/.exec(html)
  if (!head) throw new LandSourceError('ooe', `Initiativantrag ${asked.nummer}/${asked.jahr}: Seite ohne Beilagenkopf`)
  if (head[1] !== asked.nummer || head[2] !== asked.jahr) {
    throw new LandEntryError('ooe', `Initiativantrag ${asked.nummer}/${asked.jahr}: Seite zeigt Beilage ${head[1]}/${head[2]}`)
  }
  const date = isoOfDotted(/Eingang in der Sitzung des O(?:ö|&ouml;)\. Landtags am\s*<\/span>\s*([\d.]+)/.exec(html)?.[1] ?? '') ?? ''
  const said = /<div class="col-sm-12 beilagenElement"[^>]*>\s*(In der Sitzung\b[\s\S]*?)<\/div>/.exec(html)?.[1]
  const outcome = said ? text(said) : null
  const record = /href='(InternetLtgBeilagenAnzeige2020\.jsp\?[^']*)'/.exec(html)?.[1]
  const recordUrl = record ? safeExternalUrl(new URL(decodeEntities(record), url).href) : null
  return { period: `${head[3]}. GP`, date, textUrl: ooeBeilagePdf(html, url, 'antrag'), recordUrl, outcome }
}

export interface OoeAntragState {
  state: LandAntragState
  stateLabel: string
  stateDate: string
}

/**
 * The page's own sentence → the state (19.12.2026, five motions of 2026):
 * „… abgelehnt." and „… mit Ausschussbericht Nr. 1515/2026 erledigt." The
 * second says the committee reported, not what the plenary then did, so
 * it is `committee` and no more.
 */
const OUTCOME_STATES: [RegExp, LandAntragState][] = [
  [/\babgelehnt\.?$/, 'rejected'],
  [/\bmit Ausschussbericht\b.*\berledigt\.?$/, 'committee'],
  [/\bzurückgezogen\.?$/, 'withdrawn'],
  [/\bangenommen\.?$/, 'decided'],
]

export function ooeOutcomeState(outcome: string): OoeAntragState {
  const stateDate = isoOfLong(/\bam\s+(\d{1,2}\.\s*[A-Za-zÄÖÜäöü]+\s+\d{4})/.exec(outcome)?.[1] ?? '') ?? ''
  const state = OUTCOME_STATES.find(([re]) => re.test(outcome))?.[1] ?? 'unknown'
  return { state, stateLabel: outcome, stateDate }
}

/** How far each step of the record carries a motion; `neutral` keeps what came before. */
const STEP_STATES: [RegExp, LandAntragState | 'neutral'][] = [
  [/Kundmachung im Landesgesetzblatt/, 'promulgated'],
  [/^Antrag angenommen\b/, 'decided'],
  [/\babgelehnt\b/, 'rejected'],
  [/\bzurückgezogen\b/, 'withdrawn'],
  [/\bmiterledigt\b/, 'ended'],
  [/^Ausschussbericht\b/, 'committee'],
  [/^(?:Einlangen Initiativantrag|Zuweisung an)\b/, 'open'],
  [/^(?:Eingang in der|Auf Tagesordnung|Verhandlungsgegenstand|Einsetzung eines Unterausschusses|Abänderungsantrag|Zusatzantrag)\b/, 'neutral'],
]

const RANK: Record<LandAntragState, number> = { unknown: 0, open: 1, committee: 2, decided: 3, rejected: 3, withdrawn: 3, ended: 3, promulgated: 4 }

/**
 * The law's record → the state. Measured on five records (19.12.2026):
 * „Einlangen Initiativantrag", „Zuweisung an …", „Ausschussbericht
 * Beilage …", „Antrag angenommen - …", „Gesetzesantrag im Ausschuss
 * abgelehnt", „Kundmachung im Landesgesetzblatt LGBl. Nr. 69/2022" (also
 * „LGBI." with a capital I). The furthest step counts; a step the reader
 * does not know, standing last before any outcome, makes it `unknown` —
 * shown, never guessed.
 */
export function ooeRecordState(steps: readonly LandProcedureStep[]): OoeAntragState & { lgbl: { number: number; year: number } | null } {
  let best: { state: LandAntragState; step: LandProcedureStep } | null = null
  let last: LandAntragState | 'neutral' | null = null
  for (const step of steps) {
    const kind = STEP_STATES.find(([re]) => re.test(step.label))?.[1] ?? 'unknown'
    last = kind
    if (kind === 'neutral') continue
    if (!best || RANK[kind] >= RANK[best.state]) best = { state: kind, step }
  }
  const lastStep = steps.at(-1)
  if (lastStep && last === 'unknown' && (!best || RANK[best.state] < 3)) best = { state: 'unknown', step: lastStep }
  if (!best) return { state: 'unknown', stateLabel: '', stateDate: '', lgbl: null }
  const nr = best.state === 'promulgated' ? /LGB[lI]\.?\s*Nr\.\s*(\d+)\/(\d{4})/.exec(best.step.label) : null
  return {
    state: best.state,
    stateLabel: best.step.label,
    stateDate: best.step.date ?? '',
    lgbl: nr ? { number: Number(nr[1]), year: Number(nr[2]) } : null,
  }
}

function overlaps(p: OoePeriod, span: { from: string; to: string | null }): boolean {
  return (span.to === null || p.from <= span.to) && (p.to === null || p.to >= span.from)
}

export const ooeAntragReader: LandAntragReader = {
  land: 'ooe',

  async read(fetch: AntragFetch, span) {
    // The start page opens the session, and opens it anew after a motion's page ended the search.
    const periods = parseOoeLisStart(await fetch.text(OOE_LIS_START)).filter((p) => overlaps(p, span))
    const rows: (OoeListRow & { period: OoePeriod; title: string })[] = []
    for (const period of periods) {
      for (const year of period.years) {
        for (const row of parseOoeAntragList(await fetch.text(ooeAntragListUrl(period.gp, year)), { gp: period.gp, year })) {
          const title = ooeLawTitle(row.subject)
          if (title) rows.push({ ...row, period, title })
        }
      }
    }
    // Only after every list: a motion's page ends the search in this session.
    const out: LandAntrag[] = []
    for (const row of rows) {
      const url = ooeAntragPageUrl(row.period.gp, row.jahr, row.nummer)
      const page = parseOoeAntragPage(await fetch.text(url), url, row)
      if (page.period !== row.period.label) {
        throw new LandEntryError('ooe', `Initiativantrag ${row.nummer}/${row.jahr}: Seite nennt ${page.period}, Liste ${row.period.label}`)
      }
      let state: OoeAntragState = page.outcome
        ? ooeOutcomeState(page.outcome)
        : { state: 'open', stateLabel: 'Eingang in der Sitzung des Oö. Landtags', stateDate: page.date }
      let committee: string | null = null
      let lgbl: LandAntrag['lgbl'] = null
      if (page.recordUrl) {
        const record = parseOoeDetail(await fetch.text(page.recordUrl))
        if (!record) throw new LandEntryError('ooe', `Initiativantrag ${row.nummer}/${row.jahr}: Verfahren nicht geladen`)
        const recordState = ooeRecordState(record.procedure)
        if (recordState.stateLabel) {
          state = { state: recordState.state, stateLabel: recordState.stateLabel, stateDate: recordState.stateDate }
          lgbl = recordState.lgbl
        }
        committee = ooeLandtagOf(record.procedure)?.committee ?? null
      }
      out.push({
        land: 'ooe',
        id: antragIdOf(row.nummer, row.jahr),
        number: `${row.nummer}/${row.jahr}`,
        period: page.period,
        title: row.title,
        date: page.date,
        clubs: null,
        ...state,
        committee,
        url,
        lgbl,
        textUrl: page.textUrl,
        decidedTextUrl: null,
      })
    }
    return out
  },

  /**
   * RIS's route → the motion (19.12.2026): until 2024 RIS links the
   * motion's page (`…Anzeige.jsp?jahr=2023&nummer=703&gp=XXIX`) and names
   * it „703/2023", once „271" alone. Number and year pin the motion in any
   * period, so the law's dates are not needed. Null where the route names
   * no year, or where its number and its link disagree.
   */
  idOfRoute(route: LandLawRoute) {
    if (route.kind !== 'antrag') return null
    let nummer: string | null = null
    let jahr: string | null = null
    if (route.url) {
      let u: URL
      try {
        u = new URL(route.url)
      } catch {
        return null
      }
      if (u.host !== LIS_HOST) return null
      nummer = /^\d{1,5}$/.exec(u.searchParams.get('nummer') ?? '')?.[0] ?? null
      jahr = /^\d{4}$/.exec(u.searchParams.get('jahr') ?? '')?.[0] ?? null
    }
    const named = /^(\d{1,5})(?:\/(\d{4}))?$/.exec(route.number?.trim() ?? '')
    if (route.number && !named) return null
    if (named) {
      if ((nummer && named[1] !== nummer) || (jahr && named[2] && named[2] !== jahr)) return null
      nummer = named[1]!
      jahr = named[2] ?? jahr
    }
    return nummer && jahr ? antragIdOf(nummer, jahr) : null
  },
}
