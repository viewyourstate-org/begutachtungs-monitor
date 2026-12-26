/**
 * Vorarlberg's pages per Gesetzesvorhaben (26.12.2026): what became of a
 * draft, on one page of the Land per law — the draft with its documents, the
 * „Externe Stellungnahmen", the Regierungsvorlage, the Gesetzesbeschluss and
 * the Landesgesetzblatt. The Land lists them under „Laufende und kürzlich
 * abgeschlossene Gesetzesvorhaben"; the page of the running Begutachtungen
 * (`vorarlberg.ts`) stays the source of the Frist of a draft not yet there.
 *
 * PURE MODULE: the pages come in, parsed facts go out; the reader in
 * `sources.ts` fetches and caches.
 *
 * READ BY THE LINKS' LABELS, not by the headings above them: over the 35
 * pages of 26.12.2026 a heading was misspelt twice and missing once, a label
 * never. A link is a document only under one of the Land's own labels; any
 * other is counted (`unknownDocuments`), and neither its label nor its
 * address goes anywhere: it could be a person's.
 *
 * NO NAME LEAVES THIS MODULE BUT AN ORGANISATION'S (`statements.ts`). A
 * Stellungnahme's label and its file are named after its submitter: without
 * a name, the row leads to the Land's page. An organisation keeps its file
 * only where the file's name says nothing the printed name does not
 * (`saysMore`: twelve of 163 do, some a person's name). No error here quotes
 * a label or an address.
 *
 * TWO LAWS OF ONE BEGUTACHTUNG (`furtherLaws`): the Land gives each law a
 * page of its own and files both under the folder of the one draft; the
 * second has no Frist and points to the first („siehe auch").
 *
 * A PROJECT WITHOUT A DRAFT, from a Selbstständiger Antrag, had no
 * Begutachtung: it is read and brings no row.
 */
import type { LandConsultation, LandDocument, LandLandtag, LandLawOfDraft, LandProcedureStep, LandStatement } from '#shared/types'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../parliament/htmlText'
import { landDate } from './draftKind'
import { LandEntryError, LandSourceError } from './gate'
import { isLawEntry } from './landLaws'
import { sameMatter, type LgblEntry } from './lgblSearch'
import { landStatement, namedSubmitter } from './statements'
import { VBG_DOCUMENT_RE, VBG_ORIGIN, VBG_TGU_TITLE, vbgDeadline, vbgText } from './vorarlberg'

export const VBG_PROJECTS = `${VBG_ORIGIN}/laufende-gesetzesvorhaben`

/** An entry of the Land's list: one Gesetzesvorhaben, one page. */
export interface VbgListed {
  title: string
  url: string
  /** Under „Kürzlich abgeschlossene Gesetzesvorhaben". */
  closed: boolean
}

/**
 * The list → its entries, in its order, one per page: under both headings,
 * the closed one holds. Held to its two headings, an entry under them and an
 * address on the Land's own site for every one.
 */
export function parseVbgProjects(html: string): VbgListed[] {
  const running = html.search(/<h2>\s*Derzeit laufende Gesetzesvorhaben/)
  const closed = html.search(/<h2>\s*Kürzlich abgeschlossene Gesetzesvorhaben/)
  if (running < 0 || closed < running) throw new LandSourceError('vbg', 'Überschriften der Gesetzesvorhaben fehlen')
  const entries = (part: string, isClosed: boolean) => part.split('<div class="avlr-standard-ap-mit-bild">').slice(1).map((block): VbgListed => {
    const href = /<a\s[^>]*href="([^"]+)"/.exec(block)?.[1]
    const title = vbgText(/<h3>([\s\S]*?)<\/h3>/.exec(block)?.[1] ?? '')
    const url = href ? new URL(decodeEntities(href), VBG_ORIGIN) : null
    if (!title || url?.origin !== VBG_ORIGIN || !url.pathname.startsWith('/-/')) throw new LandEntryError('vbg', 'Eintrag der Gesetzesvorhaben nicht lesbar')
    return { title, url: url.href, closed: isClosed }
  })
  const byPage = new Map([...entries(html.slice(running, closed), false), ...entries(html.slice(closed), true)].map((e) => [e.url, e]))
  if (!byPage.size) throw new LandSourceError('vbg', 'Liste der Gesetzesvorhaben ohne Eintrag')
  return [...byPage.values()]
}

/** One page, read. */
export interface VbgProject {
  /** The folder of the draft's documents, the number the monitor carries the draft under (`vorarlberg.ts`); null without a Begutachtung. */
  number: string | null
  deadline: string | null
  /** The draft's documents, the main text first. */
  documents: LandDocument[]
  statements: LandStatement[]
  vorlage: { nr: string; text: string; bericht: string | null } | null
  /** The Selbstständiger Antrag the law came from instead, „5/2026". */
  antrag: string | null
  beschluss: { nr: string; url: string } | null
  lgbl: { nr: string; date: string; url: string } | null
  /** Documents the reader cannot place: under a label it does not know, without one, on another host, or a second of a kind the page has once. */
  unknownDocuments: number
}

/** The draft's own three documents; the „Kunsttext" is the Land's Textgegenüberstellung (`vorarlberg.ts`). */
const DRAFT_LABELS = new Map([
  ['Begutachtungsentwurf', 'Begutachtungsentwurf'],
  ['Erläuternde Bemerkungen', 'Erläuternde Bemerkungen'],
  ['Kunsttext', VBG_TGU_TITLE],
])
const VORLAGE_RE = /^Regierungsvorlage (\d+\/\d{4})(?: -)? Teil ([AB])$/
const BESCHLUSS_RE = /^Gesetzesbeschluss (\d+\/\d{4})$/
/** The whole Vorlage once more, both parts in one file. */
const BEILAGE_RE = /^Beilage \d+\/\d{4}$/
const ANTRAG_RE = /^Selbstständiger Antrag (\d+\/\d{4})$/
const LGBL_RE = /^Landesgesetzblatt Nr\. (\d+\/\d{4}) vom (\d{1,2}\. \p{L}+ \d{4})$/u

/** Words of a file's name that say nothing beside the submitter's. */
const FILE_WORDS = new Set(['stellungnahme', 'stn', 'pdf', 'doc', 'docx', 'zum', 'zur', 'und', 'der', 'die', 'des', 'für', 'innen'])
const wordsOf = (s: string) => s.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean)

/**
 * Whether a file's name carries a word the printed name does not: it could
 * name the person who wrote for the organisation. Held against what the row
 * prints, never against the label: `namedSubmitter` cuts a person off a
 * label („Gemeinde X, Bgm. …"), and the file says the name all the same.
 * Every word counts, a surname can have two letters.
 */
function saysMore(file: string, name: string): boolean {
  let words: string[]
  try {
    words = wordsOf(decodeURIComponent(file.replace(/\+/g, ' ')))
  } catch {
    return true
  }
  const known = new Set(wordsOf(name))
  return words.some((w) => !known.has(w) && !FILE_WORDS.has(w))
}

/** The Stellungnahmen in the Land's order, one per file (a label can be set in two links to one file). */
function statementsOf(links: readonly { url: string; label: string }[], pageUrl: string): LandStatement[] {
  const labels = new Map<string, string>()
  for (const l of links) labels.set(l.url, [labels.get(l.url), l.label].filter(Boolean).join(' '))
  return [...labels].map(([url, label], i) => {
    const name = namedSubmitter(label)
    const file = VBG_DOCUMENT_RE.exec(new URL(url).pathname)?.[2]
    // Never the file of an unnamed one: its address ends in an id, behind the file's name.
    return landStatement(name, name && file && !saysMore(file, name) ? url : null, pageUrl, i + 1)
  })
}

/**
 * A link into a document library: the document's address and folder, `url`
 * null where it is not the Land's own (another host, a form of address the
 * reader does not know). Null for any other link of the article.
 */
function documentLink(href: string): { url: string; folder: string } | { url: null; folder: null } | null {
  let link: URL
  try {
    link = new URL(href, VBG_ORIGIN)
  } catch {
    return null
  }
  if (!link.pathname.startsWith('/documents/')) return null
  const folder = link.host === new URL(VBG_ORIGIN).host ? VBG_DOCUMENT_RE.exec(link.pathname)?.[1] : undefined
  const url = folder ? safeExternalUrl(`${VBG_ORIGIN}${link.pathname}${link.search}`) : null
  return folder && url ? { url, folder } : { url: null, folder: null }
}

/**
 * One entry's page → its facts. The gate: the article is there, and it holds
 * a Begutachtung (a draft in its folder, with a Frist or the pointer to the
 * project that has it) or a Selbstständiger Antrag. A page that fails it was
 * not read (`LandEntryError`). One without the article that does not carry
 * the entry's title either may be a maintenance page: it did not answer
 * (`LandSourceError`). Either way the entry alone is missing, never the list.
 */
export function parseVbgProject(html: string, { title, url: pageUrl }: Pick<VbgListed, 'title' | 'url'>): VbgProject {
  const start = html.indexOf('<div class="basis-artikel-content">')
  if (start < 0) {
    throw vbgText(html).includes(title)
      ? new LandEntryError('vbg', 'Seite eines Gesetzesvorhabens ohne den Artikel, den der Monitor kennt')
      : new LandSourceError('vbg', 'Seite eines Gesetzesvorhabens ohne Inhalt')
  }
  // The page's „Downloads" repeat the documents after the article.
  const end = html.indexOf('<div class="contacts', start)
  const body = html.slice(start, end > 0 ? end : undefined)

  const documents: LandDocument[] = []
  const statements: { url: string; label: string }[] = []
  const vorlage: Partial<Record<'A' | 'B', { nr: string; url: string }>> = {}
  let number: string | null = null
  let antrag: string | null = null
  let beschluss: VbgProject['beschluss'] = null
  let lgbl: VbgProject['lgbl'] = null
  let unknownDocuments = 0
  let inStatements = false

  for (const [, , heading, href, inner] of body.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>|<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    if (heading !== undefined) {
      inStatements = /Stellungnahme/i.test(vbgText(heading))
      continue
    }
    const link = documentLink(decodeEntities(href!))
    if (!link) continue
    const label = vbgText(inner!).replace(/\.pdf$/i, '')
    const { url, folder } = link
    if (!label || !url) {
      unknownDocuments++
      continue
    }
    const rv = VORLAGE_RE.exec(label)
    const gb = BESCHLUSS_RE.exec(label)
    const sa = ANTRAG_RE.exec(label)
    const lg = LGBL_RE.exec(label)
    const day = lg ? landDate(lg[2]!) : null
    if (!inStatements && DRAFT_LABELS.has(label)) {
      if (label === 'Begutachtungsentwurf') number ??= folder
      documents.push({ title: DRAFT_LABELS.get(label)!, url })
    } else if (rv) {
      const part = rv[2] as 'A' | 'B'
      if ((vorlage[part] ??= { nr: rv[1]!, url }).nr !== rv[1]) unknownDocuments++
    } else if (gb) {
      if ((beschluss ??= { nr: gb[1]!, url }).nr !== gb[1]) unknownDocuments++
    } else if (sa) antrag ??= sa[1]!
    else if (lg && day) {
      if ((lgbl ??= { nr: `LGBl. Nr. ${lg[1]}`, date: day, url }).nr !== `LGBl. Nr. ${lg[1]}`) unknownDocuments++
    } else if (inStatements) statements.push({ url, label })
    else if (!BEILAGE_RE.test(label)) unknownDocuments++
  }
  // Teil B is the Bericht; without its Teil A the Vorlage itself is not read.
  if (vorlage.B && vorlage.B.nr !== vorlage.A?.nr) unknownDocuments++

  // „siehe auch Gesetz über …": the draft and its Frist stand on that law's page.
  const pointsOn = /siehe auch(?:\s|&nbsp;|<(?!a\s)[^>]+>)*<a\s[^>]*href="https:\/\/vorarlberg\.at\/-\//.test(body)
  const deadline = vbgDeadline(body)
  if (number ? !deadline && !pointsOn : !antrag) throw new LandEntryError('vbg', 'Seite eines Gesetzesvorhabens ohne lesbare Begutachtung')
  return {
    number,
    deadline,
    documents,
    statements: statementsOf(statements, pageUrl),
    vorlage: vorlage.A ? { nr: vorlage.A.nr, text: vorlage.A.url, bericht: vorlage.B?.nr === vorlage.A.nr ? vorlage.B.url : null } : null,
    antrag,
    beschluss,
    lgbl,
    unknownDocuments,
  }
}

/** A project of the list with its page read. */
export type VbgRead = VbgListed & { project: VbgProject }

/** One Begutachtung: the project with its Frist, and those whose law came of the same draft. */
export interface VbgBegutachtung {
  number: string
  main: VbgRead
  further: VbgRead[]
}

/**
 * The projects grouped by their draft, in the list's order; the one that
 * carries the Frist leads. A project from a Selbstständiger Antrag brings
 * none. A second law's page points to the first's for the Frist: with that
 * one unread (`whole` false) the draft is left out, whose own page the
 * unread entries name, rather than shown as the second law's alone.
 */
export function vbgBegutachtungen(read: readonly VbgRead[], whole: boolean): VbgBegutachtung[] {
  const groups = new Map<string, VbgRead[]>()
  for (const r of read) if (r.project.number) groups.set(r.project.number, [...(groups.get(r.project.number) ?? []), r])
  return [...groups].flatMap(([number, group]) => {
    const main = group.find((r) => r.project.deadline) ?? (whole ? group[0]! : null)
    return main ? [{ number, main, further: group.filter((r) => r !== main) }] : []
  })
}

/** How far a project came, and why nobody can say where it is `'unknown'` (`LandConsultation.stageGap`). */
type Stand = Pick<LandLawOfDraft, 'stage' | 'stageGap' | 'lgblSearch'>

const UNREADABLE: Stand = { stage: 'unknown', stageGap: 'unreadable' }

/**
 * How far a project came, from the Land's own page and RIS's index.
 *
 * The page's Landesgesetzblatt is held against RIS where RIS has it: the law
 * must name the same Vorlage, or be about the same matter; one that is
 * neither is a slip of the page. RIS not read, or not holding the number
 * yet, leaves the Land's line as it stands, and says so (`from`). So is a
 * Beschluss under another number than its Vorlage's: the two share one in
 * the Landtag (29 of 29).
 *
 * A page without a Landesgesetzblatt proves none: it is kept by hand and can
 * be weeks behind. The law that names the project's Vorlage or Antrag in RIS
 * is its Landesgesetzblatt.
 */
export function vbgStage({ title, closed, project: p }: VbgRead, index: readonly LgblEntry[] | null): Stand {
  const item = p.vorlage?.nr ?? p.antrag
  if (item && p.beschluss && p.beschluss.nr !== item) return UNREADABLE
  const laws = (index ?? []).filter(isLawEntry)
  const ofItem = item ? laws.filter((e) => e.meta.vorlage === item || e.meta.antrag === item) : []
  if (p.lgbl) {
    const ris = laws.find((e) => e.nr === p.lgbl!.nr)
    if (ris && !ofItem.includes(ris) && !sameMatter(title, ris.titel)) return UNREADABLE
    return { stage: { station: 'bgbl', label: 'Kundgemacht', detail: p.lgbl.nr, date: ris?.datum ?? p.lgbl.date, url: ris?.url ?? p.lgbl.url, from: ris ? 'ris' : 'land' } }
  }
  const found = ofItem.find((e) => sameMatter(title, e.titel)) ?? ofItem[0]
  if (found) return { stage: { station: 'bgbl', label: 'Kundgemacht', detail: found.nr, date: found.datum, url: found.url, from: 'ris' } }
  if (p.unknownDocuments && (closed || (!item && !p.beschluss))) return UNREADABLE
  // Without RIS nobody can say that no law came of it.
  if (closed) return index ? { stage: 'unknown', stageGap: 'noLaw' } : { stage: 'unknown' }
  // The Land's page gives neither the day of the Beschluss nor the Vorlage's.
  if (p.beschluss) return { stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: null } }
  if (p.vorlage) return { stage: { station: 'rv', label: 'Im Landtag', detail: `Nr. ${p.vorlage.nr}`, date: null } }
  return { stage: null }
}

/** `vbgStage`, and what RIS alone could say of it (the Kundmachung, its text, the day of the Beschluss) as open while it does not answer. */
function standOf(r: VbgRead, index: readonly LgblEntry[] | null): Stand {
  const stand = vbgStage(r, index)
  const { stage } = stand
  const passed = stage === 'unknown' || stage?.station === 'parlament' || stage?.station === 'bgbl'
  return !index && passed ? { ...stand, lgblSearch: 'nicht-abrufbar' } : stand
}

/** A Begutachtung as a draft of the lists. `placedAt` where the Land's page gives no Frist any more: only the second law's page is left. */
export function vbgDraftOf(b: VbgBegutachtung, index: readonly LgblEntry[] | null): LandConsultation {
  const { title, url, project: p } = b.main
  const stand = standOf(b.main, index)
  const { stage } = stand
  const further = b.further.map((r): LandLawOfDraft => ({ title: r.title, url: r.url, vorlage: r.project.vorlage?.nr ?? null, ...standOf(r, index) }))
  return {
    id: `vbg-${b.number}`,
    land: 'vbg',
    kind: 'gesetz',
    title,
    startedAt: null,
    deadline: p.deadline,
    ...(p.deadline ? {} : { fristGap: 'firstLaw' as const }),
    ...(!p.deadline && stage && stage !== 'unknown' && stage.date ? { placedAt: stage.date } : {}),
    url,
    documents: p.documents,
    active: false,
    ...stand,
    ...(further.length ? { furtherLaws: further } : {}),
  }
}

/**
 * The steps after the Begutachtung, and the Landtag's Beschluss with the day
 * RIS gives a law kundgemacht. Where the stage is unknown, the documents the
 * page links are steps all the same, without the Landesgesetzblatt.
 */
export function vbgProcedure(r: VbgRead, stage: LandConsultation['stage'], index: readonly LgblEntry[] | null): { procedure: LandProcedureStep[] | null; procedureFrom: 'project'; landtag: LandLandtag | null } {
  const { vorlage, beschluss } = r.project
  const lgbl = stage && stage !== 'unknown' && stage.station === 'bgbl' ? stage : null
  const decidedAt = (lgbl && index?.find((e) => e.nr === lgbl.detail)?.meta?.beschluss) || null
  const procedure: LandProcedureStep[] = [
    ...(vorlage
      ? [{
          date: null,
          label: `Regierungsvorlage, Nr. ${vorlage.nr}`,
          url: vorlage.text,
          station: 'rv' as const,
          ...(vorlage.bericht ? { explanations: { label: `Bericht zur Regierungsvorlage, Nr. ${vorlage.nr}`, url: vorlage.bericht } } : {}),
        }]
      : []),
    ...(beschluss ? [{ date: decidedAt, label: `Gesetzesbeschluss, Nr. ${beschluss.nr}`, url: beschluss.url, station: 'parlament' as const }] : []),
    ...(lgbl ? [{ date: lgbl.date, label: `Kundmachung, ${lgbl.detail}`, url: lgbl.url ?? null, station: 'bgbl' as const }] : []),
  ]
  return {
    procedure: procedure.length ? procedure : null,
    procedureFrom: 'project',
    landtag: beschluss || lgbl ? { committee: null, subcommittee: false, report: null, motions: [], decision: { date: decidedAt, vote: null } } : null,
  }
}

/**
 * From which day on the Land's list holds every law's draft: the oldest
 * Landesgesetzblatt among the closed projects, or null without one. The list
 * is kept by hand and drops its oldest entries; from that day on it was
 * complete on 26.12.2026, 23 of 23 laws from LGBl. Nr. 29/2025.
 */
export function vbgCoversFrom(read: readonly VbgRead[]): string | null {
  return read.flatMap((r) => (r.closed && r.project.lgbl ? [r.project.lgbl.date] : [])).sort()[0] ?? null
}
