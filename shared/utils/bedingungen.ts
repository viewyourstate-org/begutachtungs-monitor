/**
 * The conditions for taking part (28.11.2026): how long the Frist was, whether
 * the Vorlage came before it ended, whether the Vorlage says what it took up
 * from the Begutachtung, and which laws had a Begutachtung at all — the
 * figures of `shared/data/bedingungen.json` as values and words. A page only
 * lays these out. What the figures count, and against which yardstick:
 * `docs/decisions/framing.md`, „The conditions for taking part, GP XXVIII".
 *
 * WHY A DATED COUNT AND NOT LIVE (decided 28.11.2026). The ministries are
 * sent their figures before the page goes live, so the page must show the
 * figures they were sent, not whatever the lists say on the day a reader
 * comes; a count that moved under them would answer a different letter. And
 * the account of what a Vorlage took up is read by hand, Vorlage by
 * Vorlage, and dated anyway (`data/bedingungen-gp28-klassen.json`). So the
 * whole page is one count of one day, `countedOn`, re-counted on purpose.
 *
 * WHICH DAY THE FRIST STARTS (decided 28.11.2026). The Frist runs from the
 * start the ministry recorded in RIS (`BeginnBegutachtungsfrist` of the
 * record the shipped join pairs with the draft), from Parliament's Einlangen
 * only where RIS has no record, to Parliament's Fristende. The Verordnung
 * speaks of the Frist the ministry sets, and Parliament often logs a draft a
 * day or more after the consultation opened. The end stays Parliament's,
 * also where RIS names another (56/ME). `frist.byArrival` and `sinceCut.byArrival` keep the count from
 * Einlangen, for comparison with counts made that way.
 *
 * THE FIGURES ARE NEVER TYPED HERE. `scripts/corpus/bedingungenRecord.ts`
 * writes the record from the rows the corpus scripts wrote and the classes
 * read by hand; `tests/bedingungen.test.ts` holds it against that day's
 * count, so a regenerated record that moves a number fails loudly. Every
 * sentence takes its numbers from the record.
 */
import data from '../data/bedingungen.json'
import { countLabelDe, formatDateDe, formatNumberDe } from './format'
import { largestRemainder } from './genauigkeit'
import { vorlagePath } from './procedureRoot'

/** What the hand reading of condition 1 covered (`data/bedingungen-gp<n>-klassen.json`). */
export interface BedingungenReading {
  /** Candidate passages the finder listed … */
  passages: number
  /** … and in how many Vorlagen. */
  vorlagenWithPassages: number
  /** Erläuterungen of linked drafts read for the comparison. */
  draftDocuments: number
  /** The check of the Vorlagen that say nothing: Vorlagen drawn by rule … */
  sampleVorlagen: number
  /** … and the sentences new against the draft read in them. */
  sampleSentences: number
  /** Sentences of the sweep across all of them. */
  sweepSentences: number
  /** Vorlagen the sweep moved to another class. */
  movedBySweep: number
}

/** A draft whose Vorlage was tabled on or before the end of its Frist. */
export interface BedingungenEarlyItem {
  gp: string
  inr: number
  /** „164/ME". */
  citation: string
  title: string
  ministry: string
  arrivedAt: string
  /**
   * The day the Frist began as the count reckons it: RIS's start, and
   * Parliament's Einlangen only where RIS has no record (`fristStartOf`).
   */
  fristStart: string
  deadline: string
  /** „734 d.B.", without the period. */
  rvCitation: string
  rvDate: string
}

/** A Vorlage of class 1, 2 or 3, with the passage that puts it there. */
export interface BedingungenAccountExample {
  gp: string
  inr: number
  /** „135 d.B.", without the period. */
  citation: string
  title: string
  ministries: string[]
  /** „11/ME XXVIII": with the period, a draft may be of an earlier one. */
  drafts: string[]
  /** 1 says it as a whole, 2 at single provisions, 3 mentions the Begutachtung only. */
  class: number
  /** False where the passage names a suggestion and who made it, not the Begutachtung. */
  begutachtungNamed: boolean
  /** Paragraph numbers in the Erläuterungen, „¶23 BT". */
  passages: string[]
  /** Verbatim from the Erläuterungen. */
  quote: string
  /** The Erläuterungen at Parliament, HTML where there is one. */
  sourceUrl: string
}

/** One ministry of the cut, by name; counts only, never a share or a rank. */
export interface BedingungenMinistryRow {
  code: string
  name: string
  drafts: number
  /** The seven week bins of `FRIST_WEEKS_DE`. */
  weeks: number[]
  /** Median of the Frist in days. */
  medianDays: number
  withVorlage: number
  early: number
  /** Vorlagen of this ministry alone whose drafts all fall in the cut. */
  vorlagen: number
  /** Class 1 or 2. */
  says: number
  /** Class 3. */
  mentions: number
  /** Class 4. */
  nothing: number
}

/** A Vorlage of several ministries: in no ministry's row, listed here. */
export interface BedingungenSharedVorlage {
  gp: string
  inr: number
  citation: string
  title: string
  ministries: string[]
  class: number
}

/** A Vorlage with a linked draft outside the cut, and why. */
export interface BedingungenLeftOut {
  citation: string
  reason: 'earlier-period' | 'before-cut'
  drafts: string[]
}

export interface BedingungenRecord {
  gp: string
  /** The Vienna day the lists were read. */
  countedOn: string
  frist: {
    drafts: number
    /** The seven week bins of `FRIST_WEEKS_DE`. */
    weeks: number[]
    medianDays: number
    minDays: number
    maxDays: number
    /** Drafts whose Frist has no known length. */
    unknown: number
    /** Drafts whose Frist is counted from RIS's start … */
    startFromRis: number
    /** … and those RIS has no record of, counted from Parliament's Einlangen. */
    startFromParliament: { citation: string; inr: number }[]
    /** Among the drafts with a RIS record: how RIS's start lies against Einlangen. */
    startCompared: { same: number; risEarlier: number; risLater: number }
    /** Drafts where RIS names another end than Parliament; counted with Parliament's. */
    endDiffers: { citation: string; inr: number; parliament: string; ris: string }[]
    /** The same count from Parliament's Einlangen, for comparison with counts made that way. */
    byArrival: { weeks: number[]; medianDays: number }
  }
  early: { withVorlage: number; early: number; withoutVorlage: number; items: BedingungenEarlyItem[] }
  accounts: {
    readOn: string
    vorlagen: number
    fromEarlierPeriod: number
    withoutDraft: number
    /** Counts of class 1..5. */
    classes: number[]
    singleWithoutNaming: number
    reading: BedingungenReading
    examples: BedingungenAccountExample[]
  }
  laws: { readOn: string; total: number; consulted: number; none: number; committee: number; exempt: number; unknown: number }
  sinceCut: {
    since: string
    drafts: number
    earlier: number
    /** The seven week bins of `FRIST_WEEKS_DE`. */
    weeks: number[]
    medianDays: number
    /** Counted from Parliament's Einlangen: the figures an outside count of 27.11.2026 (APA) can be held against. */
    byArrival: { regelfall: number; under14: number; upTo14: number; under28: number }
  }
  ministries: { since: string; rows: BedingungenMinistryRow[]; shared: BedingungenSharedVorlage[]; leftOut: BedingungenLeftOut[] }
}

/* The JSON's `reason` reads as a plain string to the compiler; the script
 * writes only the two values the type names. */
export const BEDINGUNGEN = data as BedingungenRecord

/**
 * The seven week bins, whole weeks of the Frist from its start (RIS's, else
 * Einlangen) to Parliament's Fristende.
 * The last one is the Regelfall of § 9 Abs. 3 WFA-Grundsatz-Verordnung
 * („mindestens sechs Wochen"), the production `FULL_FRIST_DAYS`.
 */
export const FRIST_WEEKS_DE = [
  'unter 1 Woche',
  '1 bis unter 2 Wochen',
  '2 bis unter 3 Wochen',
  '3 bis unter 4 Wochen',
  '4 bis unter 5 Wochen',
  '5 bis unter 6 Wochen',
  '6 Wochen und mehr',
] as const

/** „4 von 25"; „–" where there is nothing to count against. */
export function nVonN(n: number, whole: number): string {
  if (whole === 0) return '–'
  return `${formatNumberDe(n)} von ${formatNumberDe(whole)}`
}

/** „24,5": a median in days with a German comma; whole numbers without a decimal. */
export function daysDe(days: number): string {
  return days.toLocaleString('de-AT', { maximumFractionDigits: 1, useGrouping: false })
}

/** „5,7": a length in days as weeks with one decimal and a German comma (40 days → „5,7", 42 → „6,0", 28 → „4,0"). One decimal tells 41 days („5,9") from the Regelfall's 42 („6,0"). */
export function weeksDe(days: number): string {
  // Tenths of a week, rounded half up; days × 10 / 7 keeps 24,5 days at exactly 35.
  return (Math.round((days * 10) / 7) / 10).toFixed(1).replace('.', ',')
}

/**
 * „4 Wochen (28 Tage)", „3,7 Wochen (26 Tage)": the period's median in a
 * line of figures, whole weeks without a decimal, the days in brackets.
 */
function medianWeeksDaysDe(days: number): string {
  const weeks = days % 7 === 0 ? String(days / 7) : weeksDe(days)
  return `${weeks} ${weeks === '1' ? 'Woche' : 'Wochen'} (${daysDe(days)} ${days === 1 ? 'Tag' : 'Tage'})`
}

/**
 * One part of a whole as the page's legend rows lay it out (`StackLegend`):
 * the name, the percentage as the figure, the count as the quiet text before
 * it (29.11.2026: percentages scan better, the counts stay printed; the
 * whole stands once in the line above the list, not in every row), and the
 * two numbers the bar is drawn from. A part of 0 keeps its row and figure;
 * the meter draws no bar. An empty whole has no percentage: the figure is
 * „–" and there is no `count`.
 */
export interface MeterRow {
  key: string
  label: string
  /** „47 %" (`percentLabelDe`); „–" for an empty whole. */
  figure: string
  /** „96", the count the percentage is taken from; absent for an empty whole. */
  count?: string
  part: number
  whole: number
  /** A quiet line under the bar. */
  note?: string
}

/**
 * The rows of one list, parts of one whole: the percentages rounded by
 * largest remainder (`largestRemainder`, the rule of `/genauigkeit`), so the
 * rows add up to 100. A part the rows do not name (the whole minus their
 * sum) takes part in the rounding and is not shown.
 */
function meterRows(rows: readonly { key: string; label: string; part: number; note?: string }[], whole: number): MeterRow[] {
  const rest = whole - rows.reduce((a, x) => a + x.part, 0)
  const percents = largestRemainder([...rows.map((x) => x.part), Math.max(0, rest)], 100)
  return rows.map(({ key, label, part, note }, i) => {
    const figure = percentLabelDe(part, whole, percents[i]!)
    return {
      key,
      label,
      figure: figure || nVonN(part, whole),
      ...(figure ? { count: formatNumberDe(part) } : {}),
      part,
      whole,
      ...(note ? { note } : {}),
    }
  })
}

/**
 * The displayed name of a ministry in a row: without „Bundesministerium
 * für " and the Büro's „Büro der Bundesministerin für " / „Büro des
 * Bundesministers für " (13 names of GP XXVIII: „Finanzen", „Europa,
 * Integration und Familie"). A name built without „für"
 * („Bundeskanzleramt") is a proper name and stays whole. The full name
 * stands in the list the row links to.
 */
export function ministryShortDe(name: string): string {
  const short = name.trim().replace(/^(?:Bundesministerium für|Büro der Bundesministerin für|Büro des Bundesministers für)\s+/, '')
  return short || name
}

/**
 * A share in percent to the nearest tenth, with a German comma: 33 of 158 →
 * „20,9". To the nearest and not down, because it stands beside an outside
 * count that rounds that way (APA, 27.11.2026: „21 %"); „–" for an empty
 * whole.
 */
export function shareTenthDe(count: number, whole: number): string {
  if (whole === 0) return '–'
  return ((100 * count) / whole).toFixed(1).replace('.', ',')
}

/**
 * A share in whole per cent with the sign, as a meter's figure: 96 of 205 →
 * „47 %" (no-break space, as `sharePercentDe` and `shareDe`'s callers).
 * Rounded to the nearest, but never to a claim the count does not carry: a
 * part above 0 that would round to 0 is „unter 1 %", a part below the whole
 * that would round to 100 is „über 99 %"; a part of 0 is „0 %". The empty
 * string for an empty whole, which has no percentage. Not `sharePercentDe`,
 * which takes a share and has neither edge.
 */
export function percentDe(count: number, whole: number): string {
  return whole === 0 ? '' : percentLabelDe(count, whole, Math.round((100 * count) / whole))
}

/**
 * A percentage already rounded, as printed, never a claim the count does
 * not carry: a part of 0 is „0 %", a part above 0 that got 0 is „unter 1 %",
 * a part below the whole that got 100 is „über 99 %". The empty string for
 * an empty whole, which has no percentage. One rule for a figure standing
 * alone (`percentDe`) and the parts of a list rounded together (`meterRows`).
 */
export function percentLabelDe(count: number, whole: number, percent: number): string {
  if (whole === 0) return ''
  if (count === 0) return '0\u00a0%'
  if (percent === 0) return 'unter 1\u00a0%'
  if (percent === 100 && count < whole) return 'über 99\u00a0%'
  return `${percent}\u00a0%`
}

/**
 * The list `/entwuerfe` filtered to one ministry's drafts of the period,
 * open and closed: the query the list reads (`draftFiltersFromQuery` in
 * `app/utils/draftFilters.ts`: `gp`, and `ministry` as the code; status
 * „all" is its default and stays out of the address). A query, not an
 * address, so the caller resolves it under the site's own path.
 */
export function ministryListQuery(code: string, gp: string = BEDINGUNGEN.gp): { gp: string; ministry: string } {
  return { gp, ministry: code }
}

/* ------------------------------------------------------------------ */
/* The yardsticks and the one outside figure                           */
/* ------------------------------------------------------------------ */

/**
 * The two official yardsticks `/zahlen` counts against, each read at
 * its source (`docs/decisions/framing.md`, „The conditions for taking part,
 * GP XXVIII"). Their wording, date and address are constants of the
 * yardstick, not figures of the count, so they stand here once and the page
 * quotes them from here.
 */
export const BEDINGUNGEN_MASSSTAB = {
  frist: {
    text: 'Im Regelfall soll den zur Begutachtung eingeladenen Stellen eine Begutachtungsfrist von mindestens sechs Wochen zur Verfügung stehen.',
    source: '§ 9 Abs. 3 WFA-Grundsatz-Verordnung',
    href: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20008150&Paragraf=9',
  },
  uebernommen: {
    /** The day the Nationalrat adopted the Entschließung. */
    adoptedOn: '2017-05-16',
    text: 'in der Regierungsvorlage kurz begründet darzustellen, welchen Anregungen, die im Begutachtungsverfahren ergingen, bei der Formulierung der Regierungsvorlage gefolgt wurde',
    source: 'Entschließung 200/E XXV. GP, Punkt 2e',
    href: 'https://www.parlament.gv.at/dokument/XXV/E/200/fnameorig_637132.html',
  },
} as const

/** „Der Nationalrat hat die Mitglieder der Bundesregierung am 16.05.2017 ersucht,": the lead-in to the Entschließung's words. */
export function entschliessungLeadDe(): string {
  return `Der Nationalrat hat die Mitglieder der Bundesregierung am ${formatDateDe(BEDINGUNGEN_MASSSTAB.uebernommen.adoptedOn)} ersucht,`
}

/**
 * THE ONE OUTSIDE FIGURE, typed because it is theirs, not ours: the APA
 * reported on 27.11.2026 (published on ORF.at) that 21 % of the drafts of
 * the government in office since 03.03.2025 had a Frist of six weeks or
 * more. It stands beside our own count of the same cut (`sinceCut`), which
 * comes from the record like every other number of the page.
 */
export const APA_FRIST_COUNT = {
  publishedOn: '2026-11-27',
  regelfallPercent: 21,
} as const

/**
 * The day of the cut, and what makes it a day worth cutting by: the
 * Bundesregierung took office on 03.03.2025. The clause is true of that day
 * only; `tests/bedingungen.test.ts` holds the record's cut to it, so a
 * record with another cut fails instead of borrowing the clause.
 */
export const GOVERNMENT_CUT = '2025-03-03'
const GOVERNMENT_CUT_CLAUSE_DE = 'dem Tag, an dem die Bundesregierung ihr Amt angetreten hat'

/* ------------------------------------------------------------------ */
/* Addresses                                                           */
/* ------------------------------------------------------------------ */

/** A Bund draft's page on the site: `/entwuerfe/XXVIII/33`, the list rows' address. */
export function draftPath(gp: string, inr: number): string {
  return `/entwuerfe/${gp}/${inr}`
}

/** „2/ME XXVIII" → the draft and its page; null for a citation of another shape. */
export function draftRefOf(citation: string): { citation: string; gp: string; inr: number; path: string } | null {
  const m = /^(\d+)\/ME (\S+)$/.exec(citation.trim())
  if (!m) return null
  const inr = Number(m[1])
  return { citation, gp: m[2]!, inr, path: draftPath(m[2]!, inr) }
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

/** „XXVIII. Gesetzgebungsperiode". */
export function periodDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${r.gp}. Gesetzgebungsperiode`
}

export function bedingungenDescriptionDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Gab es eine Begutachtung, wie lang war die Frist, kam die Regierungsvorlage vor ihrem Ende, und sagt sie, was sie übernommen hat: gezählt für die ${periodDe(r)}, auch je Ministerium.`
}

/** What the page counts, and what it does not say: the sources name no reasons and no effect. */
export function bedingungenLedeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Wer zu einem Gesetzentwurf Stellung nehmen will, braucht eine Begutachtung und Zeit dafür. Diese Seite zählt für die ${periodDe(r)}, wie es darum stand: gegen Maßstäbe amtlicher Stellen oder als schlichte Tatsache. Warum etwas so war und was eine Stellungnahme bewirkt hat, steht nicht in den Quellen.`
}

/**
 * The dated line under the lede, in the style of `/genauigkeit`'s
 * `measuredLineDe`: the day, the sources, and that the count stays as it
 * was while the drafts' own pages run on.
 */
export function countedLineDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Gezählt am ${formatDateDe(r.countedOn)} aus den Listen des Parlaments und dem RIS. Die Seiten der Entwürfe zeigen den laufenden Stand.`
}

/* ------------------------------------------------------------------ */
/* 1. Gab es eine Begutachtung?                                        */
/* ------------------------------------------------------------------ */

/**
 * „205 Bundesgesetze der XXVIII. Gesetzgebungsperiode im Bundesgesetzblatt":
 * the whole above the rows. Each caption names the period (29.11.2026,
 * maintainer): a section is quoted and screenshotted on its own, and „der
 * Periode" said nothing without the page's lede.
 */
export function lawsWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${countLabelDe(r.laws.total, 'Bundesgesetz', 'Bundesgesetze')} der ${periodDe(r)} im Bundesgesetzblatt`
}

export type LawRoute = 'consulted' | 'none' | 'committee' | 'exempt' | 'unknown'

/**
 * The five ways a law of the period came about, in the site's words for
 * them: „ohne Begutachtung" and „Ausschussbegutachtung" as a law's page
 * says them (`vorlageBegutachtung` in `app/utils/spine.ts`), the budget
 * procedure as the list's „Methode" names it (`MethodEntwurfsliste`), and
 * „nicht feststellbar" as the rail says it. The classes are the production
 * classification's (`server/utils/ris/skippedLaws.ts`).
 */
export const LAW_ROUTE_DE: Record<LawRoute, string> = {
  consulted: 'mit Begutachtung',
  none: 'ohne Begutachtung',
  committee: 'Ausschussbegutachtung',
  exempt: 'Budgetverfahren',
  unknown: 'nicht feststellbar',
}

/* By how much input the way opened, the gap of the sources last (29.11.2026, `ZahlenLawRoutes`): an order of ways, never of actors. */
const LAW_ROUTES: readonly LawRoute[] = ['consulted', 'committee', 'exempt', 'none', 'unknown']

/** The laws by way, each as a percentage of the 205 with its count before it. */
export function lawRouteMeters(r: BedingungenRecord = BEDINGUNGEN): MeterRow[] {
  return meterRows(LAW_ROUTES.map((key) => ({ key, label: LAW_ROUTE_DE[key], part: r.laws[key] })), r.laws.total)
}

/* ------------------------------------------------------------------ */
/* 2. Wie lang war die Frist?                                          */
/* ------------------------------------------------------------------ */

const REGELFALL = FRIST_WEEKS_DE.length - 1

/** „165 Entwürfe der XXVIII. Gesetzgebungsperiode, nach der Frist in ganzen Wochen": the whole above the rows. */
export function fristWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${countLabelDe(r.frist.drafts, 'Entwurf', 'Entwürfe')} der ${periodDe(r)}, nach der Frist in ganzen Wochen`
}

/**
 * The weeks as rows, each as a percentage of the 165 with its count before
 * it. The last row is the Regelfall, said
 * in its label („6 Wochen und mehr · Regelfall"), never in a colour.
 */
export function fristWeekMeters(r: BedingungenRecord = BEDINGUNGEN): MeterRow[] {
  return meterRows(
    FRIST_WEEKS_DE.map((label, i) => ({ key: `w${i}`, label: i === REGELFALL ? `${label} · Regelfall` : label, part: r.frist.weeks[i] ?? 0 })),
    r.frist.drafts,
  )
}

/** One side of the Regelfall, as the line above the columns names it. */
export interface FristSide {
  label: string
  /** „122"; absent for an empty whole. */
  count?: string
  /** „74 %"; „–" for an empty whole. */
  figure: string
  part: number
}

/**
 * The Frist as one column chart (29.11.2026, maintainer; until then seven
 * lying bars and a line of figures under them). The weeks are ordered, so
 * they are a distribution, drawn as the ministries' rows draw it
 * (`MeterColumns`), here large and scaled to the tallest column. Every
 * figure of the old line now stands where it belongs in the chart:
 *
 *  - the two sides of the Regelfall on ONE line above the columns, each
 *    over a bracket of its columns, in the grammar of the Vorlage split
 *    (`earlySplit`): label, count, percentage, so „122 von 165" can be
 *    quoted off the chart;
 *  - the median as a rule at its place on the axis of weeks: a column
 *    spans its week, so 28 days stand at the start of „4 bis unter 5";
 *    a median of six weeks or more stands at the start of the open last
 *    column, which has no width in days;
 *  - the shortest and the longest Frist at the two ends of the axis.
 *
 * The percentages of the columns and of the two sides each add up to 100
 * (largest remainder, as the meters).
 */
export function fristChart(r: BedingungenRecord = BEDINGUNGEN): {
  columns: { label: string; tick: string; part: number; count: string; figure: string }[]
  /** The tallest column, the chart's full height. */
  max: number
  under: FristSide
  regelfall: FristSide
  median: { text: string; /** Its place on the axis, 0 to 100, in percent of the chart's width. */ at: number }
  shortest: string
  longest: string
} {
  const f = r.frist
  const columns = fristWeekMeters(r).map((m, i) => ({
    label: m.label,
    tick: FRIST_WEEKS_SHORT_DE[i]!,
    part: m.part,
    count: formatNumberDe(m.part),
    figure: m.figure,
  }))
  const full = f.weeks[REGELFALL] ?? 0
  const shorter = f.drafts - f.unknown - full
  const [under, regelfall] = meterRows(
    [
      { key: 'under', label: 'unter sechs Wochen', part: shorter },
      { key: 'regelfall', label: 'Regelfall: 6 Wochen und mehr', part: full },
    ],
    f.drafts,
  ) as [MeterRow, MeterRow]
  const side = ({ label, count, figure, part }: MeterRow): FristSide => ({ label, figure, part, ...(count ? { count } : {}) })
  return {
    columns,
    max: Math.max(0, ...f.weeks),
    under: side(under),
    regelfall: side(regelfall),
    median: { text: `Median ${medianWeeksDaysDe(f.medianDays)}`, at: (100 * Math.min(f.medianDays / 7, REGELFALL)) / FRIST_WEEKS_DE.length },
    shortest: `kürzeste Frist ${countLabelDe(f.minDays, 'Tag', 'Tage')}`,
    longest: `längste ${countLabelDe(f.maxDays, 'Tag', 'Tage')}`,
  }
}

/**
 * Where each Frist starts: the sentence about RIS's entry, and the drafts RIS
 * has no record of, to be linked by the page, with the rest of their
 * sentence. `parliament` is null when RIS has every draft.
 */
export function fristStartDe(r: BedingungenRecord = BEDINGUNGEN): {
  ris: string
  parliament: { drafts: { citation: string; path: string }[]; rest: string } | null
} {
  const f = r.frist
  const ris = `Für ${formatNumberDe(f.startFromRis)} der ${countLabelDe(f.drafts, 'Entwurf', 'Entwürfe')} gibt es diesen Eintrag.`
  if (!f.startFromParliament.length) return { ris, parliament: null }
  const one = f.startFromParliament.length === 1
  return {
    ris,
    parliament: {
      drafts: f.startFromParliament.map((d) => ({ citation: d.citation, path: draftPath(r.gp, d.inr) })),
      rest: one
        ? 'steht nicht im RIS; dort zählt der Tag, an dem der Entwurf im Parlament eingelangt ist.'
        : 'stehen nicht im RIS; dort zählt der Tag, an dem der jeweilige Entwurf im Parlament eingelangt ist.',
    },
  }
}

/** „Zum Vergleich": the APA's share beside the same cut counted here, both ways. */
export function apaComparisonDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const c = r.sinceCut
  const fromRis = c.weeks[REGELFALL] ?? 0
  const n = formatNumberDe(c.drafts)
  return `Die APA hat am ${formatDateDe(APA_FRIST_COUNT.publishedOn)} für die ${n} Entwürfe seit dem ${formatDateDe(c.since)} gemeldet, dass ${APA_FRIST_COUNT.regelfallPercent} % eine Frist von sechs Wochen oder mehr hatten. Vom Einlangen im Parlament gezählt, sind es hier ${formatNumberDe(c.byArrival.regelfall)} von ${n} (${shareTenthDe(c.byArrival.regelfall, c.drafts)} %); vom Beginn laut RIS ${formatNumberDe(fromRis)} von ${n} (${shareTenthDe(fromRis, c.drafts)} %).`
}

/* ------------------------------------------------------------------ */
/* 3. Kam die Regierungsvorlage vor dem Ende der Frist?                 */
/* ------------------------------------------------------------------ */

/**
 * The whole above the rows, as a line of figures: the drafts with a
 * Vorlage, of all, and the remainder named. „127 von 165 Entwürfen mit
 * Regierungsvorlage · 38 bisher ohne".
 */
export function earlyWholeDe(r: BedingungenRecord = BEDINGUNGEN): string[] {
  const e = r.early
  return [
    `${formatNumberDe(e.withVorlage)} von ${countLabelDe(r.frist.drafts, 'Entwurf', 'Entwürfen')} der ${periodDe(r)} mit Regierungsvorlage`,
    `${formatNumberDe(e.withoutVorlage)} bisher ohne`,
  ]
}

/**
 * When the early Vorlagen came, as a clause true of every one of them.
 * NOT „während die Begutachtung noch lief" (the draft pages' „Eingebracht
 * noch während der Begutachtung", `earlyVorlageWhenDe`): that page also
 * says „noch vor Beginn der Begutachtung" where it applies, and of the nine
 * of 28.11.2026 three Vorlagen (33, 92, 116/ME) were tabled the day before
 * their draft reached Parliament, three more (115, 162, 164/ME) the same
 * day. The record holds Parliament's Einlangen, not RIS's start, so which
 * of them came before the Begutachtung began cannot be told here; the
 * clause says only what holds for all. The last day counts as early
 * (`tabledBeforeFristEnd`), so the clause names it where one Vorlage came
 * on it.
 */
function earlyClauseDe(r: BedingungenRecord): string {
  const onLastDay = r.early.items.some((i) => i.rvDate === i.deadline)
  return onLastDay ? 'bevor die Frist abgelaufen war, oder an ihrem letzten Tag' : 'bevor die Frist abgelaufen war'
}

/** One end of the split bar: its words, its count and its percentage. */
export interface SplitEnd {
  label: string
  /** „118"; absent for an empty whole. */
  count?: string
  /** „93 %" (`percentLabelDe`); „–" for an empty whole. */
  figure: string
}

/**
 * The Vorlagen by when they were tabled, as ONE bar of the 127, drawn as
 * the page's other wholes (`StackChart`, 29.11.2026, maintainer; until
 * then both ends named on one line above a meter): a two-part split needs
 * no second bar, and a caption, a label, a note and the prose around one
 * bar were five kinds of text for one number. The ink part is those tabled
 * after the Frist, the side the ministries' „nach Fristende im Parlament"
 * column shows; the grey part the early ones, whose list the fold below
 * holds. Both ends carry count before percentage, so the
 * figure can be quoted as „9 von 127"; the labels say „im Parlament", so a
 * screenshot of the bar explains itself. „bis Fristende" where one came on
 * the last day, which counts as early (`earlyClauseDe`).
 */
export function earlySplit(r: BedingungenRecord = BEDINGUNGEN): { after: SplitEnd; early: SplitEnd; part: number; whole: number } {
  const e = r.early
  const late = e.withVorlage - e.early
  const [after, early] = meterRows(
    [
      { key: 'after', label: 'nach Fristende im Parlament', part: late },
      { key: 'early', label: r.early.items.some((i) => i.rvDate === i.deadline) ? 'bis Fristende im Parlament' : 'vor Fristende im Parlament', part: e.early },
    ],
    e.withVorlage,
  ) as [MeterRow, MeterRow]
  const end = ({ label, count, figure }: MeterRow): SplitEnd => ({ label, figure, ...(count ? { count } : {}) })
  return { after: end(after), early: end(early), part: late, whole: e.withVorlage }
}

/** „Die 9 Entwürfe, deren Regierungsvorlage eingebracht wurde, bevor die Frist abgelaufen war": the table's caption. */
export function earlyTableCaptionDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const n = r.early.items.length
  return n === 1
    ? `Der Entwurf, dessen Regierungsvorlage eingebracht wurde, ${earlyClauseDe(r)}`
    : `Die ${formatNumberDe(n)} Entwürfe, deren Regierungsvorlage eingebracht wurde, ${earlyClauseDe(r)}`
}

/** One draft whose Vorlage came early, as a row of the table: link, short ministry, and the dates. */
export function earlyRowView(item: BedingungenEarlyItem): {
  key: number
  citation: string
  title: string
  path: string
  ministry: string
  /** ISO: the Frist from its start to its end, for the page to write as a span (`fristRangeDe` in `app/utils/deadlines.ts`). */
  fristStart: string
  fristEnd: string
  rv: string
  rvDate: string
} {
  return {
    key: item.inr,
    citation: item.citation,
    title: item.title,
    path: draftPath(item.gp, item.inr),
    ministry: ministryShortDe(item.ministry),
    fristStart: item.fristStart,
    fristEnd: item.deadline,
    rv: item.rvCitation,
    rvDate: formatDateDe(item.rvDate),
  }
}

/**
 * The early drafts as the rows of the folded list, grouped by ministry
 * (displayed name, German collation, as the ministries' rows), in the
 * record's order within one: so the list reads beside the „nach
 * Fristende" column of `#ministerien`. By name, never by a count.
 */
export function earlyRowsByMinistry(r: BedingungenRecord = BEDINGUNGEN): ReturnType<typeof earlyRowView>[] {
  return r.early.items.map(earlyRowView).sort((a, b) => a.ministry.localeCompare(b.ministry, 'de'))
}

/* ------------------------------------------------------------------ */
/* 4. Sagt die Regierungsvorlage, was sie übernommen hat?              */
/* ------------------------------------------------------------------ */

/** The five classes of the hand reading (`data/bedingungen-gp<n>-klassen.json`), 1 to 5. */
export const ACCOUNT_CLASS_DE = [
  'sagt im Ganzen, welchen Anregungen gefolgt wurde',
  'sagt es bei einzelnen Bestimmungen',
  'erwähnt die Begutachtung, ohne zu sagen, was übernommen wurde',
  'sagt dazu nichts',
  'nicht lesbar',
] as const

/** The label of class 1..5; the empty string for anything else. */
export function accountClassDe(k: number): string {
  return ACCOUNT_CLASS_DE[k - 1] ?? ''
}

/** „119 Regierungsvorlagen der XXVIII. Gesetzgebungsperiode mit Ministerialentwurf, ihre Erläuterungen gelesen": the whole above the rows. */
export function accountsWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${countLabelDe(r.accounts.vorlagen, 'Regierungsvorlage', 'Regierungsvorlagen')} der ${periodDe(r)} mit Ministerialentwurf, ihre Erläuterungen gelesen`
}

/**
 * The Vorlagen by what their Erläuterungen say, each as a percentage of the
 * 119 with its count before it. Under the
 * row „bei einzelnen Bestimmungen", the ones that name a suggestion and who
 * made it without naming the Begutachtung (no note at 0).
 *
 * „nicht lesbar" IS A ROW ONLY WHERE THERE IS ONE (maintainer, 29.11.2026).
 * The other zero of the list, „sagt im Ganzen", is a finding about the
 * Vorlagen and stays at 0; an unreadable count of 0 says something about
 * the reading, and as an empty bar it was noise. The fact is kept where the
 * reading is described: `accountScopeDe` says that all were readable.
 */
export function accountMeters(r: BedingungenRecord = BEDINGUNGEN): MeterRow[] {
  const a = r.accounts
  return meterRows(
    ACCOUNT_CLASS_DE.map((label, i) => {
      const note = i === 1 && a.singleWithoutNaming
        ? `${formatNumberDe(a.singleWithoutNaming)} davon ${a.singleWithoutNaming === 1 ? 'nennt' : 'nennen'} eine Anregung und wer sie gemacht hat, ohne die Begutachtung zu nennen.`
        : undefined
      return { key: `k${i + 1}`, label, part: a.classes[i] ?? 0, ...(note ? { note } : {}) }
    }).filter((row, i) => i !== UNREADABLE || row.part > 0),
    a.vorlagen,
  )
}

/** The place of „nicht lesbar" among the classes: the last one. */
const UNREADABLE = ACCOUNT_CLASS_DE.length - 1

/**
 * What the count covers and leaves out, for the method text: Vorlagen of
 * drafts of an earlier period, that every one was readable (said here
 * while the list has no row „nicht lesbar", `accountMeters`), and those
 * without a draft.
 */
export function accountScopeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const a = r.accounts
  const earlier = `${formatNumberDe(a.fromEarlierPeriod)} der ${formatNumberDe(a.vorlagen)} Vorlagen ${a.fromEarlierPeriod === 1 ? 'geht' : 'gehen'} auf Entwürfe einer früheren Gesetzgebungsperiode zurück.`
  const readable = (a.classes[UNREADABLE] ?? 0) === 0 && a.vorlagen > 0 ? `Alle ${formatNumberDe(a.vorlagen)} waren lesbar.` : ''
  const without = `${formatNumberDe(a.withoutDraft)} weitere ${a.withoutDraft === 1 ? 'Regierungsvorlage ist' : 'Regierungsvorlagen sind'} mit keinem Ministerialentwurf verknüpft und nicht gezählt.`
  return [earlier, readable, without].filter(Boolean).join(' ')
}

/** „Die 14 Stellen im Wortlaut": the disclosure's label. */
export function examplesSummaryDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const n = r.accounts.examples.length
  return n === 1 ? 'Die Stelle im Wortlaut' : `Die ${formatNumberDe(n)} Stellen im Wortlaut`
}

/** One passage of „Die Stellen im Wortlaut", ready to lay out. */
export interface AccountExampleView {
  citation: string
  /** The page of the Vorlage's first linked draft; null where no draft citation can be read. */
  path: string | null
  title: string
  classLabel: string
  quote: string
  sourceLabel: string
  sourceUrl: string
  begutachtungNamed: boolean
}

export function accountExampleView(e: BedingungenAccountExample): AccountExampleView {
  const first = e.drafts.map(draftRefOf).find(Boolean) ?? null
  return {
    citation: e.citation,
    path: first?.path ?? null,
    title: e.title,
    classLabel: accountClassDe(e.class),
    quote: e.quote,
    sourceLabel: `Erläuterungen zu ${e.citation}`,
    sourceUrl: e.sourceUrl,
    begutachtungNamed: e.begutachtungNamed,
  }
}

/* ------------------------------------------------------------------ */
/* 5. Nach Ministerium                                                 */
/* ------------------------------------------------------------------ */

export function ministriesIntroDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const c = r.sinceCut
  const since = formatDateDe(c.since)
  const day = c.since === GOVERNMENT_CUT ? `, ${GOVERNMENT_CUT_CLAUSE_DE}` : ''
  const earlier = `${formatNumberDe(c.earlier)} ${c.earlier === 1 ? 'früherer' : 'frühere'} der Periode ${c.earlier === 1 ? 'steht' : 'stehen'} nicht darin`
  return `Die beiden Listen zählen die ${countLabelDe(c.drafts, 'Entwurf', 'Entwürfe')}, die seit dem ${since} im Parlament eingelangt sind${day}; ${earlier}. Sie sind nach dem Namen geordnet und keine Ranglisten.`
}

/**
 * The Regelfall in days, the length at which the median's bar is full: the
 * first day of the last week class (`FRIST_WEEKS_DE`, six whole weeks), the
 * production `FULL_FRIST_DAYS` of `app/utils/deadlines.ts`, which `shared/`
 * cannot import; `tests/bedingungen.test.ts` holds the two equal.
 */
export const REGELFALL_DAYS = REGELFALL * 7

/**
 * The four figures of a ministry's rows in full: each figure's own label,
 * spoken by a screen reader in every row; the eye reads the head instead.
 *
 * EVERY BAR GROWS TOWARDS THE SAME SIDE (maintainer, 29.11.2026): a full
 * bar is every draft at six weeks or more, every Vorlage tabled after the
 * Frist had ended, every Vorlage saying what it took up. So the row counts
 * the Vorlagen „nach Fristende", not „vor": with „vor", a longer bar meant
 * the opposite of the bar beside it. The label stays a statement of time,
 * no word that judges; the section `#vorlage` shows both sides.
 */
export const MINISTRY_FIGURES_DE = {
  median: 'Median der Frist',
  weeks: 'Frist nach Wochen',
  afterFrist: 'Regierungsvorlage nach Fristende im Parlament',
  says: 'Regierungsvorlage nennt übernommene Anregungen',
} as const

/**
 * The two ministries' tables (29.11.2026, maintainer on a mock: one table
 * of five columns under a two-tier head was „very dense, the headers are
 * not easy to read"): each a heading, one sentence of what it shows, and a
 * head of one tier, for the eye only. „nach Fristende im Parlament" is the
 * label of the same side in `#vorlage`'s bar.
 */
/**
 * The legend in the head of the Vorlagen' table (29.11.2026, maintainer,
 * option A of three): what each part of a row's two bars stands for, under
 * the column's name, in the head that sticks to the window, so it stays in
 * sight over all thirteen rows. The words of each part, keyed as the bars'
 * segments are; the tones are the page's. „bis" where a Vorlage came on the
 * Frist's last day, as section 3 says it (`earlySplit`). The same words,
 * with their counts, are what a screen reader hears in each cell
 * (`ministryRestDe`), since the bars are hidden from it.
 */
export function ministryLegendDe(r: BedingungenRecord = BEDINGUNGEN): {
  afterFrist: { after: string; early: string }
  says: { says: string; mentions: string; nothing: string }
} {
  return {
    afterFrist: { after: 'nach', early: r.early.items.some((i) => i.rvDate === i.deadline) ? 'bis' : 'vor' },
    says: { says: 'nennt sie', mentions: 'erwähnt nur die Begutachtung', nothing: 'sagt nichts dazu' },
  }
}

/** The rest of a row's share in words, for a screen reader: „1 vor Fristende", „1 erwähnt die Begutachtung nur, 4 sagen nichts dazu". Empty where there is no rest. */
export function ministryRestDe(key: 'afterFrist' | 'says', row: { early: number; mentions: number; nothing: number }, r: BedingungenRecord = BEDINGUNGEN): string {
  if (key === 'afterFrist') {
    return row.early ? `${formatNumberDe(row.early)} ${ministryLegendDe(r).afterFrist.early} Fristende` : ''
  }
  const parts = [
    row.mentions ? `${formatNumberDe(row.mentions)} ${row.mentions === 1 ? 'erwähnt' : 'erwähnen'} die Begutachtung nur` : '',
    row.nothing ? `${formatNumberDe(row.nothing)} ${row.nothing === 1 ? 'sagt' : 'sagen'} nichts dazu` : '',
  ].filter(Boolean)
  return parts.join(', ')
}

export const MINISTRY_HEAD_DE = {
  frist: {
    heading: 'Frist',
    lead: 'Wie lange jedes Ministerium Zeit für Stellungnahmen gegeben hat. Beim Median ist der volle Balken der Regelfall von sechs Wochen.',
    name: 'Ministerium',
    weeks: 'Frist nach Wochen',
    median: 'Median der Frist',
  },
  vorlage: {
    heading: 'Regierungsvorlage',
    lead: 'Was aus den Entwürfen geworden ist, die schon eine Regierungsvorlage haben: ob sie ins Parlament kam, nachdem die Frist für Stellungnahmen abgelaufen war, und ob ihre Erläuterungen nennen, welche Anregungen aus der Begutachtung übernommen wurden.',
    name: 'Ministerium',
    afterFrist: 'nach Fristende im Parlament',
    says: 'nennt übernommene Anregungen',
  },
} as const

/**
 * What a share's cell says where there is nothing to count, in words and
 * without a bar (maintainer, 29.11.2026). Not a dash, which needed a legend
 * under the table, and never an empty track: that is what 0 % looks like,
 * and „none of its Vorlagen says it" is another statement than „it has no
 * Vorlage of its own".
 */
export const MINISTRY_NOTHING_DE = {
  afterFrist: 'bisher keine Vorlage',
  says: 'keine eigene Vorlage',
} as const

/** A share as a row figure and its bar: „5 von 24" in muted ink, „21 %" in ink; null where the base is 0 (the cell then says so in words, `MINISTRY_NOTHING_DE`, no bar). */
export interface MinistryShare {
  count: string
  percent: string
  part: number
  whole: number
}

/** „5 von 24": the base always printed, since it differs from the row's drafts. */
function ministryShare(part: number, whole: number): MinistryShare | null {
  return whole === 0 ? null : { count: nVonN(part, whole), percent: percentDe(part, whole), part, whole }
}

/**
 * The ticks of the seven week classes, short: each names the upper bound of
 * its class, so a Frist of 12 days is found without a note („< 2"). In
 * signs because the words do not fit under seven small upright bars of a
 * ministry's row (`MeterColumns`, 29.11.2026; in the ministries' table
 * before it, „unter 2" in seven heads pushed the last column out of the
 * frame). The ticks are for the eye; the class in full („1 bis unter 2
 * Wochen", `FRIST_WEEKS_DE`) is what a screen reader is given. A no-break
 * space keeps sign and number together.
 */
export const FRIST_WEEKS_SHORT_DE = ['<\u00A01', '<\u00A02', '<\u00A03', '<\u00A04', '<\u00A05', '<\u00A06', '≥\u00A06'] as const

/**
 * The ministries' rows in the order of their DISPLAYED names
 * (`ministryShortDe`, German collation): still by name, never by a figure.
 * The record orders by the full name, which puts „Bundeskanzleramt" first
 * and the Büro last; the short names are what the reader scans.
 */
export function ministryRowsByShortName(r: BedingungenRecord = BEDINGUNGEN): ReturnType<typeof ministryRowView>[] {
  return r.ministries.rows
    .map((row) => ministryRowView(row, r.gp))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

/**
 * One ministry's row (29.11.2026, a row with bars in place of the table;
 * percentages with the counts in sight, `docs/decisions/framing.md`): short
 * name, link, the number of drafts, and three figures. The median against
 * the Regelfall, its bar's part capped at the whole; the seven week classes
 * as counts of the ministry's drafts with their ticks, for the small upright
 * bars (`MeterColumns`), whose last one is the Regelfall; and the two
 * Vorlage shares, each rounded on its own (`percentDe`), null where the base
 * is 0. Until 29.11.2026 the share at the Regelfall stood as a fourth figure
 * with a bar; it repeated the last upright bar and went.
 */
export function ministryRowView(row: BedingungenMinistryRow, gp: string = BEDINGUNGEN.gp) {
  return {
    code: row.code,
    name: ministryShortDe(row.name),
    query: ministryListQuery(row.code, gp),
    /** „27 Entwürfe", „1 Entwurf". */
    drafts: countLabelDe(row.drafts, 'Entwurf', 'Entwürfe'),
    median: {
      /** „3,0 Wochen". */
      text: `${weeksDe(row.medianDays)} Wochen`,
      days: row.medianDays,
      part: Math.min(row.medianDays, REGELFALL_DAYS),
      whole: REGELFALL_DAYS,
    },
    /** The Vorlagen tabled after the Frist had ended: the record counts the early ones, the row shows the others (`MINISTRY_FIGURES_DE`). */
    afterFrist: ministryShare(row.withVorlage - row.early, row.withVorlage),
    says: ministryShare(row.says, row.vorlagen),
    /**
     * The rest of each share by class, for its bar in the stacked bars'
     * tones (29.11.2026): the Vorlagen tabled before the Frist ended, and
     * of those that do not say what they took up, the ones that mention the
     * Begutachtung and the ones that say nothing. The record's own counts.
     */
    early: row.early,
    mentions: row.mentions,
    nothing: row.nothing,
    weeks: FRIST_WEEKS_DE.map((label, i) => {
      const part = row.weeks[i] ?? 0
      // The tick without its inner space („<2"): seven of them stand in the
      // width of seven small bars, and with the space they ran together.
      return { label: i === REGELFALL ? `${label} · Regelfall` : label, tick: FRIST_WEEKS_SHORT_DE[i]!.replace(/\s/g, ''), part, whole: row.drafts, count: formatNumberDe(part) }
    }),
  }
}

/** „Nicht in der Liste: 13 Regierungsvorlagen": the disclosure's label, the shared and the left-out together. */
export function notInListDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const n = r.ministries.shared.length + r.ministries.leftOut.length
  return `Nicht in der Liste: ${countLabelDe(n, 'Regierungsvorlage', 'Regierungsvorlagen')}`
}

/** „Von mehreren Ministerien: 4". */
export function sharedHeadDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Von mehreren Ministerien: ${formatNumberDe(r.ministries.shared.length)}`
}

/**
 * Why the Vorlagen of several ministries stand in no row, under their head
 * in „Nicht in der Liste", where the reader asks it (29.11.2026; the
 * left-out Vorlagen give theirs on each row). True of all four, 473 d.B.
 * included, whose WFA names one Einbringende Stelle: the evidence in
 * `docs/decisions/framing.md`, „A Vorlage whose drafts come from several
 * ministries counts to none".
 */
export const SHARED_REASON_DE = 'Sie zählen zu keinem Ministerium, weil sich nicht verlässlich sagen lässt, welches für ihre Erläuterungen verantwortlich ist.'

export function sharedItemView(s: BedingungenSharedVorlage): { citation: string; path: string; title: string; classLabel: string; ministries: string } {
  return {
    citation: s.citation,
    // The Vorlage's own address; it leads on to its draft's page.
    path: vorlagePath(s.gp, 'I', s.inr),
    title: s.title,
    classLabel: accountClassDe(s.class),
    ministries: s.ministries.map(ministryShortDe).join(', '),
  }
}

/** „Mit einem Entwurf vor dem 03.03.2025 oder aus einer früheren Periode: 9". */
export function leftOutHeadDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Mit einem Entwurf vor dem ${formatDateDe(r.ministries.since)} oder aus einer früheren Periode: ${formatNumberDe(r.ministries.leftOut.length)}`
}

export function leftOutItemView(l: BedingungenLeftOut, r: BedingungenRecord = BEDINGUNGEN): {
  citation: string
  reason: string
  drafts: { citation: string; path: string | null }[]
} {
  return {
    citation: l.citation,
    reason: l.reason === 'earlier-period' ? 'Entwurf aus einer früheren Gesetzgebungsperiode' : `Entwurf vor dem ${formatDateDe(r.ministries.since)}`,
    drafts: l.drafts.map((d) => ({ citation: d, path: draftRefOf(d)?.path ?? null })),
  }
}

/* ------------------------------------------------------------------ */
/* The sections' „Methode" (`app/components/method/MethodZahlen*.vue`)  */
/* ------------------------------------------------------------------ */

export function startComparedDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const f = r.frist
  const c = f.startCompared
  const full = f.weeks[REGELFALL] ?? 0
  const byArrival = f.byArrival.weeks[REGELFALL] ?? 0
  return `Bei ${formatNumberDe(c.same)} von ${countLabelDe(f.startFromRis, 'Entwurf', 'Entwürfen')} nennen RIS und Parlament denselben Tag. Bei ${formatNumberDe(c.risEarlier)} liegt der Beginn im RIS früher, bei ${formatNumberDe(c.risLater)} später: Das Parlament verzeichnet den Tag, an dem ein Entwurf dort einlangt. Vom Einlangen gezählt, ${byArrival === 1 ? 'hätte' : 'hätten'} ${formatNumberDe(byArrival)} statt ${formatNumberDe(full)} Entwürfe sechs Wochen oder mehr.`
}

/** One sentence per draft whose end differs between RIS and Parliament; none when they agree. */
export function endDiffersDe(r: BedingungenRecord = BEDINGUNGEN): string[] {
  return r.frist.endDiffers.map((d) => `Bei ${d.citation} nennt das RIS ein anderes Ende (${formatDateDe(d.ris)}) als das Parlament (${formatDateDe(d.parliament)}); gezählt ist das Ende laut Parlament.`)
}

export function readingDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const x = r.accounts.reading
  return `Eine Suche nach Wörtern wie „Begutachtung“, „Stellungnahme“ und „Anregung“ hat ${countLabelDe(x.passages, 'Stelle', 'Stellen')} in ${countLabelDe(x.vorlagenWithPassages, 'Regierungsvorlage', 'Regierungsvorlagen')} gefunden. Jede wurde gelesen und mit den Erläuterungen des Entwurfs verglichen (${countLabelDe(x.draftDocuments, 'Dokument', 'Dokumente')}): Eine Stelle zählt, wenn sie im Entwurf noch nicht stand, denn der Entwurf kann über seine Begutachtung nichts berichten. In ${formatNumberDe(x.sampleVorlagen)} der Vorlagen, die dazu nichts sagen, wurde jeder neue Satz gelesen (${countLabelDe(x.sampleSentences, 'Satz', 'Sätze')}), in allen jeder neue Satz, der vom Übernehmen spricht oder eine Stelle nennt, die Stellungnahmen abgibt (${formatNumberDe(x.sweepSentences)}). Das hat ${countLabelDe(x.movedBySweep, 'Vorlage', 'Vorlagen')} in eine andere Zeile gebracht.`
}
