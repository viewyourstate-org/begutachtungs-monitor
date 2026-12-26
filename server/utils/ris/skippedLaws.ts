/**
 * Which federal laws of one Gesetzgebungsperiode reached the
 * Bundesgesetzblatt without a Begutachtung — the rows behind the chip „Ohne
 * Begutachtung" on the Bund's list
 * (`docs/research/begutachtung-uebersprungen.md`).
 *
 * PURE MODULE — relative imports only, so vitest and the measurement script
 * (`scripts/corpus/ohneBegutachtung.ts`) run the same classification.
 *
 * THE UNIT IS THE BGBl I NUMBER, read from RIS, not from Parliament's detail
 * records. RIS keys every Teil-I law by its period and the items it enacts
 * (`BgblAuth.Gesetzgebungsperiode`, `Regierungsvorlage`, `Initiativantrag`),
 * so one period's laws are a filter over the Jahrgang pages the Verordnung
 * join already caches — no detail call per Gegenstand, which is what the
 * offline memo paid (≈ 280 for GP XXVIII). A law reachable from two items
 * (a Vorlage whose Ausschuss absorbed an Antrag) is one record and one row.
 *
 * FOUR CLASSES, decided in this order — and every doubt falls towards
 * saying nothing:
 *
 *  - `consulted` — a Ministerialentwurf stands behind it: one of its
 *    Vorlagen is linked from a draft's stage record (any period's draft —
 *    a carry-over names the next period's Vorlage), its number is the one a
 *    draft's chain reached, or one of its Anträge carries a consulted
 *    draft's text (`ANTRAG_PATHS`, any `draftShare`: being in the table at
 *    all means a consulted text stands in the Antrag). Wins over everything
 *    when a record names several items.
 *  - `exempt` — the budget procedure (`shared/utils/budgetExempt.ts`): the
 *    hand-kept table, plus one title rule for the years nobody curated.
 *  - `unknown` — none of the above, and the claim cannot be carried: an
 *    Antrag in which a part of a consulted draft's text stands
 *    (`ANTRAG_PARTIAL`, below the table's „belegt" step), a
 *    plausible preceding draft by title (`findPrecedingDraft`, the open
 *    Vorlagen' check), a check that could not run (a list unread, an item
 *    Parliament's list does not hold), a committee's motion whose „Bezug
 *    zu" parent was consulted (`related-consulted`), or no carrying item at
 *    all. Says nothing, counts nowhere.
 *  - `none` — everything else. Only these become rows, and only these are
 *    counted.
 *
 * WHAT THE LABEL CAN CLAIM: that no Ministerialentwurf we can find preceded
 * the law — a procedural fact, never a reproach. There is no general legal
 * duty to hold a Begutachtung (`BUND_DUTY_DE`), and Stellungnahmen to the
 * Nationalrat stay possible on every Vorlage and Antrag (§ 23b GOG-NR).
 * WHAT IT CANNOT: a draft whose title changed beyond the threshold and whose
 * text took a route the stage records do not link (roughly one in ten such
 * histories, the calibration in `precedingDraft.ts`), or a draft of the
 * period before that the title check does not see. Neither the title nor the
 * wording gives a safe join for a draft rewritten before its Vorlage: of the
 * 64 laws through an unlinked Vorlage in GP XXVII and XXVIII none carries a
 * draft and three hold a part of one (04.12.2026).
 */
import type { MotionPath, CommitteeConsultation, DraftSummary, LawWithoutBegutachtung, MotionRoute, OtherFederalLaw } from '../../../shared/types'
import type { AntragWording } from '../../../shared/utils/antragWording'
import { budgetExemptReason } from '../../../shared/utils/budgetExempt'
import { GP_STARTS, gpEndedOn, periodAgainstSource } from '../../../shared/utils/gp'
import { findPrecedingDraft } from '../parliament/precedingDraft'
import type { BgblRecord } from './bgblJoin'
import { committeeMotionsOfRecord } from './bgblVorlage'

/**
 * The first day the authentic Bundesgesetzblatt in RIS (`BgblAuth`) holds.
 * Measured 15.11.2026: 0 hits for 1995 and for 2003, 878 for 2004. A year
 * before it reads as empty, not as missing, so it is never read.
 */
export const BGBL_AUTH_FROM = '2004-01-01'

/**
 * The Jahrgänge a period's laws can be issued in: from the year it convened
 * to the year after it ended (a Beschluss of its last weeks is promulgated
 * in the next period), never past the running one. Null where the calendar
 * has no row for the period, and for a period that ended before
 * `BGBL_AUTH_FROM`: its laws are not in the source, and fifty empty years
 * would answer as „none". A period that only began before it (XXII) keeps
 * its years, the early ones read as empty.
 */
export function yearsOfPeriod(gp: string, today: string): number[] | null {
  const start = GP_STARTS[gp]
  if (!start) return null
  const now = Number(today.slice(0, 4))
  if (periodAgainstSource(gp, BGBL_AUTH_FROM) === 'before') return null
  const end = gpEndedOn(gp)
  const last = Math.min(now, end ? Number(end.slice(0, 4)) + 1 : now)
  const out: number[] = []
  for (let y = Number(start.slice(0, 4)); y <= last; y++) out.push(y)
  return out
}

/** One item of list 101 as the check reads it — a Vorlage or an Antrag. */
export interface ParliamentItem {
  inr: number
  /** „253 d.B.", „408/A". */
  citation: string
  title: string
  /** Einlangen, ISO; '' when upstream has no sortable date. */
  date: string
}

/** An item a committee's motion names under „Bezug zu" (`relatedItemsOf`). */
export interface RelatedRef {
  gp: string
  /** Parliament's type: `I`, `A`, `GAA`, … — only `I` and `A` are checked. */
  ityp: string
  inr: number
  /**
   * For an `I` or `A` parent, what its own record says: true where it names
   * its Ministerialentwurf (`preconst`) or its committee invited written
   * Stellungnahmen (an Ausschussbegutachtung, `readCommitteeConsultation`);
   * false where it shows neither; absent where it was not read — then the
   * check did not run.
   */
  consulted?: boolean
}

/**
 * One committee's motion (`BUA`, „Bericht und Antrag") of list 101, with the
 * items its own record names under „Bezug zu" — `undefined` where that record
 * could not be read: then the check did not run (`unchecked`).
 */
export interface AusschussantragItem extends ParliamentItem {
  related: readonly RelatedRef[] | undefined
  /** The committee that moved it, from its record's description (`committeeOfDescription`, 18.12.2026); absent where not read. */
  committee?: string
}

/**
 * One motion of the Bundesrat (`GABR`, or `GABR13` from a third of its
 * members) of list 101 (14.11.2026). RIS keys the law such a motion became
 * by its d.B. number in `Regierungsvorlage` (BGBl. I Nr. 44/2015 ⇒ 452,
 * GABR XXV), and the Bundesgesetzblatt prints „RV 452" — list 101's
 * document type is what tells it from a Regierungsvorlage.
 */
export interface BundesratsantragItem extends ParliamentItem {
  variant: 'bundesrat' | 'drittel'
}

/** What the classification reads, gathered by the caller. */
export interface SkippedLawsInput {
  gp: string
  /** Teil-I records of every Jahrgang the period can reach; filtered here. */
  records: readonly BgblRecord[]
  /**
   * The drafts' chains of every period that can point into `gp` — its own
   * and the one before (carry-over). What is read: the Vorlagen each stage
   * record links (`rvLinks`) and the Kundmachung the chain reached.
   */
  chains: readonly { rvLinks?: readonly { gp: string; inr: number }[]; bgblNumber?: string | null }[]
  /**
   * `ANTRAG_PATHS` — by draft period, then draft number; for the running
   * period the live match on top (`routePathsService.ts`). A path with
   * `route: 'ausschussantrag'` names the Ausschussbericht that carried a
   * committee's motion (04.12.2026).
   */
  motionPaths: Readonly<Record<string, Readonly<Record<number, MotionPath>>>>
  /**
   * `ANTRAG_PARTIAL` — by the Antrag's period: Anträge in which a part of a
   * consulted draft's text stands, below the „belegt" step. A doubt, so
   * such a law says nothing (`partial-text`). Optional: absent means none.
   */
  antragPartial?: Readonly<Record<string, readonly number[]>>
  /** The same for the committees' motions, by Ausschussbericht number (04.12.2026). Optional: absent means none. */
  ausschussPartial?: Readonly<Record<string, readonly number[]>>
  /** List 101's Regierungsvorlagen of `gp`; null where the list could not be read. */
  vorlagen: readonly ParliamentItem[] | null
  /** List 101's selbständige Anträge of `gp`; null where unread. */
  antraege: readonly ParliamentItem[] | null
  /** List 81 of `gp`; null where unread. */
  drafts: readonly DraftSummary[] | null
  /**
   * The chains of `drafts`, by draft number (10.12.2026): what each draft's
   * own record says it became. For an Initiativantrag, a draft whose chain
   * links a Vorlage of its own, not this law's, is no plausible predecessor
   * by title (`wentElsewhere`, `precedingDraftOf`). Optional: absent, or a
   * draft without an entry, means the title alone decides, as before.
   */
  draftChains?: Readonly<Record<number, DraftChainLinks | undefined>>
  /**
   * What the wording check of Anträge read, by period
   * (`ANTRAG_WORDING`, 13.12.2026). A draft that went
   * elsewhere is skipped for an Antrag only where this shows the check
   * covered the pair (`wordingClears`). Optional: absent, the title decides.
   */
  antragWording?: Readonly<Record<string, AntragWording | undefined>>
  /**
   * List 101's committee motions (`BUA`) of `gp` that a record of the period
   * names as its Ausschussbericht, each with its „Bezug zu"
   * (14.11.2026); null where the list is unread. Optional: absent means the
   * caller did not look, and a law that could be one says nothing.
   */
  ausschussantraege?: readonly AusschussantragItem[] | null
  /**
   * List 101's motions of the Bundesrat of `gp` (14.11.2026); null where the
   * list is unread. Optional: absent means the caller did not look, and a
   * law whose `Regierungsvorlage` number is no Vorlage says nothing.
   */
  bundesratsantraege?: readonly BundesratsantragItem[] | null
}

/** The item a row is about — the one whose page it links. */
export interface CarryingItem {
  /** A Regierungsvorlage, an Initiativantrag, a committee's own motion
   *  (`BUA`) or a motion of the Bundesrat (`GABR`/`GABR13`), the last two
   *  since 14.11.2026. */
  kind: 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag'
  inr: number
  citation: string
  /** Who moved a motion of the Bundesrat; absent on every other kind. */
  variant?: 'bundesrat' | 'drittel'
  /** The committee that moved a committee's motion (18.12.2026); absent where not read. */
  committee?: string
}

/**
 * Why a law says nothing. `related-consulted` (14.11.2026): a law from a
 * committee's motion whose „Bezug zu" parent — a Regierungsvorlage a draft's
 * stage record links, or an Antrag that carries a consulted draft's text,
 * in full or in part — went through a Begutachtung. The committee's text may
 * be that text, changed or not; nobody here can tell, so nothing is said.
 */
export type UnknownReason = 'preceding-draft' | 'partial-text' | 'unchecked' | 'no-item' | 'mentions' | 'related-consulted'

export type SkippedClass =
  | { kind: 'consulted'; via: 'vorlage' | 'bgbl' | 'antrag' | 'ausschussantrag' }
  /* `item` and `title` (10.12.2026): the item the law came as, where the
   * period's lists hold it — the row under „Alle Arten" links it
   * (`FederalLawsOfPeriod.others`). Absent where none is known. */
  | { kind: 'exempt'; reason: string; item?: CarryingItem; title?: string }
  | { kind: 'unknown'; reason: UnknownReason; item?: CarryingItem; title?: string }
  | { kind: 'none'; item: CarryingItem; title: string }
  /** No draft either — but the Nationalrat's committee itself invited written
   *  Stellungnahmen (Ausschussbegutachtung, `readCommitteeConsultation`). */
  | { kind: 'committee'; item: CarryingItem; title: string; consultation: CommitteeConsultation }

export interface ClassifiedLaw {
  record: BgblRecord
  class: SkippedClass
}

/** „BGBl. I Nr. 14/2026" and „Bundesgesetzblatt I Nr. 14/2026" → „I 14/2026"; null for anything else. */
export function bgblIKey(nummer: string | null | undefined): string | null {
  const m = /\bI\s+Nr\.\s*(\d+)\s*\/\s*(\d{4})/.exec(nummer ?? '')
  return m ? `I ${m[1]}/${m[2]}` : null
}

/** What `wentElsewhere` reads of a draft's chain. */
export type DraftChainLinks = { rvLinks?: readonly { gp: string; inr: number }[]; bgblNumber?: string | null }

/**
 * Did this draft go its own way (10.12.2026)? True only where its own record
 * links at least one Vorlage, none of them `vorlagen` of period `gp`, and its
 * chain reached a Kundmachung that is not `lawNumber`. A draft without a
 * known Vorlage stays a candidate: it may have been carried by any law, and
 * the title is the only evidence there is. So does one whose Vorlage did not
 * become law: an Antrag may then carry its text (171/ME → 1435 d.B., then
 * 2962/A with the same title as BGBl. I Nr. 18/2023). One draft with two
 * Vorlagen is covered where Parliament's stage record links both; one that
 * links only the other is the remainder this cannot see.
 */
export function wentElsewhere(chain: DraftChainLinks | undefined, gp: string, vorlagen: readonly number[], lawNumber: string): boolean {
  const links = chain?.rvLinks ?? []
  if (!links.length) return false
  if (links.some((l) => l.gp === gp && vorlagen.includes(l.inr))) return false
  const own = bgblIKey(chain?.bgblNumber)
  return own !== null && own !== bgblIKey(lawNumber)
}

/**
 * Did the wording check cover this pair and find no provision of the draft
 * in the Antrag (13.12.2026)? True only where both texts were read and
 * judged, and no passage of `SHARED_PASSAGE` words stands in both. A draft
 * that exists only as a PDF was never read (40/ME XXVII against 1113/A),
 * and a passage can stand in an Antrag whose share stays below the floor
 * (459/A XXVIII, 58 words of 43/ME at 12.5 %): in both, the check says
 * nothing, and the title keeps its doubt.
 */
export function wordingClears(wording: AntragWording | undefined, antrag: number, draft: number): boolean {
  if (!wording) return false
  return wording.motions.includes(antrag) && wording.drafts.includes(draft) && !(wording.sharedPassage[String(antrag)] ?? []).includes(draft)
}

/**
 * The title check. For an Initiativantrag (`antrag`, its number) without
 * the drafts whose own record shows they went elsewhere (`wentElsewhere`)
 * and whose text the wording check read beside the Antrag's and found no
 * provision of in it (`wordingClears`): the title then adds no evidence. A
 * Regierungsvorlage and a committee's motion have no such check in a closed
 * period, and the title is their only one: 939 d.B. XXVII, matched by title,
 * holds 30 % of a draft's text, and this rule would clear it.
 */
function precedingDraftOf(item: { title: string; date: string | null }, input: SkippedLawsInput, antrag: number | null, vorlagen: readonly number[], lawNumber: string): DraftSummary | null {
  const chains = input.draftChains
  const wording = input.antragWording?.[input.gp]
  const skip = antrag !== null && chains
    ? (d: DraftSummary) => d.gp === input.gp && wentElsewhere(chains[d.inr], input.gp, vorlagen, lawNumber) && wordingClears(wording, antrag, d.inr)
    : undefined
  return findPrecedingDraft(item, input.drafts ?? [], skip)
}

/** Is this record a federal law of period `gp`? The corpus, before anything is classified. */
export function isLawOfPeriod(r: BgblRecord, gp: string): boolean {
  return r.teil === 'Teil1' && r.typ === 'Bundesgesetz' && r.gp === gp
}

/** The signals that say a draft stands behind a law, prepared once per period. */
interface ConsultedIndex {
  vorlagen: Set<string>
  bgbl: Set<string>
  antraegeOfPeriod: Set<number>
  antragBgbl: Set<string>
  /** Ausschussberichte of the period whose committee's motion carries a consulted text. */
  ausschussOfPeriod: Set<number>
}

function consultedIndex(input: SkippedLawsInput): ConsultedIndex {
  const vorlagen = new Set<string>()
  const bgbl = new Set<string>()
  for (const chain of input.chains) {
    for (const link of chain.rvLinks ?? []) vorlagen.add(`${link.gp}/${link.inr}`)
    const key = bgblIKey(chain.bgblNumber)
    if (key) bgbl.add(key)
  }
  const ofPeriod = Object.values(input.motionPaths[input.gp] ?? {})
  const antraegeOfPeriod = new Set(ofPeriod.filter((p) => p.route !== 'ausschussantrag').map((p) => p.motion.inr))
  const ausschussOfPeriod = new Set(ofPeriod.filter((p) => p.route === 'ausschussantrag').map((p) => p.motion.inr))
  // The table is keyed by the DRAFT's period; an Antrag of the next one is
  // still recognised by the Kundmachung it names.
  const antragBgbl = new Set<string>()
  for (const byDraft of Object.values(input.motionPaths)) {
    for (const path of Object.values(byDraft)) {
      if (path.route === 'ausschussantrag') continue
      const key = bgblIKey(path.motion.bgblNumber)
      if (key) antragBgbl.add(key)
    }
  }
  return { vorlagen, bgbl, antraegeOfPeriod, antragBgbl, ausschussOfPeriod }
}

function consultedVia(r: BgblRecord, gp: string, idx: ConsultedIndex): 'vorlage' | 'bgbl' | 'antrag' | 'ausschussantrag' | null {
  if (r.regierungsvorlagen.some((inr) => idx.vorlagen.has(`${gp}/${inr}`))) return 'vorlage'
  const key = bgblIKey(r.nummer)
  if (key && idx.bgbl.has(key)) return 'bgbl'
  if (r.initiativantraege.some((inr) => idx.antraegeOfPeriod.has(inr))) return 'antrag'
  if (r.initiativantraege.length && key && idx.antragBgbl.has(key)) return 'antrag'
  // The committee's own motion that carries a draft's text (04.12.2026,
  // 129/ME XXVIII → 684 d.B.): only for a law RIS keys by the report alone.
  if (committeeMotionsOfRecord(r).some((inr) => idx.ausschussOfPeriod.has(inr))) return 'ausschussantrag'
  return null
}

/** The period's lists as maps, built once by `classifySkippedLaws`. */
interface PeriodMaps {
  vorlagen: Map<number, ParliamentItem> | null
  antraege: Map<number, ParliamentItem> | null
  ausschussantraege: Map<number, AusschussantragItem> | null
  bundesratsantraege: Map<number, BundesratsantragItem> | null
}

/**
 * The committee's motion a record without a Vorlage and an Antrag carries:
 * its Ausschussbericht number, where list 101 says that number is a `BUA` of
 * the period. RIS keys such a law by that number alone (BGBl. I Nr.
 * 156/2024 ⇒ 14 d.B.); for every other law the field names the committee's
 * report on the Vorlage or Antrag, which list 101 does not hold as a `BUA`.
 * `undefined` where the list is unread and the record names a report: the
 * check did not run.
 */
function ausschussantragOf(r: BgblRecord, maps: PeriodMaps): AusschussantragItem | null | undefined {
  if (!r.ausschussberichte?.length) return null
  if (!maps.ausschussantraege) return undefined
  for (const inr of r.ausschussberichte) {
    const bua = maps.ausschussantraege.get(inr)
    if (bua) return bua
  }
  return null
}

/**
 * Decision 2 of 14.11.2026, „Bezug zu": a committee's motion says nothing
 * where an item it names went through a Begutachtung or may have — the
 * Regierungsvorlage a draft's stage record links or whose own record names
 * its draft, an Antrag in the route table (`ANTRAG_PATHS`, any share) or
 * with a part of a consulted text (`ANTRAG_PARTIAL`), a parent whose
 * committee invited Stellungnahmen (an Ausschussbegutachtung is a
 * Begutachtung: 205 d.B. XXVIII behind 372/A, 334 d.B. behind 310 d.B.), a
 * parent with a plausible preceding draft by title.
 * A parent of another period, or one the period's lists do not hold, is a
 * check that did not run. Errs towards silence throughout. Null where every
 * parent was checked and none was consulted.
 */
function relatedReason(bua: AusschussantragItem, input: SkippedLawsInput, idx: ConsultedIndex, maps: PeriodMaps): UnknownReason | null {
  if (!bua.related) return 'unchecked'
  const partial = new Set(input.antragPartial?.[input.gp] ?? [])
  for (const rel of bua.related) {
    if (rel.consulted === true) return 'related-consulted'
    if (rel.ityp === 'I' && idx.vorlagen.has(`${rel.gp}/${rel.inr}`)) return 'related-consulted'
    if (rel.ityp === 'A' && rel.gp === input.gp && (idx.antraegeOfPeriod.has(rel.inr) || partial.has(rel.inr))) return 'related-consulted'
  }
  for (const rel of bua.related) {
    if (rel.ityp !== 'I' && rel.ityp !== 'A') continue
    if (rel.consulted === undefined) return 'unchecked'
    const own = rel.gp === input.gp ? (rel.ityp === 'I' ? maps.vorlagen : maps.antraege)?.get(rel.inr) ?? null : null
    if (!own || !input.drafts) return 'unchecked'
    // The title alone, as for every committee's motion (`precedingDraftOf`).
    if (findPrecedingDraft(own, input.drafts) !== null) return 'preceding-draft'
  }
  return null
}

/**
 * A law from a committee's motion (decision of 14.11.2026): the same
 * checks as an Antrag's — the budget procedure, the title against list 81,
 * then the committee and mention looks that follow every `none`
 * (`refineByCommittee`, `refineByMention`) — and silence where its „Bezug
 * zu" parent was consulted (`relatedReason`).
 */
function classifyAusschussantrag(r: BgblRecord, bua: AusschussantragItem, input: SkippedLawsInput, idx: ConsultedIndex, maps: PeriodMaps): SkippedClass {
  const carrying = { item: { kind: 'ausschussantrag' as const, inr: bua.inr, citation: bua.citation, ...(bua.committee ? { committee: bua.committee } : {}) }, title: bua.title }
  const exempt = budgetExemptReason(input.gp, [{ ityp: 'I', inr: bua.inr }], [r.kurztitel, r.titel, bua.title])
  if (exempt) return { kind: 'exempt', reason: exempt, ...carrying }
  const related = relatedReason(bua, input, idx, maps)
  if (related) return { kind: 'unknown', reason: related, ...carrying }
  // A part of a consulted draft's text in the motion: neither (04.12.2026).
  if ((input.ausschussPartial?.[input.gp] ?? []).includes(bua.inr)) return { kind: 'unknown', reason: 'partial-text', ...carrying }
  if (!input.drafts) return { kind: 'unknown', reason: 'unchecked', ...carrying }
  if (findPrecedingDraft(bua, input.drafts) !== null) return { kind: 'unknown', reason: 'preceding-draft', ...carrying }
  return { kind: 'none', ...carrying }
}

/**
 * One law's class. `idx` and the maps are the period's, built once by
 * `classifySkippedLaws`; exported for nothing else.
 */
function classifyOne(r: BgblRecord, input: SkippedLawsInput, idx: ConsultedIndex, maps: PeriodMaps): SkippedClass {
  const { gp } = input
  const { vorlagen, antraege } = maps
  const via = consultedVia(r, gp, idx)
  if (via) return { kind: 'consulted', via }

  const items = [
    ...r.regierungsvorlagen.map((inr) => ({ ityp: 'I' as const, inr })),
    ...r.initiativantraege.map((inr) => ({ ityp: 'A' as const, inr })),
  ]

  // The law's RIS record names no Vorlage and no Antrag. Typically a law
  // from a committee's own motion (`BUA`, open for Stellungnahmen under
  // § 23b Abs. 1 GOG-NR), which RIS names only as the Ausschussbericht
  // (14.11.2026); otherwise a record RIS keyed incompletely
  // (docs/research/wege-zu-einer-rechtsnorm.md). No item: nothing to say.
  if (!items.length) {
    const bua = ausschussantragOf(r, maps)
    if (bua) return classifyAusschussantrag(r, bua, input, idx, maps)
    const exempt = budgetExemptReason(gp, [], [r.kurztitel, r.titel])
    if (exempt) return { kind: 'exempt', reason: exempt }
    return { kind: 'unknown', reason: bua === undefined ? 'unchecked' : 'no-item' }
  }

  // A `Regierungsvorlage` number that list 101 holds as a motion of the
  // Bundesrat is one (14.11.2026, BGBl. I Nr. 44/2015 ⇒ 452 d.B. XXV): the
  // same checks as an Antrag's, and the row names the motion. A number
  // neither list holds stays a check that did not run.
  const motion = (i: { ityp: 'I' | 'A'; inr: number }) => (i.ityp === 'I' && !vorlagen?.has(i.inr) ? maps.bundesratsantraege?.get(i.inr) ?? null : null)
  const own = items.map((i) => (i.ityp === 'I' ? vorlagen?.get(i.inr) ?? motion(i) : antraege?.get(i.inr)) ?? null)
  // The row is about the Vorlage where there is one: the government's text,
  // and the item a reader looks for under the law's name. The budget and
  // „nicht feststellbar" classes name it too, for their row under „Alle
  // Arten" (10.12.2026): the first item the period's lists hold.
  const carryingOf = (at: number): { item: CarryingItem; title: string } => {
    const i = items[at]!
    const o = own[at]!
    const brMotion = motion(i)
    return {
      item: brMotion
        ? { kind: 'bundesratsantrag', inr: i.inr, citation: o.citation, variant: brMotion.variant }
        : { kind: i.ityp === 'I' ? 'rv' : 'antrag', inr: i.inr, citation: o.citation },
      title: o.title,
    }
  }
  const held = own.findIndex((o) => o !== null)
  const carrying = held >= 0 ? carryingOf(held) : {}
  const exempt = budgetExemptReason(gp, items, [r.kurztitel, r.titel, ...own.map((o) => o?.title)])
  if (exempt) return { kind: 'exempt', reason: exempt, ...carrying }

  // A third of a consulted draft's text in the Antrag (09.11.2026): too
  // little to call it consulted, too much to call it „ohne Begutachtung".
  const partial = new Set(input.antragPartial?.[gp] ?? [])
  if (r.initiativantraege.some((inr) => partial.has(inr))) return { kind: 'unknown', reason: 'partial-text', ...carrying }

  // Every item has to be checked: a missing list or a row the list does not
  // hold is a check that did not run, and that never becomes the claim.
  if (!input.drafts || own.some((o) => o === null)) return { kind: 'unknown', reason: 'unchecked', ...carrying }
  const parliament = own as ParliamentItem[]
  if (parliament.some((o, i) => precedingDraftOf(o, input, items[i]!.ityp === 'A' ? items[i]!.inr : null, r.regierungsvorlagen, r.nummer) !== null)) {
    return { kind: 'unknown', reason: 'preceding-draft', ...carrying }
  }
  return { kind: 'none', ...carryingOf(0) }
}

/** Every federal law of `input.gp` with its class, oldest issue first. */
export function classifySkippedLaws(input: SkippedLawsInput): ClassifiedLaw[] {
  const idx = consultedIndex(input)
  const maps: PeriodMaps = {
    vorlagen: input.vorlagen ? new Map(input.vorlagen.map((v) => [v.inr, v])) : null,
    antraege: input.antraege ? new Map(input.antraege.map((a) => [a.inr, a])) : null,
    ausschussantraege: input.ausschussantraege ? new Map(input.ausschussantraege.map((a) => [a.inr, a])) : null,
    bundesratsantraege: input.bundesratsantraege ? new Map(input.bundesratsantraege.map((a) => [a.inr, a])) : null,
  }
  const seen = new Set<string>()
  const out: ClassifiedLaw[] = []
  for (const r of input.records) {
    if (!isLawOfPeriod(r, input.gp) || seen.has(r.id)) continue
    seen.add(r.id)
    out.push({ record: r, class: classifyOne(r, input, idx, maps) })
  }
  return out.sort((a, b) => a.record.datum.localeCompare(b.record.datum) || a.record.nummer.localeCompare(b.record.nummer))
}

/**
 * The documents a mention is looked for in (12.11.2026): every HTML
 * document of the carrying item but its Gesetzestext and its
 * Textgegenüberstellung — the Erläuterungen of a Vorlage, the Antrag with
 * its Begründung. Pure.
 */
export function mentionDocuments(documents: readonly { title: string; formats: readonly { type: string; url: string }[] }[]): string[] {
  return documents
    .filter((d) => !/Gesetzestext|TGÜ|Textgegenüberstellung/i.test(d.title))
    .flatMap((d) => d.formats.filter((f) => f.type === 'html').map((f) => f.url))
}

/** Whether a document's text refers to a Begutachtung at all — any form of the word. Pure. */
export function mentionsBegutachtung(text: string): boolean {
  return /Begutacht/i.test(text)
}

/**
 * The third look at every `none` (12.11.2026): its own text. Where the
 * Erläuterungen or the Antrag mention a Begutachtung(sverfahren), the text
 * itself refers to one — a consulted predecessor, or another law's — and
 * the law says nothing (`unknown`/`mentions`). Measured on GP XXVIII: 2 of
 * 59 (15/A, „im Begutachtungsverfahren geäußerte Bedenken"; 607/A, another
 * law's Begutachtung). `mentionOf` answers `undefined` where a document
 * could not be read: the check did not run, and the law says nothing.
 */
export function refineByMention(
  classified: readonly ClassifiedLaw[],
  mentionOf: (item: CarryingItem) => boolean | undefined,
): ClassifiedLaw[] {
  return classified.map((law) => {
    const c = law.class
    if (c.kind !== 'none') return law
    const mentions = mentionOf(c.item)
    if (mentions === undefined) return { record: law.record, class: { kind: 'unknown', reason: 'unchecked', item: c.item, title: c.title } }
    return mentions ? { record: law.record, class: { kind: 'unknown', reason: 'mentions', item: c.item, title: c.title } } : law
  })
}

/**
 * The second look at every `none` (10.11.2026): its carrying item's own
 * Verlauf. A committee that decided to invite written Stellungnahmen ran an
 * Ausschussbegutachtung — a Begutachtung, if not the ministry's — so the law
 * moves to `committee`. `consultationOf` answers `null` where the record
 * shows none and `undefined` where it could not be read: then the check did
 * not run, and the law says nothing (`unknown`/`unchecked`).
 */
export function refineByCommittee(
  classified: readonly ClassifiedLaw[],
  consultationOf: (item: CarryingItem) => CommitteeConsultation | null | undefined,
): ClassifiedLaw[] {
  return classified.map((law) => {
    const c = law.class
    if (c.kind !== 'none') return law
    const consultation = consultationOf(c.item)
    if (consultation === undefined) return { record: law.record, class: { kind: 'unknown', reason: 'unchecked', item: c.item, title: c.title } }
    if (consultation === null) return law
    return { record: law.record, class: { kind: 'committee', item: c.item, title: c.title, consultation } }
  })
}

/** What `lawRowsOf` needs of the motion routes (`RoutePaths`). */
export interface RouteReach {
  /** The day the live match reached; null where the table covers the period. */
  checkedThrough: string | null
  unreadable: { motions: Readonly<Record<MotionRoute, ReadonlySet<number>>> }
}

/**
 * The list's rows of the classified laws (10.12.2026; the loop stood in
 * `skippedLawsService.ts` until then). `withoutDraft`: the laws „ohne Begutachtung"
 * and with an Ausschussbegutachtung, the rows under „Ohne Entwurf".
 * `others`: the budget procedure and „nicht feststellbar", rows under
 * „Alle Arten" only, each with its item — a law without one has no page to
 * link and is no row. The class stands even where the law's page shows an
 * Ausschussbegutachtung: that word as a class counts only laws with no draft
 * behind them, and the list's count line agrees with `/zahlen`.
 *
 * ONLY A DOUBT THAT HOLDS IS A ROW. A check that did not run — a read that
 * failed, a list that did not answer (`unchecked`), a route not matched yet
 * (`unmatched`) — makes no row under any option: shown as „nicht
 * feststellbar" it would claim the sources cannot settle what only did not
 * answer just now, and every „ohne Begutachtung" law would turn into one
 * when the drafts' list fails. The answer is then incomplete and asked
 * again within minutes. A motion whose Gesetzestext cannot be read for good
 * is a doubt that holds (`RoutePaths.unreadable`).
 *
 * Newest Kundmachung first, both lists. Pure.
 */
export function lawRowsOf(
  classified: readonly ClassifiedLaw[],
  gp: string,
  routes: RouteReach,
): { withoutDraft: LawWithoutBegutachtung[]; others: OtherFederalLaw[]; unmatched: boolean } {
  const withoutDraft: LawWithoutBegutachtung[] = []
  const others: OtherFederalLaw[] = []
  const rowOf = (record: BgblRecord, item: CarryingItem, title: string) => ({
    bgblNumber: record.nummer,
    bgblDate: record.datum,
    item: {
      kind: item.kind,
      ...(item.variant ? { variant: item.variant } : {}),
      ...(item.committee ? { committee: item.committee } : {}),
      gp,
      inr: item.inr,
      citation: item.citation,
      parliamentUrl: `https://www.parlament.gv.at/gegenstand/${gp}/${item.kind === 'antrag' ? 'A' : 'I'}/${item.inr}`,
    },
    title,
    decidedAt: record.datumNationalrat,
  })
  const other = (record: BgblRecord, c: { item?: CarryingItem; title?: string }, consultation: OtherFederalLaw['consultation']) => {
    if (c.item && c.title !== undefined) others.push({ ...rowOf(record, c.item, c.title), consultation, committee: null })
  }
  /* Where the live match did not finish, a law that came without a
   * Vorlage after the table's day may be a draft's motion not matched
   * yet: it says nothing, as any check that did not run. So does a law a
   * committee's motion alone carried, whatever its day: the table never
   * measured those (`meAntragJoin.ts` reads Initiativanträge only). */
  let unmatched = false
  for (const { record, class: c } of classified) {
    if (c.kind === 'exempt') other(record, c, 'exempt')
    if (c.kind === 'unknown' && c.reason !== 'unchecked') other(record, c, 'unknown')
    if (c.kind !== 'none' && c.kind !== 'committee') continue
    const committeeOnly = committeeMotionsOfRecord(record).length > 0
    /* A law whose motion's Gesetzestext cannot be read for good says
     * nothing either, for good. */
    const motionUnreadable = record.initiativantraege.some((inr) => routes.unreadable.motions.initiativantrag.has(inr)) ||
      committeeMotionsOfRecord(record).some((inr) => routes.unreadable.motions.ausschussantrag.has(inr))
    if (motionUnreadable) {
      other(record, c, 'unknown')
      continue
    }
    if (routes.checkedThrough !== null && (record.datum > routes.checkedThrough || committeeOnly)) {
      unmatched = true
      continue
    }
    withoutDraft.push({ ...rowOf(record, c.item, c.title), consultation: c.kind, committee: c.kind === 'committee' ? c.consultation : null })
  }
  const newestFirst = (a: { bgblDate: string; bgblNumber: string }, b: { bgblDate: string; bgblNumber: string }) =>
    b.bgblDate.localeCompare(a.bgblDate) || b.bgblNumber.localeCompare(a.bgblNumber, 'de-AT', { numeric: true })
  return { withoutDraft: withoutDraft.sort(newestFirst), others: others.sort(newestFirst), unmatched }
}
