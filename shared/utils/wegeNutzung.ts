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
import { formatDateDe } from './format'
import { gapDe } from './gaps'
import { romanToInt } from './gp'
import RECORD from '../data/wege-nutzung.json'

/** The kinds counted, in the order of `/wege`: how a text becomes law, then the Anliegen an das Parlament. */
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

/** The first period counted: the one the Anliegen list starts with, and Volksbegehren are followed from. */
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
  counts: Record<string, Record<WegeNutzungKind, number>>
}

export const WEGE_NUTZUNG: WegeNutzungRecord = RECORD as WegeNutzungRecord

/** The section's anchor on `/zahlen`. */
export const WEGE_NUTZUNG_ANCHOR = 'wege'

/** The two groups, named as the bars of `/wege` name them. */
export const WEGE_NUTZUNG_GROUPS: readonly { key: string; label: string; kinds: readonly WegeNutzungKind[] }[] = [
  { key: 'bund', label: 'Bund', kinds: ['ministerialentwurf', 'verordnungsentwurf', 'regierungsvorlage', 'initiativantrag', 'ausschussantrag', 'bundesrat-antrag', 'staatsvertrag'] },
  { key: 'anliegen', label: 'Anliegen an das Parlament', kinds: ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat'] },
]

/** A row's name, and the quiet line under it where the name alone does not say what is counted. */
export const WEGE_NUTZUNG_KIND_DE: Readonly<Record<WegeNutzungKind, { label: string; note?: string }>> = {
  ministerialentwurf: { label: 'Ministerialentwürfe', note: 'Gesetzesentwürfe der Ministerien in Begutachtung, wie das Parlament sie führt' },
  verordnungsentwurf: { label: 'Verordnungsentwürfe', note: 'in Begutachtung, wie das RIS sie führt' },
  regierungsvorlage: { label: 'Regierungsvorlagen' },
  initiativantrag: { label: 'Initiativanträge', note: 'Anträge von Abgeordneten auf ein Bundesgesetz' },
  ausschussantrag: { label: 'Ausschussanträge' },
  'bundesrat-antrag': { label: 'Gesetzesanträge des Bundesrates' },
  staatsvertrag: { label: 'Staatsverträge, Vereinbarungen nach Art. 15a B‑VG' },
  petition: { label: 'Petitionen an den Nationalrat' },
  buergerinitiative: { label: 'Bürgerinitiativen' },
  volksbegehren: { label: 'Volksbegehren' },
  'petition-bundesrat': { label: 'Petitionen an den Bundesrat', note: 'der Periode zugeordnet, in der sie einlangten; der Bundesrat zählt keine Perioden' },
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

/** Whether the source of `kind` starts inside the period, so the period is counted only in part. */
export function countedInPart(period: WegeNutzungPeriod, kind: WegeNutzungKind, r: WegeNutzungRecord = WEGE_NUTZUNG): boolean {
  return countedFrom(period, kind, r) !== period.from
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

const oneDecimal = (n: number) => n.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const wholeNumber = (n: number) => n.toLocaleString('de-AT', { maximumFractionDigits: 0 })

/** The period as the head names it, for the eye: „2002–06"; the running one „seit 2024". */
export function periodSpanDe(period: WegeNutzungPeriod): string {
  const from = period.from.slice(0, 4)
  return period.to ? `${from}–${period.to.slice(2, 4)}` : `seit ${from}`
}

/** The period in words, for a screen reader and the method: „XXII. Gesetzgebungsperiode, 20.12.2002 bis 29.10.2006". */
export function periodLongDe(period: WegeNutzungPeriod, r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return period.to
    ? `${period.gp}. Gesetzgebungsperiode, ${formatDateDe(period.from)} bis ${formatDateDe(period.to)}`
    : `${period.gp}. Gesetzgebungsperiode, seit ${formatDateDe(period.from)}, gezählt bis ${formatDateDe(r.countedOn)}`
}

/** One column of a row: the count of the whole period under it, its height the count per year, scaled within the row. */
export interface WegeNutzungColumn {
  gp: string
  count: number
  perYear: number
  /** The source starts inside the period (drawn dashed). */
  inPart: boolean
  /** For a screen reader: the period, the count, the rate, and since when where counted in part. */
  label: string
}

export interface WegeNutzungRow {
  kind: WegeNutzungKind
  label: string
  note: string | null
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

/** „XXII. gezählt ab 18.12.2003, dem ersten Eintrag im RIS"; null where the row has no column counted in part. */
function partLegendDe(kind: WegeNutzungKind, r: WegeNutzungRecord): string | null {
  const part = r.periods.filter((p) => countedInPart(p, kind, r))
  if (!part.length) return null
  const first = part[0]!
  return `${part.map((p) => `${p.gp}.`).join(', ')} gezählt ab ${formatDateDe(countedFrom(first, kind, r))}, ${FIRST_OF_SOURCE_DE[kind] ?? 'dem ersten Eintrag der Quelle'}`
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
        label: `${periodLongDe(p, r)}${since}: ${wholeNumber(count)}, ${oneDecimal(rate)} je Jahr`,
      }
    })
    return {
      kind,
      label: WEGE_NUTZUNG_KIND_DE[kind].label,
      note: WEGE_NUTZUNG_KIND_DE[kind].note ?? null,
      columns,
      maxPerYear: Math.max(0, ...columns.map((c) => c.perYear)),
      partLegend: partLegendDe(kind, r),
    }
  })
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

const firstGp = (r: WegeNutzungRecord) => r.periods[0]!.gp
const lastGp = (r: WegeNutzungRecord) => r.periods[r.periods.length - 1]!.gp

export const WEGE_NUTZUNG_HEADING_DE = 'Wie oft welcher Weg genutzt wird'

/** What is counted, and that the figure says nothing of what came of it. */
export function wegeNutzungLeadDe(): string {
  return 'Gezählt ist, was eingebracht wurde, nach seiner Art: Entwürfe der Ministerien, Vorlagen und Anträge im Parlament, Petitionen, Bürgerinitiativen und Volksbegehren. Kein Maßstab einer amtlichen Stelle sagt, wie oft ein Weg genutzt werden soll; die Zahlen stehen für sich.'
}

/**
 * The rows are kinds, not the routes of `/wege` (maintainer, 07.12.2026):
 * `/wege` draws a draft that went on as an Initiativantrag as a row of its
 * own; here it stands under Ministerialentwürfe and again under
 * Initiativanträge, as no list links the two. The middle is the link to
 * `/wege`, so the page sets it; the words stay here.
 */
export const WEGE_NUTZUNG_KINDS_NOT_ROUTES_DE = {
  before: 'Die Zeilen sind Arten, nicht die',
  link: 'Wege der Gesetzgebung',
  after: ': Ein Entwurf, der später als Regierungsvorlage oder Antrag ins Parlament kommt, steht in zwei Zeilen.',
} as const

/** How to read the columns, before them. */
export const WEGE_NUTZUNG_READING_DE = 'Die Perioden waren verschieden lang. Die Höhe einer Säule zeigt deshalb, wie viele je Jahr der Periode eingebracht wurden, die Zahl darunter, wie viele es in der ganzen Periode waren. Jede Zeile hat ihren eigenen Maßstab, Zeilen untereinander vergleicht die Höhe nicht. Welchen Weg etwas danach nahm und was daraus wurde, sagen die Zahlen nicht.'

/** The caption: the whole once, „Eingebracht je Gesetzgebungsperiode, XXII. bis XXVIII. (gezählt bis 7. Dezember 2026)". */
export function wegeNutzungCaptionDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return `Eingebracht im Bund je Gesetzgebungsperiode, ${firstGp(r)}. bis ${lastGp(r)}.; die laufende gezählt bis ${formatDateDe(r.countedOn)}`
}

/** The head of the name column. */
export const WEGE_NUTZUNG_NAME_HEAD_DE = 'Art'

/** What the section leaves out, ours by design (`outOfScope`). */
export function wegeNutzungLeftOutDe(): string {
  return gapDe('outOfScope', 'Zahlen für die Länder: Ihre Landtage haben eigene Perioden, die sich mit denen des Nationalrats nicht decken. Ebenso die Wege, denen der Monitor nicht folgt, wie Verordnungen ohne Begutachtung.')
}

/** The lede's sentence for this section (`bedingungenLedeDe`). */
export function wegeNutzungLedeDe(r: WegeNutzungRecord = WEGE_NUTZUNG): string {
  return `Der letzte Abschnitt zählt seit der ${firstGp(r)}. Gesetzgebungsperiode, wie oft welcher Weg genutzt wurde, Verordnungsentwürfe eingeschlossen.`
}

/** Periods oldest first, as the record holds them; checked by the tests, used by the head. */
export function wegeNutzungPeriods(r: WegeNutzungRecord = WEGE_NUTZUNG): readonly WegeNutzungPeriod[] {
  return [...r.periods].sort((a, b) => (romanToInt(a.gp) ?? 0) - (romanToInt(b.gp) ?? 0))
}
