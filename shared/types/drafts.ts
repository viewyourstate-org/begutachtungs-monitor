import type { DescriptionBlock, DraftDocument, TraceLink } from './common'
import type { EuMarker } from './eu'
import type { StatementsSummary } from './statements'
import type { RisMapRow } from './ris'
import type { LawStationId } from './lawDiff'
import type { ProcedureItemKind, TreatyKind } from './procedure'
import type { CommitteeHearing, CorrespondenceArticle, ParliamentDebate } from './debate'

export interface DraftSummary {
  /** Gesetzgebungsperiode, e.g. "XXVIII" */
  gp: string
  /** Item number within the GP */
  inr: number
  /** e.g. "133/ME" */
  citation: string
  title: string
  /** Ressort short code, e.g. "BMF" */
  ministryCode: string
  /** Full ministry name */
  ministryName: string
  /**
   * The OTHER ressorts that sent the same draft — empty for the normal case,
   * which is all but three drafts of GP XXVII and every one of XXVIII.
   *
   * List 81 carries a jointly issued Entwurf once per Ressort, identical in
   * everything but the Ressort column, and the row above is the lead of that
   * group (`foldJointDraft`). Naming only the lead was true and incomplete:
   * which of the two it was depended on the order Parliament happened to
   * return. Both are facts of the draft, so both stand in the row.
   */
  coMinistries: { code: string; name: string }[]
  /** ISO date (Einlangen): the day Parliament logged the draft. Not the Frist's start (`fristStart`). */
  arrivedAt: string
  /**
   * ISO date — the start of the Begutachtungsfrist the ministry recorded in
   * RIS (`RisMapRow.risBeginn` of the record the join pairs with the draft),
   * which is where the Frist is counted from (decided 28.11.2026,
   * `shared/utils/fristStart.ts`). ABSENT where the draft has no RIS record,
   * or where the RIS map was not at hand within its budget for this answer:
   * then this answer counts the Frist from Einlangen. Read it only through
   * `draftFristStart`; `arrivedAt` keeps its meaning.
   */
  fristStart?: string | null
  /** ISO date — end of Begutachtungsfrist; null when upstream has none */
  deadline: string | null
  /** Frist still running (upstream server-computed AKTIV flag) */
  active: boolean
  statementCount: number
  /** Absolute URL of the parlament.gv.at detail page */
  parliamentUrl: string
  /**
   * Where the draft stands, when the station map was readable — absent
   * means "we could not look", never "nothing happened". The list says
   * which of the two it is rather than rendering a silent `begutachtung`
   * over a corpus it failed to resolve.
   */
  chain?: DraftChain
  /**
   * What the draft's EU fact says, for the list's token and its filter: the
   * marker where the Vorblatt
   * gives one, null where the draft was read and is no EU matter or says
   * nothing. ABSENT means the map was not consulted (the response says so,
   * `euAvailable`) or holds no reading of this draft (`EuMap.read`) —
   * never „kein EU-Bezug".
   */
  eu?: EuMarker | null
  /**
   * The topics Parliament assigned the draft, in its order („Bildung",
   * „Klima, Umwelt und Energie"; `server/utils/parliament/topics.ts`). `[]`
   * where its record was read and Parliament has assigned none yet — a new
   * draft is tagged days after it arrives. ABSENT means unknown: the record
   * was not read or the station map, which carries the topics, was not at
   * hand for this answer (`topicsAvailable`). Never shown or counted as
   * „Noch ohne Thema".
   */
  topics?: string[]
}

/** One topic of a period's menu, with the drafts that carry it (`topicCounts`). */
export interface TopicOption {
  label: string
  count: number
}

/**
 * Where a draft stands now — the detail page's stations
 * (`app/utils/spine.ts`) minus `entwurf`, which is a document, not a
 * place the procedure can be at. One vocabulary for the spine and the list
 * filter.
 */
export type DraftStation = 'begutachtung' | 'rv' | 'parlament' | 'bgbl'

/**
 * Whether a Gesetzgebungsperiode's ME→RV links are in the archive at all,
 * and therefore whether absence of a Vorlage carries any meaning there
 * (`shared/utils/draftStations.ts`). `unknown`
 * is treated as `unlinked` at every point where a claim would be made.
 */
export type ChainCoverage = 'linked' | 'unlinked' | 'unknown'

/**
 * A Gesetzesbeschluss that Parliament's own record says was NOT promulgated
 * — the stage „Keine Kundmachung des Gesetzesbeschlusses …" that follows
 * the Bundesrat's Beschluss (`findNoPromulgation`,
 * 03.10.2026). A fact read upstream, like everything in
 * the chain: the cause is named only where that stage names it
 * (`formalfehler`), and the successor only where it names an Antrag — no
 * similarity, unlike `MotionPath`.
 */
export interface NoPromulgation {
  /** The stage's date, ISO; null when undated. */
  date: string | null
  reason: 'formalfehler' | 'unbekannt'
  /** The Antrag the stage says the text was brought in again as, e.g. 416/A. */
  successorAntrag: { gp: string; inr: number; citation: string } | null
}

/**
 * The Bundesrat's Einspruch against a Gesetzesbeschluss (Art. 42 B-VG) and
 * what the Nationalrat did about it — an event inside the station
 * Parlament, never a station of its own (14.11.2026).
 *
 * Read from two records: the law's own Verlauf carries the stage „Antrag,
 * Einspruch zu erheben, angenommen <EBR>" (`findBundesratObjection`), and
 * the Einspruch's own item (document type EBR, „20 d.B.") carries what
 * followed (`readObjectionOutcome`). The vocabulary is the one measured on
 * every EBR of GP XXII–XXVIII; what it does not cover is `unknown`.
 */
export interface BundesratObjection {
  /** The Bundesrat's sitting that resolved it, ISO; null where the stage is
   *  undated or the Einspruch is known only from the period's EBR list. */
  date: string | null
  /** The Einspruch's own item at Parliament, „20 d.B."; null where its
   *  number could not be read. */
  ebr: { citation: string; url: string } | null
  /**
   * `beharrung`: the Nationalrat repeated its Beschluss (Art. 42 Abs. 4).
   * `new-decision`: it adopted a changed text instead.
   * `pending`: undecided while the Einspruch's period runs.
   * `lapsed`: undecided, and that period has ended.
   * `unknown`: the Einspruch's record could not be read, or says something
   * the reader has no word for (`unknownCause`).
   */
  outcome: 'beharrung' | 'new-decision' | 'pending' | 'lapsed' | 'unknown'
  /** The Nationalrat's decision after the Einspruch, ISO — the
   *  Beharrungsbeschluss or the changed text; null for the other outcomes. */
  decidedAt: string | null
  /** Why `unknown`: the record did not answer (`unread`), or it did and its
   *  Verlauf matched none of the measured outcomes (`unmapped`). */
  unknownCause?: 'unread' | 'unmapped'
}

/** What the stage record says became of a draft. Every field is a fact read
 *  upstream, never an inference: no Vorlage means the stage record names
 *  none, which is not the same as "the draft failed". */
export interface DraftChain {
  station: DraftStation
  /** e.g. "594 d.B."; null while the draft is still at its Begutachtung. */
  rvCitation: string | null
  /**
   * The Vorlage's Einlangen in the Nationalrat, ISO; null when the draft has
   * no Vorlage or list 101 carries no sortable date for it.
   *
   * Read off the Vorlagen list the station map already fetches for the
   * house status, so it costs no upstream request. It exists because a row
   * whose window is the zweite Runde has no Frist to date itself by — the
   * form closes with the end of the parliamentary procedure — and the one
   * date it does have is this one.
   */
  rvDate: string | null
  /**
   * e.g. "Bundesgesetzblatt I Nr. 81/2026"; null until promulgated. From
   * Parliament's link on the Vorlage, or — where that record carries none —
   * from RIS by the exact key of period and Vorlage (`findBgblIForVorlage`,
   * 03.10.2026), stored in the same spelling.
   */
  bgblNumber: string | null
  /** Stellungnahmen can still be filed on the Vorlage — the zweite Runde. */
  filingOpen: boolean
  /**
   * The Vorlage's own Gesetzgebungsperiode is over — `gpHasEnded` on the GP
   * its link names, which for a carry-over is the NEXT one (XXVII/352/ME →
   * 127 d.B./XXVIII. GP). A calendar fact, not an inference.
   *
   * It exists for one row state: a Vorlage at station `rv` in an ended
   * period does not „liegen vor" any more — the house never decided it and
   * the period took it with it, which the detail page has called „Ohne
   * Beschluss – Gesetzgebungsperiode beendet" since 23.09.2026
   * — and since 02.10.2026 decides by the same
   * function (`isVorlageGpEnded`, `EnactmentInfo.rvGpEnded`). Absent where no
   * Vorlage exists or the period runs: the list then says what it said before.
   */
  rvGpEnded?: boolean
  /**
   * The Initiativantrag this draft's Gesetzestext came to the Nationalrat
   * as, e.g. „1065/A" — THE ONE FIELD HERE THAT IS AN INFERENCE, not a
   * fact read upstream: no pointer connects a draft to an Antrag, the match
   * is by wording (`shared/utils/motionPath.ts`). Set only where it carries
   * the draft (`carriesDraft`), and then the station is `bgbl` with the
   * Antrag's Kundmachung as `bgblNumber` and no `rvCitation`.
   *
   * SECOND ROUTE, AND NOT AN INFERENCE (03.10.2026): where the Vorlage's own
   * record says its Gesetzesbeschluss was not promulgated and names the
   * Antrag that replaced it (`notPromulgated.successorAntrag`, 80 d.B. →
   * 416/A), and that Antrag's record links a Kundmachung. Then `rvCitation`
   * stays — the draft did become a Vorlage — and this names the route the
   * text finally took to the Bundesgesetzblatt.
   */
  motionCitation?: string
  /**
   * Set where `motionCitation` is a committee's own motion under § 27
   * GOG-NR (04.12.2026): the citation is then its Ausschussbericht
   * („684 d.B."). Absent: an Initiativantrag.
   */
  motionRoute?: 'ausschussantrag'
  /**
   * The Klubs Parliament records for the movers of the Initiativantrag
   * `motionCitation` names (`AntragRow.moverClubs`, 18.12.2026): the row
   * says who moved it, and under „Eingebracht von" it stands by them. Set
   * by `/api/drafts` from list 101, only on an Antrag route; null where
   * they are not known (the list not read in time, a Betreff without them).
   */
  motionClubs?: string[] | null
  /**
   * The committee that moved the committee's motion `motionCitation` names
   * (`motionRoute: 'ausschussantrag'`), in Parliament's own name for it
   * (`committeeOfDescription`, 18.12.2026): the row says who brought it in.
   * Set by `/api/drafts` from the motion's cached record under the station
   * map's brake; null where it was not read in time or the record does not
   * say.
   */
  motionCommittee?: string | null
  /**
   * When the Nationalrat decided the Vorlage, ISO — the date of the stage
   * „Beschluss im Nationalrat" in the Vorlage's `phase` record
   * (`findHouseDecisionDate`). The `parlament` station's date, for the
   * list's „Neu" mark.
   *
   * ABSENT means not read (an older payload, or no Vorlage to read it
   * from), never „the house did not decide": a decision without this stage
   * is possible (a Vorlage sent back to committee is at `parlament` too),
   * and null then says only that the record names no such stage.
   */
  decidedAt?: string | null
  /**
   * The Kundmachung's issue date (Ausgabedatum), ISO, from RIS's record of
   * `bgblNumber` (`getBgblDocument`). The `bgbl` station's date, for the
   * list's „Neu" mark. Absent or null means not read — RIS unreachable, or
   * no Kundmachung — never „not promulgated"; that is `bgblNumber`'s to say.
   */
  bgblDate?: string | null
  /**
   * The Bundesrat's half of the procedure, ISO, read from the same `phase`
   * record as `decidedAt` (`findBundesratArrival`,
   * `findBundesratDecisionDate`): the stage „Einlangen im Bundesrat" and the
   * stage „Beschluss im Bundesrat". Absent means not read, never „did not
   * happen". The window for Stellungnahmen runs through this phase — until
   * the end of the parliamentary procedure (03.10.2026) —
   * so the list dates an open window here by its arrival in the Bundesrat.
   */
  bundesratArrivedAt?: string | null
  bundesratDecidedAt?: string | null
  /**
   * The stage „Keine Kundmachung des Gesetzesbeschlusses …", when the
   * Vorlage's record carries it (`NoPromulgation`). Absent or null: no such
   * stage was read. Where it names a successor Antrag whose own record links
   * a Kundmachung, the chain stands at `bgbl` with that number and the
   * Antrag as `motionCitation`.
   */
  notPromulgated?: NoPromulgation | null
  /**
   * The Bundesrat's Einspruch against the Vorlage's Beschluss, and what
   * followed it (`BundesratObjection`); same meaning as on `EnactmentInfo`.
   * Absent or null: none read. Where one stands, `bundesratDecidedAt` is the
   * Bundesrat's decision on a changed text only — the Einspruch is no
   * Beschluss of the Bundesrat.
   */
  bundesratObjection?: BundesratObjection | null
  /**
   * The Vorlage is a treaty's (`DOKTYP` „RVS", `treatyKindOf`; 14.11.2026):
   * its Kundmachung is looked for in BGBl. III (a Staatsvertrag) or I (an
   * Art.-15a-Vereinbarung), and no Kundmachung is ever called overdue — a
   * treaty waits for its ratification (`promulgationOverdue`). Absent or
   * null: a law's Vorlage, or not read.
   */
  treaty?: TreatyKind | null
  /**
   * The Vorlage whose Kundmachung RIS may be asked for, where Parliament's
   * record links none: its period and number, and the earliest day a
   * Kundmachung can carry (`findBgblIForVorlage`). Set where the station map
   * asked — a decided Vorlage without a „Keine Kundmachung" stage — and came
   * back without a number, whether RIS said none or did not answer within
   * the map's budget; then a reader with more patience can ask again (the EU
   * map's assembly, `vorlagenWithoutNumber`, 06.11.2026). Absent everywhere
   * else. Identity only: no list or page reads it for what it shows.
   */
  bgblSearch?: { gp: string; inr: number; from: string }
  /**
   * EVERY Regierungsvorlage the draft's stage record links, in stage order,
   * as period and number (`findRvLinks`, 09.11.2026) — `rvCitation` names
   * only the last of them, and ME→RV is 1:n (XXVIII/26/ME → 128, 130 and
   * 129 d.B.). Read by the list of laws without a Begutachtung
   * (`server/utils/ris/skippedLaws.ts`): a Vorlage any draft points at was
   * consulted, and the Vorlage's own period is needed because a carry-over
   * names the next one. Absent on a chain without a Vorlage and on an older
   * payload — never „no Vorlage"; that is `rvCitation`'s to say.
   */
  rvLinks?: { gp: string; inr: number }[]
  /**
   * The Vorlage that names this draft's title although Parliament links it
   * to another (`NamedInRv`), e.g. „298 d.B." — set by the list endpoint,
   * not the station map, and only on a chain without a Vorlage of its own.
   * Absent: not named, or not asked (the index was not ready). Never a
   * station: the chain stays at `begutachtung`.
   */
  namedInRvCitation?: string
}

/**
 * The Regierungsvorlage of ANOTHER draft whose Erläuterungen name this
 * draft's title — the state „In 298 d.B. genannt" (14.11.2026), between a
 * linked Vorlage and „bisher keine". AN INFERENCE, like `MotionPath`: no
 * link of Parliament's connects the two, the Vorlage's own words do, and the
 * page shows them (`quote`) so the reader can check. The rule and its five
 * conditions: `server/utils/parliament/namedInRv.ts`.
 */
export interface NamedInRv {
  /** The Vorlage; `date` its Einlangen, ISO. */
  rv: { gp: string; inr: number; citation: string; url: string; date: string }
  /** Its Erläuterungen, Parliament's HTML — where the quote stands. */
  explanationsUrl: string
  /** The sentence that names the title, as the document has it (≤ 300 characters, cut with „…"). */
  quote: string
  /** Fristende → the Vorlage's Einlangen. */
  daysAfterFrist: number
  /** The drafts Parliament links the Vorlage to — one, several or none. */
  linkedDrafts: { gp: string; inr: number; citation: string; title: string }[]
}

/**
 * What the Erläuterungen of the draft's Regierungsvorlage say about the
 * Begutachtung (29.11.2026): whether they say which suggestions were
 * followed, as the Nationalrat asked in 2017 (Entschließung 200/E XXV. GP,
 * Punkt 2e). Three ways to know, never mixed:
 *
 * - `read`: the Vorlage is in the count read by hand
 *   (`data/bedingungen-gp<n>-klassen.json`), and its class is that reading's.
 * - `searched`: it is not (newer than the count, or of a period not read);
 *   the finder searched its Erläuterungen, and what it found is candidates,
 *   never a class (`server/utils/parliament/takenUpFinder.ts`).
 * - `gap`: the Erläuterungen could not be searched; `text` is a gap sentence
 *   (`gapDe`), never „nothing found".
 *
 * The rule and what was rejected: `docs/decisions/comparison.md`, „The
 * Begründungen".
 */
export type TakenUp =
  | {
    kind: 'read'
    /** The Vorlage, „135 d.B.". */
    citation: string
    /** 1 says it as a whole, 2 at single provisions, 3 mentions the Begutachtung only, 4 says nothing, 5 not readable (`ACCOUNT_CLASS_DE`). */
    class: number
    /** False where the passage names a suggestion and who made it, not the Begutachtung. */
    begutachtungNamed: boolean
    /** The day the classes were read, ISO. */
    readOn: string
    /**
       * The passages that put it in its class, in the document's order: the
       * one the reading quotes as it quotes it (square brackets add context),
       * the others whole. Empty for class 4 and 5.
       */
    passages: string[]
    /** Passages the reading counted that are not in `passages`: the document could not be read just now, or no longer stands as it was read. */
    notShown: number
    /** The Erläuterungen at Parliament; null where the document list could not be read just now. */
    explanationsUrl: string | null
  }
  | {
    kind: 'searched'
    citation: string
    /** The candidates shown, each the sentences of its paragraph that hold a searched word („…" where cut). */
    passages: string[]
    /** All candidates found; more than `passages` where the list was cut or a passage is withheld. */
    total: number
    /** Candidates not quoted because they might name a person (`takenUpGuard.ts`); counted in `total`. */
    withheld: number
    explanationsUrl: string
  }
  | {
    kind: 'gap'
    citation: string
    /** A gap sentence (`shared/utils/gaps.ts`). */
    text: string
    explanationsUrl: string | null
  }

/**
 * The two motions that can carry a draft's text past the Regierungsvorlage
 * (04.12.2026): the MPs' Initiativantrag and the committee's own motion
 * under § 27 GOG-NR, filed under its Ausschussbericht.
 */
export type MotionRoute = 'initiativantrag' | 'ausschussantrag'

/**
 * A Ministerialentwurf whose Gesetzestext came to the Nationalrat as a
 * motion (`MotionRoute`) instead of a Regierungsvorlage — matched by
 * wording, since no pointer in the data connects the two
 * (`scripts/corpus/meAntragJoin.ts`, `routePathsService.ts`).
 */
export interface MotionPath {
  motion: {
    /** „1065/A" */
    citation: string
    inr: number
    title: string
    /** Einlangen in the Nationalrat, ISO */
    einlangen: string
    /** „Bundesgesetzblatt I Nr. 19/2021" — every Antrag in the table was promulgated. */
    bgblNumber: string
    /** Its issue day, ISO, read for the draft's page (`getDraftDetail`); absent or null where not read. */
    bgblDate?: string | null
  }
  /** Share of the DRAFT's Gesetzestext found word for word in the Antrag, 0…1. */
  draftShare: number
  /** Share of the ANTRAG's Gesetzestext found word for word in the draft, 0…1. */
  motionShare: number
  /** Filed on or before the draft's Fristende — while the Begutachtung ran. */
  duringFrist: boolean
  /**
   * The committee's own motion under § 27 GOG-NR (04.12.2026): `antrag` is
   * then the Ausschussbericht that carries it („684 d.B.", item `I`).
   * Absent: an Initiativantrag, as every row of the measured table.
   */
  route?: 'ausschussantrag'
}

/**
 * The record of the motion that carries a draft whole (`carriesDraft`), read
 * as the motion's own page reads it (22.12.2026): the draft's page follows
 * the motion into „Im Parlament" and „Im Bundesgesetzblatt" with it, as it
 * follows a Regierungsvorlage with `DraftDetail.enactment`.
 */
export interface MotionRecord {
  /** Which motion: an Initiativantrag (item `A`) or the committee's own
   *  motion (item `I`, its Ausschussbericht) — `MotionPath.route`. */
  kind: MotionRoute
  /**
   * The motion's half of the outcome, from its own record (`enactmentOfItem`,
   * the motion's page's reading). `rvRecordUnread` where that record could
   * not be read just now; the Kundmachung then stands as the route proved it
   * (`MotionPath.motion.bgblNumber`, RIS's record of the law), without RIS's
   * link.
   */
  enactment: EnactmentInfo
  /** Parliament's versions of the motion's text after it (committee,
   *  plenary), one document per station, as on the motion's page; empty
   *  where none, or where the record could not be read. */
  textEvolution: DraftDocument[]
  /**
   * The Antrag's own, where its page leads here because it is this one draft
   * (22.12.2026, `soleCarriedDraft`): what only its page showed until then.
   * Null where the motion keeps its own page — a bundle, a motion mostly of
   * other laws, a committee's motion —, and where its record could not be
   * read (then its page stays too: `getVorlageDetail` asks the same record).
   * Absent in an older payload: read as null.
   */
  sole?: SoleMotion | null
}

/** What an Initiativantrag that is one draft brings to the draft's page (`MotionRecord.sole`). */
export interface SoleMotion {
  /** Parliament's page of the Antrag; the draft's page links it where it linked the Antrag's own. */
  parliamentUrl: string
  /** The Klubs of its movers, as its byline named them (`moverClubsOf`); null where one cannot be named. */
  moverClubs: string[] | null
  /** Its documents: the original, the electronic text, Parliament's working copies. */
  documents: DraftDocument[]
}

/** A TraceLink that knows which station of the process it belongs to. */
export interface TextVersion extends TraceLink {
  /** Upstream's own wording: "Regierungsvorlage", "Geändert im Ausschuss", … */
  station: string
  /**
   * The station as the comparison addresses it, or null for a document that
   * sits in this list without being a version of the law text — a
   * Verhältnismäßigkeitsprüfung, a Vertragstext. Those stay listed as
   * documents and are never offered as a side to compare
   * (`shared/utils/lawStations.ts`).
   */
  stationId: LawStationId | null
}

/** One step of the parliamentary process history (from ME detail stages[]) */
export interface TraceStep {
  /** ISO date, null when the stage carries no date */
  date: string | null
  /** Plain text — upstream HTML stripped server-side */
  text: string
  /** Absolute URLs extracted from the stage HTML */
  links: TraceLink[]
}

/**
 * Parliament forwarding the Stellungnahmen to the ressort — across the
 * XXVIII corpus the only stage that is neither Einlangen, Fristende nor
 * Regierungsvorlage, and the moment the ball is back with the ministry.
 */
export interface Handoff {
  /** ISO date, null when the stage carries none */
  date: string | null
  /** Recipient as parliament words it ("das Bundesministerium für Justiz") */
  recipient: string
}

/**
 * Another Ministerialentwurf whose title names the same laws — equal
 * normalised title tokens, nearest by
 * arrival. The claim the UI may make is exactly that, "gleichlautend", never
 * "the same text": "Tierschutzgesetz, Änderung" recurs every few years.
 */
export interface RelatedDraft {
  gp: string
  inr: number
  /** e.g. "32/ME" */
  citation: string
  title: string
  /** ISO date (Einlangen) */
  arrivedAt: string
  deadline: string | null
  /** Whether that draft produced a Regierungsvorlage; null when not checked */
  hasRv: boolean | null
}

/**
 * How the Nationalrat voted on a Regierungsvorlage in the third reading —
 * upstream's own `content.vote`, club by club.
 *
 * CLUB LEVEL IS ALL THERE IS. Parliament records who raised their hand per
 * Klub, never per Abgeordneter: the Stenographisches Protokoll says „Das ist
 * die Mehrheit, angenommen" and nothing more. So this says what the clubs
 * did, and a dissenting single deputy is invisible to it — which is also why
 * a vote with nobody against is reported as „alle Klubs dafür" and never as
 * „einstimmig": unanimity is a claim about people, and upstream keeps its
 * own separate vocabulary for it. Where the record uses that vocabulary —
 * „Einstimmig" and no club list — it is quoted as such (`UnanimousVote`,
 * 05.12.2026, see `parseVote`).
 *
 * Club names travel as upstream writes them („ÖVP", „GRÜNE", „STRONACH").
 * Only the letters of the older periods, „F" and „L", are written by the one
 * table every vote is read with (`clubName`, 26.12.2026): the committee's row
 * above said „FPÖ" of the Klub the third reading's called „F".
 */
export type HouseVote = RecordedVote & {
  /** Whether the vote carried — upstream's own flag, not our arithmetic.
   *  False happens: XXVII/474 d.B. had ÖVP and GRÜNE for it and still
   *  failed, because it needed a two-thirds majority. */
  passed: boolean
}

/**
 * A vote as Parliament's record keeps it: by Klub, or in the record's own
 * word „Einstimmig". Two shapes on purpose: the word is no club list, and a
 * reader that counts Klubs („nobody against") has to tell the two apart
 * rather than read empty lists (05.12.2026).
 */
export type RecordedVote = KlubVote | UnanimousVote

/** A vote the record keeps Klub by Klub. */
export interface KlubVote {
  /** Klubs that voted for, in upstream's order (largest first). */
  infavor: string[]
  /** Klubs that voted against. Empty means every club was in favour. */
  against: string[]
  /**
   * The side on which the members without a Klub voted, where the record
   * names them — the Bundesrat's „OF" („ohne Fraktion": „Dafür: ÖVP, GRÜNE,
   * dagegen: SPÖ, FPÖ, OF", XXVII/I/1029). Never in the lists above: they
   * are no Klub. Absent or null where the record names none (05.12.2026).
   */
  withoutKlub?: 'infavor' | 'against' | null
}

/**
 * A vote the record words „Einstimmig" (the Bundesrat until its 944th
 * sitting „Einhellig", the same word), with no club list behind it. Quoted,
 * never derived: a club list with nobody against stays „alle Klubs dafür"
 * (docs/decisions/framing.md, „Club votes", 05.12.2026).
 */
export interface UnanimousVote {
  einstimmig: true
}

/**
 * How the Nationalrat voted on an item whose record keeps no third reading
 * (26.12.2026, `server/utils/parliament/plenaryDecision.ts`): it approved a
 * treaty (`genehmigung`), or took note of a committee's report, one that
 * refuses the motion (`ablehnender-bericht`) or one without that word
 * (`bericht`). The vote is on that act, as the record words it.
 */
export interface PlenaryDecision {
  kind: 'genehmigung' | 'ablehnender-bericht' | 'bericht'
  /** Null where the stage words the Klubs in a way the monitor does not read. */
  vote: KlubVote | null
}

/**
 * How the Nationalrat's committee voted on an item, from its report
 * (26.12.2026, `server/utils/parliament/committeeVote.ts`): a vote of its
 * own, before the plenary's third reading (`HouseVote`) and often another.
 */
export type CommitteeVote =
  | {
    /** The votes on the ITEM. More than one where the committee voted on it in parts; which part got which vote, the record does not say. */
    votes: RecordedVote[]
    /** The committee recommended refusing the item. */
    refused: boolean
  }
  | {
    votes: null
    /**
     * `form`: the report's record words the vote in a way the monitor does
     * not read, or states none, or does not name the item it is on.
     * `contradiction`: the record and the report's text state different
     * votes. `unavailable`: Parliament did not answer in time or failed.
     */
    unread: 'form' | 'contradiction' | 'unavailable'
  }

/**
 * What the Bundesrat resolved on a Gesetzesbeschluss, as the stage words it
 * — the five canonical forms measured on every RV/RVS record of GP XXVII and
 * XXVIII that reached it (05.12.2026, `findBundesratDecisions`):
 * `kein-einspruch` „Antrag, keinen Einspruch zu erheben, angenommen" (with
 * „: Erfüllungsvorbehalt" on a treaty), `zustimmung-verfassung` „Antrag,
 * Zustimmung zu Verfassungsgesetzen bzw. -bestimmungen, angenommen",
 * `zustimmung-laender` „… Zustimmung in Angelegenheiten des selbständigen
 * Wirkungsbereiches der Länder, …", `zustimmung-frist` „… Zustimmung zur
 * Frist für die Erlassung der Ausführungsgesetze, …", `zustimmung` „…
 * Zustimmung zu erteilen, …". The Einspruch is `BundesratObjection`.
 */
export type BundesratDecisionKind = 'kein-einspruch' | 'zustimmung-verfassung' | 'zustimmung-laender' | 'zustimmung-frist' | 'zustimmung'

/** One of the Bundesrat's decisions on a Gesetzesbeschluss, and how the
 *  Klubs voted on it where the stage keeps that. */
export interface BundesratDecision {
  kind: BundesratDecisionKind
  /** The sitting's day, ISO; null where the stage is undated. */
  date: string | null
  /** By Klub, from „Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE" (`readClubVote`),
   *  the members without a Klub („OF") beside the lists; the record's own
   *  word where the stage says only „Einstimmig" or „Einhellig". Null where
   *  the stage records it otherwise — „mehrstimmig", a namentliche
   *  Abstimmung, a remark after the word —, names a code that is neither a
   *  Klub nor „OF", or keeps none. */
  vote: RecordedVote | null
}

/** One adopted Abänderungsantrag: its number („AA-19"), its record, and the
 *  Klubs of its movers. */
export interface AdoptedAmendment extends TraceLink {
  /**
   * The Klubs of the members who tabled it, once each, in upstream order
   * („ÖVP, SPÖ, NEOS"), read off the motion's own record (`names[]`,
   * „Eingebracht von", `frak_code`; `moverClubsOf`) — by Klub, never a
   * deputy by name (docs/decisions/framing.md, „A Klub is named where the
   * source names it", 05.12.2026). Absent or null where the record could
   * not be read in time or names a code `CLUB_NAMES` does not know: then
   * the motion is named without Klubs, never with some of them.
   */
  moverClubs?: string[] | null
}

/** The plenary's adopted Abänderungsanträge on a Vorlage
 *  (`parliament/detailJson.ts` findPlenaryAmendments). */
export interface PlenaryAmendments {
  /** The session that adopted them („35. Sitzung des Nationalrates"); null
      when the Verlauf links none. */
  session: TraceLink | null
  /** In the order adopted („AA-19"); empty when none was adopted or none
      could be read. The Verlauf gives the numbers, each motion's own record
      its movers' Klubs (`plenaryAmendmentsWithMovers`). */
  amendments: AdoptedAmendment[]
}

/**
 * The item a Miterledigung joined (`EnactmentInfo.mergedInto`): where
 * Parliament names a committee's report, `report` is its citation and the
 * rest is the item the report is on; where it names the item itself,
 * `report` is null. `path` is our page of the item, only where the monitor
 * has one.
 */
export interface MergedInto {
  report: string | null
  citation: string
  kind: ProcedureItemKind | null
  path: string | null
}

/** "Was wurde daraus" — filled once a Regierungsvorlage exists */
export interface EnactmentInfo {
  /** e.g. "2238 d.B." */
  rvCitation: string
  rvUrl: string
  /** The Regierungsvorlage's own Gesetzestext (PDF) — the text to hold
      against the draft. Null when upstream ships no text for it. */
  rvTextUrl: string | null
  /** Date of the stage carrying the RV link — the RV station's date in the
      SpineRail. Null when that stage is undated. */
  rvDate: string | null
  /** Earlier Regierungsvorlagen from the same draft. ME→RV is 1:n and the
      split is real (4 of 132 in the XXVIII corpus, e.g. 74/ME → 443 + 444
      d.B.); without this the extra RVs are invisible. */
  furtherRv: TraceLink[]
  /** e.g. "Bundesgesetzblatt I Nr. 5/2024" — null while not enacted */
  bgblNumber: string | null
  bgblRisUrl: string | null
  /**
   * The Kundmachung's issue date (Ausgabedatum), ISO, from RIS's record of
   * `bgblNumber` — the day the EU timeline's dot stands on once the law is
   * promulgated (04.11.2026: without it the dot stood at „Beschluss" under
   * a spine that named the Bundesgesetzblatt, while the act page, which
   * reads the list's chain, said Bundesgesetzblatt). Absent or null means
   * not read in time, never „not promulgated"; that is `bgblNumber`'s to say.
   */
  bgblDate?: string | null
  /**
   * Where the Vorlage NAMED ABOVE published a changed text — `['ausschuss']`,
   * `['ausschuss', 'plenum']`, or `[]` when its text list names neither. Null
   * when its record could not be read or carries no text list at all (306
   * records of GP XXVII, 14.11.2026) — unknown, never „unchanged"; only then
   * may the draft's own mirror of that list answer instead.
   *
   * It exists because the mirror belongs to one Vorlage and the BGBl number
   * above to another whenever a draft produced several (ME→RV is 1:n).
   * XXVIII/26/ME mirrors 130 d.B. and cites 129 d.B.'s Kundmachung, and the
   * page read „Text unverändert beschlossen" over a text the Ausschuss and
   * the Plenum had both changed.
   */
  amendedIn: LawStationId[] | null
  /** The Nationalrat committee's report on that Vorlage („11 d.B."), where
      the Abänderungsanträge behind the committee's text are named. Null
      while there is none, or when the Vorlage's record could not be read. */
  committeeReport: TraceLink | null
  /**
   * The committee step's days, ISO, from the same Verlauf (08.12.2026,
   * `findCommitteeDates`): the first Zuweisung to the Nationalrat's
   * committee, and the day of `committeeReport`. The rail's Parlament row
   * names the step with them („im Ausschuss seit …", „im Ausschuss: Bericht
   * am …"). Absent or null: not read, or the stage is undated — the step
   * then stands without a day.
   */
  committeeAssignedAt?: string | null
  committeeReportedAt?: string | null
  /** What the Nationalrat adopted on that Vorlage in plenary — the
      Abänderungsanträge behind the Plenarfassung. Null when the Vorlage has
      no plenary phase yet, or its record could not be read. */
  plenaryAmendments: PlenaryAmendments | null
  /**
   * The Vorlage's house status as list 101 numbers it — '1' Einlangen im
   * Nationalrat, '2' in Behandlung, '3' zurückverwiesen, '4' beim Bundesrat
   * (inferred, `STATUS_AT_BUNDESRAT`), '5' erledigt. Null when the Vorlage's
   * record could not be read.
   */
  houseStatus: string | null
  /**
   * The same status as upstream writes it out („Zurückgezogen", „in dritter
   * Lesung abgelehnt", „Beschlossen im Nationalrat …"), markup stripped.
   *
   * INPUT TO THE CLASSIFIER, NEVER TO THE PAGE (`houseOutcomeOf`,
   * `app/utils/spine.ts`): it is a Ressort-independent but free-form field
   * that also carries the voting lines by party, and this product does not
   * republish upstream prose it has not measured.
   *
   * That exclusion is about the PROSE, not about the fact: the same vote
   * exists as a structured record one field below, and that one is shown.
   */
  houseStatusText: string | null
  /**
   * The item a Miterledigung names (14.11.2026, `mergedWithOf`): „565 d.B.",
   * from the status or, where that names none, from the Verlauf. Null or
   * absent where there is none.
   */
  mergedWith?: string | null
  /**
   * The item behind `mergedWith`, where its record could be read
   * (14.11.2026, `resolveMergedInto`): an Ausschussbericht („565 d.B.") is
   * resolved to the item it reports on (its „Hauptgegenstand"), so the page
   * can link our page of that item. Null or absent: not resolved, and the
   * citation stands unlinked.
   */
  mergedInto?: MergedInto | null
  /**
   * The third-reading vote on the Vorlage NAMED ABOVE, club by club — null
   * while it has not been voted on, and null for the handful of records that
   * carry only upstream's prose vocabulary instead of the club lists
   * (`parseVote`). Read from the Vorlage's own record, like the four fields
   * above it, so the vote and the Kundmachung beside it are about the same
   * Vorlage (ME→RV is 1:n).
   */
  vote: HouseVote | null
  /**
   * Whether parliament currently accepts Stellungnahmen on this Vorlage —
   * upstream's `statementsstate` on the RV's detail JSON: "1" for the whole
   * parliamentary procedure, through the Bundesrat's phase (list-101 status
   * 4) until its Beschluss, "0" once the procedure has ended (status 5). The
   * second window for input; false when the RV record could not be read.
   * Corrected 03.10.2026 — this said „until the Nationalrat voted", which
   * Parliament's own description of the window does not support.
   */
  filingOpen: boolean
  /**
   * The Vorlage's own Gesetzgebungsperiode is over — the period its link
   * names, which for a carry-over is the NEXT one (XXVII/352/ME → 127
   * d.B./XXVIII. GP). Same function and same meaning as `DraftChain.rvGpEnded`
   * (`isVorlageGpEnded`), so the list row and this page cannot disagree.
   *
   * Every statement the page makes about the Vorlage reads THIS, not
   * `DraftDetail.gpEnded`: „Ohne Beschluss – Gesetzgebungsperiode beendet",
   * the Parlament row's „GP beendet", the Kundmachung that will not come
   * (02.10.2026). The draft's period stays the
   * boundary only where there is no Vorlage.
   */
  rvGpEnded: boolean
  /**
   * The procedure's dates after the Ausschuss, ISO, from the Vorlage's own
   * `phase` record — the Nationalrat's Beschluss (`findHouseDecisionDate`),
   * the Bundesrat's arrival and Beschluss. Same meaning as the fields of the
   * same names on `DraftChain`. Absent or null: not read.
   */
  decidedAt?: string | null
  bundesratArrivedAt?: string | null
  bundesratDecidedAt?: string | null
  /**
   * The stage „Keine Kundmachung des Gesetzesbeschlusses …" on that Vorlage
   * (`NoPromulgation`), null without one. Read from the same record, so it
   * is about the Vorlage the BGBl field above is about.
   */
  notPromulgated: NoPromulgation | null
  /**
   * The Antrag that stage names as the text's successor, and what became of
   * it: its page and — from ITS record — its Kundmachung. Null without a
   * named successor; the two BGBl fields null while the Antrag links none or
   * its record could not be read. 80 d.B. → 416/A → BGBl. I Nr. 65/2025
   * (03.10.2026). `bgblDate`: that Kundmachung's issue day, ISO, as
   * `bgblDate` above; absent or null where not read (18.12.2026).
   */
  successor: { citation: string; url: string; bgblNumber: string | null; bgblRisUrl: string | null; bgblDate?: string | null } | null
  /**
   * The Bundesrat's Einspruch against this Beschluss and what the Nationalrat
   * did about it (`BundesratObjection`, 14.11.2026). Absent or null: the
   * record names none, or it could not be read. Where one stands, the BGBl
   * fields above come from the Einspruch's own item (Parliament links the
   * Kundmachung there, not on the law) or from RIS by this item, and
   * `bundesratDecidedAt` is the Bundesrat's decision on a changed text only:
   * the Einspruch is no Beschluss of the Bundesrat.
   */
  bundesratObjection?: BundesratObjection | null
  /**
   * What the Bundesrat resolved on this Beschluss, in the record's order —
   * no Einspruch, a Zustimmung — with the Klub vote where the stage keeps it
   * (`BundesratDecision`, 05.12.2026). Absent, null or empty: no stage of a
   * measured form, or the record could not be read; never „no decision".
   * The Einspruch is `bundesratObjection`, never one of these.
   */
  bundesratDecisions?: BundesratDecision[] | null
  /**
   * The item is a treaty's Vorlage (`DOKTYP` „RVS", 14.11.2026), and which
   * kind (`treatyKindOf`): its Kundmachung is read from BGBl. III or I
   * (`findBgblForTreaty`), the Nationalrat approves it rather than deciding
   * a text, and a missing Kundmachung is „ausstehend", never overdue (decision
   * 5 of 14.11.2026). Absent or null: a law, or the record was not read.
   */
  treaty?: TreatyKind | null
  /**
   * A treaty's Kundmachung could not be told (14.11.2026): RIS was asked by
   * the treaty's key and did not answer within the budget. RIS's key wins
   * over Parliament's link (`resolveTreatyBgbl`), so the link is not shown
   * as if RIS had answered „no record" — the page says „gerade nicht
   * abrufbar" and the next request asks again. Absent or false: RIS
   * answered, or was not asked.
   */
  bgblUnread?: boolean
  /**
   * The Kundmachung Parliament's link (or the Einspruch's) named, set
   * aside because RIS names the item only on other laws (22.12.2026,
   * `risSetsAsideLink`): `bgblNumber` is then RIS's, and the page names
   * both. Absent: no link was set aside.
   */
  bgblLinkSetAside?: string
  /**
   * The Vorlage's own record could not be read just now (08.12.2026): the
   * enrichment behind it failed (`enactmentOfItem`), so its later dates,
   * vote, debates, articles and the committee's hearing and vote are missing for a
   * reason, not absent from the procedure. „Im Parlament" says so under
   * „Stand" (`PARLIAMENT_RECORD_DE.recordUnread`). Absent or false: read.
   */
  rvRecordUnread?: boolean
  /**
   * The debates in plenary on the Vorlage NAMED ABOVE, from its own record
   * (`readDebates`, 08.12.2026): each with its speeches in Parliament's
   * order, a speaker named only beside their page at Parliament. Absent or
   * empty: none held yet, or the record could not be read — the page says
   * nothing either way, since an item not yet debated has no gap here.
   */
  debates?: ParliamentDebate[]
  /**
   * The Parlamentskorrespondenz's articles about that Vorlage, each with the
   * step it reports on (`assignArticles`, 08.12.2026). Absent or empty as
   * above.
   */
  articles?: CorrespondenceArticle[]
  /**
   * Whether the committee heard Auskunftspersonen, read from `committeeReport`
   * (08.12.2026, `committeeHearingOf`). Absent or null where no report is
   * linked or the Vorlage's record could not be read.
   */
  committeeHearing?: CommitteeHearing | null
  /**
   * How the committee voted on the Vorlage, from the same report
   * (26.12.2026, `committeeReportOf`). Absent or null where no report is
   * linked, the report is on another item, the committee passed the item on
   * to another one instead of voting, or the Vorlage's record could not be
   * read.
   */
  committeeVote?: CommitteeVote | null
  /**
   * How the Nationalrat voted where `vote` is null because the item had no
   * third reading: a treaty, a motion whose committee's report refuses it
   * (26.12.2026, `findPlenaryDecision`). Absent or null where the Verlauf
   * states none of these, or `vote` is there.
   */
  plenaryDecision?: PlenaryDecision | null
}

/**
 * Detail of one Ministerialentwurf.
 *
 * `statementCount` is deliberately omitted from the inherited summary: the
 * detail response carries exactly ONE statement number, `statements.total`,
 * aggregated from list 142 — the same source as the breakdown below it.
 * Two independently cached numbers for the same fact drifted apart in
 * practice (card said 4, detail page said 1).
 */
export interface DraftDetail extends Omit<DraftSummary, 'statementCount'> {
  /** Colloquial short name derived from the official title ("BuStAG",
      "Budgetbegleitgesetz 2026") — journalists cite by it and it fits a
      tab; null when no clearly name-like handle exists. */
  shortTitle: string | null
  /** Kurzinformation (Ziel, Inhalt, …) as typed blocks; empty when absent */
  description: DescriptionBlock[]
  /** Minister who submitted the draft ("Übermittelt von"), null if absent */
  invitedBy: string | null
  documents: DraftDocument[]
  handoff: Handoff | null
  /** Versions AFTER the Regierungsvorlage (committee, plenary), one document
      per station with its formats — rendered like the Entwurfsdokumente. The
      RV's own text is `enactment.rvTextUrl`, so no station appears twice. */
  textEvolution: DraftDocument[]
  statements: StatementsSummary
  enactment: EnactmentInfo | null
  /** The RIS Begut record of this draft (the RIS↔ME join); null when the
      RIS map was unavailable. `status` says whether RIS has the draft at all. */
  risDraft: RisMapRow | null
  /**
   * The draft's Gesetzgebungsperiode is over — a later GP is running. A
   * Ministerialentwurf stays with the GP it was filed in; measured on GP
   * XXVII, 4 of the 61 drafts still without a Regierungsvorlage at the
   * GP's end got one in the next GP, so "bisher keine" turns into a
   * boundary statement here, not into "never" (app/utils/outcomes.ts).
   *
   * A statement about the DRAFT. Once a Vorlage exists, the page judges it
   * by the Vorlage's own period, `enactment.rvGpEnded` — a carry-over lives
   * in the next one.
   */
  gpEnded: boolean
  /** Its last day (the day before the next Nationalrat convened, Art. 27
      B-VG); null while it runs, or when the boundary predates the table
      in shared/utils/gp.ts (before GP XIII). */
  gpEndedOn: string | null
  /** Whether this GP's ME→RV links exist at all — the gate on every "no
      Regierungsvorlage" statement this page would otherwise make.
      Enrichment, so `unknown` is the
      answer whenever the station map was not there to ask. */
  chainCoverage: ChainCoverage
  /** Earlier same-title draft that produced NO Regierungsvorlage — the
      "second attempt" context on the later draft's page. Null otherwise: a
      routine repeat amendment of a law that did pass is not a relation
      worth a sentence. Searched in this and the previous GP. */
  predecessor: RelatedDraft | null
  /** Later same-title draft; only while this one has no Regierungsvorlage,
      searched in this and the next GP. `hasRv` stays null (not checked). */
  successor: RelatedDraft | null
  /** The motion route — an Initiativantrag or the committee's own motion —,
      where the draft has no Regierungsvorlage and the wording ties it to a
      promulgated motion (`routePathsService.ts`); null otherwise, and
      always null beside an `enactment`. */
  motionPath: MotionPath | null
  /** The record of the motion that carries this draft whole (`MotionRecord`,
      22.12.2026): only where `motionPath` carries the draft
      (`carriesDraft`), the Frist is over and there is no `enactment`; null
      otherwise, and for a partial match.
      Absent in an older payload: read as null. */
  motionRecord?: MotionRecord | null
  /** The other consulted drafts the same motion carries whole, by number
      (05.12.2026, `draftsCarriedBy`, `carriesDraft`): 970/A XXVI carries 155,
      158 and 159/ME, so 158/ME's page names 155 and 159/ME. Empty where it
      carries no other draft whole.
      Absent in an older payload: read as empty. */
  motionAlsoCarries?: { gp: string; inr: number }[]
  /** How far the search for a motion route reached (04.12.2026): null
      where every law of the period was matched; otherwise the day the
      measured table reaches, laws after it unmatched (`motionCheckDe`).
      Absent in an older payload: read as null. */
  motionCheckedThrough?: string | null
  /** The draft's own Gesetzestext could not be read for good, so no motion
      can be matched to it (04.12.2026, `RoutePaths.unreadable`). Absent in
      an older payload: read as false. */
  motionUnreadable?: boolean
  /** The Vorlage of another draft that names this one (`NamedInRv`); null
      where the rule does not hold, where the period's index could not be
      built whole, and always beside an `enactment`, an `motionPath` or a
      `successor`. */
  namedInRv: NamedInRv | null
  /** What the Erläuterungen of the last Regierungsvorlage say about the
      Begutachtung (`TakenUp`); null without a Vorlage and for a Vorlage
      before the Entschließung of 16.05.2017, which asked for it. */
  takenUp: TakenUp | null
}

export type DraftStatus = 'open' | 'closed' | 'all'

export interface DraftsResponse {
  items: DraftSummary[]
  total: number
  gp: string
  /**
   * The period whose still-running Fristen were read along, or null — set
   * only when the caller named NO period and such rows survived the filters.
   *
   * The page needs it because the period selector shows the running period
   * while these rows belong to the one before: a list that quietly mixes two
   * periods under one label is exactly what this product refuses. It names them
   * instead.
   */
  carriedOverFrom: string | null
  availableGps: string[]
  /** Distinct ministries present in the requested GP (for the filter UI) */
  ministries: { code: string; name: string }[]
  /**
   * Whether the station map could be read for this period. False means the
   * rows carry no `chain` and a station filter was NOT applied — the list
   * says so instead of showing an unfiltered list under an active filter.
   */
  stationsAvailable: boolean
  /**
   * How far the motion routes reach that the station map was built with
   * (04.12.2026): null where every law was matched or there is no map; a
   * day where the search did not finish, so a row may still lack its route
   * (`routePathsService.ts`). Absent in an older payload: read as null.
   */
  routesCheckedThrough?: string | null
  /**
   * Whether the „genannt" index was read for this period (17.12.2026):
   * true only when the rows carry a station and the index answered within
   * its budget (`namedInRvWithin`), so a row without `namedInRvCitation`
   * was asked and is not named. False: the index was not ready, and a row
   * at „Bisher keine Regierungsvorlage" may still be named in another
   * draft's Vorlage. Read by the count of `/zahlen#entwuerfe`
   * (`stationenRecordOf`), which refuses an answer without it. Absent in an
   * older payload: read as false.
   */
  namedInRvAvailable?: boolean
  /**
   * Whether the EU map could be read for this period.
   * False means the rows carry no `eu` and an `eu` filter was NOT applied —
   * the list says so instead of filtering silently.
   */
  euAvailable: boolean
  /**
   * Whether the station map, which carries the topics, could be read for
   * this period. False means no row of the period carries `topics` and a
   * `thema` filter was NOT applied — the list says so.
   */
  topicsAvailable: boolean
  /**
   * The period's topics for the filter menu, sorted by label, each with the
   * drafts that carry it — every draft of the answer before any filter, as
   * `ministries` (`topicCounts`). Empty while `topicsAvailable` is false.
   */
  topicOptions: TopicOption[]
  /** The drafts of the same set Parliament has not tagged yet (`topics: []`). */
  topicsUntagged: number
  /**
   * Whether this period's ME→RV links are in the archive at all. `unlinked`
   * means the rows deliberately carry no `chain` although the map was read
   * fine: not one draft of the period links to a Vorlage, so a station on
   * every row would have read as "all of them shelved" — a claim list 101
   * contradicts.
   */
  chainCoverage: ChainCoverage
}
