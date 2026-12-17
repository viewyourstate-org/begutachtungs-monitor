/**
 * What became of a Steiermark draft in the Landtag (17.12.2026): its
 * Regierungsvorlage, the Landtag's Beschluss on it and the
 * Landesgesetzblatt that Beschluss dates — read through PALLAST's REST
 * interface, as the draft is (`steiermark.ts`).
 *
 * NO DOCUMENT NAMES THE OTHER. The Begutachtung's answer names no Vorlage
 * („EZ/OZ: n/v" on its page), the Vorlage no Begutachtung. What ties them
 * is the Geschäftszahl: the Landesregierung files the Begutachtung and the
 * Vorlage in one Akt, the Vorlage as a later Stück — the Seveso draft
 * `ABT03VD-413465/2024-7` became EZ 363/1 `ABT03VD-413465/2024-11`, the
 * StKBBG/StKBFG-Novelle 2026 `ABT03VD-1957/2012-109` EZ 1409/1
 * `ABT03VD-1957/2012-113` (read by hand, 16.12.2026). A Vorlage's
 * Geschäftszahl can list several Akten, „ABT13-1382/2016-19;
 * ABT13-12.00-32/2004-598", one of them now and then without a Stück
 * (`stmkAkten`); and one Akt holds a law's Novellen for years
 * (ABT04-6767/2014: Vorlagen of Stück 104, 120 and 126).
 *
 * THE MATCH RULE (`stmkVorlageOf`, 17.12.2026, rule 3, on the full read of
 * the three periods the same day). Two routes, each on its own:
 *  - BY TITLE: the first law Vorlage filed after the Begutachtung began,
 *    within 365 days, whose title equals the draft's once both are
 *    normalised (`stmkTitleKey`). Two filed the same day: no answer.
 *  - BY AKT: a Vorlage one of whose Akten is the draft's, filed after the
 *    Begutachtung began, its title not foreign (`stmkTitleCheck`), and no
 *    other Begutachtung of that Akt begun between the two. Ordered by day,
 *    not by Stück: the Stück does not follow time (ABT04-6767/2014-134 of
 *    09.10.2017 → Vorlage -126 of 25.10.2017). Sibling Begutachtungen of
 *    one Akt begun together (ABT06-530/2020-23 and -31, KBBG and KBFG) do
 *    not block each other: a Vorlage goes to the one whose title grades
 *    better, and to neither where they grade alike. Of what is left, the
 *    earliest.
 * The same Vorlage from both, or a Vorlage from one route alone: found
 * (`route`). Two different Vorlagen: none is taken, the page names both
 * EZ (`chainGap`). Neither: the page says the monitor found none, never
 * that there is none.
 * WHY TWO ROUTES. The Akt alone missed much and was once wrong: the
 * Verfassungsdienst often runs the Begutachtung under its own Akt and the
 * department files the Vorlage under another (Leichenbestattung
 * ABT03VD-7413/2012-23 → EZ 3379/1 ABT08-75344/2018-71); a draft's
 * Geschäftszahl carries typos („ABT10-44177/201-87"); and an Akt's later
 * Vorlage took a draft whose own Vorlage stood under another Akt
 * (Fleischuntersuchungsgebührengesetz ABT03VD-113394/2017-19 of 2018 →
 * EZ 2253/1 of 2022, its own EZ 2685/1 of 2018 filed under
 * ABT08-43943/2017-90). The title alone, exactly equal and first after
 * the start, chose the Akt's Vorlage 118 of 119 times where both could
 * answer; the one other time it was right and the Akt wrong. Where they
 * disagree, nothing is decided.
 *
 * THE BESCHLUSS is the Landtag's document of the type BESCHLUSS under the
 * Vorlage's Einlagezahl (EZ 1409: Vorlage 1409/1, Bericht 1409/3,
 * Landtagsbeschluss Nr. 477 as 1409/6), held to the Vorlage's title by the
 * same check — an EZ also holds the Entschließungsanträge moved on it.
 * Two equally good, and none is taken. It carries the Gesetzestext the
 * Landtag passed, a Word document like the Vorlage's: the page holds the
 * Vorlage against it (`LAND_PLENUM_TEXT.stmk`, „Plenarfassung"), and the
 * Landesgesetzblatt is the one dated by its day (`lgblOfBeschluss`).
 *
 * WHAT IS READ (`stmkLandtagIndexOf`): every period's search for
 * Begutachtungen and for Vorlagen, whole, the answer of every Begutachtung
 * (its Geschäftszahl) and of every Vorlage whose title names a law
 * (`isLawVorlageRow`) — the rule needs every Begutachtung of an Akt, and
 * the rows carry no Geschäftszahl. Once: about 500 requests at PALLAST's
 * pace, kept on disk (`stmkPastStore.ts`), read in the background
 * (`sources.ts`), never inside a page's request. The Beschluss is read
 * when a draft's page asks for it.
 *
 * Pure: no Nitro, so the tests and scripts run it.
 */
import type { LandConsultation, LandLandtag, LandProcedureStep, LandStage } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'
import { LandSourceError } from './gate'
import { landDate } from './draftKind'
import { lgblWords, type LgblEntry } from './lgblSearch'
import { documentLink } from './session'
import { stmkDraftUrl, type StmkPeriod } from './steiermark'

/** The types of Landtag document the chain reads: the Begutachtungen too, for their Geschäftszahlen. */
export type StmkLandtagType = 'REGIERUNGSVORLAGE' | 'BESCHLUSS' | 'BEGUTACHTUNGSVERFAHREN'

/** The search's body for a period's documents of one type: whole, unpaged, as the Begutachtungen' (`STMK_SEARCH_BODY`). */
export function stmkLandtagSearchBody(type: StmkLandtagType): Record<string, unknown> {
  return { type, sortField: 'TS_SUBMIT', sortReverse: true }
}

/** A Landtag document's row in the search: no Geschäftszahl, no date. */
export interface StmkLandtagRow {
  ref: string
  ez: number | null
  oz: number | null
  title: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

const typeOf = (v: Record<string, unknown>): unknown => (isRecord(v.type) ? v.type.value : undefined)
const clean = (s: string): string => s.replace(/\s+/g, ' ').trim()
const intOf = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null)

/**
 * A period's search for one type → its rows. The gate, as the
 * Begutachtungen' (`stmkRowsOf`): every row of the type asked, with a
 * UUID, none twice, and at least one — a Landtag period without a single
 * Vorlage or Beschluss is no answer.
 */
export function stmkLandtagRowsOf(json: unknown, type: StmkLandtagType, period: StmkPeriod): StmkLandtagRow[] {
  if (!Array.isArray(json)) throw new LandSourceError('stmk', `${period.gp}: Suche nach ${type} antwortet ohne Liste`)
  const rows = json.map((row) => {
    if (!isRecord(row) || typeOf(row) !== type) throw new LandSourceError('stmk', `${period.gp}: Suche nach ${type} liefert anderes`)
    const ref = typeof row.uuid === 'string' ? row.uuid : ''
    if (!UUID_RE.test(ref)) throw new LandSourceError('stmk', `${period.gp}: ${type} ohne UUID`)
    return { ref, ez: intOf(row.ez), oz: intOf(row.oz), title: typeof row.subject === 'string' ? clean(row.subject) : '' }
  })
  if (!rows.length) throw new LandSourceError('stmk', `${period.gp}: Suche ohne ${type}`)
  if (new Set(rows.map((r) => r.ref)).size !== rows.length) throw new LandSourceError('stmk', `${period.gp}: ${type} doppelt in der Suche`)
  return rows
}

/** „ABT03VD-1957/2012-113" → the Akt and its Stück; null where it is not of that form. */
export function stmkGz(gz: string | null | undefined): { akt: string; stueck: number } | null {
  const m = /^\s*(\S.*?\/\d{4})-(\d{1,4})\s*$/.exec(gz ?? '')
  return m ? { akt: m[1]!, stueck: Number(m[2]) } : null
}

/**
 * Every Akt a Geschäftszahl names: „ABT03VD-304114/2021-12;
 * ABT04-1654/2014-1297; … ABT07-632756/2022; …" → each Akt with its
 * Stück. An entry without a Stück („ABT07-632756/2022") matches no draft
 * and is left out.
 */
export function stmkAkten(gz: string | null | undefined): { akt: string; stueck: number }[] {
  return (gz ?? '').split(/\s*;\s*/).flatMap((entry) => {
    const one = stmkGz(entry)
    return one ? [one] : []
  })
}

/**
 * A title's distinctive words, the draft's read as the law's: „Entwurf
 * eines Gesetzes, mit dem …" → „Gesetz, mit dem …" (a misspelt
 * „Enwurf" too: the XVIII. period has one), then `lgblWords`.
 */
export function stmkTitleWords(title: string): Set<string> {
  const law = title
    .replace(/^\s*\p{L}*wurf\s+eine[rs]?\s+/iu, '')
    .replace(/^(\p{L}*gesetz)es\b/iu, '$1')
    // „Jagdgesetz1986", „StBOG-Novelle2021", „StBpG2022": a year glued to its word.
    .replace(/(\p{L})(\d)/gu, '$1 $2')
    .replace(/(\d)(\p{L})/gu, '$1 $2')
  return lgblWords(law)
}

/** The share of each title's words the other must hold to name the same law (`stmkTitleCheck`, `lgblOfBeschluss`). */
export const STMK_TITLE_SHARE = 0.8

/**
 * How a Vorlage's title stands to the draft's (`stmkVorlageOf`):
 * `gleich` — each holds `STMK_TITLE_SHARE` of the other's distinctive
 * words; `aehnlich` — they share at least one; `fremd` — none, or a title
 * without a distinctive word.
 */
export type StmkTitleCheck = 'gleich' | 'aehnlich' | 'fremd'

export function stmkTitleCheck(a: string, b: string): StmkTitleCheck {
  const wa = stmkTitleWords(a)
  const wb = stmkTitleWords(b)
  if (!wa.size || !wb.size) return 'fremd'
  let shared = 0
  for (const w of wa) if (wb.has(w)) shared++
  if (shared / wa.size >= STMK_TITLE_SHARE && shared / wb.size >= STMK_TITLE_SHARE) return 'gleich'
  return shared ? 'aehnlich' : 'fremd'
}

/** The Beilage that is the law text, in a Vorlage's or a Beschluss's answer. */
const LAW_TEXT_RE = /^Gesetzestext$/i

function labelOf(json: Record<string, unknown>, re: RegExp): string | null {
  const list = Array.isArray(json.attachments) ? json.attachments : []
  for (const a of list) {
    if (isRecord(a) && typeof a.label === 'string' && re.test(clean(a.label))) return clean(a.label)
  }
  return null
}
const lawTextLabel = (json: Record<string, unknown>) => labelOf(json, LAW_TEXT_RE)

/** „21.05.2026 12:44:08" → „2026-05-21". */
function dayOf(ts: unknown): string | null {
  return typeof ts === 'string' ? landDate(ts.split(' ')[0]!) : null
}

/** A Regierungsvorlage as the chain needs it — nothing of its answer that names a person. */
export interface StmkVorlage {
  ref: string
  /** The period's key (`StmkPeriod.key`): its page's address. */
  period: string
  ez: number | null
  oz: number | null
  gz: string | null
  /** The day it was filed in the Landtag. */
  submittedAt: string | null
  title: string
  /** The Beilage that holds its law text, by its label; null where it has none. */
  lawText: string | null
  /** The Beilage of its Erläuterungen („Erläuterungen", „Vorblatt und Erläuterungen"), by its label; null where it has none. */
  explanations: string | null
}

/** A Vorlage's answer (`GET …/documents/<uuid>`), held to answer for its own UUID. */
export function parseStmkVorlage(json: unknown, ref: string, period: StmkPeriod): StmkVorlage {
  if (!isRecord(json) || json.uuid !== ref || typeOf(json) !== 'REGIERUNGSVORLAGE') throw new LandSourceError('stmk', `keine Regierungsvorlage: ${ref}`)
  return {
    ref,
    period: period.key,
    ez: intOf(json.ez),
    oz: intOf(json.oz),
    gz: typeof json.gz === 'string' ? clean(json.gz) : null,
    submittedAt: dayOf(json.tsSubmit),
    title: typeof json.subject === 'string' ? clean(json.subject) : '',
    lawText: lawTextLabel(json),
    explanations: labelOf(json, /erläuterungen/i),
  }
}

/** A Landtagsbeschluss as the chain needs it. */
export interface StmkBeschluss {
  ref: string
  period: string
  ez: number | null
  oz: number | null
  /** The sitting's day, as the Beschluss heads itself; else the day it was filed. */
  date: string | null
  /** „477", of „Landtagsbeschluss Nr. 477". */
  number: string | null
  /** „20. Landtagssitzung". */
  sitting: string | null
  title: string
  lawText: string | null
}

/**
 * A Beschluss's answer. Its head stands in `attachmentProposal`, HTML:
 * „EZ/OZ 1409/6 · Landtagsbeschluss Nr. 477 · 20. Landtagssitzung, XIX.
 * Gesetzgebungsperiode, Dienstag, 07.07.2026". The vote stands there too;
 * it is not read (`landVoteGapDe`).
 */
export function parseStmkBeschluss(json: unknown, ref: string, period: StmkPeriod): StmkBeschluss {
  if (!isRecord(json) || json.uuid !== ref || typeOf(json) !== 'BESCHLUSS') throw new LandSourceError('stmk', `kein Beschluss: ${ref}`)
  const head = typeof json.attachmentProposal === 'string' ? clean(json.attachmentProposal.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')) : ''
  const sitting = /(\d{1,3}\.\s*Landtagssitzung)\b/.exec(head)
  const sittingDay = sitting ? /(\d{2}\.\d{2}\.\d{4})/.exec(head.slice(sitting.index))?.[1] : undefined
  return {
    ref,
    period: period.key,
    ez: intOf(json.ez),
    oz: intOf(json.oz),
    date: (sittingDay ? landDate(sittingDay) : null) ?? dayOf(json.tsSubmit),
    number: /Landtagsbeschluss\s+Nr\.\s*(\d+)/.exec(head)?.[1] ?? null,
    sitting: sitting ? sitting[1]!.replace(/\s+/g, ' ') : null,
    title: typeof json.subject === 'string' ? clean(json.subject) : '',
    lawText: lawTextLabel(json),
  }
}

/** A Begutachtung as the match needs it: its Geschäftszahl, its start and title. */
export interface StmkEntwurf {
  ref: string
  period: string
  gz: string | null
  startedAt: string | null
  title: string
}

/** A Begutachtung's answer (`GET …/documents/<uuid>`) → what the match reads of it. */
export function parseStmkEntwurf(json: unknown, ref: string, period: StmkPeriod): StmkEntwurf {
  if (!isRecord(json) || json.uuid !== ref || typeOf(json) !== 'BEGUTACHTUNGSVERFAHREN') throw new LandSourceError('stmk', `keine Begutachtung: ${ref}`)
  return {
    ref,
    period: period.key,
    gz: typeof json.gz === 'string' ? clean(json.gz) : null,
    startedAt: dayOf(json.tsSubmit),
    title: typeof json.subject === 'string' ? clean(json.subject) : '',
  }
}

/** A Vorlage row worth its answer: one whose title names a law (see the module's head). */
export function isLawVorlageRow(row: StmkLandtagRow): boolean {
  return /gesetz/i.test(row.title)
}

/** What the match reads, every period's (`stmkLandtagIndexOf`). */
export interface StmkLandtagIndex {
  entwuerfe: StmkEntwurf[]
  vorlagen: StmkVorlage[]
}

/** How the index is read: in production through the caches and the disk, in the harness through its own cache. A read that is not there yet throws. */
export interface StmkLandtagReads {
  rows: (period: StmkPeriod, type: StmkLandtagType) => Promise<StmkLandtagRow[]>
  entwurf: (period: StmkPeriod, ref: string) => Promise<StmkEntwurf>
  vorlage: (period: StmkPeriod, ref: string) => Promise<StmkVorlage>
}

/**
 * Every Begutachtung and every law's Vorlage of the periods, one read at a
 * time: at PALLAST's pace a second read in flight only waits, and a long
 * fill must leave room in the queue for a reader's page.
 */
export async function stmkLandtagIndexOf(
  reads: StmkLandtagReads,
  periods: readonly StmkPeriod[],
  /** The measurement only (`scripts/harness/stmkChain.ts`): a read it may leave out, counted in `missing`. Production leaves out nothing. */
  skip: (err: unknown) => boolean = () => false,
): Promise<StmkLandtagIndex & { missing: number }> {
  const entwuerfe: StmkEntwurf[] = []
  const vorlagen: StmkVorlage[] = []
  let missing = 0
  const each = async <T>(read: () => Promise<T>, into: T[]) => {
    try {
      into.push(await read())
    } catch (err) {
      if (!skip(err)) throw err
      missing++
    }
  }
  for (const period of periods) {
    const rows: Partial<Record<StmkLandtagType, StmkLandtagRow[]>> = {}
    for (const type of ['BEGUTACHTUNGSVERFAHREN', 'REGIERUNGSVORLAGE'] as const) {
      const got: StmkLandtagRow[][] = []
      await each(() => reads.rows(period, type), got)
      rows[type] = got[0] ?? []
    }
    for (const row of rows.BEGUTACHTUNGSVERFAHREN!) await each(() => reads.entwurf(period, row.ref), entwuerfe)
    for (const row of rows.REGIERUNGSVORLAGE!.filter(isLawVorlageRow)) await each(() => reads.vorlage(period, row.ref), vorlagen)
  }
  return { entwuerfe, vorlagen, missing }
}

/**
 * A title as the title route compares it (`stmkVorlageOf`): no „Entwurf
 * eine[rs]" lead (nor its misspelling „Enwurf"), the law's name out of the
 * genitive at the start („Gesetzes" → „Gesetz", „Landesgesetzes" →
 * „Landesgesetz"), a four-digit year glued to its word set apart
 * („Jagdgesetz1986"), lower case, every run of other signs one space.
 */
export function stmkTitleKey(title: string): string {
  return title
    .replace(/^\s*\p{L}*wurf\s+eine[rs]?\s+/iu, '')
    .replace(/^(\p{L}*gesetz)es\b/iu, '$1')
    .replace(/(\p{L})(\d{4})(?!\d)/gu, '$1 $2')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** How long after a Begutachtung began the title route looks for its Vorlage (measured lag: median 62 days, 90 % within 148). */
export const STMK_TITLE_ROUTE_DAYS = 365

/** Which route found a Vorlage (`stmkVorlageOf`). */
export type StmkMatchRoute = 'titel' | 'akt' | 'beide'

/** What the match found (`stmkVorlageOf`). */
export type StmkVorlageFind =
  | { state: 'gefunden'; vorlage: StmkVorlage; check: StmkTitleCheck; route: StmkMatchRoute }
  /** Each by its EZ/OZ, or its title. */
  | { state: 'mehrdeutig'; names: string[] }
  | { state: 'keine' }
  /** The draft carries no Geschäftszahl the Akt route reads, and the title route found nothing. */
  | { state: 'ohne-gz' }

type Draft = { ref: string; gz: string | null; startedAt: string | null; title: string }
/** One route's answer: a Vorlage, several equally good, or none. */
type RouteAnswer = StmkVorlage | StmkVorlage[] | null

const DAY = 24 * 60 * 60 * 1000
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY

/** The earliest of the Vorlagen by the day they were filed; several of that day are all returned. */
function earliest(vorlagen: readonly StmkVorlage[]): RouteAnswer {
  if (!vorlagen.length) return null
  const first = vorlagen.map((v) => v.submittedAt!).sort()[0]!
  const all = vorlagen.filter((v) => v.submittedAt === first)
  return all.length === 1 ? all[0]! : all
}

/**
 * The title route: equal titles, the first after the start within the
 * window — and none filed after another Begutachtung of the same title
 * began: that one's it is (a Begutachtung held twice, ABT10-110898/2017-22
 * and -32, one Vorlage EZ 1923/1).
 */
function byTitle(draft: Draft, index: StmkLandtagIndex): RouteAnswer {
  const key = stmkTitleKey(draft.title)
  const start = draft.startedAt!
  const again = index.entwuerfe.filter((e) => e.ref !== draft.ref && e.startedAt !== null && e.startedAt > start && stmkTitleKey(e.title) === key)
  return earliest(index.vorlagen.filter((v) => v.submittedAt && v.submittedAt > start && daysBetween(start, v.submittedAt) <= STMK_TITLE_ROUTE_DAYS &&
    stmkTitleKey(v.title) === key && !again.some((e) => e.startedAt! < v.submittedAt!)))
}

/** Per index, which Vorlage each Begutachtung's title route takes alone: no other draft's Akt route may take it (`byAkt`). */
const claimsOf = new WeakMap<StmkLandtagIndex, Map<string, Set<string>>>()
function titleClaims(index: StmkLandtagIndex): Map<string, Set<string>> {
  let claims = claimsOf.get(index)
  if (!claims) {
    claims = new Map()
    for (const e of index.entwuerfe) {
      const v = e.startedAt ? byTitle(e, index) : null
      if (v && !Array.isArray(v)) claims.set(v.ref, new Set([...(claims.get(v.ref) ?? []), e.ref]))
    }
    claimsOf.set(index, claims)
  }
  return claims
}

const GRADE: Record<StmkTitleCheck, number> = { gleich: 2, aehnlich: 1, fremd: 0 }

/** Whether `v` is a candidate of `d` by its Akt: a shared Akt, filed after `d` began, a title not foreign, no other Begutachtung of the Akt begun between. */
function aktCandidate(d: Draft, v: StmkVorlage, entwuerfe: readonly StmkEntwurf[]): boolean {
  if (!d.startedAt || !v.submittedAt || v.submittedAt <= d.startedAt || stmkTitleCheck(d.title, v.title) === 'fremd') return false
  const own = new Set(stmkAkten(d.gz).map((a) => a.akt))
  const shared = stmkAkten(v.gz).map((a) => a.akt).filter((akt) => own.has(akt))
  return shared.some((akt) => !entwuerfe.some((e) => e.ref !== d.ref && e.startedAt !== null &&
    e.startedAt > d.startedAt! && e.startedAt < v.submittedAt! &&
    stmkAkten(e.gz).some((a) => a.akt === akt)))
}

function byAkt(draft: Draft, index: StmkLandtagIndex): RouteAnswer {
  const claims = titleClaims(index)
  const mine = index.vorlagen.filter((v) => {
    if (!aktCandidate(draft, v, index.entwuerfe)) return false
    // Another Begutachtung's by its very title (Ehrenzeichen ABT03VD-1006/2013-72's EZ 2918/1 is not -89's).
    if ([...(claims.get(v.ref) ?? [])].some((ref) => ref !== draft.ref)) return false
    // A sibling Begutachtung that is the same Vorlage's candidate takes it where its title grades better; alike, neither does.
    const grade = GRADE[stmkTitleCheck(draft.title, v.title)]
    return !index.entwuerfe.some((e) => e.ref !== draft.ref && aktCandidate(e, v, index.entwuerfe) && GRADE[stmkTitleCheck(e.title, v.title)] >= grade)
  })
  return earliest(mine)
}

const nameOf = (v: StmkVorlage) => stmkEzOz(v) ?? v.title

/** The draft's Vorlage, by the two routes of the module's head. */
export function stmkVorlageOf(draft: Draft, index: StmkLandtagIndex): StmkVorlageFind {
  if (!draft.startedAt) return { state: 'keine' }
  const titel = byTitle(draft, index)
  const akt = stmkAkten(draft.gz).length ? byAkt(draft, index) : null
  const found = (vorlage: StmkVorlage, route: StmkMatchRoute): StmkVorlageFind => ({ state: 'gefunden', vorlage, check: stmkTitleCheck(draft.title, vorlage.title), route })
  const single = (a: RouteAnswer) => (a && !Array.isArray(a) ? a : null)
  const t = single(titel)
  const k = single(akt)
  if (t && k) return t.ref === k.ref ? found(t, 'beide') : { state: 'mehrdeutig', names: [nameOf(t), nameOf(k)] }
  // A route that found several of one day: the other route's one among them decides; else nothing is.
  if (t && Array.isArray(akt)) return akt.some((v) => v.ref === t.ref) ? found(t, 'beide') : { state: 'mehrdeutig', names: [t, ...akt].map(nameOf) }
  if (k && Array.isArray(titel)) return titel.some((v) => v.ref === k.ref) ? found(k, 'beide') : { state: 'mehrdeutig', names: [k, ...titel].map(nameOf) }
  if (t) return found(t, 'titel')
  if (k) return found(k, 'akt')
  const tied = [...(Array.isArray(titel) ? titel : []), ...(Array.isArray(akt) ? akt : [])]
  if (tied.length) return { state: 'mehrdeutig', names: [...new Map(tied.map((v) => [v.ref, nameOf(v)])).values()] }
  return stmkAkten(draft.gz).length ? { state: 'keine' } : { state: 'ohne-gz' }
}

/**
 * The Beschluss of the Vorlage among its period's: under the Vorlage's EZ,
 * its title not foreign to the Vorlage's (`stmkTitleCheck`), a title of the
 * same law before one merely like it. One left, or none; two equally good
 * are both returned, and nothing is decided.
 */
export function stmkBeschlussRowsOf(vorlage: StmkVorlage, rows: readonly StmkLandtagRow[]): StmkLandtagRow[] {
  if (vorlage.ez === null) return []
  const own = rows.filter((r) => r.ez === vorlage.ez).map((r) => ({ r, check: stmkTitleCheck(vorlage.title, r.title) })).filter((x) => x.check !== 'fremd')
  const same = own.filter((x) => x.check === 'gleich')
  return (same.length ? same : own).map((x) => x.r)
}

/* ------------------------------------------------------------------ *
 * The chain on the draft's page
 * ------------------------------------------------------------------ */

/** „EZ 1409/1". */
export function stmkEzOz(d: { ez: number | null; oz: number | null }): string | null {
  return d.ez ? `EZ ${d.ez}${d.oz ? `/${d.oz}` : ''}` : null
}

/** A Landtag document's page, and the link to its law text there (`#dok=`, read by `stmkDocumentBytes`). */
function pageOf(d: { ref: string; period: string }, periods: readonly StmkPeriod[]): string {
  return stmkDraftUrl(d.ref, periods.find((p) => p.key === d.period)!)
}

/**
 * Where the join stopped short, said at the station it stopped at
 * (`LandDraftDetail.chainGap`): the Vorlage not found, not one, or not
 * asked for; the Beschluss likewise. Lead words by whose gap it is: the
 * search that failed „Gerade nicht abrufbar", our join that decided
 * nothing „Nicht lesbar" (as `vorlageNotFound`).
 */
export const STMK_CHAIN_GAP_DE = {
  rvUnavailable: gapDe('unavailable', 'die Regierungsvorlagen des Landtags, unter denen der Monitor die zu diesem Entwurf sucht. Er liest sie nach und nach ein.'),
  rvNotFound: gapDe('unreadable', 'Eine Regierungsvorlage zu diesem Entwurf fand der Monitor im Landtag nicht. Er sucht sie über die Geschäftszahl und den Titel des Entwurfs; eine Vorlage unter anderer Geschäftszahl und anderem Titel findet er nicht.'),
  rvNoGz: gapDe('unreadable', 'Eine Regierungsvorlage zu diesem Entwurf fand der Monitor über seinen Titel nicht, und seine Geschäftszahl, über die er sie sonst sucht, kann er nicht lesen.'),
  rvAmbiguous: (names: readonly string[]) => gapDe('unreadable', `Zu diesem Entwurf passen ${names.length} Regierungsvorlagen des Landtags (${names.join(', ')}); welche ihn umsetzt, entscheidet der Monitor nicht.`),
  beschlussUnavailable: gapDe('unavailable', 'die Beschlüsse des Landtags, unter denen der Monitor den zu dieser Vorlage sucht.'),
  beschlussNotFound: gapDe('unreadable', 'Einen Beschluss des Landtags zu dieser Vorlage fand der Monitor unter ihrer Einlagezahl nicht; ob der Landtag sie noch berät, sagt er deshalb nicht.'),
  beschlussAmbiguous: (n: number) => gapDe('unreadable', `Unter der Einlagezahl dieser Vorlage stehen ${n} Beschlüsse des Landtags zu ihrem Gesetz; welcher es beschließt, entscheidet der Monitor nicht.`),
} as const

/** Where the chain stopped, at which station (`LandDraftDetail.chainGap`). */
export interface StmkChainGap {
  station: 'rv' | 'parlament'
  text: string
}

/** What the chain gives the draft's record. */
export interface StmkChain {
  procedure: LandProcedureStep[]
  stage: LandStage | 'unknown' | null
  landtag: LandLandtag | null
  gap: StmkChainGap | null
}

/**
 * The stage of a draft whose Vorlage the chain found and nothing after it:
 * our join's (`joined`), so what did not come is „nicht gefunden", never
 * „ausständig" — Kärnten's (`ktnChainOf`). The page's stage before the
 * Beschluss, and the most a list row says (`stmkListStages`).
 */
export function stmkVorlageStage(v: StmkVorlage): LandStage {
  return { station: 'rv', label: 'Regierungsvorlage', detail: stmkEzOz(v), date: v.submittedAt, joined: true }
}

/**
 * A list's rows with the stage the chain's index gives them (17.12.2026):
 * where a closed Gesetzesentwurf's Vorlage is found (`stmkVorlageOf`) and
 * the row has no stage yet — the title search found no Kundmachung —, the
 * Vorlage's stage. The later of the two, never an earlier one over a later:
 * a row the title search gave its Landesgesetzblatt keeps it, as most
 * matched drafts are law already. No further than the Vorlage: the
 * Beschluss is read on the page only. Where the index decides nothing, or
 * holds no such draft, the row stays as it was.
 * `parts`: a row's period key and UUID from its id (`stmkPartsOf`).
 */
export function stmkListStages<D extends LandConsultation>(
  rows: readonly D[],
  index: StmkLandtagIndex,
  parts: (id: string) => { period: string; ref: string } | null,
): D[] {
  const byRef = new Map(index.entwuerfe.map((e) => [`${e.period}|${e.ref}`, e]))
  return rows.map((row) => {
    // A stage the row has is the title search's Kundmachung (or „unknown"): later than the Vorlage, or not ours to replace.
    if (row.active || row.kind !== 'gesetz' || (row.stage !== undefined && row.stage !== null)) return row
    const p = parts(row.id)
    const entwurf = p ? byRef.get(`${p.period}|${p.ref}`) : undefined
    const find = entwurf ? stmkVorlageOf(entwurf, index) : null
    return find?.state === 'gefunden' ? { ...row, stage: stmkVorlageStage(find.vorlage) } : row
  })
}

/**
 * The Landesgesetzblatt a Beschluss dates (17.12.2026): the Steiermark
 * kundmacht a law as „Gesetz vom 7. Juli 2026, mit dem …", dated by the
 * Landtag's Beschluss — RIS's `BeschlussDatum` where it has one
 * (`lawDecidedAt`). The one law of that day whose title holds 80 % of the
 * draft's distinctive words; two, and none is taken. Kärnten's rule
 * (`ktnKundmachung`), by the day RIS gives.
 */
export function lgblOfBeschluss(date: string | null, title: string, index: readonly LgblEntry[], decidedAt: (e: LgblEntry) => string | null): LgblEntry | null {
  if (!date) return null
  const words = stmkTitleWords(title)
  if (!words.size) return null
  const hits = index.filter((e) => {
    if (decidedAt(e) !== date) return false
    const own = lgblWords(e.titel)
    let shared = 0
    for (const w of words) if (own.has(w)) shared++
    return shared / words.size >= STMK_TITLE_SHARE
  })
  return hits.length === 1 ? hits[0]! : null
}

/**
 * The draft's chain from what was read: the Vorlage's find, the Beschluss
 * rows of its EZ, the Beschluss read, and the Land's Landesgesetzblatt
 * index (null: not read). `undefined` for a part not asked: its search
 * failed. The stage is our join's (`joined`), and a Kundmachung our
 * finding (`via: 'suche'`, `certainBy: 'beschluss'`), as Kärnten's
 * (`ktnChainOf`).
 */
export function stmkChainOf(
  find: StmkVorlageFind | undefined,
  beschlussRows: readonly StmkLandtagRow[] | undefined,
  beschluss: StmkBeschluss | null | undefined,
  index: readonly LgblEntry[] | null,
  periods: readonly StmkPeriod[],
  decidedAt: (e: LgblEntry) => string | null,
): StmkChain {
  const none = (gap: StmkChainGap | null): StmkChain => ({ procedure: [], stage: null, landtag: null, gap })
  if (!find) return none({ station: 'rv', text: STMK_CHAIN_GAP_DE.rvUnavailable })
  if (find.state === 'mehrdeutig') return none({ station: 'rv', text: STMK_CHAIN_GAP_DE.rvAmbiguous(find.names) })
  if (find.state === 'keine') return none({ station: 'rv', text: STMK_CHAIN_GAP_DE.rvNotFound })
  if (find.state === 'ohne-gz') return none({ station: 'rv', text: STMK_CHAIN_GAP_DE.rvNoGz })
  const v = find.vorlage
  const name = stmkEzOz(v)
  const procedure: LandProcedureStep[] = [{
    date: v.submittedAt,
    label: name ? `Regierungsvorlage, ${name}` : 'Regierungsvorlage',
    // The law text's Beilage, never the bare page: PALLAST's web pages are read by people, not by the monitor (`steiermark.ts`).
    url: v.lawText ? documentLink(pageOf(v, periods), v.lawText) : null,
    station: 'rv',
    // Its Erläuterungen, a Beilage of the Vorlage: on the Vorlage's step, never among the draft's documents, which are the Land's.
    ...(v.explanations ? { explanations: { label: v.explanations, url: documentLink(pageOf(v, periods), v.explanations) } } : {}),
  }]
  const rvStage = stmkVorlageStage(v)
  if (beschlussRows === undefined) return { procedure, stage: rvStage, landtag: null, gap: { station: 'parlament', text: STMK_CHAIN_GAP_DE.beschlussUnavailable } }
  if (beschlussRows.length > 1) return { procedure, stage: rvStage, landtag: null, gap: { station: 'parlament', text: STMK_CHAIN_GAP_DE.beschlussAmbiguous(beschlussRows.length) } }
  if (!beschlussRows.length) return { procedure, stage: rvStage, landtag: null, gap: { station: 'parlament', text: STMK_CHAIN_GAP_DE.beschlussNotFound } }
  if (!beschluss) return { procedure, stage: rvStage, landtag: null, gap: { station: 'parlament', text: STMK_CHAIN_GAP_DE.beschlussUnavailable } }
  const b = beschluss
  const head = [b.number ? `Landtagsbeschluss Nr. ${b.number}` : 'Landtagsbeschluss', b.sitting].filter(Boolean).join(', ')
  procedure.push({ date: b.date, label: head, url: b.lawText ? documentLink(pageOf(b, periods), b.lawText) : null, station: 'parlament' })
  const lgbl = index ? lgblOfBeschluss(b.date, v.title, index, decidedAt) : null
  const stage: LandStage | 'unknown' = lgbl
    ? { station: 'bgbl', label: 'Kundgemacht', detail: lgbl.nr, date: lgbl.datum, url: lgbl.url, via: 'suche', unique: true, certainBy: 'beschluss' }
    // Without the Landesgesetzblatt's index a decided law may well be kundgemacht: unknown, not „im Landtag".
    : index ? { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: b.date, joined: true } : 'unknown'
  return { procedure, stage, landtag: { committee: null, subcommittee: false, report: null, motions: [], decision: { date: b.date, vote: null } }, gap: null }
}
