/**
 * The two figures of `/zahlen` made of the period's laws one by one
 * (05.12.2026): how much time the laws „ohne Begutachtung" had in
 * Parliament, and the Anträge by the Klubs that moved them — the figures of
 * `shared/data/bedingungen-gesetze.json` as values and words. What they
 * count and against which yardstick: `docs/decisions/framing.md`, „The time
 * in Parliament of the laws without a Begutachtung" and „The Anträge in the
 * Nationalrat by the Klubs that moved them".
 *
 * A RECORD AND A MODULE OF THEIR OWN (06.12.2026). The per-law rows are
 * about 30 KB, and `bedingungen.ts` is imported by a Regierungsvorlage's
 * page and by `/genauigkeit`, which use none of them; only `/zahlen`
 * imports this module. Both records come from one run of
 * `scripts/corpus/bedingungenRecord.ts`, of the same day
 * (`tests/bedingungen.test.ts` holds `gp` and `readOn` equal), and every
 * figure here is the script's, never typed.
 */
import data from '../data/bedingungen-gesetze.json'
import { BEDINGUNGEN, LAW_ROUTES, meterRows, periodDe, rowShare, weekClassDe, type RowShare } from './bedingungen'
import { LAW_ROUTE_DE, type LawRoute } from './lawRoutes'
import { bgblOrderKey } from './citations'
import { countLabelDe, formatDateDe, formatNumberDe, medianWeeksDaysDe } from './format'
import { gapDe } from './gaps'
import { BEDINGUNGEN_MASSSTAB } from './massstab'
import type { BundesratMotionVariant } from '../types'
import type { LawItemKind } from './procedureRoot'

/**
 * How a law of the period came into the Nationalrat (05.12.2026): the
 * carrying item as the production classification decides it
 * (`server/utils/ris/skippedLaws.ts`, the first of the record's Vorlagen and
 * Anträge, else its committee's motion), in the words the list of laws
 * without a Begutachtung uses (`LawItemKind`); `none-item` where the RIS
 * record names no item the period's lists hold.
 */
export type LawItemRoute = LawItemKind | 'none-item'

/**
 * Why a law „nicht feststellbar" says nothing, as the production
 * classification names it (`UnknownReason` in `skippedLaws.ts`, held equal
 * by `scripts/lib/lawFigures.ts`).
 */
export type LawUnknownReason = 'preceding-draft' | 'partial-text' | 'unchecked' | 'no-item' | 'mentions' | 'related-consulted'

/** A law of the period in a list of the two figures on time and movers: its Kundmachung and its carrying item. */
export interface BedingungenLawRef {
  /** „BGBl. I Nr. 150/2024". */
  nummer: string
  /** RIS's Kurztitel; the carrying item's title, then RIS's Titel, where RIS has none. */
  title: string
  route: LawItemKind
  /** „3/A", „14 d.B.": the carrying item, of the record's period. */
  citation: string
  inr: number
  /**
   * Who moved a motion of the Bundesrat (06.12.2026): the Bundesrat
   * (`GABR`) or a third of its members (`GABR13`). On that route alone, and
   * there always (`refOf` in `scripts/lib/lawFigures.ts`).
   */
  variant?: BundesratMotionVariant
}

/**
 * A law „ohne Begutachtung" with both days known (05.12.2026): from the
 * Einlangen of its carrying item (list 101's date) to the Nationalrat's
 * Beschluss — RIS's `DatumNationalrat`, Parliament's „Beschluss im
 * Nationalrat" (`findHouseDecisionDate`) only where RIS has none.
 */
export interface BedingungenParliamentTimeRow extends BedingungenLawRef {
  arrivedOn: string
  decidedOn: string
  /** Which source the Beschluss came from. */
  decidedFrom: 'ris' | 'parlament'
  /** Calendar days from `arrivedOn` to `decidedOn`. */
  days: number
}

/**
 * Why a law „ohne Begutachtung" has no length: the two sources name two
 * days for the Beschluss (`dates-differ`, neither is picked), or a day is
 * missing.
 */
export type ParliamentTimeUnreadReason = 'dates-differ' | 'no-arrival' | 'no-decision'

export interface BedingungenParliamentTimeUnread extends BedingungenLawRef {
  reason: ParliamentTimeUnreadReason
  arrivedOn: string | null
  /** The Beschluss as RIS records it … */
  ris: string | null
  /** … and as Parliament's record of the carrying item does. */
  parlament: string | null
}

/** A law of the movers' figure, with its class as the production classification has it. */
export interface BedingungenMoverLaw extends BedingungenLawRef {
  kind: LawRoute
  /** For `unknown`: why it says nothing. */
  reason?: LawUnknownReason
}

/** The Antrag laws one set of Klubs moved together; the Klubs as the vote record names them, in German collation. */
export interface BedingungenMoverGroup {
  klubs: string[]
  laws: BedingungenMoverLaw[]
}

/** The record of the laws one by one, of the day `BEDINGUNGEN.laws` counts. */
export interface BedingungenGesetzeRecord {
  gp: string
  /** The day the lists and RIS were read: `BEDINGUNGEN.laws.readOn`. */
  readOn: string
  /**
   * The time in Parliament of the laws „ohne Begutachtung" (05.12.2026):
   * every one of `laws.none`, as a row with its days or as unread with the
   * reason, `rows` + `unread` = `laws.none`.
   */
  parliamentTime: {
    /** `laws.none`, the whole. */
    laws: number
    /**
     * Whole weeks of `days`, one bin per week from 0 to the longest; none
     * open. The one stored distribution: each law's days stand in `rows`,
     * so a tally by day would be a second copy of them (06.12.2026).
     */
    weeks: number[]
    medianDays: number
    minDays: number
    maxDays: number
    /** In the classification's order: by the day of the Kundmachung. */
    rows: BedingungenParliamentTimeRow[]
    unread: BedingungenParliamentTimeUnread[]
    /**
     * The Beschluss in both sources over every law of the period: how many
     * have a day in both, and on how many the two days are the same.
     */
    decision: { both: number; same: number }
  }
  /**
   * The laws that came as an Antrag of members, by the set of Klubs whose
   * members moved it (05.12.2026), and beside them the routes without
   * Klubs. Each Antrag law stands in exactly one group or in `unnamed`.
   */
  movers: {
    /** The laws whose carrying item is an Initiativantrag, the whole of `groups` and `unnamed`. */
    antragLaws: number
    /** Ordered by the Klubs' names („FPÖ, GRÜNE …"), German collation: never by size or outcome. */
    groups: BedingungenMoverGroup[]
    /** Antrag laws whose movers' Klubs could not all be named (`moverClubsOf` null). */
    unnamed: BedingungenMoverLaw[]
    /** Laws from a committee's own motion: Parliament records no Klubs for it. */
    ausschussantrag: BedingungenMoverLaw[]
    /** Laws from a motion of the Bundesrat: its movers are Bundesrat members, no Klubs are recorded. */
    bundesratsantrag: BedingungenMoverLaw[]
  }
}

export const BEDINGUNGEN_GESETZE = data as BedingungenGesetzeRecord

/* ------------------------------------------------------------------ */
/* 6. The laws one by one: time in Parliament, Anträge by Klub          */
/* ------------------------------------------------------------------ */

/**
 * The yardstick of both figures (05.12.2026): GRECO's recommendation i to
 * Austria, quoted from `BEDINGUNGEN_MASSSTAB.greco`, with the lead that makes
 * the fragment a sentence, as the Entschließung's (`entschliessungLeadDe`).
 */
export function grecoLeadDe(): string {
  return `GRECO, die Staatengruppe des Europarats gegen Korruption, hat Österreich ${BEDINGUNGEN_MASSSTAB.greco.recommendedIn} empfohlen,`
}

/** The yardstick in the shape `YardstickFrame` takes (`Yardstick`): the quotation, its source and the lead. */
export const GRECO_YARDSTICK = {
  text: BEDINGUNGEN_MASSSTAB.greco.text,
  source: BEDINGUNGEN_MASSSTAB.greco.source,
  href: BEDINGUNGEN_MASSSTAB.greco.href,
  lead: grecoLeadDe(),
} as const

/** „Die 62 Gesetze im Einzelnen": the summary of the fold that lists a figure's laws. */
export function lawsInDetailDe(n: number): string {
  return n === 1 ? 'Das Gesetz im Einzelnen' : `Die ${formatNumberDe(n)} Gesetze im Einzelnen`
}

/**
 * A law of either fold: its Kundmachung, its title and its carrying item, in
 * the shape the list's row of a law reads (`lawRowIdentity` in
 * `app/utils/entryView.ts`), which names and links the item.
 */
export interface LawRefView {
  nummer: string
  title: string
  item: { kind: LawItemKind; variant?: BundesratMotionVariant; gp: string; inr: number; citation: string }
}

/* The variant goes with the item: without it a third's motion would be named the Bundesrat's own (`itemCopyDe`). */
function lawRefView(l: BedingungenLawRef, gp: string): LawRefView {
  return { nummer: l.nummer, title: l.title, item: { kind: l.route, ...(l.variant ? { variant: l.variant } : {}), gp, inr: l.inr, citation: l.citation } }
}

/** The first column of both folds' rows (`EntryList`'s `lead`): the rows are laws, not drafts. */
export const LAW_ROW_LEAD_DE = 'Gesetz'

/** Two Kundmachungen in the order of their numbers (`bgblOrderKey`), one it cannot read last. */
function byBgbl(a: string, b: string): number {
  const x = bgblOrderKey(a)
  const y = bgblOrderKey(b)
  if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
  return x - y
}

/**
 * „Wie viel Zeit blieb im Parlament?" (05.12.2026). The laws „ohne
 * Begutachtung" only: for them Parliament was the one place to send a
 * Stellungnahme before the Beschluss, which is why their time there is the
 * condition counted. A length, no yardstick of a minimum: GRECO asks for
 * „angemessene Fristen" and names no number, so no week is marked and no
 * column is set apart by tone. How to read it stands before the figure.
 */
export const PARLIAMENT_TIME_DE = {
  heading: 'Wie viel Zeit blieb im Parlament?',
  reading: 'Gezählt sind die Gesetze ohne Begutachtung, vom Einlangen der Regierungsvorlage oder des Antrags im Parlament, beim Antrag eines Ausschusses von seinem Bericht, bis zum Beschluss im Nationalrat. Für sie war das Parlament der einzige Ort, an dem man vor dem Beschluss Stellung nehmen konnte. Möglich sind Stellungnahmen bis zum Beschluss im Bundesrat.',
  /** The two days as the Stand of a row of the fold: „eingelangt 24.10.2024", under it „im Nationalrat beschlossen 20.11.2024". */
  arrived: 'eingelangt',
  decided: 'im Nationalrat beschlossen',
  /** The fold's count column and its unit words, as `EARLY_ROW_DE`'s: the days in Parliament. */
  countColumn: 'Tage im Parlament',
  one: 'Tag',
  many: 'Tage',
  /** The fold's Stand column: the two days. */
  stateColumn: 'Zeitraum',
} as const

/**
 * „62 Gesetze ohne Begutachtung der XXVIII. Gesetzgebungsperiode": the
 * whole above the chart, in the pattern of `lawsWholeDe`. Where a law has
 * no length, the laws the columns count of it (06.12.2026): „60 der 62
 * Gesetze …", since each column's percentage is of those, and the gap
 * sentences under the chart say why the others are not.
 */
export function parliamentTimeWholeDe(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): string {
  const t = r.parliamentTime
  const whole = `${countLabelDe(t.laws, 'Gesetz', 'Gesetze')} ohne Begutachtung der ${periodDe(r)}`
  return t.unread.length ? `${formatNumberDe(t.rows.length)} der ${whole}` : whole
}

/**
 * The time in Parliament as a histogram in whole weeks, in the shape
 * `fristChart` gives the Frist (columns, edges, median, the two ends), each
 * column a percentage of the laws with both days. ONE COLUMN PER WEEK, from
 * 0 to the longest (06.12.2026, decided in the build, for the maintainer's review): no open last column,
 * since `HistogramChart` draws every column one week wide.
 */
export function parliamentTimeChart(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): {
  columns: { label: string; part: number; count: string; figure: string }[]
  /** The weeks at the columns' edges, one more than columns. */
  edges: string[]
  median: { text: string; /** Its place on the axis, 0 to 100, in percent of the chart's width. */ at: number }
  shortest: string
  longest: string
} {
  const t = r.parliamentTime
  const counted = t.rows.length
  const columns = meterRows(
    t.weeks.map((part, i) => ({ key: `w${i}`, label: weekClassDe(i), part })),
    counted,
  ).map((m) => ({ label: m.label, part: m.part, count: formatNumberDe(m.part), figure: m.figure }))
  return {
    columns,
    edges: Array.from({ length: columns.length + 1 }, (_, week) => formatNumberDe(week)),
    median: { text: `Median ${medianWeeksDaysDe(t.medianDays)}`, at: (100 * t.medianDays) / (7 * columns.length) },
    shortest: `kürzeste Zeit ${countLabelDe(t.minDays, 'Tag', 'Tage')}`,
    longest: `längste ${countLabelDe(t.maxDays, 'Tag', 'Tage')}`,
  }
}

/**
 * For the section's „Methode": how far RIS's day of the Beschluss agrees
 * with Parliament's, over every law of the period. „Beide nennen ihn bei 203
 * der 205 Bundesgesetze der Periode, bei allen denselben Tag."
 */
export function parliamentDecisionComparedDe(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE, total: number = BEDINGUNGEN.laws.total): string {
  const { both, same } = r.parliamentTime.decision
  const whole = `${countLabelDe(total, 'Bundesgesetz', 'Bundesgesetze')} der Periode`
  // Where no law has a day in both, nothing was compared: „bei allen" over none would claim an agreement.
  if (both === 0) return `Bei keinem der ${whole} nennen ihn beide.`
  const agree = same === both ? (both === 1 ? 'denselben Tag' : 'bei allen denselben Tag') : `bei ${formatNumberDe(same)} davon denselben Tag`
  return `Beide nennen ihn bei ${formatNumberDe(both)} der ${whole}, ${agree}.`
}

/**
 * For the section's „Methode", after its rule „Nennt das RIS keinen Tag,
 * zählt der des Parlaments": how many lengths end on Parliament's day. Null
 * where none does; the rule stands either way.
 */
export function parliamentDecisionFallbackDe(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): string | null {
  const n = r.parliamentTime.rows.filter((row) => row.decidedFrom === 'parlament').length
  if (!n) return null
  return `Das ist bei ${formatNumberDe(n)} der ${formatNumberDe(r.parliamentTime.rows.length)} gezählten Gesetze so.`
}

/**
 * What each reason says (`shared/utils/gaps.ts`), all three „Nicht lesbar":
 * two days that disagree are a check that refused, and a day the records do
 * not name proves no absence at the source (`docs/decisions/ui.md`, „A
 * record that lists no document proves no absence"), so never „Nicht
 * veröffentlicht".
 */
const PARLIAMENT_TIME_GAP: Record<ParliamentTimeUnreadReason, { one: string; many: string }> = {
  'dates-differ': {
    one: 'nennen RIS und Parlament verschiedene Tage für den Beschluss im Nationalrat; es ist nicht gezählt.',
    many: 'nennen RIS und Parlament verschiedene Tage für den Beschluss im Nationalrat; sie sind nicht gezählt.',
  },
  'no-arrival': {
    one: 'fand der Monitor keinen Tag des Einlangens im Parlament; es ist nicht gezählt.',
    many: 'fand der Monitor keinen Tag des Einlangens im Parlament; sie sind nicht gezählt.',
  },
  'no-decision': {
    one: 'fand der Monitor weder im RIS noch beim Parlament den Tag des Beschlusses im Nationalrat; es ist nicht gezählt.',
    many: 'fand der Monitor weder im RIS noch beim Parlament den Tag des Beschlusses im Nationalrat; sie sind nicht gezählt.',
  },
}

/**
 * One gap sentence per reason a law has no length, with its count against
 * the whole: „Nicht lesbar: Für 2 der 62 Gesetze nennen RIS und Parlament
 * verschiedene Tage …". Empty where every law was counted. Never a zero in
 * the chart: a law without a length is not in it, and the sentence says so.
 */
export function parliamentTimeGapsDe(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): string[] {
  const t = r.parliamentTime
  return (Object.keys(PARLIAMENT_TIME_GAP) as ParliamentTimeUnreadReason[]).flatMap((reason) => {
    const n = t.unread.filter((u) => u.reason === reason).length
    if (!n) return []
    const g = PARLIAMENT_TIME_GAP[reason]
    return [gapDe('unreadable', `Für ${formatNumberDe(n)} der ${countLabelDe(t.laws, 'Gesetz', 'Gesetze')} ${n === 1 ? g.one : g.many}`)]
  })
}

/** A law of the time figure as a row of its fold: the two days and the length. */
export interface ParliamentTimeRowView extends LawRefView {
  arrived: string
  decided: string
  /** Calendar days from the one to the other, the row's count. */
  days: number
}

/**
 * The laws with both days, in the chart's order (06.12.2026, maintainer's
 * decision): by their days, the shortest first, so the rows read along the
 * histogram's columns from the left; laws of the same length by their
 * Kundmachung. The record's order (by the day of the Kundmachung) until
 * then.
 */
export function parliamentTimeRowViews(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): ParliamentTimeRowView[] {
  return [...r.parliamentTime.rows]
    .sort((a, b) => a.days - b.days || byBgbl(a.nummer, b.nummer))
    .map((row) => ({
      ...lawRefView(row, r.gp),
      arrived: formatDateDe(row.arrivedOn),
      decided: formatDateDe(row.decidedOn),
      days: row.days,
    }))
}

/**
 * „Anträge im Nationalrat, nach Klubs" (05.12.2026). The rows name the Klubs
 * whose members moved an Antrag together, as Parliament records them
 * (`moverClubsOf`), the act the source books to them
 * (`docs/decisions/framing.md`, „A Klub is named where the source names
 * it"). Who voted for the law stands at the law. The section is held back
 * by its switch (`KLUBS_SECTION_LIVE`).
 */
export const MOVERS_DE = {
  heading: 'Anträge im Nationalrat, nach Klubs',
  /** The table's first column, from lg; a row's name is the Klubs or the committee. */
  name: 'Antragsteller',
  /** The table's rows for a screen reader. */
  listLabel: 'Gesetze aus Anträgen, nach den Antragstellern, nach dem Namen geordnet',
  /** The table's second list, the rows without Klubs, for a screen reader (06.12.2026; it had no name until then). */
  otherListLabel: 'Gesetze aus Anträgen ohne Klubs',
  /**
   * A law's row in the fold names its Klubs for their act (06.12.2026,
   * `moversNoteDe`): „eingebracht von NEOS, ÖVP und SPÖ". A bare name read
   * as who passed the law (`docs/decisions/framing.md`, „A Klub is named
   * where the source names it, for the act the source records it doing").
   */
  movedBy: 'eingebracht von',
  /** The caption's word for the laws of the rows with Klubs (`moversWholeDe`). */
  byMembers: 'von Abgeordneten',
  /**
   * How to read the table, two paragraphs (06.12.2026, maintainer's
   * wording). Who voted for a law stands in the section's „Methode"
   * (`MethodZahlenKlubs`).
   */
  intro: [
    'Nicht jedes Gesetz beginnt als Entwurf eines Ministeriums. Abgeordnete können es auch selbst als Antrag einbringen. Dann gibt es keine Begutachtung, außer der Text war vorher schon als Entwurf in Begutachtung oder der Ausschuss hat selbst um Stellungnahmen gebeten.',
    'Jede Zeile zeigt, welche Klubs einen Antrag gemeinsam eingebracht haben. Jedes Gesetz steht in nur einer Zeile.',
  ],
  /** The fold's Stand column: each law's class in the words of section 1 (`LAW_ROUTE_DE`). */
  stateColumn: 'Begutachtung',
  /**
   * The share each row shows: a draft's Begutachtung or an
   * Ausschussbegutachtung. Not „mit Begutachtung" alone (06.12.2026,
   * decided in the build, for the maintainer's review): in section 1 that names a draft's Begutachtung
   * only (`LAW_ROUTE_DE.consulted`), and the share sums both.
   */
  share: 'mit Begutachtung oder Ausschussbegutachtung',
  /** A row without Klubs: its name, its words in the caption (`moversWholeDe`) and why it names none. */
  ausschussantrag: {
    name: 'Antrag eines Ausschusses',
    byWhom: 'eines Ausschusses',
    reason: 'Ein Ausschuss stellt den Antrag als Ganzes; das Parlament verzeichnet dafür keine Klubs.',
  },
  /**
   * The motions of the Bundesrat, one row per who moved them (06.12.2026):
   * the Bundesrat itself (`GABR`) or a third of its members (`GABR13`),
   * never the one named the other, in the words of a motion's rail
   * (`noRvReasonDe` in `app/utils/itemKind.ts`). `unknown`, as there: a
   * record without the variant says only what both share.
   */
  bundesratsantrag: {
    bundesrat: {
      name: 'Antrag des Bundesrates',
      byWhom: 'des Bundesrates',
      reason: 'Den Antrag stellt der Bundesrat, nicht Abgeordnete zum Nationalrat; das Parlament verzeichnet dafür keine Klubs.',
    },
    drittel: {
      name: 'Antrag von Mitgliedern des Bundesrates',
      byWhom: 'von Mitgliedern des Bundesrates',
      reason: 'Den Antrag stellt ein Drittel der Mitglieder des Bundesrates, nicht Abgeordnete zum Nationalrat; das Parlament verzeichnet dafür keine Klubs.',
    },
    unknown: {
      name: 'Antrag aus dem Bundesrat',
      byWhom: 'aus dem Bundesrat',
      reason: 'Den Antrag stellt der Bundesrat oder ein Drittel seiner Mitglieder, nicht Abgeordnete zum Nationalrat; das Parlament verzeichnet dafür keine Klubs.',
    },
  },
} as const

/**
 * „82 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 67 von
 * Abgeordneten, 15 eines Ausschusses": the whole of the rows the table
 * shows, the committee's row included (06.12.2026; the caption named the 67
 * alone until then, above a table that held 82). Of the rows shown, never
 * of the record (06.12.2026): a Klub's preview shows some of them, and a
 * law in no row (`moversUnnamedGapDe`) is said by its gap sentence. The
 * rows' words in their order, a part that is empty not named.
 */
export function moversWholeDe(rows?: readonly MoverRowView[], r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): string {
  const parts = new Map<string, number>()
  for (const row of rows ?? moverRows(r)) if (row.items.length) parts.set(row.byWhom, (parts.get(row.byWhom) ?? 0) + row.items.length)
  const whole = [...parts.values()].reduce((sum, n) => sum + n, 0)
  return `${countLabelDe(whole, 'Gesetz', 'Gesetze')} der ${periodDe(r)} aus einem Antrag: ${[...parts].map(([w, n]) => `${formatNumberDe(n)} ${w}`).join(', ')}`
}

/** A group's name: „GRÜNE", „GRÜNE und ÖVP", „NEOS, ÖVP und SPÖ" — the record's order, German collation. */
export function klubsDe(klubs: readonly string[]): string {
  if (klubs.length <= 1) return klubs[0] ?? ''
  return `${klubs.slice(0, -1).join(', ')} und ${klubs[klubs.length - 1]}`
}

/**
 * A law's Klubs in its row of the fold, by their act: „eingebracht von
 * NEOS, ÖVP und SPÖ" (`MOVERS_DE.movedBy`). Null for a row without Klubs (a
 * committee's motion, the Bundesrat's): its kind word already says who
 * moved it.
 */
export function moversNoteDe(klubs: readonly string[]): string | null {
  return klubs.length ? `${MOVERS_DE.movedBy} ${klubsDe(klubs)}` : null
}

/** A law of the Klubs' rows: its row and its class in the words of section 1 (`LAW_ROUTE_DE`). */
export interface MoverLawView extends LawRefView {
  classLabel: string
}

/**
 * One row of the Klubs' figure: a set of Klubs, the committee's motions or
 * the Bundesrat's. The share „mit Begutachtung oder Ausschussbegutachtung"
 * (`MOVERS_DE.share`) as the ministries' rows show a share (`RowShare`:
 * „4 von 6", „67 %"); the rest by class with its count, for a screen reader
 * and the bar's tones; the laws for the fold. No total across the rows and
 * no order by a figure.
 */
export interface MoverRowView {
  /** The group's Klubs joined, „NEOS, ÖVP, SPÖ"; `ausschussantrag`; `bundesratsantrag-bundesrat`, `bundesratsantrag-drittel`, `bundesratsantrag` (variant not recorded). */
  key: string
  name: string
  /** The Klubs of the row; empty for a committee's or the Bundesrat's motion. */
  klubs: readonly string[]
  /** Who moved the row's laws, in the caption's words (`moversWholeDe`): „von Abgeordneten", „eines Ausschusses". */
  byWhom: string
  /** Only on a row without Klubs: why it names none. */
  reason?: string
  /** „51 Gesetze". */
  laws: string
  share: RowShare | null
  /** The rest of the share by class: „31 ohne Begutachtung, 11 nicht feststellbar". Empty where there is none. */
  rest: string
  /**
   * The share's two parts in words, for a screen reader, since the bar draws
   * them in two tones: „6 mit Begutachtung, 3 Ausschussbegutachtung". Empty
   * where the share is 0.
   */
  within: string
  /** The counts of the share and of the rest, for the bar's segments in section 1's order. */
  consulted: number
  committee: number
  none: number
  unknown: number
  exempt: number
  items: MoverLawView[]
}

/* The share and its rest, in the order of section 1's bar (`LAW_ROUTES`): the two ways with a Begutachtung, then Budgetverfahren, ohne, nicht feststellbar. */
const MOVER_SHARE: readonly ('consulted' | 'committee')[] = ['consulted', 'committee']
const MOVER_REST: readonly ('exempt' | 'none' | 'unknown')[] = ['exempt', 'none', 'unknown']

/* The name, the caption's words and the reason of a row without Klubs (`MOVERS_DE`). */
type NoKlubCopy = { name: string; byWhom: string; reason: string }

function moverRowView(key: string, laws: readonly BedingungenMoverLaw[], gp: string, who: { klubs: readonly string[] } | NoKlubCopy): MoverRowView {
  const count = (kind: LawRoute) => laws.filter((l) => l.kind === kind).length
  const withBegutachtung = count('consulted') + count('committee')
  return {
    key,
    ...('klubs' in who
      ? { name: klubsDe(who.klubs), klubs: who.klubs, byWhom: MOVERS_DE.byMembers }
      : { name: who.name, klubs: [], byWhom: who.byWhom, reason: who.reason }),
    laws: countLabelDe(laws.length, 'Gesetz', 'Gesetze'),
    share: rowShare(withBegutachtung, laws.length),
    within: MOVER_SHARE.filter((k) => count(k)).map((k) => `${formatNumberDe(count(k))} ${LAW_ROUTE_DE[k]}`).join(', '),
    rest: MOVER_REST.filter((k) => count(k)).map((k) => `${formatNumberDe(count(k))} ${LAW_ROUTE_DE[k]}`).join(', '),
    consulted: count('consulted'),
    committee: count('committee'),
    none: count('none'),
    unknown: count('unknown'),
    exempt: count('exempt'),
    items: laws.map((l) => ({ ...lawRefView(l, gp), classLabel: LAW_ROUTE_DE[l.kind] })),
  }
}

/* The Bundesrat's rows in this order: its own motions, a third's, then any whose variant the record lacks. */
const BUNDESRAT_ROWS = ['bundesrat', 'drittel', 'unknown'] as const

/**
 * The rows of the Klubs' figure: the groups in the record's order (by name),
 * then the committees' motions and the Bundesrat's, one row per who moved
 * them (`MOVERS_DE.bundesratsantrag`), each only where there are any (a row
 * of no laws would be a „0 von 0" with no share). With `klub`, a Klub's
 * preview of its own rows (`previewKlubOf`): the groups it is in; the rows
 * without Klubs name nobody and stay, as the ministries' preview keeps the
 * Vorlagen left out.
 */
export function moverRows(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE, klub?: string): MoverRowView[] {
  const m = r.movers
  const groups = klub ? m.groups.filter((g) => g.klubs.includes(klub)) : m.groups
  const bundesrat = BUNDESRAT_ROWS.map((v) => [v, m.bundesratsantrag.filter((l) => (l.variant ?? 'unknown') === v)] as const)
  return [
    ...groups.map((g) => moverRowView(g.klubs.join(', '), g.laws, r.gp, { klubs: g.klubs })),
    ...(m.ausschussantrag.length ? [moverRowView('ausschussantrag', m.ausschussantrag, r.gp, MOVERS_DE.ausschussantrag)] : []),
    ...bundesrat.flatMap(([v, laws]) => (laws.length ? [moverRowView(v === 'unknown' ? 'bundesratsantrag' : `bundesratsantrag-${v}`, laws, r.gp, MOVERS_DE.bundesratsantrag[v])] : [])),
  ]
}

/**
 * The classes some of `rows` have, in section 1's order (`LAW_ROUTES`): what
 * the table's legend names. Of the rows shown, so a Klub's preview names no
 * class only other rows have.
 */
export function moverClassesIn(rows: readonly MoverRowView[]): LawRoute[] {
  return LAW_ROUTES.filter((k) => rows.some((row) => row[k] > 0))
}

/**
 * The Antrag laws whose movers' Klubs could not all be named
 * (`moverClubsOf` null: a code the table of Klubs does not know; a record
 * that could not be read stops the run instead), as a gap sentence; null where every one was named. They stand
 * in no row, and the sentence says how many.
 */
export function moversUnnamedGapDe(r: BedingungenGesetzeRecord = BEDINGUNGEN_GESETZE): string | null {
  const n = r.movers.unnamed.length
  if (!n) return null
  return gapDe('unreadable', `Bei ${formatNumberDe(n)} der ${countLabelDe(r.movers.antragLaws, 'Gesetz', 'Gesetze')} aus einem Antrag ließen sich die Klubs der Antragsteller nicht feststellen; ${n === 1 ? 'es steht' : 'sie stehen'} in keiner Zeile.`)
}
