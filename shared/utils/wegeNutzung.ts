/**
 * How often each way into the Bund's lawmaking was taken, per
 * Gesetzgebungsperiode — `/zahlen`'s section „Wie oft welcher Weg genutzt
 * wird" (07.12.2026, maintainer: a section on `/zahlen`, by period).
 *
 * THE FIGURES ARE NEVER TYPED HERE. They come from the dated record
 * `shared/data/wege-nutzung.json`, written by `pnpm corpus:wege-nutzung`,
 * which defines what each kind counts; this module turns them into rows and
 * words. Pure module.
 *
 * WHAT IS COUNTED, AND WHAT NOT (`docs/decisions/framing.md`): what was
 * brought in, by its kind, in the period it was brought in. Not which way
 * it took afterwards, how it ended, or what it achieved: no share of
 * Petitionen „that led to a law", which would be a figure presented as the
 * effect of an Anliegen. No yardstick: no official body sets how often a
 * way should be used, so the section has none and says it counts plainly.
 *
 * PER YEAR, BECAUSE THE PERIODS DIFFER (XXIII and XXVI about two years,
 * XXIV and XXVII five): a column's height is the count per year of the
 * period, the figure under it the count of the whole period. Each row has
 * its own scale, so the rows are not compared by height: 895 Initiativanträge
 * beside 43 Volksbegehren would read as a ranking of the ways.
 */
import { ANLIEGEN_SECTION_DE } from './anliegen'
import { formatDateDe, formatNumberDe } from './format'
import { gapDe } from './gaps'
import { gpSpanLabelDe, periodAgainstSource } from './gp'
import RECORD from '../data/wege-nutzung.json'

/** The kinds counted, in the order of `/wege`: how a text becomes law, then the Anliegen an den Bund. */
export const WEGE_NUTZUNG_KINDS = [
  'ministerialentwurf',
  'verordnungsentwurf',
  'regierungsvorlage',
  'initiativantrag',
  'ausschussantrag',
  'bundesrat-antrag',
  'staatsvertrag',
  'petition',
  'buergerinitiative',
  'volksbegehren',
  'petition-bundesrat',
] as const
export type WegeNutzungKind = (typeof WEGE_NUTZUNG_KINDS)[number]

/**
 * The first period counted: where the Anliegen list started when the
 * record was written (07.12.2026), so the section counted what that list
 * showed, Volksbegehren included. Since 12.12.2026 the list reaches back to
 * `ANLIEGEN_FIRST_LIST_GP` (XX) for Petitionen and Bürgerinitiativen; this
 * stays at XXII until a new run of `pnpm corpus:wege-nutzung` counts XX and
 * XXI for every kind, and the maintainer decides to show them (the
 * Volksbegehren still start at XXII, `VOLKSBEGEHREN_FIRST_GP`).
 */
export const WEGE_NUTZUNG_FIRST_GP = 'XXII'

export interface WegeNutzungPeriod {
  gp: string
  /** ISO day the period convened. */
  from: string
  /** ISO last day; null while it runs. */
  to: string | null
}

export interface WegeNutzungRecord {
  /** ISO day of the run; the running period is counted up to it. */
  countedOn: string
  /** Oldest first. */
  periods: WegeNutzungPeriod[]
  /** Per kind whose source starts after the first period: the earliest day the source holds. */
  coversFrom: Partial<Record<WegeNutzungKind, string>>
  /** RIS records whose title says neither Gesetz nor Verordnung (`classifyRisRecord` „other"), all periods: counted in no row. */
  risUnclassified: number
  counts: Record<string, Record<WegeNutzungKind, number>>
}

export const WEGE_NUTZUNG: WegeNutzungRecord = RECORD as WegeNutzungRecord

/** The section's anchor on `/zahlen`. */
export const WEGE_NUTZUNG_ANCHOR = 'wege'

/** The two groups, named as the bars of `/wege` name them. */
export const WEGE_NUTZUNG_GROUPS: readonly { key: string; label: string; kinds: readonly WegeNutzungKind[] }[] = [
  { key: 'bund', label: 'Bund', kinds: ['ministerialentwurf', 'verordnungsentwurf', 'regierungsvorlage', 'initiativantrag', 'ausschussantrag', 'bundesrat-antrag', 'staatsvertrag'] },
  { key: 'anliegen', label: ANLIEGEN_SECTION_DE, kinds: ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat'] },
]

/**
 * A row's name, and the line under it: who brings the kind in, and where it
 * matters on what condition, in words a reader new to lawmaking follows
 * (07.12.2026, maintainer: the names are official terms; notes that only
 * qualified the count answered an expert's question and left the citizen's
 * open). Every row has one, in one shape. The condition carries most of
 * what the count leaves out — a Volksbegehren under 100.000, a treaty the
 * Nationalrat need not approve (Art. 50 B-VG; `RVS` holds both Staatsverträge
 * and Art.-15a-Vereinbarungen); how it was counted (which list, which
 * period, what is left out by design) stands in „Methode" (`MethodZahlenWege.vue`).
 */
export const WEGE_NUTZUNG_KIND_DE: Readonly<Record<WegeNutzungKind, { label: string; note: string }>> = {
  ministerialentwurf: { label: 'Ministerialentwürfe', note: 'Gesetzesentwürfe eines Ministeriums, zur Stellungnahme veröffentlicht' },
  verordnungsentwurf: { label: 'Verordnungsentwürfe', note: 'Verordnungen eines Ministeriums, zur Stellungnahme veröffentlicht' },
  regierungsvorlage: { label: 'Regierungsvorlagen', note: 'Gesetzesentwürfe der Bundesregierung an den Nationalrat' },
  initiativantrag: { label: 'Initiativanträge', note: 'Gesetzesentwürfe von Abgeordneten' },
  // `BUA`: a committee's own bill (§ 27 GOG-NR).
  ausschussantrag: { label: 'Ausschussanträge', note: 'Gesetzesentwürfe eines Ausschusses des Nationalrats' },
  // GABR13 counts here too (4 of 6 in XXVII), as on /wege's row; the note says so (review, 07.12.2026).
  'bundesrat-antrag': { label: 'Gesetzesanträge des Bundesrates', note: 'vom Bundesrat oder einem Drittel seiner Mitglieder' },
  // „genehmigen muss", not „genehmigt": the row counts the Vorlagen, approved or not.
  staatsvertrag: { label: 'Staatsverträge, Vereinbarungen nach Art. 15a B‑VG', note: 'Verträge mit anderen Staaten oder zwischen Bund und Ländern, die der Nationalrat genehmigen muss' },
  petition: { label: 'Petitionen an den Nationalrat', note: 'Anliegen, eingereicht über eine Abgeordnete oder einen Abgeordneten' },
  // § 100 GOG-NR: at least 500 signatures before it may be handed in.
  buergerinitiative: { label: 'Bürgerinitiativen', note: 'Anliegen mit mindestens 500 Unterschriften' },
  // Parliament's list (`VOLKBG`): one that ended at the BMI below 100.000 (Art. 41 Abs. 2 B-VG) is not in it.
  volksbegehren: { label: 'Volksbegehren', note: 'Anliegen mit mindestens 100.000 Unterschriften' },
  // § 25 Abs. 1 GO-BR: dealt with only when a member hands it in. Which period it counts to is in „Methode".
  'petition-bundesrat': { label: 'Petitionen an den Bundesrat', note: 'Anliegen, eingereicht über ein Mitglied des Bundesrates' },
}

const DAY_MS = 86_400_000
const YEAR_DAYS = 365.25

/** Days from `from` to `to`, both counted. */
function daysInclusive(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY_MS) + 1
}

/** The day a kind's count of a period starts: the period's first day, or the source's first where that is later. */
export function countedFrom(period: WegeNutzungPeriod, kind: WegeNutzungKind, r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  const source = r.coversFrom[kind]
  return source && source > period.from ? source : period.from
}

/**
 * Whether the source of `kind` starts inside the period, so the period is
 * counted only in part (`periodAgainstSource`). A source that starts after
 * a period ended cannot occur: the script refuses to write such a record.
 */
export function countedInPart(period: WegeNutzungPeriod, kind: WegeNutzungKind, r: WegeNutzungRecord = WEGE_NUTZUNG): boolean {
  const source = r.coversFrom[kind]
  return source !== undefined && periodAgainstSource(period.gp, source) === 'straddles'
}

/** Years of the span counted: from `countedFrom` to the period's last day, or to the count's day while it runs. */
export function yearsCounted(period: WegeNutzungPeriod, kind: WegeNutzungKind, r: WegeNutzungRecord = WEGE_NUTZUNG): number {
  return daysInclusive(countedFrom(period, kind, r), period.to ?? r.countedOn) / YEAR_DAYS
}

/** The count per year of the span counted. */
export function perYear(period: WegeNutzungPeriod, kind: WegeNutzungKind, r: WegeNutzungRecord = WEGE_NUTZUNG): number {
  const years = yearsCounted(period, kind, r)
  return years > 0 ? (r.counts[period.gp]?.[kind] ?? 0) / years : 0
}

/** „154,1 je Jahr": the rate to one decimal, in the site's number format (`formatNumberDe`). */
function perYearDe(rate: number): string {
  return `${formatNumberDe(Math.round(rate * 10) / 10)} je Jahr`
}

/** One column of a row: the count of the whole period under it, its height the count per year, scaled within the row. */
export interface WegeNutzungColumn {
  gp: string
  count: number
  perYear: number
  /** The source starts inside the period (drawn dashed). */
  inPart: boolean
  /** For a screen reader, the column's class in words (`ChartColumn.label`): the period, and since when where counted in part. `MeterColumns` reads the count after it. */
  label: string
  /** For a screen reader, after the count (`ChartColumn.figure`): „154,1 je Jahr". */
  figure: string
}

export interface WegeNutzungRow {
  kind: WegeNutzungKind
  label: string
  note: string
  columns: WegeNutzungColumn[]
  /** The row's own scale: the highest count per year in it. */
  maxPerYear: number
  /**
   * The key of the row's dashed column, under its name (maintainer,
   * 07.12.2026: in the table's head it did not read as the row's; a gap
   * sentence in the row said „(gestrichelt)" in words before that). Null
   * where no column of the row is counted in part.
   */
  partLegend: string | null
}

/** What the first record of a source is: „dem ersten Eintrag im RIS". */
const FIRST_OF_SOURCE_DE: Readonly<Partial<Record<WegeNutzungKind, string>>> = {
  verordnungsentwurf: 'dem ersten Eintrag im RIS',
  'petition-bundesrat': 'dem ersten Eintrag in der Liste des Parlaments',
}

/**
 * „gezählt ab 17.12.2003, dem ersten Eintrag im RIS"; null where the row has
 * no column counted in part. No period named (07.12.2026, maintainer): the
 * key stands in the row beside the dashed column, which says which one.
 */
function partLegendDe(kind: WegeNutzungKind, r: WegeNutzungRecord): string | null {
  const first = r.periods.find((p) => countedInPart(p, kind, r))
  if (!first) return null
  return `gezählt ab ${formatDateDe(countedFrom(first, kind, r))}, ${FIRST_OF_SOURCE_DE[kind] ?? 'dem ersten Eintrag der Quelle'}`
}

export function wegeNutzungRows(r: WegeNutzungRecord = WEGE_NUTZUNG): WegeNutzungRow[] {
  return WEGE_NUTZUNG_KINDS.map((kind) => {
    const columns = r.periods.map((p): WegeNutzungColumn => {
      const count = r.counts[p.gp]?.[kind] ?? 0
      const rate = perYear(p, kind, r)
      const inPart = countedInPart(p, kind, r)
      const since = inPart ? `, gezählt ab ${formatDateDe(countedFrom(p, kind, r))}` : ''
      return {
        gp: p.gp,
        count,
        perYear: rate,
        inPart,
        // The running period's „gezählt bis" is the credits' Stand, said once (07.12.2026).
        label: `${gpSpanLabelDe(p.gp)}${since}`,
        figure: perYearDe(rate),
      }
    })
    return {
      kind,
      label: WEGE_NUTZUNG_KIND_DE[kind].label,
      note: WEGE_NUTZUNG_KIND_DE[kind].note,
      columns,
      maxPerYear: Math.max(0, ...columns.map((c) => c.perYear)),
      partLegend: partLegendDe(kind, r),
    }
  })
}

/** The rows under their groups, in the groups' order: what the table draws. */
export function wegeNutzungGroups(r: WegeNutzungRecord = WEGE_NUTZUNG): { key: string; label: string; rows: WegeNutzungRow[] }[] {
  const byKind = new Map(wegeNutzungRows(r).map((row) => [row.kind, row]))
  return WEGE_NUTZUNG_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    // Every kind stands in one group (`tests/wegeNutzung.test.ts`), so each lookup holds.
    rows: g.kinds.map((k) => byKind.get(k)!),
  }))
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

const firstGp = (r: WegeNutzungRecord) => r.periods[0]!.gp
const lastGp = (r: WegeNutzungRecord) => r.periods[r.periods.length - 1]!.gp

export const WEGE_NUTZUNG_HEADING_DE = 'Wie oft welcher Weg genutzt wird'

/**
 * The lead (shortened 07.12.2026, maintainer: the list of kinds repeated the
 * row names below it). What is counted; that the rows are kinds, not the
 * routes of `/wege` — `/wege` draws a draft that went on as an
 * Initiativantrag as a row of its own, here it stands under
 * Ministerialentwürfe and again under Initiativanträge, as no list links the
 * two; that the count says nothing of what came of it; and that no official
 * body sets how often a way should be taken, so a low column reads as no
 * shortfall (`docs/decisions/framing.md`). The middle is the link to
 * `/wege`, so the page sets it; the words stay here.
 */
export const WEGE_NUTZUNG_LEAD_DE = {
  before: 'Gezählt ist, was eingebracht wurde, nach seiner Art, nicht nach den',
  link: 'Wegen der Gesetzgebung',
  after: ': Ein Entwurf, der später als Regierungsvorlage oder Antrag ins Parlament kommt, steht in zwei Zeilen. Was daraus wurde, sagen die Zahlen nicht, und wie oft ein Weg genutzt werden soll, legt keine Stelle fest.',
} as const

/**
 * How to read the columns, before them. „Skala", not „Maßstab": on
 * `/zahlen` „Maßstab" is the yardstick of an official body, which the lead
 * says this section has none of (review, 07.12.2026).
 */
export const WEGE_NUTZUNG_READING_DE = 'Die Perioden waren verschieden lang, deshalb zeigt die Höhe einer Säule, wie viele je Jahr eingebracht wurden, die Zahl darunter die ganze Periode. Jede Zeile hat ihre eigene Skala.'

/** The caption: the whole once, „Eingebracht im Bund je Gesetzgebungsperiode, XXII. bis XXVIII.". The day of the count is the credits' Stand, said once (07.12.2026). */
export function wegeNutzungCaptionDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return `Eingebracht im Bund je Gesetzgebungsperiode, ${firstGp(r)}. bis ${lastGp(r)}.`
}

/** The head of the name column. */
export const WEGE_NUTZUNG_NAME_HEAD_DE = 'Art'

/**
 * The one gap under the table: the RIS records whose title says neither
 * Gesetz nor Verordnung, a reading that failed; null when there are none.
 * What the section leaves out by design (the Länder, drafts only RIS holds,
 * the ways the monitor does not follow) is the Methode's (`MethodZahlenWege`,
 * 07.12.2026, maintainer: four lead lines under the chart read as warnings;
 * `docs/decisions/ui.md`, „A list's notes state, they do not explain").
 */
export function wegeNutzungUnreadableDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string | null {
  if (r.risUnclassified === 0) return null
  return gapDe('unreadable', `${formatNumberDe(r.risUnclassified)} Entwürfe im RIS, deren Titel weder ein Gesetz noch eine Verordnung nennt. Sie stehen in keiner Zeile.`)
}

/** The page's description for search results and link previews, after `bedingungenDescriptionDe`, set by the page. */
export function wegeNutzungDescriptionDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return `Dazu, wie oft welcher Weg genutzt wurde, seit der ${firstGp(r)}. Gesetzgebungsperiode.`
}

/** The page lede's sentence for this section, set after `bedingungenLedeDe` by the page. */
export function wegeNutzungLedeDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return `Der letzte Abschnitt zählt seit der ${firstGp(r)}. Gesetzgebungsperiode, wie oft welcher Weg genutzt wurde, Verordnungsentwürfe eingeschlossen.`
}
