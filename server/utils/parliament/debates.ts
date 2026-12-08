/**
 * The debates in plenary of one item, read from its Verlauf (08.12.2026,
 * `docs/research/debatte-um-entwuerfe.md` §5.2, decision B2).
 *
 * WHERE. A stage „Wortmeldungen in der Debatte" carries the speakers' table
 * (`reden`, rendertype „table"), in the phases „Plenarberatungen NR",
 * „Plenarberatungen BR" and „Erste Lesung NR". Each row is
 * `[nameCell, Wortmeldungsart, protocolRefs[], video]`; the head reads
 * „Name und Klub" in the Nationalrat and „Name und Fraktion" in the
 * Bundesrat, whose cells add the Land („(V/W)"). A phase can hold several
 * tables: a Vorlage debated in two sittings (193 d.B. XXVII), the budget
 * debated by Untergliederung (495 d.B. XXVIII, sixteen tables in one
 * sitting). Every table's references name one sitting (2,770 of 2,770 in
 * the caches, 08.12.2026). Measured over 5,320 cached records of every kind
 * on 08.12.2026: 38,922 rows, all four cells long; Wortmeldungsart „Pro"
 * 24,667, „Contra" 10,329, „Regierungsbank" 1,698, „Wortmeldung" 1,143,
 * „tatsächliche Berichtigung" 1,017, „Regierungsbank Staatssektretär" 41
 * (sic), „Antragsteller" 17, „Erwiderung auf eine tatsächliche
 * Berichtigung" 6, „Regierungsbank ressortfremd" 2, empty 2. A table in
 * „Ausschussberatungen NR" (2, both Anliegen) is no plenary debate and is
 * not read.
 *
 * Where the Bundesrat's phase has no table, its stage „N. Sitzung: Debatte"
 * may still list the debate's protocol pages (`fsth`, 1 of 720 phases):
 * those pages stand alone, and nothing is said about speakers.
 *
 * NAMES — THE GATE. A speaker is named for their own act (`docs/decisions/
 * legal.md`, „A holder of public office is named …"), and only where the
 * cell is exactly one link to a member's page at Parliament
 * (`<a href="/person/<n>">…</a>`, every one of the 38,922 cells). Any other
 * cell gives no name; its club, if the text ends in one, is still read.
 * The same gate reduces the Anliegen's cached record (`reduceSpeechTable`),
 * so the cache holds no name the page could not show. Nothing is counted
 * per person or per Klub here or anywhere downstream.
 *
 * PURE MODULE — only relative imports, so vitest and the corpus scripts run
 * the reading the endpoint runs.
 */
import type { DebateSpeech, DebateStep, ParliamentDebate, ParliamentStep, ProtocolPage } from '../../../shared/types'
import { parliamentPathname } from '../../../shared/utils/safeExternalUrl'
import { parseGermanDate } from './dates'
import { absolutizeUrl, stripHtmlToText } from './htmlText'

/** A protocol reference beside a speech or a stage (`fsth[]`). */
export interface RawProtocolRef {
  gp_code?: string | null
  sitzung_id?: number | string | null
  fund_von?: number | string | null
  fund_bis?: number | string | null
  url?: string | null
  title?: string | null
}

/** The speakers' table of a stage. */
export interface RawSpeechTable {
  rendertype?: string | null
  data?: {
    header?: unknown[] | null
    rows?: unknown[][] | null
  } | null
}

/** A stage as far as the debates read it. */
export interface RawDebateStage {
  date?: string | null
  text?: string | null
  reden?: RawSpeechTable | null
  fsth?: RawProtocolRef[] | null
}

/** A phase as far as the debates and the Parlamentskorrespondenz read it. */
export interface RawDebatePhase {
  name?: string | null
  stages?: RawDebateStage[] | null
}

/**
 * The Verlauf's phases by their name → the step. „Einbringung NR" opens an
 * Antrag's record where a Vorlage's says „Einlangen NR". Counted on
 * 08.12.2026 over the caches: these eight names, nothing else.
 */
export const PHASE_STEP: Readonly<Record<string, ParliamentStep>> = {
  'Einlangen NR': 'einlangen-nr',
  'Einbringung NR': 'einlangen-nr',
  'Erste Lesung NR': 'erste-lesung-nr',
  'Ausschussberatungen NR': 'ausschuss-nr',
  'Plenarberatungen NR': 'plenum-nr',
  'Einlangen BR': 'einlangen-br',
  'Ausschussberatungen BR': 'ausschuss-br',
  'Plenarberatungen BR': 'plenum-br',
}

/** The steps whose tables are debates in plenary. */
const DEBATE_STEPS: ReadonlySet<ParliamentStep> = new Set<DebateStep>(['erste-lesung-nr', 'plenum-nr', 'plenum-br'])

/** The step a phase stands for, or null for a phase of another name. */
export function stepOfPhase(name: string | null | undefined): ParliamentStep | null {
  return PHASE_STEP[(name ?? '').trim()] ?? null
}

/** „127. Sitzung: Debatte", „127. Sitzung des Nationalrates: Debatte" — the stage that lists a debate's protocol pages. */
const DEBATE_STAGE = /^\d+\.\s*Sitzung\b[^:]*:\s*Debatte$/

/** Whether a stage's text names a debate whose protocol pages it lists. */
export function isDebateStageText(text: string | null | undefined): boolean {
  return DEBATE_STAGE.test(stripHtmlToText(text ?? ''))
}

/** A member's page, the cell's whole content: `<a href="/person/5632" target="_blank">Name (V)</a>`. */
const MEMBER_CELL = /^\s*<a\s+href="(\/person\/\d+)"(?:\s+target="_blank")?\s*>([\s\S]*?)<\/a>\s*$/
/** The club, or club and Land, in brackets at the end: „(V)", „(V/W)", „(F/St)". */
const CLUB_SUFFIX = /\s*\(([A-Za-z]{1,4})(?:\/([A-Za-z]{1,3}))?\)\s*$/

/**
 * A cell's text: tags gone, `<sup>` joined to its word („Mag.<sup>a</sup>"
 * → „Mag.a", as the name is written), entities decoded.
 */
function cellText(html: string): string {
  return stripHtmlToText(html.replace(/<sup>([\s\S]*?)<\/sup>/gi, '$1'))
}

/** An absolute link on Parliament's site whose path starts with `prefix`, else null. */
function parliamentLink(path: unknown, prefix: RegExp): string | null {
  if (typeof path !== 'string') return null
  const url = absolutizeUrl(path)
  const pathname = parliamentPathname(url)
  return url && pathname && prefix.test(pathname) ? url : null
}

const PROTOCOL_PATH = /^\/dokument\/[^/]+\/(?:NRSITZ|BRSITZ)\/\d+\//
const VIDEO_PATH = /^\/aktuelles\/mediathek\//
const PERSON_PATH = /^\/person\/\d+$/

function intOf(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN
  return Number.isInteger(n) && n > 0 ? n : null
}

/** The protocol references → the pages linked; a reference without a link on Parliament's protocol path goes. */
export function protocolPagesOf(refs: unknown): ProtocolPage[] {
  if (!Array.isArray(refs)) return []
  const pages: ProtocolPage[] = []
  for (const ref of refs as RawProtocolRef[]) {
    const url = parliamentLink(ref?.url, PROTOCOL_PATH)
    if (url) pages.push({ page: intOf(ref?.fund_von), url })
  }
  return pages
}

/** The sitting the references name — the first that names one. */
function sittingOf(refs: readonly unknown[]): number | null {
  for (const ref of refs as RawProtocolRef[]) {
    const n = intOf(ref?.sitzung_id)
    if (n) return n
  }
  return null
}

/**
 * The name cell → who spoke, by the gate in the header: a name only from a
 * cell that is exactly one link to a member's page. The club (and the
 * Bundesrat's Land) are read off the end of the text either way.
 */
export function speakerOf(cell: unknown): Pick<DebateSpeech, 'name' | 'personUrl' | 'club' | 'land'> {
  const html = typeof cell === 'string' ? cell : ''
  const member = MEMBER_CELL.exec(html)
  const text = cellText(member ? member[2]! : html)
  const suffix = CLUB_SUFFIX.exec(text)
  const club = suffix?.[1] ?? null
  const land = suffix?.[2] ?? null
  if (!member) return { name: null, personUrl: null, club, land }
  const personUrl = parliamentLink(member[1], PERSON_PATH)
  const name = (suffix ? text.slice(0, suffix.index) : text).trim()
  // A link that does not hold, or a cell with no name in it: nobody is named.
  if (!personUrl || !name) return { name: null, personUrl: null, club, land }
  return { name, personUrl, club, land }
}

/** One row of the table → a speech; a row that is no array is no speech. */
export function speechOf(row: unknown): DebateSpeech | null {
  if (!Array.isArray(row)) return null
  const [cell, kind, refs, video] = row as [unknown, unknown, unknown, unknown]
  const kindText = typeof kind === 'string' ? cellText(kind) : ''
  return {
    ...speakerOf(cell),
    kind: kindText || null,
    protocol: protocolPagesOf(refs),
    videoUrl: parliamentLink((video as { url?: unknown } | null)?.url, VIDEO_PATH),
  }
}

function rowsOf(table: RawSpeechTable | null | undefined): unknown[][] {
  const rows = table?.data?.rows
  return Array.isArray(rows) ? rows : []
}

/**
 * Every debate in plenary of the record, in the Verlauf's order: one per
 * speakers' table, and, in a phase without a table, one per stage
 * „N. Sitzung: Debatte" that lists protocol pages.
 */
export function readDebates(phases: readonly RawDebatePhase[] | null | undefined): ParliamentDebate[] {
  if (!Array.isArray(phases)) return []
  const debates: ParliamentDebate[] = []
  for (const phase of phases) {
    const step = stepOfPhase(phase?.name)
    if (!step || !DEBATE_STEPS.has(step)) continue
    const stages: RawDebateStage[] = Array.isArray(phase?.stages) ? phase.stages : []
    const hasTable = stages.some((s) => rowsOf(s?.reden).length > 0)
    // The agenda the last „Auf der Tagesordnung" stage before a debate links.
    let agendaLinks: ReturnType<typeof agendaLinksOf> = []
    for (const stage of stages) {
      const links = agendaLinksOf(stage?.text)
      if (links.length) agendaLinks = links
      if (hasTable) {
        const rows = rowsOf(stage?.reden)
        if (!rows.length) continue
        const speeches = rows.map(speechOf).filter((s): s is DebateSpeech => s !== null)
        const refs = rows.flatMap((r) => (Array.isArray(r) && Array.isArray(r[2]) ? r[2] : []))
        const sitting = sittingOf(refs)
        debates.push({ step: step as DebateStep, date: parseGermanDate(stage.date), sitting, speeches, protocol: [], agenda: agendaOf(agendaLinks, sitting) })
        continue
      }
      if (!isDebateStageText(stage?.text)) continue
      const protocol = protocolPagesOf(stage.fsth)
      if (!protocol.length) continue
      const sitting = sittingOf(Array.isArray(stage.fsth) ? stage.fsth : [])
      debates.push({
        step: step as DebateStep,
        date: parseGermanDate(stage.date),
        sitting,
        speeches: [],
        protocol,
        agenda: agendaOf(agendaLinks, sitting),
      })
    }
  }
  return debates
}

/** The agenda document and the sitting's page a stage links, each with its sitting. */
const AGENDA_PATH = /^\/dokument\/[^/]+\/(?:NRSITZ|BRSITZ)\/(\d+)\/TO_[^/]*\.html$/
const SITTING_PATH = /^\/gegenstand\/[^/]+\/(?:NRSITZ|BRSITZ)\/(\d+)$/
const HREF = /<a\b[^>]*href\s*=\s*"([^"]*)"/gi

function agendaLinksOf(text: string | null | undefined): { url: string; kind: 'tagesordnung' | 'sitzung'; sitting: number }[] {
  if (!text || !/Tagesordnung/.test(text)) return []
  const out: { url: string; kind: 'tagesordnung' | 'sitzung'; sitting: number }[] = []
  for (const m of text.matchAll(HREF)) {
    const url = absolutizeUrl(m[1] ?? '')
    const path = parliamentPathname(url)
    if (!url || !path) continue
    const agenda = AGENDA_PATH.exec(path)
    const sitting = SITTING_PATH.exec(path)
    if (agenda) out.push({ url, kind: 'tagesordnung', sitting: Number(agenda[1]) })
    else if (sitting) out.push({ url, kind: 'sitzung', sitting: Number(sitting[1]) })
  }
  return out
}

/** The agenda of the debate's own sitting: the document before the sitting's page; null for another sitting. */
function agendaOf(links: ReturnType<typeof agendaLinksOf>, sitting: number | null): ParliamentDebate['agenda'] {
  const own = links.filter((l) => sitting !== null && l.sitting === sitting)
  const pick = own.find((l) => l.kind === 'tagesordnung') ?? own[0]
  return pick ? { url: pick.url, kind: pick.kind } : null
}

/**
 * A speakers' table as a cache may keep it (the Anliegen's reduced record,
 * `reduceAnliegenContent`): the same raw shape, so `readDebates` reads it
 * as it reads Parliament's, but every name cell rebuilt from what
 * `speakerOf` lets through — a member's link and name with the club, or the
 * club alone, or nothing — and every reference cut to the fields read.
 */
export function reduceSpeechTable(table: RawSpeechTable | null | undefined): RawSpeechTable | null {
  const rows = rowsOf(table)
  if (!rows.length) return null
  return {
    rendertype: 'table',
    data: {
      rows: rows.map((row) => {
        const speech = speechOf(row)
        if (!speech) return []
        const tag = speech.club ? ` (${speech.club}${speech.land ? `/${speech.land}` : ''})` : ''
        const path = speech.personUrl ? sitePathOf(speech.personUrl) : null
        const cell = speech.name && path ? `<a href="${path}">${escapeHtml(speech.name)}${tag}</a>` : tag.trim()
        return [
          cell,
          speech.kind ?? '',
          reduceProtocolRefs((row as unknown[])[2]),
          speech.videoUrl ? { url: sitePathOf(speech.videoUrl) } : null,
        ]
      }),
    },
  }
}

/** Protocol references cut to what `protocolPagesOf` and the sitting read. */
export function reduceProtocolRefs(refs: unknown): RawProtocolRef[] {
  if (!Array.isArray(refs)) return []
  return (refs as RawProtocolRef[])
    .filter((r) => parliamentLink(r?.url, PROTOCOL_PATH))
    .map((r) => ({ sitzung_id: r.sitzung_id ?? null, fund_von: r.fund_von ?? null, url: sitePathOf(absolutizeUrl(String(r.url))) }))
}

/** A link on Parliament's site as the record writes it: path, query and anchor, without the host. */
function sitePathOf(url: string | null): string | null {
  if (!url || !parliamentPathname(url)) return null
  const u = new URL(url)
  return `${u.pathname}${u.search}${u.hash}`
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
