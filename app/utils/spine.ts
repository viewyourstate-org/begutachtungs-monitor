/**
 * The five stations of a Begutachtungsverfahren, one row each.
 *
 * What a visitor comes to find out, by lifecycle state:
 *  - while the Frist runs — until when, how do I take part, how many others
 *    already did;
 *  - after it — did a Regierungsvorlage come, and what changed after the
 *    Begutachtung;
 *  - later — did it become law, what did parliament do with it, and how long
 *    each step took.
 *
 * Five stations answer that. The shape before this one did not: it drew the
 * text VERSIONS as the stations and the procedural stages as the arrows
 * between them, which is accurate about the documents and wrong about the
 * reading. It made the Begutachtung — this product's entire subject — an
 * arrow between two boxes, and two of its five arrows (Ausarbeitung im
 * Ressort, Kundmachung) had nothing observable behind them at all.
 *
 * What that costs and why it is worth it:
 *  - **Geltendes Recht** is not a step of the procedure. It is a fact about
 *    the Entwurf — how many laws in force it would change — and it reads as
 *    one. A draft that creates new law has no predecessor text, and the
 *    same fact line says that too.
 *  - **Ausarbeitung im Ressort** happens before anything is published. We
 *    can observe nothing about it, so a row for it would be an empty
 *    promise.
 *  - **Ausschussfassung and Plenarfassung** are two documents answering one
 *    visitor question: what did parliament do with it? One station,
 *    Parlament, whose fact line names the body that changed the text; both
 *    texts stay as documents in the Parlament section.
 *  - **Kundmachung** is the act that the Bundesgesetzblatt row reports by
 *    existing. Naming it twice said the same word twice.
 *
 * Comparisons stay attached to the station that PRODUCED them, and are
 * phrased as the question they answer rather than as the name of a
 * procedure: "Was ändert der Entwurf?" belongs to the Entwurf, "Was sich
 * nach der Begutachtung geändert hat" to the Regierungsvorlage.
 *
 * Pure module: no Nuxt auto-imports. `DraftDetail` carries most of it, but
 * not all — `StationContext` passes in what only a second endpoint knows
 * (the amended laws, the Regierungsvorlage's own Stellungnahmen count), so
 * the values are handed in rather than guessed or fetched here.
 */
import { GAP_LEAD_DE, gapLabelDe } from '#shared/utils/gaps'
import type { BgblOutcome, BundesratDecisionKind, BundesratObjection, DraftDetail, EnactmentInfo, LandChainGap, LandCode, LandConsultation, LandEnacted, LandLaw, LandProcedureStep, LandTextStation, LawStationId, MotionPath, MotionRecord, PlenaryAmendments, RecordedVote, RisConsultation, VorlageDetail } from '#shared/types'
import { carriesDraft, motionComparedOnDraftRoot, routeWordDe } from '#shared/utils/motionPath'
import { isMiterledigt, mergedDe, mergedWithCitation } from '#shared/utils/miterledigung'
import { bgblShort, formatDateDe, formatNumberDe, fristEndedDe, spanInDays, todayIso } from '#shared/utils/format'
import { finalDecisionOf, objectionUnresolved, promulgationState } from '#shared/utils/promulgation'
import { STATUS_AT_BUNDESRAT } from '#shared/utils/draftStations'
import { PARLIAMENT_COMPARISON_QUESTION, UPSTREAM_AUSSCHUSS_TITLE, UPSTREAM_PLENUM_TITLE, landStationPairQuestion, lawStationPairQuestion } from '#shared/utils/lawStations'
import type { SourceEntry } from '#shared/utils/provenance'
import { LAND_NAME, furtherLawsDe, landShortTitle, landStageGapKind, landtagPairOf, severalLgbl, stageLawsDe } from '#shared/utils/laender'
import { WEGE_PATH } from '#shared/utils/levelPaths'
import { SECOND_ROUND_CLAUSE, SECOND_ROUND_FROM } from '#shared/utils/secondRound'
import { draftFristStart } from '#shared/utils/fristStart'
import { fristLevelDe, fristPlainDe, fristRangeDe } from './deadlines'
import type { ParliamentStepKey } from './parliamentRecord'
import { listDe } from './geltendeFassung'
import type { LinkedSentence } from './entwurfFrame'
import { SECTION_ID } from './detailPage'
import { landLawBegutachtungFacts } from './landLaw'
import { motionRouteFactDe, namedInRvFactDe, namedInRvShortDe } from './outcomes'
import { CARRIED_PART_FACTS_DE, ITEM_KIND_DE, RELATED_CONSULTED_FACTS_DE, carriedDraftsDe, draftNounDe, itemCopyDe, noRvReasonDe, relatedConsultedDe, relatedFollowUpDe } from './itemKind'
import { LAW_ROUTE_DE } from '#shared/utils/lawRoutes'

export type StationId = 'entwurf' | 'begutachtung' | 'rv' | 'parlament' | 'bgbl'

/** done: happened. current: where the procedure is now. open: still ahead.
 *  never: can no longer be reached (GP over) — and, since 10.11.2026, the
 *  pale Begutachtung of a law without a draft: a step that did not take
 *  place or cannot be told (`begutachtungStation`). The SpineRail
 *  draws it hollow and grey, the facts say which in words. */
export type StationState = 'done' | 'current' | 'open' | 'never'

/** All three are in use since 17.09.2026: the diff endpoint takes a pair of
 *  stations (`?von=…&bis=…`), so the Parlament station hands out the
 *  comparison it produced — but only where a committee or plenary text
 *  exists, because that is when there is something to compare. */
export type ComparisonId = 'vorschlag' | 'begutachtung' | 'parlament'

export interface Station {
  id: StationId
  name: string
  state: StationState
  /**
   * Plain-text facts, rendered joined by " · ". Temporal, never causal:
   * "nach der Begutachtung", not "durch die Stellungnahmen" (framing rule).
   * Empty where the station tells its facts in lines (`factLines`): read
   * them through `stationFacts` or `railSpeech`, never here alone.
   */
  facts: string[]
  /**
   * The facts in lines, where a station has more than one thing to tell
   * (08.12.2026): the Parlament row, one line per step the item reached
   * (`parliamentLinesDe`). Then the ONE home of its facts — `facts` stays
   * empty (`lined`), so no spread that changes one can leave the other
   * behind; the flat list is derived where it is read (`stationFacts`).
   * Absent: the facts are one line, in `facts`.
   */
  factLines?: string[][]
  /** The comparison this station produced, as the question it answers; null
   *  where none exists or none can be shown. */
  comparison: { id: ComparisonId; question: string } | null
  /**
   * The comparison of the text that ARRIVED at this station, where it is
   * not the station's own (16.11.2026): a motion enters at „Parlament", so
   * its „Was ändert der Entwurf?" moves there with it and stands before the
   * station's own question. Absent everywhere else.
   */
  arrivalComparison?: { id: ComparisonId; question: string }
  /**
   * Where the station's own record stands, when that is not on this page:
   * a Verordnung's Kundmachung lives in RIS and nowhere here, so the row
   * links out rather than into a section. `lead` is the sentence the link
   * finishes, where the link alone would not say why it is there.
   */
  source?: { lead: string | null; href: string; label: string }
  /**
   * What followed the station on another page of the site, as one detail
   * line — the Bundesgesetzblatt station's „In 3 Entwürfen der Länder
   * ausgeführt →". `links` stand between `before` and `after`, read as a
   * German enumeration („A, B und C"); empty where the line is a plain
   * fact. In-page, except on a motion's Begutachtung station, which links
   * the drafts it carries whole or the item a committee's motion relates to
   * (22.12.2026, docs/decisions/ui.md, „Five stations").
   */
  followUp?: LinkedSentence
  /**
   * Only on the Begutachtung station of a law without a draft: whether the
   * procedure did not pass a Begutachtung (`not-walked`, a known „ohne
   * Begutachtung") or whether nobody can tell (`unknown`, „nicht
   * feststellbar"). Absent: an ordinary station. The rail says it in a
   * word for screen readers, beside the facts. Since 16.11.2026 also on a
   * motion's Regierungsvorlage (`not-walked`): the route has none, it
   * enters at „Parlament".
   */
  trail?: 'not-walked' | 'unknown'
  /**
   * Only on the current row of a Land's draft where the monitor's own join
   * stopped (`LandStage.joined`, Kärnten and Steiermark): what lies past it
   * was not found, not pending, so the rows behind it say nothing — not
   * even „ausstehend" to a screen reader (`railSpeech`).
   */
  joinEnd?: true
}

/**
 * What only the standing-law lookup can tell us (`/geltendesrecht`): that
 * the draft creates law rather than changing it, and how many laws in force
 * it would change. Neither can be derived from DraftDetail, so both
 * are passed in rather than guessed.
 */
export interface StationContext {
  createsNewLaw?: boolean
  amendedLawCount?: number
  /**
   * How many Stellungnahmen the Regierungsvorlage itself received on
   * parliament's side (`/rv-stellungnahmen`) — the second window for input,
   * which the Begutachtung's count does not include. Undefined while
   * unknown; the row then carries the date alone.
   */
  rvStatementTotal?: number | null
}

/**
 * How long the Begutachtungsfrist ran — from the Frist's start until
 * Fristende. The one number that says at a glance whether a consultation
 * was a real one: the Legistische Richtlinien recommend six weeks, and a
 * ten-day Frist is the finding, not the dates it sits between.
 *
 * Weeks wherever the span is a clean multiple of seven, days otherwise —
 * and the duration LEADS the fact, because a bare "(42 Tage)" next to a
 * badge that says "Noch 5 Tage" would read as a second countdown.
 *
 * THE START (decided 28.11.2026): for a Ministerialentwurf the start the
 * ministry recorded in RIS where the join pairs the draft with a record,
 * else Parliament's Einlangen (`draftFristStart`); for a RIS record its own
 * Beginn, for a Land's draft its own start. § 9 Abs. 3 WFA-Grundsatz-
 * Verordnung speaks of the Frist the ministry sets and the invited bodies
 * have at their disposal, and they are invited when the ministry sends the
 * draft out, not when Parliament logs it: 12/ME XXVIII was sent out
 * 11.04.2025 and logged 29.04. (31 days, not 13). Until then the rail
 * counted from Einlangen, on a measurement of 16.09.2026 (133 rows of GP
 * XXVIII, 94 % within a day of RIS's start). The Entwurf's row above still
 * states Einlangen, so the range here can begin before it.
 */
function fristDurationDe(start: string | null, deadline: string | null, yardstick: boolean): string | null {
  // A federal draft's level against the Regelfall leads (`fristLevelDe`,
  // three levels since 29.11.2026), so the row says at a glance what the bar
  // under „Die Begutachtung" draws (`DraftFristChart`). A Land's Frist
  // states its length alone: the Regelfall is the Bund's (`landStations`).
  return yardstick ? fristLevelDe(start, deadline) : fristPlainDe(start, deadline)
}

/**
 * The Begutachtung row's Frist facts, for both rails.
 *
 * Duration, then the dates — „Kurze Frist: 2 Wochen · 10.06.–24.06.2026" —
 * in the words of „Die Begutachtung" below („2 Wochen · 10.06.–24.06.2026",
 * `fristRangeDe`), so the rail and the section it summarises state one fact
 * one way. The level against the Regelfall leads on a federal draft
 * (`fristLevelDe`); a Land's row (`yardstick` false) states the length
 * alone, „Frist 5 Wochen", since the Regelfall binds no Land.
 *
 * Two parts, not one phrase: until 01.10.2026 the date rode on the duration
 * as „…, endete am 24.06.2026" and „…, bis …", a third wording beside the
 * section's range. The range reads the same while the Frist runs and after,
 * so the line no longer changes shape with the state. Without a duration the
 * line is the absence or the bare date, as before (`fristEndedDe`).
 */
function fristLineDe(start: string | null, deadline: string | null, active: boolean, yardstick = true): string[] {
  if (!deadline) return ['keine Frist angegeben']
  const dur = fristDurationDe(start, deadline, yardstick)
  if (dur) return [dur, fristRangeDe(start, deadline)]
  return [active ? `Frist bis ${formatDateDe(deadline)}` : fristEndedDe(deadline)]
}

/**
 * How long after the Fristende the next station came — the
 * Regierungsvorlage, or a Verordnung's Kundmachung. Temporal, never
 * causal (framing rule). Reads as an apposition to that date rather
 * than as a fact of its own, so the row keeps at most two middot-separated
 * parts.
 *
 * The negative case is not an error: 115/ME XXVIII was tabled as 525 d.B.
 * on the day the draft went out, a fortnight before its own Frist ended.
 * Two identical dates in two rows hid that completely; naming the span is
 * the whole reason this line exists.
 *
 * Where the Vorlage is dated before the Frist's start, the sharper fact is
 * that the Begutachtung had not begun (`start`, the Regierungsvorlage only);
 * dated on the start itself, it came on the Frist's first day, which is not
 * before it (29.11.2026: until then the first day read „vor Beginn", and
 * 115, 162 and 164/ME said on their pages what `/zahlen`'s table, which
 * then showed each Frist as a span, did not). For a Ministerialentwurf that start
 * is `draftFristStart` since 28.11.2026 (RIS's start where the join has it,
 * else Einlangen); the measurement below was made against Einlangen.
 * Measured on 01.10.2026 over the 482 closed drafts of GP XXVII and XXVIII:
 * 8 Vorlagen before the Fristende, 5 of them on or before the Einlangen
 * (115, 116, 92, 33/ME XXVIII, 132/ME XXVII). Three of the five are dated a
 * day before it — the Ministerrat against Parliament's receipt, presumably —
 * so the phrase says „vor Beginn" and never counts the days.
 *
 * Not „vor der Übermittlung": Parliament forwards the Stellungnahmen 1–6
 * days after the Fristende (median 2, same pass), so that marks the same
 * eight drafts, and it is not when the ministry first had them — submitters
 * send to the ministry directly too.
 */
export function afterFristDe(deadline: string | null, date: string | null, start?: string | null): string | null {
  const sinceStart = spanInDays(start, date)
  if (sinceStart !== null && sinceStart < 0) return 'noch vor Beginn der Begutachtung'
  if (sinceStart === 0) return 'am Tag des Fristbeginns'
  return daysAfterFristDe(spanInDays(deadline, date))
}

function daysAfterFristDe(days: number | null): string | null {
  if (days === null) return null
  if (days < 0) return 'noch vor Fristende'
  if (days === 0) return 'am Tag des Fristendes'
  if (days === 1) return '1 Tag nach Fristende'
  if (days < 60) return `${days} Tage nach Fristende`
  return `${Math.round(days / 30.44)} Monate nach Fristende`
}

/**
 * The card's opening line once the text is in the Nationalrat — the branch of
 * `procedureStatusDe` that reads the outcome's record alone, out of it on
 * 10.11.2026 so the page of a Vorlage or Antrag without a Begutachtung heads
 * its card with the same words.
 */
export function enactmentStatusDe(
  d: ParliamentFacts & { enactment: EnactmentInfo },
  today: string = todayIso(),
): string {
  const e = d.enactment
  // The Bundesrat's Einspruch, while the Nationalrat has not decided on it
  // (14.11.2026): never „beschlossen" in the headline — the Bundesrat did
  // not decide the text, it objected to it. After a Beharrungsbeschluss or
  // a changed text the Beschluss stands, and the lines below say where its
  // Kundmachung is.
  const objectionHeadline = objectionStatusDe(e)
  if (objectionHeadline) return objectionHeadline
  // A Gesetzesbeschluss that was not promulgated (03.10.2026): where Parliament's record says so and names a successor
  // that reached the Bundesgesetzblatt, the draft's text did become law —
  // on the route the headline already has words for. Otherwise the gap is
  // stated, temporal and without a cause: the cause stands in the
  // Parlament row, and only where Parliament gives one.
  const unpromulgated = promulgationState(e, today)
  if (unpromulgated === 'explicit' && e.successor?.bgblNumber) return 'Gesetz geworden – als Initiativantrag'
  if (unpromulgated) return 'Beschlossen – nicht kundgemacht'
  // Each of these four used to read „Im Parlament" or, after the period,
  // „Ohne Beschluss" — both wrong in a different direction. Temporal and
  // factual (framing rule): what the house did,
  // never why. „Beschlossen – Kundmachung ausständig" is the one that
  // states a gap, and it states it about the Kundmachung, not about the
  // Vorlage.
  switch (parliamentOutcome(d)) {
    case 'rejected': return 'Im Nationalrat abgelehnt'
    case 'withdrawn': return 'Zurückgezogen'
    case 'merged': return mergedDe(e.mergedWith ?? mergedWithCitation(e.houseStatusText))
    case 'decided': return e.treaty ? treatyApprovedStatusDe(e) : 'Beschlossen – Kundmachung ausständig'
    // Sent back to committee and never decided: „Im Parlament" while the
    // Vorlage's period runs, „Ohne Beschluss" once it has ended — the
    // calendar below decides, as for any undecided Vorlage. Until
    // 02.10.2026 this case returned „Im Parlament" for good, while the
    // Parlament station already turned `never`.
    case 'recommitted': break
    default: break
  }
  // The VORLAGE's period, not the draft's (02.10.2026): a
  // carry-over (XXVII/352/ME → 127 d.B./XXVIII. GP) is still before the
  // house, and its list row says „liegt vor" by the same calendar.
  return e.rvGpEnded ? 'Ohne Beschluss – Gesetzgebungsperiode beendet' : 'Im Parlament'
}

/**
 * The way out beside the state card's heading on a station page: the
 * overview of every route a text can take, opened at this page's path where
 * it knows it (`?weg=`). „Wie funktioniert das Verfahren?" until
 * 14.11.2026, when the link stopped leading to a page about this procedure.
 * The overview of the ways (16.11.2026): `/wege` by default; on an EU
 * object's page its row there (`wegHref`), else the EU's group
 * (`EU_WEGE_LINK`, `/wege#eu`, since 10.12.2026).
 */
export function allRoutesLink(to: string = WEGE_PATH): { to: string; label: string } {
  return { to, label: 'Alle Wege im Überblick' }
}

/**
 * The card's opening line: where the text stands, in one phrase.
 *
 * It replaces the label "Der Text im Verfahren", which named the card
 * without answering anything — five rows had to be read and added up
 * before a visitor knew whether this draft became law. The phrase
 * deliberately carries no countdown: the badge beside the title and the
 * CTA card below already state the remaining days, and this would have
 * been the third.
 */
export function procedureStatusDe(d: DraftDetail, today: string = todayIso()): string {
  const e = d.enactment
  // A treaty's Kundmachung is no „Gesetz" (14.11.2026, `treatyApprovedStatusDe`).
  if (e?.bgblNumber) return e.treaty ? 'Kundgemacht' : 'Gesetz geworden'
  if (e) return enactmentStatusDe({ enactment: e, textEvolution: d.textEvolution }, today)
  if (d.active) return 'In Begutachtung'
  // The Antrag route (30.09.2026): no Vorlage,
  // and still a law — matched by wording, so the headline names the route
  // it rests on instead of reading like the Vorlage's „Gesetz geworden".
  if (carriesDraft(d.motionPath)) return `Gesetz geworden – als ${routeWordDe(d.motionPath)}`
  // Another draft's Vorlage names this one (14.11.2026): no longer „bisher
  // keine", and not „Gesetz geworden" either — what became of that Vorlage
  // is the other draft's story, and its page tells it.
  if (d.namedInRv) return namedInRvShortDe(d.namedInRv.rv.citation)
  // Word for word the homepage chip's (OutcomeChip), and deliberately NOT
  // "Beim Ministerium – bisher keine Regierungsvorlage": the marked row two
  // lines below already reads "bisher keine · seit 29.06.2026 beim
  // Ressort", so the longer headline was the same two facts twice, 40px
  // apart. The headline states the finding, the row says since when.
  //
  // No Vorlage, so the boundary is the DRAFT's period.
  return d.gpEnded
    ? 'Ohne Regierungsvorlage – Gesetzgebungsperiode beendet'
    : 'Bisher keine Regierungsvorlage'
}

/**
 * The same line for a Verordnungsentwurf — and an asymmetry that is
 * deliberate.
 *
 * ONLY AN EVIDENCED OUTCOME GOES TO THE TOP. „Bisher nicht kundgemacht"
 * would be the obvious counter-direction and is NOT said here: the
 * Ministerialentwurf may claim „Bisher keine Regierungsvorlage" because
 * Parliament's own record links a draft to its Vorlage and the period's
 * links are checked to exist (`mayClaimOutcome`), while a Verordnung's
 * Kundmachung is found through a constructed key that hits 84,2 % (92,3 %
 * for older Fristen). Those links are not the complete list of what became
 * of a draft (14.11.2026): a ministry can fold a draft into the Vorlage of
 * another, which Parliament then links to that one only — 44/ME XXVIII in
 * 298 d.B. Where the Vorlage's Erläuterungen name the draft's title, the
 * page says so instead (`NamedInRv`); where they do not, the absence is
 * still Parliament's record, and „bisher keine" stays the weakest true
 * statement.
 * Every twelfth headline would be wrong, in the direction that sounds like an
 * accusation. The row in the card text still states the negative finding, but
 * as what it is: information about our search.
 */
export function regulationStatusDe(active: boolean, promulgated: boolean): string {
  if (promulgated) return 'Kundgemacht'
  return active ? 'In Begutachtung' : 'Begutachtung beendet'
}

/**
 * The second window: that a Stellungnahme on the Regierungsvorlage is still
 * possible, and until when.
 *
 * It was explained in six places and in six wordings, which mixed two
 * different facts: that no Frist is published, and when the window closes.
 *
 * „bis zum Beschluss im Bundesrat" since 03.10.2026. It said „solange der
 * Nationalrat den Text behandelt", which was too short by a whole chamber:
 * Parliament describes the window as open until the end of the
 * parliamentary procedure (parlament.gv.at, „Stellung nehmen zu
 * Gesetzesinitiativen"), § 23b Abs. 1 GOG-NR admits Stellungnahmen during
 * the parliamentary procedure, and the form stays open through the
 * Bundesrat's phase (list-101 status 4). The Bundesrat's Beschluss is where
 * that procedure ends for a law it does not object to. Whether a
 * Stellungnahme is admitted again after its Einspruch (type EBR) is not
 * documented (docs/research/wege-zu-einer-rechtsnorm.md, 14.11.2026).
 *
 * The same window holds for the Antrag of members or of a committee, the
 * Bundesrat's Gesetzesantrag and a Volksbegehren (§ 23b Abs. 1), not for a
 * Vorlage on a Staatsvertrag: Parliament admits none there (type RVS).
 *
 * The full sentence is built from the clause so the two cannot drift apart.
 * Whoever already has a sentence running takes the clause; it reads both
 * after „möglich" and after „Ohne Frist –".
 */
export { SECOND_ROUND_CLAUSE }
export const SECOND_ROUND_WINDOW =
  `Eine veröffentlichte Frist gibt es dafür nicht – möglich ${SECOND_ROUND_CLAUSE}.`

/**
 * Where no Stellungnahme to the Nationalrat could be filed on an item
 * (`RvStatementsResponse.predatesFiling`, 14.11.2026): § 23b GOG-NR admits
 * them from 01.08.2021, and Parliament's record of an earlier item says so.
 * What is missing and why, nothing else — so a fixed lead word can stand
 * before it. The day is `SECOND_ROUND_FROM`, the one the server reads.
 */
export const SECOND_ROUND_FROM_DE = formatDateDe(SECOND_ROUND_FROM)
export const PREDATES_FILING_DE = `Stellungnahmen an den Nationalrat waren erst ab ${SECOND_ROUND_FROM_DE} möglich.`

/** Upstream's own wording, from the one place that maps it to a station. */
const AUSSCHUSS = UPSTREAM_AUSSCHUSS_TITLE
const PLENUM = UPSTREAM_PLENUM_TITLE

/** What the parliamentary readers below need — the outcome's record and
 *  the list of Parliament's versions (10.11.2026: no whole `DraftDetail`, so
 *  the page of a Vorlage or Antrag without a Begutachtung reads them too). */
export type ParliamentFacts = Pick<DraftDetail, 'enactment' | 'textEvolution'>

const carries = (d: Pick<DraftDetail, 'textEvolution'>, prefix: string) =>
  d.textEvolution.some((doc) => doc.title.startsWith(prefix))

/**
 * Where parliament changed the text — from the Vorlage that supplies the
 * BGBl number, and only failing that from the draft's own mirror of the
 * same list.
 *
 * The two are the same list for a draft with one Regierungsvorlage, which is
 * nearly all of them. They come apart where ME→RV is 1:n: the mirror
 * carries ONE Vorlage's documents, `enactment` names the LAST one, and on
 * XXVIII/26/ME those are 130 d.B. and 129 d.B. — the mirror silent, 129 d.B.
 * changed in committee and in the plenary and promulgated as BGBl. I 50/2025.
 * The bar read the silence and stated „Text unverändert beschlossen".
 *
 * THREE CASES, NOT TWO (14.11.2026). `amendedIn` is an array where the
 * Vorlage's record carries a text list — empty where the list names neither
 * station, which is the only ground for „unverändert" —, and null where the
 * record was unreadable or carries no list at all. Then the mirror is the
 * best evidence left; where it names no parliamentary text either, the
 * mirror cannot tell a list without changes from no list, and whether the
 * text changed is unknown (`listed: false`). 306 records of GP XXVII carry no
 * list: 770 d.B., whose committee report 786 d.B. adopts the text „unter
 * Berücksichtigung des … Abänderungsantrages", read „Text unverändert
 * beschlossen" (docs/research/plenum-aenderung-ohne-textliste.md).
 *
 * A SECOND WITNESS FOR THE PLENUM (14.11.2026): an Abänderungsantrag the
 * Nationalrat adopted in plenary (`plenaryAmendments`, read off the same
 * record) changed the text, whether or not Parliament published a
 * Plenarfassung. The Anträge of spring 2020 carry none — 437/A, 440/A and
 * 484/A each adopted one (AA-38, AA-39, AA-37) — and once their Kundmachung
 * was read they stood as „Text unverändert beschlossen" above the frame row
 * that names the motion. The documents decide only what can be compared
 * (`lastParliamentStation`); the fact may rest on the Verlauf. It holds in
 * the unknown case too (267 of 267 where both witnesses exist, 12 of 12 read
 * where only the Verlauf does); it says nothing about the committee.
 */
interface TextChanges {
  /** The bodies that changed the text, in procedural order. */
  stations: readonly LawStationId[]
  /** Whether a text list answered — false: a station missing from
   *  `stations` may still have changed it. */
  listed: boolean
}

function amendedStations(d: ParliamentFacts): TextChanges {
  const fromRv = d.enactment?.amendedIn
  const stations: LawStationId[] = fromRv ? [...fromRv] : []
  if (!fromRv) {
    if (carries(d, AUSSCHUSS)) stations.push('ausschuss')
    if (carries(d, PLENUM)) stations.push('plenum')
  }
  const listed = Boolean(fromRv) || stations.length > 0
  if (!stations.includes('plenum') && (d.enactment?.plenaryAmendments?.amendments.length ?? 0) > 0) stations.push('plenum')
  return { stations, listed }
}

/**
 * The latest version parliament published **on this page**, or null when
 * there is none, for the comparison the Parlament station offers: against
 * the Regierungsvorlage, the Plenarfassung is the whole of what parliament
 * did, and the Ausschussfassung is the whole of it only while no plenary
 * text exists.
 *
 * DELIBERATELY THE MIRROR, not `amendedIn` — the one place in this file that
 * reads the documents rather than the claim. A comparison is resolved from
 * the draft's own document list (`server/utils/diff/stationDocuments.ts`),
 * so for the 1:n case above the whole chain is on the OTHER Vorlage's
 * documents: offering the pair would land on „Im Nationalrat wurde keine
 * geänderte Fassung veröffentlicht" — the same false negative one screen
 * further on. The fact line says what happened; the link is only offered
 * where there is a text behind it.
 */
export function lastParliamentStation(d: Pick<DraftDetail, 'textEvolution'>): LawStationId | null {
  return parliamentTexts(d).at(-1) ?? null
}

/** The parliamentary texts on this page, in procedural order — what the
 *  steps under „Im Parlament" are built from (`lawDiffSteps`). */
export function parliamentTexts(d: Pick<DraftDetail, 'textEvolution'>): LawStationId[] {
  const texts: LawStationId[] = []
  if (carries(d, AUSSCHUSS)) texts.push('ausschuss')
  if (carries(d, PLENUM)) texts.push('plenum')
  return texts
}

/**
 * What the house did with the Vorlage, from its own status record.
 *
 * Pure and exported for its tests: the input is upstream free text, so the
 * rules that read it have to be visible and testable rather than buried in a
 * branch. The reading is coarse on purpose — four terminal facts, each with
 * its own word in the record, and everything else falls through to what the
 * documents already say.
 *
 * Order is the order of finality. A Vorlage that was rejected in the third
 * reading also carries „Beschlossen im Nationalrat" lines for the earlier
 * ones, so „abgelehnt" has to be asked first; „zurückverwiesen" comes before
 * „beschlossen" for the same reason. Status '3' is the same fact as a
 * number, for the records that carry no wording for it.
 *
 * 'decided' says a Beschluss exists; whether it was promulgated is the BGBl
 * link's answer, not this one's, so the caller asks that first.
 */
export type HouseOutcome = 'rejected' | 'withdrawn' | 'recommitted' | 'decided' | 'merged'

/** Upstream's list-101 `Status`: zurückverwiesen an den Ausschuss. */
const STATUS_RECOMMITTED = '3'

export function houseOutcomeOf(
  houseStatus: string | null | undefined,
  houseStatusText: string | null | undefined,
): HouseOutcome | null {
  const text = houseStatusText ?? ''
  // First: a Miterledigung is no decision on the item, and before
  // 14.11.2026 it read as „Ohne Beschluss – Gesetzgebungsperiode beendet"
  // (XXVI/496: „Miterledigt mit Bericht 565 d.B.").
  if (isMiterledigt(text)) return 'merged'
  if (/abgelehnt/i.test(text)) return 'rejected'
  if (/zurückgezogen/i.test(text)) return 'withdrawn'
  if (/zurückverwiesen/i.test(text) || houseStatus === STATUS_RECOMMITTED) return 'recommitted'
  if (/beschlossen/i.test(text)) return 'decided'
  return null
}

/**
 * What parliament did with the Regierungsvorlage. One function, because the
 * bar's fact line and the page's Parlament section must never be able to
 * disagree about it.
 *
 * 'amended' does not wait for the Kundmachung: a committee or plenary text
 * either exists or it does not, and that is observable at any point.
 * 'unchanged' is the one that has to wait — before the Kundmachung the same
 * absence only means the bill is still being dealt with, and claiming a
 * finding there would be false.
 *
 * The four house outcomes below were invisible until 23.09.2026: the status
 * record was fetched and dropped, so a Vorlage that was rejected, withdrawn,
 * sent back to committee or decided-but-not-yet-promulgated all read as „Im
 * Parlament" — or, once the period was over, as „Ohne Beschluss". Seven
 * finished GP-XXVII/XXVIII Vorlagen carry no BGBl link; three of them were
 * beschlossen.
 */
export function parliamentOutcome(
  d: ParliamentFacts,
): 'unchanged' | 'amended' | 'pending' | 'lapsed' | HouseOutcome | null {
  const e = d.enactment
  if (!e) return null
  const changes = amendedStations(d)
  const amended = changes.stations.length > 0
  // The Kundmachung is the end of the chain and outranks every reading of
  // the status text: what is in the Bundesgesetzblatt was decided.
  if (e.bgblNumber) {
    // After an Einspruch the Kundmachung carries the text the Nationalrat
    // decided last (14.11.2026): its own repeated Beschluss — then the
    // reading above holds —, a changed one, or one we could not read. Only
    // the first may be called unchanged.
    const after = e.bundesratObjection?.outcome
    if (amended || after === 'new-decision') return 'amended'
    if (after && after !== 'beharrung') return 'decided'
    // No text list to read (14.11.2026, `amendedStations`): a Beschluss, and
    // nothing said about the text — 'decided', as for the Einspruch above.
    if (!changes.listed) return 'decided'
    return 'unchanged'
  }
  const house = houseOutcomeOf(e.houseStatus, e.houseStatusText)
  if (house) return house
  if (amended) return 'amended'
  return e.rvGpEnded ? 'lapsed' : 'pending'
}

/**
 * How the clubs voted, as one phrase — „alle Klubs dafür" or „ÖVP, SPÖ und
 * NEOS dafür, FPÖ und GRÜNE dagegen". The Klubs by upstream's own names,
 * joined by the page's one German list (`listDe`), never a prettier list of
 * our own.
 *
 * ONE function for the bar's fact line and the page's sentence, like
 * `parliamentOutcome` above: the phrase is built so it works bare in the
 * row and as the tail of „In dritter Lesung stimmten …" in the section.
 *
 * Not „einstimmig" where a club list has nobody against: parliament
 * records the show of hands per Klub, so what we know is that every club
 * was in favour, not that every deputy was. „einstimmig" only where the
 * record itself says „Einstimmig" instead of a list (`UnanimousVote`,
 * 05.12.2026): Parliament's own word, quoted, not our reading of a list.
 *
 * The members without a Klub, where the record names them („OF",
 * `KlubVote.withoutKlub`), stand as `members` „ohne Klub" on their side —
 * „ÖVP und GRÜNE dafür, SPÖ, FPÖ und Mitglieder ohne Klub dagegen" — and
 * „alle Klubs" stays the Klubs (05.12.2026).
 *
 * It says nothing about WHY a club voted as it did, and nothing about any
 * Stellungnahme: the vote is on the whole bill in the third reading, so it
 * is the end of the chain, never evidence about a single §.
 */
export function voteLineDe(vote: RecordedVote | null | undefined, members: 'Abgeordnete' | 'Mitglieder' = 'Abgeordnete'): string | null {
  if (!vote) return null
  if ('einstimmig' in vote) return 'einstimmig'
  const { infavor, against } = vote
  const withoutKlub = vote.withoutKlub ? `${members} ohne Klub` : null
  const pro = withoutKlub && vote.withoutKlub === 'infavor' ? [...infavor, withoutKlub] : infavor
  const contra = withoutKlub && vote.withoutKlub === 'against' ? [...against, withoutKlub] : against
  if (!pro.length && !contra.length) return null
  // „alle Klubs" only where there are Klubs on the one side and nobody on the other.
  if (!contra.length && infavor.length) return `${kept('alle Klubs', withoutKlub).join(' und ')} dafür`
  if (!pro.length && against.length) return `${kept('alle Klubs', withoutKlub).join(' und ')} dagegen`
  if (!contra.length) return `${listDe(pro)} dafür`
  if (!pro.length) return `${listDe(contra)} dagegen`
  return `${listDe(pro)} dafür, ${listDe(contra)} dagegen`
}

/** A piece of a frame row: plain text, or text the template links. */
export type RowPart = { text: string; href?: string }

/**
 * The row „Abänderungsanträge" of „Im Nationalrat" in „Im Parlament" (05.12.2026;
 * the row „Im Plenum" of one frame until 08.12.2026): the Abänderungsanträge
 * the Nationalrat adopted, each with its movers' Klubs, and the session —
 * „Angenommen: Abänderungsantrag AA-19 von ÖVP, SPÖ und NEOS, 35. Sitzung
 * des Nationalrates". The numbers and the session are parts with an `href`
 * for the template to link; `text` is the row as plain text.
 *
 * By Klub: the movers sign a motion as a group, the Klub's act, and a
 * member is named only for an act the record gives as their own
 * (docs/decisions/legal.md, „A holder of public office is named …";
 * framing.md, „A Klub is named where the source names it"). A motion whose movers could not be
 * named (`AdoptedAmendment.moverClubs` null) stands by its number alone:
 * one thing less, never some of its Klubs. The motion's own vote is not
 * shown; the third reading's row stands beside it („Club votes").
 * Null where none was adopted.
 */
export function plenaryAmendmentsRowDe(p: PlenaryAmendments | null | undefined): { parts: RowPart[]; text: string } | null {
  const motions = p?.amendments ?? []
  if (!motions.length) return null
  const parts: RowPart[] = [{ text: `Angenommen: ${motions.length > 1 ? 'Abänderungsanträge' : 'Abänderungsantrag'} ` }]
  // Several motions stand apart by a semicolon, so a motion's Klubs never run into the next
  // motion (the branch's review, 05.12.2026); one motion keeps the plain comma before its session.
  const several = motions.length > 1
  motions.forEach((motion, i) => {
    if (i > 0) parts.push({ text: '; ' })
    parts.push({ text: motion.label, href: motion.url })
    if (motion.moverClubs?.length) parts.push({ text: ` von ${listDe(motion.moverClubs)}` })
  })
  if (p?.session) parts.push({ text: several ? '; ' : ', ' }, { text: p.session.label, href: p.session.url })
  return { parts, text: parts.map((part) => part.text).join('') }
}

/* The Bundesrat's decision in its own words, as the frame row opens it
 * (05.12.2026, `BundesratDecisionKind`). Short, and only what the stage
 * says: what the Bundesrat resolved, never why. */
const BUNDESRAT_DECISION_DE: Record<BundesratDecisionKind, string> = {
  'kein-einspruch': 'Kein Einspruch',
  'zustimmung-verfassung': 'Zustimmung zu Verfassungsbestimmungen erteilt',
  'zustimmung-laender': 'Zustimmung in Angelegenheiten des selbständigen Wirkungsbereichs der Länder erteilt',
  'zustimmung-frist': 'Zustimmung zur Frist für die Ausführungsgesetze erteilt',
  zustimmung: 'Zustimmung erteilt',
}

/**
 * The row „Beschluss" of „Im Bundesrat" in „Im Parlament" where the Bundesrat raised no
 * Einspruch (05.12.2026): each decision and, where the stage keeps it, how
 * the Klubs voted — „Kein Einspruch, ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE
 * dagegen." The vote is `voteLineDe`, the third reading's phrase („Club
 * votes": „alle Klubs dafür" for a list with nobody against, „einstimmig"
 * where the stage says „Einstimmig" or „Einhellig"; the members without a
 * Klub as „Mitglieder ohne Klub"). Where the stage records the vote
 * otherwise („mehrstimmig", namentlich), the decision stands alone. Null
 * where none of a measured form was read — never a guess — and where an
 * Einspruch stands: `bundesratRowDe` says that.
 */
export function bundesratDecisionRowDe(e: Pick<EnactmentInfo, 'bundesratDecisions' | 'bundesratObjection'>): string | null {
  if (e.bundesratObjection) return null
  const decisions = e.bundesratDecisions ?? []
  if (!decisions.length) return null
  return `${decisions.map((d) => kept(BUNDESRAT_DECISION_DE[d.kind], voteLineDe(d.vote, 'Mitglieder')).join(', ')).join('; ')}.`
}

/* What parliament did, as the first row of „Im Parlament"'s frame. One
 * sentence per outcome; the comment at the frame says why none of them names
 * a motive. */
const PARLIAMENT_OUTCOME_DE: Record<NonNullable<ReturnType<typeof parliamentOutcome>>, string> = {
  unchanged: 'Der Nationalrat hat den Text der Regierungsvorlage unverändert beschlossen.',
  // Where it changed — Ausschuss, Nationalrat — stands in the bar and in
  // the sub-sections below, each with its comparison.
  amended: 'Der Text wurde im Parlament weiter geändert.',
  // The plain case only; every other „beschlossen" is `decidedStandDe` below.
  decided: 'Der Nationalrat hat den Text beschlossen; die Kundmachung im Bundesgesetzblatt steht aus.',
  rejected: 'Die Regierungsvorlage wurde im Nationalrat abgelehnt.',
  withdrawn: 'Die Regierungsvorlage wurde zurückgezogen.',
  merged: 'Die Regierungsvorlage wurde mit einem anderen Gegenstand miterledigt, ohne eigenen Beschluss.',
  recommitted: 'Die Regierungsvorlage wurde an den Ausschuss zurückverwiesen.',
  pending: 'Die Regierungsvorlage ist im Nationalrat in Behandlung.',
  lapsed: 'Das Verfahren endete mit der Gesetzgebungsperiode ohne Kundmachung.',
}

/**
 * „Beschlossen" in the states it can be in after 03.10.2026 — one sentence
 * each, chosen by the same rule the spine and the list row read
 * (`promulgationState`).
 *
 * Temporal, never causal, except where Parliament's own record names the
 * cause („Formalfehler") or the successor (80 d.B. → 416/A): what we infer
 * from the calendar alone is said as time only („seit dem … nicht"). A
 * second chamber is named only where its Beschluss was read. „bisher" is
 * gone from the plain case: it promised a Kundmachung for the texts that
 * never got one.
 */
/** The same sentences about a selbständiger Antrag (10.11.2026) — only the
 *  ones that name the item change; the others are about the text. */
const PARLIAMENT_OUTCOME_ANTRAG_DE: Record<NonNullable<ReturnType<typeof parliamentOutcome>>, string> = {
  ...PARLIAMENT_OUTCOME_DE,
  unchanged: 'Der Nationalrat hat den Text des Antrags unverändert beschlossen.',
  rejected: 'Der Antrag wurde im Nationalrat abgelehnt.',
  withdrawn: 'Der Antrag wurde zurückgezogen.',
  merged: 'Der Antrag wurde mit einem anderen Gegenstand miterledigt, ohne eigenen Beschluss.',
  recommitted: 'Der Antrag wurde an den Ausschuss zurückverwiesen.',
  pending: 'Der Antrag ist im Nationalrat in Behandlung.',
}

/** Whose text „Im Parlament" speaks of: a Regierungsvorlage, an Antrag of
 *  members, or a committee's motion (14.11.2026). */
export type ParliamentItem = 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag'

/** A committee's motion is „der Antrag" too — of the committee — so it reads
 *  the Antrag's sentences; none of them names who moved it. */
function outcomeSentencesOf(item: ParliamentItem): typeof PARLIAMENT_OUTCOME_DE {
  return item === 'rv' ? PARLIAMENT_OUTCOME_DE : PARLIAMENT_OUTCOME_ANTRAG_DE
}

/**
 * The „Stand" row of a Miterledigung (14.11.2026), in three parts so the
 * template can link the item between them: „Der Antrag wurde mit dem
 * Ausschussbericht 565 d.B. zur " · „Regierungsvorlage 557 d.B." · „
 * miterledigt, ohne eigenen Beschluss." The item is linked only where the
 * monitor has a page of it (`EnactmentInfo.mergedInto`); a report is named
 * as Parliament names it, and the item it is on beside it. Where nothing
 * was resolved, the citation alone, unlinked; where none is named, „mit
 * einem anderen Gegenstand". `text` is the whole sentence as plain text.
 */
export function mergedStandDe(e: EnactmentInfo, item: ParliamentItem = 'rv'): {
  lead: string
  link: { href: string; label: string } | null
  tail: string
  text: string
} {
  const subject = item === 'rv' ? 'Die Regierungsvorlage' : 'Der Antrag'
  const tail = ' miterledigt, ohne eigenen Beschluss.'
  const m = e.mergedInto
  const cited = e.mergedWith ?? mergedWithCitation(e.houseStatusText)
  if (!m) {
    const lead = `${subject} wurde mit ${cited ?? 'einem anderen Gegenstand'}`
    return { lead, link: null, tail, text: `${lead}${tail}` }
  }
  const label = m.kind ? `${ITEM_KIND_DE[m.kind].word} ${m.citation}` : m.citation
  const article = m.kind === 'regierungsvorlage' ? (m.report ? 'zur' : 'der') : m.kind ? (m.report ? 'zum' : 'dem') : (m.report ? 'zu' : '')
  const lead = m.report
    ? `${subject} wurde mit dem Ausschussbericht ${m.report} ${article} `
    : `${subject} wurde mit ${article ? `${article} ` : ''}`
  const link = m.path ? { href: m.path, label } : null
  return { lead, link, tail, text: `${lead}${label}${tail}` }
}

/**
 * Since when the Bundesrat has the text the Nationalrat decided, while it
 * has not decided itself and nothing is promulgated: the day it arrived
 * there, where the window for input is still open or the house status says
 * the Bundesrat has it (`STATUS_AT_BUNDESRAT`); else null. One predicate
 * for „Stand" (`decidedStandDe`) and the rail's step line
 * (`parliamentStepsDe`), so the two cannot disagree about where the text is.
 */
function atBundesratSince(e: EnactmentInfo): string | null {
  if (e.bgblNumber || e.bundesratDecidedAt) return null
  return e.filingOpen || e.houseStatus === STATUS_AT_BUNDESRAT ? e.bundesratArrivedAt ?? null : null
}

/** A Beschluss and nothing said about its text — after an Einspruch, and
 *  where the record carries no text list (14.11.2026, `amendedStations`). */
const DECIDED_TEXT_DE = 'Der Nationalrat hat den Text beschlossen.'

function decidedStandDe(e: EnactmentInfo, today: string): string {
  const state = promulgationState(e, today)
  if (state === 'explicit') {
    const notDone = e.notPromulgated?.reason === 'formalfehler'
      ? 'kundgemacht wurde er wegen eines Formalfehlers nicht.'
      : 'kundgemacht wurde er nicht.'
    const sentence = `Nationalrat und Bundesrat haben den Text beschlossen; ${notDone}`
    return e.successor?.bgblNumber
      ? `${sentence} Neu eingebracht als Initiativantrag ${e.successor.citation}, ist er als ${bgblShort(e.successor.bgblNumber)} kundgemacht.`
      : sentence
  }
  if (state === 'overdue') {
    const since = formatDateDe(finalDecisionOf(e) ?? '')
    return e.bundesratDecidedAt
      ? `Nationalrat und Bundesrat haben den Text beschlossen; kundgemacht ist er seit dem ${since} nicht.`
      : `Der Nationalrat hat den Text beschlossen; kundgemacht ist er seit dem ${since} nicht.`
  }
  // Promulgated, and no text list said whether it changed (`parliamentOutcome`):
  // the Kundmachung stands in its own station, the text is not judged.
  if (e.bgblNumber) return DECIDED_TEXT_DE
  // At the Bundesrat: the window is still open there, and this is
  // the step the text is at.
  const atBundesrat = atBundesratSince(e)
  if (atBundesrat) return `Der Nationalrat hat den Text beschlossen; der Bundesrat befasst sich seit ${formatDateDe(atBundesrat)} damit.`
  return PARLIAMENT_OUTCOME_DE.decided
}

/* ------------------------------------------------------------------ *
 * Treaties (step 5 of 14.11.2026)
 *
 * The Nationalrat approves a Staatsvertrag or an Art.-15a-Vereinbarung
 * (Art. 50 B-VG; the Verlauf's stage reads „Genehmigung"); its Kundmachung
 * follows the ratification, which no date of Parliament's bounds — 42 of
 * the 87 promulgated treaties of GP XXVII took more than 120 days, up to
 * 2,023 (`pnpm corpus:staatsvertraege`). So a treaty never gets the 120-day
 * „nicht kundgemacht" (maintainer): a missing one is „ausstehend"
 * while the period runs and, after it, a statement about our search only.
 * ------------------------------------------------------------------ */

/** What became of an approved treaty, by its kind (`EnactmentInfo.treaty`). */
const TREATY_APPROVED_DE: Record<NonNullable<EnactmentInfo['treaty']>, string> = {
  staatsvertrag: 'Der Nationalrat hat den Staatsvertrag genehmigt.',
  'vereinbarung-15a': 'Der Nationalrat hat die Vereinbarung genehmigt.',
}

/** A treaty not (yet) approved: before the house, or the period ended first
 *  — „ohne Genehmigung", never „ohne Kundmachung", which a treaty's
 *  ratification decides, not the Nationalrat. */
const TREATY_OPEN_DE: Record<'pending' | 'lapsed', Record<NonNullable<EnactmentInfo['treaty']>, string>> = {
  pending: {
    staatsvertrag: 'Der Staatsvertrag ist im Nationalrat in Behandlung.',
    'vereinbarung-15a': 'Die Vereinbarung ist im Nationalrat in Behandlung.',
  },
  lapsed: {
    staatsvertrag: 'Das Verfahren endete mit der Gesetzgebungsperiode ohne Genehmigung.',
    'vereinbarung-15a': 'Das Verfahren endete mit der Gesetzgebungsperiode ohne Genehmigung.',
  },
}

/** The Bundesgesetzblatt row of a treaty approved in an ended period whose
 *  Kundmachung RIS does not list by its key — about the search, not the treaty. */
const TREATY_UNLISTED_DE = 'im RIS bisher nicht verzeichnet'
/** A treaty's Kundmachung RIS did not answer for in time (`bgblUnread`) —
 *  the page's words for every gap of the moment („gerade nicht abrufbar"). */
const TREATY_UNREAD_DE = gapLabelDe('Kundmachung', 'unavailable')

/** The card's headline for an approved treaty without a Kundmachung found. */
function treatyApprovedStatusDe(e: EnactmentInfo): string {
  // RIS did not answer (`bgblUnread`): neither „ausstehend" nor a statement
  // about our search — the search has no result yet.
  if (e.bgblUnread) return `Genehmigt – ${TREATY_UNREAD_DE}`
  return e.rvGpEnded ? `Genehmigt – ${TREATY_UNLISTED_DE}` : 'Genehmigt – Kundmachung ausstehend'
}

/**
 * The „Stand" row of „Im Parlament": what parliament did with the Vorlage,
 * in one sentence. Built on `parliamentOutcome`, the function the bar's fact
 * line reads, so the row and the bar cannot disagree. A Beschluss that was
 * not promulgated reads as one whatever the status prose said; every other
 * „beschlossen" goes through `decidedStandDe`. Without a Vorlage it says
 * what a page without one never asks for: the lapsed sentence.
 */
export function parliamentStandDe(
  d: ParliamentFacts,
  today: string = todayIso(),
  /** Whose text it is: a Regierungsvorlage (every draft's), an Antrag of
   *  members or a committee's motion — both of the latter are „der Antrag". */
  item: ParliamentItem = 'rv',
): string {
  const outcome = parliamentOutcome(d) ?? 'lapsed'
  const e = d.enactment
  if (e?.bundesratObjection) return objectionStandDe(e, outcome, today, item)
  // A treaty: the Nationalrat approves it, it decides no text of its own
  // (Art. 50 B-VG) — never „unverändert beschlossen".
  if (e?.treaty && (outcome === 'decided' || outcome === 'unchanged' || outcome === 'amended')) return TREATY_APPROVED_DE[e.treaty]
  if (e?.treaty && (outcome === 'pending' || outcome === 'lapsed')) return TREATY_OPEN_DE[outcome][e.treaty]
  if (e && outcome === 'merged') return mergedStandDe(e, item).text
  return e && (outcome === 'decided' || promulgationState(e, today))
    ? decidedStandDe(e, today)
    : outcomeSentencesOf(item)[outcome]
}

/* ------------------------------------------------------------------ *
 * The Bundesrat's Einspruch (14.11.2026)
 *
 * An event inside the station Parlament, never a station: the Bundesrat
 * objects (Art. 42 B-VG), and the Nationalrat repeats its Beschluss, adopts a
 * changed text, or does not decide before its period ends. Every sentence
 * below is temporal and factual: what happened and when, never why, and no
 * party beyond what the vote row already names.
 * ------------------------------------------------------------------ */

/** The card's headline while the Einspruch stands (`enactmentStatusDe`). */
const OBJECTION_HEADLINE_DE = {
  open: 'Einspruch des Bundesrates',
  lapsed: 'Einspruch des Bundesrates – Gesetzgebungsperiode beendet',
} as const

/** The few words the rail's Parlament row adds after „im Bundesrat:
 *  Einspruch am …", per outcome; null adds none. */
const OBJECTION_FACT_DE: Record<BundesratObjection['outcome'], string | null> = {
  beharrung: 'Beharrungsbeschluss',
  'new-decision': 'geänderter Text beschlossen',
  pending: 'noch nicht entschieden',
  lapsed: 'GP beendet',
  unknown: null,
}

/** The headline where an Einspruch decides it, else null: without a
 *  Kundmachung, while the Nationalrat has not (readably) decided on it. */
export function objectionStatusDe(e: EnactmentInfo): string | null {
  const o = e.bundesratObjection
  if (!o || e.bgblNumber || !objectionUnresolved(o)) return null
  return o.outcome === 'lapsed' ? OBJECTION_HEADLINE_DE.lapsed : OBJECTION_HEADLINE_DE.open
}

/** What followed the Einspruch, as the rail's Parlament row says it after
 *  the step („im Bundesrat: Einspruch am …"): the Nationalrat's decision
 *  with its day where the record dates it („Beharrungsbeschluss am
 *  27.02.2020"), else the outcome's words alone; null where none is known. */
export function objectionFollowUpDe(o: BundesratObjection): string | null {
  const words = OBJECTION_FACT_DE[o.outcome]
  if (!words) return null
  const dated = (o.outcome === 'beharrung' || o.outcome === 'new-decision') && o.decidedAt
  return dated ? `${words} am ${formatDateDe(o.decidedAt!)}` : words
}

/* ------------------------------------------------------------------ *
 * The steps the rail's Parlament row lists (maintainer, 08.12.2026)
 *
 * „Parlament" stays ONE station of the rail. Not every bill passes every
 * body — the Bundesrat has no say on the budget, a Fristsetzung can skip
 * the committee, an Initiativantrag enters directly —, so stations for
 * Ausschuss, Nationalrat and Bundesrat would draw false „skipped" states,
 * the Länder have no second chamber, and `/wege` keeps five columns
 * (docs/decisions/ui.md, „The Parlament row lists the steps"). Instead the
 * row shows one line per step the item reached, in the order they
 * happened, each with its day, in the words of the sub-sections of „Im
 * Parlament" (`PARLIAMENT_PARTS_DE`), and the row's one link leads to the
 * latest step's sub-section (`parliamentStepAnchor`). A step that did not
 * happen gets no line.
 * ------------------------------------------------------------------ */

/** A step a Parlament row lists, and its words. */
export interface ParliamentStepFact {
  step: ParliamentStepKey
  text: string
}

const onDayDe = (iso: string | null | undefined): string => (iso ? ` am ${formatDateDe(iso)}` : '')

/**
 * The steps the item reached, from the dates the Vorlage's record carries —
 * never a guessed one: a step whose day is not read stands without it. In
 * the order they happened:
 *
 *   im Ausschuss seit 16.06.2026                 `committeeAssignedAt`, no report yet
 *   im Ausschuss: Bericht am 30.06.2026          `committeeReport`, `committeeReportedAt`
 *   erste Lesung am 11.06.2026                   only after any Zuweisung (on the same day
 *                                                the Zuweisung follows it); before or after
 *                                                the committee's line by their days
 *   im Nationalrat beschlossen am 07.07.2026     `decidedAt`; a treaty „genehmigt";
 *                                                also without a day where a Kundmachung
 *                                                or the house status proves the Beschluss
 *   im Bundesrat seit 25.09.2026                 arrived, undecided, the window open
 *   im Bundesrat: kein Einspruch am 15.07.2026   a decision read (`bundesratDecisions`);
 *                 Zustimmung / Beschluss          other forms, or only its day
 *   im Bundesrat: Einspruch am 19.12.2019        the Einspruch (`bundesratObjection`)
 *
 * Empty where none of them is known. Only the steps' own words: what a
 * step did to the text, the vote and how the procedure ended are the row's
 * (`parliamentLinesDe`). The Bundesrat is named „seit" by the same rule as
 * „Stand" (`decidedStandDe`), so the two never disagree about where the
 * text is.
 */
export function parliamentStepsDe(e: EnactmentInfo | null | undefined): ParliamentStepFact[] {
  if (!e) return []
  const steps: ParliamentStepFact[] = []

  const assigned = e.committeeAssignedAt ?? null
  const committee: ParliamentStepFact | null = e.committeeReport
    ? { step: 'ausschuss', text: `im Ausschuss: Bericht${onDayDe(e.committeeReportedAt)}` }
    : assigned ? { step: 'ausschuss', text: `im Ausschuss seit ${formatDateDe(assigned)}` } : null
  const firstReading = (e.debates ?? []).filter((d) => d.step === 'erste-lesung-nr' && d.date).at(-1)?.date ?? null
  const reading: ParliamentStepFact | null = firstReading && (!assigned || firstReading > assigned)
    ? { step: 'erste-lesung', text: `erste Lesung am ${formatDateDe(firstReading)}` }
    : null
  // The committee's line stands at its own day — the report's where it
  // reported, the Zuweisung's while it has not —, an undated one after the
  // first reading.
  const committeeDay = e.committeeReport ? e.committeeReportedAt ?? null : assigned
  if (committee && reading && committeeDay && committeeDay < firstReading!) steps.push(committee, reading)
  else steps.push(...[reading, committee].filter((s): s is ParliamentStepFact => s !== null))

  const decided = Boolean(e.decidedAt || e.bgblNumber) || houseOutcomeOf(e.houseStatus, e.houseStatusText) === 'decided'
  if (decided) steps.push({ step: 'nationalrat', text: `im Nationalrat ${e.treaty ? 'genehmigt' : 'beschlossen'}${onDayDe(e.decidedAt)}` })

  const objection = e.bundesratObjection
  const decisions = e.bundesratDecisions ?? []
  if (objection) {
    steps.push({ step: 'bundesrat', text: `im Bundesrat: Einspruch${onDayDe(objection.date)}` })
  } else if (decisions.length || e.bundesratDecidedAt) {
    const noObjection = decisions.find((d) => d.kind === 'kein-einspruch')
    const shown = noObjection ?? decisions[0]
    const word = noObjection ? 'kein Einspruch' : shown ? 'Zustimmung' : 'Beschluss'
    steps.push({ step: 'bundesrat', text: `im Bundesrat: ${word}${onDayDe(shown?.date ?? e.bundesratDecidedAt)}` })
  } else if (decided) {
    const since = atBundesratSince(e)
    if (since) steps.push({ step: 'bundesrat', text: `im Bundesrat seit ${formatDateDe(since)}` })
  }
  return steps
}

/** The step the item is at or last reached — the last of
 *  `parliamentStepsDe` —, or null where none is known. */
export function parliamentStepDe(e: EnactmentInfo | null | undefined): ParliamentStepFact | null {
  return parliamentStepsDe(e).at(-1) ?? null
}

/**
 * The step the rail's Parlament row leads to: the latest it lists, or null
 * where the procedure ended otherwise — rejected, withdrawn, merged,
 * recommitted, lapsed with its period —, where the row's last line is that
 * outcome's own words (`parliamentLinesDe`) and its link opens the section
 * (`parliamentStepAnchor`).
 */
export function parliamentRailStep(d: ParliamentFacts, today: string = todayIso()): ParliamentStepFact | null {
  const e = d.enactment
  if (!e) return null
  if (!e.bundesratObjection && !promulgationState(e, today)) {
    const outcome = parliamentOutcome(d)
    const running = outcome === 'unchanged' || outcome === 'decided' || outcome === 'pending' ||
      (outcome === 'amended' && (Boolean(e.bgblNumber) || !e.rvGpEnded))
    if (!running) return null
  }
  return parliamentStepDe(e)
}

/**
 * The row „Beschluss" of „Im Bundesrat" in „Im Parlament", in three parts so the
 * template can link the Einspruch's citation between them: „Der Bundesrat
 * hat am 19.12.2019 Einspruch erhoben" · „20 d.B." · „; der Nationalrat hat
 * seinen Beschluss am 27.02.2020 wiederholt (Beharrungsbeschluss)." `text` is
 * the whole sentence as plain text.
 */
export function bundesratRowDe(o: BundesratObjection): {
  lead: string
  ebr: { citation: string; url: string } | null
  tail: string
  text: string
} {
  const lead = o.date ? `Der Bundesrat hat am ${formatDateDe(o.date)} Einspruch erhoben` : 'Der Bundesrat hat Einspruch erhoben'
  const on = o.decidedAt ? ` am ${formatDateDe(o.decidedAt)}` : ''
  const tail = o.outcome === 'beharrung'
    ? `; der Nationalrat hat seinen Beschluss${on} wiederholt (Beharrungsbeschluss).`
    : o.outcome === 'new-decision'
      ? `; der Nationalrat hat${on} einen geänderten Text beschlossen.`
      : o.outcome === 'pending'
        ? '; der Nationalrat hat darüber noch nicht entschieden.'
        : o.outcome === 'lapsed'
          ? '; bis zum Ende der Gesetzgebungsperiode hat der Nationalrat darüber nicht entschieden.'
          : o.unknownCause === 'unmapped'
            ? '; was danach geschah, kann der Monitor aus dem Verlauf des Parlaments nicht lesen.'
            : '; was danach geschah, ist gerade nicht abrufbar.'
  return { lead, ebr: o.ebr, tail, text: `${lead}${o.ebr ? ` (${o.ebr.citation})` : ''}${tail}` }
}

/**
 * The „Stand" row where the Bundesrat objected: what the Nationalrat did
 * with the text before the Einspruch — never „Nationalrat und Bundesrat
 * haben beschlossen" —, and the Kundmachung's gap counted from the final
 * decision (`finalDecisionOf`). „Im Bundesrat" says the rest.
 */
function objectionStandDe(
  e: EnactmentInfo,
  outcome: NonNullable<ReturnType<typeof parliamentOutcome>>,
  today: string,
  item: ParliamentItem,
): string {
  const state = promulgationState(e, today)
  if (state === 'explicit') {
    return e.notPromulgated?.reason === 'formalfehler'
      ? 'Der Nationalrat hat den Text beschlossen; kundgemacht wurde er wegen eines Formalfehlers nicht.'
      : 'Der Nationalrat hat den Text beschlossen; kundgemacht wurde er nicht.'
  }
  if (state === 'overdue') {
    return `Der Nationalrat hat den Text beschlossen; kundgemacht ist er seit dem ${formatDateDe(finalDecisionOf(e) ?? '')} nicht.`
  }
  if (outcome === 'unchanged' || outcome === 'amended') {
    return outcomeSentencesOf(item)[outcome]
  }
  return DECIDED_TEXT_DE
}

/* The credit line under the frames of „Die Regierungsvorlage" and „Im
 * Parlament" (02.10.2026): both show Parliament's Verlauf of the
 * Regierungsvorlage, a history page, which the open data grant covers
 * (CC BY). One constant for both stations, so the licence claim is made in
 * one place. */
export const PARLIAMENT_HISTORY_SOURCES: SourceEntry[] = [{ what: 'Verlauf', publisher: 'parlament', terms: 'cc-by' }]

/** Empty slots are dropped rather than rendered, so a row never reads "· ·". */
const kept = (...facts: (string | null | undefined)[]): string[] =>
  facts.filter((f): f is string => Boolean(f))

/** A station's facts in lines (`Station.factLines`), its one home of them;
 *  an empty line is dropped, so no line stands blank. */
function lined(lines: readonly string[][]): Pick<Station, 'facts' | 'factLines'> {
  return { facts: [], factLines: lines.filter((l) => l.length > 0) }
}

/** A station's facts in lines: its `factLines`, or its `facts` as one line; none where it has none. */
export function stationLines(s: Pick<Station, 'facts' | 'factLines'>): string[][] {
  return s.factLines ?? (s.facts.length ? [s.facts] : [])
}

/** A station's facts as one list, whether it tells them in one line or in several. */
export function stationFacts(s: Pick<Station, 'facts' | 'factLines'>): string[] {
  return stationLines(s).flat()
}

/**
 * The Parlament row's lines where the item has a Vorlage's record
 * (maintainer, 08.12.2026): one line per step it reached, in the order
 * they happened (`parliamentStepsDe`), each with what that step did:
 *
 *   im Ausschuss: Bericht am 30.06.2026 · Text geändert
 *   im Nationalrat beschlossen am 07.07.2026 · ÖVP, SPÖ und NEOS dafür, GRÜNE dagegen
 *   (im Nationalrat unverändert beschlossen am … where Parliament changed nothing,
 *   im Nationalrat geändert beschlossen am … where the plenary changed the text)
 *   im Bundesrat: kein Einspruch am 15.07.2026
 *
 * „Text geändert" stands on the step that changed the text — the
 * committee's for the Ausschussfassung, the Nationalrat's for the
 * plenary's (`amendedStations`, read from the Vorlage that carries the
 * outcome, so the fact and the Kundmachung are about the same Vorlage) —,
 * „Text unverändert" on the Nationalrat's where the text list proves it
 * (`parliamentOutcome`), and nothing where the list is missing. The
 * third-reading vote stands on the Nationalrat's line: the record is null
 * until that reading happens, so the phrase appears exactly where there is
 * one. What followed an Einspruch stands on the Bundesrat's line.
 *
 * The last line, where the procedure ended otherwise, says how in the
 * outcome's own words: „abgelehnt", „zurückgezogen", „… miterledigt", „an
 * den Ausschuss zurückverwiesen", „GP beendet", or the Kundmachung's gap
 * („nicht kundgemacht", „seit … nicht kundgemacht"). Where neither a step
 * nor an ending is known, the one line is „in Behandlung".
 *
 * A step whose line is missing but whose act the record proves — a
 * changed text, a vote — gets its line without a day: „im Ausschuss",
 * „im Nationalrat". A treaty is approved, not decided (Art. 50 B-VG), and
 * no change fact stands beside it.
 */
function parliamentLinesDe(d: ParliamentFacts, e: EnactmentInfo, today: string): string[][] {
  const outcome = parliamentOutcome(d)
  const unpromulgated = promulgationState(e, today)
  const noPromulgation = e.notPromulgated ?? null
  const objection = e.bundesratObjection ?? null

  /** How the procedure ended where it ended otherwise than in a Kundmachung
   *  or a running Beschluss: the row's last line. An Einspruch's own
   *  outcome („GP beendet", „noch nicht entschieden") stands on the
   *  Bundesrat's line instead. */
  const ending: string[] | null = unpromulgated === 'overdue'
    ? [`seit ${formatDateDe(finalDecisionOf(e) ?? '')} nicht kundgemacht`]
    : unpromulgated === 'explicit' && objection
      ? ['nicht kundgemacht']
      : unpromulgated === 'explicit' && noPromulgation
        ? kept(
            noPromulgation.reason === 'formalfehler' ? 'nicht kundgemacht – Formalfehler' : 'nicht kundgemacht',
            noPromulgation.successorAntrag ? `neu eingebracht als Initiativantrag ${noPromulgation.successorAntrag.citation}` : null,
          )
        : objection
          ? null
          : outcome === 'rejected'
            ? ['abgelehnt']
            : outcome === 'withdrawn'
              ? ['zurückgezogen']
              : outcome === 'merged'
                ? [mergedDe(e.mergedWith ?? mergedWithCitation(e.houseStatusText)).replace(/^M/, 'm')]
                : outcome === 'recommitted'
                  ? ['an den Ausschuss zurückverwiesen']
                  : (outcome === 'pending' || outcome === 'amended' || outcome === 'lapsed') && !e.bgblNumber && e.rvGpEnded
                      ? ['GP beendet']
                      : null

  const lines = parliamentStepsDe(e).map((s) => ({ step: s.step, facts: [s.text] }))
  /** The step's line, or a new one without a day where the record proves
   *  the step but dates it nowhere — before the steps that follow it. */
  const lineOf = (step: 'ausschuss' | 'nationalrat') => {
    const found = lines.find((l) => l.step === step)
    if (found) return found
    const later: ParliamentStepKey[] = step === 'ausschuss' ? ['nationalrat', 'bundesrat'] : ['bundesrat']
    const at = lines.findIndex((l) => later.includes(l.step))
    const line = { step, facts: [step === 'ausschuss' ? 'im Ausschuss' : 'im Nationalrat'] }
    lines.splice(at < 0 ? lines.length : at, 0, line)
    return line
  }

  if (objection) {
    const followUp = objectionFollowUpDe(objection)
    if (followUp) lines.find((l) => l.step === 'bundesrat')?.facts.push(followUp)
  }
  // What each step did to the text — where today's sources say it, and
  // never beside an outcome that ended the procedure without a Beschluss.
  const ended = outcome === 'rejected' || outcome === 'withdrawn' || outcome === 'merged' || outcome === 'recommitted'
  if (!ended && !e.treaty) {
    const changedIn = amendedStations(d).stations
    if (changedIn.includes('ausschuss')) lineOf('ausschuss').facts.push('Text geändert')
    // The Nationalrat's word goes into its verb (maintainer, 08.12.2026):
    // „unverändert beschlossen" says what was decided and costs no fact of
    // its own; „Text unverändert" after the date read as if only the plenary
    // were meant. A line without „beschlossen" (no day, no decision read)
    // keeps the fact.
    const nationalratSays = (word: 'geändert' | 'unverändert') => {
      const line = lineOf('nationalrat')
      const head = line.facts[0] ?? ''
      if (head.startsWith('im Nationalrat beschlossen')) line.facts[0] = head.replace('im Nationalrat beschlossen', `im Nationalrat ${word} beschlossen`)
      else line.facts.push(`Text ${word}`)
    }
    if (changedIn.includes('plenum')) nationalratSays('geändert')
    else if (outcome === 'unchanged') nationalratSays('unverändert')
  }
  // A treaty's one vote stands where a law has its third reading's (26.12.2026). A motion's
  // refused report is not said here: „dafür" beside „abgelehnt" would need the words of its row.
  const vote = voteLineDe(e.vote ?? (e.plenaryDecision?.kind === 'genehmigung' ? e.plenaryDecision.vote : null))
  if (vote) {
    const nationalrat = lines.find((l) => l.step === 'nationalrat')
    if (nationalrat) nationalrat.facts.push(vote)
    else if (ending) ending.push(vote)
    else lineOf('nationalrat').facts.push(vote)
  }

  const out = [...lines.map((l) => l.facts), ...(ending ? [ending] : [])]
  return out.length ? out : [['in Behandlung']]
}

/**
 * What a page's Parlament and Bundesgesetzblatt stations need — the
 * outcome's record and the draft's few facts that bound it. A
 * Ministerialentwurf's page passes its `DraftDetail`; the page of a Vorlage
 * or Antrag without a Begutachtung passes its own record with `active`
 * false and no `motionPath` (10.11.2026), so both pages say the same thing
 * about the same stations.
 */
export type LaterStationFacts = Pick<DraftDetail, 'enactment' | 'textEvolution' | 'gpEnded' | 'active' | 'motionPath'>

/**
 * A Kundmachung's citation and, where its issue day was read, the day
 * (18.12.2026): „BGBl. I Nr. 50/2025", „14.03.2025", as a Verordnung's row
 * and a Land law's row carry it. Not read in time, the row keeps the number
 * alone: the number proves the Kundmachung, the day adds to it.
 */
function bgblFactsDe(number: string, day: string | null | undefined): string[] {
  return kept(bgblShort(number), day ? formatDateDe(day) : null)
}

/** The Parlament and Bundesgesetzblatt stations, out of `stations()`. */
export function laterStations(d: LaterStationFacts, today: string = todayIso()): [Station, Station] {
  const e = d.enactment

  /** A Gesetzesbeschluss that was not promulgated — Parliament's own stage (`explicit`) or the calendar past
   *  every measured Kundmachung (`overdue`). The same reading as the list
   *  row's (`promulgationState`). */
  const unpromulgated = e ? promulgationState(e, today) : null
  const successor = e?.successor ?? null

  const outcome = parliamentOutcome(d)
  /** Terminal: parliament is done with the text, in one direction or the
   *  other, so the station is `done` rather than `current` or `never`. */
  const houseDone =
    outcome === 'rejected' || outcome === 'withdrawn' || outcome === 'decided' || outcome === 'merged'
  /** No Kundmachung will follow — the one case where the last station is
   *  unreachable for a reason other than the end of the period. A
   *  Miterledigung too: the item itself is never promulgated. */
  const noBgblEver = outcome === 'rejected' || outcome === 'withdrawn' || outcome === 'merged'
  /** The period that bounds where the text now stands: the Vorlage's once
   *  there is one, the draft's while there is none (02.10.2026).
   *  Only the rows that can stand on either side of that line read it; the
   *  ones that are about the draft alone keep `d.gpEnded`. */
  const periodEnded = e ? e.rvGpEnded : d.gpEnded
  /** As in `stations()`: the Initiativantrag route of a draft. */
  const viaMotion = !e && !d.active && carriesDraft(d.motionPath) ? d.motionPath : null

  /** The Bundesrat's Einspruch (14.11.2026): an event of this station. It
   *  replaces the outcome word with the event and what followed, and keeps
   *  the station `current` only while the Nationalrat may still decide. */
  const objection = e?.bundesratObjection ?? null

  return [
    {
      id: 'parlament',
      name: 'Parlament',
      // No date of the station's own: parliament's dates are its steps'
      // (the Vorlage's record), each on its step's line below („im
      // Nationalrat beschlossen am …", 08.12.2026).
      state: !e
        ? viaMotion ? 'done' : d.gpEnded && !d.active ? 'never' : 'open'
        : objection && !e.bgblNumber && objection.outcome === 'pending'
          ? 'current'
          : e.bgblNumber || houseDone || unpromulgated || objection
            ? 'done'
            : e.rvGpEnded ? 'never' : 'current',
      // One line per step the item reached, then how the procedure ended
      // where it ended otherwise (08.12.2026, `parliamentLinesDe`). The
      // Antrag route of a draft without a Vorlage: the Antrag and its own
      // Einlangen, the one date this station has there.
      ...lined(e
        ? parliamentLinesDe(d, e, today)
        : viaMotion ? [[`${routeWordDe(viaMotion)} ${viaMotion.motion.citation}`, formatDateDe(viaMotion.motion.einlangen)]] : []),
      // Only where a changed text is ON THIS PAGE — `lastParliamentStation`,
      // not the fact line above it. Where parliament changed the text of a
      // sibling Vorlage the fact is true and the comparison still has
      // nothing to read, and a link to a comparison of nothing would be the
      // empty promise this model exists to avoid.
      comparison: lastParliamentStation(d)
        ? { id: 'parlament', question: PARLIAMENT_COMPARISON_QUESTION }
        : null,
    },
    {
      id: 'bgbl',
      // The Gazette, as the section it leads to („Im Bundesgesetzblatt"):
      // every row is its section's name without „Im". The lists said
      // „Kundgemacht" from 22.10.2026 while their tabs held Bund and Länder
      // together; since 10.12.2026 each list is one level and its tab says
      // the Gazette too (`draftStationLabel`).
      name: 'Bundesgesetzblatt',
      // The GP is the boundary here as it is for the Vorlage: while it runs a
      // law can still come, whatever the Frist says; once it is over, nothing.
      //
      // Two exceptions, both from the house status. A rejected or withdrawn
      // Vorlage will not be promulgated whatever the calendar says. And a
      // Beschluss outlives its period — the Kundmachung follows it, so the
      // station stays `open` even after the GP ended: XXVII/1435 d.B. was
      // decided in both chambers and carries no BGBl link, and „never" would
      // have been our claim, not a fact. It is still `open`, but since
      // 03.10.2026 its word no longer promises: past
      // `PROMULGATION_WINDOW_DAYS` the fact reads „nicht kundgemacht", not
      // „ausstehend".
      //
      // Where Parliament's record says the Beschluss was NOT promulgated, the
      // station is decided by that record: reached through the successor it
      // names, when that Antrag carries a Kundmachung — the number, the route
      // and the document in RIS —, otherwise `never`, with the station before
      // it saying why.
      // An Einspruch the Nationalrat let lapse with its period: no
      // Kundmachung can come, and the Parlament row says why. While it is
      // undecided the Kundmachung is still ahead („ausstehend", no promise).
      ...(objection && !e?.bgblNumber && objection.outcome === 'lapsed'
        ? { state: 'never' as const, facts: [] }
        : unpromulgated === 'explicit'
          ? successor?.bgblNumber
            ? {
                state: 'done' as const,
                facts: [...bgblFactsDe(successor.bgblNumber, successor.bgblDate), `über Initiativantrag ${successor.citation}`],
                ...(successor.bgblRisUrl
                  ? { source: { lead: null, href: successor.bgblRisUrl, label: 'Kundmachung im RIS' } }
                  : {}),
              }
            : { state: 'never' as const, facts: [] }
          : {
              state: e?.bgblNumber || viaMotion
                ? 'done' as const
                : noBgblEver
                  ? 'never' as const
                  : outcome === 'decided'
                    ? 'open' as const
                    : periodEnded ? 'never' as const : 'open' as const,
              // "ausstehend" while the chain can still continue; nothing at all
              // once it cannot, because the station before it already says why.
              facts: e?.bgblNumber
                ? bgblFactsDe(e.bgblNumber, e.bgblDate)
                : viaMotion
                  ? bgblFactsDe(viaMotion.motion.bgblNumber, viaMotion.motion.bgblDate)
                  : noBgblEver
                    ? []
                    : unpromulgated === 'overdue'
                      ? ['nicht kundgemacht']
                      : outcome === 'decided'
                        // A treaty approved in an ended period: a statement
                        // about our search, never „nicht kundgemacht"
                        // (decision of 14.11.2026, `TREATY_UNLISTED_DE`).
                        ? [e?.treaty && e.bgblUnread ? 'gerade nicht abrufbar' : e?.treaty && periodEnded ? TREATY_UNLISTED_DE : 'ausstehend']
                        : periodEnded
                          ? []
                          : ['ausstehend'],
            }),
      comparison: null,
    },
  ]
}

export function stations(d: DraftDetail, ctx: StationContext = {}, today: string = todayIso()): Station[] {
  const e = d.enactment

  /** The head of the old chain, as a fact of the draft that produces it. */
  const changes = ctx.createsNewLaw
    ? 'neues Gesetz'
    : ctx.amendedLawCount === 1
      ? 'ändert 1 Gesetz'
      : ctx.amendedLawCount
        ? `ändert ${ctx.amendedLawCount} Gesetze`
        : null

  const fristStart = draftFristStart(d)
  const fristLine = fristLineDe(fristStart, d.deadline, d.active)

  /** The Initiativantrag route: no Vorlage, and the text reached the house
   *  and the Bundesgesetzblatt anyway (`motionPath.ts`). Only where the
   *  Antrag carries the draft; a partial match stays a sentence on the page
   *  and moves no station. */
  const viaMotion = !e && !d.active && carriesDraft(d.motionPath) ? d.motionPath : null

  /** Another draft's Vorlage names this one (`NamedInRv`); the server lets it
   *  through only where there is no Vorlage, no Antrag route and the Frist
   *  is over. */
  const named = !e && !viaMotion ? (d.namedInRv ?? null) : null

  /** The RV's date with its distance to the Fristende as an apposition —
   *  one fact, not two, so the row does not grow a third middot. */
  // „noch vor Beginn der Begutachtung" and „am Tag des Fristbeginns" are
  // about the Begutachtung's start, so they follow the Frist's start
  // (28.11.2026), not Einlangen.
  const latency = e ? afterFristDe(d.deadline, e.rvDate, fristStart) : null
  const rvWhen = e
    ? e.rvDate
      ? latency ? `${formatDateDe(e.rvDate)}, ${latency}` : formatDateDe(e.rvDate)
      : e.rvCitation
    : null

  const n = d.statements.total
  const count = n === 0
    ? d.active ? 'noch keine Stellungnahmen' : 'keine Stellungnahmen'
    : n === 1
      ? '1 Stellungnahme'
      : `${formatNumberDe(n)} Stellungnahmen`

  /** The Vorlage's own count, bare. It said „zur Vorlage" until 01.10.2026,
   *  so that two bare counts in two rows would not read as one number said
   *  twice; since both stand last in their rows, under the station names
   *  „Begutachtung" and „Regierungsvorlage", the row names whose count it is.
   *  Zero is not stated: most Vorlagen get none, and a row that said so on
   *  every page would be noise where it is not a finding. */
  const rvN = ctx.rvStatementTotal ?? 0
  const rvCount = rvN === 0
    ? null
    : rvN === 1
      ? '1 Stellungnahme'
      : `${formatNumberDe(rvN)} Stellungnahmen`

  return [
    {
      id: 'entwurf',
      name: 'Entwurf',
      state: 'done',
      facts: kept(formatDateDe(d.arrivedAt), changes),
      // A new law has nothing to be held against, so its question is what
      // it regulates, answered by its own text (23.11.2026, `NewLawSection`).
      comparison: { id: 'vorschlag', question: ctx.createsNewLaw ? 'Was regelt der Entwurf?' : 'Was ändert der Entwurf?' },
    },
    {
      id: 'begutachtung',
      name: 'Begutachtung',
      state: d.active ? 'current' : 'done',
      // The countdown deliberately stays with the badge and the CTA —
      // repeating "Noch 1 Tag" here put the same three words on the page
      // three times. The bar carries the date, and since 16.09.2026 the
      // LENGTH of the Frist with it: how long a ministry gave is the fact
      // that separates a consultation from a formality, and it was the one
      // thing five dates on this card left the reader to work out.
      //
      // The Frist first and the count last, in every state, as on every
      // row: the station's own fact, then how many took part (01.10.2026).
      // Until then the count led once the Frist had closed, so the two
      // counts on the card — here and „zur Vorlage" — stood at opposite
      // ends of their rows, and the row changed shape with the state.
      facts: kept(...fristLine, count),
      comparison: null,
    },
    {
      id: 'rv',
      name: 'Regierungsvorlage',
      state: e || named ? 'done' : d.active ? 'open' : d.gpEnded || viaMotion ? 'never' : 'current',
      // "bisher keine" is temporal, never accusatory (framing rule), and it
      // is only claimed once the Frist has ended — while it runs the
      // Vorlage is simply not due yet. Once the GP itself is over the
      // temporal word would mislead the other way, and the boundary becomes
      // the state.
      facts: e
        ? kept(rvWhen, rvCount)
        : d.active
          ? ['ausstehend']
          : viaMotion
            ? [motionRouteFactDe(viaMotion)]
            : named
              ? [namedInRvFactDe(named.rv.citation)]
              : d.gpEnded
                ? ['keine – GP beendet']
                : kept(
                    'bisher keine',
                    d.handoff?.date ? `seit ${formatDateDe(d.handoff.date)} beim Ministerium` : null,
                  ),
      // The step into an Initiativantrag that carried the draft (22.12.2026):
      // its comparison stands in this station's section too.
      comparison: e
        ? { id: 'begutachtung', question: 'Was sich nach der Begutachtung geändert hat' }
        : viaMotion && motionComparedOnDraftRoot(d.motionRecord?.kind)
          ? { id: 'begutachtung', question: lawStationPairQuestion('me', 'antrag') }
          : null,
    },
    /* A draft another Vorlage names ends its bar here (14.11.2026): drawn
     * hollow, Parlament and Bundesgesetzblatt read as still ahead of THIS
     * draft, while the Vorlage that carries it went on without it — its
     * stations are the linked draft's, and the Regierungsvorlage section
     * says where they stand. */
    ...(named ? [] : viaMotion && d.motionRecord ? motionStations(d, viaMotion, d.motionRecord, today) : laterStations(d, today)),
  ]
}

/**
 * The Parlament and Bundesgesetzblatt stations of a draft whose text a
 * motion carried whole, once the motion's record is there (22.12.2026,
 * `MotionRecord`): read from that record as the motion's own page reads
 * it, so the rows say what „Im Parlament" and „Im Bundesgesetzblatt" below
 * say — the motion's arrival first, then each step, the Kundmachung with
 * its day. Without the record (an older payload) the rows keep the route's
 * two facts (`laterStations`).
 */
function motionStations(d: DraftDetail, path: MotionPath, record: MotionRecord, today: string): [Station, Station] {
  const later = laterStations({ enactment: record.enactment, textEvolution: record.textEvolution, gpEnded: d.gpEnded, active: false, motionPath: null }, today)
  return motionEntersParliament(later, [`${routeWordDe(path)} ${path.motion.citation}`, formatDateDe(path.motion.einlangen)])
}

/**
 * The card's opening line on the page of a Vorlage or Antrag without a
 * Begutachtung — the words a draft's page uses
 * once its Vorlage exists (`enactmentStatusDe`).
 */
export function vorlageStatusDe(d: VorlageDetail, today: string = todayIso()): string {
  // A Regierungsvorlage, an Antrag, a committee's or the Bundesrat's motion
  // with a BGBl. I number became a law. A treaty did not — its Kundmachung,
  // in BGBl. III or (an Art.-15a-Vereinbarung) I, is no „Gesetz" (step 5 of
  // 14.11.2026).
  if (d.enactment.bgblNumber) return d.enactment.treaty ? 'Kundgemacht' : 'Gesetz geworden'
  return enactmentStatusDe(d, today)
}

/**
 * The first station of a law without a draft: „Begutachtung", in
 * one fact and a short reason. `pale` — none took place, or none can be
 * told — draws it hollow and grey (state `never`), never as a verdict; a
 * Begutachtung that took place is an ordinary station. It replaced the
 * sentence that stood above the card, so the page says it once.
 */
export function begutachtungStation(facts: string[], trail: 'walked' | 'not-walked' | 'unknown'): Station {
  return trail === 'walked'
    ? { id: 'begutachtung', name: 'Begutachtung', state: 'done', facts, comparison: null }
    : { id: 'begutachtung', name: 'Begutachtung', state: 'never', facts, comparison: null, trail }
}

/**
 * The Bund's: none (`withoutBegutachtung`) — „ohne Begutachtung · kein
 * Ministerialentwurf", the grammar of Salzburg's (`landLawBegutachtungFacts`): the fact, then its reason; the committee's own (`committeeConsultation`) — an
 * ordinary station with the committee, the day and the institutions
 * written to; anything else — the list's evidence did not arrive in time,
 * or the item is one the list does not class (an open Vorlage of class
 * `unknown`, a link typed by hand) — pale, „nicht feststellbar". Never
 * „keine" without the list's evidence.
 */
function vorlageBegutachtung(d: VorlageDetail): Station {
  const c = d.committeeConsultation
  if (c) {
    return begutachtungStation(kept(
      'Ausschussbegutachtung',
      c.committee,
      c.date ? `beschlossen am ${formatDateDe(c.date)}` : null,
      c.invited > 0 ? `${formatNumberDe(c.invited)} ${c.invited === 1 ? 'Stelle' : 'Stellen'} angeschrieben` : null,
    ), 'walked')
  }
  // An Initiativantrag or a committee's motion that carries consulted
  // drafts' text (decision of 14.11.2026, `carriedDraftsDe`; the
  // committee's motion since 04.12.2026, and before its parent: the motion's
  // own text is the stronger evidence; several drafts since 05.12.2026): the
  // Begutachtung as reached for the drafts the Antrag carries whole;
  // „nicht feststellbar" where only parts of drafts stand in it — the rest
  // may be text nobody consulted. The sentence naming the drafts is the
  // frame's row (`entwurfFrameView`); the station names them by number
  // alone, each linked to its draft's Begutachtung (22.12.2026): a motion
  // keeps its own page only where it is not one draft (`soleCarriedDraft`:
  // a bundle, a motion mostly of other laws, a committee's motion), and the
  // rail is where its reader asks what became of the consultation. The
  // linked line is the station's only fact, so the drafts are named once.
  const carried = carriedDraftsDe(d)
  if (carried) {
    if (!carried.whole.length) return begutachtungStation([...CARRIED_PART_FACTS_DE], 'unknown')
    return {
      ...begutachtungStation([], 'walked'),
      followUp: {
        before: `${draftNounDe(carried.whole.length)} `,
        links: carried.wholeDrafts.map((x) => ({ href: `${x.path}#${SECTION_ID.begutachtung}`, label: x.citation })),
        after: '',
      },
    }
  }
  // A committee's motion whose parent went through a Begutachtung
  // (`relatedConsultedDe`, 14.11.2026): the station says that, linking the
  // draft — never „ohne Begutachtung", never that no draft is evidenced,
  // and never that the committee's text is the consulted one.
  const consulted = d.itemKind === 'ausschussantrag' ? relatedConsultedDe(d.relatedItems) : null
  if (consulted) return { ...begutachtungStation([...RELATED_CONSULTED_FACTS_DE], 'unknown'), followUp: consulted }
  const related = d.itemKind === 'ausschussantrag' ? relatedFollowUpDe(d.relatedItems) : null
  // Only where the list classed the law `none` (`skippedLaws`; for a
  // committee's motion decision of 14.11.2026) — else „nicht feststellbar".
  // The budget procedure (10.12.2026): the class the list's row and
  // `/zahlen` name, pale as a station without a Begutachtung; what it means
  // opens under the rail (`bedingungen-budgetverfahren`).
  if (d.budgetProcedure) return begutachtungStation([LAW_ROUTE_DE.exempt], 'not-walked')
  if (d.withoutBegutachtung) {
    const none = begutachtungStation(['ohne Begutachtung', 'kein Ministerialentwurf'], 'not-walked')
    return related ? { ...none, followUp: related } : none
  }
  const unknown = begutachtungStation(['nicht feststellbar', 'ob ein Ministerialentwurf vorausging, ist hier nicht belegt'], 'unknown')
  // A committee's motion links what Parliament says it relates to („Bezug
  // zu": the Regierungsvorlage or Antrag it came out of), where the monitor
  // has a page for it.
  return related ? { ...unknown, followUp: related } : unknown
}

/** What only the page's lazy requests can tell `vorlageStations`. */
export interface VorlageStationContext {
  createsNewLaw?: boolean
  amendedLawCount?: number
  /** Stellungnahmen to the Nationalrat on the item; undefined while unknown. */
  statementTotal?: number | null
  /** Whether the page shows „Was ändert der Entwurf?" (a Vorlage's own
   *  Textgegenüberstellung); the first station links it only then. */
  showsAnnex?: boolean
}

/**
 * The stations of a law that came to the Nationalrat without a Begutachtung
 * (10.11.2026): the item itself, then Parlament and Bundesgesetzblatt exactly
 * as a draft's page has them (`laterStations`, same record, same words).
 *
 * A Begutachtung station first since 10.11.2026 (the owner's
 * decision), replacing the sentence above the card: pale where none took
 * place or none can be told — grey, hollow, no verdict colour —, ordinary
 * where the committee consulted (`vorlageBegutachtung`). Until then the bar
 * had none, for fear a row „keine" would read as a reproach; the pale state
 * is the answer to that fear, and the sentence it replaces said the same
 * fact a second time.
 *
 * A Regierungsvorlage (and a treaty's Vorlage) is the station `rv` and names
 * itself by what the item is. A motion is not (16.11.2026, maintainer's
 * decision): until then the third station carried its name („Initiativantrag",
 * „Ausschussantrag"), while `/wege` drew „entfällt" there and the list filed
 * motions under „Parlament". Now the third station is „Regierungsvorlage",
 * pale with its reason („keine · Antrag eines Ausschusses", `noRvReasonDe`),
 * and the motion's arrival — its kind and its Einlangen — is the first fact
 * of „Parlament", with what the item's row carried (what it changes, its
 * comparison, the Stellungnahmen count). The same position count as before.
 */
export function vorlageStations(d: VorlageDetail, ctx: VorlageStationContext = {}, today: string = todayIso()): Station[] {
  return [vorlageBegutachtung(d), ...vorlageItemStations(d, ctx, today)]
}

function vorlageItemStations(d: VorlageDetail, ctx: VorlageStationContext, today: string): Station[] {
  const changes = ctx.createsNewLaw
    ? 'neues Gesetz'
    : ctx.amendedLawCount === 1
      ? 'ändert 1 Gesetz'
      : ctx.amendedLawCount
        ? `ändert ${ctx.amendedLawCount} Gesetze`
        : null
  const n = ctx.statementTotal ?? 0
  const count = n === 0 ? null : n === 1 ? '1 Stellungnahme' : `${formatNumberDe(n)} Stellungnahmen`
  const arrival = d.arrivedAt ? formatDateDe(d.arrivedAt) : d.citation
  const own = ctx.showsAnnex && !ctx.createsNewLaw ? { id: 'vorschlag' as const, question: 'Was ändert der Entwurf?' } : null
  const later = laterStations({ enactment: d.enactment, textEvolution: d.textEvolution, gpEnded: d.gpEnded, active: false, motionPath: null }, today)
  const noRv = noRvReasonDe(d)
  if (!noRv) {
    return [
      { id: 'rv', name: itemCopyDe(d).word, state: 'done', facts: kept(arrival, changes, count), comparison: own },
      ...later,
    ]
  }
  // A motion (16.11.2026): no Regierungsvorlage, pale with its reason, and
  // the motion enters at „Parlament" — its kind and Einlangen first, then
  // what it changes, the count last as on every row, all on the line of
  // its arrival; then the house's record, a line per step (08.12.2026).
  // The station was reached the day the motion arrived, so a motion that
  // lapsed with its period is `done` there („GP beendet"), not `never`.
  const [parlament, bgbl] = motionEntersParliament(later, kept(itemCopyDe(d).word, arrival, changes, count))
  return [
    { id: 'rv', name: 'Regierungsvorlage', state: 'never', facts: ['keine', noRv], comparison: null, trail: 'not-walked' },
    { ...parlament, ...(own ? { arrivalComparison: own } : {}) },
    bgbl,
  ]
}

/**
 * A motion's Parlament and Bundesgesetzblatt stations (16.11.2026): the
 * motion enters at „Parlament", its arrival the station's first line, then
 * the house's record a line per step. The station was reached the day the
 * motion arrived, so a motion that lapsed with its period is `done` there
 * („GP beendet"), not `never`. On the motion's own page
 * (`vorlageItemStations`) and, since 22.12.2026, on the page of a draft the
 * motion carries whole (`stations()`, `MotionRecord`), so both say the same.
 */
function motionEntersParliament([parlament, bgbl]: [Station, Station], arrival: string[]): [Station, Station] {
  return [
    {
      ...parlament,
      state: parlament.state === 'never' || parlament.state === 'open' ? 'done' : parlament.state,
      ...lined([arrival, ...stationLines(parlament)]),
    },
    bgbl,
  ]
}

/**
 * The same bar for a Verordnungsentwurf: three stations, the Verordnung path
 * of `/wege` (`app/utils/wege.ts`) — Entwurf · Begutachtung · Bundesgesetzblatt II.
 *
 * It had no bar until 26.09.2026, and for a reason that held until the
 * 19th: the monitor did not follow a Verordnung past its Frist, and a last
 * station that is permanently „unbekannt" is a promise, not a map. Since the
 * BGBl-II match it is followed, and a card saying „Station 2 von 3" in words
 * where the other half of the corpus draws its stations had become the
 * counter the Ministerialentwurf's bar dropped on 18.09.2026.
 *
 * No station for the Erlassung: the Ressort's decision is not published, the
 * Kundmachung is the act that reports it — the reasoning that already folded
 * Kundmachung into the law's Bundesgesetzblatt row.
 *
 * THE LAST ROW KEEPS THE OUTCOME'S ASYMMETRY. `ausstehend` and `keine` both
 * stand on the station as `current` — the procedure is with the Ressort, as
 * a Ministerialentwurf without Vorlage is — but only `keine` says „nicht
 * gefunden", and it says it about our search, with the way to check beside
 * it. A bare hollow dot after 180 days would read as the verdict the
 * headline deliberately does not give (`regulationStatusDe`).
 *
 * `outcome` null is „not determined yet", never „not kundgemacht": the row
 * then says nothing and keeps its state for the screen reader.
 */
export function regulationStations(
  r: Pick<RisConsultation, 'startedAt' | 'deadline' | 'active'>,
  outcome: BgblOutcome | null,
): Station[] {
  const o = outcome
  const bgbl: Pick<Station, 'state' | 'facts' | 'source'> = r.active || o?.state === 'begutachtung'
    ? { state: 'open', facts: ['ausstehend'] }
    : o?.state === 'kundgemacht' && o.nummer
      ? {
          state: 'done',
          facts: kept(
            bgblShort(o.nummer),
            o.datum
              ? kept(formatDateDe(o.datum), daysAfterFristDe(o.days)).join(', ')
              : null,
          ),
          // No link out since 21.10.2026: the Kundmachung, its citation and
          // the geltende Fassung stand in „Im Bundesgesetzblatt" on the
          // page, and the row links there — as the law's row does.
        }
      : o?.state === 'ausstehend'
        // It names the usual span, because without it the absence after six
        // weeks looks like a finding and is none (median 57 days).
        ? { state: 'current', facts: ['bisher keine Kundmachung', 'üblich sind rund zwei Monate nach Fristende'] }
        : o?.state === 'keine'
          ? {
              state: 'current',
              facts: ['keine Kundmachung gefunden'],
              source: {
                // How we search (Titel, Ressort, Datum) went on 30.09.2026;
                // that the search is ours and misses some is what keeps
                // „nicht gefunden" from reading as „gibt es nicht".
                lead: 'unsere Suche findet nicht jede –',
                href: 'https://www.ris.bka.gv.at/Bgbl-Auth/',
                label: 'im RIS nachsehen',
              },
            }
          : { state: 'open', facts: [] }

  return [
    {
      id: 'entwurf',
      name: 'Entwurf',
      state: 'done',
      facts: kept(r.startedAt ? formatDateDe(r.startedAt) : null),
      comparison: { id: 'vorschlag', question: 'Was ändert der Entwurf?' },
    },
    {
      id: 'begutachtung',
      name: 'Begutachtung',
      state: r.active ? 'current' : 'done',
      // No count beside the Frist: nobody publishes who filed on these —
      // the card says so once, under the bar, instead of a „0" here.
      facts: fristLineDe(r.startedAt, r.deadline, r.active),
      comparison: null,
    },
    {
      id: 'bgbl',
      // Not „Bundesgesetzblatt II": the citation under it says which part.
      name: 'Bundesgesetzblatt',
      comparison: null,
      ...bgbl,
    },
  ]
}

/**
 * A Land's draft in the card's words (22.10.2026). Where the monitor follows
 * the draft past its Begutachtung (`stage` present — Oberösterreich's
 * Gesetze, from the Landtag's own record), the headline names the furthest
 * station as the Bund's does; elsewhere only the Begutachtung is known, and
 * the line says no more than that.
 *
 * „Bisher keine Regierungsvorlage" may stand here for the reason it may on a
 * Ministerialentwurf: the Landtag's record is the complete list, not a
 * search of ours.
 */
export function landStatusDe(d: Pick<LandConsultation, 'active' | 'stage' | 'kind' | 'fristUnknown' | 'lgblSearch'>): string {
  if (d.active) return 'In Begutachtung'
  const s = d.stage
  if (d.fristUnknown && (s === undefined || s === 'unknown' || (s?.via === 'suche' && s.station !== 'bgbl'))) {
    // No Frist where the monitor reads (Steiermark's interface, where it gives none): not even „In
    // Begutachtung", which a draft from a year ago would claim. No Frist
    // published (Tirol): whether it still runs, nobody can say here.
    return d.fristUnknown === 'outOfScope' ? 'Frist unbekannt' : 'In Begutachtung, Frist unbekannt'
  }
  if (s === undefined || s === 'unknown') return 'Begutachtung beendet'
  // Our own find: the evidenced outcome goes to the top, a miss never does
  // (`regulationStatusDe`) — „Begutachtung beendet" above.
  if (s?.via === 'suche') return d.kind === 'gesetz' ? 'Gesetz geworden' : 'Kundgemacht'
  if (!s) return 'Bisher keine Regierungsvorlage'
  if (s.station === 'bgbl') return d.kind === 'gesetz' ? 'Gesetz geworden' : 'Kundgemacht'
  // Where the stations are our join of the Land's lists (`joined`, Kärnten),
  // the last one found is said, and nothing about what has not come: the
  // Kundmachung may stand in RIS under a title our search missed. Nor where
  // RIS did not answer: the Land's page can be behind it (Vorarlberg).
  if (s.station === 'parlament') return s.joined || d.lgblSearch === 'nicht-abrufbar' ? 'Im Landtag beschlossen' : 'Beschlossen – Kundmachung ausständig'
  return s.joined ? 'Regierungsvorlage beschlossen' : 'Im Landtag'
}

/** Where a reader checks a Land's Landesgesetzblatt for themselves. */
function risLgblSearchUrl(land: LandCode): string {
  return `https://www.ris.bka.gv.at/Ergebnis.wxe?Abfrage=LgblAuth&Bundesland=${encodeURIComponent(LAND_NAME[land])}`
}

/**
 * The last row where the Land records nothing after the Begutachtung, and
 * the monitor searched the Landesgesetzblatt itself (`matchLgbl`).
 *
 * The asymmetry of the Bund's Verordnungen (`regulationStations`): a find
 * stands as done, with the number and the date, and the section below says
 * whose finding it is; a miss says „nicht gefunden" about our search, with
 * the way to check beside it — never „nicht kundgemacht".
 */
function searchedRow(
  d: Pick<LandConsultation, 'land' | 'active' | 'startedAt' | 'deadline' | 'placedAt' | 'stage' | 'stageGap' | 'lgblSearch' | 'lgblRefuted' | 'fristUnknown' | 'fristGap'>,
  noteHref: string | null,
): Pick<Station, 'state' | 'facts' | 'source' | 'followUp'> {
  const s = d.stage
  if (s && s !== 'unknown' && s.via === 'suche') {
    return { state: 'done', facts: kept(s.detail, s.date ? formatDateDe(s.date) : null) }
  }
  if (d.active) return { state: 'open', facts: ['ausstehend'] }
  const ris = risLgblSearchUrl(d.land)
  // Without a Frist the Begutachtung may still run: a miss is „noch keine", and not where the draft stands.
  if (d.fristUnknown && d.lgblSearch === 'nicht-gefunden') {
    return { state: 'open', facts: ['noch keine Kundmachung gefunden'], source: { lead: null, href: ris, label: 'im RIS nachsehen' } }
  }
  switch (s === 'unknown' ? 'nicht-abrufbar' : d.lgblSearch) {
    case 'nicht-gefunden':
      // The Land remarks something under the draft, which may be the reason (ooe-v201747: „wurde nicht
      // realisiert"): the row leads there, before anyone searches RIS. What it says is not read.
      if (noteHref) {
        return { state: 'current', facts: ['keine Kundmachung gefunden'], followUp: { before: '', links: [{ href: noteHref, label: 'Hinweis des Landes zum Entwurf →' }], after: '' } }
      }
      return {
        state: 'current',
        facts: ['keine Kundmachung gefunden'],
        source: { lead: 'unsere Suche findet nicht jede –', href: ris, label: 'im RIS nachsehen' },
      }
    case 'widerlegt':
      // The search found one with a like title, and the texts say it is not
      // this draft's (`texts/kundmachung.ts`): a miss — naming what was set
      // aside, for the reader who finds it in RIS by the same title.
      return {
        state: 'current',
        facts: ['keine Kundmachung gefunden'],
        source: {
          lead: `${d.lgblRefuted ?? 'Das Landesgesetzblatt gleichen Titels'} hat einen ähnlichen Titel, seine Regierungsvorlage aber einen anderen Text –`,
          href: ris,
          label: 'im RIS nachsehen',
        },
      }
    case 'vor-ris':
      // Before 2015 RIS holds no authentic Landesgesetzblatt to search.
      return {
        state: 'open',
        facts: ['vor 2015, nicht im RIS durchsuchbar'],
        source: { lead: null, href: ris, label: 'im RIS nachsehen' },
      }
    case 'nicht-abrufbar':
      return { state: 'open', facts: [gapLabelDe('Stand', landStageGapKind(d.stageGap))], source: { lead: null, href: ris, label: 'im RIS nachsehen' } }
    default: {
      // Not searched (`lgblSearchDay`): the Land gives no date to search from. A date that stands elsewhere is no such gap of the Land.
      const undated = !d.startedAt && !d.deadline && !d.placedAt && d.fristUnknown !== 'outOfScope' && d.fristGap !== 'outOfScope'
      return {
        state: 'open',
        facts: [GAP_LEAD_DE.outOfScope],
        source: { lead: undated ? 'das Land nennt kein Datum, und unsere Suche braucht eines –' : null, href: ris, label: 'im RIS nachsehen' },
      }
    }
  }
}

/**
 * The bar for a Land's draft, on every Land's page.
 *
 * Where a record of the Landtag stands behind the draft: the Bund's five
 * stations with „Landtag" in place of „Parlament" and „Landesgesetzblatt" in
 * place of „Bundesgesetzblatt". The record is the Land's own (Oberösterreich's
 * Gesetze), or — for a Kundmachung the texts decided — what RIS links to that
 * Landesgesetzblatt: its Regierungsvorlage, the committee's report, the
 * Beschluss (Salzburg, `salzburgLandtag`, 23.10.2026; until then the bar drew
 * three rows over a page with sections for all five). The stage names the
 * furthest station; `steps`, the record with its station steps tagged, dates
 * the rows before it.
 *
 * Elsewhere three rows, the third the monitor's own search of the
 * Landesgesetzblatt (`searchedRow`): a find, or which kind of miss, with
 * the Land's hit list in RIS to check it (verified 22.10.2026: it filters by
 * Bundesland). Not two rows — a bar that stops at the Begutachtung claims
 * the procedure ends there. A find of the title search alone never unlocks
 * the five rows: nothing then says there was a Vorlage.
 *
 * A row carries a comparison where the page has it (`comparisons`, the
 * server's `LandDraftDetail.comparisons`): the Vorlage the step after the
 * Begutachtung, the Landtag the committee's (Oberösterreich) or the way to
 * the Kundmachung (Salzburg). `statementCount` is the Land's published
 * Stellungnahmen; null where the Land publishes none or its page could not
 * be read — then the row says nothing rather than „keine". `bundleCount` the
 * Land's files that bundle Stellungnahmen (`LandDraftDetail.statementBundles`,
 * 14.12.2026): named beside the count, never added to it. `chainGap` where
 * the monitor's own join stopped (`LandDraftDetail.chainGap`, Steiermark):
 * the Landtag's row says whether its search did not answer, found several
 * or found none.
 *
 * `enacted` where the Land names the Landesgesetzblatt under the draft and
 * nothing of the way there (Burgenland, 26.12.2026): a law then has the rows
 * of a law's page (`wayToLgbl`), so no Vorlage is marked reached that RIS
 * does not name; a Verordnung passes no Landtag and has the
 * Landesgesetzblatt alone. `noteHref`: where on the page the Land's remark
 * on the draft stands, if it has one (`LandDraftDetail.landNote`).
 *
 * A stage nobody can say (`'unknown'`) over a record that holds steps keeps
 * those steps as reached, and the first row without one says whose gap it is
 * (`LandConsultation.stageGap`, Vorarlberg, 26.12.2026).
 *
 * The further laws of one draft (`furtherLaws`) have no rows of their own:
 * their numbers stand beside the first one's, and what is left to say of
 * them (`furtherLawsDe`) on a line of its own at the row where the first
 * stands (`docs/decisions/ui.md`).
 */
export function landStations(
  d: LandRailDraft,
  ...rest: [statementCount?: number | null, steps?: readonly LandProcedureStep[] | null, comparisons?: readonly (readonly [LandTextStation, LandTextStation])[], bundleCount?: number, chainGap?: LandChainGap | null, enacted?: LandEnacted | null, noteHref?: string | null]
): Station[] {
  const rows = landRows(d, ...rest)
  const further = d.active ? null : furtherLawsDe(d)
  const at = further ? markedStation(rows) : null
  return rows.map((s) => (further && s.id === at ? { ...s, ...lined([...stationLines(s), [further]]) } : s))
}

type LandRailDraft = Pick<LandConsultation, 'land' | 'active' | 'startedAt' | 'deadline' | 'placedAt' | 'stage' | 'stageGap' | 'lgblSearch' | 'lgblRefuted' | 'fristUnknown' | 'fristGap' | 'furtherLaws'>

function landRows(
  d: LandRailDraft,
  statementCount: number | null = null,
  steps: readonly LandProcedureStep[] | null = null,
  comparisons: readonly (readonly [LandTextStation, LandTextStation])[] = [],
  bundleCount = 0,
  chainGap: LandChainGap | null = null,
  enacted: LandEnacted | null = null,
  noteHref: string | null = null,
): Station[] {
  const bundles = bundleCount === 1 ? '1 Sammeldatei' : `${formatNumberDe(bundleCount)} Sammeldateien`
  const count = statementCount === null
    ? null
    : bundleCount && !statementCount
      ? `${bundles} veröffentlicht`
      : statementCount === 0
        ? d.active ? 'noch keine veröffentlicht' : 'keine veröffentlicht'
        : `${formatNumberDe(statementCount)} ${statementCount === 1 ? 'Stellungnahme' : 'Stellungnahmen'}${bundleCount ? ` und ${bundles}` : ''} veröffentlicht`
  const head: Station[] = [
    {
      id: 'entwurf',
      name: 'Entwurf',
      state: 'done',
      facts: kept(d.startedAt ? formatDateDe(d.startedAt) : null),
      comparison: null,
    },
    {
      id: 'begutachtung',
      name: 'Begutachtung',
      // Without a Frist (`fristUnknown`) the Begutachtung is where the draft is known to stand, until a later station says otherwise.
      state: d.active || (d.fristUnknown && d.fristUnknown !== 'outOfScope' && !(d.stage && d.stage !== 'unknown')) ? 'current' : 'done',
      // A closed draft's Frist is gone from some registers (Salzburg): no
      // „keine Frist angegeben", which would blame the Land for our gap.
      // The length alone, no level: the Regelfall of six weeks is the
      // Bund's (§ 9 Abs. 3 WFA-Grundsatz-Verordnung binds its organs), and
      // „Volle Frist" stood here until 29.11.2026 against the list, which
      // never marked a Land's row.
      facts: kept(...(d.deadline ? fristLineDe(d.startedAt, d.deadline, d.active, false) : d.fristUnknown ? ['Frist unbekannt'] : []), count),
      comparison: null,
    },
  ]

  const s = d.stage
  if (enacted && s && s !== 'unknown' && s.detail) {
    const lgbl = { route: enacted.route, decidedAt: enacted.decidedAt, nr: s.detail, date: s.date }
    return [...head, ...(enacted.by === 'landtag' ? wayToLgbl(lgbl, steps ?? [], comparisons) : [lgblRow(lgbl)])]
  }
  const linkedByRis = !!s && s !== 'unknown' && s.via === 'suche' && s.certainBy !== undefined && (steps?.some((st) => st.station === 'rv') ?? false)
  const order: StationId[] = ['rv', 'parlament', 'bgbl']
  const lastStep = s === 'unknown' ? Math.max(...(steps ?? []).map((st) => (st.station ? order.indexOf(st.station) : -1)), -1) : -1
  if (s === undefined || (s === 'unknown' && lastStep < 0) || (s !== 'unknown' && s?.via === 'suche' && !linkedByRis)) {
    return [...head, { id: 'bgbl', name: 'Landesgesetzblatt', comparison: null, ...searchedRow(d, noteHref) }]
  }

  const known = s === 'unknown' ? null : s
  const reached = known ? order.indexOf(known.station) : lastStep
  /* Each reached row dates itself from its own step of the record
     (`LandProcedureStep.station`); the stage knows only the furthest. The
     Vorlage says how it stood to the Frist, in the Bund row's words — a
     Vorlage before the Fristende is the finding, not its date. */
  const reachedFacts = (id: StationId): string[] => {
    const step = steps?.find((st) => st.station === id)
    const date = step?.date ?? (id === known?.station ? known.date : null)
    if (id === 'rv') {
      const span = afterFristDe(d.deadline, date, d.startedAt)
      // Salzburg's Vorlage is known by its Beilage, Vorarlberg's by its number, not by the day of arrival.
      const beilage = /\bNr\s+\d+ der Beilagen\b|\bNr\. \d+\/\d{4}\b/.exec(step?.label ?? '')?.[0] ?? null
      return kept(date ? (span ? `${formatDateDe(date)}, ${span}` : formatDateDe(date)) : beilage)
    }
    // A Beschluss the Land records without its day (Vorarlberg) is still said.
    if (id === 'parlament' && step && !date) return ['beschlossen']
    return kept(id === known?.station ? stageLawsDe(d) : null, date && !(id === 'bgbl' && severalLgbl(d)) ? formatDateDe(date) : null)
  }
  const after = (id: StationId): Pick<Station, 'state' | 'facts' | 'source' | 'joinEnd'> => {
    const i = order.indexOf(id)
    if (i <= reached) return { state: 'done', facts: reachedFacts(id) }
    if (d.active || i > reached + 1) return { state: 'open', facts: [] }
    const ris = { href: risLgblSearchUrl(d.land), label: 'im RIS nachsehen' }
    if (!known && s === 'unknown') {
      return { state: 'current', joinEnd: true, facts: [gapLabelDe('Stand', landStageGapKind(d.stageGap))], source: { lead: null, ...ris } }
    }
    // A Landesgesetzblatt that could not be read is no „bisher keine Kundmachung".
    const unread: Pick<Station, 'state' | 'facts' | 'source'> = { state: 'current', facts: [gapLabelDe('Stand', 'unavailable')], source: { lead: null, ...ris } }
    // After a station of our own join (`joined`, Kärnten, Steiermark): what
    // the join and the search did not find, said as theirs — as
    // `searchedRow` says it; a search that did not answer, or found several,
    // is no miss.
    if (known?.joined) {
      if (id === 'bgbl') {
        return d.lgblSearch === 'nicht-abrufbar'
          ? { ...unread, joinEnd: true }
          : { state: 'current', joinEnd: true, facts: ['keine Kundmachung gefunden'], source: { lead: 'unsere Suche findet nicht jede –', ...ris } }
      }
      const gap = chainGap?.station === 'parlament' ? chainGap.kind : null
      const fact = gap === 'unavailable'
        ? gapLabelDe('Beschluss', 'unavailable')
        : gap === 'ambiguous' ? 'mehrere Beschlüsse, keiner zugeordnet' : 'kein Beschluss gefunden'
      return { state: 'current', joinEnd: true, facts: [fact] }
    }
    if (id === 'bgbl' && d.lgblSearch === 'nicht-abrufbar') return unread
    // The next station after the last one reached: where the text is now.
    return {
      state: 'current',
      facts: [id === 'rv' ? 'bisher keine' : id === 'parlament' ? 'in Behandlung' : 'bisher keine Kundmachung'],
    }
  }
  /* The comparisons the station produced, as on the Bund's bar — those the
     page shows (`comparisons`), in the questions their sections ask. Read
     off the record until 23.10.2026, which offered Salzburg's Landtag the
     committee's comparison its page does not have. */
  const offers = (from: LandTextStation, to: LandTextStation) => comparisons.some(([a, b]) => a === from && b === to)
  const pair = landtagPairOf(comparisons)
  const landtagTo: LawStationId | null = pair === 'lgbl' ? 'bgbl' : pair
  return [
    ...head,
    {
      id: 'rv',
      name: 'Regierungsvorlage',
      comparison: offers('entwurf', 'rv') ? { id: 'begutachtung', question: lawStationPairQuestion('me', 'rv') } : null,
      ...after('rv'),
    },
    {
      id: 'parlament',
      name: 'Landtag',
      comparison: landtagTo ? { id: 'parlament', question: landStationPairQuestion('rv', landtagTo) } : null,
      ...after('parlament'),
    },
    { id: 'bgbl', name: 'Landesgesetzblatt', comparison: null, ...after('bgbl') },
  ]
}

/**
 * Where the text is now: the station the procedure stands on, and once it
 * stands on none, the last one it reached. Exactly one per bar — this is
 * what the yellow dot marks.
 */
/** What one row of the rail says: its visible facts, and the word only a
 *  screen reader hears where it shows none. */
export interface RailSpeech {
  /** Behind a station the text has not reached, or past where the monitor's own join stopped (`joinEnd`), so it shows nothing. */
  silent: boolean
  /** The visible facts, one array per line (`Station.factLines`); empty
   *  where the row shows none. */
  lines: string[][]
  /** „ausstehend" or „nicht erreicht" where the row shows no fact — the
   *  state in words, never the hollow dot alone. */
  announce: string | null
}

/**
 * The rail's display rule (`SpineRail.vue`), pure so it can be tested: only
 * the NEXT station that has not happened says anything; the ones behind it
 * fall silent and keep their state in sr-only words.
 *
 * A station that WAS reached speaks even behind one that was not — the
 * Initiativantrag route skips the Vorlage and still reaches the house and
 * the Bundesgesetzblatt (30.09.2026). And the pale Begutachtung of a law
 * without a draft (`trail`, 10.11.2026) silences nothing: it is a route the
 * law did not take, not a station the text is stuck before. Until
 * 14.11.2026 it did, on every page of a Vorlage or Antrag: the
 * Bundesgesetzblatt row showed nothing and announced „ausstehend" while the
 * Parlament row above it said „seit … nicht kundgemacht" — the screen
 * reader heard a promise the page had withdrawn.
 *
 * Past the row where the monitor's own join stopped (`joinEnd`, a Land's
 * „kein Beschluss gefunden"), a row says nothing, to the eye and to the ear:
 * what did not come is not found, never pending. Until 17.12.2026 the
 * Landesgesetzblatt row there announced „ausstehend".
 */
export function railSpeech(list: readonly Station[]): RailSpeech[] {
  const reached = (s: Station) => s.state === 'done' || s.state === 'current'
  return list.map((s, i) => {
    const before = list.slice(0, i)
    const pastJoin = !reached(s) && before.some((earlier) => earlier.joinEnd)
    const silent = pastJoin || (!reached(s) && before.some((earlier) => !reached(earlier) && !earlier.trail))
    const lines = silent ? [] : stationLines(s)
    return {
      silent,
      lines,
      announce: lines.length || pastJoin ? null : s.state === 'open' ? 'ausstehend' : s.state === 'never' ? 'nicht erreicht' : null,
    }
  })
}

export function markedStation(list: Station[]): StationId | null {
  const current = list.find((s) => s.state === 'current')
  if (current) return current.id
  const done = list.filter((s) => s.state === 'done')
  return done[done.length - 1]?.id ?? null
}

/* There was a `stationPositionDe` here that rendered „Station 2 von 5" on
 * the detail page, on the claim that the mark otherwise rode on colour
 * alone. Removed 18.09.2026, because none of that claim survived contact
 * with the three things that carry it already:
 *
 *  - `reached` states form a PREFIX of the list, so the marked station is
 *    always the last row the bar sets in `font-medium text-ink`. That
 *    boundary is weight, not colour. (One exception since 30.09.2026: the
 *    Initiativantrag route skips the Vorlage row, and the headline names
 *    that route in words — „Gesetz geworden – als Initiativantrag".)
 *  - `procedureStatusDe` heads the same card and names the station in
 *    words — that is the sentence that takes the mark off colour.
 *  - The bar is an <ol> with `aria-current="step"`, so assistive tech
 *    announces the position per row without being told.
 *
 * What was left was a number counting the list the reader is looking at,
 * for a line of card height. If it ever comes back, it belongs ON the
 * marked row, not above or below the list. */

/** How a Land law's route number is cited (RIS's field): „EZ 1409/1" as it stands, a bare number as „Nr. 36". */
export function landRouteNumberDe(number: string): string {
  return /^EZ\b/.test(number) ? number : `Nr. ${number}`
}

/**
 * The first text compared with the Kundmachung, where the page offers that
 * comparison: the Regierungsvorlage, or on a law's page an Initiativantrag
 * (`texts/stations.ts`). Its section is „Im Landtag", and the rail's
 * Landtag row links it.
 */
export function landFirstTextToLgbl(comparisons: readonly (readonly [LandTextStation, LandTextStation])[]): 'rv' | 'antrag' | null {
  return comparisons.find((p): p is readonly ['rv' | 'antrag', 'lgbl'] => (p[0] === 'rv' || p[0] === 'antrag') && p[1] === 'lgbl')?.[0] ?? null
}

/** What a law's rows after the Begutachtung are drawn from: RIS's fields, or the Land's line. */
type EnactedLaw = Pick<LandLaw, 'route' | 'decidedAt' | 'nr'> & { date: string | null }

/** The Landesgesetzblatt, reached. Its day is missing where RIS does not hold it. */
const lgblRow = (law: Pick<EnactedLaw, 'nr' | 'date'>): Station =>
  ({ id: 'bgbl', name: 'Landesgesetzblatt', state: 'done', facts: kept(law.nr, law.date ? formatDateDe(law.date) : null), comparison: null })

/**
 * The rows between the Begutachtung and the Landesgesetzblatt of a law that
 * stands in it: how it came to the Landtag, where RIS states it (no row
 * where it does not; „Im Landtag" says so), the Beschluss, the
 * Kundmachung. For the page of a law without a draft and for a draft whose
 * Land names its Landesgesetzblatt (`LandEnacted`).
 */
function wayToLgbl(
  law: EnactedLaw,
  steps: readonly LandProcedureStep[],
  comparisons: readonly (readonly [LandTextStation, LandTextStation])[],
): Station[] {
  const out: Station[] = []
  const r = law.route
  if (r) {
    const step = steps.find((s) => s.station === 'rv')
    const beilage = /\bNr\s+\d+ der Beilagen\b/.exec(step?.label ?? '')?.[0] ?? (r.number ? landRouteNumberDe(r.number) : null)
    out.push({
      id: 'rv',
      name: r.kind === 'vorlage' ? 'Regierungsvorlage' : 'Initiativantrag',
      state: 'done',
      facts: kept(beilage),
      comparison: null,
    })
  }
  const toLgbl = landFirstTextToLgbl(comparisons)
  out.push({
    id: 'parlament',
    name: 'Landtag',
    state: 'done',
    facts: kept(law.decidedAt ? `beschlossen am ${formatDateDe(law.decidedAt)}` : null),
    comparison: toLgbl ? { id: 'parlament', question: lawStationPairQuestion(toLgbl === 'antrag' ? 'antrag' : 'rv', 'bgbl') } : null,
  })
  out.push(lgblRow(law))
  return out
}

/**
 * The bar of a Landesgesetz without a draft in the register: the
 * stations RIS dates, in the Land draft's words — the route where RIS
 * states it (a Regierungsvorlage, or an Initiativantrag under its own
 * name, as on the Bund's page of a law without a Begutachtung), the
 * Landtag's Beschluss, the Landesgesetzblatt — after a first station
 * „Begutachtung" that says what is known about one, pale where nothing or
 * nothing certain is (`landLawBegutachtungFacts`). No Entwurf row.
 */
export function landLawStations(
  law: Pick<LandLaw, 'land' | 'route' | 'decidedAt' | 'nr' | 'date' | 'begutachtung' | 'registerCovers' | 'registerUnreadable'>,
  steps: readonly LandProcedureStep[] = [],
  comparisons: readonly (readonly [LandTextStation, LandTextStation])[] = [],
  /** The draft the law came of beside another (`LandLawDetail.secondOf`), which has the Begutachtung on its page. */
  draft: { title: string; path: string } | null = null,
): Station[] {
  const b = landLawBegutachtungFacts(law)
  return [
    {
      ...begutachtungStation(b.facts, !b.pale ? 'walked' : law.begutachtung.kind === 'none' ? 'not-walked' : 'unknown'),
      ...(draft ? { followUp: { before: 'zum Entwurf ', links: [{ href: draft.path, label: `„${landShortTitle(draft.title) ?? draft.title}“` }], after: '' } } : {}),
    },
    ...wayToLgbl(law, steps, comparisons),
  ]
}
