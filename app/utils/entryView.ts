/**
 * Eine Zeile, vier Zonen — the one anatomy every list entry is rendered
 * from.
 *
 * History: until 18.09.2026 the lists carried six components for three kinds
 * of row (`DraftCard`/`DraftRow`, `RisConsultationCard`/`Row`,
 * `SecondRoundCard`/`Row`), and on `/entwuerfe?status=open` the Stellungnahmen
 * token drifted 168 px between two rows of one screenful (x=388 against
 * x=556). A number that cannot form a column cannot be compared, and
 * comparing is the only thing a count is for.
 *
 * WHAT THIS MODULE IS: the place where each kind is mapped onto four fixed
 * zones, and — the harder half — where a zone decides what to say when the
 * kind cannot have that fact at all. Absence must read as „gibt es hier
 * nicht", never as zero and never as a defect.
 *
 * THREE THINGS KEPT APART, which the old components conflated:
 *  - **Position** follows the fact's identity. A count is in the count zone,
 *    in every section, always.
 *  - **Loudness** follows what the reader can act on. Only a running window
 *    is loud. Not the sort, not the section.
 *  - **Order** follows the sort, and nothing else.
 *
 * Rejected with it: promoting the count into the right-hand slot in the
 * ranked section, where it EVICTED the station chip — „846 Stellungnahmen →
 * bisher keine Regierungsvorlage" is the accountability story and not a
 * leaderboard entry. A ranked list shows its key by order; the
 * count needs alignment, not size.
 *
 * WHAT THIS DOES NOT DO: there is no
 * single row TYPE. `RisConsultation` does not grow nullable `citation`,
 * `statementCount` and `chain` fields so that one shape fits all; inventing
 * empty fields is what produces „0 Stellungnahmen" over two thirds of the
 * corpus. What is shared is the anatomy, and every absence in it is named
 * here, per kind, once.
 *
 * Pure module: no Nuxt auto-imports, so the pages, the components and vitest
 * all read the same mapping.
 */
import { gapLabelDe } from '#shared/utils/gaps'
import { afterMovingLineDe } from './afterMoving'
import type {
  AntragRow,
  AntragState,
  ClosedOutcome,
  DraftChain,
  DraftStation,
  DraftSummary,
  LandAntrag,
  LandAntragJoin,
  LandConsultation,
  LandLaw,
  FederalLaw,
  LawWithoutBegutachtung,
  SearchVorlage,
  OpenVorlage,
  RisConsultation,
  TreatyRow,
  TreatyState,
} from '#shared/types'
import { aliasesFor } from '#shared/utils/draftAliases'
import { draftFristStart } from '#shared/utils/fristStart'
import { antragRow, antragRowKey, chainStationDate, federalLawPath, federalLawRowKey, isLandLaw, landAntragRow, landRow, lawRow, meRow, rankedStatementCount, risRow, rowPathOf, searchVorlageKey, treatyRow, vorlageRow, type DraftListRow } from '#shared/utils/draftOrder'
import { draftStationLabel, type StationLevel } from '#shared/utils/draftStations'
import { type DeadlineTone, deadlineTone, fristLevelDe, isNewArrival, isWithinNewWindow } from './deadlines'
import { bgblShort, formatDateDe, formatDateWeekdayDe, fristEndedDe, fristLabel, todayIso } from '#shared/utils/format'
import { finalDecisionOf, objectionUnresolved, promulgationState } from '#shared/utils/promulgation'
import { motionRouteNoteDe } from '#shared/utils/motionPath'
import { RIS_KIND_LABEL } from '#shared/utils/risConsultations'
import { LAND_NAME, furtherLawsDe, landLawName, landPublisherDe, landShortTitle, landStageGapKind, stageDetailDe } from '#shared/utils/laender'
import { LAND_ANTRAG_DE, landAntragRowKey, landAntragStateDe } from '#shared/utils/landAntraege'
import { moversNoteDe } from '#shared/utils/clubs'
import { euLeadOf } from './euRecht'
import { namedInRvShortDe } from './outcomes'
import { itemKindOfLawItem, itemPath } from '#shared/utils/procedureRoot'
import { vorlageOfParliamentUrl } from '#shared/utils/secondRound'
import { ITEM_KIND_DE, itemCopyDe } from './itemKind'
import { mergedDe } from '#shared/utils/miterledigung'
import { LAW_ROUTE_DE } from '#shared/utils/lawRoutes'
import { lawMoversDe } from '#shared/utils/searchHaystack'
import { antragMoversDe, committeeMoverDe } from './movers'

/**
 * Zone 3 — what was filed in this Verfahren.
 *
 * Three states, and the third is the one the old rows got wrong. A record
 * without a Gegenstand at Parliament carries no Stellungnahmen count and
 * never will: they are filed with the Ressort, Parliament never sees them,
 * so nobody counts them. That is `unpublished` — a permanent
 * property of the kind, not a missing value. `unavailable` is the temporary
 * one: we asked and could not read it.
 */
/**
 * Whose Stellungnahmen a row counts (19.12.2026, maintainer): a draft's are
 * those of its Begutachtung, an open Vorlage's and an Initiativantrag's
 * those to the Nationalrat (§ 23b GOG-NR, Parliament's list 142). One column
 * holds both. Seen, the groups' headings under „Meiste Stellungnahmen" say
 * which (`withStatementGroups`), and the row's kind elsewhere; the count
 * itself says „Stellungnahmen" on the phone as the column does on the
 * desktop. Heard, the words follow the number (`Participation.whose`).
 */
export const STATEMENTS_WHOSE_DE = {
  begutachtung: 'in der Begutachtung',
  nationalrat: 'an den Nationalrat',
} as const

/**
 * The groups „Meiste Stellungnahmen" ranks in (19.12.2026, maintainer;
 * `compareRowsByStatements`), each headed where it starts in the list
 * (`withStatementGroups`), so the order explains itself: the drafts by the
 * Stellungnahmen of their Begutachtung, the Vorlagen and Anträge by those
 * to the Nationalrat, and the rows nobody counts, which are not ranked at 0.
 */
export type StatementGroup = 'begutachtung' | 'nationalrat' | 'ohne'
export const STATEMENT_GROUP_DE: Readonly<Record<StatementGroup, string>> = {
  begutachtung: 'Stellungnahmen in der Begutachtung',
  nationalrat: 'Stellungnahmen an den Nationalrat',
  ohne: 'Ohne gezählte Stellungnahmen',
}

export function statementGroupOf(row: DraftListRow): StatementGroup {
  if (rankedStatementCount(row) === null) return 'ohne'
  return row.kind === 'me' ? 'begutachtung' : 'nationalrat'
}

/**
 * The rows' views with each group's heading at the row it starts. Only
 * where the headings say something: more than one group, or the one group
 * is the unranked one (then the order is the Frist's, and the heading says
 * why). A list of drafts alone gets none.
 */
export function withStatementGroups(rows: readonly DraftListRow[], views: readonly EntryView[]): EntryView[] {
  const groups = rows.map(statementGroupOf)
  const distinct = new Set(groups)
  if (distinct.size < 2 && !distinct.has('ohne')) return [...views]
  return views.map((v, i) => (i === 0 || groups[i] !== groups[i - 1] ? { ...v, groupStart: STATEMENT_GROUP_DE[groups[i]!] } : v))
}

export type Participation =
  /**
   * `one`, `many`: the unit where a list counts a part of them
   * (`viewOfEarlyRow`), beside its own `countColumn`. `whose`: the words
   * after the unit for a screen reader only (`STATEMENTS_WHOSE_DE`).
   */
  | { kind: 'count'; count: number; one?: string; many?: string; whose?: string }
  | { kind: 'unpublished' }
  | { kind: 'unavailable' }
  /**
   * The fourth, and the only one that draws an EMPTY zone (09.11.2026): the
   * Stellungnahmen exist and Parliament publishes them — § 23b GOG-NR, on
   * the Vorlage or the Antrag a law without a Begutachtung came as — but
   * this list does not ask for them. Neither `unpublished` (they
   * are published) nor `unavailable` (nothing failed) would be true, and a
   * cell that says nothing claims nothing.
   */
  | { kind: 'unasked' }
  /**
   * A 0 from a period before the source recorded the count at all
   * (12.12.2026; an Anliegen's Stellungnahmen before
   * `ANLIEGEN_COUNT_FIRST_GP`): „nicht verzeichnet", never 0, which would
   * say that nobody wrote. Neither `unpublished` (the kind has the count,
   * the period lacks it) nor `unavailable` (nothing failed).
   */
  | { kind: 'unrecorded' }
  /**
   * No Stellungnahme was possible (13.12.2026; a Volksbegehren before
   * 01.08.2021, `AnliegenRow.predatesFiling`): a fact of the procedure, not
   * a gap, drawn as `SecondCount`'s `impossible` is, an en dash under the
   * column and „nicht möglich" in words.
   */
  | { kind: 'impossible' }

/**
 * A second count column, before the Stellungnahmen — the one the Anliegen
 * lists need for their Unterstützungen (15.11.2026). Absent on every draft
 * row, and `EntryList` draws the column only where it is given a heading.
 * The unit words come with the value, because this file does not know what
 * is counted. `impossible` is not a missing value but a fact of the kind (a
 * Volksbegehren takes no Unterstützung in the Nationalrat): an en dash,
 * never 0.
 */
export interface SecondCount {
  /** `unrecorded`: a 0 from a period before the source recorded the count, as `Participation`'s. */
  value: { kind: 'count'; count: number } | { kind: 'unavailable' } | { kind: 'impossible' } | { kind: 'unrecorded' }
  /** The unit word for one and for many, said on the card and to a screen reader. */
  one: string
  many: string
}

/**
 * Zone 4 — where the Verfahren stands, in two lines: line 1 the state,
 * line 2 what pins it down.
 *
 * `tone` is the deadline tone system and applies to line 1 only while a
 * window is open; every closed state is `inactive` and renders as calm text
 * — no pill, no dot, no wash. That is the change that lets a three-day
 * countdown win a screenful back from thirty yellow chips.
 */
export interface EntryState {
  /** The state itself, e.g. „Noch 3 Tage", „Kundgemacht". */
  label: string
  /** What pins it down: a date or a citation. Null → line 1 stands alone. */
  detail: string | null
  /** The day of the citation in `detail`, „24.07.2025", on a line of its own
   *  under it, without a dot (maintainer, 18.12.2026): a Kundmachung's issue
   *  day. Absent where the state is dated by `detail` itself or no day was read. */
  day?: string | null
  tone: DeadlineTone
  /** Something can still be filed — the one condition that may be loud. */
  actionable: boolean
}

/** The four zones, for one entry of any kind. */
export interface EntryView {
  /** Stable key for `v-for`. */
  key: string
  /** Internal route, or null when the monitor has no page for this entry. */
  to: string | null
  /** Used only when `to` is null: the parlament.gv.at page instead. */
  href: string | null
  title: string
  /** Long form for `title=`, when upstream has one. */
  titleFull: string | null
  /** Zone 2, token 1: „Ministerialentwurf 132/ME", „Verordnungsentwurf". */
  kindLabel: string
  citation: string | null
  /** The Ressort the entry is filed under — the lead, where there are two. */
  ministry: { code: string; name: string } | null
  /**
   * The further ressorts of a jointly issued Entwurf, in the fold's order
   * (`server/utils/parliament/draftList.ts`). Empty everywhere else, and
   * always empty where `ministry` is null: a second Ressort without a first
   * is not a state the data has.
   */
  coMinistries: { code: string; name: string }[]
  /**
   * Zone 2, where a draft names its Ministerium: who brought a motion in,
   * by the act („eingebracht von NEOS, ÖVP und SPÖ", „eingebracht vom
   * Verfassungsausschuss"; 17.12.2026, `shared/utils/draftList/movers.ts`). Only on an
   * Initiativantrag's and an open committee's motion's row; absent or null
   * everywhere else, and on an Antrag whose Klubs could not be read (the
   * list says so once, `antragMoversGapDe`).
   */
  movers?: string | null
  /**
   * Zone 2, last tokens — the debate names, each quoted, ink, in the order
   * of `draftAliases.ts`. Empty on every row without one.
   */
  aliases: readonly string[]
  /**
   * Zone 2, after the Ressorts — the topics Parliament assigned a
   * Ministerialentwurf („Bildung"), in its order, printed as one token
   * joined by commas (03.12.2026,
   * `DraftSummary.topics`); since 15.12.2026 also on an open Vorlage's and
   * an Initiativantrag's row (list 101's `THEMEN`). Empty on every other
   * kind of row, and on a row untagged or whose topics are unknown: the row
   * says nothing then.
   */
  topics: readonly string[]
  /**
   * A procedural fact that belongs to the identity, e.g. „ohne Begutachtung"
   * — or, on an open federal Entwurf, its Frist's level: „Kurze Frist: 2
   * Wochen", „Frist 4 Wochen", „Volle Frist: 6 Wochen" (`openFristNote`).
   */
  note: string | null
  /**
   * What the draft does with EU law, in the fact's own lead words — „Setzt
   * EU-Recht um", „Begleitet EU-Verordnungen", „Begleitet eine
   * EU-Richtlinie" (`euLeadOf`). Null where
   * the row carries no marker, and where the list did not consult the EU
   * map at all (`eu` absent): that is no „kein EU-Bezug", and the row then
   * says nothing.
   */
  eu: string | null
  /**
   * The „Neu" chip's text, null for no chip: „Neu: <Station>" for the
   * station the row reached this week, from „Neu: Begutachtung" to „Neu:
   * Bundesgesetzblatt" (`stationNewLabel`).
   */
  newLabel: string | null
  participation: Participation
  /**
   * A line under zone 2, on an Initiativantrag's or a committee's motion's
   * row only: what became of its text after it was moved, in the
   * comparison's words („Änderungsanweisungen seit der Einbringung: 3 → 123, 121 neu",
   * `afterMovingLineDe`, 18.12.2026, short since 22.12.2026). Absent or null on every other row and
   * where no comparison was counted.
   */
  afterMoving?: string | null
  /**
   * A group's heading drawn before this row (`withStatementGroups`): where
   * the list orders by „Meiste Stellungnahmen", the row a group starts at.
   */
  groupStart?: string
  /** The column before the Stellungnahmen, where the list has one (`SecondCount`). */
  secondCount?: SecondCount
  state: EntryState
}

/** What a list draws: an entry, or a row with neither Stand nor count (`viewOfAccountExample`), which has no right-hand columns. */
export type EntryRow = Omit<EntryView, 'state'> & { state: EntryState | null }

/* ------------------------------------------------------------------ *
 * Zone 4, one wording per fact
 * ------------------------------------------------------------------ */

/**
 * The weekday appears on a future date only.
 *
 * One plans around a Frist — that is what „bis Fr., 16.10.2026" is for. A
 * past date is looked up, not planned around, and the weekday beside it is
 * then ballast in a column a hundred rows long.
 */
function openState(deadline: string | null, active: boolean): EntryState {
  return {
    label: fristLabel(deadline, active),
    detail: deadline ? `bis ${formatDateWeekdayDe(deadline)}` : null,
    tone: deadlineTone(deadline, active),
    actionable: true,
  }
}

/**
 * Zone 2's Frist token: the level of an OPEN window against the Regelfall
 * (`fristLevelDe`), all three levels since 29.11.2026 (maintainer's
 * decision): plain text like every token of the line, the short one too,
 * and no colour, which stays with the urgency in the Stand box. The middle
 * level stands on most open rows; that is the finding, not noise
 * (`docs/decisions/framing.md`). In the identity line and not in the
 * Stand box: the box answers „how much time is left", this answers „how
 * long was the window", and a third line in the box made that one row
 * taller than every other (30.09.2026). Closed entries carry none — on the
 * archive it would stand on every row and say nothing a reader filters for;
 * the detail page says it there.
 */
function openFristNote(start: string | null, deadline: string | null, active: boolean): string | null {
  return active ? fristLevelDe(start, deadline) : null
}

/**
 * The open window without a Frist: the Regierungsvorlage in the Nationalrat.
 *
 * „Stellungnahme möglich", not „Zweite Runde". Both are true, but only one
 * of them is what somebody can do today — and „zweite" would be plainly
 * wrong on a Vorlage without a Begutachtung, where there was no first round.
 * „Zweite Runde" stays the vocabulary of the heading and the filter, where it
 * names a SET rather than the state of one row.
 *
 * Tone `neutral`: without a Frist there is nothing that could become urgent.
 */
/* „zum Antrag seit …" for a motion (16.11.2026): a committee's or the
 * Bundesrat's motion is no Vorlage, and its row said „zur Vorlage". */
function openVorlageState(date: string | null, motion = false): EntryState {
  return {
    label: 'Stellungnahme möglich',
    detail: date ? `${motion ? 'zum Antrag' : 'zur Vorlage'} seit ${formatDateDe(date)}` : null,
    tone: 'neutral',
    actionable: true,
  }
}

/** Frist over, and behind it nothing is known or nothing is possible. */
function endedState(deadline: string | null, label: string): EntryState {
  return {
    label,
    detail: deadline ? fristEndedDe(deadline) : null,
    tone: 'inactive',
    actionable: false,
  }
}

/**
 * „Kundgemacht" over the gazette's citation and, where its issue day was
 * read, the day on a line of its own under it, without a dot (maintainer,
 * 18.12.2026): „BGBl. I Nr. 41/2025", „24.07.2025". Every row
 * that reached a gazette, the Bund's and the Länder's, drafts and laws,
 * as the draft's rail names it. The citation is what one cites, the day
 * what the newest laws are ordered by; a day not read leaves the citation
 * alone, which already proves the Kundmachung.
 */
function promulgatedState(citation: string, day: string | null | undefined): EntryState {
  return { label: 'Kundgemacht', detail: citation, day: issueDayDe(day), tone: 'inactive', actionable: false }
}

/** A Kundmachung's issue day as a row prints it, null where none was read. */
function issueDayDe(day: string | null | undefined): string | null {
  return day ? formatDateDe(day) : null
}

/**
 * What became of a Ministerialentwurf — from the stage record (`DraftChain`)
 * or from the end of the chain (`ClosedOutcome`), which say the same thing in
 * two types.
 *
 * On a station that was reached, line 2 carries the Fundstelle and not the
 * Fristende: „594 d.B." and „BGBl. I Nr. 69/2026" are what the statement can
 * be looked up by, and two facts in one slot would be the conflation this
 * module dissolves. On „bisher keine Regierungsvorlage" there is no
 * Fundstelle — the Fristende stands there, because the time elapsed IS the
 * statement.
 *
 * „Bisher" survives every shortening: it is the word that makes „keine
 * Regierungsvorlage" a state and not a verdict (framing rule).
 * Nothing is abbreviated here any more — the column may wrap since the pill
 * went, and the old short forms („Bisher keine Vorlage", „Im Parlament") were
 * owed to its `whitespace-nowrap` alone.
 */
function outcomeState(
  o: { rvCitation: string | null; bgblNumber: string | null; bgblDate?: string | null; namedInRvCitation?: string },
  deadline: string | null,
): EntryState {
  if (o.bgblNumber) return promulgatedState(bgblShort(o.bgblNumber), o.bgblDate)
  if (o.rvCitation) {
    return {
      label: 'Regierungsvorlage liegt vor',
      detail: o.rvCitation,
      tone: 'inactive',
      actionable: false,
    }
  }
  /* No Vorlage of its own, and the Erläuterungen of another draft's Vorlage
   * name its title (`NamedInRv`, 14.11.2026): the Vorlage is a Fundstelle
   * of a kind, but the label carries it — „genannt" without the citation
   * would not say where — and line 2 keeps the Fristende, as on „bisher
   * keine": the draft's own clock is still what the row dates. */
  if (o.namedInRvCitation) return endedState(deadline, namedInRvShortDe(o.namedInRvCitation))
  return endedState(deadline, 'Bisher keine Regierungsvorlage')
}

/**
 * The open window at the Bundesrat (03.10.2026): the Nationalrat has
 * decided, the form is still open — it is until the end of the
 * parliamentary procedure. The parallel of „zur Vorlage seit …",
 * dated by the step the text is at: its arrival in the Bundesrat, or failing
 * that the Nationalrat's Beschluss.
 */
function bundesratWindowState(chain: DraftChain): EntryState {
  return {
    label: 'Stellungnahme möglich',
    detail: chain.bundesratArrivedAt
      ? `im Bundesrat seit ${formatDateDe(chain.bundesratArrivedAt)}`
      : chain.decidedAt
        ? `Nationalrat hat beschlossen am ${formatDateDe(chain.decidedAt)}`
        : null,
    tone: 'neutral',
    actionable: true,
  }
}

/** The chain's state, including the one case where it is still actionable. */
function chainState(chain: DraftChain, deadline: string | null, today: string): EntryState {
  if (chain.filingOpen) {
    return chain.station === 'parlament' ? bundesratWindowState(chain) : openVorlageState(chain.rvDate)
  }
  /* Decided and not promulgated — Parliament's
   * stage or the calendar past every measured Kundmachung, by the one rule
   * the spine reads too (`promulgationState`). Dated, never explained: the
   * cause belongs to the detail page, and only where Parliament gives one.
   * A successor that reached the Bundesgesetzblatt is not this case — that
   * chain stands at `bgbl`, with the Antrag in zone 2. */
  /* The Bundesrat's Einspruch, while the Nationalrat has not decided on it
   * (14.11.2026): the event, dated by the Bundesrat's sitting — the
   * headline of the page in the row's words, never „beschlossen, nicht
   * kundgemacht", which no Kundmachung was due for. */
  const objection = chain.bundesratObjection
  if (chain.station === 'parlament' && objection && !chain.bgblNumber && objectionUnresolved(objection)) {
    return {
      label: objection.outcome === 'lapsed' ? 'Einspruch des Bundesrates – GP beendet' : 'Einspruch des Bundesrates',
      detail: objection.date ? formatDateDe(objection.date) : chain.rvCitation,
      tone: 'inactive',
      actionable: false,
    }
  }
  if (chain.station === 'parlament' && promulgationState(chain, today)) {
    const date = chain.notPromulgated?.date ?? finalDecisionOf(chain)
    return {
      label: 'Beschlossen, nicht kundgemacht',
      detail: date ? formatDateDe(date) : null,
      tone: 'inactive',
      actionable: false,
    }
  }
  /* Decided, and line 2 is a DATE here, not a Fundstelle (03.10.2026): the
   * Beschluss has no Fundstelle on the row — its BNR number is not in the
   * chain — and the day it fell is what pins it down. Without a readable
   * Beschluss stage (a recommitted Vorlage, an older record) the station
   * keeps its old words and the Vorlage's citation. */
  if (chain.station === 'parlament' && chain.decidedAt) {
    return { label: 'Im Nationalrat beschlossen', detail: formatDateDe(chain.decidedAt), tone: 'inactive', actionable: false }
  }
  if (chain.station === 'parlament') {
    return { label: 'Im Parlament behandelt', detail: chain.rvCitation, tone: 'inactive', actionable: false }
  }
  /* A Vorlage the house never decided, in a period that is over, does not
   * „liegen vor" any more. The words are the detail page's
   * (`procedureStatusDe`: „Ohne Beschluss – Gesetzgebungsperiode beendet"),
   * shortened the way the spine shortens them. Measured 30.09.2026: 1 row in
   * GP XXVII, 3 in XXV, 8 in XXIV — every one of them said „liegt vor"
   * about a Vorlage of a closed period. */
  if (chain.station === 'rv' && chain.rvGpEnded) {
    return { label: 'Ohne Beschluss – GP beendet', detail: chain.rvCitation, tone: 'inactive', actionable: false }
  }
  return outcomeState(chain, deadline)
}

/* ------------------------------------------------------------------ *
 * The „Neu" mark
 * ------------------------------------------------------------------ */

/**
 * „Neu: <Station>" when a row's CURRENT station was reached inside the
 * window (`isWithinNewWindow`), else null — the one function every label
 * comes from.
 *
 * WHY EVERY STATION (03.10.2026): the weekly reader's question is not only
 * which Begutachtung began, but which Vorlage arrived and what became law
 * this week. A win on the list has to be as visible as a shelving (framing
 * rule), and a Kundmachung this week is one.
 *
 * ONE RULE, NO EXCEPTION: the chip names the station reached, the kind label
 * in zone 2 names the document. So the Begutachtung says „Neu: Begutachtung"
 * too, and a Vorlage row reads „Regierungsvorlage 625 d.B. · Neu:
 * Regierungsvorlage" — the repetition is the accepted price of a chip that
 * never means something different from one row to the next. A bare „Neu"
 * stood on the Begutachtung and the open Vorlage until the same day.
 *
 * The chip only ever names the current station: a draft whose Vorlage
 * arrived on Monday and was promulgated on Friday says „Neu:
 * Bundesgesetzblatt", not both. The words are the tabs' of the row's own
 * level (`draftStationLabel`), so the chip and the tab that filters for it
 * say the same thing: a row knows its source, so it names the house and
 * the Gazette it is, „Landtag" and „Landesgesetzblatt" on a Land's row.
 */
function stationNewLabel(station: DraftStation | null, date: string | null | undefined, level: StationLevel = 'bund'): string | null {
  if (!station || !isWithinNewWindow(date)) return null
  return `Neu: ${draftStationLabel(station, level)}`
}

/**
 * The Begutachtung's own event, its start — marked only while the window
 * runs (`isNewArrival`): „neu" on a closed Verfahren would mark the one
 * thing nobody can act on any more.
 */
function begutachtungNewLabel(startedAt: string | null | undefined, active: boolean): string | null {
  return isNewArrival(startedAt, active) ? stationNewLabel('begutachtung', startedAt) : null
}

/** What the homepage's outcome rows say about a draft — `ClosedOutcome`'s own half. */
type OutcomeFacts = Pick<ClosedOutcome, 'rvCitation' | 'bgblNumber' | 'rvDate' | 'bgblDate' | 'namedInRvCitation'>

/**
 * The mark on a Ministerialentwurf row, from the same three sources its
 * state is read from: the running Frist, the homepage's outcome, the chain.
 * An outcome without dates — the ranked section reads none — carries no
 * mark, which is what absent means there: not read.
 */
function draftNewLabel(draft: DraftSummary, outcome?: OutcomeFacts | null): string | null {
  if (draft.active) return begutachtungNewLabel(draft.arrivedAt, true)
  if (outcome) {
    if (outcome.bgblNumber) return stationNewLabel('bgbl', outcome.bgblDate)
    return outcome.rvCitation ? stationNewLabel('rv', outcome.rvDate) : null
  }
  return draft.chain ? stationNewLabel(draft.chain.station, chainStationDate(draft.chain)) : null
}

/* ------------------------------------------------------------------ *
 * The three adapters
 * ------------------------------------------------------------------ */

/**
 * Ministerialentwurf — with or without a station that was read.
 *
 * `outcome` is the homepage's route: there the rows come from
 * `/api/dashboard` and their outcome from a second, more expensive endpoint
 * that is allowed to be missing. Missing on a closed row, the column says
 * „Begutachtung abgeschlossen" — the last state we can EVIDENCE — and not
 * „bisher keine Regierungsvorlage", which would be a claim we never checked.
 */
export function viewOfDraft(
  draft: DraftSummary,
  outcome?: OutcomeFacts | null,
): EntryView {
  const state = draft.active
    ? openState(draft.deadline, true)
    : outcome
      ? outcomeState(outcome, draft.deadline)
      : draft.chain
        ? chainState(draft.chain, draft.deadline, todayIso())
        : endedState(draft.deadline, 'Begutachtung abgeschlossen')
  /* The list's option „Gesetzesentwürfe, als Initiativantrag eingebracht"
   * holds exactly the rows this names (`antragRouteCitation`); the search
   * reads the same token (`draftHaystack`). */
  const route = motionRouteNoteDe(draft)

  return {
    key: `me-${draft.gp}-${draft.inr}`,
    to: rowPathOf(meRow(draft)),
    href: null,
    title: draft.title,
    titleFull: draft.title,
    kindLabel: 'Ministerialentwurf',
    citation: draft.citation,
    ministry: { code: draft.ministryCode, name: draft.ministryName },
    coMinistries: draft.coMinistries,
    /* All of them, not the first (12.11.2026): the search reads every alias
     * (`draftHaystack`), and a row must show what found it — „Staatstrojaner"
     * found 8/ME while the row printed only „Bundestrojaner". */
    aliases: aliasesFor(draft.gp, draft.inr),
    /* Parliament's topics (03.12.2026), each a token after the Ressorts; none
     * where the draft is untagged or its topics unknown — the row claims
     * nothing then, and the list's sentences under a topic count them. */
    topics: draft.topics ?? [],
    /* The Antrag route is named in zone 2, because zone 4 then reads like
     * the Vorlage route („Kundgemacht") and the station is OUR inference —
     * matched by wording, not read off a pointer (`motionPath.ts`). A
     * procedural fact beside the citation, like „ohne Begutachtung". */
    // The Frist's level from its start (`draftFristStart`, 28.11.2026), as on
    // the draft's own page; the „Neu" mark above keeps Einlangen.
    note: route ?? openFristNote(draftFristStart(draft), draft.deadline, draft.active),
    eu: euLeadOf(draft.eu),
    newLabel: draftNewLabel(draft, outcome),
    participation: { kind: 'count', count: draft.statementCount, whose: STATEMENTS_WHOSE_DE.begutachtung },
    state,
  }
}

/**
 * Verordnungsentwurf and the other records without a Gegenstand at
 * Parliament.
 *
 * Two absences, both permanent and both named here instead of left empty:
 *
 *  - **Zone 3 says „ans Ministerium"**, never a number. Until 18.09.2026 the
 *    row said „Stellungnahmen nicht veröffentlicht", which reads beside a
 *    running Frist as „noch nicht" — as if what will never appear were yet to
 *    come. „ans Ministerium" is habitually true instead, the same in both
 *    states, tells a submitter where her Stellungnahme goes, and contains NO
 *    digit: the eye scanning the number column skips the row, which is
 *    exactly right — it does not take part in that comparison.
 *  - **Zone 4 ends with the Begutachtung.** Without a Gegenstand at
 *    Parliament there is no Regierungsvorlage, and „Begutachtung
 *    abgeschlossen" is the TRUE terminus here, not a missing one. It reads
 *    the same on ~200 rows of the corpus, which on its own would be
 *    decoration; but in the list those rows stand between drafts that say
 *    something else, and the empty cell would be the one variant read as a
 *    defect.
 */
export function viewOfRis(c: RisConsultation): EntryView {
  return {
    key: `ris-${c.id}`,
    to: rowPathOf(risRow(c)),
    href: null,
    title: c.title,
    titleFull: c.longTitle ?? c.title,
    kindLabel: RIS_KIND_LABEL[c.kind],
    citation: null,
    ministry: c.ministryCode ? { code: c.ministryCode, name: c.ministryName ?? c.ministryCode } : null,
    // One record, one Stelle: RIS has no joint Begutachtung.
    coMinistries: [],
    aliases: [],
    topics: [],
    note: openFristNote(c.startedAt, c.deadline, c.active),
    eu: euLeadOf(c.eu),
    // Its two events: the Begutachtung, and — the one later station such a
    // record can reach — the Kundmachung, dated by RIS's Ausgabedatum.
    newLabel: c.active
      ? begutachtungNewLabel(c.startedAt, true)
      : c.outcome?.state === 'kundgemacht' && c.outcome.nummer
        ? stationNewLabel('bgbl', c.outcome.datum)
        : null,
    participation: { kind: 'unpublished' },
    /**
     * Zone 4 no longer necessarily ends with the Begutachtung.
     *
     * Until 19.09.2026 every closed row said „Begutachtung abgeschlossen",
     * on the reasoning that without a Gegenstand at Parliament that is the
     * true terminus. True, as long as nobody read the Bundesgesetzblatt. The
     * Kundmachung exists now, so the same rule
     * holds for these rows as for the Ministerialentwürfe beside them:
     * station reached on top, Fundstelle beneath.
     *
     * ONLY an evidenced outcome moves here. `ausstehend` and `keine` stay
     * „Begutachtung abgeschlossen": a column writing „bisher nicht
     * kundgemacht" over two thirds of the corpus would be an accusation in
     * series — and at a 84,2 % hit rate a wrong one in every twelfth case.
     * What we did NOT find is said by the detail page in a whole sentence,
     * not by the column in two words.
     */
    state: c.active
      ? openState(c.deadline, true)
      : c.outcome?.state === 'kundgemacht' && c.outcome.nummer
        ? promulgatedState(c.outcome.nummer, c.outcome.datum)
        : endedState(c.deadline, 'Begutachtung abgeschlossen'),
  }
}

/**
 * A Regierungsvorlage that never had a Begutachtung.
 *
 * No Ressort in the data, and no Frist by nature — the window closes with the
 * vote. The missing Frist is therefore not a hole but a different state, and
 * zone 4 states it: „Stellungnahme möglich" above the date of the Einlangen.
 *
 * Two targets, as before: a Vorlage out of a Begutachtung points at our own
 * page, one without has none here and points at Parliament — named as a fact
 * of the procedure, never as an accusation (framing rule).
 *
 * The note hangs on the evidence, NOT on the target: „ohne Begutachtung"
 * appears only on `none`, i.e. when the cross-check against list 81 also
 * found no preceding draft. On `unknown` — no pointer, but a plausible draft
 * — the row links outwards just the same and says nothing about it. Until
 * 18.09.2026 both were one row and the missing pointer alone carried the
 * sentence (`OpenVorlage` in `shared/types/dashboard.ts`).
 */
/**
 * A Vorlage's title and the item zone 2 names (kind word and citation):
 * what every row of a Vorlage says about it, in the list (`viewOfVorlage`)
 * and behind `/zahlen`'s figures (`app/utils/accountExampleRow.ts`,
 * 06.12.2026), as `lawRowIdentity` for a law. A motion of the Bundesrat by
 * who moved it (`itemCopyDe`, 14.11.2026). A Vorlage carries no EU fact in
 * a row; its draft's page has one. Target, ministries, note, count and
 * Stand stay each caller's.
 */
export function vorlageRowIdentity(v: Pick<OpenVorlage, 'title' | 'citation' | 'kind' | 'variant'>): Pick<EntryView, 'title' | 'titleFull' | 'kindLabel' | 'citation' | 'aliases' | 'topics' | 'eu'> {
  return {
    title: v.title,
    titleFull: v.title,
    kindLabel: itemCopyDe({ itemKind: v.kind, variant: v.variant ?? null }).word,
    citation: v.citation,
    aliases: [],
    topics: [],
    eu: null,
  }
}

export function viewOfVorlage(v: OpenVorlage): EntryView {
  const c = v.consultation
  // A Vorlage without a draft page has a page of its own since 10.11.2026
  // (`itemPath`) — whatever the evidence
  // says about a Begutachtung, which stays the note's business below.
  const own = c.kind === 'draft' ? null : vorlageOfParliamentUrl(v.parliamentUrl)
  // A committee's motion and a motion of the Bundesrat (14.11.2026) are
  // named and linked as what they are.
  const kind = v.kind
  const identity = vorlageRowIdentity(v)
  const word = identity.kindLabel
  return {
    key: `rv-${v.citation}`,
    to: rowPathOf(vorlageRow(v)),
    href: c.kind === 'draft' || own ? null : v.parliamentUrl,
    ...identity,
    ministry: null,
    coMinistries: [],
    // A committee's motion names its committee (17.12.2026), never a Klub.
    movers: committeeMoverDe(v),
    note: c.kind === 'none' ? 'ohne Begutachtung' : c.kind === 'committee' ? 'Ausschussbegutachtung' : null,
    // „Neu: Regierungsvorlage" although zone 2 already says
    // „Regierungsvorlage": the chip names the station, the kind label the
    // document, and the rule has no exception (`stationNewLabel`).
    newLabel: kind !== 'regierungsvorlage'
      ? (isWithinNewWindow(v.date || null) ? `Neu: ${word}` : null)
      : stationNewLabel('rv', v.date || null),
    topics: v.topics ?? [],
    participation:
      v.statementCount === null ? { kind: 'unavailable' } : { kind: 'count', count: v.statementCount, whose: STATEMENTS_WHOSE_DE.nationalrat },
    state: openVorlageState(v.date || null, kind !== 'regierungsvorlage'),
  }
}

/**
 * A Regierungsvorlage or a treaty's Vorlage the full text found that no
 * other row of the list stands for (10.12.2026, `SearchVorlage`): not a
 * draft's, not a law row's. Zone 2 names it by list 101; nothing about a
 * Begutachtung (the search checked none) and no count (`unasked`). Zone 4
 * the weakest state the list carries, its arrival: „Im Nationalrat
 * eingelangt" with its day; „Stellungnahme möglich" where its own record
 * says so, as the open Vorlage's row does. Its page is the item's. The key is an open
 * Vorlage's (`rv-<citation>`), so the hit adds its evidence to that row
 * where the list shows it.
 */
export function viewOfSearchVorlage(v: SearchVorlage): EntryView {
  return {
    key: searchVorlageKey(v),
    to: itemPath(v.gp, v.itemKind, v.inr),
    href: null,
    title: v.title,
    titleFull: v.title,
    kindLabel: itemCopyDe({ itemKind: v.itemKind }).word,
    citation: v.citation,
    ministry: null,
    coMinistries: [],
    aliases: [],
    topics: [],
    note: null,
    eu: null,
    newLabel: null,
    participation: { kind: 'unasked' },
    // Open by its own record: the state an open Vorlage's row says
    // (`openVorlageState`), so the hit reads as that row would.
    state: v.open === true
      ? openVorlageState(v.date)
      : { label: 'Im Nationalrat eingelangt', detail: v.date ? formatDateDe(v.date) : null, tone: 'inactive', actionable: false },
  }
}

/** The state of a row whose draft has further laws and no station of its own to name them at. */
function withFurtherLaws(state: EntryState, c: LandConsultation): EntryState {
  const further = furtherLawsDe(c)
  return further ? { ...state, detail: [state.detail, further].filter(Boolean).join('; ') } : state
}

/**
 * A Land's draft (22.10.2026). The Land stands where a Bund row names its
 * Ressort: who put it out.
 */
export function viewOfLand(c: LandConsultation): EntryView {
  const name = LAND_NAME[c.land]
  return {
    key: `land-${c.id}`,
    // The monitor's page since the register is read (22.10.2026): it lives
    // on after the Frist, so a shared row does not die with it.
    to: rowPathOf(landRow(c)),
    href: null,
    title: landShortTitle(c.title) ?? c.title,
    titleFull: c.title,
    kindLabel: RIS_KIND_LABEL[c.kind],
    citation: null,
    ministry: { code: name, name: landPublisherDe(c) },
    coMinistries: [],
    aliases: [],
    topics: [],
    // No Frist level: all three are measured against the Bund's Regelfall,
    // which binds no Land (`fristClassOf`).
    note: null,
    eu: euLeadOf(c.eu),
    // A station the Land recorded this week, else a Begutachtung that began this week.
    newLabel: c.stage && c.stage !== 'unknown'
      ? stationNewLabel(c.stage.station, c.stage.date, 'land')
      : begutachtungNewLabel(c.startedAt, c.active),
    // Filed with the Land, counted by nobody — the RIS rows' state.
    participation: { kind: 'unpublished' },
    /* Closed: the station the Land's record shows (OÖ), in its words —
     * „Im Landtag beschlossen · einstimmig"; else when the Frist ended where
     * the Land kept it; else, where it kept only the start (Salzburg's
     * register), when it began — never an invented end. */
    state: c.active
      ? openState(c.deadline, true)
      : c.fristUnknown && !(c.stage && c.stage !== 'unknown')
        // No Frist known: neither „Noch n Tage" nor „abgeschlossen". Tirol's
        // Verordnungen date from the register; Steiermark's from the day the
        // Begutachtung began, as their page says.
        ? { label: 'Frist unbekannt', detail: c.startedAt ? `${c.fristUnknown === 'outOfScope' ? 'in Begutachtung gegangen' : 'veröffentlicht'} am ${formatDateDe(c.startedAt)}` : null, tone: 'neutral', actionable: false }
        : c.stage && c.stage !== 'unknown'
          // The Land's own words for the step; at the gazette its day after the citation.
          ? { label: c.stage.label, detail: stageDetailDe(c), day: c.stage.station === 'bgbl' && !c.furtherLaws?.length ? issueDayDe(c.stage.date) : null, tone: 'inactive', actionable: false }
          // Nobody can say how far it came, by whose gap (`stageGap`): not „nothing came after".
          : c.stage === 'unknown' || c.lgblSearch === 'nicht-abrufbar'
            ? withFurtherLaws({ label: 'Begutachtung abgeschlossen', detail: gapLabelDe('weiterer Weg', c.stage === 'unknown' ? landStageGapKind(c.stageGap) : 'unavailable'), tone: 'inactive', actionable: false }, c)
            : c.deadline || !c.startedAt
              ? withFurtherLaws(endedState(c.deadline, 'Begutachtung abgeschlossen'), c)
              : { label: 'Begutachtung abgeschlossen', detail: `begonnen am ${formatDateDe(c.startedAt)}`, tone: 'inactive', actionable: false },
  }
}

/**
 * A federal law's title, the item it came to the Nationalrat as (zone 2's
 * kind and citation) and the target, our page of that item: what every row
 * of a law says about it, in the list (`viewOfLaw`) and behind `/zahlen`'s
 * figures (`app/utils/lawRowView.ts`, 06.12.2026), so a law looks there as
 * it looks in the list. The facts and the Stand stay each caller's.
 */
export function lawRowIdentity(law: {
  title: string
  item: Pick<LawWithoutBegutachtung['item'], 'kind' | 'variant' | 'gp' | 'inr' | 'citation'>
}): Pick<EntryView, 'to' | 'href' | 'title' | 'titleFull' | 'kindLabel' | 'citation' | 'ministry' | 'coMinistries' | 'aliases' | 'topics' | 'eu'> {
  const itemKind = itemKindOfLawItem(law.item.kind)
  return {
    // Our page of the item since 10.11.2026.
    to: federalLawPath(law.item),
    href: null,
    title: law.title,
    titleFull: law.title,
    kindLabel: itemCopyDe({ itemKind, variant: law.item.variant }).word,
    citation: law.item.citation,
    ministry: null,
    coMinistries: [],
    aliases: [],
    topics: [],
    eu: null,
  }
}

/** The note of a federal law's row, by its class: the words `/zahlen` uses
 *  for it (`LAW_ROUTE_DE`), „nicht feststellbar" with its subject, since a
 *  row has no heading to lend it one (10.12.2026). */
const LAW_NOTE_DE: Record<FederalLaw['consultation'], string> = {
  none: LAW_ROUTE_DE.none,
  committee: LAW_ROUTE_DE.committee,
  exempt: LAW_ROUTE_DE.exempt,
  unknown: `Begutachtung ${LAW_ROUTE_DE.unknown}`,
}

/**
 * A federal law that reached the Bundesgesetzblatt without a Begutachtung
 * — a row under the chip „Ohne Begutachtung" and under „Alle Arten" — or
 * another law of the period no draft's row holds (10.12.2026,
 * `FederalLawsOfPeriod.others`): budget procedure or „nicht
 * feststellbar", a row under „Alle Arten" only, its note the class.
 *
 * Zone 2 names the item the law came to the Nationalrat as — „Regierungs-
 * vorlage 253 d.B." or „Initiativantrag 408/A" — and the procedural fact
 * beside it, as on an open Vorlage without a draft: „ohne Begutachtung". No
 * Ressort: the data carries none, and a row of this kind is no entry in a
 * ranking by ministry. The target is Parliament's page of the item: the
 * monitor has no page for it.
 *
 * Zone 4 states it the way a Ministerialentwurf at the station
 * Bundesgesetzblatt does (`outcomeState`): „Kundgemacht" over the
 * Fundstelle, and the „Neu" chip by the same rule, dated by the Kundmachung.
 * Zone 3 stays empty (`unasked`).
 */
export function viewOfLaw(law: FederalLaw): EntryView {
  return {
    key: federalLawRowKey(law),
    ...lawRowIdentity(law),
    // Who moved a committee's motion (18.12.2026), as the open motion's row says it.
    movers: lawMoversDe(law.item),
    // The row's class (10.11.2026): one note per row, never two.
    note: LAW_NOTE_DE[law.consultation],
    newLabel: stationNewLabel('bgbl', law.bgblDate),
    participation: { kind: 'unasked' },
    state: outcomeState({ rvCitation: null, bgblNumber: law.bgblNumber, bgblDate: law.bgblDate }, null),
  }
}

/**
 * A Land's law without a draft in its register — a row by
 * default, next to the Land's drafts.
 *
 * Zone 2: „Landesgesetz" and the Land, as a Land's draft names its Land;
 * the note only where the sources carry a fact — „ohne Begutachtung"
 * (Salzburg, `classifyLandLaw`), else „Initiativantrag" where RIS states
 * that route. Nothing about a Begutachtung otherwise, in either direction.
 * Zone 3 empty (`unasked`): a Land counts and publishes no Stellungnahmen to
 * its Landtag that the list could ask for. Zone 4 as the Bund's law:
 * „Kundgemacht" over the Fundstelle. The target is the law's own page.
 */
export function viewOfLandLaw(law: LandLaw, antrag?: LandAntrag | null): EntryView {
  const name = LAND_NAME[law.land]
  return {
    key: `law-${law.land}-${law.year}-${law.number}`,
    to: rowPathOf(lawRow(law, antrag)),
    href: null,
    title: landLawName(law),
    titleFull: law.title,
    kindLabel: law.typ,
    citation: null,
    ministry: { code: name, name: `Land ${name}` },
    coMinistries: [],
    aliases: [],
    topics: [],
    /* A law that came as a Landtag motion the monitor reads (19.12.2026,
     * `joinLandAntraege`) names it with its number and its Klubs, as the
     * Bund's law row names the Antrag it came as. */
    note: law.begutachtung.kind === 'none'
      ? 'ohne Begutachtung'
      : antrag ? `${LAND_ANTRAG_DE.one} ${antrag.number}` : law.route?.kind === 'antrag' ? 'Initiativantrag' : null,
    ...(antrag ? { movers: moversNoteDe(antrag.clubs ?? []) } : {}),
    eu: null,
    newLabel: stationNewLabel('bgbl', law.date, 'land'),
    participation: { kind: 'unasked' },
    state: promulgatedState(law.nr, law.date),
  }
}

/**
 * Zone 4 of an Initiativantrag, one label per state (14.11.2026,
 * `AntragState`) — Parliament's own words where it has them
 * („Zurückgezogen", „Miterledigt"), and the weakest state the evidence
 * carries where the record did not come: „in Behandlung", never
 * „Stellungnahme möglich" without the flag; „erledigt", never „abgelehnt"
 * without the record. „Kundgemacht" is the law row's (`outcomeState`).
 */
const ANTRAG_STATE_DE: Record<Exclude<AntragState, 'promulgated'>, string> = {
  open: 'Stellungnahme möglich',
  pending: 'Im Nationalrat in Behandlung',
  'pending-unverified': 'Im Nationalrat in Behandlung',
  rejected: 'Im Nationalrat abgelehnt',
  withdrawn: 'Zurückgezogen',
  merged: 'Miterledigt',
  decided: 'Im Nationalrat beschlossen',
  lapsed: 'Ohne Beschluss – Gesetzgebungsperiode beendet',
  ended: 'Im Nationalrat erledigt',
}

/**
 * An Initiativantrag (14.11.2026; a row of the default list since 18.12.2026, carrying the class of the law it became, `joinAntragLaws`). Zone 2
 * names it and nothing about a Begutachtung: no check exists for an Antrag
 * before its law, so no row says „ohne Begutachtung". Since 17.12.2026 it
 * names who brought it in, by the Klubs Parliament records for its movers
 * („eingebracht von NEOS, ÖVP und SPÖ", `antragMoversDe`; maintainer's
 * decision): a fact of the row, never a count. Zone 3 counts its Stellungnahmen
 * (15.12.2026, one read per period, `getAntragStatementCounts`); empty
 * (`unasked`) where the period holds too many to count in one read, as on
 * a law row, and the list says so once; `unavailable` where the read
 * failed. Its topics are list 101's (15.12.2026). Zone 4 is
 * loud only where its own flag said open (`actionable`); line 2 dates it by
 * its Einlangen, a promulgated one by the Fundstelle as every law row.
 */
export function viewOfAntrag(a: AntragRow, law?: FederalLaw | null): EntryView {
  const filed = a.date ? `eingebracht am ${formatDateDe(a.date)}` : null
  // A committee's motion (22.12.2026) is its own kind: its page, its word,
  // its committee as the mover (`antragMoversDe`).
  const word = ITEM_KIND_DE[a.kind].word
  return {
    key: antragRowKey(a),
    to: rowPathOf(antragRow(a, law)),
    href: null,
    title: a.title,
    titleFull: a.title,
    kindLabel: word,
    citation: a.citation,
    ministry: null,
    coMinistries: [],
    movers: antragMoversDe(a),
    afterMoving: afterMovingLineDe(a.afterMoving),
    aliases: [],
    topics: a.topics ?? [],
    /* The law it became, where the laws' answer classes it (18.12.2026,
     * `joinAntragLaws`): its class in the law row's words, so a row says
     * what the law row said before the Antrag stood for it. */
    note: law ? LAW_NOTE_DE[law.consultation] : null,
    eu: null,
    newLabel: a.state === 'promulgated' && a.bgbl
      ? stationNewLabel('bgbl', a.bgbl.date)
      : a.state === 'open' && isWithinNewWindow(a.date || null) ? `Neu: ${word}` : null,
    participation: antragParticipation(a),
    state: a.state === 'promulgated' && a.bgbl
      ? outcomeState({ rvCitation: null, bgblNumber: a.bgbl.number, bgblDate: a.bgbl.date }, null)
      : a.state === 'open'
        ? { label: ANTRAG_STATE_DE.open, detail: filed, tone: 'neutral', actionable: true }
        : a.state === 'merged'
          // „Mit 1637 d.B. miterledigt": the item it went with, as Parliament cites it.
          ? { label: mergedDe(a.mergedWith ?? null), detail: filed, tone: 'inactive', actionable: false }
          : { label: ANTRAG_STATE_DE[a.state === 'promulgated' ? 'decided' : a.state], detail: filed, tone: 'inactive', actionable: false },
  }
}

/** Zone 3 of an Antrag's row: its count, or why there is none. */
function antragParticipation(a: AntragRow): Participation {
  if (a.statementCount !== null) return { kind: 'count', count: a.statementCount, whose: STATEMENTS_WHOSE_DE.nationalrat }
  // A committee's motion's count is not asked (22.12.2026), as a period too large for one read: an empty cell, never a gap.
  return a.statementCountState === 'tooMany' || a.statementCountState === 'unasked' ? { kind: 'unasked' } : { kind: 'unavailable' }
}

/** A treaty's state as its row says it (14.11.2026) — „ausstehend" while
 *  the period runs, only a statement about the search after it (decision 5);
 *  never „nicht kundgemacht", never „Stellungnahme möglich". */
const TREATY_STATE_DE: Record<Exclude<TreatyState, 'promulgated'>, string> = {
  pending: 'Im Nationalrat in Behandlung',
  approved: 'Genehmigt – Kundmachung ausstehend',
  unlisted: 'Genehmigt – im RIS bisher nicht verzeichnet',
  lapsed: 'Ohne Beschluss – Gesetzgebungsperiode beendet',
}

/**
 * A treaty's Vorlage (14.11.2026; a row of the default list since 18.12.2026). Zone 2 names its
 * kind — „Vereinbarung nach Art. 15a B-VG" where list 101 says so —, zone 3
 * stays empty (`unasked`: Parliament takes no Stellungnahmen on it), zone 4
 * is never loud; a promulgated one carries its Fundstelle as every law row.
 */
export function viewOfTreaty(t: TreatyRow): EntryView {
  const arrived = t.date ? `eingelangt am ${formatDateDe(t.date)}` : null
  const kindLabel = itemCopyDe({ itemKind: 'staatsvertrag', treatyKind: t.treatyKind }).word
  return {
    key: `staatsvertrag-${t.gp}-${t.inr}`,
    to: rowPathOf(treatyRow(t)),
    href: null,
    title: t.title,
    titleFull: t.title,
    kindLabel,
    citation: t.citation,
    ministry: null,
    coMinistries: [],
    aliases: [],
    topics: [],
    note: null,
    eu: null,
    newLabel: t.state === 'promulgated' && t.bgbl ? stationNewLabel('bgbl', t.bgbl.date) : null,
    participation: { kind: 'unasked' },
    state: t.state === 'promulgated' && t.bgbl
      ? outcomeState({ rvCitation: null, bgblNumber: t.bgbl.number, bgblDate: t.bgbl.date }, null)
      : { label: TREATY_STATE_DE[t.state === 'promulgated' ? 'approved' : t.state], detail: arrived, tone: 'inactive', actionable: false },
  }
}

/**
 * A Landtag's Initiativantrag that carries a draft law (19.12.2026), a
 * row of the Länder lists where it is no law's row (`joinLandAntraege`).
 * Zone 2: „Initiativantrag" and the Landtag's own number, the Landtag
 * where a draft names its Land, and who brought it in by the Klubs the
 * register names („eingebracht von FPÖ", never a deputy, `legal.md`).
 * Zone 3 empty (`unasked`): a list of the Länder counts no Stellungnahmen.
 * Zone 4 never loud: no Landtag takes Stellungnahmen on a motion
 * (`landAntragStandsIn`); its state in the row grammar of the Bund's
 * Anträge (`landAntragStateDe`). The target is its page under the Land.
 */
export function viewOfLandAntrag(a: LandAntrag, join?: LandAntragJoin | null): EntryView {
  const name = LAND_NAME[a.land]
  const state = landAntragStateDe(a, join)
  return {
    key: landAntragRowKey(a, join),
    to: rowPathOf(landAntragRow(a, join)),
    href: null,
    title: a.title,
    titleFull: a.title,
    kindLabel: LAND_ANTRAG_DE.one,
    citation: a.number,
    ministry: { code: name, name: `Landtag ${name}` },
    coMinistries: [],
    movers: moversNoteDe(a.clubs ?? []),
    aliases: [],
    topics: [],
    note: null,
    eu: null,
    newLabel: a.state === 'open' && isWithinNewWindow(a.date || null)
      ? `Neu: ${LAND_ANTRAG_DE.one}`
      : a.state === 'promulgated' ? stationNewLabel('bgbl', a.stateDate || null, 'land') : null,
    participation: { kind: 'unasked' },
    state: { ...state, tone: 'inactive', actionable: false },
  }
}

export function viewOfRow(row: DraftListRow): EntryView {
  if (row.kind === 'me') return viewOfDraft(row.draft)
  if (row.kind === 'ris') return viewOfRis(row.item)
  if (row.kind === 'land') return viewOfLand(row.item)
  if (row.kind === 'law') return isLandLaw(row.law) ? viewOfLandLaw(row.law, row.antrag) : viewOfLaw(row.law)
  if (row.kind === 'landAntrag') return viewOfLandAntrag(row.antrag, row.join)
  if (row.kind === 'antrag') return viewOfAntrag(row.antrag, row.law)
  if (row.kind === 'treaty') return viewOfTreaty(row.treaty)
  return viewOfVorlage(row.vorlage)
}

/**
 * Full-text hits split by whether the list already carries their row — by
 * the same key the row has, so the two halves cannot drift apart
 * (`useFullTextSearch`) — or, since 10.12.2026, by the same page: a
 * Regierungsvorlage found in RIS leads to the page its law row leads to,
 * and where the laws' answer came too late for the server to name that row,
 * the hit is still that row, not a second one below. `listedKeyOf` names,
 * for each hit in the list, the key of the row that carries it, so its
 * Fundstelle lands on that row.
 *
 * `listed` is EVERY row matching the filters, never the cut on the page
 * (12.11.2026, since the list is cut under a query too): a hit whose row
 * waits behind „Weitere" is in the list, with its Fundstelle on its row,
 * and a second row for it below would read as a duplicate.
 */
export function splitByListed<T extends { view: { key: string; to?: string | null } }>(
  hits: readonly T[],
  listed: readonly { key: string; to?: string | null }[],
): { extra: T[]; inList: number; listedKeyOf: Map<T, string> } {
  const keys = new Set(listed.map((e) => e.key))
  const keyOfPage = new Map<string, string>()
  for (const e of listed) if (e.to && !keyOfPage.has(e.to)) keyOfPage.set(e.to, e.key)
  const listedKeyOf = new Map<T, string>()
  const extra: T[] = []
  for (const h of hits) {
    const key = keys.has(h.view.key) ? h.view.key : h.view.to ? keyOfPage.get(h.view.to) : undefined
    if (key) listedKeyOf.set(h, key)
    else extra.push(h)
  }
  return { extra, inList: hits.length - extra.length, listedKeyOf }
}
