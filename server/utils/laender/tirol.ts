/**
 * Tirol's drafts in Begutachtung (23.10.2026).
 *
 * THE LIST IS NOT READ SINCE 26.12.2026. The Land's Impressum demands an
 * application before any use beyond one's own information, and none was
 * granted (`gesetzentwuerfe-t` in `closedSources.ts`; `docs/decisions/
 * foundations.md`, „A publisher is asked where its terms demand consent").
 * So of Tirol only the Verordnungsentwürfe are read, from data.gv.at
 * (below). What follows on the list holds for the day the Land agrees; its
 * parser is held by the tests until then.
 *
 * TWO SYSTEMS, one object:
 *
 *  - The Land's list (`gesetzentwuerfe-in-begutachtung/`, TYPO3): per entry
 *    the title, „Fassung: 28. September 2026 - Begutachtungsfrist: 30.
 *    Oktober 2026", and a link into the Landtag's records,
 *    `risLink.xhtml?gn=722&gj=2026`. An editor writes them by hand: on
 *    23.10.2026 an `<h3>` in a list item with a link each for title and
 *    dates, on 29.11.2026 an `<h3>` on its own with one link for both. The
 *    `<h3>` with the dates after a line break is what they share. Expired
 *    entries stay on it for weeks; older ones go. There is no archive page.
 *  - The Landtagsevidenz (JSF): ONE Geschäftsgegenstand per draft, under the
 *    same number for its whole way. It opens as „Begutachtungsverfahren/
 *    Stellungnahmen" with the Begutachtungsentwurf, its Erläuternde
 *    Bemerkungen, its Textgegenüberstellung and every Stellungnahme named by
 *    its submitter; it becomes „Regierungsvorlage / Gesetzesvorlage" with
 *    the Vorlage's documents added, the committees' handling under
 *    „Behandlungen", „Annahme Ausschuss" and „Annahme Landtag" under
 *    „Erledigungen", and at the end „LGBl Nr. 39/2026" and the
 *    Kundmachungsdatum in its own fields. Measured on 135/2026 (TGADG): every
 *    station, the Land's own record.
 *
 * THE DOCUMENTS HAVE NO ADDRESS. Each is a form post in the page's session
 * („PrimeFaces.addSubmitParam(…)"), answered by a redirect to one servlet
 * that serves whatever the session last asked for. So a document's `url`
 * here is its Gegenstand's page with the document named in the fragment —
 * `risLink.xhtml?gn=722&gj=2026#dok=Begutachtungsentwurf%2FTextgegenüberstellung`
 * — which is where a reader lands to open it. Until 15.12.2026
 * `tirolDocumentBytes` read it from there: a fresh session, the row whose
 * label is that name (rows move as the Vorlage's documents are added above
 * them), the post, the servlet. A Stellungnahme's label names its submitter, so its link is
 * numbered instead (`landStatement`) — none is read through it.
 *
 * THE GATE. The list is held to its heading, every entry to a title and a
 * Frist, and the entries read to the Fristen the page states: one in a
 * markup the reader does not know is never dropped from a list that reads
 * (29.11.2026). The Landtag's page is held to its „Allgemein" block with a GZ.
 * A page that fails is refused (`LandSourceError`), and Tirol reads as
 * „nicht abrufbar", never as „keine Begutachtung offen".
 *
 * AN ENTRY WITHOUT ITS LANDTAG LINK (23.12.2026). The link gives the number
 * a Tirol draft is carried under, its id and its page. On 22.12.2026 an
 * entry stood on the list without one (the Sozialbetreuungsberufegesetz,
 * Fassung of that day), the first in the 51 daily lists the server keeps;
 * read as a failure, it took all of Tirol offline, its Verordnungen too.
 * Such an entry, its title and Frist read, is now named apart
 * (`withoutNumber`): no row, a sentence beside the Land's rows, until the
 * list gives the number (maintainer, 23.12.2026). Only an entry with no link
 * at all: one whose link leads elsewhere, or a Landtag link without a
 * number, still fails, as a new markup, not a late number. Also where it is
 * the list's only entry, as one was on 17 of 23 days in December 2026: a
 * rule that failed a list with no numbered entry would take Tirol offline
 * whenever its one new entry comes late (maintainer, 23.12.2026). The price:
 * if the Land dropped every link at once, no alarm would fire.
 *
 * NOTHING READS THE LANDTAG'S PAGES SINCE 15.12.2026. The Tiroler Landtag
 * does not allow programs to read its Landtagsevidenz
 * (`docs/decisions/foundations.md`, „A publisher that says no … ends the
 * reading"): the reader takes the Land's list alone, a draft's page and its
 * documents are linked and never fetched (`laender/texts/read.ts`), and the
 * upstream fetch refuses the host (`closedSources.ts`). The record's parser
 * (`parseTirolRecord`) and the document addresses stay, for the tests that
 * hold the generic readers to Tirol's fixtures and for the day the Landtag
 * allows it.
 */
import type { LandConsultation, LandDocument, LandEntryWithoutNumber, LandLandtag, LandProcedureStep, LandStage, LandStatement } from '#shared/types'
import { lgblEliUrl } from '#shared/utils/citations'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../parliament/htmlText'
import { LandEntryError, LandSourceError } from './gate'
import { STATEMENT_WORD_RE, landStatement, submitterOfLabel } from './statements'

export const TIROL_LIST = 'https://www.tirol.gv.at/buergerservice/landesgesetze-verordnungen-und-richtlinien/gesetzentwuerfe-in-begutachtung/'
const LTE = 'https://lte.tirol.gv.at'

/** A Tirol draft number: the Landtag's year and number, „2026-722". */
export const TIROL_NUMBER_RE = /^(20\d{2})-(\d{1,5})$/

/** The Landtag's page of one Gegenstand: stable, and the one a reader can open. */
export function tirolRecordUrl(year: string, number: string): string {
  return `${LTE}/public/ggs/risLink.xhtml?gn=${number}&gj=${year}`
}

/**
 * Where a draft's documents and its Stellungnahmen stand since 15.12.2026:
 * the draft's page in the Landtagsevidenz, which the monitor links and may
 * not read. One row of the frame for each (`LandDraftDetail.documentsElsewhere`,
 * `statementsElsewhere`).
 */
export function tirolLandtagPage(recordUrl: string): { before: string; label: string; href: string; after: string } {
  return {
    before: 'auf der ',
    label: 'Seite des Entwurfs in der Landtagsevidenz',
    href: recordUrl,
    after: '. Der Tiroler Landtag lässt Programme die Landtagsevidenz nicht lesen.',
  }
}

const MONTHS: Record<string, string> = {
  jänner: '01', januar: '01', februar: '02', märz: '03', april: '04', mai: '05', juni: '06',
  juli: '07', august: '08', september: '09', oktober: '10', november: '11', dezember: '12',
}

function text(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').replace(/\s+([.,:)])/g, '$1').trim()
}

function isoOf(d: string, m: string, y: string): string | null {
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

function longDate(s: string | undefined): string | null {
  const m = /(\d{1,2})\.\s*([A-Za-zÄÖÜäöü]+)\s+(\d{4})/.exec(s ?? '')
  const month = m ? MONTHS[m[2]!.toLowerCase()] : undefined
  return m && month ? isoOf(m[1]!, month, m[3]!) : null
}

function dottedDate(s: string | undefined): string | null {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s ?? '')
  return m ? isoOf(m[1]!, m[2]!, m[3]!) : null
}

/** The address a Stellungnahme goes to, as the list states it. */
export function tirolFilingEmail(html: string): string | null {
  return /Stellungnahmen können direkt an\s*<a href="mailto:([^"]+)"/.exec(html)?.[1]?.trim() ?? null
}

/** The addresses of an entry's links: the `href` in any place among a link's attributes and in either kind of quote. */
function linksIn(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*?(?<![\w-])href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => decodeEntities(m[1] ?? m[2] ?? ''))
}

/**
 * Whether an entry stands without any trace of a link, in it or around it
 * (`before`: the page up to the entry). Only such an entry is one whose
 * number is still to come (23.12.2026): a link the reader finds but cannot
 * read is a new markup and fails the list, or it would name a numbered
 * draft as unnumbered.
 */
function hasNoLink(entry: string, before: string): boolean {
  if (/<a\b|risLink\.xhtml/i.test(entry)) return false
  const last = before.match(/<a\b|<\/a\s*>/gi)?.at(-1)
  return !last || last.startsWith('</')
}

/** What Tirol's list gives: its drafts, and the entries it names without their Landtag number (see the module's head). */
export interface TirolList {
  drafts: LandConsultation[]
  withoutNumber: LandEntryWithoutNumber[]
}

/**
 * The list → every entry on it, running or not. The start is the entry's
 * „Fassung" — the day the draft was sent out; the Landtag files it a day
 * later (Einbringerdatum).
 */
export function parseTirolList(html: string): TirolList {
  if (!/<h1>\s*Gesetzentwürfe in Begutachtung\s*<\/h1>/.test(html)) throw new LandSourceError('t', 'Liste ohne ihre Überschrift')
  const drafts: LandConsultation[] = []
  const withoutNumber: LandEntryWithoutNumber[] = []
  for (const heading of html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)) {
    const item = heading[1]
    if (!/risLink\.xhtml|Begutachtungsfrist/.test(item!)) continue
    const links = linksIn(item!)
    const record = links.find((href) => /risLink\.xhtml/.test(href))
    // Lines, not links: title and dates stand in two links or share one.
    const lines = item!.split(/<br\s*\/?>/).map(text)
    const at = lines.findIndex((l) => /Begutachtungsfrist/.test(l))
    const dates = lines[at] ?? ''
    const title = lines.slice(0, Math.max(0, at)).join(' ').trim()
    const deadline = longDate(/Begutachtungsfrist:?\s*(.+)$/.exec(dates)?.[1])
    if (!title || !deadline) throw new LandEntryError('t', `Eintrag „${title.slice(0, 40)}" ohne ${title ? 'Frist' : 'Titel'}`)
    const startedAt = longDate(/Fassung:?\s*(.+?)\s*-\s*Begutachtungsfrist/.exec(dates)?.[1])
    const kind = /^Verordnung\b/.test(title) ? 'verordnung' : 'gesetz'
    if (hasNoLink(item!, html.slice(0, heading.index))) {
      withoutNumber.push({ kind, title, startedAt, deadline, active: false })
      continue
    }
    if (!record) throw new LandEntryError('t', `Eintrag „${title.slice(0, 40)}" mit einem Link, der nicht lesbar in die Landtagsevidenz führt`)
    const gn = /[?&]gn=(\d+)/.exec(record)?.[1]
    const gj = /[?&]gj=(20\d{2})/.exec(record)?.[1]
    if (!gn || !gj) throw new LandEntryError('t', `Eintrag „${title.slice(0, 40)}" ohne Landtagsnummer in seinem Link`)
    drafts.push({
      id: `t-${gj}-${gn}`,
      land: 't',
      kind,
      title,
      startedAt,
      deadline,
      url: tirolRecordUrl(gj, gn),
      documents: [],
      active: false,
    })
  }
  const read = drafts.length + withoutNumber.length
  const stated = html.match(/Begutachtungsfrist/g)?.length ?? 0
  if (read && stated !== read) throw new LandEntryError('t', `Liste nennt ${stated} Fristen, gelesen sind ${read}`)
  if (!read) {
    /* No running Gesetzentwurf is an answer (23.11.2026): the heading stands
     * with nothing under it, and that read as a failure took Tirol's
     * Verordnungen offline too. Only with no trace of an entry on the page:
     * entries in a new markup must still fail, never read as „none". */
    if (/<h2[^>]*>\s*Laufende Begutachtungsverfahren\s*<\/h2>/.test(html) && !/risLink\.xhtml|Begutachtungsfrist/.test(html)) return { drafts, withoutNumber }
    throw new LandEntryError('t', 'Liste ohne Eintrag')
  }
  return { drafts, withoutNumber }
}

export interface TirolRecord {
  title: string
  /** „Begutachtungsverfahren/Stellungnahmen", „Regierungsvorlage / Gesetzesvorlage". */
  type: string
  gz: string
  /** The Einbringerdatum: the Begutachtung's start, once a Vorlage the Vorlage's. */
  filedAt: string | null
  kundmachungAt: string | null
  /** „LGBl. Nr. 39/2026" */
  lgbl: string | null
  documents: LandDocument[]
  statements: LandStatement[]
  procedure: LandProcedureStep[]
  landtag: LandLandtag | null
  stage: LandStage | null
}

/** Each of the page's tables by its heading: its rows' cells as text. */
/* A long cell comes twice: a shortened copy with a „..." button that opens the
 * full text, and the full text in an overlay after it (05.12.2026, fixture
 * 573: „… Wissenschaft und Forsch... Sitzung des Ausschusses für …
 * Forschung am 21.10.2026"). The full text is kept. */
const SHORTENED_RE = /<span[^>]*outputTextShortened[^>]*>[\s\S]*?<\/span>\s*<button[\s\S]*?<\/button>/g

function tables(html: string): Map<string, string[][]> {
  const out = new Map<string, string[][]>()
  const parts = html.split(/<h2[^>]*>/).slice(1)
  for (const part of parts) {
    const heading = text(part.slice(0, part.indexOf('</h2>')))
    const body = part.slice(part.indexOf('</h2>'))
    const tbody = /<tbody[^>]*>([\s\S]*?)<\/tbody>/.exec(body)?.[1] ?? ''
    const rows = [...tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
      .map((r) => [...r[1]!.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]!.replace(SHORTENED_RE, '').replace(/<span[^>]*>(?:file_pdf|file_word|file_excel)<\/span>/g, ''))))
      .filter((cells) => !(cells.length === 1 && /^Keine Daten vorhanden!?$/.test(cells[0]!)))
    if (!out.has(heading)) out.set(heading, rows)
  }
  return out
}

/** The „Allgemein" block's fields: „GZ" → „722/2026". */
function fields(html: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of html.matchAll(/<label[^>]*>(?:\s|<span[^>]*><\/span>)*<div[^>]*>([^<]+)<\/div><\/label>\s*<span[^>]*>([\s\S]*?)<\/span>\s*<\/div>/g)) {
    out.set(text(m[1]!), text(m[2]!))
  }
  return out
}

/** A document of the Gegenstand, at its page with its name in the fragment (see the module's head). */
export function tirolDocumentUrl(recordUrl: string, label: string): string {
  return `${recordUrl}#dok=${encodeURIComponent(label)}`
}

/* „mehrheit-lich", „Gemeindeangelegenhei-ten": the column's line-break hyphen, never one with a space beside it („Rechts- und", „Abs. 6 - 9"). */
const unhyphenate = (s: string) => s.replace(/(\p{Ll})-(\p{Ll})/gu, '$1$2')

/*
 * „… und die Abge. X zur Berichterstatterin bestellt", „… und der
 * Abg. Y MA zum Berichterstatter bestellt", „… und VPin DIin Z
 * zur …": the deputy who reports. Only from the last „und" before it, so
 * „Rechts- und Gemeindeangelegenheiten" earlier in the sentence stays.
 */
const RAPPORTEUR_RE = /\s+und\s+(?:(?!\sund\s)[^:„]){1,80}?\s+zu(?:r|m)\s+(?:Minderheitsb|B)erichterstatter(?:in)?\s+bestellt/u

/* What names a person other than in that clause: a rapporteur in another
 * form („zu Berichterstattern", in a sentence of its own) or a deputy's
 * title in any other part of the decision. */
const PERSON_RE = /Berichterstatt|\bAbg(?:e|in)?\.|Abgeordnet|\bLAbg|\bVPin?\b|Präsident|Klubobm/u

/* A decision up to its vote's verb: „… wird einstimmig die Annahme … empfohlen". */
const UP_TO_VOTE_RE = /^.*?\b(?:empfohlen|beigetreten|zum Beschluss erhoben)\b/u

/**
 * A committee's decision as the step shows it, with the deputy it names as
 * rapporteur (08.12.2026, `docs/decisions/legal.md`, „A holder of public
 * office is named …": the report is the member's own act; from 05.12.2026
 * until then the clause was cut). Every decision of a committee on a
 * Gesetzesvorlage in the cache names one, in the form `RAPPORTEUR_RE`
 * reads: there the decision stands whole.
 *
 * FAIL-SAFE: where a person is named outside that clause (`PERSON_RE`) —
 * a form not read, which could be another member's motion, a group's act —
 * the decision is cut after its vote's verb; where even that part names
 * one, null — the step then stands with its sitting alone. Only the
 * rapporteur is named, and only in the form read.
 */
export function tirolDecisionText(decision: string): string | null {
  const rest = decision.replace(RAPPORTEUR_RE, '')
  if (!PERSON_RE.test(rest)) return decision
  const upToVote = UP_TO_VOTE_RE.exec(rest)?.[0]
  return upToVote && !PERSON_RE.test(upToVote) ? `${upToVote}.` : null
}

/*
 * The vote in a committee's decision: „… wird einstimmig die Annahme der
 * Regierungsvorlage empfohlen", „Die Empfehlung … wird mehrheitlich (gegen
 * FPÖ und Grüne) zum Beschluss erhoben", „… wird einstimmig - mit Ausnahme
 * der Ziffer 1 (§ 4 lit. b) mehrheitlich (gegen Grüne) - zum Beschluss
 * erhoben", „… beigetreten". What stands between „wird" and the act.
 */
const COMMITTEE_VOTE_RE = /\bwird\s+((?:einstimmig|mehrheitlich)\b.*?)\s+(?:die\s+(?:Annahme|Ablehnung|Zurkenntnisnahme|Genehmigung)\b|zum\s+Beschluss\s+erhoben\b|beigetreten\b)/u
/* The forms read: the bare word, a bracket after it, a „- mit Ausnahme … -" aside, or both. */
const VOTE_SHAPE_RE = /^(?:einstimmig|mehrheitlich)(?:\s*\([^()]+\))?(?:\s+-\s+mit Ausnahme\b.+\s+-)?$/u

/**
 * How the committee voted, in its decision's words (05.12.2026):
 * „Einstimmig", „Mehrheitlich (gegen FPÖ, FRITZ und Grüne)", „Einstimmig,
 * mit Ausnahme der Ziffer 1 (§ 4 lit. b) mehrheitlich (gegen Grüne)".
 *
 * Tirol's Landtagsevidenz gives the vote only here: its plenary rows and the
 * Erledigung „Annahme Landtag" carry none. Measured on the 26
 * Gesetzesvorlagen in the cache (05.12.2026): 22 with the committee's
 * decision written out, each in one of these forms; the four without it
 * (two of 2025, two still before the committee) give null. A form not read
 * gives null too, and so does a vote with a deputy in it: no decision in
 * the cache has one, so its shape is not known — the row is then missing,
 * never guessed.
 */
export function tirolCommitteeVote(decision: string): string | null {
  const vote = COMMITTEE_VOTE_RE.exec(unhyphenate(decision))?.[1]?.trim()
  if (!vote || !VOTE_SHAPE_RE.test(vote) || PERSON_RE.test(vote)) return null
  const aside = /^(.+?)\s+-\s+(mit Ausnahme\b.+)\s+-$/u.exec(vote)
  const said = aside ? `${aside[1]}, ${aside[2]}` : vote
  return said.charAt(0).toUpperCase() + said.slice(1)
}

/* The draft's documents, then the Vorlage's — titled as Kärnten's are (`kaernten.ts`), which the reasoning service reads. */
const DRAFT_DOC: [RegExp, string][] = [
  [/^Begutachtungsentwurf$/, 'Entwurf'],
  [/^Begutachtungsentwurf\/Erläuternde Bemerkungen$/, 'Erläuterungen'],
  [/^Begutachtungsentwurf\/Textgegenüberstellung$/, 'Textgegenüberstellung'],
  [/^Begutachtungsentwurf\/Leicht Lesen$/, 'Leicht Lesen'],
  [/^Regierungsvorlage$/, 'Regierungsvorlage'],
  [/^Regierungsvorlage\/Erläuternde Bemerkungen$/, 'Regierungsvorlage, Erläuterungen'],
]

/**
 * An Anlage of the text the Landtag passed, filed apart: „Gesetz nach
 * Beschlussfassung im Landtag am 1. Juli 2026 - Anlage 1". After any
 * separator the record may set („ - ", „–", „/", with or without spaces), so
 * an Anlage is never taken for the text itself.
 */
const DECIDED_ANNEX_RE = /^Gesetz nach Beschlussfassung im Landtag\b.*?\s*[-–/]\s*Anlage\b/

/** „Anlage 1" from „Regierungsvorlage/Anlage 1" or „Gesetz nach Beschlussfassung … - Anlage 1"; the whole title where it names none. */
function annexName(label: string): string {
  return /\bAnlage\b.*$/.exec(label)?.[0].trim() ?? label
}

/**
 * The Landtag's page of one Gegenstand → the draft's documents, its
 * Stellungnahmen, its way through the Landtag and the station it reached.
 */
export function parseTirolRecord(html: string, recordUrl: string): TirolRecord {
  const at = html.indexOf('id="contentwrapper"')
  // PrimeFaces sets a <script> inside each document's cell.
  const page = (at >= 0 ? html.slice(at) : html).replace(/<script\b[\s\S]*?<\/script>/g, '')
  const f = fields(page)
  const gz = f.get('GZ') ?? ''
  if (!/<h2[^>]*>\s*Allgemein\s*<\/h2>/.test(page) || !/^\d+\/20\d{2}$/.test(gz)) {
    throw new LandSourceError('t', 'Landtagsseite ohne Geschäftszahl')
  }
  const t = tables(page)
  const labels = (t.get('Dokumente') ?? []).map((r) => r[0] ?? '').filter(Boolean)
  const docUrl = (label: string) => tirolDocumentUrl(recordUrl, label)

  const documents: LandDocument[] = []
  for (const [re, title] of DRAFT_DOC) {
    const label = labels.find((l) => re.test(l))
    if (label) documents.push({ title, url: docUrl(label) })
  }
  const statements: LandStatement[] = labels.filter((l) => /^Stellungnahme\s+\S/.test(l)).map((l, i) => landStatement(submitterOfLabel(l), null, recordUrl, i + 1))

  const type = f.get('Typ') ?? ''
  const filedAt = dottedDate(f.get('Einbringerdatum'))
  const kundmachungAt = dottedDate(f.get('Kundmachungsdatum'))
  const lgblNr = /(\d+\/20\d{2})/.exec(f.get('LGBl Nr.') ?? '')?.[1]
  const lgbl = lgblNr ? `LGBl. Nr. ${lgblNr}` : null
  const isVorlage = /^Regierungsvorlage\b/.test(type)

  const procedure: LandProcedureStep[] = []
  const vorlage = labels.find((l) => /^Regierungsvorlage$/.test(l))
  // Anlagen filed apart, „Regierungsvorlage/Anlage 1", „Gesetz nach Beschlussfassung … - Anlage 1"
  // (2026-271, 2026-277 of the 20 decided texts on 12.12.2026): the step names them, no comparison reads them.
  const annexesOf = (re: RegExp) => labels.filter((l) => re.test(l)).map((l) => ({ label: l, name: annexName(l), url: docUrl(l) }))
  const rvAnnexes = annexesOf(/^Regierungsvorlage\s*\/\s*Anlage\b/)
  // No document listed (573 on 23.10.2026), no link: the step's address is
  // the Vorlage's text (`texts/stations.ts`), and the record page read as its
  // PDF could only fail. The draft's own link opens the record.
  if (isVorlage) procedure.push({ date: filedAt, label: `Regierungsvorlage, GZ ${gz}, eingebracht`, url: vorlage ? docUrl(vorlage) : null, station: 'rv', ...(vorlage && rvAnnexes.length ? { annexes: rvAnnexes } : {}) })
  const erledigungen = (t.get('Erledigungen') ?? []).map(([date, art, sitting]) => ({ date: dottedDate(date), art: art ?? '', sitting: sitting ?? '' }))
  const plenary = erledigungen.findLast((e) => /^Annahme Landtag$/.test(e.art))
  const committee = erledigungen.findLast((e) => /^Annahme Ausschuss$/.test(e.art))
  const behandlungen = t.get('Behandlungen') ?? []
  for (const [date, sitting, decision] of behandlungen) {
    // A plenary sitting stands once per day it had the item on its agenda,
    // and without a word of what it did: the Erledigung below says that.
    if (!decision && sitting && (sitting === plenary?.sitting || procedure.some((s) => s.label === sitting))) continue
    const label = [sitting, decision ? tirolDecisionText(decision) : decision].filter(Boolean).join(': ')
    if (label) procedure.push({ date: dottedDate(date), label, url: null })
  }
  // The committee that passed it: its row of the same sitting.
  const committeeDecision = committee ? behandlungen.findLast(([, sitting, decision]) => sitting === committee.sitting && decision)?.[2] : undefined
  // The text the Landtag passed, never one of its Anlagen („… - Anlage 1").
  const beschluss = labels.find((l) => /^Gesetz nach Beschlussfassung im Landtag\b/.test(l) && !DECIDED_ANNEX_RE.test(l))
  const beschlussAnnexes = annexesOf(DECIDED_ANNEX_RE)
  // The committee's „Bericht und Antrag": a page of reasoning and the motion, no law text
  // (eight of eight read, 2025–2026, 12.12.2026: `LAND_COMMITTEE_TEXT`), so it is linked,
  // never compared. Its day is the committee's Annahme. Its number is the Vorlage's GZ.
  // The label ends with what the link covers (`linkText`): the row reads „Bericht und Antrag, GZ …".
  const reportLabel = labels.find((l) => /^Bericht und Antrag$/.test(l))
  const report: LandProcedureStep | null = isVorlage && reportLabel
    ? { date: committee?.date ?? null, label: `Bericht und Antrag, GZ ${gz}`, linkText: `und Antrag, GZ ${gz}`, url: docUrl(reportLabel) }
    : null
  if (plenary) procedure.push({ date: plenary.date, label: `Annahme im Landtag, ${plenary.sitting}`, url: beschluss ? docUrl(beschluss) : null, station: 'parlament', ...(beschluss && beschlussAnnexes.length ? { annexes: beschlussAnnexes } : {}) })
  if (lgbl) procedure.push({ date: kundmachungAt, label: `Kundmachung im Landesgesetzblatt ${lgbl}`, url: lgblEliUrl('TI', lgbl), station: 'bgbl' })
  procedure.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))

  let stage: LandStage | null = null
  if (lgbl) stage = { station: 'bgbl', label: 'Kundgemacht', detail: lgbl, date: kundmachungAt, url: lgblEliUrl('TI', lgbl) }
  else if (plenary) stage = { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: plenary.date }
  else if (isVorlage) stage = { station: 'rv', label: 'Regierungsvorlage', detail: filedAt ? `eingebracht am ${filedAt.split('-').reverse().join('.')}` : null, date: filedAt }

  const landtag: LandLandtag | null = isVorlage
    ? {
        committee: /Sitzung des (.+?) am \d/.exec(committee?.sitting ?? '')?.[1]?.replace(/^Ausschusses/, 'Ausschuss').replace(/^Finanzausschusses/, 'Finanzausschuss') ?? null,
        subcommittee: false,
        report,
        motions: [],
        // The record gives the plenary's vote nowhere: null, and the page says so (`landVoteGapDe`).
        decision: plenary ? { date: plenary.date, vote: null } : null,
        committeeVote: committeeDecision ? tirolCommitteeVote(committeeDecision) : null,
      }
    : null

  return { title: f.get('Betreff')?.replace(/^ein\s+/, '') ?? '', type, gz, filedAt, kundmachungAt, lgbl, documents, statements, procedure, landtag, stage }
}

/* ------------------------------------------------------------------ *
 * The documents (see the module's head)
 * ------------------------------------------------------------------ */

/**
 * Whether a URL is a Tirol document in the form `tirolDocumentUrl` makes it.
 * Never fetched (15.12.2026, the module's head): the tests hold the
 * documents the record names to this form.
 */
export function isTirolDocumentUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.origin === LTE && u.pathname === '/public/ggs/risLink.xhtml' && u.hash.startsWith('#dok=')
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ *
 * Verordnungen (24.10.2026)
 * ------------------------------------------------------------------ *
 *
 * Not on the Land's site: its page „Verordnungsentwürfe in Begutachtung"
 * sends the reader to the IFG-Informationsregister on data.gv.at, search
 * term „Verordnungsbegutachtungen Tirol". One dataset per draft, with the
 * draft, its Erläuterungen, the cover letter and the Stellungnahmen as
 * distributions (CC BY 4.0, `dokumente.tirol.gv.at`), the department that
 * takes Stellungnahmen as `contact_point`. The licence stands at each
 * distribution, not at the dataset: read on 26.12.2026, every one of the 597
 * distributions in the register names
 * `http://creativecommons.org/licenses/by/4.0/`. The reader does not read
 * that field; `/quellen#tirol-verordnungen` rests on this reading.
 *
 * Measured 23.10.2026: 174 datasets under the term — 16 of the
 * Landesregierung, 158 traffic ordinances of the Bezirkshauptmannschaften
 * (road works, speed limits), which are no drafts of Landesrecht and are
 * not read. THE REGISTER HAS NO FRIST: no field, and the dates in the
 * documents are as often the Verordnung's own deadlines („bis spätestens
 * 30. September 2029") as the Begutachtung's. So a draft here carries
 * `fristUnknown` and the date it entered the register, and no `deadline`
 * the monitor would have to guess.
 */

export const TIROL_VO_SEARCH = 'https://www.data.gv.at/api/hub/search/search'
const TIROL_VO_TERM = '"Verordnungsbegutachtungen Tirol"'
export const TIROL_VO_PAGE = 'https://www.tirol.gv.at/buergerservice/landesgesetze-verordnungen-und-richtlinien/verordnungsentwuerfe-in-begutachtung/'

/**
 * The register whole, in one request (26.12.2026: 137 datasets, 640 KB).
 * Never in pages: their order does not hold (the search answered unsorted
 * to the `sort` this reader sent, `modified%2Bdesc`), and each page would be
 * cached for itself, so two of them can be hours apart. On 25. and
 * 26.12.2026 one draft stood in the list twice that way and another was
 * missing.
 */
export const TIROL_VO_REGISTER = `${TIROL_VO_SEARCH}?${new URLSearchParams({ q: TIROL_VO_TERM, filter: 'dataset', limit: '1000', page: '0' })}`

export interface TirolVoDraft {
  draft: LandConsultation
  statements: LandStatement[]
  email: string | null
  /** The department, „Amt der Tiroler Landesregierung - Abteilung …". */
  recipient: string | null
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the register's envelope */
/**
 * The register's answer → its datasets, each once. With fewer than it
 * counts it is refused: a draft would be missing without a word.
 */
export function parseTirolVoSearch(json: any): any[] {
  const result = json?.result
  if (!result || !Array.isArray(result.results) || typeof result.count !== 'number') {
    throw new LandSourceError('t', 'Informationsregister ohne Trefferliste')
  }
  const byId = new Map<unknown, any>(result.results.map((x: any) => [x?.id, x]))
  if (byId.size < result.count) throw new LandSourceError('t', `Informationsregister: ${byId.size} von ${result.count} gelesen`)
  return [...byId.values()]
}

/** „Stellungnahme Arbeiterkammer Tirol,   Änderung der …" → „Arbeiterkammer Tirol". */
function submitterOf(title: string): string {
  return submitterOfLabel(title).split(/\s*,\s*|\s+zu[rm]?\s+/)[0]!.trim()
}

/**
 * One dataset → a draft of the Landesregierung; null for anything else
 * (a Bezirkshauptmannschaft's ordinance, a dataset not tagged as a
 * Verordnungsbegutachtung, one without a document: no file, or every file's
 * title opens with „Stellungnahme", as before 05.12.2026).
 */
export function tirolVoOf(x: any): TirolVoDraft | null {
  const tagged = Array.isArray(x?.keywords) && x.keywords.some((k: any) => k?.id === 'verordnungsbegutachtungen-tirol')
  const contact = x?.contact_point?.[0]
  const office = typeof contact?.name === 'string' ? contact.name.trim() : ''
  if (!tagged || !/^Amt der Tiroler Landesregierung\b/.test(office) || !/^[0-9a-f]{32}$/.test(String(x?.id))) return null
  const files = (Array.isArray(x.distributions) ? x.distributions : []).flatMap((d: any) => {
    const url = safeExternalUrl(d?.access_url?.[0])
    const title = typeof d?.title?.de === 'string' ? d.title.de.replace(/\s+/g, ' ').trim() : ''
    return url ? [{ title: title || 'Dokument', url }] : []
  }) as { title: string; url: string }[]
  /* A Stellungnahme is a file whose title carries the word anywhere, as a
   * word of its own (05.12.2026): „AK Tirol Stellungnahme" and „Gemeindeverband
   * Tirol; Stellungnahme" stood among the documents, where the draft's text is
   * looked for — and statement texts are linked, never read. Named only where
   * the title opens with the word; elsewhere the submitter is not read off it.
   *
   * Where that would leave no document, the rule before it reads the dataset:
   * a Stellungnahme is a file whose title OPENS with the word. A draft's own
   * file titled with the word, say „Verordnungsentwurf zur Stellungnahme", as
   * its only file would otherwise take the draft off the list it stood on
   * before; none of the 223 distinct titles recorded on 05.12.2026 is so. The
   * page lists and links such a file as a document and reads nothing of it
   * (`COMPANION_RE` in texts/read.ts holds the word, so it is no candidate);
   * the archive job withholds it by its own rule either way. */
  const byWord = files.some((f) => !STATEMENT_WORD_RE.test(f.title))
  // The singular, in any of its spellings: „Stellungnahmen der Gemeinden" names no one submitter.
  const opensWithIt = (title: string) => {
    const word = STATEMENT_WORD_RE.exec(title)
    return word?.index === 0 && !/n$/i.test(word[0])
  }
  const isStatement = (title: string) => (byWord ? STATEMENT_WORD_RE.test(title) : opensWithIt(title))
  const documents: LandDocument[] = files.filter((f) => !isStatement(f.title))
  if (!documents.length) return null
  const page = `https://www.data.gv.at/katalog/datasets/${x.id}`
  const statements: LandStatement[] = files.filter((f) => isStatement(f.title)).map((f, i) =>
    landStatement(opensWithIt(f.title) ? submitterOf(f.title) : null, f.url, page, i + 1, submitterOfLabel(f.title)))
  const raw = typeof x.title?.de === 'string' ? x.title.de.replace(/\s+/g, ' ').trim() : ''
  const title = raw.replace(/^Begutachtung\s+/i, '').replace(/[,;]?\s*(?:–\s*)?Begutachtung(?:sverfahren)?\s*$/i, '').trim() || raw
  const issued = /^(\d{4}-\d{2}-\d{2})/.exec(String(x.catalog_record?.issued ?? x.issued ?? ''))?.[1] ?? null
  const email = /^(?:mailto:)?([^\s@]+@[^\s@]+)$/.exec(String(contact?.email ?? ''))?.[1] ?? null
  return {
    draft: {
      id: `t-v${x.id}`,
      land: 't',
      kind: 'verordnung',
      title,
      // The day it entered the register: the day the public could read it.
      startedAt: issued,
      deadline: null,
      fristUnknown: 'notPublished',
      url: page,
      documents,
      active: false,
    },
    statements,
    email,
    recipient: office || null,
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
