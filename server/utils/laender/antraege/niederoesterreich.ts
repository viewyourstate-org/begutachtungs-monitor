/**
 * Niederösterreich's Landtag motions that carry a draft law (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`, step 4).
 *
 * THE SOURCE is the Landtag's register of Verhandlungsgegenstände,
 * `https://noe-landtag.gv.at/gegenstaende`, read only through its GET
 * search line, `?q=typ:IA AND gp:20`, and the `&seite=n` links the page
 * itself gives. `robots.txt` (read 19.12.2026) disallows `/*?id=*`,
 * `/*cHash` and `/*tx_parliament*`: the search form posts
 * `tx_parliament_businesscases[…]` fields and is never used. Typ „IA" is
 * the Selbstständiger Antrag von Abgeordneten (§ 32 LGO 2001); 258 in the
 * XX. GP on 19.12.2026, 70 of them marked „Gesetzesentwurf".
 *
 * WHICH MOTIONS: the register's own flag. A row on the list says
 * „Gesetzesentwurf" where the motion carries a draft law, and its absence
 * is the register's word too, so the title (`isLawMotionTitle`) is not
 * asked on top of it: it would only add motions the register says carry
 * none.
 *
 * WHAT A MOTION'S PAGE GIVES (`/gegenstaende/XX/XX-1108`): the
 * Geschäftszahl („Ltg.-1108/XX-2026"), a Status („Offen", „Abgeschlossen")
 * and a „Historie" of steps — „Einbringung" with the motion and its
 * „Gesetzesentwurf" as PDF, „Zuweisung an Bau-Ausschuss", „Behandlung im
 * Ausschuss …", „Behandlung und Beschluss" with a „Gesetzesbeschluss" PDF
 * where the Landtag passed the law, and „Kundmachung im Landesgesetzblatt"
 * with „LGBl. Nr. 104/2025" linked to RIS. The list gives none of this
 * but „Abgeschlossen", so the reader asks every law motion's page once:
 * the cold cost is the list's pages plus one request per law motion (XX.
 * GP: 11 + 70).
 *
 * WHAT IS NOT READ, and why:
 * - The Klubs. „Eingebracht von" names deputies only, on the list and on
 *   the page; no Klub is named for the motion. `clubs` stays null, and no
 *   Klub is derived from a person (`docs/decisions/legal.md`, „A holder of
 *   public office is named …").
 * - A rejection. Where the plenary decided („Behandlung und Beschluss")
 *   and no „Gesetzesbeschluss" is linked, the page does not say what was
 *   decided; the session's page says only that the committee's motion was
 *   „angenommen" (read once, 19.12.2026). The state is `unknown` with the
 *   register's words, never `rejected`.
 * - A withdrawal or the end of a period: no such step was seen on the
 *   pages read; any step the reader does not know leaves the state
 *   `unknown`.
 *
 * THE JOIN to a law: RIS names no route for Niederösterreich (`routeOf`),
 * so `idOfRoute` is always null; the history names the Landesgesetzblatt,
 * and `lgbl` carries it for the join.
 *
 * THE GATE: a list page must carry its heading, its result block and
 * either „Gegenstände a–b von n, Seite p von q" or the register's sentence
 * for no result; anything else is `LandSourceError`. A row or a motion's
 * page that cannot be read is `LandEntryError`.
 *
 * Deliberately free of Nitro globals.
 */
import type { LandAntragState } from '#shared/types'
import { decodeEntities } from '../../parliament/htmlText'
import { landDate } from '../draftKind'
import { LandEntryError, LandSourceError } from '../gate'
import { antragIdOf, htmlText as text, type AntragFetch, type LandAntragRead, type LandAntragReader } from './common'

export const NOE_LANDTAG_ORIGIN = 'https://noe-landtag.gv.at'

/**
 * The newest period the reader knows; the first page it asks. Every list
 * page names all periods in its form (`parseNoePeriods`), so a newer one
 * is found there and read too: the number is a starting point, not a
 * limit.
 */
export const NOE_LATEST_KNOWN_GP = 20

/** The register's search line for the motions of one period, as its own page links: `?q=typ%3AIA%20AND%20gp%3A20&seite=2`. */
export function noeIaSearchUrl(gp: number, page = 1): string {
  const q = `${NOE_LANDTAG_ORIGIN}/gegenstaende?q=${encodeURIComponent(`typ:IA AND gp:${gp}`)}`
  return page > 1 ? `${q}&seite=${page}` : q
}

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 }

function romanValue(s: string): number {
  let out = 0
  for (let i = 0; i < s.length; i++) {
    const v = ROMAN[s[i]!] ?? NaN
    const next = ROMAN[s[i + 1] ?? ''] ?? 0
    out += v < next ? -v : v
  }
  return out
}

export interface NoePeriod {
  gp: number
  /** „XX. GP", as the list writes it. */
  label: string
  from: string
  /** null for the running period („seit 23.03.2023"). */
  to: string | null
}

/**
 * The periods the search form offers: „seit 23.03.2023: XX.
 * Gesetzgebungsperiode", „22.03.2018 – 23.03.2023: XIX. …". Empty where
 * the form is not on the page.
 */
export function parseNoePeriods(html: string): NoePeriod[] {
  const out: NoePeriod[] = []
  for (const [, value, body] of html.matchAll(/<option value="(\d+)">([^<]*Gesetzgebungsperiode)<\/option>/g)) {
    const t = decodeEntities(body!).replace(/\s+/g, ' ').trim()
    const m = /^(?:seit (\d{2}\.\d{2}\.\d{4})|(\d{2}\.\d{2}\.\d{4}) [–-] (\d{2}\.\d{2}\.\d{4})): ([IVXL]+)\. Gesetzgebungsperiode$/.exec(t)
    if (!m) continue
    const gp = Number(value)
    if (romanValue(m[4]!) !== gp) continue
    const from = landDate(m[1] ?? m[2]!)
    const to = m[3] ? landDate(m[3]) : null
    if (!from || (m[3] && !to)) continue
    out.push({ gp, label: `${m[4]}. GP`, from, to })
  }
  return out
}

/** The periods that overlap the span, oldest first. */
export function noePeriodsOverlapping(periods: readonly NoePeriod[], span: { from: string; to: string | null }): NoePeriod[] {
  return periods
    .filter((p) => (span.to === null || p.from <= span.to) && (p.to === null || p.to >= span.from))
    .sort((a, b) => a.gp - b.gp)
}

export interface NoeSearchRow {
  /** `/gegenstaende/XX/XX-1108` */
  path: string
  /** `XX-1108`, the register's key. */
  key: string
  title: string
  /** „Ltg.-1108/XX-2026" */
  number: string
  /** „XX. GP" */
  period: string
  /** The register marks it „Gesetzesentwurf". */
  lawDraft: boolean
  /** The list shows „Status: Abgeschlossen"; an open motion shows no status. */
  closed: boolean
}

export interface NoeSearchPage {
  total: number
  page: number
  pages: number
  rows: NoeSearchRow[]
  periods: NoePeriod[]
}

/**
 * A Geschäftszahl as the register writes it: „Ltg.-1108/XX-2026" and, for
 * the first motions of the XX. GP, by Ausschuss „Ltg.-262/A-3/22-2023",
 * „Ltg.-14/A-2-2023".
 */
export const NOE_ANTRAG_NUMBER_RE = /^Ltg\.-\d+\/[A-Z0-9][A-Z0-9/-]*-\d{4}$/

const NO_RESULT = 'Zu Ihrer Anfrage wurden leider keine Ergebnisse gefunden.'

/** One page of the search → its rows; the gate as the header says. */
export function parseNoeSearchPage(html: string): NoeSearchPage {
  if (!/<h1>Verhandlungsgegenstände<\/h1>/.test(html) || !html.includes('id="suchergebnis"')) {
    throw new LandSourceError('noe', 'Suche der Verhandlungsgegenstände fehlt')
  }
  const periods = parseNoePeriods(html)
  const info = /<div class="searchinfo"[^>]*>\s*<span>([\s\S]*?)<\/span>/.exec(html)?.[1]
  // „von 258,&ensp;Seite 1": `decodeEntities` does not know `&ensp;`.
  const infoText = info ? text(info.replace(/&ensp;/g, ' ')) : ''
  if (infoText === NO_RESULT) {
    if (html.includes('class="result col')) throw new LandEntryError('noe', 'Treffer trotz „keine Ergebnisse"')
    return { total: 0, page: 1, pages: 1, rows: [], periods }
  }
  const head = /^Gegenstände (\d+)–(\d+) von (\d+), Seite (\d+) von (\d+)$/.exec(infoText)
  if (!head) throw new LandSourceError('noe', `Kopf der Trefferliste nicht erkannt: ${infoText.slice(0, 80)}`)
  const [first, last, total, page, pages] = head.slice(1).map(Number) as [number, number, number, number, number]

  const rows: NoeSearchRow[] = []
  const blocks = html.split(/<div class="result col[^"]*"/).slice(1)
  for (const raw of blocks) {
    const block = raw.split('<nav class="pagination')[0]!
    const path = /^\s*data-document-url="(\/gegenstaende\/([IVXL]+)\/(\2-\d+))"/.exec(block)
    const title = /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(block)?.[1]
    const number = /<span title="Geschäftszahl">[\s\S]*?<\/span>([^<]+)<\/span>/.exec(block)?.[1]?.trim()
    const kuerzel = /<span title="Kürzel: ([^"]+)">/.exec(block)?.[1]
    const period = /<span aria-label="\d+\. Gesetzgebungsperiode"[^>]*>([IVXL]+\. GP)<\/span>/.exec(block)?.[1]
    if (!path || !title || !number || !period || kuerzel !== 'IA' || !NOE_ANTRAG_NUMBER_RE.test(number)) {
      throw new LandEntryError('noe', `Treffer nicht lesbar: ${text(block).slice(0, 80)}`)
    }
    rows.push({
      path: path[1]!,
      key: path[3]!,
      title: text(title),
      number,
      period,
      lawDraft: /<span>Gesetzesentwurf<\/span>/.test(block),
      closed: /<span title="Status: Abgeschlossen">/.test(block),
    })
  }
  if (rows.length !== last - first + 1) {
    throw new LandEntryError('noe', `${rows.length} Treffer gelesen, der Kopf nennt ${last - first + 1}`)
  }
  return { total, page, pages, rows, periods }
}

/** One step of a motion's „Historie". */
export interface NoeStep {
  /** ISO; '' where the step carries no date. */
  date: string
  /** „Einbringung", „Zuweisung an Bau-Ausschuss", „Behandlung und Beschluss". */
  heading: string
  /** The session the step links, ISO day of `/sitzungen/XX/2025-09-25`; '' where none. */
  sessionDate: string
  /** „erledigt durch" and like lines in the step's body. */
  note: string
  /** The Geschäftszahlen of the items the step lists („Ltg.-589-1/XX-2024"). */
  items: string[]
  /** The step's documents: label as linked („Gesetzesentwurf") → absolute URL. */
  assets: { label: string; url: string }[]
  /** „LGBl. Nr. 104/2025" with the day of its RIS address, where the step names one. */
  lgbl: { number: number; year: number; date: string } | null
}

export interface NoeMotionPage {
  title: string
  number: string
  status: string
  purl: string | null
  steps: NoeStep[]
}

function absolute(href: string): string {
  return new URL(decodeEntities(href), NOE_LANDTAG_ORIGIN).toString()
}

function parseStep(li: string): NoeStep {
  const date = /<time datetime="(\d{4}-\d{2}-\d{2})">/.exec(li.split('processsteps__timeline__body')[0]!)?.[1] ?? ''
  const heading = text(/<span class="h3 my-0">([\s\S]*?)<\/span>/.exec(li)?.[1] ?? '')
  const sessionDate = /href="\/sitzungen\/[IVXL]+\/(\d{4}-\d{2}-\d{2})"/.exec(li)?.[1] ?? ''
  const note = text(/<div class="ce-bodytext">([\s\S]*?)<\/div>/.exec(li)?.[1] ?? '')
  const items = [...li.matchAll(/<li class="my-1">[\s\S]*?<span>(Ltg\.-[^<]+)<\/span><\/a>/g)].map((m) => m[1]!.trim())
  const assetsBlock = /<div class="assets">([\s\S]*?)<\/div>/.exec(li)?.[1] ?? ''
  const assets = [...assetsBlock.matchAll(/<a href="([^"]+)"[^>]*>[\s\S]*?<span aria-hidden="true">([^<]+)<\/span><\/a>/g)].map((m) => ({
    label: decodeEntities(m[2]!).trim(),
    url: absolute(m[1]!),
  }))
  // „LGBl. Nr. 104/2025", linked to RIS's `/eli/lgbl/NI/2025/104/20251229`: the day is the address's.
  const lg = /LGBl\. Nr\. (\d+)\/(\d{4})/.exec(li)
  const eli = /\/eli\/lgbl\/NI\/\d{4}\/\d+\/(\d{4})(\d{2})(\d{2})"/.exec(li)
  const lgbl = lg ? { number: Number(lg[1]), year: Number(lg[2]), date: eli ? `${eli[1]}-${eli[2]}-${eli[3]}` : '' } : null
  return { date, heading, sessionDate, note, items, assets, lgbl }
}

/**
 * A motion's page → its number, status, PURL and steps. `LandSourceError`
 * where the page is not a Gegenstand of the register at all (a
 * maintenance page), `LandEntryError` where it is and cannot be read.
 */
export function parseNoeMotionPage(html: string): NoeMotionPage {
  if (!/<strong>Geschäftszahl: <\/strong>/.test(html) || !/<h2>Historie<\/h2>/.test(html)) {
    throw new LandSourceError('noe', 'Seite eines Verhandlungsgegenstands erwartet')
  }
  const title = text(/<h1 class="h2 businesscase">([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '')
  const number = /<strong>Geschäftszahl: <\/strong><span>([^<]+)<\/span>/.exec(html)?.[1]?.trim() ?? ''
  const status = text(/<strong>Status: <\/strong><span>([^<]*)<\/span>/.exec(html)?.[1] ?? '')
  const purl = /href="(https:\/\/noe-landtag\.gv\.at\/gegenstaende\/uuid\/[0-9a-f-]{36})"/.exec(html)?.[1] ?? null
  const timeline = /<ul class="processsteps__timeline">([\s\S]*?)<\/main>/.exec(html)?.[1] ?? ''
  const steps = timeline.split(/<li class="processstep\b/).slice(1).map(parseStep)
  if (!title || !number || !status || !steps.length || steps.some((s) => !s.heading)) {
    throw new LandEntryError('noe', `Gegenstand nicht lesbar: ${number || title || '(ohne Zahl)'}`)
  }
  return { title, number, status, purl, steps }
}

/** The state a motion's history proves, the register's words for it, and the day. */
export function noeStateOf(page: Pick<NoeMotionPage, 'status' | 'steps'>): { state: LandAntragState; stateLabel: string; stateDate: string } {
  const { steps } = page
  const promulgated = steps.find((s) => s.lgbl)
  if (promulgated) {
    return {
      state: 'promulgated',
      stateLabel: `Kundmachung in LGBl. Nr. ${promulgated.lgbl!.number}/${promulgated.lgbl!.year}`,
      stateDate: promulgated.lgbl!.date || promulgated.date,
    }
  }
  const plenary = steps.find((s) => s.heading === 'Behandlung und Beschluss')
  if (plenary) {
    const passed = plenary.assets.some((a) => a.label === 'Gesetzesbeschluss')
    // Without the Gesetzesbeschluss the page does not say what was decided (file header).
    return { state: passed ? 'decided' : 'unknown', stateLabel: plenary.heading, stateDate: plenary.date || plenary.sessionDate }
  }
  const settled = steps.find((s) => /^erledigt durch\b/.test(s.note))
  if (settled) {
    return { state: 'ended', stateLabel: [settled.note, ...settled.items].join(' '), stateDate: settled.date || settled.sessionDate }
  }
  if (page.status !== 'Offen') {
    // Closed without a step the reader knows: the register's status, not a guess.
    return { state: 'unknown', stateLabel: page.status, stateDate: '' }
  }
  const last = [...steps].reverse().find((s) => /^(?:Behandlung im Ausschuss|Zuweisung an|Einbringung)\b/.test(s.heading))
  if (!last) return { state: 'unknown', stateLabel: steps.at(-1)!.heading, stateDate: steps.at(-1)!.date }
  // „Behandlung im Ausschuss" is the committee's sitting, no report: the
  // register names no report step, so the motion is open (`committee`
  // claims the report, `LandAntragState`).
  return {
    state: 'open',
    stateLabel: last.heading,
    stateDate: last.date || last.sessionDate,
  }
}

/** The committee as the history names it: „Zuweisung an Bau-Ausschuss" → „Bau-Ausschuss". */
export function noeCommitteeOf(steps: readonly NoeStep[]): string | null {
  for (const s of steps) {
    const m = /^Zuweisung an (.+)$/.exec(s.heading) ?? /^Behandlung im Ausschuss (.+)$/.exec(s.heading)
    if (m) return m[1]!.trim()
  }
  return null
}

/** A row of the list and its page → the motion. */
export function noeAntragOf(row: NoeSearchRow, page: NoeMotionPage): LandAntragRead {
  if (page.number !== row.number) {
    throw new LandEntryError('noe', `Seite ${row.path} nennt ${page.number}, die Liste ${row.number}`)
  }
  const filed = page.steps.find((s) => s.heading === 'Einbringung')
  const filedDocs = filed?.assets ?? []
  const decided = page.steps.find((s) => s.heading === 'Behandlung und Beschluss')
  const lgbl = page.steps.find((s) => s.lgbl)?.lgbl ?? null
  return {
    land: 'noe',
    id: antragIdOf(row.key),
    number: row.number,
    period: row.period,
    title: page.title,
    date: filed?.date ?? '',
    clubs: null,
    ...noeStateOf(page),
    committee: noeCommitteeOf(page.steps),
    url: page.purl ?? `${NOE_LANDTAG_ORIGIN}${row.path}`,
    lgbl: lgbl ? { number: lgbl.number, year: lgbl.year } : null,
    textUrl: (filedDocs.find((a) => a.label === 'Gesetzesentwurf') ?? filedDocs.find((a) => a.label === 'Antrag'))?.url ?? null,
    decidedTextUrl: decided?.assets.find((a) => a.label === 'Gesetzesbeschluss')?.url ?? null,
  }
}

/** Every row of one period's search, page by page; the total must hold across the pages. */
async function readPeriodRows(fetch: AntragFetch, gp: number, first?: NoeSearchPage): Promise<NoeSearchRow[]> {
  const head = first ?? parseNoeSearchPage(await fetch.text(noeIaSearchUrl(gp)))
  const rows = [...head.rows]
  for (let p = 2; p <= head.pages; p++) {
    const page = parseNoeSearchPage(await fetch.text(noeIaSearchUrl(gp, p)))
    if (page.total !== head.total || page.page !== p) {
      throw new LandSourceError('noe', `Trefferliste der ${gp}. GP änderte sich beim Lesen`)
    }
    rows.push(...page.rows)
  }
  const keys = new Set(rows.map((r) => r.key))
  if (keys.size !== head.total || rows.length !== head.total) {
    throw new LandEntryError('noe', `${keys.size} Anträge der ${gp}. GP gelesen, die Liste nennt ${head.total}`)
  }
  return rows
}

export const noeAntragReader: LandAntragReader = {
  land: 'noe',
  async read(fetch, span) {
    const start = parseNoeSearchPage(await fetch.text(noeIaSearchUrl(NOE_LATEST_KNOWN_GP)))
    if (!start.periods.some((p) => p.gp === NOE_LATEST_KNOWN_GP)) {
      throw new LandSourceError('noe', 'Auswahl der Gesetzgebungsperioden fehlt')
    }
    const out: LandAntragRead[] = []
    for (const period of noePeriodsOverlapping(start.periods, span)) {
      const rows = await readPeriodRows(fetch, period.gp, period.gp === NOE_LATEST_KNOWN_GP ? start : undefined)
      for (const row of rows.filter((r) => r.lawDraft)) {
        out.push(noeAntragOf(row, parseNoeMotionPage(await fetch.text(`${NOE_LANDTAG_ORIGIN}${row.path}`))))
      }
    }
    return out
  },
  // RIS names no route for Niederösterreich (`routeOf` returns null): a law
  // reaches its motion only through the `lgbl` the history names.
  idOfRoute() {
    return null
  },
}
