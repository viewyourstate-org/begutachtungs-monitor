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
import type { TakenUp } from '../types'
import data from '../data/bedingungen.json'
import { KLUBS_SECTION_LIVE, MINISTRIES_SECTION_LIVE, alsoByKlubDe, alsoByMinistryDe } from './bedingungenSections'
import { countLabelDe, formatDateDe, formatNumberDe, medianWeeksDaysDe, spanInDays, weeksDe } from './format'
import { gapDe, type GapKind } from './gaps'
import { largestRemainder } from './genauigkeit'
import { BEDINGUNGEN_MASSSTAB } from './massstab'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_PATH, VORLAGE_RULES_DE } from './rechtslage'
import { itemKindOfLawItem, itemPath, vorlagePath, type LawItemKind } from './procedureRoot'
import type { OwnClaim } from './sectionClaims'
import { takenUpWordsDe } from './takenUpSearch'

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
  /** The Stellungnahmen Parliament lists to the draft, and how many are dated after the day the Vorlage was tabled; both dated up to `countedOn`. */
  statements: { total: number; after: number }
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
  /** Its linked drafts („15/ME XXVIII"); the first one's page is where the citation leads. */
  drafts: string[]
  class: number
}

/** A Vorlage with a linked draft outside the cut, and why. */
export interface BedingungenLeftOut {
  citation: string
  reason: 'earlier-period' | 'before-cut'
  drafts: string[]
}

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

export interface BedingungenRecord {
  gp: string
  /** The Vienna day the lists were read. */
  countedOn: string
  frist: {
    drafts: number
    /** The seven week bins of `FRIST_WEEKS_DE`. */
    weeks: number[]
    /** Drafts per length of the Frist in days, the known ones: what the histogram bins into weeks. */
    byDay: Record<string, number>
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
  early: {
    withVorlage: number
    early: number
    withoutVorlage: number
    items: BedingungenEarlyItem[]
  }
  accounts: {
    readOn: string
    vorlagen: number
    fromEarlierPeriod: number
    withoutDraft: number
    /** Counts of class 1..5. */
    classes: number[]
    singleWithoutNaming: number
    /** Vorlagen tabled before Parliament listed a Stellungnahme to any of their drafts. */
    beforeStatements: { citation: string; class: number }[]
    reading: BedingungenReading
    examples: BedingungenAccountExample[]
  }
  laws: { readOn: string; total: number; consulted: number; none: number; committee: number; exempt: number; unknown: number }
  /**
   * The time in Parliament of the laws „ohne Begutachtung" (05.12.2026):
   * every one of `laws.none`, as a row with its days or as unread with the
   * reason, `rows` + `unread` = `laws.none`.
   */
  parliamentTime: {
    /** `laws.none`, the whole. */
    laws: number
    /** Whole weeks of `days`, one bin per week from 0 to the longest; none open. */
    weeks: number[]
    /** Laws per length in days: what the week bins are made of. */
    byDay: Record<string, number>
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
 * The list `/entwuerfe` filtered to one ministry's Gesetzesentwürfe of the
 * period, open and closed: the query the list reads (`draftFiltersFromQuery`
 * in `app/utils/draftFilters.ts`: `art`, `gp`, and `ministry` as the code;
 * status „all" is its default and stays out of the address). Gesetzesentwürfe
 * only (29.11.2026): without `art` the list held the ministry's
 * Verordnungsentwürfe too, and „27 Entwürfe" led to 61 rows. It still holds
 * the drafts before the cut and the few the RIS alone holds, which
 * `ministriesIntroDe` says. A query, not an address, so the caller resolves
 * it under the site's own path.
 */
export function ministryListQuery(code: string, gp: string = BEDINGUNGEN.gp): { art: 'gesetz'; gp: string; ministry: string } {
  return { art: 'gesetz', gp, ministry: code }
}

/* ------------------------------------------------------------------ */
/* The yardsticks and the one outside figure                           */
/* ------------------------------------------------------------------ */

/** „Der Nationalrat hat die Mitglieder der Bundesregierung am 16.05.2017 ersucht,": the lead-in to the Entschließung's words. */
export function entschliessungLeadDe(): string {
  return `Der Nationalrat hat die Mitglieder der Bundesregierung am ${formatDateDe(BEDINGUNGEN_MASSSTAB.uebernommen.adoptedOn)} ersucht,`
}

/**
 * The checks `/zahlen` counts that also stand at a draft's Vorlage
 * (29.11.2026, maintainer): the same question, the same yardstick in the
 * same frame (`YardstickFrame`), a link to the section. The questions are
 * `/zahlen`'s section headings and the draft's row names; the frame takes
 * the yardsticks as they stand here (the shape of `Yardstick` in
 * `app/components/data/YardstickFrame.vue`).
 */
export const CHECK_DE = {
  vorlage: {
    question: 'Kam die Regierungsvorlage vor dem Ende der Begutachtungsfrist?',
    anchor: 'vorlage',
    /**
     * No general yardstick: no text read on 29.11.2026 sets in general when
     * a Vorlage may be tabled. „Keiner" stood here for an afternoon and was
     * wrong: the rights of the chambers and other bodies and the 1999
     * circular rule a part (`VORLAGE_RULES_DE`). Stated, never applied to a
     * draft: whether one of them binds a draft is not in the data. The link
     * leads to the texts read, so the absence carries its proof.
     */
    yardstick: {
      text: `Kein allgemeiner. ${VORLAGE_RULES_DE}`,
      source: 'Rechtslage',
      to: `${RECHTSLAGE_PATH}#${RECHTSLAGE_ANCHOR.vorlage}`,
    },
  },
  uebernommen: {
    question: 'Sagt die Regierungsvorlage, was sie übernommen hat?',
    anchor: 'uebernommen',
    yardstick: { ...BEDINGUNGEN_MASSSTAB.uebernommen, lead: entschliessungLeadDe() },
  },
} as const

/**
 * The way from a draft's check to the section that counts it, one text per
 * check so the two links of one section differ (maintainer, 29.11.2026):
 * „Alle Vorlagen: Kam sie vor dem Ende der Begutachtungsfrist?". The count covers one
 * period; on a draft of another the text names it, „Alle Vorlagen der
 * XXVIII. GP: …", so the link does not promise that draft's period.
 */
export function checkLinkDe(check: keyof typeof CHECK_DE, draftGp: string, r: BedingungenRecord = BEDINGUNGEN): string {
  const whose = draftGp === r.gp ? 'Alle Vorlagen' : `Alle Vorlagen der ${r.gp}. GP`
  return `${whose}: ${CHECK_LINK_QUESTION_DE[check]}`
}

/** The question of each check as the link asks it, about all Vorlagen. */
const CHECK_LINK_QUESTION_DE: Record<keyof typeof CHECK_DE, string> = {
  vorlage: 'Kam sie vor dem Ende der Begutachtungsfrist?',
  uebernommen: 'Was haben sie übernommen?',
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
  source: 'Meldung auf ORF.at',
  href: 'https://orf.at/stories/3449432/',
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

/** The page's description; „auch je Ministerium" and „auch nach Klubs" only while those sections stand on the page (`bedingungenSections.ts`). */
export function bedingungenDescriptionDe(r: BedingungenRecord = BEDINGUNGEN, byMinistry: boolean = MINISTRIES_SECTION_LIVE, byKlub: boolean = KLUBS_SECTION_LIVE): string {
  return `Gab es eine Begutachtung, wie lang war die Begutachtungsfrist, kam die Regierungsvorlage vor ihrem Ende, und sagt sie, was sie übernommen hat: gezählt für die ${periodDe(r)}${alsoByMinistryDe(byMinistry)}${alsoByKlubDe(byKlub)}.`
}

/** What the page counts, and what it does not say: the sources name no reasons and no effect. */
export function bedingungenLedeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `Wer zu einem Gesetzesentwurf Stellung nehmen will, bevor er ins Parlament kommt, braucht eine Begutachtung und Zeit dafür. Diese Seite zählt für die ${periodDe(r)}, wie es darum stand: gegen Maßstäbe amtlicher Stellen oder als schlichte Tatsache. Gezählt sind die Ministerialentwürfe, also die Gesetzesentwürfe der Ministerien, die das Parlament führt; Verordnungsentwürfe und Entwürfe, die nur im RIS stehen, sind nicht gezählt. Warum etwas so war und was eine Stellungnahme bewirkt hat, steht nicht in den Quellen.`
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
/* 2. Wie lang war die Begutachtungsfrist?                            */
/* ------------------------------------------------------------------ */

const REGELFALL = FRIST_WEEKS_DE.length - 1

/** „165 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode, nach der Frist in Wochen": the whole above the rows. „Ministerialentwürfe", since a section is quoted on its own (29.11.2026): „Entwürfe" took in the Verordnungsentwürfe, and „Gesetzesentwürfe" the few that stand in the RIS alone. */
export function fristWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${countLabelDe(r.frist.drafts, 'Ministerialentwurf', 'Ministerialentwürfe')} der ${periodDe(r)}, nach der Frist in Wochen`
}

/** A whole week as a class in words: „unter 1 Woche", „4 bis unter 5 Wochen". */
function weekClassDe(week: number): string {
  return week === 0 ? 'unter 1 Woche' : `${week} bis unter ${week + 1} Wochen`
}

/**
 * The weeks of the histogram as rows, each as a percentage of the 165 with
 * its count before it: every week one class up to the longest Frist, none
 * of them open, so all have one width (30.11.2026). The weeks of the
 * Regelfall say so in their words, never in a colour alone.
 */
export function fristWeekMeters(r: BedingungenRecord = BEDINGUNGEN): MeterRow[] {
  const weeks = Array.from({ length: Math.max(REGELFALL, Math.floor(r.frist.maxDays / 7)) + 1 }, () => 0)
  for (const [days, n] of Object.entries(r.frist.byDay)) weeks[Math.floor(Number(days) / 7)]! += n
  return meterRows(
    weeks.map((part, i) => ({ key: `w${i}`, label: i >= REGELFALL ? `${weekClassDe(i)} (Regelfall)` : weekClassDe(i), part })),
    r.frist.drafts,
  )
}

/**
 * „Genau vier Wochen hatten 28 Entwürfe, genau sechs Wochen 30.": what a
 * week's column hides (30.11.2026). Ministries set round lengths, so the
 * column „4 bis unter 5" is mostly exactly four weeks. The two lengths that
 * hold the most drafts (a test says when that stops being so); the second
 * is the Regelfall's.
 */
export function fristExactDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const four = r.frist.byDay[4 * 7] ?? 0
  const six = r.frist.byDay[REGELFALL * 7] ?? 0
  return `Genau vier Wochen ${four === 1 ? 'hatte' : 'hatten'} ${countLabelDe(four, 'Entwurf', 'Entwürfe')}, genau sechs Wochen ${formatNumberDe(six)}.`
}

/** One side of the Regelfall, as the legend under the histogram names it. */
export interface FristSide {
  label: string
  /** „122"; absent for an empty whole. */
  count?: string
  /** „74 %"; „–" for an empty whole. */
  figure: string
  part: number
}

/**
 * The Frist as a histogram (30.11.2026, maintainer; a column chart of seven
 * classes, the last one open, for a day before). A length is continuous, so
 * the columns touch, the weeks stand at their edges and every column is one
 * week wide: the median and the Regelfall have a place on the axis.
 *
 *  - the two sides of the Regelfall as legend rows under it: label, count,
 *    percentage, so „122 von 165" can be quoted off the chart;
 *  - the median as a rule at its place on the axis of weeks;
 *  - the shortest and the longest Frist at the two ends of the axis.
 *
 * The percentages of the columns and of the two sides each add up to 100
 * (largest remainder, as the meters).
 */
export function fristChart(r: BedingungenRecord = BEDINGUNGEN): {
  columns: { label: string; part: number; count: string; figure: string }[]
  /** The weeks at the columns' edges: „0" to the end of the last column, one more than columns. */
  edges: string[]
  under: FristSide
  regelfall: FristSide
  median: { text: string; /** Its place on the axis, 0 to 100, in percent of the chart's width. */ at: number }
  shortest: string
  longest: string
} {
  const f = r.frist
  const columns = fristWeekMeters(r).map((m) => ({
    label: m.label,
    part: m.part,
    count: formatNumberDe(m.part),
    figure: m.figure,
  }))
  const full = f.weeks[REGELFALL] ?? 0
  const shorter = f.drafts - f.unknown - full
  const [under, regelfall] = meterRows(
    [
      // In the words of the ministries' rows (`ministryRowView`; 30.11.2026:
      // „unter sechs Wochen" and „Regelfall: 6 Wochen und mehr" until then,
      // a word beside a figure and a second form of the same class).
      { key: 'under', label: 'unter 6 Wochen', part: shorter },
      { key: 'regelfall', label: `${FRIST_WEEKS_DE[REGELFALL]} (Regelfall)`, part: full },
    ],
    f.drafts,
  ) as [MeterRow, MeterRow]
  const side = ({ label, count, figure, part }: MeterRow): FristSide => ({ label, figure, part, ...(count ? { count } : {}) })
  return {
    columns,
    edges: Array.from({ length: columns.length + 1 }, (_, week) => formatNumberDe(week)),
    under: side(under),
    regelfall: side(regelfall),
    median: { text: `Median ${medianWeeksDaysDe(f.medianDays)}`, at: (100 * f.medianDays) / (7 * columns.length) },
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
/* 3. Kam die Regierungsvorlage vor dem Ende der Begutachtungsfrist? */
/* ------------------------------------------------------------------ */

/**
 * The whole above the rows, as a line of figures: the drafts with a
 * Vorlage, of all, and the remainder named. „127 von 165 Ministerialentwürfen mit
 * Regierungsvorlage · 38 bisher ohne".
 */
export function earlyWholeDe(r: BedingungenRecord = BEDINGUNGEN): string[] {
  const e = r.early
  return [
    `${formatNumberDe(e.withVorlage)} von ${countLabelDe(r.frist.drafts, 'Ministerialentwurf', 'Ministerialentwürfen')} der ${periodDe(r)} mit Regierungsvorlage`,
    `${formatNumberDe(e.withoutVorlage)} bisher ohne`,
  ]
}

/**
 * When the early Vorlagen came, as a clause true of every one of them.
 * NOT „während die Begutachtung noch lief" (the draft pages' „Eingebracht
 * noch während der Begutachtung", `earlyVorlageWhenDe`): of the nine of
 * 28.11.2026 three Vorlagen (33, 92, 116/ME) were tabled before the Frist
 * began, three (115, 162, 164/ME) on its first day and three while it ran,
 * and each draft's page says which. The clause says only what holds for
 * all; the linked pages say which. The last day counts as early
 * (`tabledBeforeFristEnd`), so the clause names it where one Vorlage came
 * on it.
 */
function earlyClauseDe(r: BedingungenRecord): string {
  const onLastDay = r.early.items.some((i) => i.rvDate === i.deadline)
  return onLastDay ? 'bevor die Frist abgelaufen war, oder an ihrem letzten Tag' : 'bevor die Frist abgelaufen war'
}

/**
 * The Stellungnahmen dated after an early Vorlage, as a tile under the bar
 * (01.12.2026, maintainer): „177", „Stellungnahmen mit einem Datum nach der
 * Einbringung der Regierungsvorlage". How many came after is the message,
 * not their share, so the total stands on each draft's page. The note
 * names the early drafts: without it the figure would read as one about all
 * 127. „mit einem Datum nach", never „danach eingebracht": the date is the
 * list's, and whether a ministry had one earlier is not in the data.
 * Dated up to `countedOn`, so the section's one Stand covers it. `undefined`
 * without a Stellungnahme.
 */
export function earlyStatementsTile(r: BedingungenRecord = BEDINGUNGEN): { key: string; value: string; label: string; note: string } | undefined {
  const items = r.early.items
  if (!items.some((i) => i.statements.total)) return undefined
  const after = items.reduce((a, i) => a + i.statements.after, 0)
  const drafts = items.length === 1 ? 'zu dem Entwurf, dessen' : `zu den ${formatNumberDe(items.length)} Entwürfen, deren`
  return {
    key: 'statements-after',
    value: formatNumberDe(after),
    label: `${after === 1 ? 'Stellungnahme' : 'Stellungnahmen'} mit einem Datum nach der Einbringung der Regierungsvorlage`,
    note: `${drafts} Regierungsvorlage eingebracht wurde, ${earlyClauseDe(r)}`,
  }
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
      { key: 'after', label: VORLAGE_TIMING_DE.after, part: late },
      { key: 'early', label: r.early.items.some((i) => i.rvDate === i.deadline) ? VORLAGE_TIMING_DE.lastDay : VORLAGE_TIMING_DE.before, part: e.early },
    ],
    e.withVorlage,
  ) as [MeterRow, MeterRow]
  const end = ({ label, count, figure }: MeterRow): SplitEnd => ({ label, figure, ...(count ? { count } : {}) })
  return { after: end(after), early: end(early), part: late, whole: e.withVorlage }
}

/**
 * When a Vorlage came, against the Frist: the ends of `#vorlage`'s bar and,
 * for one Vorlage, the fact at a draft's Vorlage. The last day counts as
 * early (`tabledBeforeFristEnd`).
 */
export const VORLAGE_TIMING_DE = {
  after: 'nach Fristende im Parlament',
  before: 'vor Fristende im Parlament',
  lastDay: 'bis Fristende im Parlament',
} as const

/** One Vorlage's timing in those words, by whole Vienna days from the Fristende to its Einlangen; null where a date is missing. */
export function vorlageTimingOf(deadline: string | null | undefined, rvDate: string | null | undefined): keyof typeof VORLAGE_TIMING_DE | null {
  const days = spanInDays(deadline, rvDate)
  if (days === null) return null
  return days > 0 ? 'after' : days === 0 ? 'lastDay' : 'before'
}

/** „Die 9 Entwürfe im Einzelnen": the fold's summary. Which nine stands in the tile above it, which is quoted on its own (01.12.2026). */
export function earlySummaryDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const n = r.early.items.length
  return n === 1 ? 'Der Entwurf im Einzelnen' : `Die ${formatNumberDe(n)} Entwürfe im Einzelnen`
}

/** One draft whose Vorlage came early, as a row of the table: link, short ministry, and the dates. */
export function earlyRowView(item: BedingungenEarlyItem, r: BedingungenRecord = BEDINGUNGEN): {
  key: number
  citation: string
  title: string
  path: string
  /** The short name, by which the rows are ordered. */
  ministry: string
  ministryName: string
  /** „BMASGPK", as the drafts list writes it; null for a ministry without a row in the record. */
  ministryCode: string | null
  /** The last day of the Frist: with the day of tabling, the two dates that prove the row. */
  fristEnd: string
  rvDate: string
  /** Dated after the Vorlage; the column adds up to the tile. */
  statements: number
} {
  return {
    key: item.inr,
    citation: item.citation,
    title: item.title,
    path: draftPath(item.gp, item.inr),
    ministry: ministryShortDe(item.ministry),
    ministryName: item.ministry,
    ministryCode: r.ministries.rows.find((row) => row.name === item.ministry)?.code ?? null,
    fristEnd: formatDateDe(item.deadline),
    rvDate: formatDateDe(item.rvDate),
    statements: item.statements.after,
  }
}

/** The words of an early draft's row: its two columns, its two dates, and the count's unit where no column says it. */
export const EARLY_ROW_DE = {
  countColumn: 'Stellungnahmen danach',
  stateColumn: 'Zeitpunkt',
  tabled: 'Regierungsvorlage',
  fristEnd: 'Frist bis',
  one: 'Stellungnahme danach',
  many: 'Stellungnahmen danach',
} as const

/**
 * The early drafts as the rows of the folded list, grouped by ministry
 * (displayed name, German collation, as the ministries' rows), in the
 * record's order within one: so the list reads beside the „nach
 * Fristende" column of `#ministerien`. By name, never by a count.
 */
export function earlyRowsByMinistry(r: BedingungenRecord = BEDINGUNGEN): ReturnType<typeof earlyRowView>[] {
  return r.early.items.map((i) => earlyRowView(i, r)).sort((a, b) => a.ministry.localeCompare(b.ministry, 'de'))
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
 * 119 with its count before it. Under the row „sagt dazu nichts", the ones
 * tabled before Parliament listed a Stellungnahme: a fact of dates, the
 * class stays (`docs/decisions/framing.md`). Under the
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
  // „nothing": how many could not have answered a published Stellungnahme (01.12.2026).
  const early = a.beforeStatements.filter((v) => v.class === 4).length
  return meterRows(
    ACCOUNT_CLASS_DE.map((label, i) => {
      const note = i === 1 && a.singleWithoutNaming
        ? `${formatNumberDe(a.singleWithoutNaming)} davon ${a.singleWithoutNaming === 1 ? 'nennt' : 'nennen'} eine Anregung und wer sie gemacht hat, ohne die Begutachtung zu nennen.`
        : i === 3 && early
          ? `${formatNumberDe(early)} davon ${early === 1 ? 'wurde' : 'wurden'} eingebracht, bevor das Parlament eine Stellungnahme zum Entwurf verzeichnete.`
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
  return passagesSummaryDe(r.accounts.examples.length)
}

/** „Die Stelle im Wortlaut", „Die 3 Stellen im Wortlaut": the label of a disclosure that quotes passages, on `/zahlen` and at a draft's Vorlage. */
export function passagesSummaryDe(n: number): string {
  return n === 1 ? 'Die Stelle im Wortlaut' : `Die ${formatNumberDe(n)} Stellen im Wortlaut`
}

/** One passage of „Die Stellen im Wortlaut", ready to lay out. */
export interface AccountExampleView {
  citation: string
  /** The page of the Vorlage's first linked draft; null where no draft citation can be read. */
  path: string | null
  title: string
  /** In the record's order, with the code the drafts list writes. */
  ministries: { code: string; name: string }[]
  /** The row's grey line: the class, how many drafts a Vorlage of several joins (the row leads to the first), and where the Begutachtung is not named. */
  note: string
  quote: string
  sourceLabel: string
  sourceUrl: string
}

export function accountExampleView(e: BedingungenAccountExample, r: BedingungenRecord = BEDINGUNGEN): AccountExampleView {
  const first = e.drafts.map(draftRefOf).find(Boolean) ?? null
  return {
    citation: e.citation,
    path: first?.path ?? null,
    title: e.title,
    ministries: e.ministries.map((name) => ({ name, code: r.ministries.rows.find((row) => row.name === name)?.code ?? ministryShortDe(name) })),
    note: [
      ...(e.drafts.length > 1 ? [`zu ${formatNumberDe(e.drafts.length)} Entwürfen`] : []),
      accountClassDe(e.class),
      ...(e.begutachtungNamed ? [] : ['nennt die Begutachtung nicht']),
    ].join(' ·\u00a0'),
    quote: e.quote,
    sourceLabel: `Erläuterungen zu ${e.citation}`,
    sourceUrl: e.sourceUrl,
  }
}

/* ------------------------------------------------------------------ */
/* 4a. At a draft's Regierungsvorlage (`TakenUp`, 29.11.2026)          */
/* ------------------------------------------------------------------ */

/*
 * One fact line in „Die Regierungsvorlage" of a draft's page, in the same
 * words as `#uebernommen` above: the class labels (`ACCOUNT_CLASS_DE`), the
 * yardstick (`BEDINGUNGEN_MASSSTAB.uebernommen`, `entschliessungLeadDe`),
 * the label of the folded passages (`passagesSummaryDe`) and who read.
 * The rule: `docs/decisions/comparison.md`, „The Begründungen".
 */

/** The fact's name in the frame: `/zahlen`'s question (`CHECK_DE`, 29.11.2026; „Übernommene Anregungen" until then). */
export const TAKEN_UP_TITLE_DE = CHECK_DE.uebernommen.question

/**
 * Who read, at a draft's Vorlage and as the opening of `/zahlen#uebernommen`
 * (`/ueber` names both places as the exception to „no model produces what
 * the site shows about a draft").
 */
export const READ_BY_DE = 'Gelesen hat ein KI-Assistent.'
/**
 * Who read and who checked, at a draft's Vorlage of a class that rests on a
 * passage (1 to 3). A person checks every one of these before a classes file
 * is committed (skill `taken-up-reading`); of the others a person checked
 * only samples (30.11.2026), so those stay with `READ_BY_DE`.
 */
export const READ_AND_CHECKED_DE = 'Gelesen hat ein KI-Assistent, die Einordnung hat ein Mensch geprüft.'

/** Who read and what a person checked of the whole count, on `/zahlen#uebernommen`: never more than was checked (30.11.2026). */
export function readAndCheckedDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const checked = r.accounts.examples.length
  const nothing = r.accounts.classes[3] ?? 0
  return `${READ_BY_DE} Die Einordnung der ${formatNumberDe(checked)} Regierungsvorlagen, zu denen hier eine Stelle im Wortlaut steht, hat ein Mensch geprüft, die der ${formatNumberDe(nothing)} Regierungsvorlagen, die dazu nichts sagen, nur in Stichproben.`
}

/**
 * How the passages are quoted, on `/zahlen` („Die Stellen stehen so in den
 * Erläuterungen, auch mit ihren Schreibfehlern; eckige Klammern ergänzen,
 * was im Dokument in der Zeile davor steht.") and at a draft's Vorlage,
 * said only of what the passages carry: one passage in the singular, the brackets
 * where one stands, and what „…" stands for where a passage is cut.
 */
export function passagesNoteDe(passages: readonly string[]): string | null {
  if (!passages.length) return null
  const one = passages.length === 1
  const brackets = passages.some((p) => /\[[^\]]*\]/.test(p))
  const head = `${one ? 'Die Stelle steht' : 'Die Stellen stehen'} so in den Erläuterungen, auch mit ihren Schreibfehlern${brackets ? '; eckige Klammern ergänzen, was im Dokument in der Zeile davor steht' : ''}.`
  return passages.some((p) => p.includes('…')) ? `${head} „…“ steht für Sätze, die ausgelassen sind.` : head
}

/**
 * Class 4, read by hand and found to say nothing (maintainer, 29.11.2026):
 * in the yardstick's own words, a fact about the document and no verdict.
 * Only for a Vorlage read by hand; a Vorlage only searched never gets it.
 */
export const NOTHING_SAID_DE = 'Die Erläuterungen sagen nicht, welchen Anregungen aus der Begutachtung gefolgt wurde.'

/**
 * Class 1, 2 or 3 as a sentence about one Vorlage, from the row labels of
 * `#uebernommen`, with „Die Erläuterungen" as the subject of every class
 * line (maintainer, 29.11.2026), as the class-4 sentence has it: the labels'
 * verb in the plural, their words otherwise as they stand. The second row's
 * „es" is the first row's clause, which on `/zahlen` the row above carries;
 * here it stands alone, so it is spelled out. `/zahlen`'s „Nennt die
 * Begutachtung nicht." follows the subject: „Sie nennen …".
 */
export function accountSentenceDe(k: number, begutachtungNamed = true): string {
  if (k < 1 || k > 3) return ''
  const whole = ACCOUNT_CLASS_DE[0]
  const label = k === 2 ? `${ACCOUNT_CLASS_DE[1].replace(/^sagt es /, 'sagt ')}${whole.slice(whole.indexOf(','))}` : accountClassDe(k)
  const plural = label.replace(/^sagt /, 'sagen ').replace(/^erwähnt /, 'erwähnen ')
  return `Die Erläuterungen ${plural}.${begutachtungNamed ? '' : ' Sie nennen die Begutachtung nicht.'}`
}

/** What the fact line lays out. */
export interface TakenUpView {
  /** The fact; null where a gap sentence stands instead. */
  line: string | null
  /** A gap sentence (`GapNote`). */
  gap: string | null
  /** Who read it, or that it was only searched: a quiet line under the fact. */
  how: string | null
  /** The label of the folded passages; null where there is no passage to fold. */
  summary: string | null
  passages: string[]
  /** How the passages are quoted; null without passages. */
  passagesNote: string | null
  /** Passages that are not shown, and where they are. */
  more: string | null
  /** Passages nobody read that are not quoted because they might name a person (`withheldDe`). */
  withheld: string | null
  /** The Erläuterungen, linked under the passages, or under the gap. */
  source: { label: string; url: string } | null
  /** What in the line is the monitor's, for the section's credit line: „Lesung" as on `/zahlen`, „Suche"; null for a gap. */
  own: OwnClaim | null
}

export function takenUpView(t: TakenUp): TakenUpView {
  const source = t.explanationsUrl ? { label: `Erläuterungen zu ${t.citation}`, url: t.explanationsUrl } : null
  const base = { gap: null, more: null, withheld: null, source, own: null }
  if (t.kind === 'gap') {
    return { ...base, line: null, gap: t.text, how: null, summary: null, passages: [], passagesNote: null }
  }
  if (t.kind === 'read') {
    if (t.class === 5) {
      return { ...base, line: null, gap: gapDe('unreadable', 'Die Erläuterungen dieser Regierungsvorlage ließen sich nicht lesen.'), how: null, summary: null, passages: [], passagesNote: null }
    }
    const line = t.class === 4 ? NOTHING_SAID_DE : accountSentenceDe(t.class, t.begutachtungNamed)
    const more = t.notShown
      ? `${countLabelDe(t.notShown, 'weitere Stelle', 'weitere Stellen')}, die die Lesung dazu zählt, ${t.notShown === 1 ? 'steht' : 'stehen'} in den Erläuterungen.`
      : null
    return {
      ...base,
      own: 'Lesung',
      line,
      how: t.class === 4 ? READ_BY_DE : READ_AND_CHECKED_DE,
      summary: t.passages.length ? passagesSummaryDe(t.passages.length) : null,
      passages: t.passages,
      passagesNote: passagesNoteDe(t.passages),
      more,
    }
  }
  // Searched, not read: candidates, never a class; and never „sagt nicht".
  const words = takenUpWordsDe()
  if (t.total === 0) {
    return {
      ...base,
      own: 'Suche',
      line: `Keine Stelle gefunden, an der die Erläuterungen ${words} nennen.`,
      how: 'Die Erläuterungen sind durchsucht, nicht gelesen.',
      summary: null,
      passages: [],
      passagesNote: null,
    }
  }
  // Withheld by the person guard: counted in the line, said in the fold,
  // never quoted (`takenUpGuard.ts`).
  const shown = t.passages.length
  const quotable = t.total - t.withheld
  return {
    ...base,
    own: 'Suche',
    line: `Eine Suche hat ${countLabelDe(t.total, 'Stelle', 'Stellen')} gefunden, an ${t.total === 1 ? 'der' : 'denen'} die Erläuterungen ${words} nennen.`,
    how: 'Gefunden durch Suche, nicht gelesen: Ob eine Stelle sagt, welchen Anregungen gefolgt wurde, ist offen.',
    summary: shown === 0 ? null : shown < quotable ? `Die ersten ${formatNumberDe(shown)} von ${formatNumberDe(quotable)} Stellen im Wortlaut` : passagesSummaryDe(shown),
    passages: t.passages,
    passagesNote: passagesNoteDe(t.passages),
    more: shown < quotable ? `Die übrigen ${formatNumberDe(quotable - shown)} stehen in den Erläuterungen.` : null,
    withheld: t.withheld ? withheldDe(t.withheld) : null,
  }
}

/**
 * Why passages nobody has read are not quoted (29.11.2026, maintainer): one
 * sentence in the fold, beside the link to the Erläuterungen where they
 * stand. A natural person is counted, never named.
 */
export function withheldDe(n: number): string {
  return n === 1
    ? '1 Stelle ist hier nicht wiedergegeben, weil sie eine Person nennen könnte; sie steht in den Erläuterungen.'
    : `${formatNumberDe(n)} Stellen sind hier nicht wiedergegeben, weil sie eine Person nennen könnten; sie stehen in den Erläuterungen.`
}

/* ------------------------------------------------------------------ */
/* 5. Nach Ministerium                                                 */
/* ------------------------------------------------------------------ */

export function ministriesIntroDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const c = r.sinceCut
  const since = formatDateDe(c.since)
  const day = c.since === GOVERNMENT_CUT ? `, ${GOVERNMENT_CUT_CLAUSE_DE}` : ''
  const earlier = `${formatNumberDe(c.earlier)} ${c.earlier === 1 ? 'früherer' : 'frühere'} der Periode ${c.earlier === 1 ? 'steht' : 'stehen'} nicht darin`
  return `Die beiden Listen zählen die ${countLabelDe(c.drafts, 'Ministerialentwurf', 'Ministerialentwürfe')}, die seit dem ${since} im Parlament eingelangt sind${day}; ${earlier}. Sie sind nach dem Namen geordnet und keine Ranglisten. Eine Zeile führt zu allen Gesetzesentwürfen des Ministeriums in der Periode, auch zu früheren und zu denen, die nur im RIS stehen.`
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
    weeks: 'Frist in ganzen Wochen',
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
 * The ticks of the seven week classes, short: the whole weeks the Frist
 * reached, so a Frist of 12 days stands at „1" (30.11.2026, maintainer; the
 * upper bounds „< 2" until then, which read as running totals: „< 2" over
 * 26, where 33 drafts had under two weeks). The head names the unit
 * („Frist in ganzen Wochen"). For the eye, under seven small upright bars
 * (`MeterColumns`) the words do not fit; the class in full („1 bis unter 2
 * Wochen", `FRIST_WEEKS_DE`) is what a screen reader is given.
 */
export const FRIST_WEEKS_SHORT_DE = ['0', '1', '2', '3', '4', '5', '6+'] as const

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
    /** „27 Ministerialentwürfe", „1 Ministerialentwurf". */
    drafts: countLabelDe(row.drafts, 'Ministerialentwurf', 'Ministerialentwürfe'),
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
      return { label: i === REGELFALL ? `${label} (Regelfall)` : label, tick: FRIST_WEEKS_SHORT_DE[i]!, part, whole: row.drafts, count: formatNumberDe(part) }
    }),
  }
}

/**
 * The Vorlagen of several ministries: all of them, or those one ministry had
 * a part in. The second is a ministry's preview of its own row
 * (`bedingungenSections.ts`), which shows no other ministry's Vorlagen;
 * `ministry` is the record's full name.
 */
function sharedOf(r: BedingungenRecord, ministry?: string): BedingungenSharedVorlage[] {
  return ministry ? r.ministries.shared.filter((s) => s.ministries.includes(ministry)) : r.ministries.shared
}

/** „Nicht in der Liste: 13 Regierungsvorlagen": the disclosure's label, the shared and the left-out together. */
export function notInListDe(r: BedingungenRecord = BEDINGUNGEN, ministry?: string): string {
  const n = sharedOf(r, ministry).length + r.ministries.leftOut.length
  return `Nicht in der Liste: ${countLabelDe(n, 'Regierungsvorlage', 'Regierungsvorlagen')}`
}

/** „Von mehreren Ministerien: 4". */
export function sharedHeadDe(r: BedingungenRecord = BEDINGUNGEN, ministry?: string): string {
  return `Von mehreren Ministerien: ${formatNumberDe(sharedOf(r, ministry).length)}`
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
  const first = s.drafts.map(draftRefOf).find(Boolean) ?? null
  return {
    citation: s.citation,
    // The page of its first linked draft, where the same citation leads among
    // the passages (`accountExampleView`; 30.11.2026: until then the Vorlage's
    // own address, which reached that page through a redirect). The Vorlage's
    // address only where no draft citation can be read.
    path: first?.path ?? vorlagePath(s.gp, 'I', s.inr),
    title: s.title,
    classLabel: accountClassDe(s.class),
    // By the displayed name, as the rows above (30.11.2026; the order of the
    // lists until then, which differed from run to run).
    ministries: s.ministries.map(ministryShortDe).sort((a, b) => a.localeCompare(b, 'de')).join(', '),
  }
}

/** The Vorlagen of several ministries, by number; with `ministry`, those it had a part in (`sharedOf`). */
export function sharedViews(r: BedingungenRecord = BEDINGUNGEN, ministry?: string): ReturnType<typeof sharedItemView>[] {
  return [...sharedOf(r, ministry)].sort((a, b) => a.inr - b.inr).map(sharedItemView)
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

/**
 * The Vorlagen left out, by number (30.11.2026): every other list of the
 * page stands by number or by name, and the record's order is the order
 * Parliament's list had on the day of the count.
 */
export function leftOutViews(r: BedingungenRecord = BEDINGUNGEN): ReturnType<typeof leftOutItemView>[] {
  return r.ministries.leftOut
    .map((l) => leftOutItemView(l, r))
    .sort((a, b) => Number.parseInt(a.citation, 10) - Number.parseInt(b.citation, 10))
}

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

/** A law of either list as a row: its Kundmachung, its title and the page of its carrying item. */
export interface LawRefView {
  nummer: string
  title: string
  citation: string
  /** Our page of the carrying item (`itemPath`): `/entwuerfe/XXVIII/antrag/3`. */
  path: string
}

function lawRefView(l: BedingungenLawRef, gp: string): LawRefView {
  return { nummer: l.nummer, title: l.title, citation: l.citation, path: itemPath(gp, itemKindOfLawItem(l.route), l.inr) }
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
  reading: 'Gezählt sind die Gesetze ohne Begutachtung, vom Einlangen der Regierungsvorlage oder des Antrags im Parlament bis zum Beschluss im Nationalrat. Für sie war das Parlament der einzige Ort, an dem man vor dem Beschluss Stellung nehmen konnte. Möglich sind Stellungnahmen bis zum Beschluss im Bundesrat.',
  /** The two days in a row of the fold: „eingelangt 24.10.2024 · im Nationalrat beschlossen 20.11.2024". */
  arrived: 'eingelangt',
  decided: 'im Nationalrat beschlossen',
} as const

/** „62 Gesetze ohne Begutachtung der XXVIII. Gesetzgebungsperiode": the whole above the chart, in the pattern of `lawsWholeDe`. */
export function parliamentTimeWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  return `${countLabelDe(r.parliamentTime.laws, 'Gesetz', 'Gesetze')} ohne Begutachtung der ${periodDe(r)}`
}

/**
 * The time in Parliament as a histogram in whole weeks, in the shape
 * `fristChart` gives the Frist (columns, edges, median, the two ends), each
 * column a percentage of the laws with both days. ONE COLUMN PER WEEK, from
 * 0 to the longest (06.12.2026, decided in the build, for the maintainer's review): no open last column,
 * since `HistogramChart` draws every column one week wide.
 */
export function parliamentTimeChart(r: BedingungenRecord = BEDINGUNGEN): {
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
export function parliamentDecisionComparedDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const { both, same } = r.parliamentTime.decision
  const agree = same === both ? (both === 1 ? 'denselben Tag' : 'bei allen denselben Tag') : `bei ${formatNumberDe(same)} davon denselben Tag`
  return `Beide nennen ihn bei ${formatNumberDe(both)} der ${countLabelDe(r.laws.total, 'Bundesgesetz', 'Bundesgesetze')} der Periode, ${agree}.`
}

/** Whose gap each reason is, and what it says (`shared/utils/gaps.ts`). */
const PARLIAMENT_TIME_GAP: Record<ParliamentTimeUnreadReason, { kind: GapKind; one: string; many: string }> = {
  'dates-differ': {
    kind: 'unreadable',
    one: 'nennen RIS und Parlament verschiedene Tage für den Beschluss im Nationalrat; es ist nicht gezählt.',
    many: 'nennen RIS und Parlament verschiedene Tage für den Beschluss im Nationalrat; sie sind nicht gezählt.',
  },
  'no-arrival': {
    kind: 'notPublished',
    one: 'nennt das Parlament keinen Tag, an dem der Gegenstand eingelangt ist; es ist nicht gezählt.',
    many: 'nennt das Parlament keinen Tag, an dem der Gegenstand eingelangt ist; sie sind nicht gezählt.',
  },
  'no-decision': {
    kind: 'notPublished',
    one: 'nennen weder RIS noch Parlament den Tag des Beschlusses im Nationalrat; es ist nicht gezählt.',
    many: 'nennen weder RIS noch Parlament den Tag des Beschlusses im Nationalrat; sie sind nicht gezählt.',
  },
}

/**
 * One gap sentence per reason a law has no length, with its count against
 * the whole: „Nicht lesbar: Für 2 der 62 Gesetze nennen RIS und Parlament
 * verschiedene Tage …". Empty where every law was counted. Never a zero in
 * the chart: a law without a length is not in it, and the sentence says so.
 */
export function parliamentTimeGapsDe(r: BedingungenRecord = BEDINGUNGEN): string[] {
  const t = r.parliamentTime
  return (Object.keys(PARLIAMENT_TIME_GAP) as ParliamentTimeUnreadReason[]).flatMap((reason) => {
    const n = t.unread.filter((u) => u.reason === reason).length
    if (!n) return []
    const g = PARLIAMENT_TIME_GAP[reason]
    return [gapDe(g.kind, `Für ${formatNumberDe(n)} der ${countLabelDe(t.laws, 'Gesetz', 'Gesetze')} ${n === 1 ? g.one : g.many}`)]
  })
}

/** A law of the time figure as a row of its fold: the two days and the length. */
export interface ParliamentTimeRowView extends LawRefView {
  arrived: string
  decided: string
  /** „27 Tage". */
  days: string
}

/** The laws with both days, in the record's order (by the day of the Kundmachung): never by length. */
export function parliamentTimeRowViews(r: BedingungenRecord = BEDINGUNGEN): ParliamentTimeRowView[] {
  return r.parliamentTime.rows.map((row) => ({
    ...lawRefView(row, r.gp),
    arrived: formatDateDe(row.arrivedOn),
    decided: formatDateDe(row.decidedOn),
    days: countLabelDe(row.days, 'Tag', 'Tage'),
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
  intro: 'Ein Gesetz kann statt als Regierungsvorlage als Antrag von Abgeordneten ins Parlament kommen. Dann gibt es keinen eigenen Ministerialentwurf: Eine Begutachtung gab es nur, wenn der Text vorher als Entwurf begutachtet worden war oder der Ausschuss selbst zu Stellungnahmen einlud. Jede Zeile nennt die Klubs, deren Abgeordnete den Antrag gemeinsam eingebracht haben, so wie das Parlament sie verzeichnet. Jedes Gesetz steht in genau einer Zeile; wer zugestimmt hat, steht beim Gesetz selbst.',
  /**
   * The share each row shows: a draft's Begutachtung or an
   * Ausschussbegutachtung. Not „mit Begutachtung" alone (06.12.2026,
   * decided in the build, for the maintainer's review): in section 1 that names a draft's Begutachtung
   * only (`LAW_ROUTE_DE.consulted`), and the share sums both.
   */
  share: 'mit Begutachtung oder Ausschussbegutachtung',
  ausschussantrag: {
    name: 'Antrag eines Ausschusses',
    reason: 'Ein Ausschuss stellt den Antrag als Ganzes; das Parlament verzeichnet dafür keine Klubs.',
  },
  bundesratsantrag: {
    name: 'Antrag des Bundesrates',
    reason: 'Den Antrag stellt der Bundesrat oder ein Drittel seiner Mitglieder, nicht Abgeordnete zum Nationalrat; das Parlament verzeichnet dafür keine Klubs.',
  },
} as const

/**
 * „82 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 67 von
 * Abgeordneten, 15 eines Ausschusses": the whole of every row of the table,
 * the committee's row included (06.12.2026; the caption named the 67 alone
 * until then, above a table that held 82). A part that is empty is not named.
 */
export function moversWholeDe(r: BedingungenRecord = BEDINGUNGEN): string {
  const m = r.movers
  const parts: [number, string][] = [
    [m.antragLaws, 'von Abgeordneten'],
    [m.ausschussantrag.length, 'eines Ausschusses'],
    [m.bundesratsantrag.length, 'des Bundesrates'],
  ]
  const shown = parts.filter(([n]) => n > 0)
  const whole = shown.reduce((sum, [n]) => sum + n, 0)
  return `${countLabelDe(whole, 'Gesetz', 'Gesetze')} der ${periodDe(r)} aus einem Antrag: ${shown.map(([n, w]) => `${formatNumberDe(n)} ${w}`).join(', ')}`
}

/** A group's name: „GRÜNE", „GRÜNE und ÖVP", „NEOS, ÖVP und SPÖ" — the record's order, German collation. */
export function klubsDe(klubs: readonly string[]): string {
  if (klubs.length <= 1) return klubs[0] ?? ''
  return `${klubs.slice(0, -1).join(', ')} und ${klubs[klubs.length - 1]}`
}

/** A law of the Klubs' rows: its row and its class in the words of section 1 (`LAW_ROUTE_DE`). */
export interface MoverLawView extends LawRefView {
  classLabel: string
}

/**
 * One row of the Klubs' figure: a set of Klubs, the committee's motions or
 * the Bundesrat's. The share „mit Begutachtung oder Ausschussbegutachtung"
 * (`MOVERS_DE.share`) as the ministries' rows show a share (`MinistryShare`:
 * „4 von 6", „67 %"); the rest by class with its count, for a screen reader
 * and the bar's tones; the laws for the fold. No total across the rows and
 * no order by a figure.
 */
export interface MoverRowView {
  /** The group's Klubs joined, „NEOS, ÖVP, SPÖ"; `ausschussantrag`, `bundesratsantrag`. */
  key: string
  name: string
  /** The Klubs of the row; empty for a committee's or the Bundesrat's motion. */
  klubs: readonly string[]
  /** Only on a row without Klubs: why it names none. */
  reason?: string
  /** „51 Gesetze". */
  laws: string
  share: MinistryShare | null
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

function moverRowView(key: string, name: string, klubs: readonly string[], laws: readonly BedingungenMoverLaw[], gp: string, reason?: string): MoverRowView {
  const count = (kind: LawRoute) => laws.filter((l) => l.kind === kind).length
  const withBegutachtung = count('consulted') + count('committee')
  return {
    key,
    name,
    klubs,
    ...(reason ? { reason } : {}),
    laws: countLabelDe(laws.length, 'Gesetz', 'Gesetze'),
    share: ministryShare(withBegutachtung, laws.length),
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

/**
 * The rows of the Klubs' figure: the groups in the record's order (by name),
 * then the committees' motions, then the Bundesrat's where there are any.
 * With `klub`, a Klub's preview of its own rows (`previewKlubOf`): the
 * groups it is in; the two rows without Klubs name nobody and stay, as the
 * ministries' preview keeps the Vorlagen left out.
 */
export function moverRows(r: BedingungenRecord = BEDINGUNGEN, klub?: string): MoverRowView[] {
  const m = r.movers
  const groups = klub ? m.groups.filter((g) => g.klubs.includes(klub)) : m.groups
  return [
    ...groups.map((g) => moverRowView(g.klubs.join(', '), klubsDe(g.klubs), g.klubs, g.laws, r.gp)),
    moverRowView('ausschussantrag', MOVERS_DE.ausschussantrag.name, [], m.ausschussantrag, r.gp, MOVERS_DE.ausschussantrag.reason),
    ...(m.bundesratsantrag.length ? [moverRowView('bundesratsantrag', MOVERS_DE.bundesratsantrag.name, [], m.bundesratsantrag, r.gp, MOVERS_DE.bundesratsantrag.reason)] : []),
  ]
}

/**
 * The Antrag laws whose movers' Klubs could not all be named
 * (`moverClubsOf` null: a code the table of Klubs does not know, or a record
 * not read), as a gap sentence; null where every one was named. They stand
 * in no row, and the sentence says how many.
 */
export function moversUnnamedGapDe(r: BedingungenRecord = BEDINGUNGEN): string | null {
  const n = r.movers.unnamed.length
  if (!n) return null
  return gapDe('unreadable', `Bei ${formatNumberDe(n)} der ${countLabelDe(r.movers.antragLaws, 'Gesetz', 'Gesetze')} aus einem Antrag ließen sich die Klubs der Antragsteller nicht feststellen; ${n === 1 ? 'es steht' : 'sie stehen'} in keiner Zeile.`)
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
