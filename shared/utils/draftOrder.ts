/**
 * The order every list of Begutachtungen uses, for both kinds of row.
 *
 * Extracted when `/entwuerfe` became one list holding Ministerialentwürfe
 * and the Begutachtungen without a Gegenstand at Parliament. Interleaving
 * them needs ONE comparator: a second implementation would sort the merged
 * list differently from the two endpoints that feed it, and the difference
 * would show up as rows apparently jumping when a filter narrows the list to
 * one kind.
 *
 * Pure module: no Nuxt auto-imports, so the server list, the client merge
 * and vitest all run the same function.
 */
import type { AntragKind, AntragRow, DraftChain, DraftStation, DraftSummary, FederalLaw, LandAntrag, LandAntragJoin, LandConsultation, LandLaw, OpenVorlage, RisConsultation, TreatyRow } from '../types'
import { landAntragPath, landAntragRowKey, landLawRowKey } from './landAntraege'
import { landDraftPath, landLawPath } from './laender'
import { draftPath, itemKindOfLawItem, itemPath, risDraftPath } from './procedureRoot'
import { vorlageOfParliamentUrl } from './secondRound'

/**
 * What ordering needs from a row, and nothing else.
 *
 * `startedAt` is the day the Begutachtung began — the Einlangen for a
 * Ministerialentwurf, the Beginn der Begutachtungsfrist for a RIS record.
 * Both answer "since when has this been open", which is the only thing the
 * order asks of it.
 */
export interface OrderedDraft {
  active: boolean
  deadline: string | null
  startedAt: string | null
  title: string
}

/**
 * A Ministerialentwurf's ordering key: `arrivedAt` is its `startedAt`.
 *
 * The one asymmetry between the two kinds — a RIS record already carries
 * `startedAt` and satisfies `OrderedDraft` as it stands, list 81 calls the
 * same day `arrivedAt`. Lives here because two pages now interleave the
 * kinds (`/` and `/entwuerfe`), and a mapping written twice is the same
 * drift risk as a comparator written twice.
 */
export function draftOrderKey(draft: {
  active: boolean
  deadline: string | null
  arrivedAt: string | null
  title: string
}): OrderedDraft {
  return {
    active: draft.active,
    deadline: draft.deadline,
    startedAt: draft.arrivedAt,
    title: draft.title,
  }
}

/**
 * How many rows a list on the homepage shows — all four of them.
 *
 * It was four numbers until 18.09.2026: 6 open rows, 3 Vorlagen, 5 ranked,
 * 4 Kundmachungen, each with its own argument and two of them living in an
 * endpoint while the others lived in the page. Four windows onto four
 * corpora that are cut to four depths read as four kinds of section, and
 * the reader learns a length per section instead of learning it once.
 *
 * Five, because the ranking cannot sensibly be shorter (a top 3 is an
 * anecdote) and the cap of the open list may not be longer: measured, a
 * longer one pushes the accountability sections below the third viewport.
 *
 * Also one constant because two endpoints read the ranking — `/api/dashboard`
 * ships the rows, `/api/dashboard/outcomes` the outcomes belonging to them —
 * and a different length on either side would leave chips without rows or
 * rows without chips.
 */
export const HOME_LIST_LENGTH = 5

/**
 * The volume ranking: most Stellungnahmen first.
 *
 * NOT the list order above. That one answers "was kann ich noch
 * beeinflussen"; this one answers "wo wurde am meisten mitgeredet", and the
 * homepage holds the answer against what became of those drafts.
 *
 * Tie-break by `inr` descending: equal counts are the normal case early in a
 * GP (a shelf of drafts at 0), and without it their order would depend on
 * the order the corpus happened to arrive in — different between two
 * endpoints reading the same list.
 */
export function rankByStatements<T extends { inr: number; statementCount: number }>(
  items: readonly T[],
  count: number = HOME_LIST_LENGTH,
): T[] {
  return [...items]
    .sort((a, b) => b.statementCount - a.statementCount || b.inr - a.inr)
    .slice(0, count)
}

/**
 * Whether a Gesetzgebungsperiode can carry „Wo am meisten mitgeredet wurde"
 * at all — the condition behind the Periodenwechsel fallback.
 *
 * Two clauses, and both are needed because they fail at different moments
 * of a new period (measured 2026-09-25 over the last two Wechsel):
 *
 *  - **Enough rows to be a list.** The section is cut to
 *    `HOME_LIST_LENGTH`, and a period that cannot fill it is not being
 *    ranked, it is being enumerated. GP XXVIII had its first
 *    Ministerialentwurf 54 days after it convened and its fifth after 83;
 *    GP XXVII took 15 and 20 days. In between, the section renders one to
 *    four rows under a superlative heading — or, at zero rows, silently
 *    disappears from the page, which is what would actually have happened
 *    on 24.10.2024.
 *  - **Something to rank by.** A fresh Begutachtung starts at zero and
 *    fills over its Frist, so five drafts of a week-old period are five
 *    zeroes, and „am meisten mitgeredet" over five zeroes is a ranking of
 *    the item numbers. `some` rather than a look at the leader is the same
 *    test — the leader is the maximum.
 *
 * MONOTONE, on purpose: a period only ever gains drafts and Stellungnahmen,
 * so this flips once and never flips back. Nothing here needs a timer, a
 * date, or a row added to `GP_STARTS` on the day of the Wechsel.
 */
export function canRankPeriod(items: readonly { statementCount: number }[]): boolean {
  return items.length >= HOME_LIST_LENGTH && items.some((i) => i.statementCount > 0)
}

/**
 * Open first, then by nearest Frist; closed ones most recently ended first.
 *
 * The reasoning, in the order the comparisons run:
 *  - **Open before closed, whatever the dates say.** A running Frist is the
 *    only thing a reader can still act on, and this product exists for that
 *    moment.
 *  - **Nearest Frist first** among the open ones — urgency, not recency.
 *  - **An open record without a Frist sorts after the dated ones.** It
 *    carries no urgency to rank by; upstream leaves the field empty often
 *    enough that dropping it would hide the record entirely.
 *  - **Closed: most recently ended first**, because the interesting question
 *    about a finished Begutachtung is what happened to it, and that is
 *    freshest for the ones that just ended.
 *  - **Tie-break by title.** Four Verordnungen shared one Frist on
 *    2026-10-16; without this their order depended on the corpus fetch and
 *    moved between visits.
 */
export function compareDrafts(a: OrderedDraft, b: OrderedDraft, reversed = false): number {
  // Reversed (`SortHeader`, 06.11.2026): the dates turn round inside each
  // block — the latest Frist first, the oldest closed one first — while
  // open stays before closed and an open record without a Frist after the
  // dated ones.
  const dir = reversed ? -1 : 1
  if (a.active !== b.active) return a.active ? -1 : 1
  if (a.active) {
    if (a.deadline && b.deadline) {
      return dir * a.deadline.localeCompare(b.deadline) || a.title.localeCompare(b.title, 'de-AT')
    }
    if (a.deadline !== b.deadline) return a.deadline ? -1 : 1
    return (b.startedAt ?? '').localeCompare(a.startedAt ?? '')
  }
  const aEnd = a.deadline ?? a.startedAt ?? ''
  const bEnd = b.deadline ?? b.startedAt ?? ''
  return dir * bEnd.localeCompare(aEnd) || a.title.localeCompare(b.title, 'de-AT')
}

/**
 * One row of the corpus list — three kinds, one order.
 *
 * NOT a common row shape: a Ministerialentwurf has a Geschäftszahl and a
 * Stellungnahmen count, a record without a Gegenstand has neither and never
 * can. Flattening both into one shape would mean inventing empty fields, and
 * an empty Stellungnahmen count reads as "nobody cared" where the truth is
 * "nobody counts". So each kind keeps its own type, and only the ORDER is
 * shared.
 */
export type DraftListRow =
  | { kind: 'me'; key: string; draft: DraftSummary }
  | { kind: 'ris'; key: string; item: RisConsultation }
  | { kind: 'vorlage'; key: string; vorlage: OpenVorlage }
  | { kind: 'land'; key: string; item: LandConsultation }
  /* A law without a Begutachtungsentwurf in the list: the Bund's without a
     Ministerialentwurf, or a Land's without a draft in its
     register — one row kind, told apart by `isLandLaw`. */
  | { kind: 'law'; key: string; law: FederalLaw | LandLaw; antrag?: LandAntrag }
  /* An Initiativantrag (`/api/antraege`), whatever its state — a row of
     the Bund's default list since 18.12.2026. Where it became a law the
     laws' answer classes (`/api/bundesgesetze`), `law` is that law: one row
     per item, the Antrag's, carrying the law's class (`joinAntragLaws`). */
  | { kind: 'antrag'; key: string; antrag: AntragRow; law?: FederalLaw }
  /* A treaty's Vorlage (`/api/staatsvertraege`), whatever its state — a
     row of the Bund's default list since 18.12.2026. */
  | { kind: 'treaty'; key: string; treaty: TreatyRow }
  /* A Landtag's Initiativantrag that carries a draft law (19.12.2026,
     `/api/laender/antraege`), a row of the Länder lists where it is no
     law's row: a motion that became a law is that law's row (`law` with
     `antrag`, `joinLandAntraege`). `join` where the server tied it to its
     law, which then keys the row. */
  | { kind: 'landAntrag'; key: string; antrag: LandAntrag; join: LandAntragJoin | null }

/**
 * What the list's order asks of a row, whichever kind it is.
 *
 * A Regierungsvorlage without a Begutachtung has no Frist that could be
 * running — its form closes with the end of the parliamentary procedure,
 * not on a date. So `active: false` with the
 * Einlangen as the date: the row sorts below the running Fristen and among
 * the second round, where it belongs, instead of claiming an urgency it
 * cannot date.
 */
export function rowOrderKey(row: DraftListRow): OrderedDraft {
  if (row.kind === 'me') return draftOrderKey(row.draft)
  if (row.kind === 'ris') return row.item
  // A closed Land row without a Frist (Salzburg's register) is ordered by its start.
  if (row.kind === 'land') return { active: row.item.active, deadline: row.item.deadline, startedAt: row.item.startedAt, title: row.item.title }
  /* An enacted law without a Begutachtung: nothing can be filed
   * any more, and the day that pins it down is its Kundmachung — so it sorts
   * among the closed rows by that day, beside the drafts that became law the
   * same week. */
  if (row.kind === 'law') return { active: false, deadline: null, startedAt: isLandLaw(row.law) ? row.law.date : row.law.bgblDate, title: row.law.title }
  /* An Antrag has no Frist either: an open one sorts as an open Vorlage
   * does, by its Einlangen among the rows without a running Frist; a
   * promulgated one by its Kundmachung, as a law. Never `active`
   * (16.11.2026): it was while open, which an open Vorlage is not, so under
   * „Stellungnahme möglich" the 99 open Anträge stood before every Vorlage
   * and motion, whatever their dates. */
  if (row.kind === 'antrag') {
    const a = row.antrag
    return { active: false, deadline: null, startedAt: a.bgbl?.date ?? (a.date || null), title: a.title }
  }
  /* A treaty takes no Stellungnahmen, so never active: by its Kundmachung
   * once promulgated, as a law; else by its Einlangen. */
  /* A Landtag's motion as the Bund's Antrag: by its Einlangen, a
   * promulgated one by the day its state rests on. */
  if (row.kind === 'landAntrag') {
    const a = row.antrag
    return { active: false, deadline: null, startedAt: (a.state === 'promulgated' ? a.stateDate || a.date : a.date) || null, title: a.title }
  }
  if (row.kind === 'treaty') {
    const t = row.treaty
    return { active: false, deadline: null, startedAt: t.bgbl?.date ?? (t.date || null), title: t.title }
  }
  return { active: false, deadline: null, startedAt: row.vorlage.date || null, title: row.vorlage.title }
}

/* One row per kind, keyed the way `entryView` keys the entry it becomes —
 * so a row and its view can be told apart by neither. */
export function meRow(draft: DraftSummary): DraftListRow {
  return { kind: 'me', key: `me-${draft.gp}-${draft.inr}`, draft }
}

export function risRow(item: RisConsultation): DraftListRow {
  return { kind: 'ris', key: `ris-${item.id}`, item }
}

export function landRow(item: LandConsultation): DraftListRow {
  return { kind: 'land', key: `land-${item.id}`, item }
}

/** A Vorlage's row key, by its citation: the open Vorlage's row and a full-text hit on it are one (`viewOfSearchVorlage`). */
export function searchVorlageKey(vorlage: { citation: string }): string {
  return `rv-${vorlage.citation}`
}

export function vorlageRow(vorlage: OpenVorlage): DraftListRow {
  return { kind: 'vorlage', key: searchVorlageKey(vorlage), vorlage }
}

/**
 * An Antrag's row key — the law it became keeps it, so the row does not jump
 * when the second answer arrives. A committee's motion under its own prefix
 * (22.12.2026): „745 d.B." and „745/A" are different items.
 */
export function antragRowKey(item: { gp: string; inr: number; kind: AntragKind }): string {
  return `${item.kind === 'ausschussantrag' ? 'ausschussantrag' : 'antrag'}-${item.gp}-${item.inr}`
}

/**
 * The motion a law came as, as an Antrag row's kind (22.12.2026), or null
 * where it came as no motion of `/api/antraege` (a Regierungsvorlage, a
 * motion of the Bundesrat).
 */
export function antragKindOfLaw(law: Pick<FederalLaw, 'item'>): AntragKind | null {
  return law.item.kind === 'antrag' ? 'initiativantrag' : law.item.kind === 'ausschussantrag' ? 'ausschussantrag' : null
}

export function antragRow(antrag: AntragRow, law?: FederalLaw | null): DraftListRow {
  return { kind: 'antrag', key: antragRowKey(antrag), antrag, ...(law ? { law } : {}) }
}

export function treatyRow(treaty: TreatyRow): DraftListRow {
  return { kind: 'treaty', key: `staatsvertrag-${treaty.gp}-${treaty.inr}`, treaty }
}

/** A Land's law, not the Bund's: only a Land's carries its Land. */
export function isLandLaw(law: FederalLaw | LandLaw): law is LandLaw {
  return 'land' in law
}

/**
 * A federal law's row key: by the Kundmachung, one law, one row — and a law
 * that came as an Initiativantrag by the Antrag's key (18.12.2026), one
 * that came as a committee's motion by the motion's (22.12.2026): its row
 * stands as the law's only while the Anträge are on their way, and becomes
 * the motion's without a jump (`joinAntragLaws`).
 */
export function federalLawRowKey(law: Pick<FederalLaw, 'bgblNumber' | 'item'>): string {
  const kind = antragKindOfLaw(law)
  return kind ? antragRowKey({ ...law.item, kind }) : `law-${law.bgblNumber}`
}

/** A law's row; a Land's law that came as a Landtag motion carries it (`antrag`, `joinLandAntraege`). */
export function lawRow(law: FederalLaw | LandLaw, antrag?: LandAntrag | null): DraftListRow {
  return { kind: 'law', key: isLandLaw(law) ? landLawRowKey(law.land, law) : federalLawRowKey(law), law, ...(antrag ? { antrag } : {}) }
}

/** A Landtag motion's own row, keyed by its law where it became one (`landAntragRowKey`). */
export function landAntragRow(antrag: LandAntrag, join?: LandAntragJoin | null): DraftListRow {
  return { kind: 'landAntrag', key: landAntragRowKey(antrag, join), antrag, join: join ?? null }
}

/**
 * The page of a federal law's row: the item it came to the Nationalrat as
 * (since 10.11.2026). One function for the list's row (`lawRowIdentity`),
 * `/zahlen`'s rows and the filtered feed (`rowPathOf`).
 */
export function federalLawPath(item: Pick<FederalLaw['item'], 'kind' | 'gp' | 'inr'>): string {
  return itemPath(item.gp, itemKindOfLawItem(item.kind), item.inr)
}

/**
 * The page of an open Vorlage's row: its draft's where it came from one,
 * else its own (since 10.11.2026), or null where Parliament's address names
 * no item the monitor has a page for; the row then links Parliament.
 */
export function openVorlagePath(v: Pick<OpenVorlage, 'consultation' | 'parliamentUrl' | 'kind'>): string | null {
  const c = v.consultation
  if (c.kind === 'draft') return draftPath(c.gp, c.inr)
  const own = vorlageOfParliamentUrl(v.parliamentUrl)
  return own ? itemPath(own.gp, v.kind, own.inr) : null
}

/**
 * The monitor's page a row leads to (22.12.2026), the address the list's
 * row links (`entryView.ts` builds its `to` from it) and the filtered feed
 * prints as an item's link, so the two cannot drift. Null only for an open
 * Vorlage without a page of ours (`openVorlagePath`).
 */
export function rowPathOf(row: DraftListRow): string | null {
  switch (row.kind) {
    case 'me':
      return draftPath(row.draft.gp, row.draft.inr)
    case 'ris':
      return risDraftPath(row.item.id)
    case 'land':
      return landDraftPath(row.item.land, row.item.id)
    case 'vorlage':
      return openVorlagePath(row.vorlage)
    case 'law':
      return isLandLaw(row.law) ? landLawPath(row.law.land, row.law) : federalLawPath(row.law.item)
    case 'antrag':
      // Its own kind's page: a committee's motion's since 22.12.2026.
      return itemPath(row.antrag.gp, row.antrag.kind, row.antrag.inr)
    case 'treaty':
      return itemPath(row.treaty.gp, 'staatsvertrag', row.treaty.inr)
    case 'landAntrag':
      return landAntragPath(row.antrag.land, row.antrag.id)
  }
}

/**
 * The date that places a Land's draft in a period: the start of its
 * Begutachtung, or — where the Land kept only the end (OÖ's archive and
 * Verordnungen) — the end of its Frist, or — where it kept neither
 * (Kärnten's archive) — the date of the Regierungsvorlage (`placedAt`).
 * The server places the rows in a Bund period by it (`readLaenderInWindow`),
 * the list in a span of the reader's own (`rowDay`).
 */
export function landDraftDate(d: Pick<LandConsultation, 'startedAt' | 'deadline' | 'placedAt'>): string | null {
  return d.startedAt ?? d.deadline ?? d.placedAt ?? null
}

/**
 * Whether a Land's draft belongs to a window. With `keepRunning` (a Land's
 * feed and calendar, 23.11.2026) a draft whose Frist still runs belongs
 * whatever its date: a Nationalrat election ends the Bund's period, and no
 * Land's Frist ends with it. An entry its list names without a number is
 * placed by the same rule (`readLaenderInWindow`).
 */
export function landDraftInWindow(
  d: Pick<LandConsultation, 'active' | 'startedAt' | 'deadline' | 'placedAt'>,
  window: { from: string; to: string | null },
  keepRunning = false,
): boolean {
  if (keepRunning && d.active) return true
  const date = landDraftDate(d)
  return date !== null && date >= window.from && (window.to === null || date <= window.to)
}

/**
 * The day a row falls into a span of the reader's own by (`?von=&bis=`,
 * 18.11.2026) — the day the order already dates it by (`rowOrderKey`), so a
 * span cuts the list where its dates say:
 *
 *  - a draft by the start of its Begutachtung: a Ministerialentwurf's
 *    Einlangen, a RIS record's Beginn der Begutachtungsfrist, a Land's draft
 *    by `landDraftDate` — the day the server places it in a period by;
 *  - a law without a draft by its Kundmachung, an Antrag or a treaty by its
 *    Kundmachung once promulgated and its Einlangen before, an open
 *    Vorlage by its Einlangen.
 *
 * A RIS record without a start falls back to the end of its Frist, as a
 * Land's draft does. Null for a row with no day at all: it lies in no span.
 */
export function rowDay(row: DraftListRow): string | null {
  if (row.kind === 'land') return landDraftDate(row.item)
  if (row.kind === 'ris') return row.item.startedAt ?? row.item.deadline
  return rowOrderKey(row).startedAt
}

/**
 * The halves merged into one list of rows, UNORDERED — the caller sorts,
 * because the homepage knows one order and `/entwuerfe` two.
 *
 * Written three times until 03.10.2026 (the homepage's open list, the corpus
 * list, the full-text hits), the homepage with a row type of its own. The
 * kinds stay apart; only the merge is shared.
 */
export function draftRows(
  me: readonly DraftSummary[],
  ris: readonly RisConsultation[],
  vorlagen: readonly OpenVorlage[] = [],
  laender: readonly LandConsultation[] = [],
  laws: readonly (FederalLaw | LandLaw)[] = [],
): DraftListRow[] {
  return [...me.map(meRow), ...ris.map(risRow), ...vorlagen.map(vorlageRow), ...laender.map(landRow), ...laws.map((l) => lawRow(l))]
}

/** The date a chain reached its current station — one per station, by source.
 *  The „Neu" mark reads it (`entryView.ts`), and so does the order of a
 *  station's tab (`compareRowsAtStation`), so the two cannot disagree. */
export function chainStationDate(chain: DraftChain): string | null | undefined {
  switch (chain.station) {
    case 'begutachtung':
      // A chain belongs to a closed draft, and a closed Begutachtung is
      // never marked (`begutachtungNewLabel`).
      return null
    case 'rv':
      return chain.rvDate
    case 'parlament':
      return chain.decidedAt
    case 'bgbl':
      return chain.bgblDate
  }
}

/**
 * The day a row reached `station`, where its source dates that step: the
 * Kundmachung's issue day at the gazette, the Beschluss in Parliament or
 * the Landtag, the Vorlage's day at the Regierungsvorlage. Null where the
 * step is not dated (a Vorlage sent back to committee, a day not read); the
 * row then keeps its place by the Frist (`compareRowsAtStation`).
 */
export function rowStationDay(row: DraftListRow, station: DraftStation): string | null {
  switch (row.kind) {
    case 'me': {
      const c = row.draft.chain
      return c?.station === station ? chainStationDate(c) ?? null : null
    }
    case 'ris':
      return station === 'bgbl' && row.item.outcome?.state === 'kundgemacht' ? row.item.outcome.datum ?? null : null
    case 'land': {
      const st = row.item.stage
      return st && st !== 'unknown' && st.station === station ? st.date : null
    }
    // No day of reaching the Regierungsvorlage or Parliament in their
    // sources: they keep their list key (`rowOrderKey`), the Kundmachung
    // once promulgated, else the Einlangen, the day their row shows. A
    // Landtag motion likewise, as the Bund's Antrag (19.12.2026).
    case 'law':
    case 'antrag':
    case 'treaty':
    case 'vorlage':
    case 'landAntrag':
      return rowOrderKey(row).startedAt
  }
}

/**
 * The order of a station's tab (maintainer, 18.12.2026): open rows as
 * everywhere, nearest Frist first; closed rows by the day they reached the
 * station, newest first, so the order follows the day the row shows
 * („Kundgemacht", „BGBl. I Nr. 107/2026", „02.12.2026"). Under „Alle" and
 * „Begutachtung" the Frist order stays (`compareRowsByFrist`): there the
 * rows stand at different stations, and the furthest step's day would lift
 * the drafts that went furthest, an order by outcome (framing.md). Until
 * then a draft in the Bundesgesetzblatt sorted by its Fristende beside laws
 * sorted by their Kundmachung, and 17.12. stood below 24.11.
 */
export function compareRowsAtStation(station: DraftStation) {
  const keyOf = (row: DraftListRow): OrderedDraft => {
    const key = rowOrderKey(row)
    if (key.active) return key
    const day = rowStationDay(row, station)
    return day ? { ...key, deadline: null, startedAt: day } : key
  }
  return (a: DraftListRow, b: DraftListRow, reversed = false): number => compareDrafts(keyOf(a), keyOf(b), reversed)
}

/**
 * The order „Nach Stand" for the stations a list shows: a single station's
 * tab its own (`compareRowsAtStation`), „Alle" and „Begutachtung" the
 * Frist's. One rule for the list and the previews of its tabs on `/bund`,
 * whose rows must be the tab's first rows.
 */
export function compareRowsForStations(stations: readonly DraftStation[]): (a: DraftListRow, b: DraftListRow, reversed?: boolean) => number {
  const st = stations.length === 1 ? stations[0] : undefined
  return st && st !== 'begutachtung' ? compareRowsAtStation(st) : compareRowsByFrist
}

/** The list's own order — open first, nearest Frist on top — over rows of any kind. */
export function compareRowsByFrist(a: DraftListRow, b: DraftListRow, reversed = false): number {
  return compareDrafts(rowOrderKey(a), rowOrderKey(b), reversed)
}

/**
 * Most Stellungnahmen first — and the half that cannot be ranked stays a
 * block, it does not get interleaved at zero.
 *
 * A record without a Gegenstand carries no Stellungnahmen count and never
 * will (nobody publishes who filed one). Sorting it in at 0 would
 * read as "nobody cared" about two thirds of the corpus, which is the one
 * misreading this list is built to prevent — so those rows follow all the
 * ranked ones, in the list's own Frist order, and the line above the list
 * says so.
 *
 * The ME comparison is `rankByStatements`' one, tie-break included, because
 * the homepage's five rows must be the first five in the list.
 *
 * The block boundary runs between the Ministerialentwürfe and the rest, not
 * between kinds: a RIS record and a Regierungsvorlage meet in the Frist
 * order like any two rows of that half. Separating every pair of kinds made
 * each of those two sort behind the other — no order at all, so the result
 * followed the input, and the Vorlagen landed behind every RIS row, past
 * the first page.
 */
export function compareRowsByStatements(
  a: DraftListRow,
  b: DraftListRow,
  reversed = false,
  // The list's own order for ties and the uncounted block: the Frist's, or
  // a station tab's (`compareRowsAtStation`, 18.12.2026).
  order: (a: DraftListRow, b: DraftListRow) => number = compareRowsByFrist,
): number {
  const ca = rankedStatementCount(a)
  const cb = rankedStatementCount(b)
  if (ca !== null && cb !== null) {
    // Two groups, never one order across them (19.12.2026, maintainer): a
    // draft counts the Stellungnahmen of its Begutachtung, an open Vorlage
    // and an Initiativantrag those to the Nationalrat — two procedures whose
    // numbers say different things. The drafts first, then the others, each
    // by its own count; reversed turns each group, not the groups.
    const ga = a.kind === 'me' ? 0 : 1
    const gb = b.kind === 'me' ? 0 : 1
    if (ga !== gb) return ga - gb
    // Reversed: fewest first; the rows nobody counts stay a block behind.
    const byCount = cb - ca
    if (byCount) return reversed ? -byCount : byCount
    // A tie by one key for every pair, so the order is one (a mixed rule —
    // inr between two drafts, the Frist otherwise — runs in a circle and
    // leaves `sort` to its input): the Ministerialentwürfe first, newest
    // first as before 15.12.2026, then the others in the list's own order.
    if (a.kind === 'me' || b.kind === 'me') {
      return a.kind === 'me' && b.kind === 'me' ? b.draft.inr - a.draft.inr : a.kind === 'me' ? -1 : 1
    }
    return order(a, b)
  }
  if (ca !== null || cb !== null) return ca !== null ? -1 : 1
  return order(a, b)
}

/**
 * The count a row is ranked by under „Meiste Stellungnahmen": a
 * Ministerialentwurf's, and since 15.12.2026 an open Vorlage's and an
 * Initiativantrag's (Parliament's list 142, as on their pages). Null for a
 * row nobody counts or whose count did not come: it stays in the block
 * behind, never ranked at 0.
 */
export function rankedStatementCount(row: DraftListRow): number | null {
  if (row.kind === 'me') return row.draft.statementCount
  if (row.kind === 'vorlage') return row.vorlage.statementCount
  if (row.kind === 'antrag') return row.antrag.statementCount
  return null
}
