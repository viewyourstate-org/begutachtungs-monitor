import type { EuMarker } from './eu'
import type { LawDiffUnit, ReasoningDiffEntry, ReasoningGap } from './lawDiff'

/**
 * Begutachtungen der Länder (22.10.2026).
 *
 * A separate shape, not `RisConsultation` with a Land field: RIS has no
 * Begutachtung for Landesrecht, so each Land is read from its own website,
 * and what those pages carry is a title, a Frist and documents. Nothing
 * here has a Gegenstand, a Stellungnahmen count or a chain, and a shared
 * type would grow those as empty fields (`app/utils/entryView.ts`).
 */

/** The Länder the monitor reads, by the usual abbreviation of their name (all nine since 30.10.2026). */
export type LandCode = 'bgld' | 'ktn' | 'noe' | 'ooe' | 'sbg' | 'stmk' | 't' | 'vbg' | 'w'

/** What the Land's own list calls the draft — its list, not our classifier. */
export type LandDraftKind = 'gesetz' | 'verordnung'

export interface LandDocument {
  title: string
  url: string
  /** ISO date, where the Land dates the document (Wien's „Stand", OÖ). */
  date?: string | null
}

export interface LandConsultation {
  /** `<land>-<the Land's own id of the first document>`, stable across reads. */
  id: string
  land: LandCode
  kind: LandDraftKind
  title: string
  /**
   * ISO date; the start of the Begutachtung, from the Land's register.
   * Null when the register could not be read in time — the list never
   * waits for it (`readLaender`).
   */
  startedAt: string | null
  /** ISO date; the end of the Frist as the Land's current list states it.
   *  Null for a closed draft: the register does not keep the Frist. */
  deadline: string | null
  /**
   * Where the Land dates neither the start nor the Frist of a closed
   * Begutachtung (Kärnten's archive, 23.10.2026): the first date its own
   * record holds after it — the Regierungsvorlage's. It places the draft in
   * a period (`landDraftDate`) and is shown nowhere as a date of the
   * Begutachtung.
   */
  placedAt?: string
  /**
   * The Begutachtung is the Landtag's, not the Landesregierung's: a
   * committee sent a bill before it — a Selbständiger Antrag, never a
   * Regierungsvorlage — out for comment (Kärnten, § 18a K-LTGO, 30.10.2026).
   * The draft then has no Vorlage to come, and the rows name the Landtag
   * where they name the Land. For such a draft `placedAt` is the day the
   * committee decided the Begutachtung.
   */
  runBy?: 'landtag'
  /**
   * Listed among the Land's RUNNING Begutachtungen without a Frist — a
   * Begutachtung of Kärnten's Landtag, whose six weeks stand only in the
   * letter and run from a day it cannot know (30.10.2026). Open while it
   * stands there, closed once it does not: the list is the evidence, the row
   * says „Frist läuft". Not `fristUnknown`, which is neither open nor closed.
   */
  listedRunning?: true
  /**
   * Where the Land sets no day for the Frist but a span from its cover
   * letter (Kärnten's Verordnungen: „innerhalb von vier Wochen ab
   * Zustellung", 23.10.2026): the letter's date and the span. `deadline` is
   * then the monitor's reckoning of it, and the page says so.
   */
  deadlineFrom?: { letterDate: string; weeks: number }
  /**
   * The monitor knows no Frist for this draft. Neither open nor closed: the
   * lists show „Frist unbekannt", the draft stands under „Alle" only, and
   * `active` stays false without meaning „abgeschlossen". The value says
   * whose gap it is, as a `GapKind` (`shared/utils/gaps.ts`):
   * - `notPublished`: the Land publishes none (Tirol's Verordnungen in the
   *   IFG-Informationsregister, 24.10.2026);
   * - `outOfScope`: the Land publishes it, but not where the monitor reads
   *   (Steiermark: on the Landtag's page, not in PALLAST's interface,
   *   07.12.2026). The Begutachtung is then not shown as the current step:
   *   a draft from a year ago would claim to be in Begutachtung.
   */
  fristUnknown?: 'notPublished' | 'outOfScope'
  /**
   * A closed draft's missing Frist is the monitor's gap, not the Land's: it
   * is published where the monitor does not read (Steiermark's closed
   * periods: on the Landtag's page, not in PALLAST's interface, 07.12.2026).
   * `firstLaw`: it stood on the page of the draft's first law, which the
   * Land no longer shows (Vorarlberg, `furtherLaws`). Without either, a
   * closed draft without a Frist is the Land's gap.
   */
  fristGap?: 'outOfScope' | 'firstLaw'
  /**
   * Read from the Land's own archive of closed drafts and from nowhere else
   * (Oberösterreich's Verordnungen, 26.12.2026). The Land keeps its
   * documents, so our own copy of what the Länder take offline leaves them
   * out (`deploy/bin/laender-archive.mjs`).
   */
  fromArchive?: true
  /** Where the draft is read: the Land's own page, or its first document. */
  url: string
  /**
   * Every document the list names for this draft, the main text first.
   * Without those whose address holds another draft's file today
   * (`LandDraftDetail.documentsReplaced`): there the first document may be
   * the Erläuterungen, so the draft is taken by its title
   * (`draftDocument`), never as `documents[0]`.
   */
  documents: LandDocument[]
  /** PLACEHOLDER until the request decides it (`withLandActiveOn`). */
  active: boolean
  /**
   * How far the draft got after its Begutachtung, where the Land records it
   * (Oberösterreich's Landtag, 22.10.2026). Absent: the monitor does not
   * follow this Land's drafts past the Begutachtung. `null`: it does, and
   * nothing came yet. `'unknown'`: it does, but this record could not be
   * read — such a row stays out of every station tab rather than be
   * claimed for the first one.
   */
  stage?: LandStage | null | 'unknown'
  /** Why `stage` is `'unknown'`, where it is not a source that failed (`LandStageGap`). */
  stageGap?: LandStageGap
  /**
   * Why a closed draft the Land does not follow has no Kundmachung here
   * (`matchLgbl`; a find sets `stage` instead): `nicht-gefunden` — our
   * search found none, which is not „nicht kundgemacht"; `vor-ris` — begun
   * before RIS holds the Landesgesetzblatt (2015); `nicht-abrufbar` — the
   * Landesgesetzblatt could not be read just now (also beside a stage the
   * Land records, where RIS alone could say the rest); `widerlegt` — the search
   * found one, and its Regierungsvorlage does not hold the draft's text
   * (`texts/kundmachung.ts`, 23.10.2026; on the lists where the period's
   * map of the page's decisions is built, `laender/verdicts.ts`).
   */
  lgblSearch?: 'nicht-gefunden' | 'vor-ris' | 'nicht-abrufbar' | 'widerlegt'
  /**
   * The other laws of the same draft (Vorarlberg, 26.12.2026): the Land put
   * one Begutachtung out for two laws and gives the second a Vorlage, a
   * Beschluss and a Landesgesetzblatt of its own. `stage` is the first
   * law's; the row and the page name both. Absent where there is none.
   */
  furtherLaws?: LandLawOfDraft[]
  /** With `lgblSearch: 'widerlegt'`: what the search had found, „LGBl. Nr. 30/2026". */
  lgblRefuted?: string
  /** The EU fact's marker, as on `DraftSummary.eu`; absent where the map was not consulted or holds no reading of the draft. */
  eu?: EuMarker | null
}

/** A further law that came of a draft (`LandConsultation.furtherLaws`), and how far it got. */
export interface LandLawOfDraft {
  title: string
  /** The Land's page of it. */
  url: string
  /** Its Regierungsvorlage, „108/2025". */
  vorlage: string | null
  stage: LandStage | null | 'unknown'
  stageGap?: LandStageGap
  /** As the draft's own: RIS alone could say the rest, and did not answer. */
  lgblSearch?: 'nicht-abrufbar'
}

/**
 * Why nobody can say how far a draft came although its Land answered
 * (Vorarlberg's page per Gesetzesvorhaben, 26.12.2026): the Land calls it
 * closed and names no Landesgesetzblatt (`noLaw`); it has no page for it yet
 * (`noPage`); the page contradicts itself or holds a document the reader
 * does not know (`unreadable`); a page did not read, and it could be the
 * draft's (`pageUnread`). The words: `LAND_STAGE_GAP_DE`.
 */
export type LandStageGap = 'noLaw' | 'noPage' | 'unreadable' | 'pageUnread'

/** A station a Land's draft reached, in the Bund's station vocabulary. */
export interface LandStage {
  station: 'rv' | 'parlament' | 'bgbl'
  /** The row's state line, e.g. „Im Landtag beschlossen". */
  label: string
  /** What pins it down, e.g. „LGBl. Nr. 45/2026". */
  detail: string | null
  /** ISO date the station was reached, for the „Neu" chip. */
  date: string | null
  /** The Kundmachung in RIS, where the station is `bgbl` (`lgblEliUrl`); with `from: 'land'` the Land's own file. */
  url?: string | null
  /**
   * With the station `bgbl` of a Land whose page links the Landesgesetzblatt
   * (Vorarlberg, 26.12.2026): where number, day and link come from. `land`:
   * RIS does not hold the number yet, or was not read (`lgblSearch`
   * `nicht-abrufbar`), so the law has no page here and no text to compare.
   */
  from?: 'ris' | 'land'
  /**
   * `suche`: found by the monitor's own search of the Landesgesetzblatt
   * (`matchLgbl`), not recorded by the Land — the page says whose finding
   * it is. Absent: the Land's own record.
   */
  via?: 'suche'
  /**
   * With `via: 'suche'`: the search had exactly one candidate in its
   * window; a law passed on or before the draft's Frist is none
   * (`lgblSearch.ts`, 04.12.2026). Over Oberösterreich's oracle 57 of 57 such
   * finds were right — and still not certain: Salzburg holds a 2022 draft
   * matched to the 2024 amendment of the same law (sbg-27156). Recorded, not
   * yet used to compare (`landLawDiffService`).
   */
  unique?: boolean
  /**
   * With `via: 'suche'`: how the find became certain (`LandKundmachungCertainty`)
   * — decided on the draft's page (`laender/texts/kundmachung.ts`), by text
   * or, `treffer`, as the search's one candidate with nothing in the texts
   * against it; or, `beschluss`, by Kärnten's chain (`ktnKundmachung`) or
   * Steiermark's (`lgblOfBeschluss`, 17.12.2026): the Beschluss date and
   * the draft's title words, with no text compared.
   * Absent: not decided, and nothing is compared against it.
   */
  certainBy?: LandKundmachungCertainty
  /** The title search's find, where the text decided on another. */
  searched?: string
  /**
   * With `via: 'suche'`: the Landesgesetzblatt the Land's own line under the
   * draft names, „LGBl. Nr. 110/2024", where its title does not fit the
   * draft and another's does (Burgenland, `bgldKundmachung.ts`, 26.12.2026).
   */
  named?: string
  /**
   * The station is the monitor's own join of the Land's lists, not a record
   * of this draft (Kärnten: Vorlage and Beschluss joined by the
   * Geschäftszahl, `ktnChainOf`, 25.10.2026; Steiermark the same way through
   * its Landtag, `stmkChainOf`, 17.12.2026). A station after it is then not
   * known to be pending — the join or the search may simply have missed
   * it — so the page says „nicht gefunden", never „ausständig" or „in
   * Behandlung".
   */
  joined?: true
}

/**
 * Whether a Land could be read.
 *
 * `unavailable` covers the source failing AND the source answering with
 * something the parser does not recognise as its list: a maintenance page
 * served with HTTP 200 must never read as „keine Begutachtung offen".
 * `unreadable`: the page is the list, but an entry on it could not be read
 * (`LandEntryError`, 09.12.2026) — the Land answered, the reading failed.
 * `outOfScope`: the Land's drafts are not read (`closedSources.ts`,
 * 24.12.2026), which is no failure: nothing was asked, and nothing is asked
 * again. Every state but `ok` is a gap's lead word (`GapKind`).
 */
export interface LandSourceState {
  land: LandCode
  state: 'ok' | 'unavailable' | 'unreadable' | 'outOfScope'
  /** The Land's own list, for „dort nachsehen". */
  listUrl: string
  /**
   * Beside `unavailable`: the first read since a restart is under way and has
   * not failed (`LandReadingError`; Steiermark's takes minutes). For the
   * uptime probe, which raises no alarm on it; a page says the same as for
   * any source it could not read.
   */
  reading?: true
  /**
   * The entries the Land's list names without the number the monitor
   * carries a draft under, among what was asked (23.12.2026): on the
   * running list those still running, on a period's list those of its
   * window and tab. Only where `state` is `ok`; absent where there are none.
   * So a source's state carries the entries of the read it came from, and
   * is not handed on to the answer of another read.
   */
  withoutNumber?: LandEntryWithoutNumber[]
  /**
   * The entries of the Land's list whose own page did not read, while the
   * others stand (Vorarlberg's Gesetzesvorhaben, 26.12.2026): neither when
   * its Begutachtung was nor how far it came is known, so a list names each
   * whatever its cut. An archive of the Land's that did not read stands here
   * too (`archiveOf`). Only where `state` is `ok` and closed drafts were
   * asked for; absent where there are none, and not handed on either.
   */
  unreadEntries?: LandUnreadEntry[]
}

/** An entry of a Land's list whose page did not answer, or was not the page the reader knows. */
export interface LandUnreadEntry {
  title: string
  /** The Land's page of it. */
  url: string
  state: 'unavailable' | 'unreadable'
  /** Set where it is no single entry but the Land's archive of drafts of this kind (Oberösterreich's Verordnungen, 26.12.2026). */
  archiveOf?: LandDraftKind
}

/**
 * What a page's 404 carries where its source is not read (24.12.2026,
 * `closedSources.ts`): a motion of the Land's Landtag or a draft of the
 * Land, and where those stand. Whether the item exists is not known, so
 * nothing says it.
 */
export interface SourceClosedData {
  closed: 'antraege' | 'entwuerfe'
  land: LandCode
  sourceUrl: string
  /** The item's own page in a register, where its number leads there: Tirol's Gesetzesentwürfe, which leave the Land's list after some weeks. */
  recordUrl?: string
}

/**
 * An entry a Land's list names, readable but for the number the monitor
 * carries a draft under — Tirol's Landtag number, which its list gives as
 * a link into the Landtagsevidenz (23.12.2026: an entry stood there without
 * it). It has no row and no page; the lists, the choice „Land" and the
 * homepage name it in a sentence (`shared/utils/landWithoutNumber.ts`).
 */
export interface LandEntryWithoutNumber {
  /** As a draft's, by the same rule of its title: a list's cut by Art reaches it. */
  kind: LandDraftKind
  title: string
  /** As a draft's: whether its Frist runs, set per request (`withLandEntriesActiveOn`); the reader leaves it false. */
  active: boolean
  /** As a draft's: the entry's „Fassung" (`LandConsultation.startedAt`). */
  startedAt: string | null
  deadline: string
}

/**
 * A row of `/api/laender`: the draft and the monitor's page of it
 * (`landDraftPath`). The path is on the wire so a client outside the app —
 * the page prewarm on the server — needs no copy of `LAND_SLUG`; its copy
 * knew five Länder when there were nine (13.11.2026).
 */
export interface LandConsultationRow extends LandConsultation {
  path: string
}

export interface LaenderResponse {
  items: LandConsultationRow[]
  /** Every Land, in display order, whether it could be read or not. */
  sources: LandSourceState[]
  /** In period mode (`?gp`, `?status`): the period used as the time window. */
  gp?: string
  /** Instead of `gp`, where the request named a Land's own period (`?landtag=sbg-17`, 14.11.2026). */
  landtag?: string
  /** In period mode: the periods the select offers. */
  availableGps?: string[]
  /**
   * In period mode: per Land, the drafts it publishes that no period can
   * hold — no start, no Frist, no Regierungsvorlage to place them by
   * (Kärnten's archive, 24.10.2026; Oberösterreich's Verordnungen of 2017
   * and 2018, 26.12.2026). The list says how many are missing.
   */
  undated?: Partial<Record<LandCode, number>>
  /** In period mode: whether the EU map could be read — as `DraftsResponse.euAvailable`. Absent otherwise. */
  euAvailable?: boolean
}

/**
 * A Stellungnahme the Land published on a draft. The Land publishes only
 * with the submitter's consent; the monitor still names only organisations
 * (`classifySubmitter`), and a private person's file is listed without a
 * name — linked, because the Land itself published it.
 */
export interface LandStatement {
  /** The organisation, as the Land names it; null where that is not
   *  certainly an organisation. */
  name: string | null
  url: string
  /** `url` is the Land's page and not the file: the file has no address of its own, or one that would say a withheld name (`landStatement`). */
  onPage?: true
  /** ISO date, where the Land dates it (OÖ). */
  date?: string | null
}

/** Where a Stellungnahme goes: an address, or the Land's own form. */
export type LandFiling =
  | { kind: 'email'; address: string; recipient: string | null }
  | { kind: 'form'; url: string }
  /**
   * The Land's page names none; a document says where — the draft itself
   * (OÖ Verordnungen), or as `in` names it: „im Versendeschreiben"
   * (Steiermark, whose Landtag page names no address).
   */
  | { kind: 'document'; in?: string }

/**
 * An Anlage a record files as a document of its own: its title as the
 * record gives it, its short name („Anlage 1"), which the page links it by,
 * and its address.
 */
export interface LandAnnexRef { label: string; name: string; url: string }

/** One step after the Begutachtung, as the Land lists it (OÖ: „Im Landtag"). */
export interface LandProcedureStep {
  date: string | null
  label: string
  url: string | null
  /** The station this step is the record of, on the one step that counts
   *  for it (`ooeStationSteps`): where the bar's row lands. */
  station?: LandStage['station']
  /**
   * The part of `label` the link covers, where it covers only its end:
   * „Eingang in der 45. Sitzung … XXIX. GP" + „Wortprotokolle des Oö.
   * Landtags". `label` stays the whole text, which the station matcher
   * reads.
   */
  linkText?: string
  /**
   * The step that is an Initiativantrag: its text is the law's
   * first text where no Regierungsvorlage is (`texts/stations.ts`,
   * `antrag → lgbl`). No station of the bar: the Landtag's steps hold it.
   */
  kind?: 'antrag'
  /**
   * The Anlagen of the step's text that the record files as documents of
   * their own (Tirol, 12.12.2026: „Regierungsvorlage/Anlage 1", „Gesetz nach
   * Beschlussfassung im Landtag am … - Anlage 1"). Not read: a comparison of
   * the text says it compares the text without them and links each
   * (`annexesUnread`).
   */
  annexes?: LandAnnexRef[]
  /**
   * The Erläuterungen of the step's text, where its source files them as a
   * document of their own beside it (Steiermark's Vorlage in PALLAST, a Word
   * Beilage „Erläuterungen", 17.12.2026): linked beside the text, credited to
   * the same publisher, and read by the Begründungsvergleich for that side
   * (`readLandReasoning`). Never one of the draft's documents.
   */
  explanations?: { label: string; url: string }
}

/**
 * What the Landtag did with the Vorlage, read from its record (OÖ,
 * `ooeLandtagOf`) — the facts the Ministerialentwurf's „Im Parlament" gives
 * for Parliament: the committee and its report, the motions, the vote. Each
 * part in the Landtag's own words; null or empty where the record has none.
 */
export interface LandLandtag {
  /** „Ausschuss für Bauen und Naturschutz" */
  committee: string | null
  /** The committee set up a Unterausschuss. */
  subcommittee: boolean
  /** „Ausschussbericht Beilage 1420/2026", with its link. */
  report: LandProcedureStep | null
  /** Abänderungs- and Zusatzanträge, each with its vote. */
  motions: LandProcedureStep[]
  /** The Beschluss: its date and the vote, the record's text after „Antrag angenommen". */
  decision: { date: string | null; vote: string | null } | null
  /**
   * How the committee voted, in the record's words, where the record gives
   * it and not the plenary's (Tirol, `tirolCommitteeVote`): „Einstimmig",
   * „Mehrheitlich (gegen FPÖ und Grüne)". Never stands in for `decision.vote`.
   */
  committeeVote?: string | null
  /**
   * Whether the document the vote is read from was read (Salzburg's
   * committee report, 05.12.2026): true where its text came, false where
   * its fetch failed; absent where nothing was tried (a law page from RIS
   * alone). Decides the lead word of a missing vote (`landVoteGapDe`).
   */
  reportRead?: boolean
}

/**
 * Why the monitor's join stopped at a station (`LandChainGap`): its search
 * did not answer just now (`unavailable`), several documents fit and none
 * was taken (`ambiguous`), none was found (`notFound`), or the draft lacks
 * a fact the search starts from, so it did not search, or not by every
 * route (`notSearched`: Steiermark's draft without the day its Begutachtung
 * began, or with a Geschäftszahl the Akt route cannot read). `notFound` is
 * a state of the search, no gap (17.12.2026): its text takes no lead word
 * and the page sets it plain; every other kind's is a gap sentence.
 */
export type LandChainGapKind = 'unavailable' | 'ambiguous' | 'notFound' | 'notSearched'

/**
 * Where the monitor's own join of a Land's Landtag documents stopped short
 * (Steiermark, `stmkLandtag.ts`): at the Vorlage or at the Landtag's
 * Beschluss, why, and the sentence that station's section draws — a gap
 * sentence (`gapDe`), or for `notFound` the search's state in plain words.
 * The rail reads the kind, never the text (`landStations`).
 */
export interface LandChainGap {
  station: 'rv' | 'parlament'
  kind: LandChainGapKind
  text: string
}

/**
 * How a draft was enacted, where its Land names the Landesgesetzblatt under
 * the draft and nothing of the way there (Burgenland, 26.12.2026): who
 * decided and when, and, for a law, how it came to the Landtag, from RIS's
 * fields about that Landesgesetzblatt.
 */
export interface LandEnacted {
  /**
   * Where the facts come from: `ris`, RIS's fields about the
   * Landesgesetzblatt; `land`, the Land's line alone, for one RIS does not
   * hold (Burgenland's before 2015) — then its text is not read either, and
   * nothing is compared against it.
   */
  from: 'ris' | 'land'
  /** Who decided. Only a law passes the Landtag. */
  by: 'landtag' | 'landesregierung' | 'landeshauptmann'
  /** ISO date of the Beschluss, or of a Verordnung's enactment. */
  decidedAt: string
  /** A law's route to the Landtag, where RIS states it. */
  route: LandLawRoute | null
}

export interface LandDraftDetail {
  draft: LandConsultation
  /** Null when the Land's page of Stellungnahmen could not be read. */
  statements: LandStatement[] | null
  /** The Land's own page of them, for „beim Land ansehen". */
  statementsUrl: string | null
  /**
   * Why the page shows no Stellungnahmen although the Land may publish some
   * — elsewhere than the monitor reads (30.10.2026: Niederösterreich's go to
   * its Landtag's site), or later than the draft (Vorarlberg's, on the page
   * the Land opens per Gesetzesvorhaben). Null where
   * `statements` says it all; with it, `statements` is null and the page
   * says this sentence instead of „keine veröffentlicht".
   */
  statementsGap: string | null
  /**
   * Where the Stellungnahmen stand, where the Land publishes them elsewhere
   * than the monitor reads and a link reaches the place (08.12.2026,
   * maintainer): drawn as a row of a frame, not as a gap sentence
   * (`docs/decisions/ui.md`, „What exists elsewhere is a row of the facts
   * frame"). `before` the link's words, `label` them, `after` the rest.
   * Absent on the Länder without such a place, and on an answer cached
   * before it, which keeps its `statementsGap`.
   */
  statementsElsewhere?: { before: string; label: string; href: string; after: string } | null
  /**
   * Where the draft's documents stand, where that place lets no program read
   * them (Tirol's Landtagsevidenz, 15.12.2026): a row of the frame in the
   * place of the list, like `statementsElsewhere` (`docs/decisions/ui.md`,
   * „What exists elsewhere is a row of the facts frame"). With it,
   * `documents` is empty, nothing is read from them, and `procedure` and
   * `landtag` are null. Absent on every other draft.
   */
  documentsElsewhere?: { before: string; label: string; href: string; after: string } | null
  /**
   * How many files the Land publishes that hold several Stellungnahmen
   * together (Steiermark's „Stellungnahmen Teil 1" … as zip, 14.12.2026):
   * not one submitter each, so never among `statements`; never opened, as
   * no statement text is. A count only, so no label can carry a name. The
   * page names them as a row with the Land's page; absent where there are
   * none.
   */
  statementBundles?: number
  /** Documents of the draft's page under a label the reader does not know (Vorarlberg, 26.12.2026): a count only, since the label could be a person's. Absent where there are none. */
  documentsUnread?: number
  /** Where a Stellungnahme goes, as the Land states it. */
  filing: LandFiling
  /** The Land's own summary, point by point (OÖ); null where it has none. */
  summary: string[] | null
  /** The Land's own record of what came after (OÖ); null where it keeps none. */
  procedure: LandProcedureStep[] | null
  /** Where `procedure` is the Land's page of the draft, a document per station (Vorarlberg), and no record of the Landtag's; absent for every other Land. */
  procedureFrom?: 'project'
  /** The Landtag's handling, read from that record (OÖ); null where it keeps none. */
  landtag: LandLandtag | null
  /**
   * Where the monitor's join of the Landtag's documents stopped short, at
   * the station it stopped at (Steiermark, `stmkLandtag.ts`, 17.12.2026).
   * Absent where the join reached its end, or was not tried (a draft still
   * in Begutachtung).
   */
  chainGap?: LandChainGap
  /** How the draft was enacted (`LandEnacted`); absent where the Land does not name its Landesgesetzblatt under it. */
  enacted?: LandEnacted
  /**
   * Documents the Land links under the draft whose address holds another
   * draft's file today, by title (Oberösterreich, `ooeVerordnungen.ts`,
   * 26.12.2026): not among `documents`, and never read as this draft's.
   */
  documentsReplaced?: string[]
  /** What the Land remarks under the draft, in its words (Oberösterreich: „… wurde nicht realisiert."). */
  landNote?: string
  /**
   * The Land also publishes a revised version of the draft (Oberösterreich,
   * 26.12.2026): `beside` the first one, both among `documents`; `alone`,
   * where the version of the Begutachtung is not there any more.
   */
  revision?: 'beside' | 'alone'
  /** How long the Land keeps the draft online, where it says (Wien: a year). */
  retentionNote: string | null
  /** The Land's list the draft stands on, for the credit line. */
  listUrl: string
  /**
   * The comparisons this draft's texts allow, in the page's order
   * (`laender/texts/stations.ts`): the page renders these and no other.
   */
  comparisons: [LandTextStation, LandTextStation][]
}

/**
 * The texts a Land's draft can be compared at (`landLawDiffService`).
 * `geltend` is the law in force as the Land's Textgegenüberstellung prints
 * it, held against RIS (`landTgu.ts`) — compared only with `entwurf`.
 * `plenum` is the text the Landtag passed, as the Landtag publishes it
 * („Gesetz nach Beschlussfassung im Landtag am …", Tirol; the
 * Landtagsbeschluss's „Gesetzestext", Steiermark), before the
 * editing for the Kundmachung: the Bund's Plenarfassung
 * (`LAW_STATION_LABEL.plenum`), one word for one thing (12.12.2026).
 */
export type LandTextStation = 'geltend' | 'entwurf' | 'rv' | 'antrag' | 'ausschuss' | 'plenum' | 'lgbl' | 'vorher' | 'nachher'

/**
 * Two texts of a Land's draft, § by § (`landLawDiffService`): the
 * Begutachtungsentwurf and the
 * Regierungsvorlage and the committee's text from the Land's PDFs, the
 * Kundmachung from the Landesgesetzblatt in RIS.
 */
export interface LandLawDiffResponse {
  from: LandTextStation
  to: LandTextStation
  available: boolean
  /** Why there is no comparison, in a sentence; null when there is one. */
  unavailableReason: string | null
  units: LawDiffUnit[]
  stats: { total: number; unchanged: number; changed: number; editorial: number; inserted: number; removed: number }
  /** The two documents, for the credit line: what, where, from whom. */
  fromDocument: LandTextDocument | null
  toDocument: LandTextDocument | null
  /** Artikel (laws) only the later text has — added on the way. */
  addedLaws: string[]
  /** Artikel only the earlier text has — no longer in the later one. */
  droppedLaws: string[]
  /** Of those, the ones whose number another law carries in the later text: both stand under this name. */
  replacedArticles?: string[]
  /**
   * Other drafts the Land's record sends into the same Kundmachung: what
   * reads as new here may come from them (`draftsSharingKundmachung`).
   * Only where the later text is the Kundmachung.
   */
  sharedWith: { title: string; path: string; deadline: string | null; startedAt: string | null }[]
  /** Where the Land's record of those drafts could not be read: the sentence that says so (21.11.2026; until then the warning just was not there). */
  sharedUnknown?: string
  /**
   * Paragraphen the Land's Textgegenüberstellung shows and this comparison
   * does not (`geltend → entwurf` only; empty elsewhere). Each under the law
   * it belongs to as far as the document says — its own heading, or the
   * confirmed § before it — so the list can count them where they stand, as
   * the Ministerialentwurf's „nicht gezeigt" (23.10.2026), and each with why
   * (`LandWithheldReason`): named so the list is never read as all the draft
   * changes. `fromId`: the number a § has in force where the draft renumbers
   * it (26.10.2026), named „§ 13 → § 9" as the comparison shows it.
   */
  withheld: { law: string | null; id: string; fromId?: string; reason?: LandWithheldReason }[]
  /**
   * On a Landesgesetz's page: the laws this Landesgesetzblatt repeals as a
   * whole, each with the §§ RIS records as repealed by it
   * (`lgblRepealedLaws`, 23.11.2026). Said once per law, as a fact; these
   * §§ are neither shown nor withheld.
   */
  repealedWhole?: { law: string; ids: string[] }[]
  /**
   * §§ shown as changed or new whose new text was not held word for word
   * against the draft's own Gesetzestext (`notHeld` in `landTguGuard.ts`,
   * 20.11.2026): marked „nicht geprüft" at the §, the reason said once per
   * law, as the Bund's annex rows (`owesCheck`). Decided on the server; the
   * page finds each unit by `diffUnitKey`. Absent where every § shown was
   * held. Only `geltend → entwurf`, and never for Kärnten.
   */
  draftUnchecked?: { law: string | null; id: string; change: 'changed' | 'inserted'; reason: LandDraftUncheckedReason }[]
  /**
   * Instructions of the Novelle that reach §§ they do not name — „Im V.
   * Abschnitt wird jeweils …", „Im ganzen Gesetz …" — quoted per law, so
   * the §§ listed are not read as all it changes (26.10.2026); and the
   * sentence that repeals a law whole, said for that law (26.10.2026;
   * `repeal`: nothing is left to compose). Only `geltend → entwurf`.
   */
  reaches?: { law: string | null; instruction: string; repeal?: true }[]
  /**
   * Instructions shown whose announced text — a table's row, an entry of the
   * table of contents — neither side's reader found in its place
   * (`announcedText.ts`, 19.11.2026): the rest of the instruction is
   * compared, that text is not. Where only one side lacks it the unit is
   * `withheld` (reason `announced`) instead. Station pairs only.
   */
  unreadAnnounced?: { law: string | null; id: string }[]
  /** Pages of the Land's document the reader did not read; said as the Bund's annex says it (`annexDroppedPagesNote`). */
  droppedPages?: number
  /** Parts of the Landesgesetzblatt the reader did not read (`LandLawDetail.unreadText`): what the comparison shows of them is no change. */
  unreadText?: LandLawUnread[]
  /**
   * Anlagen of either text filed as documents of their own and not read
   * (`LandProcedureStep.annexes`, 12.12.2026), per side: the page says the
   * comparison is of the law text without them, and links each, so the
   * reader reaches what is not compared. Absent where none.
   */
  annexesUnread?: { from: LandAnnexRef[]; to: LandAnnexRef[] }
  /**
   * Laws the draft enacts anew whose text the Textgegenüberstellung does
   * not print — Kärnten's Artikel without an instruction (26.10.2026). Each
   * named as a group of its own (`enactedNote`). Only `geltend → entwurf`.
   */
  enacted?: string[]
  /**
   * The renumberings the draft's own text orders — „Der bisherige § 17
   * erhält die Bezeichnung „§ 19"" — that the comparison could not pair old
   * → new, so that there it goes by number (26.10.2026; `renumberedNote`).
   * Only beside a list, and only `geltend → entwurf`.
   */
  renumbered?: string[]
  /**
   * Groups whose law the draft names otherwise than RIS does today — renamed
   * since (26.10.2026): `law` is the group, the law as RIS names it, under
   * which its §§ were checked; `printed` the name the draft prints, which
   * heads the group with „(heute: …)" after it. Only `geltend → entwurf`.
   */
  renamed?: { law: string; printed: string }[]
  /**
   * A law the draft puts in place of one in force of the same name, which
   * the Land's Textgegenüberstellung sets against it § by § by number —
   * Salzburg 18151, the Salzburger Objektivierungsgesetz 2016 for the
   * Salzburger Objektivierungsgesetz (26.10.2026): `law` is the group, the
   * law in force as RIS names it; `by` the new law as the draft names it.
   * Only `geltend → entwurf`.
   */
  replaced?: { law: string; by: string }[]
}

/**
 * Why a § of the Land's Textgegenüberstellung is not shown — each worded on
 * the page in a sentence of its own (`app/utils/landWithheld.ts`), which
 * must be true of every § it follows (25.10.2026: one sentence stood for
 * several causes). None: RIS refused it — its text in force, as the
 * document prints it, is not RIS's word for word.
 *
 *  - `unread`: the reader does not compose its new text from the Novelle's
 *    instructions (Kärnten, 24.10.2026);
 *  - `wording`: the same, where an instruction changes words, sentences or
 *    Ziffern below a whole Absatz and the engine did not carry it out
 *    (`landTguKaerntenWording.ts`, 13.12.2026);
 *  - `unsure`: its text, or the marks in it, the reader could not read with
 *    certainty — Tirol's unsure lines, a § printed without text;
 *  - `inserted`: printed as new, and RIS did not confirm that the law has
 *    no such § yet;
 *  - `elided`: its text in force printed only as „…", and RIS has no such §
 *    under that law;
 *  - `twice`: printed more than once under one law, other than as its old
 *    and its new text;
 *  - `deletion`: no new text found for it, and no repeal of it in the
 *    draft's own text;
 *  - `unchecked`: a read it rests on failed — RIS, or the draft's own text
 *    for the deletion guard; such an answer is not cached (`gathered.ts`);
 *  - `division`: a § of a division the Novelle replaces, inserts or repeals
 *    as a whole, which the reader does not take apart (26.10.2026);
 *  - `gap`: a § of a law whose instructions the reader did not all find in
 *    the document (its numbering skips);
 *  - `annex`: an Anlage or Anhang — the RIS check is for §§ and articles;
 *  - `title`: the law's title, which the draft changes (id `Titel`) — RIS
 *    keeps no title to check it against (26.10.2026);
 *  - `notInDraft`: what the document shows as new at it is, too much of it,
 *    not in the draft's own Gesetzestext — the Bund's rule of the same name
 *    (`laender/landTguGuard.ts`, 12.11.2026). Not Kärnten's;
 *  - `draftDiffers`: what the document shows as new at it is not, word for
 *    word and number for number, the wording the draft quotes for it — a
 *    word of the one is missing in the other, or stands elsewhere
 *    (`laender/landTguStrict.ts`, 20.11.2026). Not Kärnten's;
 *  - `unprinted`: the draft's instructions change it, and the document does
 *    not print it where the monitor reads it — a § of a law the comparison
 *    holds, never an anchor (`laender/landTguGuard.ts`,
 *    `unprintedInstructed`, 21.11.2026). Not Kärnten's.
 * And on a Landesgesetz's page (`landLawChangesService.ts`):
 *  - `uninstructed`: RIS ties its version to the Landesgesetzblatt, no
 *    instruction names it;
 *  - `unpaired`: an instruction names it, its wording before and after is
 *    not certain in RIS;
 *  - `lawUnmatched`: RIS ties its version to the Landesgesetzblatt, and no
 *    instruction's law could be matched to its law, or a part of the
 *    Landesgesetzblatt was not read, so whether one names it is not known
 *    (20.11.2026);
 *  - `enactedUnread`: a § of a law the Landesgesetzblatt enacts anew whose
 *    text RIS holds in no single version the monitor reads with certainty
 *    (19.11.2026);
 *  - `wordingNotInRis`: an instruction writes its wording („§ 14 Abs. 6
 *    lautet: …"), and the version RIS ties to the Landesgesetzblatt does
 *    not carry all its words (`lautetMissing`, 22.11.2026);
 *  - `renumbered`: an instruction gives the § another number, or gives its
 *    number to another § („Die bisherigen §§ 2a, 3 und 4 werden als §§ 3,
 *    4 und 5 bezeichnet"): what RIS holds under the number before and after
 *    are two paragraphs (`lgblRenumberedParagraphs`, 22.11.2026);
 *  - `foreign`: the Textgegenüberstellung marks changes in the § in a
 *    colour that is not the draft's own — Vorarlberg sets another draft's
 *    changes in green — and which of them are this draft's is not read
 *    (`landTguColourFlow.ts`, 03.12.2026).
 */
export type LandWithheldReason = 'unread' | 'wording' | 'unsure' | 'inserted' | 'elided' | 'twice' | 'deletion' | 'unchecked' | 'division' | 'gap' | 'annex' | 'title' | 'uninstructed' | 'unpaired' | 'lawUnmatched' | 'enactedUnread' | 'wordingNotInRis' | 'renumbered' | 'notInDraft' | 'draftDiffers' | 'unprinted' | 'announced' | 'foreign'

/**
 * Why a § shown was not held word for word against the draft
 * (`LandLawDiffResponse.draftUnchecked`): its new text could not be assigned
 * to an instruction of the draft for it; an instruction's wording could not
 * be read word for word; the § is too long for the word-for-word alignment;
 * the draft's Gesetzestext was not found or not read.
 */
export type LandDraftUncheckedReason = 'unassigned' | 'wording' | 'long' | 'draftUnread' | 'struck' | 'noDraftCheck'

/**
 * How a Kundmachung became certain: named by the Land; the Regierungsvorlage
 * RIS links it to holds the draft's text; the Landesgesetzblatt itself holds
 * it (a Verordnung); both texts name the same last amendment of the law; the
 * search's single candidate, with nothing in the texts against it;
 * or — Kärnten, 23.10.2026 — the one Landesgesetzblatt whose
 * title carries the date of the Landtag's Beschluss the Land records for the
 * draft, and the draft's words (`ktnKundmachung`).
 */
export type LandKundmachungCertainty = 'land' | 'vorlage' | 'wortlaut' | 'kette' | 'treffer' | 'beschluss'

export interface LandTextDocument {
  label: string
  url: string | null
  /**
   * „Land Oberösterreich", „Oö. Landtag", „RIS": the publisher's name and
   * no licence, as in every credit line since 01.10.2026 (`SectionCredits`).
   * „RIS (CC BY 4.0)" stood here until 05.12.2026, the one licence a line
   * still printed.
   */
  publisher: string
}

/**
 * What a Land gives as its reasons — the Erläuterungen of its draft
 * (`laender/landExplanations.ts`): the general
 * part for „Was das Land begründet", the particular part at the §§ of the
 * comparison.
 */
export interface LandExplanationsResponse {
  available: boolean
  unavailableReason: string | null
  /**
   * The PDF they were read from. `draft`: the document is the draft itself,
   * the Land filing no Erläuterungen of their own (Tirol), so a page names it
   * „Entwurf" and not by its title, which repeats the page's (12.12.2026).
   */
  document: { label: string; url: string; draft?: true } | null
  /** „Land Oberösterreich". */
  publisher: string
  /** Whether the Land headed a general part itself („Allgemeiner Teil", „Allgemeines"). */
  labelled: boolean
  general: { heading: string | null; text: string[] }[]
  /** One per „Zu …" heading; `paras` from its brackets, or from the draft's own instructions where it names only Ziffern. */
  particular: { law: string | null; paras: string[]; heading: string; text: string[] }[]
}

/**
 * The Land's reasoning between its draft and the Regierungsvorlage, at the
 * changes of that comparison (`laender/landReasoningService.ts`) — the
 * Ministerialentwurf's
 * Begründungsvergleich (`ReasoningDiffResponse`), keyed the same way.
 */
export interface LandReasoningResponse {
  available: boolean
  unavailableReason: string | null
  /** The two documents read, for the credit line. */
  sources: LandTextDocument[]
  /** `diffUnitKey` of a change → its entry's key. */
  units: Record<string, string>
  entries: Record<string, ReasoningDiffEntry>
  stats: { compared: number; changed: number; editorial: number; uncompared: number }
  /**
   * `diffUnitKey` → why that change got no Begründung (21.11.2026): every
   * change on both sides the joins left without an entry, where they compared
   * or showed any (`compareReasoningByParagraph`); where they did neither, the
   * sentence above the list says it once (`landReasoningGapNote`). Absent in
   * an answer cached before.
   */
  gaps?: Record<string, ReasoningGap>
}

/* ------------------------------------------------------------------ *
 * Landesgesetze without a draft in the register (10.11.2026)
 * ------------------------------------------------------------------ */

/** How a law came to the Landtag, as RIS states it — and only where it does. */
export interface LandLawRoute {
  kind: 'vorlage' | 'antrag'
  /** „520", „75/2026", „EZ 1409/1"; null where RIS names the kind only. */
  number: string | null
  /** The Landtag's PDF, where RIS links it (Salzburg, Oberösterreich until 2024). */
  url: string | null
  /**
   * A link RIS gives that the monitor does not offer, because it does not
   * land on this item (06.12.2026): Kärnten's year list of Regierungsvorlagen,
   * Steiermark's search in the Landtag's archive. Absent where RIS gives none.
   */
  withheld?: 'jahresliste' | 'suche'
  /** The committee report's number RIS names („2770"), where it names one (19.12.2026): a key to the motion (`LandAntrag.joinKeys`). */
  report?: string | null
  /** The Landtag period RIS names („XXII."), where it names one (19.12.2026). */
  period?: string | null
}

/** A Landtag document RIS links, with the label it gives. */
export interface LandLawLinkedDoc {
  label: string
  url: string
}

/**
 * What the row and the page may say about a Begutachtung before the law
 * (`classifyLandLaw`). `none` is „ohne Begutachtung" and exists for
 * Salzburg only; `silent` says nothing, and `reason` is for the page's one
 * neutral sentence, never a claim.
 */
export type LandLawBegutachtung =
  | { kind: 'consulted'; by: 'draft' | 'heading' }
  | { kind: 'none' }
  | { kind: 'silent'; reason: 'unsupported' | 'register-reach' | 'budget' | 'similar-draft' | 'mentions' | 'contradictory' | 'unread' | 'no-route' | 'pending' }

/** One Landesgesetz, as a row of the list and the head of its page know it. */
export interface LandLaw {
  land: LandCode
  /** „LGBl. Nr. 57/2026", as RIS spells it. */
  nr: string
  year: number
  number: number
  typ: 'Landesgesetz' | 'Landesverfassungsgesetz'
  /** RIS's title („Gesetz vom …, mit dem …"). */
  title: string
  /** RIS's Kurztitel; null where it gives none. */
  shortTitle: string | null
  /** Kundmachungsdatum (Ausgabedatum), ISO. */
  date: string
  /** The Landtag's Beschluss: `BeschlussDatum`, else the title's „Gesetz vom …"; null where neither. */
  decidedAt: string | null
  /** The ELI link in RIS. */
  url: string | null
  route: LandLawRoute | null
  begutachtung: LandLawBegutachtung
  /**
   * Whether the Land's register still shows every draft that could be this
   * law's — begun up to two years before it (`registerCoversFrom`). False: a draft may
   * have existed and been taken down; the page says so, and the row makes no
   * claim about a draft. Null: the register could not be read just now, or
   * the Land's Gesetzesentwürfe are not read (`LAND_DRAFTS_MISSING`).
   */
  registerCovers: boolean | null
  /** Beside `registerCovers: null`: the register answered, and a page of it is not in the form the reader knows („Nicht lesbar", not „Gerade nicht abrufbar"). */
  registerUnreadable?: true
}

/** Per Land, whether its laws could be read for the list, and from when its register covers them (`registerCoversFrom`). */
export interface LandLawSource {
  land: LandCode
  state: 'ok' | 'unavailable'
  /** From this day on the register covers a law (`LandLaw.registerCovers`); null: for no day. */
  registerCoversFrom: string | null
  /**
   * Salzburg: whether every statement of the window was decided. `pending`:
   * the Landtag documents are still being read, rows stand without a
   * statement meanwhile and the page asks again.
   */
  statements?: 'complete' | 'pending' | 'unread'
}

/** Payload of /api/laender/gesetze?gp=. */
export interface LandLawsResponse {
  /** The Bund period used as the window; '' where the request named a Land's own period (`landtag`). */
  gp: string
  /** The Land period used as the window (`?landtag=sbg-17`, 14.11.2026); absent for a Bund period. */
  landtag?: string
  /** Every law without a joined draft, kundgemacht in the period's window. Newest first. */
  items: LandLaw[]
  sources: LandLawSource[]
  /**
   * Every law of the window per Land and class, joined ones included — the
   * measurement the documentation reports, never shown as a figure.
   */
  tally: Partial<Record<LandCode, Record<string, number>>>
}

/** Payload of /api/laender/:land/lgbl/:year/:nr — a law's page. */
export interface LandLawDetail {
  law: LandLaw
  /** The draft the law joins to; the page then moves to the draft's page. */
  draftPath: string | null
  /** The draft that carried this law beside its first (`LandConsultation.furtherLaws`): the law keeps its page, which names the draft and the numbers its other laws have. */
  secondOf?: { title: string; path: string; laws: number; others: string[] }
  /** The Landtag's procedure and facts where RIS links the documents (Salzburg), else from RIS's fields. */
  procedure: LandProcedureStep[]
  landtag: LandLandtag | null
  /** The Landtag's item, where RIS links one that lands on it (`materialsOf`). */
  materials: LandLawLinkedDoc | null
  /** Steiermark's materials as RIS writes them, without a link. */
  materialsText: string | null
  /** Where the procedure was read: the committee report's text (Salzburg, `salzburgLandtag`) or RIS's fields alone. */
  procedureFrom: 'bericht' | 'ris'
  /** The Landtag's period, as RIS writes it. */
  periode: string | null
  /** The comparisons this law's texts allow: the first text (`rv` or `antrag`) → `lgbl`, where it is a PDF the monitor can fetch. */
  comparisons: [LandTextStation, LandTextStation][]
  /**
   * The first text the comparison reads, where it is not the step's own
   * link: Oberösterreich's RIS link is the Beilage's page, whose PDF is
   * read off it (`ooeBeilagePdf`). Null where there is none to read.
   */
  firstText: { station: 'rv' | 'antrag'; label: string; url: string } | null
  /**
   * The law text as promulgated, grouped by Artikel where it has them: its
   * §§ and instructions, and an Artikel without either as one entry without
   * an id. Null where RIS's XML could not be fetched, empty where no text of
   * the law was found in it.
   */
  text: { article: string | null; units: { id: string | null; heading: string | null; text: string }[] }[] | null
  /** What the Landesgesetzblatt's own headings name and `text` lacks (`lgblText.ts`): a §, or a whole Artikel (`id` null). */
  unreadText: LandLawUnread[]
}

/** A part of a Landesgesetzblatt the reader did not read: „§28" in „Artikel I", or the Artikel as a whole. */
export interface LandLawUnread {
  article: string | null
  id: string | null
}

/**
 * A member's motion in a Landtag that carries a draft law (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`): what a
 * Land's register says of it, never a deputy's name (`docs/decisions/legal.md`).
 * Decision 3A: shown are title, number, dates, state and Klubs; the
 * motion's text is read only to measure it.
 */
export type LandAntragState =
  /** Brought in, not yet assigned or assigned and not yet reported. */
  | 'open'
  /**
   * The committee reported, and no decision of the plenary was read: it
   * may be pending or taken (Salzburg's and Oberösterreich's lists prove
   * the report only). Never „noch im Ausschuss" on the page: the row says
   * the report with its day, the weakest state the evidence carries.
   */
  | 'committee'
  /** The plenary passed it; no Landesgesetzblatt known yet. */
  | 'decided'
  | 'rejected'
  | 'withdrawn'
  /** Ended with the period, or „miterledigt" with another item. */
  | 'ended'
  | 'promulgated'
  /** The register gives a state the reader does not know: shown as such, never guessed. */
  | 'unknown'

export interface LandAntrag {
  land: LandCode
  /** The register's own key, URL-safe and stable (`[a-z0-9-]`): „22-2004", „xix-1784-1". The page's address. */
  id: string
  /** As the Landtag writes it: „22 - 2004", „EZ 1784/1", „Ltg.-1145/XX-2026", „Beilage 134/2025". */
  number: string
  /** The Landtag's period as the register names it: „XXII. GP", „XIX. GP", „17. GP". */
  period: string
  title: string
  /** Einbringung, ISO; '' where the register gives none. */
  date: string
  /** The Klubs the register names, each under the site's one name (`klubNameOf`), in German collation; null where it names none. Never a deputy. */
  clubs: string[] | null
  state: LandAntragState
  /** The register's word for the state, verbatim („angenommen", „Zuweisung an Ausschuss"), for the page. */
  stateLabel: string
  /** Day of the step the state rests on, ISO; '' where undated. */
  stateDate: string
  /** The committee it was assigned to, as named; null where none is named. */
  committee: string | null
  /** The register's page for the motion. */
  url: string
  /** The Landesgesetzblatt the register names for it; null where it names none. */
  lgbl: { number: number; year: number } | null
}

/**
 * One Land's motions, or why there are none (`LandSourceState`'s words).
 * `pending`: the register's read did not answer within the list's budget
 * and goes on filling the cache, so a later request finds it; `unavailable`
 * is a read that failed.
 */
export interface LandAntraegeSource {
  land: LandCode
  state: 'ok' | 'pending' | 'unavailable' | 'unreadable' | 'notFollowed'
  items: LandAntrag[]
}

export interface LandAntraegeResponse {
  sources: LandAntraegeSource[]
}
