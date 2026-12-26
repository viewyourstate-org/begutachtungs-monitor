/**
 * The course of an Anliegen an den Bund — a Petition, a
 * parlamentarische Bürgerinitiative or a Volksbegehren in the Nationalrat,
 * a Petition an den Bundesrat — read from its Verlauf, and the rest of its
 * page from the detail JSON (`docs/decisions/anliegen.md`). „Step 0" is the
 * measurement before it, `pnpm corpus:anliegen`.
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports, so vitest and
 * `scripts/corpus/anliegen.ts` run the same reading as the endpoint.
 *
 * THE COURSE COMES FROM THE STAGES, NEVER FROM THE STATUS. `status.number` 5
 * stands on 76 Petitionen and 16 Bürgerinitiativen without an ending, and
 * `status.description` is only the last stage on 37 of 58 items still in
 * deliberation (step 0, 15.11.2026). Every pattern below is anchored on
 * Parliament's wording as counted there; a stage none of them recognises is
 * counted in `unreadStages` and its text goes nowhere.
 *
 * NO NAME OF A PRIVATE PERSON LEAVES THIS MODULE.
 *  - `names[]`: only „Petition überreicht von" entries are kept, with the
 *    member's name and club: handing a Petition in is the member's own act,
 *    so the page names them (08.12.2026, `docs/decisions/legal.md`, „A
 *    holder of public office is named …"; until then the club only, decision
 *    6 of the plan). The name is kept only beside a link to the member's
 *    page at Parliament (`/person/<n>`), which 997 of the 998 entries in the
 *    cache carry; the one without (XXV/BI/58) keeps its club alone. The
 *    Erstunterzeichner of a Bürgerinitiative is a private person on all 36
 *    of GP XXVIII; the function text decides, not the kind (one
 *    Bürgerinitiative carries a „Petition überreicht von" entry).
 *  - A committee's request for a statement keeps its date and whether it was
 *    adopted, never whom it asks: 222 of 1,796 addressees carry a person
 *    behind a „;", others behind a „*", and some requests go to a person
 *    alone.
 *  - A media reference („siehe auch <Medium oder Autor> (2006): <Schlagzeile>.
 *    (N/MED-K/XXII. GP)", 19 on 80/PET XXII) names authors and quotes
 *    headlines; it is cut to „siehe auch (gekürzt)" before anything keeps it.
 *  - No stage text is returned at all, only the typed facts read off it.
 *  - The speeches of a debate in plenary (08.12.2026, `debates.ts`): a
 *    speaker is named for their own act, and only beside a link to their
 *    page at Parliament (`/person/<n>`); the reduced record keeps each
 *    table rebuilt by that gate (`reduceSpeechTable`), so no other name of
 *    the table reaches a cache. Until that day the tables were dropped.
 *  - The Parlamentskorrespondenz's articles keep their four fields
 *    (`reduceCorrespondence`): Parliament's own titles, quoted on the page.
 */
import type {
  AnliegenCarriedFrom,
  AnliegenClubVote,
  AnliegenCommittee,
  AnliegenCounts,
  AnliegenCourse,
  AnliegenDetail,
  AnliegenDisposal,
  AnliegenDuties,
  AnliegenEnd,
  AnliegenKind,
  AnliegenParticipation,
  AnliegenPeriodRef,
  AnliegenPlenary,
  AnliegenPresenter,
  AnliegenReportRef,
  AnliegenResolution,
  AnliegenRoot,
  AnliegenSitting,
  AnliegenStatementRequest,
  AnliegenSubjectCommittee,
  AnliegenTransmission,
  CorrespondenceArticle,
} from '../../../shared/types'
import {
  BUNDESRAT_PETITION_CITATION_RE,
  VOLKSBEGEHREN_FIRST_GP,
  anliegenCanBeCarried,
  anliegenCitation,
  anliegenIsBundesrat,
  anliegenParliamentUrl,
  anliegenRootOfHref,
} from '../../../shared/utils/anliegen'
import { romanToInt } from '../../../shared/utils/gp'
import { parliamentPathname } from '../../../shared/utils/safeExternalUrl'
import { parseGermanDate, parseIsoDate } from './dates'
import { readClubVote } from './clubVote'
import { isFilingOpen, mapDocuments, type RawDocumentGroup } from './detailJson'
import { assignArticles, reduceCorrespondence, type RawCorrespondence } from './correspondence'
import { isDebateStageText, readDebates, reduceProtocolRefs, reduceSpeechTable } from './debates'
import type { RawProtocolRef, RawSpeechTable } from './phases'
import { extractLinks, stripHtmlToText } from './htmlText'
import { topicsOf } from './topics'
import type { VorlageRow } from './list101'

// ---------------------------------------------------------------------------
// Raw shapes (loosely typed — upstream is not contractual)
// ---------------------------------------------------------------------------

export interface RawAnliegenStage {
  date?: string | null
  text?: string | null
  /** The speakers' table of „Wortmeldungen in der Debatte" (`debates.ts`). */
  reden?: RawSpeechTable | null
  /** The protocol pages of „N. Sitzung: Debatte", kept on that stage only. */
  fsth?: RawProtocolRef[] | null
}

export interface RawAnliegenPhase {
  name?: string | null
  stages?: RawAnliegenStage[] | null
  /** The Parlamentskorrespondenz's articles Parliament places in this phase. */
  correspondence?: RawCorrespondence[] | null
}

export interface RawAnliegenName {
  funktext?: string | null
  name?: string | null
  /** The member's page at Parliament, „/person/8245"; absent on a private person. */
  url?: string | null
  frak_code?: string | null
}

/** As much of an Anliegen's detail JSON as this module reads. */
export interface AnliegenContent {
  ityp?: string | null
  doktyp?: string | null
  title?: string | null
  zitation?: string | null
  einlangen?: string | null
  statementsstate?: unknown
  approvalstate?: unknown
  status?: { number?: number | string | null; description?: string | null } | null
  phase?: RawAnliegenPhase[] | null
  documents?: RawDocumentGroup[] | null
  names?: RawAnliegenName[] | null
  reference?: { text?: string | null; url?: string | null; zitation?: string | null }[] | null
  /** Parliament's topics, read only through `topicsOf` (raw and reduced share its shape). */
  topics?: unknown
  /** The Parlamentskorrespondenz's articles about the item (`correspondence.ts`). */
  correspondence?: RawCorrespondence[] | null
}

// ---------------------------------------------------------------------------
// Identity and the reduced record
// ---------------------------------------------------------------------------

/**
 * Whether the record is the item the address asked for. The detail endpoint
 * has answered with another item of the same number (`volksbegehren.md`
 * §5.1), so every read asserts the type: `PET`, `BI`, and for a Volksbegehren
 * the document type `VOLKBG` (its item type `I` is every Beilage's).
 */
export function assertAnliegenContent(content: AnliegenContent | null | undefined, root: AnliegenRoot): boolean {
  if (!content) return false
  switch (root.kind) {
    case 'petition': return (content.ityp ?? '').trim() === 'PET'
    case 'buergerinitiative': return (content.ityp ?? '').trim() === 'BI'
    case 'volksbegehren': return (content.doktyp ?? '').trim() === 'VOLKBG'
    case 'petition-bundesrat': return (content.ityp ?? '').trim() === 'PET-BR'
  }
}

/**
 * Whether the monitor has a page for the item: every Petition and
 * Bürgerinitiative, a Volksbegehren from `VOLKSBEGEHREN_FIRST_GP` on. Pure,
 * so the refusal comes before any upstream read.
 */
export function anliegenIsFollowed(root: AnliegenRoot): boolean {
  // Every Petition an den Bundesrat: all 42 records carry their course (15.11.2026).
  if (root.kind !== 'volksbegehren') return true
  const gp = romanToInt(root.gp)
  const first = romanToInt(VOLKSBEGEHREN_FIRST_GP)
  return gp !== null && first !== null && gp >= first
}

/**
 * Where a Volksbegehren's address as a Vorlage leads — `/bund/vorlagen/<gp>/<nr>`,
 * which reads it as a Beilage of type `I` — and whether it leads anywhere.
 *
 *  - `followed`: its page `/bund/volksbegehren/<gp>/<nr>`; the address
 *    301s there, as an Einspruch's leads to its law (`requireVorlageItem`).
 *  - `before-first-gp`: a Volksbegehren before `VOLKSBEGEHREN_FIRST_GP`;
 *    the refusal with Parliament's address stays, and says from which
 *    period on Volksbegehren are followed.
 *  - null: no Volksbegehren (`pageKindOf` keeps `VOLKBG` without a page of
 *    its own among the Vorlagen, so only the document type decides here).
 */
export function volksbegehrenOfVorlage(
  gp: string,
  ityp: string,
  inr: number,
  doktyp: string | null | undefined,
): { root: AnliegenRoot; followed: boolean } | null {
  if (ityp !== 'I' || (doktyp ?? '').trim() !== 'VOLKBG') return null
  const root: AnliegenRoot = { gp, kind: 'volksbegehren', inr }
  return { root, followed: anliegenIsFollowed(root) }
}

/** The one function text whose entries are kept — members of the Nationalrat or the Bundesrat (41 of 42 Petitionen an den Bundesrat; the 42nd says „Eingebracht von" and is dropped). */
export const PRESENTER_FUNKTEXT = 'Petition überreicht von'

/** A member's page at Parliament, as `names[].url` gives it: the mark that the entry is a member, and the only one beside which a name is kept. */
const MEMBER_PAGE = /^\/person\/\d+$/

/**
 * content.names[] → the „Petition überreicht von" entries as they may be
 * kept: function text, the member's name (only beside `MEMBER_PAGE`, else
 * null), that link and the club. Every other entry goes — the
 * Erstunterzeichner of a Bürgerinitiative among them.
 */
function presenterEntriesOf(names: readonly RawAnliegenName[] | null | undefined): RawAnliegenName[] {
  if (!Array.isArray(names)) return []
  const out: RawAnliegenName[] = []
  for (const n of names) {
    if (n?.funktext !== PRESENTER_FUNKTEXT) continue
    const url = (n.url ?? '').trim()
    const member = MEMBER_PAGE.test(url)
    out.push({
      funktext: PRESENTER_FUNKTEXT,
      name: member ? (n.name ?? '').replace(/\s+/g, ' ').trim() || null : null,
      url: member ? url : null,
      frak_code: (n.frak_code ?? '').trim() || null,
    })
  }
  return out
}

/** content.names[] → the members who handed a Petition in, by name and club; every other entry is dropped. */
export function presentersOf(names: readonly RawAnliegenName[] | null | undefined): AnliegenPresenter[] {
  return presenterEntriesOf(names).map((n) => ({ name: n.name ?? null, club: n.frak_code ?? null }))
}

const REQUEST_STAGE = /^Antrag auf Einholung einer Stellungnahme von\b/
const REQUEST_ADOPTED = /-\s*angenommen\s*$/
/**
 * A Petition an den Bundesrat's plenary stages that name members: the
 * Berichterstatter, and the movers of an Entschließungsantrag. The movers
 * are a group's act and stay unnamed; the Berichterstatter's report is the
 * member's own and could be named (08.12.2026), but no page shows the step
 * (`BR_KNOWN` reads nothing off it), so the name is not kept either.
 */
const BR_REPORTER_STAGE = /^(\d+\. Sitzung)\s*:\s*Berichterstattung durch\b/
const BR_RESOLUTION_STAGE = /^Unselbständiger Entschließungsantrag der Bundesr(?:ä|a)t/
const BR_RESOLUTION_ADOPTED = /\bangenommen\s*\((\d+\/E-BR\/\d+)\)/
/** A media reference of GP XXII („siehe auch … (N/MED-K/XXII. GP)"): an author's name and a headline; cut whole, whatever follows „siehe auch". */
const MEDIA_STAGE = /^siehe auch\b/
const MEDIA_REDUCED = 'siehe auch (gekürzt)'
/**
 * The members' own steps in a sitting of the Nationalrat, which name them
 * (with `/person/` links): a procedural motion „Antrag der Abgeordneten …
 * (N/GO)" and an „Unselbständiger Entschließungsantrag der Abgeordneten …".
 * The reader keeps no fact of either (`IGNORED_IN_SESSION`); the record keeps
 * the sitting and the kind of step, no name (since 15.11.2026: until then
 * the Nationalrat's records kept them whole, the Bundesrat's not).
 */
const NR_MOTION_STAGE = /^(\d+\.\s*Sitzung des Nationalrates)\s*:\s*Antrag de[rs] Abgeordneten\b.*?(\(\s*\d+\/GO\s*\))/
/**
 * „…, überreicht vom Abgeordneten <Name>" — the members who handed a
 * Petition in, named in its title (64/PET XXII, in list 101 and the record)
 * and in a sitting's line (11/PET XXII). The page names them once, from
 * `names[]` (`presentersOf`, 08.12.2026); the title stays the Petition's
 * subject, in the list as on the page, and no list is ordered or searched
 * by a member. So the phrase and what follows it go; up to the next tag in
 * a stage, to the end in a title.
 */
const PRESENTER_PHRASE = /,?\s*überreicht vo[mn]\b[^<]*/g
/** A Petition's title without the members who handed it in (`PRESENTER_PHRASE`); they stand in `AnliegenDetail.presenters`. */
export function anliegenTitleOf(title: string | null | undefined): string {
  return (title ?? '').replace(PRESENTER_PHRASE, '').trim()
}
const NR_RESOLUTION_MOTION_STAGE = /^(\d+\.\s*Sitzung des Nationalrates)\s*:\s*Unselbständiger Entschließungsantrag der Abgeordneten\b/i
/**
 * A members' amendment in the plenary, of GP XX without the sitting before
 * it: „Abänderungsantrag der Abgeordneten <Namen> und Genossen (AA-333)
 * angenommen" (8/BI XX, 16.06.1998, on the subject committee's report). A
 * group's act like `NR_MOTION_STAGE`: the record keeps the kind of step and
 * its number, no name.
 */
const NR_AMENDMENT_STAGE = /^(?:(\d+\.\s*Sitzung des Nationalrates)\s*:\s*)?Abänderungsantrag der Abgeordneten\b.*?(\(\s*AA-\d+\s*\))(.*)$/

/**
 * A stage cut to what may be kept: the addressee of a request for a
 * statement, the movers of an Entschließungsantrag and a media reference's
 * author and headline are replaced, keeping only what the reader reads off
 * the line (adopted or not, the Entschließung's number). A Bundesrat's
 * Berichterstatter and a presenter named in a line go too: they could be
 * named (08.12.2026), but nothing reads them off the line — the presenters
 * come from `names[]`.
 */
function reduceStageText(text: string): string {
  const plain = stripHtmlToText(text)
  if (MEDIA_STAGE.test(plain)) return MEDIA_REDUCED
  if (/überreicht vo[mn]\b/.test(plain)) return text.replace(PRESENTER_PHRASE, ' (gekürzt)')
  const motion = NR_MOTION_STAGE.exec(plain)
  if (motion?.[1] && motion[2]) return `${motion[1]}: Antrag der Abgeordneten (gekürzt) ${motion[2]}`
  const amendment = NR_AMENDMENT_STAGE.exec(plain)
  if (amendment?.[2]) {
    const result = /\b(angenommen|abgelehnt)\b/.exec(amendment[3] ?? '')?.[1]
    return `${amendment[1] ? `${amendment[1]}: ` : ''}Abänderungsantrag der Abgeordneten (gekürzt) ${amendment[2]}${result ? `<br><b>${result}</b>` : ''}`
  }
  const resolutionMotion = NR_RESOLUTION_MOTION_STAGE.exec(plain)
  if (resolutionMotion?.[1]) return `${resolutionMotion[1]}: Unselbständiger Entschließungsantrag der Abgeordneten (gekürzt)`
  if (REQUEST_STAGE.test(plain)) {
    const adopted = REQUEST_ADOPTED.test(plain)
    return `Antrag auf Einholung einer Stellungnahme von (gekürzt)${adopted ? ' - <b>angenommen</b>' : ''}`
  }
  const reporter = BR_REPORTER_STAGE.exec(plain)
  if (reporter?.[1]) return `${reporter[1]}: Berichterstattung durch (gekürzt)`
  if (BR_RESOLUTION_STAGE.test(plain)) {
    const adopted = BR_RESOLUTION_ADOPTED.exec(plain)
    return `Unselbständiger Entschließungsantrag der Bundesräte (gekürzt)${adopted?.[1] ? `<br>angenommen (${adopted[1]})` : ''}`
  }
  return text
}

/**
 * The record as it may be kept: the keys this module reads, `names[]`
 * reduced to the presenters (`presenterEntriesOf`: name, link and club of a
 * member, nobody else), every stage cut to its date and text, its speakers'
 * table rebuilt through the gate of `debates.ts` (a member's name beside
 * their page, nobody else's; 08.12.2026) and a debate's protocol pages kept
 * on the stage that names the debate, the Parlamentskorrespondenz's
 * articles cut to their fields, and the addressee
 * of every request for a statement, a Bundesrat's Berichterstatter, the
 * members named in their motions in either chamber (a group's act) and
 * every media reference replaced (`reduceStageText`) — so no name but a
 * presenter's reaches a cache, whatever reads the record next.
 */
export function reduceAnliegenContent(content: AnliegenContent | null | undefined): AnliegenContent | null {
  if (!content) return null
  const phase = (Array.isArray(content.phase) ? content.phase : []).map((p) => ({
    name: p?.name ?? null,
    stages: (Array.isArray(p?.stages) ? p.stages : []).map((s) => {
      const reduced: RawAnliegenStage = { date: s?.date ?? null, text: reduceStageText(s?.text ?? '') }
      const reden = reduceSpeechTable(s?.reden)
      if (reden) reduced.reden = reden
      const fsth = isDebateStageText(s?.text) ? reduceProtocolRefs(s?.fsth) : []
      if (fsth.length) reduced.fsth = fsth
      return reduced
    }),
    correspondence: reduceCorrespondence(p?.correspondence),
  }))
  return {
    ityp: content.ityp ?? null,
    doktyp: content.doktyp ?? null,
    title: content.title == null ? null : anliegenTitleOf(content.title),
    zitation: content.zitation ?? null,
    einlangen: content.einlangen ?? null,
    statementsstate: content.statementsstate ?? null,
    approvalstate: content.approvalstate ?? null,
    status: content.status ? { number: content.status.number ?? null, description: content.status.description ?? null } : null,
    phase,
    documents: content.documents ?? null,
    names: presenterEntriesOf(content.names),
    reference: (content.reference ?? []).map((r) => ({ text: r?.text ?? null, url: r?.url ?? null, zitation: r?.zitation ?? null })),
    ...reducedTopics(content),
    correspondence: reduceCorrespondence(content.correspondence),
  }
}

/**
 * The topics as they may be kept: Parliament's shape with the labels alone,
 * so `topicsOf` reads the reduced record as it reads the raw one. No key
 * stays no key („not tagged yet"), a shape `topicsOf` does not know stays
 * unknown (`null`); the links beside the labels go.
 */
function reducedTopics(content: AnliegenContent): Pick<AnliegenContent, 'topics'> {
  if (!('topics' in content)) return {}
  const labels = topicsOf(content)
  if (!labels) return { topics: null }
  return { topics: { rendertype: 'bubbles', data: { bubbles: labels.map((label) => ({ label })) } } }
}

// ---------------------------------------------------------------------------
// Participation
// ---------------------------------------------------------------------------

/**
 * The two doors, from the item's own flags. Statements: `statementsstate`
 * read as `isFilingOpen` reads it. Unterstützung: `approvalstate` „1" open,
 * „9 …" impossible (every Volksbegehren: „9 Keine Zustimmung bei dem Doktyp
 * "VOLKBG" möglich"), anything else closed. The flags never differed on one
 * item in 616 (step 0), but each door reads its own.
 */
export function participationOf(content: Pick<AnliegenContent, 'statementsstate' | 'approvalstate'> | null | undefined): AnliegenParticipation {
  const approval = content?.approvalstate
  const support = approval === '1' || approval === 1
    ? 'open'
    : (typeof approval === 'string' && /^9/.test(approval.trim())) || approval === 9
        ? 'impossible'
        : 'closed'
  return { statements: isFilingOpen(content) ? 'open' : 'closed', support }
}

// ---------------------------------------------------------------------------
// Votes
// ---------------------------------------------------------------------------

// `readClubVote` lives in `./clubVote` since 05.12.2026: the Bundesrat's
// decision on a law reads the same shape (`findBundesratDecision`).

// ---------------------------------------------------------------------------
// The stages, one by one
// ---------------------------------------------------------------------------

/** One stage, recognised. `known` carries no fact; `unread` matched nothing. */
type StageEvent =
  | { t: 'known' }
  | { t: 'unread' }
  | { t: 'arrival' }
  | { t: 'request'; adopted: boolean }
  | { t: 'assign'; name: string; frist: string | null }
  | { t: 'sitting'; committee: string; adjourned: boolean }
  | { t: 'entry'; committee: string }
  | { t: 'disposal'; kind: AnliegenDisposal['kind']; to: string | null; vote: AnliegenClubVote | null; majorityOnly: boolean }
  | { t: 'sammelbericht'; ref: AnliegenReportRef }
  | { t: 'report'; committee: string; ref: AnliegenReportRef }
  | { t: 'plenary'; kind: AnliegenPlenary['kind']; vote: AnliegenClubVote | null; majorityOnly: boolean }
  | { t: 'first-reading' }
  | { t: 'duty'; which: 'deliberationBy' | 'reportBy'; day: string }
  | { t: 'resolution'; ref: string; adopted: boolean }
  | { t: 'carried-to'; to: AnliegenPeriodRef | null }

const SESSION_PREFIX = /^\d+\.\s*Sitzung des Nationalrates\s*:\s*/
/** „Verfassungsausschuss:", „Unterausschuss des Unterrichtsausschusses :", „Besonderer Ausschuß zur …:". */
const COMMITTEE_PREFIX = /^([^:]*?(?:ausschu(?:ss|ß)|Ausschu(?:ss|ß))[^:]*?)\s*:\s*/
/** „Unterausschuss des …", and „Unterausschuß des Familienausschusses" of GP XX. */
const SUBCOMMITTEE = /^Unterausschu(?:ss|ß) de[rs]\b/

// Lines that are known and carry no fact the course keeps (step 0's
// vocabulary, and GP XXII–XXIV's since 15.11.2026). Anchored on the whole
// line: a known line with something after it is not this line and stays
// unread.
const IGNORED_WHOLE: readonly RegExp[] = [
  /^Verhandlungsgegenstand gem\. § 21 Abs\. 1a GOG$/,
  /^Vorgesehen für den .+$/,
  // „… Miterledigung": the item dealt with under another item of the
  // sitting's agenda (49 items, GP XXII–XXV) — the plenary's own step on
  // the report stands beside it and is read there.
  /^Auf der Tagesordnung der \d+\. Sitzung des Nationalrates(?: Miterledigung)?$/,
  // A sitting named and nothing else (5 items, XXIV, dated 15.07.2014, after
  // the period's end): no step (`NO_STEP`).
  /^\d+\. Sitzung des Nationalrates$/,
  // Media references, raw and reduced (`MEDIA_STAGE`): no step.
  MEDIA_STAGE,
  /^Wortmeldungen in der Debatte$/,
  /^Antrag auf Ausschussbegutachtung der Vorlage \(\d+\/AUA\)$/,
  /^Übermittlung des Beschlusses an .+$/,
  /^Auszugsweise Darstellung betreffend .+$/,
  /^Livestream zur Sitzung \(\d+\/VER\)$/,
  /^Mitteilung der auf Ersuchen des Ausschusses für Petitionen und Bürgerinitiativen erfolgten Zuweisung an den .+$/,
  // A members' amendment in the plenary without its sitting (8/BI XX), raw
  // and reduced (`NR_AMENDMENT_STAGE`): a step of the members, not of the
  // item, as in `IGNORED_IN_SESSION`; the names are not read.
  /^Abänderungsantrag der Abgeordneten\b.*\(\s*AA-\d+\s*\)(?:\s*(?:angenommen|abgelehnt)\b.*)?$/,
]
// After „N. Sitzung des Nationalrates:".
const IGNORED_IN_SESSION: readonly RegExp[] = [
  /^Mitteilung des Einlangens(?: und der Zuweisung(?: an den .+)?)?$/,
  /^Mitteilung der auf Ersuchen des Ausschusses für Petitionen und Bürgerinitiativen erfolgten Zuweisung an den .+$/,
  /^Debatte$/,
  // The members' procedural motions (erste Lesung, besonderer Ausschuss,
  // Fristsetzung, Rückverweisung) and their Entschließungsanträge in the
  // debate: steps of the members, not of the item; their names are not read.
  /^Antrag de[rs] Abgeordneten\b.*\(\s*\d+\/GO\s*\)/,
  /^Unselbständiger Entschließungsantrag der Abgeordneten\b/i,
  /^Abänderungsantrag der Abgeordneten\b.*\(\s*AA-\d+\s*\)/,
  /^Wahl des besonderen Ausschusses\b/i,
]
// After „<Ausschuss>:".
const IGNORED_IN_COMMITTEE: readonly RegExp[] = [
  /^$/,
  // The committee's procedure (GP XXII–XXIV, 8 items, also in subject committees).
  /^Antrag auf Ergänzung der Tagesordnung$/,
  /^Beschlussfassung auf Einholung schriftlicher Stellungnahmen im Rahmen eine[sr] "?Ausschussbegutachtung/,
]
// After „<Ausschuss>:" — a stage of that committee that is no sitting and no report.
const COMMITTEE_ENTRY: readonly RegExp[] = [
  /^Unterausschuss eingesetzt\b/,
  /^Zuweisung an einen bereits eingesetzten Unterausschuss\b/,
  /^Vorbehandlung abgeschlossen$/,
]

const ASSIGN = /^Zuweisung an den (.+?)(?:\s*\(Frist:\s*(\d{2}\.\d{2}\.\d{4})\))?$/
const SITTING = /^auf Tagesordnung in der \d+\. Sitzung des Ausschusses$/
const SUB_SITTING = /^Vorbehandlung in der\b/
const ADJOURNED = /\bvertagt\b/
const RESUMED = /\bWiederaufnahme der am\b/
const DISPOSAL_KENNTNIS = /^Antrag, die (?:Petition|parlamentarische Bürgerinitiative) durch Kenntnisnahme im Ausschuss zu erledigen(?:\s|$)/
// „den Präsidenten" and „die Präsidentin" (GP XXV): a reader anchored on the
// first missed every Zuweisung of GP XXV and counted 55 forwarded items as
// „plenary only" (step 0).
const DISPOSAL_ZUWEISUNG = /^Ersuchen an (?:den Präsidenten|die Präsidentin) um Zuweisung an den (.+?)(?:\s+(?:mehrstimmig|einstimmig|Einstimmig)\b.*)?$/
/** „Sammelbericht des Ausschusses … (N d.B.)", and in capitals in GP XXI: „SAMMELBERICHT des Ausschusses … (302 d.B.)". */
const SAMMELBERICHT = /^(?:Sammelbericht|SAMMELBERICHT) des Ausschusses für Petitionen und Bürgerinitiativen \((\d+\s*d\.B\.)\)$/
/**
 * The same report as GP XXII–XXIV word it, the items listed in the line and
 * the Beilage at its end, all of it one link to „/gegenstand/<GP>/I/<N>":
 * „Sammelbericht über die Petitionen Nr. 2, 3 … sowie über die
 * Bürgerinitiativen Nr. 1 … (261 d.B.)", „Sammelbericht des Ausschusses für
 * Petitionen und Bürgerinitiativen über die Petitionen Nr. …", „SAMMELBERICHT
 * über die …", „SAMMELBERICHT Petitionen Nr. 2-7, 9 und 13 Bürgerinitiativen
 * Nr. …", and without the word: „Petitionen Nr. … sowie über die
 * Bürgerinitiativen Nr. … (1612 d.B.)" (15.11.2026, 1,100 records).
 */
const SAMMELBERICHT_LISTED = /^(?:(?:Sammelbericht|SAMMELBERICHT)\s+(?:des Ausschusses für Petitionen und Bürgerinitiativen\s+)?(?:über die\s+)?)?Petitionen Nr\.\s[^()]*\((\d+\s*d\.B\.)\)$/
/**
 * The committee's decision to stop deliberating, GP XIX–XXII: „Abstandnahme
 * von der weiteren Verhandlung", then the club vote, „mehrstimmig" or
 * nothing, sometimes with „(im Sinne des) § 100b Abs. 1 GOG" after it.
 * In XX–XXII each of the 20 items that carry it goes on to the Sammelbericht
 * and the plenary's „Antrag, den Ausschussbericht zur Kenntnis zu nehmen"
 * (12.12.2026): no end of its own (`endOf`).
 */
const DISPOSAL_ABSTANDNAHME = /^Abstandnahme von der weiteren Verhandlung$/
/** The paragraph a GP XX Abstandnahme cites after its vote: a reference, not a remark on the vote (`readClubVote` would read it as one). */
const GOG_100B = /\s*\((?:im Sinne des )?§ 100b Abs\. 1 GOG\)\s*$/
/** The third way the committee ended an item (144/PET XXIV, the only one in GP XXII–XXVIII); the line carries no result. */
const DISPOSAL_VOLKSANWALTSCHAFT = /^Antrag auf Übermittlung an (?:die )?Volksanwaltschaft$/
/** The plenary's step on it: a vote on the Übermittlung, not on a report. */
const PLENARY_VOLKSANWALTSCHAFT = /^Antrag, der Übermittlung an die Volksanwaltschaft zuzustimmen, angenommen\b/
const COMMITTEE_REPORT = /^(?:Miterledigt mit )?Bericht (\d+\s*d\.B\.)(?:\s+und Zu \d+\s*d\.B\.)?$/
const PLENARY_REPORT = /^(?:Abstimmung:\s*)?Antrag, den (?:ablehnenden )?Ausschussbericht zur Kenntnis zu nehmen[,:]? angenommen\b/
const PLENARY_REPORT_OLD = /^Antrag auf Kenntnisnahme angenommen\b/
const PLENARY_KENNTNIS = /^Kenntnisnahme$/
const FIRST_READING = /^Erste Lesung$/
const DUTY_DELIBERATION = /^Frist für die Aufnahme der Vorberatung:\s*(\d{2}\.\d{2}\.\d{4})/
const DUTY_REPORT = /^Fristsetzung für Berichterstattung:\s*(\d{2}\.\d{2}\.\d{4})/
const RESOLUTION = /^Abstimmung über die dem Aus\w*bericht beigedruckten Entschließung (\d+\/AEA)\b/
const CARRY_OUT = /^Verhandlungsgegenstand der nächstfolgenden GP gem\. § 21 Abs\. 1a GOG\b/
const REPORT_LINK = /^\/gegenstand\/[IVXLC]+\/I\/\d+(?:\/|$)/

/** The Beilage a report stage links, else its citation alone. */
function reportRef(citation: string, html: string): AnliegenReportRef {
  const link = extractLinks(html).find((l) => REPORT_LINK.test(parliamentPathname(l.url) ?? ''))
  return { citation: citation.replace(/\s+/g, ' '), url: link?.url ?? null }
}

/** The successor a carry-over line or status names: its link first, else the citation in brackets. */
export function carriedToOf(html: string | null | undefined): AnliegenPeriodRef | null {
  const source = html ?? ''
  for (const link of extractLinks(source)) {
    const root = anliegenRootOfHref(parliamentPathname(link.url))
    if (root) return { gp: root.gp, inr: root.inr }
  }
  const cited = /\(([^()]*\.\s*GP)\)\s*$/.exec(stripHtmlToText(source))
  const root = cited?.[1] ? anliegenRootOfHref(cited[1]) : null
  return root ? { gp: root.gp, inr: root.inr } : null
}

/** One stage → what it says. Pure; no text leaves it. */
function classifyStage(html: string): StageEvent {
  const lines = html.split(/<br\s*\/?>/i).map((l) => stripHtmlToText(l)).filter(Boolean)
  const full = stripHtmlToText(html)
  const head = lines[0] ?? ''
  const tail = lines.slice(1).join(' ')

  if (REQUEST_STAGE.test(full)) return { t: 'request', adopted: REQUEST_ADOPTED.test(full) }
  if (full === 'Einlangen im Nationalrat') return { t: 'arrival' }
  if (CARRY_OUT.test(full)) return { t: 'carried-to', to: carriedToOf(html) }
  if (IGNORED_WHOLE.some((re) => re.test(full))) return { t: 'known' }

  const session = SESSION_PREFIX.exec(head)
  if (session) {
    const body = head.slice(session[0].length)
    if (IGNORED_IN_SESSION.some((re) => re.test(body))) return { t: 'known' }
    if (PLENARY_REPORT.test(body) || PLENARY_REPORT_OLD.test(body)) return { t: 'plenary', kind: 'bericht-zur-kenntnis', ...readClubVote(full) }
    if (PLENARY_VOLKSANWALTSCHAFT.test(body)) return { t: 'plenary', kind: 'uebermittlung-zugestimmt', ...readClubVote(full) }
    if (PLENARY_KENNTNIS.test(body)) return { t: 'plenary', kind: 'kenntnisnahme', ...readClubVote(full) }
    if (FIRST_READING.test(body)) return { t: 'first-reading' }
    const resolution = RESOLUTION.exec(body)
    if (resolution?.[1]) return { t: 'resolution', ref: resolution[1], adopted: /\bangenommen\b/.test(full) && !/\babgelehnt\b/.test(full) }
    const assign = ASSIGN.exec(body)
    if (assign?.[1] && !tail) return { t: 'assign', name: assign[1].trim(), frist: parseGermanDate(assign[2]) }
    return { t: 'unread' }
  }

  // Before the committee prefix: „Zuweisung an den Gesundheitsausschuss
  // (Frist: 23.03.2022)" has a colon of its own.
  const assign = ASSIGN.exec(head)
  if (assign?.[1] && !tail) return { t: 'assign', name: assign[1].trim(), frist: parseGermanDate(assign[2]) }

  const committee = COMMITTEE_PREFIX.exec(head)
  if (committee?.[1]) {
    const name = committee[1].trim()
    const body = head.slice(committee[0].length)
    if (IGNORED_IN_COMMITTEE.some((re) => re.test(body)) && !tail) return { t: 'known' }
    if (SITTING.test(body)) return { t: 'sitting', committee: name, adjourned: ADJOURNED.test(tail) && !RESUMED.test(tail) }
    if (SUBCOMMITTEE.test(name) && SUB_SITTING.test(body)) return { t: 'sitting', committee: name, adjourned: ADJOURNED.test(full) && !RESUMED.test(full) }
    if (COMMITTEE_ENTRY.some((re) => re.test(body))) return { t: 'entry', committee: name }
    if (DISPOSAL_KENNTNIS.test(body)) return { t: 'disposal', kind: 'kenntnisnahme', to: null, ...readClubVote(full) }
    const zuweisung = DISPOSAL_ZUWEISUNG.exec(body)
    if (zuweisung?.[1]) return { t: 'disposal', kind: 'zuweisung', to: zuweisung[1].trim(), ...readClubVote(full) }
    if (DISPOSAL_VOLKSANWALTSCHAFT.test(body)) return { t: 'disposal', kind: 'volksanwaltschaft', to: null, ...readClubVote(full) }
    if (DISPOSAL_ABSTANDNAHME.test(body)) return { t: 'disposal', kind: 'abstandnahme', to: null, ...readClubVote(full.replace(GOG_100B, '')) }
    const sammel = SAMMELBERICHT.exec(body) ?? SAMMELBERICHT_LISTED.exec(body)
    if (sammel?.[1] && !tail) return { t: 'sammelbericht', ref: reportRef(sammel[1], html) }
    const report = COMMITTEE_REPORT.exec(body)
    if (report?.[1] && !tail) return { t: 'report', committee: name, ref: reportRef(report[1], html) }
    const deliberation = DUTY_DELIBERATION.exec(body)
    if (deliberation?.[1]) return { t: 'duty', which: 'deliberationBy', day: deliberation[1] }
    const reportBy = DUTY_REPORT.exec(body)
    if (reportBy?.[1]) return { t: 'duty', which: 'reportBy', day: reportBy[1] }
    return { t: 'unread' }
  }

  return { t: 'unread' }
}

// ---------------------------------------------------------------------------
// The course
// ---------------------------------------------------------------------------

interface DatedStage {
  date: string | null
  html: string
}

/**
 * Every stage of every phase, sorted by date — STABLE, so stages of one day
 * keep Parliament's order. The stages come phase by phase, not in order of
 * time: the plenary's „Mitteilung des Einlangens" of December stands after
 * the committee's sitting of February (step 0). Undated stages go last.
 */
export function stagesByDate(phases: readonly RawAnliegenPhase[] | null | undefined): DatedStage[] {
  const all: DatedStage[] = []
  for (const p of Array.isArray(phases) ? phases : []) {
    for (const s of Array.isArray(p?.stages) ? p.stages : []) {
      all.push({ date: parseGermanDate(s?.date) ?? parseIsoDate(s?.date), html: s?.text ?? '' })
    }
  }
  return all
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      if (a.s.date === b.s.date) return a.i - b.i
      if (a.s.date === null) return 1
      if (b.s.date === null) return -1
      return a.s.date < b.s.date ? -1 : 1
    })
    .map(({ s }) => s)
}

/** The date of the latest stage, ISO — the list's „last step" — or null. */
export function lastStageDate(phases: readonly RawAnliegenPhase[] | null | undefined): string | null {
  let last: string | null = null
  for (const s of stagesByDate(phases)) if (s.date && (!last || s.date > last)) last = s.date
  return last
}

/** Committee names compared as Parliament spells them in both orthographies („Verfassungsausschuß"). */
function sameCommittee(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const norm = (s: string) => s.replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim().toLowerCase()
  return norm(a) === norm(b)
}

const PREDECESSOR_REFERENCE = /^Neuverteilung gem\. § 21 Abs\. 1a GOG\b/

/** Whether a record says it was assigned again from the previous period (§ 21 Abs. 1a GOG-NR), whether or not its predecessor's link can be read. */
export function namesPredecessor(reference: AnliegenContent['reference']): boolean {
  return (reference ?? []).some((r) => PREDECESSOR_REFERENCE.test((r?.text ?? '').trim()))
}

/** The predecessor in the previous period, from `reference[]`. */
export function carriedFromOf(reference: AnliegenContent['reference']): AnliegenPeriodRef | null {
  for (const r of reference ?? []) {
    if (!PREDECESSOR_REFERENCE.test((r?.text ?? '').trim())) continue
    const root = anliegenRootOfHref(r?.url)
    if (root) return { gp: root.gp, inr: root.inr }
  }
  return null
}

/**
 * A list row's `carriedFrom` from the record read for its state: the
 * predecessor where its link reads; `'unread'` where the record names one
 * whose link does not (carried, but from which item is not known); null
 * where it names none. Only a Bürgerinitiative or a Volksbegehren is carried
 * (`anliegenCanBeCarried`); for the other kinds it is null whatever the
 * record says.
 */
export function rowCarriedFromOf(reference: AnliegenContent['reference'], kind: AnliegenKind): AnliegenCarriedFrom {
  if (!anliegenCanBeCarried(kind)) return null
  return carriedFromOf(reference) ?? (namesPredecessor(reference) ? 'unread' : null)
}

/**
 * `end`: carried over, else the plenary, else the committee's disposal, else
 * open. An Abstandnahme von der weiteren Verhandlung is followed by the
 * plenary in every record of GP XX–XXII, so it is no end there; where the
 * record stops after it (only GP XIX, whose records stop after the
 * committee and which the list does not offer) the end is the committee's
 * decision and nothing more: not „offen", which would read as still in
 * deliberation or, after the period, as never decided, and not the
 * plenary's step, which the record does not show.
 */
function endOf(course: Omit<AnliegenCourse, 'end'>): AnliegenEnd {
  if (course.carriedTo) return 'uebernommen'
  if (course.plenary) return 'plenum'
  if (!course.disposal) return 'offen'
  switch (course.disposal.kind) {
    case 'kenntnisnahme': return 'kenntnisnahme-ausschuss'
    case 'zuweisung': return 'zuweisung'
    case 'volksanwaltschaft': return 'volksanwaltschaft'
    case 'abstandnahme': return 'abstandnahme'
  }
}

/**
 * The course of one item. `kind` decides which facts it may carry: a
 * Volksbegehren has no disposal by the Petitionen committee, a Petition no
 * erste Lesung — a stage of the other kind's vocabulary counts as unread.
 */
export function readAnliegenCourse(content: AnliegenContent | null | undefined, kind: AnliegenKind): AnliegenCourse {
  return foldCourse(content, kind).course
}

// --- Measured surface: exported for `scripts/corpus/anliegen.ts`, not for the app. ---
/**
 * The positions, in `stagesByDate(content.phase)`, of the stages the course
 * counted as unread — positions only, so the corpus script masks the text
 * itself (`shape()`) and no stage text leaves this module.
 */
export function unreadStagePositions(content: AnliegenContent | null | undefined, kind: AnliegenKind): number[] {
  return foldCourse(content, kind).unreadAt
}

function foldCourse(content: AnliegenContent | null | undefined, kind: AnliegenKind): { course: AnliegenCourse; unreadAt: number[] } {
  if (anliegenIsBundesrat(kind)) return foldBundesratCourse(content)
  const vb = kind === 'volksbegehren'
  const stages = stagesByDate(content?.phase)
  const events = stages.map((s, i) => ({ date: s.date, e: classifyStage(s.html), i }))
  // The subject committee's name is known from the disposal before its own
  // Zuweisung stage is read (XXV/BI/1: Ersuchen 25.03.2014, Zuweisung 26.03.).
  const forwardedTo = vb ? null : [...events].reverse().find((x) => x.e.t === 'disposal' && x.e.kind === 'zuweisung')
  const subjectName = forwardedTo?.e.t === 'disposal' ? forwardedTo.e.to : null

  let arrivedAt: string | null = parseIsoDate(content?.einlangen)
  let carriedTo: AnliegenPeriodRef | null = carriedToOf(
    CARRY_OUT.test(stripHtmlToText(content?.status?.description ?? '')) ? content?.status?.description : null,
  )
  let committee: AnliegenCommittee | null = null
  let disposal: AnliegenDisposal | null = null
  let plenary: AnliegenPlenary | null = null
  let firstReading: string | null = null
  const duties: AnliegenDuties = { deliberationBy: null, reportBy: null }
  let committeeReport: AnliegenReportRef | null = null
  let sammelbericht: AnliegenReportRef | null = null
  const resolutions: AnliegenResolution[] = []
  const subject = { assignedAt: null as string | null, report: null as AnliegenReportRef | null, reportAt: null as string | null, entries: 0, sittings: [] as AnliegenSitting[] }
  const unreadAt: number[] = []
  const requestAt: number[] = []

  for (const { date, e, i } of events) {
    const unread = () => unreadAt.push(i)
    if (e.t === 'known') continue
    if (e.t === 'carried-to') {
      carriedTo ??= e.to
      continue
    }
    // An undated stage cannot be placed in the course; it counts like one not understood.
    if (e.t === 'unread' || !date) {
      unread()
      continue
    }
    switch (e.t) {
      case 'arrival':
        arrivedAt ??= date
        break
      case 'request':
        // A request names no committee; it is the first committee's.
        committee = ensureCommittee(committee, '', null)
        committee.statementRequests.push({ date, adopted: e.adopted } satisfies AnliegenStatementRequest)
        requestAt.push(i)
        break
      case 'assign':
        if (!committee?.name) {
          committee = ensureCommittee(committee, e.name, date)
          committee.name = e.name
          committee.assignedAt ??= date
          // „Zuweisung an den Gesundheitsausschuss (Frist: 23.03.2022)": the
          // older spelling of the same Frist für die Aufnahme der Vorberatung.
          if (vb && e.frist) duties.deliberationBy ??= e.frist
        } else if (subjectName && sameCommittee(e.name, subjectName)) {
          subject.assignedAt ??= date
        } else if (!sameCommittee(e.name, committee.name)) {
          unread()
        }
        break
      case 'sitting':
      case 'entry':
      case 'report': {
        const named = committee?.name ?? ''
        const own = named !== '' && (sameCommittee(e.committee, named) || (vb && SUBCOMMITTEE.test(e.committee)))
        const theirs = !own && subjectName !== null && (sameCommittee(e.committee, subjectName) || SUBCOMMITTEE.test(e.committee))
        if (theirs) {
          subject.entries++
          if (e.t === 'sitting') subject.sittings.push({ date, adjourned: e.adjourned })
          if (e.t === 'report') {
            subject.report = e.ref
            subject.reportAt = date
          }
        } else if (own || named === '') {
          committee = ensureCommittee(committee, e.committee, null)
          committee.name ||= e.committee
          if (e.t === 'sitting') committee.sittings.push({ date, adjourned: e.adjourned })
          else if (e.t === 'report' && vb) committeeReport = e.ref
          else if (e.t === 'report') unread()
        } else {
          unread()
        }
        break
      }
      case 'disposal':
        if (vb) unread()
        else disposal = { kind: e.kind, date, to: e.to, vote: e.vote, majorityOnly: e.majorityOnly, report: null }
        break
      case 'sammelbericht':
        if (vb) {
          unread()
        } else {
          sammelbericht = e.ref
          if (disposal && !disposal.report) disposal.report = e.ref
        }
        break
      case 'plenary':
        if (!vb && e.kind === 'kenntnisnahme') unread()
        else if (vb && e.kind === 'uebermittlung-zugestimmt') unread()
        // A second step, after the subject committee reported on a forwarded
        // item, is the plenary's step on THAT report (80/PET XXVII: 1978 d.B.
        // taken note of 29.03.2023, the Gesundheitsausschuss's 2009 d.B. on
        // 27.04.): it does not replace the step on the Sammelbericht. What
        // the plenary did with a subject committee's report is not read.
        else if (!vb && plenary && subject.reportAt !== null && subject.reportAt > plenary.date) break
        else plenary = { date, kind: e.kind, report: vb ? committeeReport : sammelbericht, vote: e.vote, majorityOnly: e.majorityOnly }
        break
      case 'first-reading':
        if (vb) firstReading ??= date
        else unread()
        break
      case 'duty':
        if (vb) duties[e.which] ??= parseGermanDate(e.day)
        else unread()
        break
      case 'resolution':
        // On a Petition or a Bürgerinitiative too (10 in GP XXII–XXVIII,
        // with a Sammelbericht or a subject committee's report).
        if (e.adopted) resolutions.push({ date, ref: e.ref })
        break
    }
  }

  // Requests with no committee named anywhere in the record leave a
  // committee without a name: no committee the page can name, and the
  // requests are counted as unread rather than dropped in silence.
  if (committee && !committee.name) {
    committee = null
    unreadAt.push(...requestAt)
    unreadAt.sort((a, b) => a - b)
  }

  let subjectCommittee: AnliegenSubjectCommittee | null = null
  if (subjectName) {
    const last = subject.sittings.at(-1)
    subjectCommittee = {
      name: subjectName,
      assignedAt: subject.assignedAt,
      report: subject.report,
      lastSitting: last?.date ?? null,
      adjourned: last?.adjourned ?? false,
      noEntry: subject.entries === 0,
    }
  }

  const course: Omit<AnliegenCourse, 'end'> = {
    arrivedAt,
    carriedFrom: carriedFromOf(content?.reference),
    carriedTo,
    committee,
    disposal: vb ? null : disposal,
    subjectCommittee: vb ? null : subjectCommittee,
    plenary,
    firstReading: vb ? firstReading : null,
    duties: vb ? duties : null,
    committeeReport: vb ? committeeReport : null,
    resolutions,
    transmission: null,
    withdrawnAt: null,
    documentsWithheld: false,
    unreadStages: unreadAt.length,
  }
  return { course: { ...course, end: endOf(course) }, unreadAt }
}

function ensureCommittee(c: AnliegenCommittee | null, name: string, assignedAt: string | null): AnliegenCommittee {
  return c ?? { name, assignedAt, reassignedFrom: null, sittings: [], statementRequests: [] }
}

// ---------------------------------------------------------------------------
// A Petition an den Bundesrat
// ---------------------------------------------------------------------------

/*
 * The closed vocabulary, counted over all 42 records on 15.11.2026 (stage
 * shapes with numbers and dates masked; first count stages, second items):
 *
 *   42 42  Einlangen im Bundesrat (Frist: D)                        arrival
 *   40 40  N. Sitzung: Mitteilung des Einlangens                    known
 *   31 31  N. Sitzung: Mitteilung des Einlanges und der Zuweisung … known
 *   36+12+1  <Ausschuss> des Bundesrates: auf Tagesordnung in der N. Sitzung des Ausschusses   sitting
 *   37 29  Vertagung im Ausschuss                                   the sitting of that day adjourned
 *   41 41  Zuweisung an den <Ausschuss> des Bundesrates              assign (32 BürgerInnenrechte und
 *                                                                     Petitionen, 4 BürgerInnenrechte, 5 a subject committee)
 *    1  1  Neu zugewiesen an den <Ausschuss> des Bundesrates          reassign
 *   31 31  Übermittlung der Petition an …                            transmission (1 with no addressee)
 *   10 10  [<Ausschuss> des Bundesrates:] Bericht N/BR [und Zu N/BR] d.B.   committee report
 *   10 10  Kenntnisnahme des Berichts angenommen [mehrstimmig | Einhellig]   plenary
 *   10 10  Auf der Tagesordnung der N. Sitzung; N. Sitzung: Debatte; Wortmeldungen in der Debatte   known
 *   13 13  N. Sitzung: Berichterstattung durch …                      known (the member is not read: no page shows the step)
 *    1  1  Unselbständiger Entschließungsantrag der Bundesräte … angenommen (N/E-BR/N)   resolution
 *    1  1  Gilt gemäß § 16 Abs. 5 GO-BR als zurückgezogen             withdrawn
 *   14 14  Keine Veröffentlichung der Dokumente                       documents withheld (no step: dated
 *                                                                     28.08.2014 on all, an archive mark)
 *
 * Nothing else occurs; anything else is counted unread.
 */
const BR_ARRIVAL = /^Einlangen im Bundesrat(?:\s*\(Frist:\s*\d{2}\.\d{2}\.\d{4}\))?$/
const BR_KNOWN: readonly RegExp[] = [
  // „Einlangens" and „Einlanges", both spellings stand; the stripped link leaves a space before the colon.
  /^\d+\. Sitzung\s*:\s*Mitteilung des Einlang(?:en|e)s(?: und der Zuweisung(?: an den .+ des Bundesrates)?)?$/,
  /^\d+\. Sitzung\s*:\s*Debatte$/,
  /^\d+\. Sitzung\s*:\s*Berichterstattung durch\b.*$/,
  /^Auf der Tagesordnung der \d+\. Sitzung$/,
  /^Wortmeldungen in der Debatte$/,
]
/** A committee of the Bundesrat by the name it carries in the record. */
const BR_COMMITTEE = '((?:Ausschuss für [^:]+?|[A-ZÄÖÜ][a-zäöüß]+ausschuss) des Bundesrates)'
const BR_ASSIGN = new RegExp(`^Zuweisung an den ${BR_COMMITTEE}$`)
const BR_REASSIGN = new RegExp(`^Neu zugewiesen an den ${BR_COMMITTEE}$`)
const BR_SITTING = new RegExp(`^${BR_COMMITTEE}\\s*:\\s*auf Tagesordnung in der \\d+\\. Sitzung des Ausschusses$`)
const BR_ADJOURNED = /^Vertagung im Ausschuss$/
const BR_REPORT = new RegExp(`^(?:${BR_COMMITTEE}\\s*:\\s*)?Bericht (\\d+\\/BR(?: und Zu \\d+\\/BR)? d\\.B\\.)$`)
const BR_REPORT_LINK = /^\/gegenstand\/BR\/I-BR\/\d+(?:\/|$)/
const BR_TRANSMISSION = /^Übermittlung der Petition an\b\s*(.*)$/
const BR_PLENARY = /^Kenntnisnahme des Berichts angenommen\b/
const BR_WITHDRAWN = /^Gilt gemäß § 16 Abs\. 5 GO-BR als zurückgezogen$/
const BR_WITHHELD = /^Keine Veröffentlichung der Dokumente$/

/**
 * One addressee as Parliament may name it: „das Bundeskanzleramt" or „das
 * Bundesministerium für" followed by capitalised words joined by „, " and
 * „ und " — nothing else passes, so no free text reaches the page.
 */
const INSTITUTION = /^das (?:Bundeskanzleramt|Bundesministerium für [A-ZÄÖÜ][A-Za-zÄÖÜäöüß]*-?(?:(?:, | und )[A-ZÄÖÜ][A-Za-zÄÖÜäöüß]*-?)*)$/

/**
 * The addressees of a transmission, each matched against `INSTITUTION`, in
 * Parliament's order („das Bundesministerium für Justiz, das
 * Bundesministerium für Inneres und das Bundesministerium für Verkehr,
 * Innovation und Technologie"); null where any part fails or none is named.
 */
export function transmissionAddressees(text: string): string[] | null {
  const t = text.trim()
  if (!t) return null
  const parts = t.split(/, (?=das )| und (?=das )/)
  return parts.every((p) => INSTITUTION.test(p)) ? parts : null
}

/** The Beilage a Bundesrat report stage links, else its citation alone. */
function bundesratReportRef(citation: string, html: string): AnliegenReportRef {
  const link = extractLinks(html).find((l) => BR_REPORT_LINK.test(parliamentPathname(l.url) ?? ''))
  return { citation: citation.replace(/\s+/g, ' '), url: link?.url ?? null }
}

/**
 * The course of a Petition an den Bundesrat: Eingebracht · its committee ·
 * Erledigung (Übermittlung an die Verwaltung, or a report) · the Bundesrat
 * (took note of the report). Typed facts only, from the vocabulary above.
 */
function foldBundesratCourse(content: AnliegenContent | null | undefined): { course: AnliegenCourse; unreadAt: number[] } {
  const stages = stagesByDate(content?.phase)
  let arrivedAt: string | null = parseIsoDate(content?.einlangen)
  let committee: AnliegenCommittee | null = null
  let committeeReport: AnliegenReportRef | null = null
  let transmission: AnliegenTransmission | null = null
  let plenary: AnliegenPlenary | null = null
  let withdrawnAt: string | null = null
  let documentsWithheld = false
  const resolutions: AnliegenResolution[] = []
  const unreadAt: number[] = []

  stages.forEach(({ date, html }, i) => {
    const lines = html.split(/<br\s*\/?>/i).map((l) => stripHtmlToText(l)).filter(Boolean)
    const head = lines[0] ?? ''
    const full = stripHtmlToText(html)
    const unread = () => unreadAt.push(i)
    // An archive mark, not a step: it is read whatever its date.
    if (BR_WITHHELD.test(full)) {
      documentsWithheld = true
      return
    }
    if (BR_KNOWN.some((re) => re.test(head)) && lines.length === 1) return
    if (!date) return unread()

    if (BR_ARRIVAL.test(full)) {
      arrivedAt ??= date
      return
    }
    const assign = BR_ASSIGN.exec(full)
    if (assign?.[1]) {
      if (!committee) committee = ensureCommittee(null, assign[1], date)
      else if (!sameCommittee(committee.name, assign[1])) unread()
      return
    }
    const reassign = BR_REASSIGN.exec(full)
    if (reassign?.[1]) {
      // The earlier committee's sittings are not the new one's.
      committee = { name: reassign[1], assignedAt: date, reassignedFrom: committee?.name ?? null, sittings: [], statementRequests: [] }
      return
    }
    const sitting = BR_SITTING.exec(full)
    if (sitting?.[1]) {
      if (committee && sameCommittee(committee.name, sitting[1])) committee.sittings.push({ date, adjourned: false })
      else unread()
      return
    }
    if (BR_ADJOURNED.test(full)) {
      const last = committee?.sittings.at(-1)
      if (last && last.date === date) last.adjourned = true
      else unread()
      return
    }
    const report = BR_REPORT.exec(full)
    if (report?.[2]) {
      if (report[1] && committee && !sameCommittee(committee.name, report[1])) return unread()
      // The same report stands twice on some records, with and without the committee's name.
      committeeReport ??= bundesratReportRef(report[2], html)
      return
    }
    const sent = BR_TRANSMISSION.exec(full)
    if (sent) {
      transmission ??= { date, to: transmissionAddressees(sent[1] ?? '') }
      return
    }
    if (BR_PLENARY.test(head)) {
      plenary = { date, kind: 'bericht-zur-kenntnis', report: committeeReport, ...readClubVote(full) }
      return
    }
    // The raw line and the reduced one („… der Bundesräte (gekürzt)") read alike; only the E number is kept.
    if (BR_RESOLUTION_STAGE.test(head)) {
      const adopted = BR_RESOLUTION_ADOPTED.exec(full)
      if (adopted?.[1]) resolutions.push({ date, ref: adopted[1] })
      return
    }
    if (BR_WITHDRAWN.test(full)) {
      withdrawnAt ??= date
      return
    }
    unread()
  })

  const end: AnliegenEnd = withdrawnAt ? 'zurueckgezogen' : plenary ? 'plenum' : transmission ? 'uebermittlung' : 'offen'
  return {
    course: {
      arrivedAt,
      carriedFrom: null,
      carriedTo: null,
      committee,
      disposal: null,
      subjectCommittee: null,
      plenary,
      firstReading: null,
      duties: null,
      committeeReport,
      resolutions,
      transmission,
      withdrawnAt,
      documentsWithheld,
      unreadStages: unreadAt.length,
      end,
    },
    unreadAt,
  }
}

/**
 * The date of the item's last step, ISO — the list's „last step". The
 * Bundesrat's „Keine Veröffentlichung der Dokumente" is an archive mark
 * dated 28.08.2014 on all 14 records that carry it, no step: it would date a
 * petition of 1997 as touched in 2014.
 */
export function lastStepDate(content: AnliegenContent | null | undefined, kind: AnliegenKind): string | null {
  const noStep = anliegenIsBundesrat(kind) ? BR_WITHHELD : NO_STEP
  const phase = (content?.phase ?? []).map((p) => ({
    ...p,
    stages: (p?.stages ?? []).filter((st) => !noStep.test(stripHtmlToText(st?.text ?? ''))),
  }))
  return lastStageDate(phase)
}

/**
 * Stages of the Nationalrat's kinds that are no step: a media reference
 * (80/PET XXII has them months after its last step), and a sitting named
 * with nothing else — „220. Sitzung des Nationalrates" stands on 5 items of
 * GP XXIV dated 15.07.2014, nine months after that period ended.
 */
const NO_STEP = /^(?:siehe auch\b|\d+\. Sitzung des Nationalrates$)/

/**
 * Whether an item that is still `offen` ended with its period. Not in the
 * course: it needs the running period. A Petition is never carried over —
 * 22, 21 and 15 simply stop at the ends of XXV, XXVI and XXVII with a last
 * stage that says nothing (step 0) — so this is said from the period.
 */
export function endedWithPeriod(course: Pick<AnliegenCourse, 'end'>, itemGp: string, currentGp: string | null | undefined): boolean {
  if (course.end !== 'offen' || !currentGp) return false
  const item = romanToInt(itemGp)
  const current = romanToInt(currentGp)
  return item !== null && current !== null && item < current
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

/**
 * The page of one Anliegen from its record and the counts of list 143 — the
 * pure half of `getAnliegenDetail`. `names[]` is reduced here as well, so a
 * record that was not reduced before still lets no private name through:
 * only the presenters, a member's name only beside their page. `course`
 * where the caller has read it already (`getAnliegenDetail`, for the
 * reports it reads for a hearing), so it is read once; `articles` where the
 * caller has read their section headings (`articlesWithSections`).
 */
export function assembleAnliegenDetail(
  root: AnliegenRoot,
  content: AnliegenContent,
  counts: AnliegenCounts,
  course: AnliegenCourse = readAnliegenCourse(content, root.kind),
  articles: CorrespondenceArticle[] = assignArticles(content),
): AnliegenDetail {
  return {
    root,
    title: anliegenTitleOf(stripHtmlToText(content.title ?? '')),
    citation: citationOf(root, content.zitation),
    parliamentUrl: anliegenParliamentUrl(root),
    course,
    participation: participationOf(content),
    presenters: presentersOf(content.names),
    // „Keine Veröffentlichung der Dokumente": none shown, whatever the record lists.
    documents: course.documentsWithheld ? [] : mapDocuments(content.documents),
    counts,
    ...topicsField(content),
    // The speeches and the articles (08.12.2026): read through the same gate
    // whether the record was reduced or not, so an unreduced one names no
    // speaker without a member's page either.
    debates: readDebates(content.phase),
    articles,
  }
}

/** `topics` where they were read (`[]` not tagged yet); no key where unknown — for the detail and a list row alike. */
export function topicsField(content: AnliegenContent): { topics?: string[] } {
  const topics = topicsOf(content)
  return topics ? { topics } : {}
}

/** The record's `zitation` — for a Petition an den Bundesrat only in Parliament's shape („56/PET-BR/2024") —, else `anliegenCitation`. */
export function citationOf(root: AnliegenRoot, zitation: string | null | undefined): string {
  const z = (zitation ?? '').trim()
  if (!z) return anliegenCitation(root)
  if (anliegenIsBundesrat(root.kind)) return BUNDESRAT_PETITION_CITATION_RE.test(z) && z.startsWith(`${root.inr}/`) ? z : anliegenCitation(root)
  return z
}

// ---------------------------------------------------------------------------
// List 101 rows of the three kinds
// ---------------------------------------------------------------------------

/** List 101, 0-based (`docs/api-exploration.md`, „List 101"): GP, ITYP, INR, …, DOKTYP. */
const L101_GP = 0
const L101_ITYP = 1
const L101_DOKTYP = 11

/**
 * The list-101 and list-143 reads: per period `{ GP_CODE, ITYP }`, and
 * `DOKTYP` for the Volksbegehren; the Petitionen an den Bundesrat once,
 * `{ ITYP: ['PET-BR'] }`, whatever the period (`bundesratRowOf`).
 */
export const ANLIEGEN_FILTERS: Readonly<Record<AnliegenKind, { ityp: 'PET' | 'BI' | 'I' | 'PET-BR'; doktyp: string | null }>> = {
  petition: { ityp: 'PET', doktyp: null },
  buergerinitiative: { ityp: 'BI', doktyp: null },
  volksbegehren: { ityp: 'I', doktyp: 'VOLKBG' },
  'petition-bundesrat': { ityp: 'PET-BR', doktyp: 'PET-BR' },
}

/** Whether a row of list 101 or 143 is of the period and kind asked for (both lists keep GP, ITYP and DOKTYP in columns 0, 1 and 11). */
export function rowIsAnliegen(row: unknown, gp: string, kind: AnliegenKind): boolean {
  if (!Array.isArray(row)) return false
  const f = ANLIEGEN_FILTERS[kind]
  return row[L101_GP] === gp && row[L101_ITYP] === f.ityp && (f.doktyp === null || row[L101_DOKTYP] === f.doktyp)
}

/** List 101, 0-based: column 7 „Nummer", column 14 `HIS_URL`. */
const L101_NUMMER = 7
const L101_HIS_URL = 14

/**
 * A row of list 101's `{ ITYP: ['PET-BR'] }` read, checked: type and
 * document type `PET-BR`, and its own address `HIS_URL`
 * „/gegenstand/BR/PET-BR/<INR>" — the period column says XX to XXVII
 * (15.11.2026) and is no address; Parliament files every one under „BR".
 * Null for a row that does not hold.
 */
export function bundesratRowOf(row: unknown): { inr: number; citation: string | null } | null {
  if (!Array.isArray(row) || row[L101_ITYP] !== 'PET-BR' || row[L101_DOKTYP] !== 'PET-BR') return null
  const inr = Number(row[2])
  if (!Number.isSafeInteger(inr) || inr < 1) return null
  if (row[L101_HIS_URL] !== `/gegenstand/BR/PET-BR/${inr}`) return null
  const nummer = typeof row[L101_NUMMER] === 'string' ? row[L101_NUMMER].trim() : ''
  return { inr, citation: BUNDESRAT_PETITION_CITATION_RE.test(nummer) && nummer.startsWith(`${inr}/`) ? nummer : null }
}

/** One Anliegen as list 101 names it. */
export interface AnliegenListEntry {
  root: AnliegenRoot
  title: string
  /** Einlangen, ISO; null where the row has no sortable date. */
  arrivedAt: string | null
  parliamentUrl: string
  /** „56/PET-BR/2024" — only a Petition an den Bundesrat's, whose citation carries a year the root does not. */
  citation?: string
}

/**
 * One list entry from its list-101 row (`mapVorlageRow`) and its root — the
 * only place an `AnliegenListEntry` is built from such a row, for the
 * Nationalrat's lists (`getAnliegenOfKind`) and the Bundesrat's
 * (`getBundesratPetitions`, with its citation) alike. A member who handed a
 * Petition in is named on its page (`presentersOf`), not in the list: the
 * title passes `anliegenTitleOf` (64/PET XXII), so no list carries a
 * member's name. The Bundesrat's list handed its titles out uncut until
 * 05.12.2026, beside the Nationalrat's, which cut them.
 */
export function anliegenListEntryOf(row: Pick<VorlageRow, 'title' | 'date'>, root: AnliegenRoot, citation?: string | null): AnliegenListEntry {
  return {
    root,
    title: anliegenTitleOf(row.title),
    arrivedAt: row.date || null,
    parliamentUrl: anliegenParliamentUrl(root),
    ...(citation ? { citation } : {}),
  }
}

/** A row of list 143's `{ ITYP: ['PET-BR'] }` read: period column „BR", type `PET-BR` (15.11.2026, 42 rows). */
export function rowIsBundesratParticipation(row: unknown): boolean {
  return Array.isArray(row) && row[L101_GP] === 'BR' && row[L101_ITYP] === 'PET-BR'
}
