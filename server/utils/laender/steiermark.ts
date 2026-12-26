/**
 * Steiermark's drafts in Begutachtung (30.10.2026; read through PALLAST's
 * REST interface since 07.12.2026).
 *
 * Not on the Land's site but in its Landtag's: Art 68 L-VG has the
 * Stellungnahmen published, and the Landesregierung files each draft it
 * sends out in PALLAST, the Landtag's document system, as a
 * „Begutachtungsverfahren (§ 24 GeoLT iVm Art 68 L-VG)": the Geschäftszahl,
 * the day it was filed — the day the Begutachtung began — and the Beilagen:
 * the cover letter, the draft, its Erläuterungen, the Textgegenüberstellung
 * and every Stellungnahme, named „Stellungnahme Industriellenvereinigung
 * Steiermark".
 *
 * THE INTERFACE (07.12.2026): PALLAST's web pages sit behind a bot filter
 * that answers the monitor with 403 since 25.11.2026, and the operator
 * named the REST interface as the way to read it (auf Anfrage,
 * 01.12.2026). Three calls, each a JSON answer:
 * - the search, POST `<period>/api/pub/materials/documents/search` with
 *   `type` BEGUTACHTUNGSVERFAHREN: each draft's `uuid` and `subject`, no
 *   more (`parseStmkRows`);
 * - a draft, GET `…/documents/<uuid>`: `tsSubmit`, `gz`, `subject` and the
 *   Beilagen with their names and own `uuid`s (`parseStmkDraft`);
 * - a Beilage, GET `…/documents/<uuid>/attachments/<uuid>`: its bytes in
 *   `data` (`stmkDocumentBytes`).
 * The `uuid` is the `ref` of the web page's address, so every draft keeps
 * its number and its link.
 *
 * THE FRIST is `datEvaluation` („14.03.2025 00:00:00"). The web page names
 * it („Frist: 14.03.2025"); the interface left it out by mistake on
 * 07.12.2026, and the operator delivered it with its next version: on
 * 14.12.2026 3 of 3 drafts read carried it, one of the closed XVII. GP among
 * them. A draft of the current period that comes without it is still
 * `fristUnknown`: neither open nor closed. `status` says
 * „Abgeschlossen" even for a draft filed that week, so it cannot stand in.
 * A closed period's draft keeps the Frist read from the web page before
 * 25.11.2026 (`stmkPastStore.ts`); one read for the first time without it
 * is closed all the same: its period, and every Begutachtung in it, has
 * ended.
 *
 * THE SEARCH names no count, in its body or its headers, and will not: its
 * shape is fixed for the institutions that use it. Asked without `pageSize`
 * and `first`, as the operator advised for the Begutachtungen (auf Anfrage,
 * 07.12.2026), it answers a period whole: 40 and 90 drafts, the same as
 * read page by page (measured 07.12.2026). One call per period.
 *
 * EACH LANDTAG PERIOD IS A SYSTEM OF ITS OWN on the same host — XIX. GP
 * (since 18.12.2024) at `/pallast-p/`, XVIII. at `/pallast-18-p/`, XVII. at
 * `/pallast-17-p/` — with the same interface (`STMK_PERIODS`). The monitor
 * reads these three, back to June 2015, where RIS's Landesgesetzblatt
 * begins too. Measured 07.12.2026: 40, 82 and 90 drafts.
 *
 * WHAT IS MISSING besides: anything before June 2015, and Verordnungen,
 * which the Landtag does not receive. A Begutachtung links nothing after
 * it — no Vorlage, no Beschluss. The monitor joins them itself, through
 * the same interface (`stmkLandtag.ts`, 17.12.2026: the Vorlage by the
 * draft's title and the Geschäftszahl's Akt, the Beschluss by the
 * Vorlage's EZ). A list row without a Kundmachung of the monitor's own
 * search (`matchLgbl`) takes the Vorlage from the chain's index, read in
 * the background (`stmkListStages`); the Beschluss is read on the draft's
 * page only.
 *
 * THE DOCUMENTS are linked to the web page with the document's name after
 * `#dok=` (`laender/session.ts`), as before the interface: a reader's
 * browser opens the page, which the bot filter lets a person see; the
 * server reads the bytes through the interface. A Stellungnahme is linked
 * by its place on the page, never by its name, which would carry the name
 * of a submitter the monitor shows „Ohne Namen" into the link
 * (`landStatement`), and its bytes are never fetched.
 *
 * THE NUMBER is the UUID, for a closed period with the period's number
 * before it: `18-2bfe7e22-…` (`stmkNumber`).
 *
 * THE GATE: every row of the search is a Begutachtungsverfahren with a
 * UUID, none twice, and a period holds at least one; a draft must be a
 * Begutachtungsverfahren with a Betreff and answer to its own UUID.
 */
import type { LandConsultation, LandDocument, LandStatement } from '#shared/types'
import { heldReads } from '../cache/held'
import { UPSTREAM_LIST_TTL_S } from '../cache/ttl'
import { isPdf, isZip } from '../text/docxText'
import { UpstreamHttpError, UpstreamUnreachableError, upstreamText, type UpstreamPolicy } from '../upstream/fetch'
import { draftKindOfTitle, landDate } from './draftKind'
import { LandSourceError } from './gate'
import { pauseFile } from './pauseFile'
import { SitePacer, documentLink, documentLinkParts } from './session'
import { STATEMENT_WORD_RE, landStatement, submitterOfLabel } from './statements'

export const STMK_ORIGIN = 'https://pallast2.stmk.gv.at'

/**
 * Every request to PALLAST, from every read in this process: one every
 * ten seconds, and two hours of silence after a 403 (`SitePacer`), which a
 * restart does not forget (`pauseFile.ts`).
 *
 * TEN SECONDS (03.12.2026): one a second was enough load on PALLAST to be
 * noticed, above all for drafts with large Beilagen; the operator asked for
 * one request every 5 to 10 seconds, and below that its bot filter stays
 * quiet. Ten, the slow end, because the closed periods are on disk
 * (`stmkPastStore.ts`) and little else is read in a row. With two drafts at
 * a time (`STMK_CONCURRENCY`) a request waits about 20 seconds for its
 * turn, inside the queue's 60; the current period's some 40 drafts take
 * about seven minutes, served from the cache meanwhile.
 */
export const STMK_PACER = new SitePacer(10_000, 2 * 60 * 60 * 1000, 60_000, pauseFile('stmk'))

/**
 * Retries after a connection the Land's network dropped without an HTTP
 * answer (07.12.2026): the resets come from the Land's network rather than
 * PALLAST, and a retry is welcome (auf Anfrage, 07.12.2026). Each retry waits its turn at
 * the pace above, so ten seconds apart at least. An HTTP answer is never
 * retried: a 403 pauses every read (`SitePacer`), a 404 or a 5xx is what
 * PALLAST says.
 */
export const STMK_RESET_RETRIES = 2

/** One Landtag period's PALLAST: `key` prefixes its drafts' numbers — none for the current one. */
export interface StmkPeriod {
  key: string
  gp: string
  base: string
}

/** The periods read, the current first (see the module's head). */
export const STMK_PERIODS: readonly StmkPeriod[] = [
  { key: '', gp: 'XIX', base: `${STMK_ORIGIN}/pallast-p` },
  { key: '18', gp: 'XVIII', base: `${STMK_ORIGIN}/pallast-18-p` },
  { key: '17', gp: 'XVII', base: `${STMK_ORIGIN}/pallast-17-p` },
]
const CURRENT = STMK_PERIODS[0]!

/** The web list a reader is sent to — a page for people; the monitor reads the interface. */
export function stmkListUrl(period: StmkPeriod = CURRENT): string {
  return `${period.base}/pub/documents?type=BEGUTACHTUNGSVERFAHREN&sort=tssubmit&order=desc`
}
export const STMK_LIST = stmkListUrl()

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const UUID_RE = new RegExp(`^${UUID}$`)
export const STMK_NUMBER_RE = new RegExp(`^(?:(${STMK_PERIODS.filter((p) => p.key).map((p) => p.key).join('|')})-)?(${UUID})$`)

/** A draft's number: its UUID, after its period's key where that is a closed one. */
export function stmkNumber(ref: string, period: StmkPeriod = CURRENT): string {
  return period.key ? `${period.key}-${ref}` : ref
}

/** A number → its period and UUID; null for none. */
export function stmkPartsOf(number: string): { period: StmkPeriod; ref: string } | null {
  const m = STMK_NUMBER_RE.exec(number)
  if (!m) return null
  return { period: STMK_PERIODS.find((p) => p.key === (m[1] ?? ''))!, ref: m[2]! }
}

/** A draft's web page: its link on the monitor, and the page its documents' links name. */
export function stmkDraftUrl(ref: string, period: StmkPeriod = CURRENT): string {
  return `${period.base}/pub/document?ref=${ref}`
}

/* ---------------------------- the interface ---------------------------- */

const BEGUTACHTUNG: StmkLandtagType = 'BEGUTACHTUNGSVERFAHREN'

function apiBase(period: StmkPeriod): string {
  return `${period.base}/api/pub/materials/documents`
}

/**
 * The search's address. A draft is at `/pub/materials/documents/…` too,
 * as the description has it and the server answers (07.12.2026).
 */
export function stmkSearchUrl(period: StmkPeriod = CURRENT): string {
  return `${apiBase(period)}/search`
}

export function stmkDetailUrl(ref: string, period: StmkPeriod = CURRENT): string {
  return `${apiBase(period)}/${ref}`
}

export function stmkAttachmentUrl(ref: string, attachment: string, period: StmkPeriod = CURRENT): string {
  return `${apiBase(period)}/${ref}/attachments/${attachment}`
}

/** The types of Landtag document the monitor searches for: the Begutachtungen, and the chain's Vorlagen and Beschlüsse (`stmkLandtag.ts`). */
export type StmkLandtagType = 'BEGUTACHTUNGSVERFAHREN' | 'REGIERUNGSVORLAGE' | 'BESCHLUSS'

/** The search's body for a period's documents of one type: every one, newest first, unpaged (see the module's head). */
export function stmkSearchBody(type: StmkLandtagType): Record<string, unknown> {
  return { type, sortField: 'TS_SUBMIT', sortReverse: true }
}

// No redirect is followed: a JSON interface has no reason to send one, and a hop would leave the pace.
const POLICY: UpstreamPolicy = { timeoutMs: 30_000, retries: 0, accept: 'application/json', upstreamHostsOnly: true, followRedirects: false, maxBytes: 5 * 1024 * 1024 }
/**
 * A Beilage comes as JSON, its bytes a list of numbers (`[37,80,68,70,…]`,
 * measured 07.12.2026): some 3.7 characters a byte, so a 200 KB letter is
 * 750 KB. 45 MB of answer holds a PDF of about 12 MB; a larger one is
 * refused as too large, and its page says the text could not be read.
 */
const ATTACHMENT_POLICY: UpstreamPolicy = { ...POLICY, timeoutMs: 60_000, maxBytes: 45 * 1024 * 1024 }

/**
 * Whether a failure is a connection the network dropped without an HTTP
 * answer — the one kind retried. A timeout, our own queue's or PALLAST's,
 * is not: the host asked for a light load, and a slow answer asked again
 * is more of it.
 */
export function droppedConnection(err: unknown): boolean {
  return err instanceof UpstreamUnreachableError && /\b(?:ECONNRESET|EPIPE|UND_ERR_SOCKET)\b/.test(err.reason)
}

/**
 * An answer that is no JSON: an error page or a bot check served in the
 * interface's place — the state of the site, not of the document asked
 * for (`stmkDocumentUnreadable`).
 */
export class StmkNotJsonError extends LandSourceError {
  constructor(url: string) {
    super('stmk', `Antwort ist kein JSON: ${url}`)
    this.name = 'StmkNotJsonError'
  }
}

/**
 * One call of the interface at PALLAST's pace, its answer as JSON. A 403
 * pauses every read (`SitePacer.block`); a dropped connection is tried
 * again (`STMK_RESET_RETRIES`).
 */
export async function stmkJson(url: string, body?: unknown, policy: UpstreamPolicy = POLICY): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    await STMK_PACER.turn()
    let text: string
    try {
      text = await upstreamText(url, { ...policy, ...(body === undefined ? {} : { method: 'POST' as const, body }) })
    } catch (err) {
      if (err instanceof UpstreamHttpError && err.status === 403) STMK_PACER.block()
      if (droppedConnection(err) && attempt < STMK_RESET_RETRIES) continue
      throw err
    }
    try {
      return JSON.parse(text) as unknown
    } catch {
      throw new StmkNotJsonError(url)
    }
  }
}

/** A draft's row in the search. */
export interface StmkRow {
  ref: string
  title: string
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function typeOf(v: Record<string, unknown>): unknown {
  return isRecord(v.type) ? v.type.value : undefined
}

/** One spelling per letter: a file's name from a Mac brings „ä" as „a" and two dots, and no rule below would read it. */
function clean(s: string): string {
  return s.normalize('NFC').replace(/\s+/g, ' ').trim()
}

/** The search's answer → its rows, each held to the gate (see the module's head). */
export function parseStmkRows(json: unknown, period: StmkPeriod = CURRENT): StmkRow[] {
  if (!Array.isArray(json)) throw new LandSourceError('stmk', `${period.gp}: Suche antwortet ohne Liste`)
  return json.map((row) => {
    if (!isRecord(row) || typeOf(row) !== BEGUTACHTUNG) throw new LandSourceError('stmk', `${period.gp}: Suche liefert anderes als Begutachtungsverfahren`)
    const ref = typeof row.uuid === 'string' ? row.uuid : ''
    if (!UUID_RE.test(ref)) throw new LandSourceError('stmk', `${period.gp}: Zeile ohne UUID`)
    return { ref, title: typeof row.subject === 'string' ? clean(row.subject) : '' }
  })
}

/**
 * A period's search → every row. A row twice or an empty period refuse the
 * read: the search names no count to hold it to.
 */
export function stmkRowsOf(json: unknown, period: StmkPeriod = CURRENT): StmkRow[] {
  const rows = parseStmkRows(json, period)
  if (!rows.length) throw new LandSourceError('stmk', `${period.gp}: Suche ohne Begutachtung`)
  if (new Set(rows.map((r) => r.ref)).size !== rows.length) throw new LandSourceError('stmk', `${period.gp}: Begutachtung doppelt in der Suche`)
  return rows
}

/** A period's search, whole (`stmkRowsOf` checks it). */
export function readStmkSearch(period: StmkPeriod = CURRENT): Promise<unknown> {
  return stmkJson(stmkSearchUrl(period), stmkSearchBody(BEGUTACHTUNG))
}

export interface StmkDraft {
  draft: LandConsultation
  statements: LandStatement[]
  /** How many Beilagen hold several Stellungnahmen in one file (`LandDraftDetail.statementBundles`). */
  bundles: number
}

/**
 * A Beilage that bundles Stellungnahmen, its label nothing but that: „Stellungnahmen
 * Teil 1" to „Teil 8" as zip files on the Zweites Deregulierungsgesetz
 * (14.12.2026), and the same with „Stellungnahme Teil", a bare number or a range
 * („Stellungnahmen 1-20"). Read as one submitter each until then, every one
 * counted as a private person without a name. Anything after the part — a
 * name — leaves the label to `namedSubmitter`, as a single Stellungnahme.
 */
const BUNDLE_RE = /^Stellungnahmen?\s+Teil\s*\d+\s*$|^Stellungnahmen(?:\s+\d+(?:\s*[-–]\s*\d+)?)?\s*$/i

/**
 * What a Beilage is, by its label alone — PALLAST files all of them in one
 * list and says of none what it is.
 *
 * A document is only what its label names as an official paper. Until
 * 26.12.2026 it was everything the word Stellungnahme did not open, and 23 of
 * the 676 documents of the closed periods were none, nine of them with a
 * private person's name: a mistyped or joined word („Stellungahme von …",
 * „Stellungnahme_…"), „… - Unterschriftenliste", or the submitter alone. A
 * label no rule knows is in doubt a submitter's, so the row does not repeat
 * it (`unnamed`).
 */
const OFFICIAL_RE = /entwurf|gesetz|verordnung|gegenüberstellung|erläuterung|vorblatt|^anlagen?(?:\s+\d|$)|(?:begleit|versende?|verlängerungs|begutachtungs)schreiben|(?:ausschuss|abänderungs)antrag/iu

/** Kept from the row: the Land's page has the title. */
const UNNAMED_BEILAGE_DE = 'Weitere Beilage (Titel auf der Seite des Landes)'

/** What somebody sent in, whatever law it names: „Einwendungen Maria Muster zum Gesetzesentwurf". Not „Veräußerung", which a law can be about. */
const SENT_IN_RE = /einwendung|einwänd|einspruch|(?<!ver)äu(?:ß|ss)erung|anmerkung|rückmeldung|kommentar|eingabe|unterschrift/iu

type StmkBeilage = 'bundle' | 'statement' | 'document' | 'unnamed'

export function stmkBeilageOf(label: string): StmkBeilage {
  if (BUNDLE_RE.test(label)) return 'bundle'
  // „Beilage zur Stellungnahme …" belongs to a Stellungnahme and is not another one.
  if (STATEMENT_WORD_RE.test(label)) return /^Beilage/i.test(label) ? 'unnamed' : 'statement'
  return OFFICIAL_RE.test(label) && !SENT_IN_RE.test(label) ? 'document' : 'unnamed'
}

interface StmkAttachment {
  uuid: string
  label: string
  mimeType: string | null
}

function attachmentsOf(json: Record<string, unknown>): StmkAttachment[] {
  const list = Array.isArray(json.attachments) ? json.attachments : []
  return list.flatMap((a) => {
    if (!isRecord(a) || typeof a.uuid !== 'string' || typeof a.label !== 'string' || !clean(a.label)) return []
    return [{ uuid: a.uuid, label: clean(a.label), mimeType: typeof a.mimeType === 'string' ? a.mimeType : null }]
  })
}

/**
 * A Beilage without a label, by its file name: a Landtag motion's Beilagen
 * carry a `filename` and no `label` (19.12.2026, every Beilage of the 18 motions read),
 * and the motion reader names its text by the file
 * (`antraege/steiermark.ts`, `textFileOf`). Only for the door: a draft's
 * documents stay those with a label.
 */
export function stmkUnlabelledAttachment(json: Record<string, unknown>, name: string): StmkAttachment | undefined {
  const list = Array.isArray(json.attachments) ? json.attachments : []
  for (const a of list) {
    if (!isRecord(a) || typeof a.uuid !== 'string' || (typeof a.label === 'string' && clean(a.label))) continue
    if (typeof a.filename === 'string' && clean(a.filename) === name) return { uuid: a.uuid, label: name, mimeType: typeof a.mimeType === 'string' ? a.mimeType : null }
  }
  return undefined
}

/** A draft's answer → the draft, its documents and its Stellungnahmen; null for a Landtag document that is no Begutachtung. */
export function parseStmkDraft(json: unknown, ref: string, period: StmkPeriod = CURRENT): StmkDraft | null {
  if (!isRecord(json)) throw new LandSourceError('stmk', `Begutachtung ohne Daten: ${ref}`)
  if (typeOf(json) !== BEGUTACHTUNG) return null
  if (json.uuid !== ref) throw new LandSourceError('stmk', `Antwort zu anderer Begutachtung: ${ref}`)
  const title = typeof json.subject === 'string' ? clean(json.subject) : ''
  if (!title) throw new LandSourceError('stmk', `Begutachtung ohne Betreff: ${ref}`)
  // „30.10.2026 11:17:48": the day it was filed, which the web page calls „eingebracht am".
  const startedAt = typeof json.tsSubmit === 'string' ? landDate(json.tsSubmit.split(' ')[0]!) : null
  // „14.03.2025 00:00:00": the Frist; a draft without it is `fristUnknown` (see the module's head).
  const deadline = typeof json.datEvaluation === 'string' ? landDate(json.datEvaluation.split(' ')[0]!) : null
  const url = stmkDraftUrl(ref, period)
  const documents: LandDocument[] = []
  const statements: LandStatement[] = []
  let bundles = 0
  for (const [i, { label }] of attachmentsOf(json).entries()) {
    const what = stmkBeilageOf(label)
    if (what === 'bundle') bundles++
    else if (what === 'statement') statements.push(landStatement(submitterOfLabel(label), null, url, statements.length + 1))
    else if (what === 'document') documents.push({ title: label, url: documentLink(url, label) })
    else documents.push({ title: UNNAMED_BEILAGE_DE, url: `${url}#beilage-${i + 1}` })
  }
  return {
    draft: {
      id: `stmk-${stmkNumber(ref, period)}`,
      land: 'stmk',
      kind: draftKindOfTitle(title),
      title,
      startedAt,
      deadline,
      // Without the Frist a current draft is neither open nor closed; a closed period's is closed, the gap ours.
      ...(deadline ? {} : period.key ? { fristGap: 'outOfScope' as const } : { fristUnknown: 'outOfScope' as const }),
      url,
      documents,
      active: false,
    },
    statements,
    bundles,
  }
}

/** A document link's draft and Beilage name; null for any other URL. */
function documentParts(url: string): { period: StmkPeriod; ref: string; label: string } | null {
  const parts = documentLinkParts(url)
  if (!parts) return null
  for (const period of STMK_PERIODS) {
    const prefix = `${period.base}/pub/document?ref=`
    if (!parts.page.startsWith(prefix)) continue
    const ref = parts.page.slice(prefix.length)
    return UUID_RE.test(ref) ? { period, ref, label: parts.label } : null
  }
  return null
}

export function isStmkDocumentUrl(url: string): boolean {
  return documentParts(url) !== null
}

/** A Word document's media type, as PALLAST names its .docx Beilagen. A zip of another kind (the bundled Stellungnahmen) is none. */
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/** Whether a Beilage is one the readers read: a PDF by its bytes, or a zip PALLAST names a Word document (`stmkDocumentBytes`). */
export function stmkReadableBeilage(bytes: Uint8Array, mimeType: string | null): boolean {
  return isPdf(bytes) || (isZip(bytes) && mimeType === DOCX_TYPE)
}

/** A Beilage's bytes from its answer: `data`, a list of numbers, one a byte, signed as Java writes them (-1 is 255; see `ATTACHMENT_POLICY`). */
export function stmkAttachmentBytes(json: unknown): { bytes: Uint8Array; mimeType: string | null } {
  if (!isRecord(json)) throw new Error('Steiermark: Beilage ohne Daten')
  const data = json.data
  const bytes = Array.isArray(data) && data.every((b) => Number.isInteger(b)) ? Uint8Array.from(data as number[], (b) => b & 0xff) : null
  if (!bytes?.length) throw new Error('Steiermark: Beilage ohne Inhalt')
  return { bytes, mimeType: typeof json.mimeType === 'string' ? json.mimeType : null }
}

/**
 * A document's answer for the UUIDs of its Beilagen, one call for all of
 * them (23.12.2026): a draft's page reads its text, its Erläuterungen and
 * its Textgegenüberstellung together, and asked for the same answer before
 * each — ten more seconds every time, six calls in a queue that takes no
 * more than a minute's worth (`STMK_PACER`). As long as the page's own
 * reading of the draft (`fetchStmkDetail`, which leaves its answer here,
 * `holdStmkAnswer`), so the two never differ, and a comparison asks for its
 * documents alone (25.12.2026).
 */
const answersHeld = heldReads<unknown>({ ms: UPSTREAM_LIST_TTL_S * 1000, max: 60 })

/** Leaves a document's answer for the Beilagen read after it. `url`: the address it was asked at (`stmkDetailUrl`). */
export function holdStmkAnswer(url: string, answer: unknown): void {
  answersHeld.keep(url, answer)
}

/**
 * One Beilage of a draft, by its name: the draft's answer for the Beilage's
 * UUID (`answersHeld`), then the Beilage, each a call at PALLAST's pace. Only
 * a PDF, or a Word document (a zip: the Landtag's law texts,
 * `stmkLandtag.ts`, read by `pagesOfBytes`), and never a Stellungnahme. The
 * same door serves a Vorlage's or a Beschluss's Beilage: its address is the
 * Landtag document's page, as a draft's is.
 */
export async function stmkDocumentBytes(url: string): Promise<Uint8Array> {
  const parts = documentParts(url)
  if (!parts) throw new Error('Steiermark: keine Dokumentadresse')
  if (STATEMENT_WORD_RE.test(parts.label)) throw new Error('Steiermark: eine Stellungnahme wird nicht gelesen')
  const detailUrl = stmkDetailUrl(parts.ref, parts.period)
  const draft = await answersHeld.of(detailUrl, () => stmkJson(detailUrl))
  const attachment = isRecord(draft) ? attachmentsOf(draft).find((a) => a.label === parts.label) ?? stmkUnlabelledAttachment(draft, parts.label) : undefined
  if (!attachment) throw new Error(`Dokument „${parts.label}" nicht bei der Begutachtung`)
  const { bytes, mimeType } = stmkAttachmentBytes(await stmkJson(stmkAttachmentUrl(parts.ref, attachment.uuid, parts.period), undefined, ATTACHMENT_POLICY))
  if (!stmkReadableBeilage(bytes, mimeType)) throw new Error(`Dokument „${parts.label}" ist weder PDF noch Word-Dokument (${mimeType ?? '?'})`)
  return bytes
}
