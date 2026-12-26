/**
 * Everything the page of an Anliegen an den Bund says in words — a
 * Petition, a Bürgerinitiative, a Volksbegehren, a Petition an den
 * Bundesrat — built from its
 * `AnliegenDetail` (the rules: `docs/decisions/anliegen.md`).
 *
 * The template only places what this module returns, so a second language
 * replaces this module and not the page.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it directly.
 *
 * WHAT IT NEVER SAYS:
 *  - a private person's name: a Bürgerinitiative is „von mindestens 500
 *    Bürgerinnen und Bürgern eingebracht", whoever stands in `names[]`. The
 *    members who hand a Petition in are no private persons: they are named
 *    with their Klub, an act of their own (08.12.2026; until then by club
 *    only);
 *  - whom the committee asked for a statement: the addressee names persons
 *    (step 0), so the committee's section counts the requests and says so
 *    in a gap sentence;
 *  - „einstimmig": „alle Klubs dafür" (docs/decisions/framing.md, „Club votes");
 *  - a cause, or a verdict on an outcome. Every fact is temporal, and the
 *    states of the headline are words of one weight; no colour tells them
 *    apart (framing rule: success and shelving get one colour).
 */
import { type GapKind, gapDe, gapLabelDe } from '#shared/utils/gaps'
import { listDe } from './geltendeFassung'
import type {
  DescriptionBlock,
  AnliegenClubVote,
  AnliegenCommittee,
  AnliegenDetail,
  AnliegenKind,
  AnliegenListResponse,
  AnliegenPeriodRef,
  AnliegenRow,
  AnliegenReportRef,
  AnliegenRoot,
  AnliegenState,
  CommitteeHearing,
  ParliamentStep,
} from '#shared/types'
import {
  ANLIEGEN_KIND_LABEL,
  ANLIEGEN_SECTION_DE,
  ANLIEGEN_COUNT_FIRST_GP,
  ANLIEGEN_FIRST_LIST_GP,
  VOLKSBEGEHREN_FIRST_GP,
  anliegenCountState,
  type AnliegenCountKey,
  type AnliegenCountState,
  anliegenArrivedInGp,
  anliegenCitation,
  anliegenIsBundesrat,
  anliegenPath,
  anliegenStateOf,
  anliegenStatementFormUrl,
  anliegenSupportFormUrl,
} from '#shared/utils/anliegen'
import { BUND_ANLIEGEN_PATH } from '#shared/utils/levelPaths'
import { anliegenCitationDe, citeLineDe } from '#shared/utils/citations'
import { CLUB_NAMES } from '#shared/utils/clubs'
import type { ListGap } from '#shared/utils/draftList/notes'
import { gpNameDe, gpOfDay, gpSpanLabelDe, gpWindow, romanToInt } from '#shared/utils/gp'
import { formatDateDe, formatNumberDe } from '#shared/utils/format'
import { type CustomSpan, type DateWindow, customSpanOf, inDateWindow, orderedRange, windowDatesDe } from '#shared/utils/periodCalendar'
import { matchesQuery } from '#shared/utils/textMatch'
import type { EntryState, EntryView, SecondCount } from './entryView'
import type { DoorAction, PageDoor } from './pageDoors'
import type { RowRecord } from './parliamentRecord'
import { committeeHearingShown } from './committeeHearing'
import { PREDATES_FILING_DE, SECOND_ROUND_FROM_DE } from './spine'
import { STATEMENT_QUOTE_PARLAMENT, STATEMENT_QUOTE_SOURCE } from './statementQuote'
import { leadLinkNameDe, summaryLead, type SummaryLead } from './summaryLead'
import { type TopicChip, topicChipsFor, topicLabelDe, topicLeadDe, topicQuery } from './topics'
import { TOPIC_NONE, topicCounts, topicMatches } from '#shared/utils/topics'

// ---------------------------------------------------------------------------
// Shapes the page places
// ---------------------------------------------------------------------------

/** A link inside a line: in-site (`NuxtLink`) or to Parliament (`ExternalLink`). */
export interface AnliegenLink {
  href: string
  label: string
  external: boolean
}

/** One fact: `text`, then an optional link, then `after` — read as one phrase. */
export interface AnliegenFact {
  text: string
  link?: AnliegenLink
  after?: string
}

/** done: happened. current: the last step reached while the item still runs. open: did not happen (yet). */
export type AnliegenStepState = 'done' | 'current' | 'open'

/**
 * One step of the course. The committee's ending is an event inside the
 * committee's step, not a step of its own (as the Bundesrat's objection is
 * an event inside a draft's station), so there is no „Erledigung" row.
 */
export type AnliegenStepId = 'eintragung' | 'eingebracht' | 'ausschuss' | 'nationalrat' | 'fachausschuss' | 'erste-lesung' | 'bundesrat'

/**
 * A row of the rail: the step's name and its SUMMARY — at most one or two
 * plain facts, the outcome or the date. Everything else about the step
 * stands in its section (`AnliegenStationSection`), which the row links to.
 */
export interface AnliegenRailRow {
  id: AnliegenStepId
  name: string
  state: AnliegenStepState
  /** The yellow dot: the last step reached. Exactly one per rail. */
  marked: boolean
  /** The summary: plain facts, no links — the row itself is the link. */
  facts: AnliegenFact[]
  /** The step's section on the page (`#ausschuss`), exactly where one renders; null otherwise. */
  href: string | null
  /** The state in a word for a screen reader — never the dot alone. */
  announce: string
}

/**
 * A gap sentence of the page (`shared/utils/gaps.ts`, `GapNote`): the lead
 * word's kind, then the thing not shown and why, as a fact (a link only
 * where the sentence points to where it stands). It stands at the step it
 * qualifies, never in a chapter of its own (06.12.2026, maintainer: „Was
 * diese Seite nicht zeigt" went, as „Was diese Seite nicht sagt" on
 * /rechtslage on 04.12.2026, because it stood far from the facts it
 * qualified).
 */
/** A gap sentence: its lead word's kind and its text after it. */
export interface AnliegenGapNote extends AnliegenFact {
  kind: GapKind
}

/** A gap of a section, which stands as a row of its frame. */
export interface AnliegenGap extends AnliegenGapNote {
  /**
   * The row it stands as in the section's frame (12.12.2026, maintainer):
   * named after what is missing, its value the gap sentence with its lead
   * word, so it stands at the facts it qualifies instead of under the
   * credit line.
   */
  title: string
}

/** A gap sentence as plain text, lead word first, as a test reads it; on the page it stands under its row's title (`AnliegenGap.title`). */
export function gapText(g: AnliegenGapNote): string {
  return gapDe(g.kind, factText(g))
}

/**
 * One fact row of a station section: a name, and the fact line under it
 * (`FactList`). The step's debates and articles are no rows: they stand
 * under the facts, in the section's `record` (08.12.2026).
 */
export interface AnliegenSectionRow {
  key: string
  title: string
  facts: AnliegenFact[]
  /**
   * The committee heard Auskunftspersonen (08.12.2026), said under this row
   * (`CommitteeHearingNote`): the row that links the report, or, in a
   * Petition's or Bürgerinitiative's first committee, its deliberation, with
   * the Sammelbericht linked as the source. Only where `heard` is true.
   */
  hearing?: { value: CommitteeHearing; sammelbericht: AnliegenLink | null }
}

/**
 * The section of one step reached: the same name as its rail row, so the
 * rail is the page's table of contents. Its rows carry what the rail's
 * summary leaves out — the sittings, the vote, the report's link.
 */
export interface AnliegenStationSection {
  id: AnliegenStepId
  /** The element id the rail row links to. */
  anchor: string
  heading: string
  rows: AnliegenSectionRow[]
  /**
   * A sentence that explains the step rather than reports it (what the
   * plenary votes on, the rule behind an Übermittlung, a committee without
   * an entry). Null where the step has none.
   */
  note: string | null
  /** The row the note explains, under which it stands; null where the step has no note or no such row: the note's own line under the rows. */
  noteAfter: string | null
  /**
   * What this step leaves unshown, each with its reason, as rows of the
   * step's frame after its facts (`anliegenSectionGaps`, `AnliegenGap.title`).
   * The last of the course's sections carries what became of the item
   * after it.
   */
  gaps: AnliegenGap[]
  /**
   * The credit line under the section's facts: Parliament's record for
   * every station, the Beilage under „Eintragung" where the Bundeswahlbehörde's
   * result was read from it, none under „Eintragung" otherwise (its one
   * row names and links the Innenministerium itself).
   */
  credit: { before: string; label: string; href: string } | null
  /**
   * The debates in plenary and the Parlamentskorrespondenz's articles at
   * this step (08.12.2026), under its facts as in „Im Parlament".
   */
  record: RowRecord
  /**
   * What found no step of the item, on the course's last section only and
   * null elsewhere or where nothing is left over: at its end, never dropped,
   * and under „Weitere Meldungen", because a plain „Debatte" there read as
   * the last step's.
   */
  unplaced: RowRecord | null
  /**
   * Whether its „Methode" explains the reading of a hearing: `report` or
   * `sammelbericht` where the step says one or why it cannot
   * (`committeeHearingShown`), else null.
   */
  hearing: 'report' | 'sammelbericht' | null
}

/** The headline's kind is the state's (`anliegenStateOf`). */
export type AnliegenHeadlineKind = AnliegenState['kind']

export interface AnliegenHeadline {
  kind: AnliegenHeadlineKind
  text: string
  /** The successor's page, beside the headline, for a carried-over item. */
  link: AnliegenLink | null
}

export interface AnliegenParticipationView {
  /**
   * The door as the detail page draws it (`DoorCard` via `DetailPage`'s
   * `doors`, 05.12.2026), only on an open flag of the item's own; null where
   * nothing can be done. Built here, not in the page, so the rule stays
   * testable.
   */
  door: PageDoor | null
  /** One muted line where nothing can be done (no blue anywhere then). */
  closedLine: string | null
}

export interface AnliegenCountFact {
  key: 'support' | 'statements'
  title: string
  /** The number, or „nicht lesbar" — never 0 for a count not read. */
  text: string
}

export interface AnliegenView {
  identity: { kind: string; rest: string }
  /** What „Zitieren" in the header copies (`CiteButton`): the citation, the title, Parliament's address. */
  cite: { text: string; subject: string }
  /**
   * Parliament's topics as one line under the title, „Themen: Verkehr und
   * Infrastruktur, Soziales" (08.12.2026), as on a Ministerialentwurf's
   * page, each a link into the list under that topic (`anliegenTopicLine`).
   * Never „Parlament und Demokratie". Null where no other topic was
   * assigned or the topics are unknown — neither is said.
   */
  topics: AnliegenTopicLine | null
  /**
   * A Volksbegehren's demand as the lead under its title (08.12.2026,
   * `SummaryLead`), labelled with the Beilage's own word, „Wortlaut"; „mehr"
   * leads to the whole of it in „Eingelangt" (`#wortlaut`), as a draft's
   * lead leads to „Worum geht es?". Null on the other kinds and where the
   * demand was not read.
   */
  lead: { lead: SummaryLead; href: string; linkName: string } | null
  /**
   * The whole demand for the sub-section „Wortlaut" in „Eingelangt"
   * (08.12.2026, maintainer: what there is to read stands on our side), its
   * paragraphs as `DraftDescription` draws a summary, and the Beilage it
   * was read from. Its Begründung is a row of the frame (`elsewhereRows`).
   * Null where no lead is.
   */
  wortlaut: { blocks: DescriptionBlock[]; url: string } | null
  headline: AnliegenHeadline
  railLabel: string
  /** The statements section's heading: „an den Nationalrat", for a Petition an den Bundesrat „an den Bundesrat". */
  statementsHeading: string
  rail: AnliegenRailRow[]
  /** One per step reached that has more to say than its rail row, in the rail's order. */
  sections: AnliegenStationSection[]
  /**
   * The section that holds the Stellungnahmen and the statement door: the
   * committee's, which reads them; the Einbringung's while no committee
   * holds the item yet. The window runs until the treatment ends, so on a
   * forwarded item a late one still stands here (the door's note says so).
   */
  statementsAt: AnliegenStepId
  participation: AnliegenParticipationView
  /**
   * The stages of the course no pattern recognised, counted, with
   * Parliament's page where they stand: a gap of the course as a whole, so
   * it closes the state card under the rail (`ProcedureCard` `#footer`), as
   * the EU Citizens' Initiative's unknown steps do. Null where none.
   */
  unreadStages: AnliegenGapNote | null
  seo: { title: string; description: string; ogTitle: string }
}

// ---------------------------------------------------------------------------
// Fixed copy
// ---------------------------------------------------------------------------

/** Where an item page's back link leads: the list of Anliegen (step 3 of the plan). */
export const ANLIEGEN_BACK_DE = { to: BUND_ANLIEGEN_PATH, label: 'Alle Anliegen' } as const

export const ANLIEGEN_PAGE_DE = {
  parliamentLink: 'Auf parlament.gv.at',
  railLabel: 'Das Anliegen im Nationalrat',
  railLabelBundesrat: 'Die Petition im Bundesrat',
  /** A Volksbegehren's rail starts at the Innenministerium („Eintragung"), not in the Nationalrat. */
  railLabelVolksbegehren: 'Der Weg des Volksbegehrens',
  documentsHeading: 'Dokumente',
  /** The credit line under „Eintragung" where the result was read: the Bundeswahlbehörde's finding, as the Beilage prints it. */
  registrationSource: 'Quelle: Bundeswahlbehörde, in der',
  registrationSourceLink: 'Beilage',
  /** The sub-section with a Volksbegehren's demand, named with the Beilage's own word („mit folgendem Wortlaut beantragt"). */
  wortlautHeading: 'Wortlaut',
  /** The credit line's item: the document the Wortlaut was read from. */
  wortlautSource: 'Beilage',
  statementsHeading: 'Stellungnahmen an den Nationalrat',
  statementsHeadingBundesrat: 'Stellungnahmen an den Bundesrat',
  statementsFailed: 'die Stellungnahmen. Sie stehen',
  statementsFailedLink: 'auf parlament.gv.at',
  source: 'Parlament',
} as const

/** Accusative with article, for „… zitieren" (`CiteButton`). */
const CITE_SUBJECT_DE: Readonly<Record<AnliegenKind, string>> = {
  petition: 'Die Petition',
  buergerinitiative: 'Die Bürgerinitiative',
  volksbegehren: 'Das Volksbegehren',
  'petition-bundesrat': 'Die Petition',
}

const PB_COMMITTEE = 'Ausschuss für Petitionen und Bürgerinitiativen'
const PLENARY_REPORT_NOTE = 'Der Nationalrat stimmt über den Bericht des Ausschusses ab, nicht über das einzelne Anliegen.'
/* Parliament's words: „Antrag auf Übermittlung an Volksanwaltschaft", „Antrag, der Übermittlung an die Volksanwaltschaft zuzustimmen". */
const VOLKSANWALTSCHAFT_AGREED = 'An die Volksanwaltschaft übermittelt'
const VOLKSANWALTSCHAFT_MOVED = 'Übermittlung an die Volksanwaltschaft beantragt'
/* Parliament's words: „Abstandnahme von der weiteren Verhandlung" (GP XIX–XXII). */
const ABSTANDNAHME = 'Von der weiteren Verhandlung Abstand genommen'
const WINDOW_NOTE = 'Das Fenster hat keine Frist. Es schließt, wenn die Behandlung im Nationalrat endet.'
/* Never shown so far: all 42 Petitionen an den Bundesrat are closed (15.11.2026). */
const WINDOW_NOTE_BR = 'Das Fenster hat keine Frist. Es schließt, wenn die Behandlung im Bundesrat endet.'
const BR_COMMITTEE_DEFAULT = 'Ausschuss für BürgerInnenrechte und Petitionen'
/* An addressee that does not match the strict institutional shape is never passed through (`transmissionAddressees`). */
const BR_ADDRESSEE_UNKNOWN = 'eine Stelle der Bundesverwaltung'
/* § 25 Abs. 3 GO-BR. The rule, not a claim about the item: 30 of the 31
 * Übermittlungen came 180 days or more after the Zuweisung, one
 * (22/PET-BR/2008) 118 days after it and 210 after the Einlangen
 * (15.11.2026) — why is not in the record. */
const BR_TRANSMISSION_NOTE = 'Berichtet der Ausschuss nicht binnen sechs Monaten nach der Zuweisung, leitet die Präsidentin oder der Präsident des Bundesrates die Petition an das zuständige Mitglied der Bundesregierung weiter (§ 25 Abs. 3 GO-BR).'
const SUPPORT_QUOTE = 'Die elektronische Unterstützung dient der Abbildung der politischen Interessenlage und hat für die Beratungen im Nationalrat informativen Charakter.'
/* No „mehr": whether an old item ever had the window is not read. */
const CLOSED_BOTH = 'Unterstützung und Stellungnahme sind nicht möglich.'
/* A Volksbegehren's `statementsstate` is „0" on 78 and „9 …" on 7 of 85: on
 * some it never was possible, so „nicht mehr" would claim a window it never had. */
const CLOSED_STATEMENT_VB = 'Eine Stellungnahme ist nicht möglich.'

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** A fact as plain text — what a screen reader and a test read. */
export function factText(f: AnliegenFact): string {
  return `${f.text}${f.link?.label ?? ''}${f.after ?? ''}`
}

/** „XXVIII." — a period by its number alone, where the next words name the period. */
function ordinalDe(gp: string): string {
  return `${gp}.`
}

/** „XXVIII. Gesetzgebungsperiode". */
function periodDe(gp: string): string {
  return `${ordinalDe(gp)} Gesetzgebungsperiode`
}

/** A report's citation as a link to Parliament where its address is known. */
function reportFact(before: string, report: AnliegenReportRef, after = ''): AnliegenFact {
  return report.url
    ? { text: before, link: { href: report.url, label: report.citation, external: true }, after }
    : { text: `${before}${report.citation}${after}` }
}

/** The item of another period, as a link to its page here. */
function periodRefLink(ref: AnliegenPeriodRef, kind: AnliegenKind): AnliegenLink {
  const root: AnliegenRoot = { gp: ref.gp, kind, inr: ref.inr }
  return { href: anliegenPath(root), label: anliegenCitation(root), external: false }
}

/** „1 Sitzung am …", „3 Sitzungen, zuletzt am …", and „zuletzt vertagt" behind it. */
function sittingFacts(committee: Pick<AnliegenCommittee, 'sittings'>): AnliegenFact[] {
  const n = committee.sittings.length
  const last = committee.sittings.at(-1)
  if (!n || !last) return []
  const out: AnliegenFact[] = [
    { text: n === 1 ? `1 Sitzung am ${formatDateDe(last.date)}` : `${n} Sitzungen, zuletzt am ${formatDateDe(last.date)}` },
  ]
  if (last.adjourned) out.push({ text: n === 1 ? 'vertagt' : 'zuletzt vertagt' })
  return out
}

/** „3 Stellungnahmen angefordert" — the adopted requests counted, never whom they ask. */
function requestFacts(committee: Pick<AnliegenCommittee, 'statementRequests'>): AnliegenFact[] {
  const n = committee.statementRequests.filter((r) => r.adopted).length
  if (!n) return []
  return [{ text: n === 1 ? '1 Stellungnahme angefordert' : `${n} Stellungnahmen angefordert` }]
}

/**
 * A club vote in words: „alle Klubs dafür" where no club voted against —
 * never „einstimmig", which the vote line does not say —, otherwise who was
 * for and who against; „mit Mehrheit" where Parliament records a split the
 * reader does not take into clubs.
 */
export function voteFacts(vote: AnliegenClubVote | null, majorityOnly: boolean): AnliegenFact[] {
  if (vote && vote.for.length) {
    if (!vote.against.length) return [{ text: 'alle Klubs dafür' }]
    return [{ text: `dafür: ${vote.for.join(', ')}` }, { text: `dagegen: ${vote.against.join(', ')}` }]
  }
  return majorityOnly ? [{ text: 'mit Mehrheit' }] : []
}

/**
 * Who handed a Petition in: the members by name, each with their club —
 * „Dipl.-Ing. Dr. A (GRÜNE), Mitglied des Nationalrates" — once each, in
 * Parliament's order. Handing a Petition in is the member's own act
 * (08.12.2026, `docs/decisions/legal.md`, „A holder of public office is
 * named …"). A club code the table does not know is left out rather than
 * shown as a bare letter. Where any presenter has no name (an entry without
 * a member's page), the sentence falls back to the clubs alone, as it stood
 * until then: one thing less, never a guess at who.
 */
function presentersFact(presenters: AnliegenDetail['presenters'], bundesrat: boolean): AnliegenFact | null {
  if (!presenters.length) return null
  const clubOf = (p: AnliegenDetail['presenters'][number]) => (p.club ? CLUB_NAMES[p.club] : undefined)
  const chamber = bundesrat ? 'Bundesrates' : 'Nationalrates'
  if (presenters.every((p) => p.name)) {
    const named: string[] = []
    for (const p of presenters) {
      const club = clubOf(p)
      const who = club ? `${p.name} (${club})` : p.name!
      if (!named.includes(who)) named.push(who)
    }
    return { text: `${listDe(named)}, ${named.length === 1 ? 'Mitglied' : 'Mitglieder'} des ${chamber}` }
  }
  const clubs: string[] = []
  for (const p of presenters) {
    const club = clubOf(p)
    if (club && !clubs.includes(club)) clubs.push(club)
  }
  const who = presenters.length === 1 ? `einem Mitglied des ${chamber}` : `Mitgliedern des ${chamber}`
  return { text: `${who}${clubs.length ? ` (${clubs.join(', ')})` : ''}` }
}

// ---------------------------------------------------------------------------
// The rail
// ---------------------------------------------------------------------------

/**
 * One step, in two depths: the SUMMARY the rail shows (the outcome or the
 * date, plain), and the ROWS its section shows (everything the record says
 * about the step, with links). `section: false` keeps a step without more
 * to say than its summary — the Erste Lesung, a date — off the page as a
 * section, so its rail row is no link (docs/decisions/ui.md, „A step not
 * reached gets no section", which holds for an empty one too).
 */
interface Step {
  id: AnliegenStepId
  name: string
  reached: boolean
  summary: AnliegenFact[]
  rows: AnliegenSectionRow[]
  /** `AnliegenStationSection.note`. */
  note?: string
  /** `AnliegenStationSection.noteAfter`. */
  noteAfter?: string
  section: boolean
}

/** A row only where it has a fact. */
function row(key: string, title: string, facts: AnliegenFact[]): AnliegenSectionRow[] {
  return facts.length ? [{ key, title, facts }] : []
}

/**
 * The hearing under the first of `keys` among the rows, else under the
 * last row: the sentence where the report says the committee heard
 * Auskunftspersonen, the gap where the report was not read (12.12.2026: a
 * gap row „Auskunftspersonen" of its own was undone — ui.md rejects a row
 * of its own, the report is the source and stands in that row). Nothing
 * where the report does not say so: no absence is claimed.
 */
function withHearing(
  rows: AnliegenSectionRow[],
  keys: readonly string[],
  hearing: CommitteeHearing | null | undefined,
  sammelbericht: AnliegenReportRef | null = null,
): AnliegenSectionRow[] {
  if (!hearing || hearing.heard === false) return rows
  const key = keys.find((k) => rows.some((r) => r.key === k)) ?? rows.at(-1)?.key
  const source = sammelbericht?.url ? { href: sammelbericht.url, label: sammelbericht.citation, external: true } : null
  return rows.map((r) => (r.key === key ? { ...r, hearing: { value: hearing, sammelbericht: source } } : r))
}

function assignedFact(date: string | null, again = false): AnliegenFact[] {
  return date ? [{ text: `${again ? 'neu zugewiesen' : 'zugewiesen'} am ${formatDateDe(date)}` }] : []
}

/** The adopted Entschließungen as one row: „am 27.04.2023 angenommen (86/AEA)", or undated „angenommen (6/AEA)". */
function resolutionRow(resolutions: AnliegenDetail['course']['resolutions'], dated: boolean): AnliegenSectionRow[] {
  return row(
    'entschliessungen',
    resolutions.length === 1 ? 'Entschließung' : 'Entschließungen',
    resolutions.map((r) => ({ text: dated ? `am ${formatDateDe(r.date)} angenommen (${r.ref})` : `angenommen (${r.ref})` })),
  )
}

/** A report's step taken note of, as one phrase: „Bericht 200 d.B. am 24.09.2025 zur Kenntnis genommen". */
function reportTakenNote(before: string, report: AnliegenReportRef | null, date: string): AnliegenFact {
  return report
    ? reportFact(`${before} `, report, ` am ${formatDateDe(date)} zur Kenntnis genommen`)
    : { text: `Bericht des Ausschusses am ${formatDateDe(date)} zur Kenntnis genommen` }
}

/** A fact without its link, for the rail: the row is the link, and a second target inside it is not wanted. */
function plain(f: AnliegenFact): AnliegenFact {
  return { text: factText(f) }
}

/**
 * The Bundesministerium für Inneres' table of every Volksbegehren since
 * 1945, with its Eintragungszeitraum, Eintragungen and
 * Unterstützungserklärungen (read 08.12.2026: „Essen nicht wegwerfen!",
 * 11.–18.3.2024, 126.767 Eintragungen, 99.043 Unterstützungserklärungen).
 * Linked, never read: the monitor has no interface to it.
 */
export const BMI_VOLKSBEGEHREN = 'https://www.bmi.gv.at/411/alle_volksbegehren_der_zweiten_republik.html'

/**
 * What exists of an Anliegen outside the monitor, as a row of its frame
 * with where it stands (maintainer, 08.12.2026: a thing that is there and
 * linked is a fact to consult, not a gap; `docs/decisions/ui.md`): a
 * Volksbegehren's Begründung, which the page does not show
 * (`volksbegehrenWortlaut.ts`), where one follows. Its Unterstützung and
 * Eintragung have a station of their own (`registrationStep`).
 */
function elsewhereRows(d: AnliegenDetail): AnliegenSectionRow[] {
  if (d.root.kind !== 'volksbegehren' || !d.wortlaut?.reasons) return []
  return [{
    key: 'begruendung',
    title: 'Begründung',
    facts: [{ text: 'in der ', link: { href: d.wortlaut.url, label: 'Beilage des Parlaments', external: true } }],
  }]
}

/**
 * A Volksbegehren's first station (08.12.2026, maintainer): the
 * Unterstützungserklärungen and the Eintragungsverfahren at the
 * Bundesministerium für Inneres, before it arrives in the Nationalrat —
 * the larger part of its way, which the rail left out by starting at
 * „Eingelangt". Reached, since every followed Volksbegehren arrived.
 *
 * What it shows (08.12.2026, maintainer;
 * `docs/research/volksbegehren-eintragung.md`): the Bundeswahlbehörde's
 * result as the Beilage reprints it, gültige Eintragungen with the
 * Unterstützungserklärungen and the share of those entitled to vote, the
 * Bundeswahlbehörde's own words; the rail's summary is the count. The
 * Eintragungszeitraum stands only on the Innenministerium's pages, so a
 * row links its table; reading it is not decided (the memo, „Nicht
 * gebaut"). Without a result read, the rail
 * says where it happened and the row links the table. No link on the
 * rail, as on every rail row: the row leads to the section.
 */
function registrationStep(d: AnliegenDetail): Step {
  const r = d.registration
  const ministry: AnliegenFact = { text: 'beim ', link: { href: BMI_VOLKSBEGEHREN, label: 'Bundesministerium für Inneres', external: true } }
  return {
    id: 'eintragung',
    name: 'Eintragung',
    reached: true,
    summary: [{ text: r ? `${formatNumberDe(r.valid)} gültige Eintragungen` : 'beim Bundesministerium für Inneres' }],
    rows: r
      ? [
          { key: 'eintragungen', title: 'Gültige Eintragungen', facts: [{ text: `${formatNumberDe(r.valid)} inklusive Unterstützungserklärungen` }, { text: `${r.share} % der Stimmberechtigten` }] },
          { key: 'zeitraum', title: 'Eintragungszeitraum', facts: [ministry] },
        ]
      : [{ key: 'ergebnis', title: 'Ergebnis', facts: [ministry] }],
    section: true,
  }
}

function arrivalStep(d: AnliegenDetail): Step {
  const { course, root } = d
  const vb = root.kind === 'volksbegehren'
  const rows: AnliegenSectionRow[] = []
  let summary: AnliegenFact[] = []
  if (course.carriedFrom) {
    // A carried-over item's Einlangen is the day the new period took it up,
    // not the day it was filed: said as such, after the predecessor.
    rows.push(...row('uebernommen', 'Übernommen', [
      { text: `aus der ${periodDe(course.carriedFrom.gp)} (`, link: periodRefLink(course.carriedFrom, root.kind), after: ')' },
      ...(course.arrivedAt ? [{ text: `in der ${periodDe(root.gp)} seit ${formatDateDe(course.arrivedAt)}` }] : []),
    ]))
    summary = [{ text: `aus der ${periodDe(course.carriedFrom.gp)} übernommen` }]
  } else if (course.arrivedAt) {
    // Parliament's stage name, with its chamber (08.12.2026, maintainer):
    // „Einlangen" alone repeated the heading and did not say where — a
    // Volksbegehren is supported at the Innenministerium before it arrives.
    rows.push(...row('einlangen', `Einlangen im ${anliegenIsBundesrat(root.kind) ? 'Bundesrat' : 'Nationalrat'}`, [{ text: `am ${formatDateDe(course.arrivedAt)}` }]))
    summary = [{ text: `am ${formatDateDe(course.arrivedAt)}` }]
  }
  const presenters = root.kind === 'petition' || root.kind === 'petition-bundesrat'
    ? presentersFact(d.presenters, root.kind === 'petition-bundesrat')
    : null
  if (presenters) rows.push({ key: 'presenters', title: 'Überreicht von', facts: [presenters] })
  if (root.kind === 'buergerinitiative') rows.push({ key: 'presenters', title: 'Eingebracht von', facts: [{ text: 'mindestens 500 Bürgerinnen und Bürgern' }] })
  // The Unterstützung is given to the item itself, so its count stands with it.
  const support = anliegenCounts(d).find((c) => c.key === 'support')
  if (support) rows.push({ key: 'support', title: support.title, facts: [{ text: support.text }] })
  rows.push(...elsewhereRows(d))
  return { id: 'eingebracht', name: vb ? 'Eingelangt' : 'Eingebracht', reached: true, summary, rows, section: true }
}

/** The committee's ending in the rail's words, by kind — every kind its own line, none passed through. */
function disposalFact(disp: NonNullable<AnliegenDetail['course']['disposal']>): AnliegenFact {
  switch (disp.kind) {
    case 'kenntnisnahme': return { text: `Zur Kenntnis genommen am ${formatDateDe(disp.date)}` }
    case 'zuweisung': return { text: `An den ${disp.to ?? 'Fachausschuss'} weitergeleitet am ${formatDateDe(disp.date)}` }
    case 'volksanwaltschaft': return { text: `${VOLKSANWALTSCHAFT_MOVED} am ${formatDateDe(disp.date)}` }
    case 'abstandnahme': return { text: `${ABSTANDNAHME} am ${formatDateDe(disp.date)}` }
  }
}

/**
 * The title of the committee's row for its ending: „Erledigung", except for
 * an Abstandnahme, which settles nothing by itself — the plenary takes note
 * of the Sammelbericht after it — and is the committee's „Beschluss".
 */
function disposalRowTitle(disp: NonNullable<AnliegenDetail['course']['disposal']>): string {
  return disp.kind === 'abstandnahme' ? 'Beschluss' : 'Erledigung'
}

/** The plenary's step on a Petition or a Bürgerinitiative: the Sammelbericht taken note of, or the Übermittlung an die Volksanwaltschaft agreed to. */
function petitionPlenaryFacts(pl: NonNullable<AnliegenDetail['course']['plenary']>): AnliegenFact[] {
  switch (pl.kind) {
    case 'uebermittlung-zugestimmt':
      // A vote on this item's Übermittlung, not on a report: the clubs are said.
      return [{ text: `Der Übermittlung an die Volksanwaltschaft am ${formatDateDe(pl.date)} zugestimmt` }, ...voteFacts(pl.vote, pl.majorityOnly)]
    case 'bericht-zur-kenntnis':
    case 'kenntnisnahme':
      return [reportTakenNote('Sammelbericht', pl.report, pl.date)]
  }
}

/** Petition, Bürgerinitiative: Eingebracht · Ausschuss (with its Erledigung) · Nationalrat, and the Fachausschuss after a Zuweisung. */
function petitionSteps(d: AnliegenDetail): Step[] {
  const { course } = d
  const c = course.committee
  const disp = course.disposal
  const committee: Step = {
    id: 'ausschuss',
    name: PB_COMMITTEE,
    reached: c !== null || disp !== null,
    // The outcome where there is one, else the day it arrived there.
    summary: disp ? [disposalFact(disp)] : assignedFact(c?.assignedAt ?? null),
    // A hearing is part of the deliberation; its source, the Sammelbericht, is linked in the Nationalrat's step only.
    rows: withHearing([
      ...row('beratung', 'Beratung', c ? [...assignedFact(c.assignedAt), ...sittingFacts(c), ...requestFacts(c)] : []),
      ...row('erledigung', disp ? disposalRowTitle(disp) : 'Erledigung', disp ? [disposalFact(disp), ...voteFacts(disp.vote, disp.majorityOnly)] : []),
    ], ['beratung', 'erledigung'], d.hearings?.committee, disp?.report ?? null),
    section: true,
  }

  const pl = course.plenary
  const sc = course.subjectCommittee
  // An Entschließung adopted after the plenary's step on the Sammelbericht,
  // on a forwarded item, came with the subject committee's report (80/PET
  // XXVII): it stands in that committee's step; every other one in the
  // Nationalrat's.
  const withSubject = (r: AnliegenDetail['course']['resolutions'][number]) => sc !== null && pl !== null && r.date > pl.date
  const plenaryFacts = pl ? petitionPlenaryFacts(pl) : []
  const plenary: Step = {
    id: 'nationalrat',
    name: 'Nationalrat',
    reached: pl !== null,
    summary: plenaryFacts.slice(0, 1).map(plain),
    rows: [
      ...row('beschluss', 'Beschluss', plenaryFacts),
      ...resolutionRow(course.resolutions.filter((r) => !withSubject(r)), true),
    ],
    note: pl && pl.kind !== 'uebermittlung-zugestimmt' ? PLENARY_REPORT_NOTE : undefined,
    noteAfter: 'beschluss',
    section: true,
  }

  const steps = [arrivalStep(d), committee]
  if (!sc) return [...steps, plenary]

  const deliberation: AnliegenFact[] = [...assignedFact(sc.assignedAt)]
  if (!sc.noEntry && !sc.report && sc.lastSitting) {
    deliberation.push({ text: `zuletzt am ${formatDateDe(sc.lastSitting)} behandelt` })
    if (sc.adjourned) deliberation.push({ text: 'vertagt' })
  }
  const report = !sc.noEntry && sc.report ? reportFact('', sc.report) : null
  const subject: Step = {
    id: 'fachausschuss',
    name: sc.name,
    reached: sc.assignedAt !== null || !sc.noEntry,
    // The report where there is one, else the last sitting, else the day it arrived.
    summary: report
      ? [{ text: `Bericht ${factText(report)}` }]
      : deliberation.length > 1 ? [deliberation[1]!] : deliberation,
    rows: [
      ...withHearing([
        ...row('beratung', 'Beratung', deliberation),
        ...row('bericht', 'Bericht', report ? [report] : []),
      ], ['bericht'], d.hearings?.subjectCommittee),
      ...resolutionRow(course.resolutions.filter(withSubject), true),
    ],
    note: sc.noEntry ? 'Im Verlauf des Parlaments steht zu diesem Ausschuss kein Eintrag.' : undefined,
    section: true,
  }
  // In the order things happened: the plenary takes note of the Sammelbericht
  // that reports the Zuweisung, and the item lives on in the subject committee
  // (1/BI XXVIII). Before that report is taken note of, the subject committee
  // already holds the item, so its step stands before the plenary's.
  return pl ? [...steps, plenary, subject] : [...steps, subject, plenary]
}

/** Volksbegehren: Eingelangt · Erste Lesung (where held) · the committee by its name · Nationalrat. */
function volksbegehrenSteps(d: AnliegenDetail): Step[] {
  const { course } = d
  const steps: Step[] = [registrationStep(d), arrivalStep(d)]
  if (course.firstReading) {
    const facts = [{ text: `am ${formatDateDe(course.firstReading)}` }]
    // A section only where the debate or an article gives it rows (`hasSection`).
    steps.push({ id: 'erste-lesung', name: 'Erste Lesung', reached: true, summary: facts, rows: [], section: true })
  }
  const c = course.committee
  const duties: AnliegenFact[] = []
  if (course.duties?.deliberationBy) duties.push({ text: `Vorberatung aufzunehmen bis ${formatDateDe(course.duties.deliberationBy)}` })
  if (course.duties?.reportBy) duties.push({ text: `Bericht zu erstatten bis ${formatDateDe(course.duties.reportBy)}` })
  const report = course.committeeReport ? reportFact('', course.committeeReport) : null
  steps.push({
    id: 'ausschuss',
    name: c?.name || 'Ausschuss',
    reached: c !== null,
    summary: report ? [{ text: `Bericht ${factText(report)}` }] : assignedFact(c?.assignedAt ?? null),
    rows: withHearing([
      ...row('beratung', 'Beratung', c ? [...assignedFact(c.assignedAt), ...sittingFacts(c), ...requestFacts(c)] : []),
      ...row('fristen', 'Fristen', duties),
      ...row('bericht', 'Bericht', report ? [report] : []),
    ], ['bericht'], d.hearings?.committee),
    section: true,
  })

  const pl = course.plenary
  const decision: AnliegenFact | null = pl
    ? pl.kind === 'kenntnisnahme' ? { text: `Zur Kenntnis genommen am ${formatDateDe(pl.date)}` } : reportTakenNote('Bericht', pl.report, pl.date)
    : null
  steps.push({
    id: 'nationalrat',
    name: 'Nationalrat',
    reached: pl !== null,
    summary: decision ? [plain(decision)] : [],
    rows: [
      ...row('beschluss', 'Beschluss', decision && pl ? [decision, ...voteFacts(pl.vote, pl.majorityOnly)] : []),
      ...resolutionRow(course.resolutions, false),
    ],
    section: true,
  })
  return steps
}

/** A committee of the Bundesrat by its name without „des Bundesrates" — the rail stands under „Die Petition im Bundesrat". */
function bundesratCommitteeName(name: string): string {
  return name.replace(/\s+des Bundesrates$/, '')
}

/** „das Bundeskanzleramt", „das Bundesministerium für Inneres", a list of them, or „eine Stelle der Bundesverwaltung". */
export function transmissionToDe(to: readonly string[] | null): string {
  if (!to?.length) return BR_ADDRESSEE_UNKNOWN
  return to.length === 1 ? to[0]! : `${to.slice(0, -1).join(', ')} und ${to.at(-1)}`
}

/**
 * Petition an den Bundesrat: Eingebracht · its committee (with its
 * Erledigung) · the Bundesrat. The Erledigung is the Übermittlung to the
 * administration (31 of 42), the committee's report (10), or „gilt als
 * zurückgezogen" (1). The Bundesrat's row stands only where the item could
 * reach it: after a report, or while nothing has ended it — an Übermittlung
 * or a withdrawal ends the record, and an unreached row there would suggest
 * a step owed.
 */
function bundesratSteps(d: AnliegenDetail): Step[] {
  const { course } = d
  const c = course.committee
  const deliberation: AnliegenFact[] = []
  if (c?.reassignedFrom) deliberation.push({ text: `zuvor dem ${bundesratCommitteeName(c.reassignedFrom)} zugewiesen` })
  if (c) deliberation.push(...assignedFact(c.assignedAt, c.reassignedFrom !== null), ...sittingFacts(c))

  let ending: AnliegenFact | null = null
  if (course.transmission) {
    ending = { text: `An ${transmissionToDe(course.transmission.to)} übermittelt am ${formatDateDe(course.transmission.date)}` }
  } else if (course.committeeReport) {
    ending = reportFact('Bericht des Ausschusses ', course.committeeReport)
  } else if (course.withdrawnAt) {
    ending = { text: `Gilt seit ${formatDateDe(course.withdrawnAt)} als zurückgezogen (§ 16 Abs. 5 GO-BR)` }
  }
  const committee: Step = {
    id: 'ausschuss',
    name: c ? bundesratCommitteeName(c.name) : BR_COMMITTEE_DEFAULT,
    reached: c !== null || ending !== null,
    summary: ending ? [plain(ending)] : assignedFact(c?.assignedAt ?? null, c?.reassignedFrom != null),
    rows: [...row('beratung', 'Beratung', deliberation), ...row('erledigung', 'Erledigung', ending ? [ending] : [])],
    note: course.transmission ? BR_TRANSMISSION_NOTE : undefined,
    noteAfter: 'erledigung',
    section: true,
  }

  const steps = [arrivalStep(d), committee]
  if (course.transmission || course.withdrawnAt) return steps
  const pl = course.plenary
  const decision = pl ? reportTakenNote('Bericht', pl.report, pl.date) : null
  return [...steps, {
    id: 'bundesrat',
    name: 'Bundesrat',
    reached: pl !== null,
    summary: decision ? [plain(decision)] : [],
    rows: [
      ...row('beschluss', 'Beschluss', decision && pl ? [decision, ...voteFacts(pl.vote, pl.majorityOnly)] : []),
      ...resolutionRow(course.resolutions, false),
    ],
    section: true,
  }]
}

/** Whether the item still runs in the Nationalrat — then its last step reached is the current one. */
function stillRunning(d: AnliegenDetail, headline: AnliegenHeadline): boolean {
  if (d.periodEnded) return false
  return headline.kind === 'in-behandlung' || headline.kind === 'weitergeleitet' || headline.kind === 'weitergeleitet-bericht'
}

function courseStepsOf(d: AnliegenDetail): Step[] {
  switch (d.root.kind) {
    case 'petition':
    case 'buergerinitiative':
      return petitionSteps(d)
    case 'volksbegehren':
      return volksbegehrenSteps(d)
    case 'petition-bundesrat':
      return bundesratSteps(d)
  }
}

/**
 * The step of Parliament's procedure → this item's step (08.12.2026): the
 * arrival is the Einbringung, the committee's phase the committee — on a
 * forwarded Petition the Fachausschuss from the day it was assigned —, the
 * plenary's the Nationalrat (or, for a Petition an den Bundesrat, the
 * Bundesrat), a Volksbegehren's first reading its own step. Null where the
 * item has no such step: the article stands under „Weitere Meldungen".
 */
function anliegenStepOfRecord(d: AnliegenDetail, step: ParliamentStep | null, date: string | null): AnliegenStepId | null {
  const sc = d.course.subjectCommittee
  if (d.root.kind === 'petition-bundesrat') {
    switch (step) {
      case 'einlangen-br': return 'eingebracht'
      case 'ausschuss-br': return 'ausschuss'
      case 'plenum-br': return 'bundesrat'
      default: return null
    }
  }
  switch (step) {
    case 'einlangen-nr': return 'eingebracht'
    case 'ausschuss-nr':
      return sc?.assignedAt && date && date >= sc.assignedAt ? 'fachausschuss' : 'ausschuss'
    case 'erste-lesung-nr': return d.root.kind === 'volksbegehren' ? 'erste-lesung' : null
    case 'plenum-nr': return 'nationalrat'
    default: return null
  }
}

/** Where a step's debates and articles stand, and what found no step. */
interface PlacedRecord {
  at: Map<AnliegenStepId, RowRecord>
  unplaced: RowRecord
}

/** The record's debates and articles by the step of this item they belong to, where that step has a section. */
function placeRecord(d: AnliegenDetail, steps: readonly Step[]): PlacedRecord {
  const at = new Map<AnliegenStepId, RowRecord>()
  const unplaced: RowRecord = { debates: [], articles: [] }
  const home = (id: AnliegenStepId | null): RowRecord => {
    const step = id ? steps.find((s) => s.id === id && s.reached && s.section) : undefined
    if (!step) return unplaced
    if (!at.has(step.id)) at.set(step.id, { debates: [], articles: [] })
    return at.get(step.id)!
  }
  for (const debate of d.debates ?? []) home(anliegenStepOfRecord(d, debate.step, debate.date)).debates.push(debate)
  for (const article of d.articles ?? []) home(anliegenStepOfRecord(d, article.step, article.date)).articles.push(article)
  return { at, unplaced }
}

/** The steps, each with the debates and articles placed at it, and what found none (08.12.2026). */
interface PlacedCourse {
  steps: (Step & { record: RowRecord })[]
  unplaced: RowRecord
}

const EMPTY_RECORD: RowRecord = { debates: [], articles: [] }

/** The course's steps and the record placed on them: one reading, for the rail and the sections alike. */
function placedCourseOf(d: AnliegenDetail): PlacedCourse {
  const steps = courseStepsOf(d)
  const { at, unplaced } = placeRecord(d, steps)
  return { steps: steps.map((s) => ({ ...s, record: at.get(s.id) ?? EMPTY_RECORD })), unplaced }
}

const recordShown = (r: RowRecord): boolean => r.debates.length > 0 || r.articles.length > 0

/** A step has a section when it was reached and says more than its summary — facts, a note, a debate or an article; the Einbringung always (its documents). */
function hasSection(s: Step & { record: RowRecord }): boolean {
  if (s.id === 'eingebracht') return true
  return s.reached && s.section && (s.rows.length > 0 || s.note !== undefined || recordShown(s.record))
}

/** `AnliegenStationSection.credit`. */
function sectionCredit(d: AnliegenDetail, id: AnliegenStepId): AnliegenStationSection['credit'] {
  if (id !== 'eintragung') return { before: 'Quelle: ', label: ANLIEGEN_PAGE_DE.source, href: d.parliamentUrl }
  return d.registration ? { before: `${ANLIEGEN_PAGE_DE.registrationSource} `, label: ANLIEGEN_PAGE_DE.registrationSourceLink, href: d.registration.url } : null
}

/** Whether a step's „Methode" explains the reading of a hearing, and of which report. */
function hearingMethodOf(d: AnliegenDetail, id: AnliegenStepId): AnliegenStationSection['hearing'] {
  const h = id === 'ausschuss' ? d.hearings?.committee : id === 'fachausschuss' ? d.hearings?.subjectCommittee : null
  if (!committeeHearingShown(h)) return null
  return id === 'ausschuss' && d.root.kind !== 'volksbegehren' ? 'sammelbericht' : 'report'
}

/**
 * The sections, in the rail's order. Built from the same steps as the rail,
 * so a row links exactly where a section renders.
 */
export function anliegenSections(d: AnliegenDetail, placed: PlacedCourse = placedCourseOf(d)): AnliegenStationSection[] {
  const sections: AnliegenStationSection[] = placed.steps.filter(hasSection).map((s) => ({
    id: s.id,
    anchor: s.id,
    heading: s.name,
    rows: s.rows,
    note: s.note ?? null,
    // Under its row only where both the note and that row are there; else its own line under the rows.
    noteAfter: s.note && s.noteAfter && s.rows.some((r) => r.key === s.noteAfter) ? s.noteAfter : null,
    gaps: [] as AnliegenGap[],
    credit: sectionCredit(d, s.id),
    record: s.record,
    unplaced: null,
    hearing: hearingMethodOf(d, s.id),
  }))
  // What found no step stands at the end of the last section, never dropped.
  const last = sections.at(-1)
  if (last && recordShown(placed.unplaced)) last.unplaced = placed.unplaced
  for (const { at, gap } of anliegenSectionGaps(d)) {
    // A step without a section of its own hands its gap to the course's
    // last section, so no gap is ever lost.
    const id = at === 'statements' ? anliegenStatementsAt(sections) : at
    const home = (id === 'last' ? null : sections.find((s) => s.id === id)) ?? sections.at(-1)
    home?.gaps.push(gap)
  }
  return sections
}

/**
 * The rail. Each row says its state in a word („erreicht", „nicht
 * erreicht"); a row the item did not reach shows nothing else, as SpineRail
 * keeps an unreached station silent but for that word.
 */
export function anliegenRail(
  d: AnliegenDetail,
  headline: AnliegenHeadline = anliegenHeadline(d),
  { steps }: PlacedCourse = placedCourseOf(d),
): AnliegenRailRow[] {
  let markedAt = -1
  steps.forEach((s, i) => {
    if (s.reached) markedAt = i
  })
  const running = stillRunning(d, headline)
  return steps.map((s, i) => ({
    id: s.id,
    name: s.name,
    state: !s.reached ? 'open' : i === markedAt && running ? 'current' : 'done',
    marked: i === markedAt,
    facts: s.reached ? s.summary : [],
    href: hasSection(s) ? `#${s.id}` : null,
    announce: s.reached ? 'erreicht' : 'nicht erreicht',
  }))
}

// ---------------------------------------------------------------------------
// The headline
// ---------------------------------------------------------------------------

/**
 * Where the item stands, in one line — the weakest state the evidence
 * supports. The decision is `anliegenStateOf` (shared with the list's rows);
 * this words it and links a carried-over item's successor.
 */
export function anliegenHeadline(d: AnliegenDetail): AnliegenHeadline {
  const state = anliegenStateOf(d.root, d.course, d.periodEnded)
  return {
    kind: state.kind,
    text: anliegenStateDe(state),
    link: state.kind === 'uebernommen'
      ? { href: anliegenPath(state.successor), label: anliegenCitation(state.successor), external: false }
      : null,
  }
}

/** A state in words — the page's headline and the list row's state, one wording. */
export function anliegenStateDe(state: AnliegenState): string {
  switch (state.kind) {
    case 'uebernommen': return `In die ${periodDe(state.successor.gp)} übernommen`
    case 'weitergeleitet': return `An den ${state.committee} weitergeleitet`
    case 'weitergeleitet-bericht': return `An den ${state.committee} weitergeleitet, dort Bericht ${state.report}`
    case 'kenntnisnahme-ausschuss': return 'Im Ausschuss zur Kenntnis genommen'
    case 'volksanwaltschaft': return state.agreed ? VOLKSANWALTSCHAFT_AGREED : VOLKSANWALTSCHAFT_MOVED
    case 'abstandnahme': return `Im Ausschuss: ${ABSTANDNAHME}`
    case 'volksbegehren-kenntnisnahme': return 'Vom Nationalrat zur Kenntnis genommen'
    case 'bericht-zur-kenntnis': return 'Bericht des Ausschusses vom Nationalrat zur Kenntnis genommen'
    case 'ohne-erledigung-periode-beendet': return 'Ohne Erledigung – Gesetzgebungsperiode beendet'
    case 'in-behandlung': return 'In Behandlung'
    case 'uebermittelt': return `An ${transmissionToDe(state.to)} übermittelt`
    case 'bundesrat-bericht-zur-kenntnis': return 'Bericht des Ausschusses vom Bundesrat zur Kenntnis genommen'
    case 'zurueckgezogen': return 'Gilt als zurückgezogen'
  }
}

// ---------------------------------------------------------------------------
// The door
// ---------------------------------------------------------------------------

/**
 * The section that holds the Stellungnahmen and the statement door: the
 * committee's once one holds the item, the Einbringung's before.
 */
export function anliegenStatementsAt(sections: readonly AnliegenStationSection[]): AnliegenStepId {
  return sections.some((s) => s.id === 'ausschuss') ? 'ausschuss' : 'eingebracht'
}

/**
 * Unterstützen and Stellung nehmen, each only on the item's own open flag —
 * the door is blue, and blue means one can act. Closed, a muted line says so
 * and nothing is blue. A Volksbegehren takes no Unterstützung in the
 * Nationalrat at all; its first station says where it does
 * (`registrationStep`).
 *
 * The door is the detail pages' shared card (`PageDoor`, 05.12.2026; until
 * then a component of its own, `AnliegenDoor`): no Frist, no calendar and no
 * countdown, because the window has none and closes, unannounced, when the item's
 * treatment ends — the note says exactly that, for both actions. One
 * group per action (15.11.2026): what an action brings, in Parliament's
 * words, directly above that action's buttons. Each action repeats as the
 * short card at the end of the section where one decides: Unterstützen
 * with the item (`eingebracht`), the Stellungnahme's forms under the
 * Stellungnahmen (`statementsAt`). All solid: the actions are independent
 * and open at the same time, so none steps back. The monitor says nothing
 * of its own about what taking part achieves (framing rule).
 */
export function anliegenParticipation(
  d: AnliegenDetail,
  statementsAt: AnliegenStepId = anliegenStatementsAt(anliegenSections(d)),
): AnliegenParticipationView {
  const vb = d.root.kind === 'volksbegehren'
  const br = anliegenIsBundesrat(d.root.kind)
  const supportOpen = d.participation.support === 'open' && !vb
  const statementOpen = d.participation.statements === 'open'
  const actions: DoorAction[] = []
  if (supportOpen) {
    actions.push({ kind: 'link', label: 'Unterstützen', href: anliegenSupportFormUrl(d.root), group: 'support', section: 'eingebracht' })
  }
  // Both of Parliament's forms, each opened (`docs/decisions/ui.md`, „A door
  // lands in the form"). A Petition an den Bundesrat keeps the one, the
  // `formlink` Parliament gives: `orgForm` is not checked on its pages.
  const statement = { group: 'statement', section: statementsAt } as const
  if (statementOpen && br) {
    actions.push({ kind: 'link', label: 'Stellung nehmen', href: anliegenStatementFormUrl(d.root), ...statement })
  } else if (statementOpen) {
    actions.push(
      { kind: 'link', label: 'Stellungnahme als Privatperson', href: anliegenStatementFormUrl(d.root, 'person'), ...statement },
      { kind: 'link', label: 'Stellungnahme für eine Organisation', href: anliegenStatementFormUrl(d.root, 'organisation'), ...statement },
    )
  }
  // What a Stellungnahme brings, and what to expect after filing, only
  // where its form was read: a Petition an den Bundesrat has neither.
  const statementQuote = statementOpen && !br ? { text: STATEMENT_QUOTE_PARLAMENT, source: STATEMENT_QUOTE_SOURCE } : null
  const door: PageDoor | null = actions.length === 0
    ? null
    : {
        id: 'anliegen',
        section: statementOpen ? statementsAt : 'eingebracht',
        frist: false,
        heading: supportOpen && statementOpen
          ? 'Unterstützung und Stellungnahme möglich'
          : supportOpen ? 'Unterstützung möglich' : 'Stellungnahme möglich',
        note: br ? WINDOW_NOTE_BR : WINDOW_NOTE,
        groups: [
          { key: 'support', heading: 'Unterstützung möglich', quote: supportOpen ? { text: SUPPORT_QUOTE, source: ANLIEGEN_PAGE_DE.source } : null },
          { key: 'statement', heading: 'Stellungnahme möglich', quote: statementQuote, expectation: statementQuote ? 'anliegen' : null },
        ],
        actions,
      }
  return {
    door,
    closedLine: door ? null : vb ? CLOSED_STATEMENT_VB : CLOSED_BOTH,
  }
}

// ---------------------------------------------------------------------------
// Counts and what the page cannot show at its steps
// ---------------------------------------------------------------------------

/**
 * The two counts as fact rows: „Unterstützungen" over „24"; an unread count
 * says „nicht lesbar", never 0. No Unterstützungen for a Volksbegehren. The
 * support count stands in the Einbringung's section; the statements count
 * only where no table states it (`statementsCountRow`).
 */
export function anliegenCounts(d: AnliegenDetail): AnliegenCountFact[] {
  // A 0 from before Parliament recorded the count is no count: no row, and
  // the section's gap sentence says why (`anliegenSectionGaps`).
  const fact = (key: AnliegenCountKey, title: string): AnliegenCountFact[] => {
    const c = detailCountState(d, key)
    if (c.kind === 'unrecorded') return []
    return [{ key, title, text: c.kind === 'count' ? formatNumberDe(c.count) : c.kind === 'impossible' ? COUNT_IMPOSSIBLE_ROW_DE : 'nicht lesbar' }]
  }
  return [
    ...(d.root.kind !== 'volksbegehren' ? fact('support', 'Unterstützungen') : []),
    ...fact('statements', 'Stellungnahmen'),
  ]
}

/** A count of the item's page as the page may show it (`anliegenCountState`). */
function detailCountState(d: Pick<AnliegenDetail, 'root' | 'counts' | 'course' | 'predatesFiling'>, which: AnliegenCountKey): AnliegenCountState {
  return anliegenCountState(which, { root: d.root, arrivedAt: d.course.arrivedAt, predatesFiling: d.predatesFiling }, d.counts[which])
}

/** A count of a list row as the row may show it (`anliegenCountState`). */
function rowCountState(r: AnliegenRow, which: AnliegenCountKey): AnliegenCountState {
  return anliegenCountState(which, r, r.counts[which])
}

/**
 * The sentence for a count Parliament did not record yet in a period
 * (`ANLIEGEN_COUNT_FIRST_GP`), once in the list's head: „Nicht
 * veröffentlicht", since the record holds a 0 for something it never
 * counted. The item's page says it as the count's row
 * (`COUNT_UNRECORDED_ROW_DE`).
 */
const COUNT_UNRECORDED_DE: Readonly<Record<AnliegenCountKey | 'both', string>> = {
  support: `elektronische Unterstützungen verzeichnet das Parlament erst ab der ${periodDe(ANLIEGEN_COUNT_FIRST_GP.support)}.`,
  statements: `Stellungnahmen verzeichnet das Parlament erst ab der ${periodDe(ANLIEGEN_COUNT_FIRST_GP.statements)}.`,
  // Both, one sentence (12.12.2026, maintainer): the earlier period by its number alone, the later one in full.
  both: `Unterstützungen und Stellungnahmen; das Parlament verzeichnet Stellungnahmen erst ab der ${ordinalDe(ANLIEGEN_COUNT_FIRST_GP.statements)}, elektronische Unterstützungen erst ab der ${periodDe(ANLIEGEN_COUNT_FIRST_GP.support)}.`,
}

/**
 * „Stellungnahmen: 0" or „nicht lesbar" as a row, where the page shows no
 * table that counts them: a closed item without any, or a count not read.
 * Where there are some, or the window is open, the table's tabs count them
 * and a row would say it twice.
 */
function statementsCountRow(d: AnliegenDetail): AnliegenSectionRow[] {
  const n = d.counts.statements
  if (n !== null && (n > 0 || d.participation.statements === 'open')) return []
  // None where the count was not recorded: the section's gap says so.
  const c = anliegenCounts(d).find((x) => x.key === 'statements')
  return c ? [{ key: 'statements', title: c.title, facts: [{ text: c.text }] }] : []
}

/** The page's gap sentences after their lead word (`anliegenSectionGaps`), as copy a second language can replace. */
const GAPS_DE = {
  administration: { title: 'Bei der Verwaltung', text: 'was sie mit der Petition getan hat; der Verlauf des Parlaments endet mit der Übermittlung.' },
  whyReport: { title: 'Grund', text: 'der Verlauf nennt nur den Bericht und die Abstimmung über ihn; den Bericht liest der Monitor nicht aus.' },
  afterBundesrat: { title: 'Danach', text: 'was aus der Petition nach dem Bundesrat wurde; keine Quelle verknüpft ein späteres Gesetz mit einer Petition an den Bundesrat.' },
  wortlautUnreadable: (href: string): AnliegenFact & { title: string } => ({
    title: 'Wortlaut',
    text: 'er steht in der ',
    link: { href, label: 'Beilage', external: true },
    after: '.',
  }),
  addressees: { title: 'Angefragte Stellen', text: 'das Parlament nennt unter den angefragten Stellen auch einzelne Personen; der Monitor zeigt deshalb nur ihre Zahl.' },
  whyNote: { title: 'Grund', text: 'der Verlauf nennt nur den Antrag und die Abstimmung; im Sammelbericht des Ausschusses sucht der Monitor nicht danach.' },
  whyAbstandnahme: { title: 'Grund', text: 'der Verlauf nennt nur den Beschluss und die Abstimmung; im Sammelbericht des Ausschusses sucht der Monitor nicht danach.' },
  volksanwaltschaft: { title: 'Bei der Volksanwaltschaft', text: 'was sie mit dem Anliegen getan hat; der Verlauf des Parlaments endet mit der Übermittlung.' },
  afterNationalrat: { title: 'Danach', text: 'was aus dem Anliegen nach dem Nationalrat wurde; keine Quelle verknüpft ein späteres Gesetz mit einer Petition, einer Bürgerinitiative oder einem Volksbegehren.' },
  // Parliament's own mark on 14 Petitionen an den Bundesrat.
  documentsWithheld: { title: 'Dokumente', text: 'das Parlament vermerkt „Keine Veröffentlichung der Dokumente“.' },
} as const

/**
 * The Stellungnahmen's row of a Volksbegehren on which none was possible
 * yet (`AnliegenDetail.predatesFiling`): „Stellungnahmen: erst ab
 * 01.08.2021 möglich", the Vorlage's sentence (`PREDATES_FILING_DE`) in the
 * row's few words. A fact of the procedure, so no lead word.
 */
const COUNT_IMPOSSIBLE_ROW_DE = `erst ab ${SECOND_ROUND_FROM_DE} möglich`

/** A count's row on the item's page where Parliament did not record it in the item's period. */
const COUNT_UNRECORDED_ROW_DE: Readonly<Record<AnliegenCountKey, { title: string; text: string }>> = {
  support: { title: 'Unterstützungen', text: `das Parlament verzeichnet elektronische Unterstützungen erst ab der ${periodDe(ANLIEGEN_COUNT_FIRST_GP.support)}.` },
  statements: { title: 'Stellungnahmen', text: `das Parlament verzeichnet sie erst ab der ${periodDe(ANLIEGEN_COUNT_FIRST_GP.statements)}.` },
}

/**
 * Each gap with its reason (CLAUDE.md, „Say what cannot be shown, and
 * why"), at the step it qualifies (`at`; „last" for the course's last
 * section), each only where the item has the thing it is about: a reason
 * only after a Kenntnisnahme, an Abstandnahme or a report, addressees only where a request
 * was adopted, the receiver's work only after an Übermittlung. In each
 * section in the order of its rows; what became of the item after the
 * course stands last.
 *
 * The lead words (`docs/decisions/ui.md`, „A gap sentence opens with one of
 * four lead words"): what Parliament's record does not carry and no other
 * source links is „Nicht veröffentlicht"; what the monitor leaves out by its own
 * rule, or does not follow, is „Nicht im Monitor". Why a committee took
 * note or reported as it did is „Nicht im Monitor" too (maintainer,
 * 06.12.2026): its report or Sammelbericht is published and may give a
 * reason, and the monitor does not look for one (it reads the report for a
 * hearing only, since 08.12.2026), so „Nicht veröffentlicht" would claim an
 * absence nobody checked. A Volksbegehren's Wortlaut the reader refused is
 * „Nicht lesbar": our reading of its Beilage failed.
 */
/**
 * Where a gap sentence stands: a step's section; „last", the course's last
 * section; „statements", the section that counts the Stellungnahmen
 * (`anliegenStatementsAt`).
 */
type AnliegenGapAt = AnliegenStepId | 'last' | 'statements'

export function anliegenSectionGaps(d: AnliegenDetail): { at: AnliegenGapAt; gap: AnliegenGap }[] {
  const out: { at: AnliegenGapAt; gap: AnliegenGap }[] = []
  const add = (at: AnliegenGapAt, kind: GapKind, { title, text }: { title: string; text: string }) => out.push({ at, gap: { kind, title, text } })
  const { course } = d

  // A count Parliament did not record in the item's period, where its row
  // would stand: the Unterstützungen in „Eingebracht", the Stellungnahmen
  // where the page counts them (`anliegenStatementsAt`).
  if (d.root.kind !== 'volksbegehren' && detailCountState(d, 'support').kind === 'unrecorded') {
    add('eingebracht', 'notPublished', COUNT_UNRECORDED_ROW_DE.support)
  }
  if (d.course.documentsWithheld) add('eingebracht', 'notPublished', GAPS_DE.documentsWithheld)
  if (detailCountState(d, 'statements').kind === 'unrecorded') add('statements', 'notPublished', COUNT_UNRECORDED_ROW_DE.statements)

  if (anliegenIsBundesrat(d.root.kind)) {
    if (course.transmission) add('ausschuss', 'notPublished', GAPS_DE.administration)
    if (course.committeeReport) add('ausschuss', 'outOfScope', GAPS_DE.whyReport)
    add('last', 'notPublished', GAPS_DE.afterBundesrat)
    return out
  }

  // A Volksbegehren's Unterstützung and Eintragung are no gap: they stand
  // at the Innenministerium, a station of their own (`registrationStep`).
  // Its Wortlaut is one where the Beilage was read and its demand refused
  // (08.12.2026, maintainer): a reading that failed, „Nicht lesbar", with
  // the Beilage linked. A Beilage not read at all (a PDF only, late) stays
  // silent: no lead is no gap.
  if (d.wortlautUnreadable) {
    out.push({ at: 'eingebracht', gap: { kind: 'unreadable', ...GAPS_DE.wortlautUnreadable(d.wortlautUnreadable.url) } })
  }
  // Every committee's section counts its requests (`requestFacts`), the
  // Volksbegehren's too, so every one says why it only counts them.
  if (course.committee?.statementRequests.some((r) => r.adopted)) {
    add('ausschuss', 'outOfScope', GAPS_DE.addressees)
  }
  // A report not read for a hearing (08.12.2026) is no gap row: it stands under the committee's row, where the
  // report does (`withHearing`).
  if (course.disposal?.kind === 'kenntnisnahme') {
    add('ausschuss', 'outOfScope', GAPS_DE.whyNote)
  }
  if (course.disposal?.kind === 'abstandnahme') {
    add('ausschuss', 'outOfScope', GAPS_DE.whyAbstandnahme)
  }
  // Agreed by the plenary, where the Übermittlung stands: the record ends
  // there (the Bundesrat's Übermittlung reads the same way).
  if (course.disposal?.kind === 'volksanwaltschaft' && course.plenary?.kind === 'uebermittlung-zugestimmt') {
    add('nationalrat', 'notPublished', GAPS_DE.volksanwaltschaft)
  }
  add('last', 'notPublished', GAPS_DE.afterNationalrat)
  return out
}

/**
 * The stages no pattern recognised, counted, with Parliament's page where
 * they stand. „Nicht im Monitor": the course is read in a closed
 * vocabulary (`docs/decisions/anliegen.md`, „No stage text is passed
 * through"), so a stage outside it is never placed, on any item — the
 * monitor's method, for every case of its kind, as the EU Citizens'
 * Initiative says of a step its register names and the monitor does not
 * know (`euBuergerinitiative.ts`, `unknownSteps`).
 */
export function anliegenUnreadStages(d: AnliegenDetail): AnliegenGapNote | null {
  const n = d.course.unreadStages
  if (n <= 0) return null
  return {
    kind: 'outOfScope',
    text: n === 1
      ? '1 Eintrag im Verlauf des Parlaments. Der Monitor konnte ihn nicht zuordnen; er steht '
      : `${n} Einträge im Verlauf des Parlaments. Der Monitor konnte sie nicht zuordnen; sie stehen `,
    link: { href: d.parliamentUrl, label: 'auf parlament.gv.at', external: true },
    after: '.',
  }
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

/** The kind's word, for the loading label before the record arrives. */
export function anliegenLoadingLabelDe(kind: AnliegenKind | null): string {
  return `${kind ? ANLIEGEN_KIND_LABEL[kind].one : 'Anliegen'} wird geladen …`
}

/**
 * The topic Parliament gives every Anliegen: on all 1,214 records with
 * topics, Petitionen, Bürgerinitiativen and Volksbegehren of every period
 * read and the Petitionen an den Bundesrat (measured 08.12.2026 over the
 * corpus cache). It names the kind of item, not what it is about.
 */
export const ANLIEGEN_KIND_TOPIC = 'Parlament und Demokratie'

/**
 * Parliament's topics without `ANLIEGEN_KIND_TOPIC` (maintainer,
 * 08.12.2026), on the page, in the list's menu and in its filter alike.
 * Also where it is the only topic (31 of 1,214 records): there it is no
 * subject either (20/PET XXVIII, on Gewaltschutz after a separation,
 * carries it alone), so the item is as one not tagged yet. Unknown
 * (undefined) stays unknown.
 */
export function anliegenOwnTopics(topics: readonly string[] | undefined): string[] | undefined {
  return topics?.filter((t) => t !== ANLIEGEN_KIND_TOPIC)
}

/** One topic on an Anliegen's page, linked into the list under it; the accessible name contains the visible one (WCAG 2.5.3). */
export interface AnliegenTopicLink {
  label: string
  to: string
  title: string
}

/** „Thema: " or „Themen: " and the topics as links, in Parliament's order. */
export interface AnliegenTopicLine {
  lead: string
  links: AnliegenTopicLink[]
}

/**
 * A topic as a link into `/bund/anliegen` under it (08.12.2026), in the period
 * the item stands in: its own, or for a Petition an den Bundesrat the one
 * it arrived in, as the list files it; without a period where that is not
 * known (the list then opens on the running one).
 */
export function anliegenTopicLinkFor(label: string, gp: string | null): AnliegenTopicLink {
  return {
    label,
    // `alle=1`: open and closed alike, so the list holds the item the reader came from.
    to: `${BUND_ANLIEGEN_PATH}?${topicQuery(label)}${gp ? `&gp=${gp}` : ''}&alle=1`,
    title: `Alle Anliegen zum Thema ${label} anzeigen`,
  }
}

/** The line of topics under an Anliegen's title; null where it has none of its own or they are unknown. */
export function anliegenTopicLine(d: Pick<AnliegenDetail, 'topics' | 'root' | 'course'>): AnliegenTopicLine | null {
  const own = anliegenOwnTopics(d.topics) ?? []
  if (!own.length) return null
  const gp = anliegenIsBundesrat(d.root.kind) ? (d.course.arrivedAt ? gpOfDay(d.course.arrivedAt) : null) : d.root.gp
  return { lead: topicLeadDe(own.length), links: own.map((label) => anliegenTopicLinkFor(label, gp)) }
}

/**
 * The list's tick boxes „Themen": the topics of the rows in view before any
 * other filter, without counts (`topicChipsFor`), never `ANLIEGEN_KIND_TOPIC`,
 * and „Noch ohne Thema" last while a row has no topic of its own — one
 * not tagged yet, or tagged with that one alone.
 */
export function anliegenTopicChips(rows: readonly AnliegenRow[], chosen: readonly string[]): TopicChip[] {
  const counts = topicCounts(rows.map((r) => ({ topics: anliegenOwnTopics(r.topics) })))
  return topicChipsFor(counts.options, counts.untagged, chosen)
}

/** The rows under the chosen topics (any of them); a row whose topics are unknown matches none (`anliegenTopicUnknown`). */
export function filterAnliegenByTopic(rows: readonly AnliegenRow[], chosen: readonly string[]): AnliegenRow[] {
  return chosen.length ? rows.filter((r) => topicMatches(anliegenOwnTopics(r.topics), chosen)) : [...rows]
}

/**
 * How many rows a chosen topic leaves out because their topics are
 * unknown — said, never dropped in silence. Two causes, two lead words: the
 * record did not arrive in time (`state` null, „Gerade nicht abrufbar"), or
 * it arrived and its topics are in a shape the reader does not know
 * („Nicht lesbar").
 */
export function anliegenTopicUnknown(rows: readonly AnliegenRow[], chosen: readonly string[]): { unavailable: number; unreadable: number } {
  const unknown = chosen.length ? rows.filter((r) => !r.topics) : []
  const unavailable = unknown.filter((r) => r.state === null).length
  return { unavailable, unreadable: unknown.length - unavailable }
}

/** The sentences for those rows (`GapNote`), one per cause, none for none. */
export function anliegenTopicUnknownDe(n: { unavailable: number; unreadable: number }): string[] {
  const line = (kind: GapKind, count: number) => gapDe(
    kind,
    count === 1
      ? 'das Thema eines Anliegens, das deshalb nicht in der Liste steht.'
      : `das Thema von ${formatNumberDe(count)} Anliegen, die deshalb nicht in der Liste stehen.`,
  )
  return [
    ...(n.unavailable > 0 ? [line('unavailable', n.unavailable)] : []),
    ...(n.unreadable > 0 ? [line('unreadable', n.unreadable)] : []),
  ]
}

/** The lead's label: the word with which the Beilage introduces the demand („mit folgendem Wortlaut beantragt"). */
export const WORTLAUT_LABEL_DE = 'Wortlaut'

/** A Volksbegehren's lead from its Wortlaut (`AnliegenDetail.wortlaut`), cut as every lead is (`summaryLead`); null without one. */
export function anliegenLead(d: AnliegenDetail): AnliegenView['lead'] {
  const w = d.wortlaut
  if (!w?.paragraphs.length) return null
  const lead = summaryLead([{ kind: 'heading', text: WORTLAUT_LABEL_DE }, ...w.paragraphs.map((text) => ({ kind: 'paragraph' as const, text }))])
  return lead ? { lead, href: '#wortlaut', linkName: leadLinkNameDe(WORTLAUT_LABEL_DE) } : null
}

export function anliegenView(d: AnliegenDetail): AnliegenView {
  const kind = ANLIEGEN_KIND_LABEL[d.root.kind].one
  const headline = anliegenHeadline(d)
  const vb = d.root.kind === 'volksbegehren'
  const br = anliegenIsBundesrat(d.root.kind)
  // One placing of the record for the rail and the sections.
  const placed = placedCourseOf(d)
  const base = anliegenSections(d, placed)
  const statementsAt = anliegenStatementsAt(base)
  const sections = base.map((s) =>
    s.id === statementsAt ? { ...s, rows: [...s.rows, ...statementsCountRow(d)] } : s)
  return {
    // The Bundesrat has no period: the citation alone, its year in it („56/PET-BR/2024").
    identity: { kind, rest: br ? d.citation : `${d.citation} · ${periodDe(d.root.gp)}` },
    cite: {
      text: citeLineDe(anliegenCitationDe(d.root.kind, d.citation, d.root.gp), d.title, d.parliamentUrl),
      subject: CITE_SUBJECT_DE[d.root.kind],
    },
    topics: anliegenTopicLine(d),
    lead: anliegenLead(d),
    wortlaut: d.wortlaut?.paragraphs.length
      ? { blocks: d.wortlaut.paragraphs.map((text) => ({ kind: 'paragraph' as const, text })), url: d.wortlaut.url }
      : null,
    headline,
    railLabel: br ? ANLIEGEN_PAGE_DE.railLabelBundesrat : vb ? ANLIEGEN_PAGE_DE.railLabelVolksbegehren : ANLIEGEN_PAGE_DE.railLabel,
    statementsHeading: br ? ANLIEGEN_PAGE_DE.statementsHeadingBundesrat : ANLIEGEN_PAGE_DE.statementsHeading,
    rail: anliegenRail(d, headline, placed),
    sections,
    statementsAt,
    participation: anliegenParticipation(d, statementsAt),
    unreadStages: anliegenUnreadStages(d),
    seo: {
      title: `${d.citation}: ${d.title}`,
      description: `${kind} ${d.citation}: Verlauf im ${br ? 'Bundesrat' : 'Nationalrat'}${vb ? ' und Stellungnahmen' : ', Unterstützungen und Stellungnahmen'}.`,
      ogTitle: d.title,
    },
  }
}

// ---------------------------------------------------------------------------
// The list (step 3 of the plan)
// ---------------------------------------------------------------------------

export const ANLIEGEN_LIST_DE = {
  title: ANLIEGEN_SECTION_DE,
  /** What an Anliegen is, against an Entwurf: shown before the lede, not in the meta description. */
  definition: 'Anliegen kommen aus der Bevölkerung, nicht von der Regierung.',
  lede: 'Petitionen, Bürgerinitiativen und Volksbegehren im Nationalrat, Petitionen an den Bundesrat – und wo Sie jetzt unterstützen oder Stellung nehmen können.',
  /** The item page's meta description before its record arrives. */
  seoFallback: `Ein ${ANLIEGEN_SECTION_DE}.`,
  artLabel: 'Art',
  periodLabel: 'Zeitraum',
  /** Before the server named the running period: the select's placeholder, as on /entwuerfe. */
  periodPending: 'Zeitraum …',
  onlyOpen: 'Nur offene',
  /**
   * Why „Nur offene" cannot be used in an ended period (the toggle stays in
   * place, dashed, as „Stellungnahme möglich" on /entwuerfe where a station
   * rules it out). A window closes when the treatment in the Nationalrat
   * ends, and the period ends it: a Petition stops, a Bürgerinitiative and a
   * Volksbegehren move on under a number of the next period. GP XXVII, read
   * 15.11.2026: no item open.
   */
  onlyOpenEnded: 'In einer beendeten Gesetzgebungsperiode ist keine Beteiligung mehr möglich.',
  loading: 'Anliegen werden geladen …',
  /**
   * The list's search (16.11.2026): over a row's title, citation and kind —
   * no name stands in any of them (the reader drops them before the cache).
   * The count line keeps counting the set; the matches are said beside it.
   */
  search: 'Anliegen durchsuchen',
  matches: (n: number, q: string) => `${formatNumberDe(n)} ${n === 1 ? 'passt' : 'passen'} zu „${q}“`,
  noMatch: (q: string) => `Kein Anliegen dieser Auswahl passt zu „${q}“.`,
  /**
   * The count line's clause under chosen topics, as the search's („· 12 zum
   * Thema Bildung"). „Noch ohne Thema" is no topic, so it is said as what
   * it is: „· 3 noch ohne Thema", „· 15 zum Thema Bildung oder noch ohne Thema".
   */
  topicMatches: (n: number, chosen: readonly string[]) => {
    const topics = chosen.filter((t) => t !== TOPIC_NONE)
    const none = chosen.includes(TOPIC_NONE)
    const which = topics.length === 0
      ? 'noch ohne Thema'
      : `${topics.length === 1 ? `zum Thema ${topicLabelDe(topics[0]!)}` : `zu ${formatNumberDe(topics.length)} Themen`}${none ? ' oder noch ohne Thema' : ''}`
    return `${formatNumberDe(n)} ${which}`
  },
  noTopicMatch: 'Kein Anliegen dieser Auswahl hat eines der gewählten Themen.',
  clearTopics: 'Themen zurücksetzen',
  clear: 'Suche löschen',
  /**
   * A carried Bürgerinitiative's or Volksbegehren's Kennung (07.12.2026):
   * „· aus der XXVII. GP" after its citation, in the row's note token
   * (`EntryView.note`), so a screen reader reads the same words. The
   * period is the predecessor's own, from its link.
   */
  carriedFrom: (gp: string) => `aus der ${gpNameDe(gp)}`,
  /** The count line's clause for carried rows (`carriedFromPreviousDe`): „18 aus der XXVII. GP übernommen", under a span „…, nicht in diesem Zeitraum eingelangt". */
  carriedCount: (counted: string, gp: string, inSpan: boolean) => `${counted} aus der ${gpNameDe(gp)} übernommen${inSpan ? ', nicht in diesem Zeitraum eingelangt' : ''}`,
  /** Rows whose record did not say whether they were carried. */
  carriedUnread: (n: number) => `bei ${formatNumberDe(n)} nicht lesbar, ob übernommen`,
  /** The list's request failed: in the rows' place, with „Erneut versuchen" (`ListBoxState`). */
  failed: { text: gapLabelDe('Anliegen', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' },
  /**
   * The column headings this list adds over its rows (`EntryList`, `lead`
   * and `secondColumn`). „Stellungnahmen" and „Stand" follow them: the draft
   * lists' own headings, which `EntryList` draws for every list.
   */
  columns: { lead: 'Anliegen', support: 'Unterstützungen' },
} as const

/**
 * The open Anliegen as the list counts them on arrival (16.11.2026, the
 * homepage's door): the running period's „Alle" with „Nur offene"
 * (`anliegenRowsInView`, `filterAnliegenRows`), the same rows the count
 * line's „N offen" counts. Rows whose participation was not read
 * (`open === null`) are counted apart, never as closed; the kinds whose list
 * did not arrive are named (`anliegenUnreadKinds`).
 */
export function anliegenOpenCount(data: AnliegenViewData & Pick<AnliegenListResponse, 'unread'>): { open: number; unknown: number; unreadKinds: AnliegenKind[] } {
  const rows = anliegenRowsInView(data, 'alle')
  return {
    open: filterAnliegenRows(rows, 'alle', true).length,
    unknown: rows.filter((r) => r.open === null).length,
    unreadKinds: anliegenUnreadKinds(data),
  }
}

/**
 * The select „Zeitraum" (`?gp=`): the periods the list offers
 * (`anliegenListGps`), named as /entwuerfe names them — „seit 24.10.2024 (GP
 * XXVIII)", „23.10.2019 – 23.10.2024 (GP XXVII)" (`gpSpanLabelDe`). Before
 * the server named the running period the chosen one stands alone, or
 * „Zeitraum …" — never a blank select.
 */
export function anliegenPeriodOptions(gps: readonly string[], chosen: string): { value: string; label: string }[] {
  if (!gps.length) return [{ value: chosen, label: chosen ? gpSpanLabelDe(chosen) : ANLIEGEN_LIST_DE.periodPending }]
  return gps.map((gp) => ({ value: gp, label: gpSpanLabelDe(gp) }))
}

/** The select „Art": every kind, or one. `alle` is no kind. */
export type AnliegenArt = AnliegenKind | 'alle'

export const ANLIEGEN_ART_OPTIONS: readonly { value: AnliegenArt; label: string; selectLabel?: string }[] = [
  { value: 'alle', label: 'Alle', selectLabel: 'Alle Arten' },
  { value: 'petition', label: ANLIEGEN_KIND_LABEL.petition.many },
  { value: 'buergerinitiative', label: ANLIEGEN_KIND_LABEL.buergerinitiative.many },
  { value: 'volksbegehren', label: ANLIEGEN_KIND_LABEL.volksbegehren.many },
  { value: 'petition-bundesrat', label: ANLIEGEN_KIND_LABEL['petition-bundesrat'].many },
]

/** `?art=` → the choice; anything unknown is „Alle", never an error. */
export function anliegenArtOf(raw: unknown): AnliegenArt {
  const v = Array.isArray(raw) ? raw[0] : raw
  return v === 'petition' || v === 'buergerinitiative' || v === 'volksbegehren' || v === 'petition-bundesrat' ? v : 'alle'
}

/**
 * The Petitionen an den Bundesrat that arrived within a period's window
 * (`gpWindow`, both ends inclusive, the bounds /entwuerfe files the Länder
 * by): the Bundesrat has no period, so a period holds those of its days. A
 * row without a day of arrival stands in none, and the count line says how
 * many (`bundesratFactsOf`). The server reads the records of a period's rows
 * first, by the same predicate (`anliegenArrivedInGp`).
 *
 * In the running period an older one that may still be open stands too
 * (07.12.2026, `bundesratCarriedOver`): no period ends a Petition an den
 * Bundesrat, and the open window is what a reader comes for. Open deadlines
 * of the previous period are carried over the same way
 * (docs/decisions/framing.md); the count line says how many.
 */
export function bundesratRowsInPeriod(rows: readonly AnliegenRow[], gp: string, currentGp: string): AnliegenRow[] {
  return rows.filter((r) => anliegenArrivedInGp(r.arrivedAt, gp) || (gp === currentGp && bundesratCarriedOver(r, gp)))
}

/**
 * A Petition an den Bundesrat that arrived before the period and is open or
 * not known to be closed: one whose participation was not read is carried
 * over too, so the list says „nicht lesbar" instead of „keine offen".
 */
export function bundesratCarriedOver(r: AnliegenRow, gp: string): boolean {
  const from = gpWindow(gp)?.from
  return anliegenIsBundesrat(r.root.kind) && r.open !== false && !!from && !!r.arrivedAt && r.arrivedAt < from
}

/** The response as the row helpers read it; `currentGp` carries the open Petitionen an den Bundesrat over. */
type AnliegenViewData = Pick<AnliegenListResponse, 'gp' | 'currentGp' | 'rows' | 'bundesrat'>

/**
 * The rows the choice of „Art" draws from: one kind of the period, or under
 * „Alle" the period's three kinds and the Petitionen an den Bundesrat of its
 * days. The Bundesrat's own tab takes the period's days too (07.12.2026;
 * every Petition an den Bundesrat, whatever the period, until then): one
 * list counts the same petitions one way under every tab, as /entwuerfe
 * files a Land's draft by the Bund's period (`gpWindow`).
 */
export function anliegenRowsInView(data: AnliegenViewData, art: AnliegenArt): AnliegenRow[] {
  if (art === 'petition-bundesrat') return bundesratRowsInPeriod(data.bundesrat.rows, data.gp, data.currentGp)
  if (art === 'alle') return [...data.rows, ...bundesratRowsInPeriod(data.bundesrat.rows, data.gp, data.currentGp)]
  return data.rows
}

/** The kinds whose list could not be read, the Petitionen an den Bundesrat among them. */
export function anliegenUnreadKinds(data: Pick<AnliegenListResponse, 'unread' | 'bundesrat'>): AnliegenKind[] {
  return data.bundesrat.unread ? [...data.unread.kinds, 'petition-bundesrat'] : data.unread.kinds
}

/**
 * The orders of the list (07.12.2026, `?sort=`, `?reverse=1` as on
 * /entwuerfe): by the last step, the list's own and the default, or by one of
 * the two participation counts. Never by state or outcome
 * (docs/decisions/framing.md), and no A–Z: the search finds a title faster.
 */
export const ANLIEGEN_SORTS = ['stand', 'unterstuetzungen', 'stellungnahmen'] as const
export type AnliegenSort = typeof ANLIEGEN_SORTS[number]

/** `?sort=` → the order; anything unknown is the default, never an error. */
export function anliegenSortOf(raw: unknown): AnliegenSort {
  const v = Array.isArray(raw) ? raw[0] : raw
  return ANLIEGEN_SORTS.find((k) => k === v) ?? 'stand'
}

/**
 * The orders as the column header carries them (`EntryList`, `SortHeader`)
 * and the phone's select, where no header is drawn (`useReversibleSort`).
 */
export const ANLIEGEN_SORT_DE = {
  columns: {
    second: { key: 'unterstuetzungen', order: 'meiste zuerst', reverseOrder: 'wenigste zuerst' },
    count: { key: 'stellungnahmen', order: 'meiste zuerst', reverseOrder: 'wenigste zuerst' },
    state: { key: 'stand', order: 'neueste zuerst', reverseOrder: 'älteste zuerst' },
  },
  options: {
    stand: 'Neuester Stand zuerst',
    standReversed: 'Ältester Stand zuerst',
    unterstuetzungen: 'Meiste Unterstützungen',
    unterstuetzungenReversed: 'Wenigste Unterstützungen',
    stellungnahmen: 'Meiste Stellungnahmen',
    stellungnahmenReversed: 'Wenigste Stellungnahmen',
  },
  label: 'Sortieren',
} as const

/**
 * What an order by a count does with the rows it cannot rank (07.12.2026,
 * maintainer's decision; as /entwuerfe's „Gereiht sind nur …"): they stand
 * last in both directions, by their last step, and the list says why — a
 * Volksbegehren takes no Unterstützungen in the Nationalrat, a count not
 * read is a gap. Only while such a row is in view, one sentence per cause.
 */
export function anliegenSortNotesDe(views: readonly Pick<EntryView, 'secondCount' | 'participation'>[], sort: AnliegenSort): string[] {
  const unread = (n: number, what: string) => gapDe('unavailable', `${what} bei ${formatNumberDe(n)} Anliegen, ${n === 1 ? 'das deshalb am Ende steht' : 'die deshalb am Ende stehen'}.`)
  // A count not recorded, or not possible, says where its rows stand in the head's sentence that says why
  // (`anliegenCountsUnrecordedDe`, `anliegenStatementsImpossibleDe`): one line, not two about the same rows.
  if (sort === 'unterstuetzungen') {
    const vb = views.filter((v) => v.secondCount?.value.kind === 'impossible').length
    const missing = views.filter((v) => v.secondCount?.value.kind === 'unavailable').length
    return [
      vb ? `Volksbegehren nehmen im Nationalrat keine Unterstützungen; ${vb === 1 ? 'es steht' : 'sie stehen'} am Ende.` : '',
      missing ? unread(missing, 'die Unterstützungen') : '',
    ].filter(Boolean)
  }
  if (sort === 'stellungnahmen') {
    const missing = views.filter((v) => v.participation.kind === 'unavailable').length
    return missing ? [unread(missing, 'die Stellungnahmen')] : []
  }
  return []
}

/**
 * The list's order. By the last step: newest first, the day of arrival
 * where the record did not arrive. By a count: most first. Reversed turns
 * the dates or counts round, never the block: a row without a day or a
 * count (not read; a Volksbegehren takes no Unterstützungen in the
 * Nationalrat) stands last either way, as on /entwuerfe. Equal counts keep
 * the newest step first.
 */
export function sortAnliegenRows(rows: readonly AnliegenRow[], sort: AnliegenSort = 'stand', reversed = false): AnliegenRow[] {
  const dir = reversed ? -1 : 1
  const day = (r: AnliegenRow) => r.lastStepAt ?? r.arrivedAt ?? null
  /* A 0 Parliament did not record (`anliegenCountState`) is no count, and stands last like one not read. */
  const counted = (r: AnliegenRow, which: AnliegenCountKey): number | null => {
    const c = rowCountState(r, which)
    return c.kind === 'count' ? c.count : null
  }
  const count = (r: AnliegenRow): number | null =>
    sort === 'stellungnahmen'
      ? counted(r, 'statements')
      : sort === 'unterstuetzungen'
        ? (r.root.kind === 'volksbegehren' ? null : counted(r, 'support'))
        : null
  /* Missing last whatever the direction; otherwise larger first, times `d`. */
  function desc<T extends string | number>(a: T | null, b: T | null, d: number): number {
    if (a === b) return 0
    if (a === null) return 1
    if (b === null) return -1
    return (a < b ? 1 : -1) * d
  }
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => (sort === 'stand' ? 0 : desc(count(a.r), count(b.r), dir)) ||
      desc(day(a.r), day(b.r), sort === 'stand' ? dir : 1) ||
      a.i - b.i)
    .map(({ r }) => r)
}

/** The rows of the chosen kind, and only the open ones while the toggle is on. `open === null` is not open. */
export function filterAnliegenRows(rows: readonly AnliegenRow[], art: AnliegenArt, onlyOpen: boolean): AnliegenRow[] {
  return rows.filter((r) => (art === 'alle' || r.root.kind === art) && (!onlyOpen || r.open === true))
}

/**
 * What the search reads of a row (16.11.2026): what the row shows — title,
 * citation, kind. No name stands in any of them (the reader drops them
 * before the cache). The list and the site search (`/suche`) read the same.
 */
export function anliegenHaystack(v: Pick<EntryView, 'title' | 'citation' | 'kindLabel'>): string {
  return `${v.title} ${v.citation ?? ''} ${v.kindLabel ?? ''}`
}

/**
 * The rows the list shows for `?q=…&alle=1` (17.11.2026, the site search):
 * every kind, open and closed, in the list's order, narrowed by the term.
 */
export function anliegenSearchRows(data: AnliegenViewData, q: string): EntryView[] {
  return filterAnliegenRows(sortAnliegenRows(anliegenRowsInView(data, 'alle')), 'alle', false)
    .map(anliegenRowView)
    .filter((v) => !q || matchesQuery(anliegenHaystack(v), q))
}

/** A row assigned again from the previous period, with its predecessor read (`AnliegenRow.carriedFrom`). */
export function isCarried<R extends Pick<AnliegenRow, 'carriedFrom'>>(r: R): r is R & { carriedFrom: AnliegenPeriodRef } {
  return r.carriedFrom !== null && r.carriedFrom !== 'unread'
}

/**
 * The count line's words for the carried rows (07.12.2026): „18 aus der
 * XXVII. GP übernommen" on a kind's tab, „18 Bürgerinitiativen und 4
 * Volksbegehren aus der XXVII. GP übernommen" under „Alle" (only the kinds
 * that have any), „…, nicht in diesem Zeitraum eingelangt" under a span,
 * which left them out; then „bei N nicht lesbar, ob übernommen" for the rows
 * whose record did not say. The period is always the one before
 * (§ 21 Abs. 1a GOG-NR). Empty where nothing applies.
 */
function carriedFromPreviousDe(carried: readonly AnliegenRow[], unread: number, art: AnliegenArt, inSpan: boolean): string {
  /* The period as each row's own record names it (review, 07.12.2026: not
   * worked out from the numeral beside the rows' own), one clause per
   * predecessor period — by § 21 Abs. 1a always one, the one before. */
  const byPeriod = new Map<string, AnliegenRow[]>()
  for (const r of carried.filter(isCarried)) byPeriod.set(r.carriedFrom.gp, [...(byPeriod.get(r.carriedFrom.gp) ?? []), r])
  const clauses = [...byPeriod].map(([from, rows]) => {
    const counted = (art === 'alle' ? (['buergerinitiative', 'volksbegehren'] as const) : [art])
      .map((kind) => {
        const n = rows.filter((r) => r.root.kind === kind).length
        if (!n) return ''
        return art === 'alle' ? `${formatNumberDe(n)} ${n === 1 ? ANLIEGEN_KIND_LABEL[kind].one : ANLIEGEN_KIND_LABEL[kind].many}` : formatNumberDe(n)
      })
      .filter(Boolean)
    return counted.length ? ANLIEGEN_LIST_DE.carriedCount(listDe(counted), from, inSpan) : ''
  })
  return [...clauses, unread ? ANLIEGEN_LIST_DE.carriedUnread(unread) : ''].filter(Boolean).join('; ')
}

/**
 * The count line: „44 offen von 65 in der XXVIII. Gesetzgebungsperiode",
 * with the toggle off „65 in der …, 44 davon offen"; in an ended period
 * „222 in der XXVII. Gesetzgebungsperiode". Counted over the rows
 * that were read: a kind that failed is named in `anliegenUnreadDe`, never
 * counted as 0. Rows whose participation was not read are said, not
 * counted as closed. The rows carried from the previous period are named
 * in a bracket after the period („36 Bürgerinitiativen in der XXVIII.
 * Gesetzgebungsperiode (18 aus der XXVII. GP übernommen), 5 davon offen",
 * `carriedFromPreviousDe`); under a span they are not counted, only named.
 */
export function anliegenCountLineDe(
  gp: string,
  rows: readonly AnliegenRow[],
  art: AnliegenArt,
  onlyOpen: boolean,
  periodEnded = false,
  /** A span of the reader's own (`anliegenRowsInSpan`): its days, the rows of the kind it could not place, and the carried ones it left out. */
  span: { window: DateWindow; undated: number; carried: readonly AnliegenRow[] } | null = null,
  /** The Petitionen an den Bundesrat without a day of arrival, where the choice holds them (`bundesratFactsOf`): they stand in no period. */
  bundesratUndated = 0,
): string {
  const ofKind = rows.filter((r) => art === 'alle' || r.root.kind === art)
  const open = ofKind.filter((r) => r.open === true).length
  const unknown = ofKind.filter((r) => r.open === null).length
  const total = formatNumberDe(ofKind.length)
  const noun = ` ${art === 'alle' ? 'Anliegen' : ofKind.length === 1 ? ANLIEGEN_KIND_LABEL[art].one : ANLIEGEN_KIND_LABEL[art].many}`
  const unknownPart = unknown ? `; bei ${formatNumberDe(unknown)} ist die Beteiligung nicht lesbar` : ''
  /* A row without a day of arrival falls in no span and, for a Petition an
   * den Bundesrat, in no period: said, never dropped in silence. */
  const undated = (span?.undated ?? 0) + bundesratUndated
  const undatedPart = undated
    ? ` (${formatNumberDe(undated)} ${undated === 1 ? 'Anliegen ohne Tag des Einlangens steht' : 'Anliegen ohne Tag des Einlangens stehen'} in keinem Zeitraum)`
    : ''
  const br = art === 'petition-bundesrat' ? 0 : ofKind.filter((r) => anliegenIsBundesrat(r.root.kind)).length
  /* The ones carried over from an earlier period (`bundesratRowsInPeriod`),
   * said apart: they did not arrive in it. Open, or not read. */
  const carriedRows = span ? [] : ofKind.filter((r) => bundesratCarriedOver(r, gp))
  const carried = carriedRows.length
  const carriedOpen = carriedRows.filter((r) => r.open === true).length
  const carriedUnread = carried - carriedOpen
  const carriedDe = [
    carriedOpen ? `${formatNumberDe(carriedOpen)} aus einer früheren Periode, weil noch offen` : '',
    carriedUnread ? `${formatNumberDe(carriedUnread)} aus einer früheren Periode, bei ${carriedUnread === 1 ? 'der' : 'denen'} nicht lesbar ist, ob sie noch offen ${carriedUnread === 1 ? 'ist' : 'sind'}` : '',
  ].filter(Boolean).join('; ')
  /* A Bürgerinitiative or Volksbegehren assigned again from the previous
   * period (`AnliegenRow.carriedFrom`): in a period it is one of its rows
   * and the bracket names how many; a span left it out
   * (`anliegenRowsInSpan`), so the bracket says it did not arrive there. */
  const fromPrevious = carriedFromPreviousDe(
    span ? span.carried : ofKind.filter(isCarried),
    ofKind.filter((r) => r.carriedFrom === 'unread').length,
    art,
    span !== null,
  )
  /* „Alle" with Petitionen an den Bundesrat in view as well: ONE bracket,
   * the Bundesrat's „davon …" first, right after the total it is a share of,
   * then the carried part after „; " (maintainer, 07.12.2026: after the
   * carried part „davon 30" read as a share of the 22 carried). Two brackets
   * side by side read as a stammer. */
  const brDe = br ? `davon ${formatNumberDe(br)} ${br === 1 ? 'Petition' : 'Petitionen'} an den Bundesrat${span ? '' : `, nach dem Tag des Einlangens${carried ? `; ${carriedDe}` : ''}`}` : ''
  const bracket = [brDe, fromPrevious].filter(Boolean).join('; ')
  const brPart = bracket ? ` (${bracket})` : ''
  /* The period stands in the select „Zeitraum" right above, so the line
   * does not name it again (13.12.2026, maintainer). Under a span of the
   * reader's own every row is placed by the day it arrived, and the line
   * says so — the day the span counts by. The Bundesrat's tab says it
   * placed its rows by that day too, as „Alle" does in its parenthesis,
   * unless some of its rows were carried over. */
  const tabDay = art === 'petition-bundesrat' && !carried ? ', in diesem Zeitraum eingelangt' : ''
  const tabCarried = art === 'petition-bundesrat' && carried ? ` (davon ${carriedDe})` : ''
  const where = `${span ? ` eingelangt ${windowDatesDe(span.window)}` : `${tabDay}${tabCarried}`}${brPart}${undatedPart}`
  // An ended period: how many are open is no news there (`onlyOpenEnded`), so
  // the line counts the items and says nothing of an open window.
  if (periodEnded) return `${total}${noun}${where}`
  const line = onlyOpen
    ? `${formatNumberDe(open)} offen von ${total}${noun}${where}`
    : `${total}${noun}${where}, ${formatNumberDe(open)} davon offen`
  return `${line}${unknownPart}`
}

/** „Gerade nicht abrufbar: die Bürgerinitiativen." — the failed kinds within the choice, one gap sentence. */
export function anliegenUnreadDe(kinds: readonly AnliegenKind[], art: AnliegenArt): string[] {
  const failed = kinds.filter((k) => art === 'alle' || k === art).map((k) => `die ${ANLIEGEN_KIND_LABEL[k].many}`)
  return failed.length ? [gapDe('unavailable', `${listDe(failed)}.`)] : []
}

/** An empty list's notice: its title, a note, a period to switch to, and a place outside the monitor that holds what the reader looked for. */
export interface AnliegenEmpty {
  title: string
  note: string | null
  to: { gp: string; label: string } | null
  elsewhere?: { before: string; label: string; href: string }
}

/**
 * The Volksbegehren collecting Unterstützungserklärungen now, at the
 * Bundesministerium für Inneres (read 08.12.2026: „Derzeit können für
 * folgende beim BMI registrierte Volksbegehren Unterstützungserklärungen
 * abgegeben werden"): where a reader who finds none open in the Nationalrat
 * can support one before it arrives there.
 */
export const BMI_VOLKSBEGEHREN_AKTUELL = 'https://www.bmi.gv.at/411/start.html'
// „Unterstützungserklärungen", the ministry's word: on this list „Unterstützungen" are Parliament's online support.
const VB_COLLECTING = { before: 'Volksbegehren, die gerade Unterstützungserklärungen sammeln: ', label: 'beim Bundesministerium für Inneres', href: BMI_VOLKSBEGEHREN_AKTUELL } as const

/**
 * Whether the view reaches before the first period from which Volksbegehren
 * are followed (`VOLKSBEGEHREN_FIRST_GP`): since 12.12.2026 the list offers
 * GP XX and XXI for their Petitionen and Bürgerinitiativen, and holds no
 * Volksbegehren of them. A span of the reader's own reaches before it where
 * it starts before that period's first day.
 */
export function anliegenReachesBeforeVolksbegehren(gp: string, spanFrom: string | null): boolean {
  if (spanFrom !== null) {
    const first = gpWindow(VOLKSBEGEHREN_FIRST_GP)?.from
    return first !== undefined && spanFrom < first
  }
  const n = romanToInt(gp)
  const first = romanToInt(VOLKSBEGEHREN_FIRST_GP)
  return n !== null && first !== null && n < first
}

/** The Volksbegehren the list does not hold, said once („Nicht im Monitor"), in the words of a refused one's page (`notFollowedVolksbegehrenDe`). */
export const ANLIEGEN_VOLKSBEGEHREN_BEFORE_DE = gapDe(
  'outOfScope',
  `Volksbegehren vor der ${periodDe(VOLKSBEGEHREN_FIRST_GP)}. Die Einträge des Parlaments zu diesen Volksbegehren sind zu lückenhaft für eine eigene Seite.`,
)

/**
 * The line in the box's head where the view reaches before
 * `VOLKSBEGEHREN_FIRST_GP` under „Alle" or the Volksbegehren's tab, else
 * null: the rows of such a period hold no Volksbegehren, and the list must
 * not read as if there were none.
 */
export function anliegenVolksbegehrenBeforeDe(view: { art: AnliegenArt; gp: string; spanFrom: string | null }): string | null {
  if (view.art !== 'alle' && view.art !== 'volksbegehren') return null
  return anliegenReachesBeforeVolksbegehren(view.gp, view.spanFrom) ? ANLIEGEN_VOLKSBEGEHREN_BEFORE_DE : null
}

/**
 * The line in the box's head for the counts Parliament did not record in
 * the rows' periods (`ANLIEGEN_COUNT_FIRST_GP`), only while such a row is in
 * view. Both counts are one gap of one source, so they are one sentence
 * (12.12.2026, maintainer: five lines stood above the rows).
 */
export function anliegenCountsUnrecordedDe(rows: readonly AnliegenRow[], sort: AnliegenSort = 'stand'): string[] {
  const unrecorded = (which: AnliegenCountKey) => rows.filter((r) => r.root.kind !== 'volksbegehren' && rowCountState(r, which).kind === 'unrecorded').length
  const support = unrecorded('support')
  const statements = unrecorded('statements')
  const text = support && statements ? COUNT_UNRECORDED_DE.both : support ? COUNT_UNRECORDED_DE.support : statements ? COUNT_UNRECORDED_DE.statements : null
  if (!text) return []
  // Under an order by that count, where its rows stand, in the same line (13.12.2026, maintainer).
  const last = sort === 'unterstuetzungen' && support
    ? atTheEndDe(support, 'Anliegen ohne verzeichnete Unterstützungen')
    : sort === 'stellungnahmen' && statements
      ? atTheEndDe(statements, 'Anliegen ohne verzeichnete Stellungnahmen')
      : null
  return [gapDe('notPublished', last ? `${text.replace(/\.$/, '')}; ${last}` : text)]
}

/** „3 Anliegen ohne … stehen am Ende." — where the rows a count order cannot rank stand. */
function atTheEndDe(n: number, what: string, why = ''): string {
  return `${formatNumberDe(n)} ${what} ${n === 1 ? 'steht' : 'stehen'} ${why}am Ende.`
}

/**
 * The line in the box's head while a Volksbegehren on which no
 * Stellungnahme was possible is in view (`predatesFiling`, 13.12.2026):
 * the Vorlage's sentence, once. No lead word: nothing is missing, the
 * procedure did not allow it.
 */
export function anliegenStatementsImpossibleDe(rows: readonly AnliegenRow[], sort: AnliegenSort = 'stand'): string[] {
  const n = rows.filter((r) => rowCountState(r, 'statements').kind === 'impossible').length
  if (!n) return []
  // Under the order by Stellungnahmen, where these rows stand, in the same line (13.12.2026, maintainer).
  return [sort === 'stellungnahmen'
    // „deshalb“: the first half says why; „ohne Stellungnahmen“ read as nobody having filed (13.12.2026, maintainer).
    ? `${PREDATES_FILING_DE.replace(/\.$/, '')}; ${atTheEndDe(n, 'Volksbegehren', 'deshalb ')}`
    : PREDATES_FILING_DE]
}

/** Which count columns the list draws (`anliegenCountColumns`). */
export interface AnliegenCountColumns {
  support: boolean
  statements: boolean
}

/**
 * A count column is drawn unless no row in view has a value for it and
 * some row's count was not recorded (12.12.2026, maintainer; the Länder's
 * „Stellungnahmen" column went the same way, `docs/decisions/lists.md`):
 * a column of „nicht verzeichnet" in every row says one fact a hundred
 * times, and the head says it once (`anliegenCountsUnrecordedDe`); so does
 * a column of Volksbegehren on which none was possible
 * (`anliegenStatementsImpossibleDe`). A count not read keeps its column; a Volksbegehren's Unterstützungen, which the
 * Nationalrat takes none of, decide nothing either way.
 */
export function anliegenCountColumns(rows: readonly AnliegenRow[]): AnliegenCountColumns {
  // No value: not recorded, or not possible (a Volksbegehren's Stellungnahmen before 01.08.2021).
  const valueless = (k: AnliegenCountState['kind']) => k === 'unrecorded' || k === 'impossible'
  const drawn = (which: AnliegenCountKey) => {
    const states = rows.filter((r) => which === 'statements' || r.root.kind !== 'volksbegehren').map((r) => rowCountState(r, which).kind)
    return states.length === 0 || states.some((k) => !valueless(k))
  }
  return { support: drawn('support'), statements: drawn('statements') }
}

/** The order the list can show: one by a column it does not draw falls back to the last step, as a filter that does not apply is dropped. */
export function anliegenSortIn(sort: AnliegenSort, columns: AnliegenCountColumns): AnliegenSort {
  if (sort === 'unterstuetzungen' && !columns.support) return 'stand'
  if (sort === 'stellungnahmen' && !columns.statements) return 'stand'
  return sort
}

/**
 * What an empty list says — only when the list answered for that kind. With
 * the toggle on, no open item; for a Volksbegehren also where the ones
 * collecting support now stand (`elsewhere`, the Innenministerium's page,
 * 08.12.2026: a place with a link, no gap sentence). Where the participation of
 * a row could not be read, no emptiness is claimed: the sentence says what
 * could not be read.
 */
export function anliegenEmptyDe(
  rows: readonly AnliegenRow[],
  gp: string,
  art: AnliegenArt,
  onlyOpen: boolean,
  /** The days of a span of the reader's own, where one applies. */
  span: DateWindow | null = null,
  /** What the Bundesrat's list holds as a whole, for the tab's empty state (`bundesratFactsOf`). */
  bundesrat: BundesratFacts | null = null,
): AnliegenEmpty {
  const ofKind = rows.filter((r) => art === 'alle' || r.root.kind === art)
  if (onlyOpen && ofKind.some((r) => r.open === null)) {
    return { title: gapDe('unreadable', 'ob Unterstützung und Stellungnahme möglich sind.'), note: null, to: null }
  }
  /* No Volksbegehren in a view that reaches before the period they are
   * followed from is the monitor's scope, never „kein Volksbegehren"
   * (12.12.2026: the list reaches back to XX, the Volksbegehren to XXII). */
  if (art === 'volksbegehren' && !ofKind.length && anliegenReachesBeforeVolksbegehren(gp, span?.from ?? null)) {
    return { title: ANLIEGEN_VOLKSBEGEHREN_BEFORE_DE, note: null, to: null }
  }
  /* Under a span of the reader's own the sentence names its days, never
   * „derzeit" or a period: the reader chose the days. */
  if (span) {
    const days = span.to === null ? `Seit ${formatDateDe(span.from)}` : `Zwischen ${formatDateDe(span.from)} und ${formatDateDe(span.to)}`
    const none = onlyOpen ? ANLIEGEN_NONE_OPEN_DE[art] : ANLIEGEN_NONE_DE[art]
    return {
      title: `${days} ist ${none} eingelangt.`,
      note: null,
      to: null,
      ...(onlyOpen && art === 'volksbegehren' ? { elsewhere: VB_COLLECTING } : {}),
    }
  }
  if (onlyOpen) {
    if (art === 'volksbegehren') {
      return { title: 'Derzeit liegt kein Volksbegehren im Nationalrat, zu dem eine Stellungnahme möglich ist.', note: null, to: null, elsewhere: VB_COLLECTING }
    }
    if (art === 'petition') return { title: 'Derzeit ist keine Petition offen.', note: null, to: null }
    if (art === 'buergerinitiative') return { title: 'Derzeit ist keine Bürgerinitiative offen.', note: null, to: null }
    if (art === 'petition-bundesrat') {
      // Every one of them read closed (their flags and list 143's `AKTIV`); the list stands behind the toggle.
      if (ofKind.length) return { title: 'Derzeit ist keine Petition an den Bundesrat offen.', note: `Alle ${formatNumberDe(ofKind.length)} zeigt die Liste ohne „Nur offene".`, to: null }
      return { title: 'Derzeit ist keine Petition an den Bundesrat offen.', ...bundesratPointer(gp, bundesrat) }
    }
    return { title: 'Derzeit ist kein Anliegen offen.', note: null, to: null }
  }
  if (art === 'petition-bundesrat') {
    if (bundesrat && !bundesrat.total) return { title: 'Das Parlament führt keine Petition an den Bundesrat.', note: null, to: null }
    return { title: `In der ${periodDe(gp)} ist keine Petition an den Bundesrat eingelangt.`, ...bundesratPointer(gp, bundesrat) }
  }
  return { title: `In der ${periodDe(gp)} liegt ${ANLIEGEN_NONE_DE[art]} vor.`, note: null, to: null }
}

/**
 * What the Bundesrat's list holds as a whole, which no period's rows show:
 * how many there are, the newest with its period (null where no day places
 * one), and how many carry no day of arrival and so stand in no period.
 */
export interface BundesratFacts { total: number; latest: { day: string; gp: string } | null; undated: number }

export function bundesratFactsOf(rows: readonly AnliegenRow[]): BundesratFacts {
  const day = rows.reduce<string | null>((m, r) => (r.arrivedAt && (!m || r.arrivedAt > m) ? r.arrivedAt : m), null)
  const gp = day ? gpOfDay(day) : null
  return { total: rows.length, latest: day && gp ? { day, gp } : null, undated: rows.filter((r) => !r.arrivedAt).length }
}

/**
 * Where an empty Bundesrat tab points (07.12.2026): to the period of the
 * newest petition, where the period in view lies after it — the running
 * period has none (the newest arrived on 05.04.2024). Nothing where the
 * period in view lies before it: „die letzte" would be false there. A
 * petition without a day of arrival may have arrived in any period, so the
 * empty sentence is not left standing alone: the note says so.
 */
function bundesratPointer(gp: string, facts: BundesratFacts | null): { note: string | null; to: { gp: string; label: string } | null } {
  const undated = facts?.undated
    ? gapDe('unreadable', `der Tag des Einlangens bei ${formatNumberDe(facts.undated)} ${facts.undated === 1 ? 'Petition' : 'Petitionen'} an den Bundesrat; ${facts.undated === 1 ? 'sie steht' : 'sie stehen'} in keinem Zeitraum.`)
    : null
  const latest = facts?.latest
  const from = gpWindow(gp)?.from
  if (!latest || !from || latest.day >= from) return { note: undated, to: null }
  return {
    note: [`Die letzte ist am ${formatDateDe(latest.day)} eingelangt, in der ${periodDe(latest.gp)}.`, undated].filter(Boolean).join(' '),
    to: { gp: latest.gp, label: `Petitionen an den Bundesrat der ${periodDe(latest.gp)}` },
  }
}

/**
 * The Petitionen an den Bundesrat that arrived before the oldest period the
 * list offers (07.12.2026): no period holds them, so where the view reaches
 * back to the list's first day — the oldest period, or a span from that day
 * — they are named with a link each, never dropped in silence. Under „Alle"
 * and the Bundesrat's tab only, narrowed as the rows are („Nur offene", the
 * search). On that day one of 42, 15/PET-BR of 10.04.1997; since the list
 * reaches back to GP XX (12.12.2026) it stands in that period, and none is
 * older than the list.
 */
export function bundesratBeforeList(
  rows: readonly AnliegenRow[],
  view: { art: AnliegenArt; gp: string; spanFrom: string | null; onlyOpen: boolean; q: string },
): Pick<ListGap, 'kind' | 'parts'> | null {
  if (view.art !== 'alle' && view.art !== 'petition-bundesrat') return null
  const reachesBack = view.spanFrom !== null ? view.spanFrom === ANLIEGEN_SPAN_MIN_DAY : view.gp === ANLIEGEN_FIRST_LIST_GP
  if (!reachesBack) return null
  const before = filterAnliegenRows(rows.filter((r) => r.arrivedAt !== null && r.arrivedAt < ANLIEGEN_SPAN_MIN_DAY), 'petition-bundesrat', view.onlyOpen)
    .map(anliegenRowView)
    .filter((v) => !view.q || matchesQuery(anliegenHaystack(v), view.q))
  if (!before.length) return null
  const n = before.length
  return {
    kind: 'outOfScope',
    parts: [
      { text: `${n === 1 ? 'Eine Petition an den Bundesrat ist' : `${formatNumberDe(n)} Petitionen an den Bundesrat sind`} vor dem ${formatDateDe(ANLIEGEN_SPAN_MIN_DAY)} eingelangt, vor der ältesten Periode dieser Liste: ` },
      ...before.flatMap((v, k) => [
        { text: `„${v.title}“ (${v.citation})`, link: { href: v.to ?? '', regular: true } },
        { text: k === n - 1 ? '.' : ', ' },
      ]),
    ],
  }
}

/** „kein Anliegen", „keine Petition" … — the empty sentences' subject, per choice. */
const ANLIEGEN_NONE_DE: Readonly<Record<AnliegenArt, string>> = {
  alle: 'kein Anliegen',
  petition: 'keine Petition',
  buergerinitiative: 'keine Bürgerinitiative',
  volksbegehren: 'kein Volksbegehren',
  'petition-bundesrat': 'keine Petition an den Bundesrat',
}
const ANLIEGEN_NONE_OPEN_DE: Readonly<Record<AnliegenArt, string>> = {
  alle: 'kein offenes Anliegen',
  petition: 'keine offene Petition',
  buergerinitiative: 'keine offene Bürgerinitiative',
  volksbegehren: 'kein offenes Volksbegehren',
  'petition-bundesrat': 'keine offene Petition an den Bundesrat',
}

// ---------------------------------------------------------------------------
// A span of the reader's own (`?von=&bis=`, 18.11.2026, as on /entwuerfe)
// ---------------------------------------------------------------------------

/** The first day the list's calendar offers: the start of the oldest period it lists (`ANLIEGEN_FIRST_LIST_GP`). */
export const ANLIEGEN_SPAN_MIN_DAY = gpWindow(ANLIEGEN_FIRST_LIST_GP)?.from ?? ''

/**
 * `?von=&bis=` as /bund/anliegen applies them: the days held against the Bund's
 * calendar (`customSpanOf`), so the rows are fetched for the one period the
 * span lies in, as on /entwuerfe. The list reaches back to
 * `ANLIEGEN_FIRST_LIST_GP` only: a start before it is moved to that
 * period's first day — the URL is rewritten with it, so the link says what
 * the list shows — and a span wholly before it is no span. Null where none
 * applies.
 */
export function anliegenCustomSpanOf(von: string, bis: string): { von: string; bis: string; span: CustomSpan } | null {
  const asked = orderedRange(von, bis)
  if (!asked.von || (asked.bis && asked.bis < ANLIEGEN_SPAN_MIN_DAY)) return null
  const start = asked.von < ANLIEGEN_SPAN_MIN_DAY ? ANLIEGEN_SPAN_MIN_DAY : asked.von
  const span = customSpanOf(start, asked.bis)
  return span ? { von: start, bis: asked.bis, span } : null
}

/**
 * The rows a span of the reader's own holds: those that arrived within its
 * days (`arrivedAt`, both ends inclusive) — the one day every Anliegen
 * carries from Parliament's list, and the day the Petitionen an den
 * Bundesrat already stand in a period by. Every tab is cut by the span's
 * part in its period, the Bundesrat's too (07.12.2026; unclipped until
 * then, while that tab ignored the period). `undated` counts the rows of the
 * choice without a day, which fall in no span and are said, not dropped.
 *
 * A Bürgerinitiative or Volksbegehren carried from the previous period
 * (`isCarried`) did not arrive in the span: its `arrivedAt` is the day the
 * new period took it up (24.10.2024 for all of XXVIII's). It is left out
 * of the rows and named in `carried` — those of the choice whose day falls
 * in the span —, which the count line says (07.12.2026). A row whose
 * carrying could not be read stays, and the count line says that.
 */
export function anliegenRowsInSpan(
  rows: readonly AnliegenRow[],
  span: { von: string; bis: string; span: CustomSpan },
  art: AnliegenArt,
): { rows: AnliegenRow[]; window: DateWindow; undated: number; carried: AnliegenRow[] } {
  const window = span.span.window
  const ofKind = rows.filter((r) => art === 'alle' || r.root.kind === art)
  const inWindow = rows.filter((r) => inDateWindow(r.arrivedAt, window))
  return {
    rows: inWindow.filter((r) => !isCarried(r)),
    window,
    undated: ofKind.filter((r) => !r.arrivedAt).length,
    carried: inWindow.filter((r) => isCarried(r) && (art === 'alle' || r.root.kind === art)),
  }
}

/**
 * A state in the list's few words — the Stand box is 14 rem wide, and the
 * draft rows' box holds two lines („Stellungnahme möglich" / „zur Vorlage
 * seit 11.11.2026"). The page's headline keeps the full wording
 * (`anliegenStateDe`); the row's words lead there.
 *
 *  - `short`: the second line of an open row's blue box, after „Beteiligung
 *    möglich" — one line with its date („In Behandlung · zuletzt
 *    22.10.2026", „Im Fachausschuss · 03.04.2025"). Which subject committee
 *    holds the item stands on its page.
 *  - `label`: the first line of a closed row's grey box, at most two lines;
 *    the headline's words where they fit, and „GP" for „Gesetzgebungsperiode"
 *    as the draft rows say it („Ohne Beschluss – GP beendet").
 */
export function anliegenRowStateWordsDe(state: AnliegenState): { short: string; label: string } {
  switch (state.kind) {
    case 'uebernommen': {
      const text = `In die ${state.successor.gp}. GP übernommen`
      return { short: text, label: text }
    }
    case 'weitergeleitet':
    case 'weitergeleitet-bericht':
      // The committee's own name ran to three lines („An den Ausschuss für
      // Land- und Forstwirtschaft weitergeleitet", GP XXVII); the page names it.
      return { short: 'Im Fachausschuss', label: 'An einen Fachausschuss weitergeleitet' }
    case 'kenntnisnahme-ausschuss':
      // „Kenntnisnahme im Ausschuss · 26.06.2025" wraps in the box; „erledigt" is
      // the motion's own verb („durch Kenntnisnahme im Ausschuss zu erledigen").
      return { short: 'Im Ausschuss erledigt', label: 'Im Ausschuss zur Kenntnis genommen' }
    case 'volksanwaltschaft': {
      // Two lines in the box, the day on the second (`anliegenRowStateParts`).
      const text = state.agreed ? VOLKSANWALTSCHAFT_AGREED : VOLKSANWALTSCHAFT_MOVED
      return { short: text, label: text }
    }
    case 'abstandnahme':
      // Never a row so far: only GP XIX's records stop here, and the list does not offer XIX.
      return { short: 'Im Ausschuss Abstand genommen', label: ABSTANDNAHME }
    case 'volksbegehren-kenntnisnahme':
      return { short: 'Zur Kenntnis genommen', label: 'Vom Nationalrat zur Kenntnis genommen' }
    case 'bericht-zur-kenntnis':
      return { short: 'Bericht zur Kenntnis genommen', label: 'Bericht vom Nationalrat zur Kenntnis genommen' }
    case 'ohne-erledigung-periode-beendet':
      return { short: 'Ohne Erledigung – GP beendet', label: 'Ohne Erledigung – GP beendet' }
    case 'in-behandlung':
      return { short: 'In Behandlung', label: 'In Behandlung' }
    case 'uebermittelt': {
      // A ministry's name runs to four lines („… für Klimaschutz, Umwelt,
      // Energie, Mobilität, Innovation und Technologie"); the page names it.
      const to = state.to
      const text = !to?.length
        ? 'An die Bundesverwaltung übermittelt'
        : to.length > 1
          ? 'An mehrere Bundesministerien übermittelt'
          : to[0] === 'das Bundeskanzleramt' ? 'An das Bundeskanzleramt übermittelt' : 'An ein Bundesministerium übermittelt'
      return { short: text, label: text }
    }
    case 'bundesrat-bericht-zur-kenntnis':
      return { short: 'Bericht zur Kenntnis genommen', label: 'Bericht vom Bundesrat zur Kenntnis genommen' }
    case 'zurueckgezogen':
      return { short: 'Gilt als zurückgezogen', label: 'Gilt als zurückgezogen' }
  }
}

/**
 * The row's state in two parts: the state in the row's words, and what dates
 * it. A state the course dates (the Kenntnisnahme, the forwarding, the
 * plenary's step) carries its own day — the last step's day beside „Im
 * Ausschuss zur Kenntnis genommen" would read as the day of the
 * Kenntnisnahme. The other states are dated by the last step, „zuletzt"; a
 * forwarded item with its subject committee's report names the report. No
 * state read: „Stand nicht gelesen", undated — never a guess.
 */
export function anliegenRowStateParts(
  row: Pick<AnliegenRow, 'state' | 'lastStepAt'>,
  form: 'short' | 'label' = 'label',
): { text: string; date: string | null } {
  if (!row.state) return { text: gapLabelDe('Stand', 'unreadable'), date: null }
  const text = anliegenRowStateWordsDe(row.state)[form]
  const own = 'date' in row.state ? row.state.date : null
  if (own) return { text, date: formatDateDe(own) }
  if (row.state.kind === 'weitergeleitet-bericht' && form === 'label') return { text, date: `dort Bericht ${row.state.report}` }
  return { text, date: row.lastStepAt ? `zuletzt ${formatDateDe(row.lastStepAt)}` : null }
}

/** The row's state on one line, short: „In Behandlung · zuletzt 22.10.2026", „Im Ausschuss erledigt · 26.06.2025". */
export function anliegenRowStateDe(row: Pick<AnliegenRow, 'state' | 'lastStepAt'>): string {
  const { text, date } = anliegenRowStateParts(row, 'short')
  return date ? `${text} · ${date}` : text
}

/**
 * The Stand box at the row's right (`EntryState`, the draft lists' box), two
 * lines as there. Open (`open === true`, list 143's own flag): the blue box,
 * line 1 „Beteiligung möglich" — „Stellungnahme möglich" for a Volksbegehren,
 * which takes no Unterstützung —, line 2 where the item stands, short, with
 * its day; the page's door says which of the two is possible. Closed: the one
 * grey box for every state, line 1 the state, line 2 its day — no state
 * outranks another. `open === null`: grey, line 1 says the participation was
 * not read, line 2 the state; nothing blue on a guess.
 */
export function anliegenRowStand(row: AnliegenRow): EntryState {
  if (row.open === true) {
    return {
      label: row.root.kind === 'volksbegehren' ? 'Stellungnahme möglich' : 'Beteiligung möglich',
      detail: anliegenRowStateDe(row),
      tone: 'neutral',
      actionable: true,
    }
  }
  if (row.open === null) {
    return { label: gapLabelDe('Beteiligung', 'unreadable'), detail: anliegenRowStateDe(row), tone: 'inactive', actionable: false }
  }
  const { text, date } = anliegenRowStateParts(row)
  return { label: text, detail: date, tone: 'inactive', actionable: false }
}

/**
 * The Unterstützungen column. A count not read is „nicht abrufbar" (the
 * draft rows' word for a count asked for and not read), never 0; a
 * Volksbegehren takes none in the Nationalrat — „nicht möglich", an en dash
 * in the column.
 */
export function anliegenSupportCount(row: AnliegenRow): SecondCount {
  const value: SecondCount['value'] = row.root.kind === 'volksbegehren' ? { kind: 'impossible' } : rowCountState(row, 'support')
  return { value, one: 'Unterstützung', many: 'Unterstützungen' }
}

/**
 * One row of the list, in the draft lists' anatomy (`EntryList`/`EntryItem`):
 * the title, the Kennung under it („Petition 21/PET"), the Unterstützungen
 * and Stellungnahmen in two right-aligned columns, the Stand box at the
 * right. Nothing of the draft row's Ressort, EU or „Neu" tokens applies;
 * a carried row's note names the period it came from
 * („Bürgerinitiative 1/BI · aus der XXVII. GP").
 */
export function anliegenRowView(row: AnliegenRow): EntryView {
  return {
    key: `${row.root.kind}-${row.root.inr}`,
    to: anliegenPath(row.root),
    href: null,
    title: row.title,
    titleFull: null,
    kindLabel: ANLIEGEN_KIND_LABEL[row.root.kind].one,
    citation: row.citation ?? anliegenCitation(row.root),
    ministry: null,
    coMinistries: [],
    aliases: [],
    topics: [],
    // „· aus der XXVII. GP" after the citation, where the row was carried (`isCarried`).
    note: isCarried(row) ? ANLIEGEN_LIST_DE.carriedFrom(row.carriedFrom.gp) : null,
    eu: null,
    newLabel: null,
    participation: rowCountState(row, 'statements'),
    secondCount: anliegenSupportCount(row),
    state: anliegenRowStand(row),
  }
}
