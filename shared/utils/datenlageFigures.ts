/**
 * The figures of `/datenlage`: the count of the monitor's own lists of the
 * Länder (`DATENLAGE_COUNT`, `shared/data/datenlage.json`), the sentences
 * composed from it, the typed figures beside them, and what the text
 * comparison would need, from the measurement round's record
 * (`shared/data/genauigkeit.json`). Apart from the cells
 * (`datenlage.ts`): the lists of drafts read the cells, and the two records
 * would ship with every one of them; here only `/datenlage`'s sheets load
 * them (`datenlageSheet.ts`).
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { DatenlageGroupCount, DatenlageLandCount, DatenlageRecord, LandCode } from '../types'
import countData from '../data/datenlage.json'
import { DATENLAGE_SOURCES, type DatenlageBedarf, type DatenlageSourceKey, type DatenlageStep } from './datenlage'
import type { DatenlageLinkedText } from './datenlageLinks'
import { formatDateDe, formatNumberDe } from './format'
import { gapDe } from './gaps'
import { romanToInt } from './gp'
import { GENAUIGKEIT, GENAUIGKEIT_PATH, wegFunnel } from './genauigkeit'
import { LAND_DRAFTS_CLOSED, landDraftsClosedDe } from './laender'
import { LEVEL_LABEL_DE } from './levels'

/* ------------------------------------------------------------------ */
/* The count of the monitor's own lists                                */
/* ------------------------------------------------------------------ */

/**
 * The monitor's own lists of the Länder, counted on one day (the record's `date`):
 * `shared/data/datenlage.json`, written by `pnpm corpus:datenlage` from
 * saved answers of `/api/laender`, never by hand. Figures at the cells read
 * it: the links the monitor makes itself, and the end of the Frist a Land
 * drops.
 * `tests/datenlageRecord.test.ts` holds the cells' states (`datenlage.ts`) against it, where
 * a count of the lists can decide one.
 *
 * A Land the answers could not read has no counts (`read: false`); its
 * cell says so with the record's day, never a zero.
 */
export const DATENLAGE_COUNT: DatenlageRecord = countData as DatenlageRecord

const num = formatNumberDe

type GroupKey = 'open' | 'closed' | 'fristUnknown'
type FigureWords = Pick<DatenlageFigure, 'text' | 'population' | 'date'>

/** A Land's counts, or null where the answers could not read it. */
function landCount(r: DatenlageRecord, land: LandCode): DatenlageLandCount | null {
  const c = r.lands[land]
  return c.read ? c : null
}

/** One figure summed over the kinds a sentence speaks of. */
function sumOf(c: DatenlageLandCount, kinds: readonly ('gesetz' | 'verordnung')[], groups: readonly GroupKey[], pick: (g: DatenlageGroupCount) => number): number {
  return kinds.reduce((sum, kind) => sum + groups.reduce((s, group) => s + pick(c[kind][group]), 0), 0)
}

/**
 * A Land the answers of the record's day could not read, as a gap sentence
 * (`gaps.ts`): „Gerade nicht abrufbar: die Liste des Landes, als am
 * <date> gezählt wurde." Never a zero; and no outage where the Land's
 * drafts are not read (`LAND_DRAFTS_CLOSED`).
 */
function unreadDe(land: LandCode, r: DatenlageRecord): string {
  if (LAND_DRAFTS_CLOSED.includes(land)) return gapDe('outOfScope', `${landDraftsClosedDe(land)}.`)
  return gapDe('unavailable', `die Liste des Landes, als am ${formatDateDe(r.date)} gezählt wurde.`)
}

/** „Zu 507 fand der Monitor die Kundmachung", „Zu einem …": the head of a Kundmachung sentence, or its whole where none was found. */
function kundmachungHeadDe(found: number): string | null {
  return found === 0 ? null : `Zu ${found === 1 ? 'einem' : num(found)} fand der Monitor die Kundmachung`
}
const NONE_FOUND_DE = 'Zu keinem fand der Monitor eine Kundmachung.'

/**
 * How often the monitor's own search found the Kundmachung of a closed
 * draft, and how often it had more than one candidate, as the figure at
 * the Land's cell „Kundmachung". „Jedes Mal mit einem einzigen Kandidaten"
 * only where every find was the search's and none had a second.
 */
export function kundmachungFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // A Land the record could not read says so, never a zero (as `verordnungFristFigure`).
  if (!c) return { text: unreadDe(land, r), population: 'abgeschlossene Entwürfe', date }
  const all = ['gesetz', 'verordnung'] as const
  const closed = sumOf(c, all, ['closed'], (g) => g.rows)
  const found = sumOf(c, all, ['closed'], (g) => g.kundmachung.found)
  const bySearch = sumOf(c, all, ['closed'], (g) => g.kundmachung.bySearch)
  const notUnique = sumOf(c, all, ['closed'], (g) => g.kundmachung.notUnique)
  const head = kundmachungHeadDe(found)
  const text = !head
    ? NONE_FOUND_DE
    : notUnique > 0
      ? `${head}; bei ${num(notUnique)} gab es mehr als einen Kandidaten.`
      : bySearch === found ? `${head}, jedes Mal mit einem einzigen Kandidaten.` : `${head}.`
  return { text, population: closed === 1 ? '1 abgeschlossener Entwurf' : `${num(closed)} abgeschlossene Entwürfe`, date }
}

/**
 * How often the monitor found the Kundmachung of a Land's Verordnungsentwurf,
 * over every one the list holds, closed or not: Tirol names no Frist for
 * its Verordnungen (`fristUnknown`), so none of them is „abgeschlossen".
 */
export function verordnungKundmachungFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  if (!c) return { text: unreadDe(land, r), population: 'Verordnungsentwürfe', date }
  const found = sumOf(c, ['verordnung'], ['open', 'closed', 'fristUnknown'], (g) => g.kundmachung.found)
  const head = kundmachungHeadDe(found)
  return { text: head ? `${head}.` : NONE_FOUND_DE, population: countOfDe(c.verordnung.rows, 'Verordnungsentwurf', 'Verordnungsentwürfe'), date }
}

/** „1 Verordnungsentwurf", „25 Verordnungsentwürfe": a count with its noun in the number it takes. */
function countOfDe(n: number, one: string, many: string): string {
  return n === 1 ? `1 ${one}` : `${num(n)} ${many}`
}

/** „keiner", „alle" or the number: how many of `of` rows carry a field. „Alle" only of more than one: of 1, it is „1". */
function howManyDe(count: number, of: number): string {
  if (count === 0) return 'keiner'
  return count === of && of > 1 ? 'alle' : num(count)
}

/** The verb of a `howManyDe` subject: „keiner trägt", „1 trägt", „alle tragen", „3 tragen". */
function carryDe(count: number): string {
  return count <= 1 ? 'trägt' : 'tragen'
}

/**
 * The end of the Frist on closed and open rows, as a figure at the Land's
 * cell „Frist": a Land that names it while the Begutachtung runs and drops
 * it once it is over, on every closed row (Salzburg) or on all but an
 * older archive (Kärnten's of 2021). `kinds` is what the figure speaks of:
 * Kärnten's Gesetzesentwürfe, all of Salzburg's.
 */
export function deadlineDroppedFigure(land: LandCode, kinds: readonly ('gesetz' | 'verordnung')[], r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const [one, many] = kinds.length === 1 && kinds[0] === 'gesetz'
    ? ['Gesetzesentwurf', 'Gesetzesentwürfe']
    : kinds.length === 1 ? ['Verordnungsentwurf', 'Verordnungsentwürfe'] : ['Entwurf', 'Entwürfe']
  const c = landCount(r, land)
  if (!c) return { text: unreadDe(land, r), population: many, date }
  const closed = sumOf(c, kinds, ['closed'], (g) => g.rows)
  const closedWith = sumOf(c, kinds, ['closed'], (g) => g.frist.deadline)
  const open = sumOf(c, kinds, ['open'], (g) => g.rows)
  const openWith = sumOf(c, kinds, ['open'], (g) => g.frist.deadline)
  const verb = carryDe(closedWith)
  // The second half shares the first's verb; where it would take the other number, it says its own.
  const openVerb = carryDe(openWith)
  const openPart = openVerb === verb ? howManyDe(openWith, open) : `${openVerb} es ${howManyDe(openWith, open)}`
  return {
    text: `Von ${num(closed)} abgeschlossenen ${verb} ${howManyDe(closedWith, closed)} das Ende der Frist, von ${num(open)} laufenden ${openPart}.`,
    population: `${countOfDe(closed + open, one, many)} ${periodsDe(r.gps)}`,
    date,
  }
}

/**
 * The links the monitor makes itself where a source does not name them, a
 * figure each at its cell (04.12.2026): a search of its own for the
 * Kundmachung, a join for Kärnten's Vorlage and Beschluss; the hatched
 * cells say how. A figure of the record is composed from its counts; a typed one keeps
 * its own day. Salzburg's Regierungsvorlage was „nicht gezählt" there and
 * has no figure: its cell says how the monitor finds it.
 */
export function datenlageLinkFigures(r: DatenlageRecord = DATENLAGE_COUNT): DatenlageFigure[] {
  return [
    // `pnpm corpus:bgbl2`: Verordnungsentwürfe in the RIS whose Frist ended on or after 01.01.2024, 263 of 304 on
    // 14.11.2026 (`docs/decisions/parliament.md`, „The monitor's own accuracy and coverage";
    // `docs/research/wege-ausserhalb-der-stationen.md`, Teil 4 and its correction). Until 05.12.2026 the cell
    // held the measurement of 22.10.2026 (85,4 % of 294). A count, as Kärnten's below.
    { source: 'bund', step: 'kundmachung', text: 'Zu 263 fand der Monitor die Kundmachung.', population: '304 Verordnungsentwürfe seit 2024', date: '14.11.2026' },
    { source: 'bgld', step: 'kundmachung', ...kundmachungFigure('bgld', r) },
    // laender-luecken.md, table and §6a/§6b: 27 without a Vorlage stand in no period.
    { source: 'ktn', step: 'way', text: 'Zu 108 fand der Monitor Regierungsvorlage und Beschluss.', population: '135 Entwürfe seit 2021', date: '23.10.2026' },
    { source: 'ktn', step: 'kundmachung', ...kundmachungFigure('ktn', r) },
    { source: 'sbg', step: 'kundmachung', ...kundmachungFigure('sbg', r) },
    { source: 'stmk', step: 'kundmachung', ...kundmachungFigure('stmk', r) },
    { source: 't', step: 'kundmachung', ...verordnungKundmachungFigure('t', r) },
    { source: 'w', step: 'kundmachung', ...kundmachungFigure('w', r) },
  ]
}

/**
 * The figures of a row as a whole, under its summary in an opened row
 * (04.12.2026). The Bund's: the join that makes its two sources one row;
 * it belongs to no step, so it shows in no opened step.
 */
export const DATENLAGE_ROW_FIGURES: Partial<Record<DatenlageSourceKey, readonly FigureWords[]>> = {
  bund: [
    // `pnpm corpus:tgu-deckung -- --gp XXVIII` (decisions.md, „The monitor's own accuracy and coverage"): one only by date and ministry, one not in RIS.
    { text: 'Zu 162 fand der Monitor den Datensatz im RIS.', population: '163 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode', date: '18.11.2026' },
  ],
}
/* ------------------------------------------------------------------ */
/* Measured figures                                                    */
/* ------------------------------------------------------------------ */

export interface DatenlageFigure {
  /** A source of the matrix, or the Länder together. The EU's figures are its table's (`datenlageEu.ts`). */
  source: DatenlageSourceKey | 'laender'
  step: DatenlageStep
  text: string
  /** What was counted. */
  population: string
  /** When — a day, or the month where the source names only that. */
  date: string
}

/**
 * Where a Land's Verordnungsentwürfe carry the end of their Frist, from the
 * count (03.12.2026): on the Land's page, reckoned by the monitor from the
 * cover letter (`deadlineFrom`, set only where the page names no day), or
 * nowhere. Over every Verordnungsentwurf the list holds, open, closed or
 * neither. A clause whose number is zero goes, except the first, which
 * carries the sentence's subject. Kärnten's figure at „Frist".
 */
export function verordnungFristFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // The table's words for a Land the record could not read, never a zero.
  if (!c) return { text: unreadDe(land, r), population: 'Verordnungsentwürfe', date }
  const groups = ['open', 'closed', 'fristUnknown'] as const
  const rows = c.verordnung.rows
  const withEnd = sumOf(c, ['verordnung'], groups, (g) => g.frist.deadline)
  const reckoned = sumOf(c, ['verordnung'], groups, (g) => g.frist.deadlineFrom)
  const missing = rows - withEnd
  const clauses = [
    `Die Frist steht bei ${num(withEnd - reckoned)} auf der Seite`,
    ...(reckoned > 0 ? [`bei ${num(reckoned)} ist sie aus dem Anschreiben gerechnet`] : []),
    ...(missing > 0 ? [`bei ${num(missing)} fehlt sie`] : []),
  ]
  return { text: `${clauses.join(', ')}.`, population: countOfDe(rows, 'Verordnungsentwurf', 'Verordnungsentwürfe'), date }
}

/**
 * The record's periods as the population says them: „im Zeitraum der
 * XXVIII. Gesetzgebungsperiode", „in den Zeiträumen der XXVI. bis XXVIII.
 * Gesetzgebungsperiode" for a run of three or more, the periods listed
 * where they do not run on. Never typed: a record of other periods says
 * its own. Written out, as everywhere else on the site.
 */
function periodsDe(gps: readonly string[]): string {
  const dotted = gps.map((gp) => `${gp}.`)
  if (dotted.length === 1) return `im Zeitraum der ${dotted[0]} Gesetzgebungsperiode`
  const numbers = gps.map(romanToInt)
  const run = numbers.every((n, i) => n !== null && (i === 0 || n === numbers[i - 1]! + 1))
  const listed = run && dotted.length > 2
    ? `${dotted[0]} bis ${dotted.at(-1)}`
    : `${dotted.slice(0, -1).join(', ')} und ${dotted.at(-1)}`
  return `in den Zeiträumen der ${listed} Gesetzgebungsperiode`
}

/**
 * How many of a Land's Gesetzesentwürfe carry a Textgegenüberstellung, from
 * the count (03.12.2026): over the three groups of `gesetz`, open, closed
 * and neither, in the periods the record asked. Salzburg's figure: the
 * maintainer chose the count's over `laender-luecken.md`'s 151 of 357 in
 * the Land's register since 2004 (23.10.2026), as it renews itself and
 * counts drafts a reader can open here.
 */
export function gesetzTguFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // The words `verordnungFristFigure` gives a Land the record could not read, never a zero.
  if (!c) return { text: unreadDe(land, r), population: 'Gesetzesentwürfe', date }
  const rows = c.gesetz.rows
  const withTgu = sumOf(c, ['gesetz'], ['open', 'closed', 'fristUnknown'], (g) => g.tgu.withTgu)
  const share = rows > 0 ? ` (${Math.round((100 * withTgu) / rows)} %)` : ''
  return {
    text: `${num(withTgu)} ${withTgu === 1 ? 'hat' : 'haben'} eine Textgegenüberstellung${share}.`,
    population: `${countOfDe(rows, 'Gesetzesentwurf', 'Gesetzesentwürfe')} ${periodsDe(r.gps)}`,
    date,
  }
}

/**
 * The measured figures behind the cells, each with its population and day.
 * They are not re-measured here: re-measure in the named source first. Two
 * are the count's (Kärnten's Frist, `verordnungFristFigure`; Salzburg's
 * Textgegenüberstellung, `gesetzTguFigure`) and move with it.
 *
 * Each stands where its mark is (03.12.2026): in the opened source under the
 * step's words, and in the opened step under the source's entry; the
 * Länder's together as a line of their own after the step's groups
 * (`DATENLAGE_DRAFT_SHEET`'s figures, `datenlageSheetFiguresAt`). The EU's
 * stand at the cells of its own sheet (`datenlageEu.ts`).
 *
 * What the monitor makes of a source — how often its own comparisons are
 * right — stands on `/genauigkeit`, from a measurement round's record
 * (`shared/data/genauigkeit.json`). What stays here is what a source
 * publishes, and how often the monitor finds by a join or a search of its
 * own what a source does not name, at its cell (`datenlageLinkFigures`),
 * with the end of the Frist Kärnten and Salzburg drop
 * (`deadlineDroppedFigure`). The Bund's join of RIS and Parliament belongs
 * to no step: it stands under the Bund's summary (`DATENLAGE_ROW_FIGURES`).
 *
 * Two typed figures of the Länder are held against the count or say why
 * not (`tests/datenlageRecord.test.ts`): Burgenland's is the count's numbers
 * with a split by period the count does not have; Oberösterreich's the
 * count cannot say, its list carries no documents.
 */
export const DATENLAGE_FIGURES: readonly DatenlageFigure[] = [
  {
    // api-exploration §2, „The type split".
    source: 'bund',
    step: 'statements',
    text: '65,9 % der Begutachtungen betreffen Verordnungen; zu ihren Stellungnahmen gibt es keine öffentliche Liste.',
    population: '4.574 Datensätze im RIS',
    date: '17.09.2026',
  },
  {
    // `pnpm corpus:tgu-deckung -- --gp XXVIII`, line „(d) Vereinigung": at Parliament
    // or in the joined RIS record. 121 of 132 on 10.09.2026 (api-exploration §2c).
    source: 'bund',
    step: 'tgu',
    text: '147 haben eine Textgegenüberstellung.',
    population: '163 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode',
    date: '18.11.2026',
  },
  {
    // so-funktionierts #eu-recht.
    source: 'bund',
    step: 'eu',
    text: 'Bei 43 sagt das Vorblatt, der Entwurf setze eine Richtlinie um (28 %); einen Bezug zum EU-Recht nennen 64 (42 %).',
    population: '154 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode mit Datensatz im RIS',
    date: '04.11.2026',
  },
  {
    // `pnpm corpus:eu-laender -- --cached-only` (the drafts as cached on 04.11.2026),
    // section 5, „all … facts · … name an act": 61 and 50 since the prose's own sentence and
    // Niederösterreich's law text are read (13.12.2026; 48 with an act the run before).
    // 57 and 37 on 04.11.2026, by the reader of that day. Dated by the cache it counts
    // (maintainer, 13.12.2026). Of the 61, 8 accompany an EU regulation rather than
    // implement EU law („flankierend-vo", their pages: „Begleitet EU-Verordnungen"), so the
    // sentence names both.
    source: 'laender',
    step: 'eu',
    text: '61 setzen EU-Recht um oder begleiten EU-Verordnungen (12 %), 50 davon mit Akt.',
    population: '489 Landesentwürfe der XXVIII. Gesetzgebungsperiode',
    date: '04.11.2026',
  },
  // The end of the Frist Kärnten drops after 2021, of its Gesetzesentwürfe, first at the cell; then the
  // Verordnungsentwürfe's.
  { source: 'ktn', step: 'frist', ...deadlineDroppedFigure('ktn', ['gesetz']) },
  // The count of 03.12.2026; laender-luecken.md (table, „Verordnungen", and §6d) has 14 on
  // the page, 9 reckoned, 3 missing of 26 (23.10.2026).
  { source: 'ktn', step: 'frist', ...verordnungFristFigure('ktn') },
  // The end of the Frist Salzburg drops, of all its drafts.
  { source: 'sbg', step: 'frist', ...deadlineDroppedFigure('sbg', ['gesetz', 'verordnung']) },
  {
    // laender-luecken.md, table. The count cannot say it: Oberösterreich's list rows carry
    // no documents (`tgu.withDocuments` 0), the Land's page is read per draft.
    source: 'ooe',
    step: 'tgu',
    text: '73 haben eine Textgegenüberstellung.',
    population: '90 Gesetzesentwürfe',
    date: '23.10.2026',
  },
  // The count's (03.12.2026, decided by the maintainer): the lists of the record's periods.
  // laender-luecken.md keeps the register's 151 of 357 since 2004 (23.10.2026).
  { source: 'sbg', step: 'tgu', ...gesetzTguFigure('sbg') },
  {
    // datenlage-pruefung.md, „Was nicht stimmt" (Burgenland). The count of 03.12.2026 has
    // the same 6 of 241 over the three periods; the test holds the two together. 241 is
    // 71 (XXVI.) + 130 (XXVII.) + 40 (XXVIII.), the 6 all in the XXVII.
    source: 'bgld',
    step: 'tgu',
    text: '6 haben eine Textgegenüberstellung, alle aus dem Zeitraum der XXVII. Gesetzgebungsperiode.',
    population: '241 Gesetzesentwürfe in den Zeiträumen der XXVI. bis XXVIII. Gesetzgebungsperiode',
    date: '14.11.2026',
  },
  ...datenlageLinkFigures(),
  /*
   * „Abstimmung" (05.12.2026): how often the source gives the vote where the monitor reads
   * it, each count where its cell is. Typed, from the readers' caches and Parliament's
   * records; the lists carry no vote, so the count of the lists holds none of them.
   */
  {
    // api-exploration List 101, „Coverage, measured 2026-09-24": club arrays on 108 of the 110
    // voted Vorlagen of GP XXVIII; the two others carry upstream's word instead.
    source: 'bund',
    step: 'vote',
    text: 'Bei 108 nennt das Parlament die Abstimmung der dritten Lesung nach Klubs.',
    population: '110 Regierungsvorlagen der XXVIII. Gesetzgebungsperiode mit Abstimmung',
    date: '24.09.2026',
  },
  {
    // api-exploration §1, „The Bundesrat's decision and its vote": the club shape on 84 of the
    // 137 records with „Plenarberatungen BR"; 48 of the rest say „Einstimmig".
    source: 'bund',
    step: 'vote',
    text: 'Bei 84 nennt das Parlament den Beschluss des Bundesrats nach Klubs, bei 48 „einstimmig“.',
    population: '137 Regierungsvorlagen der XXVIII. Gesetzgebungsperiode, die der Bundesrat beriet',
    date: '05.12.2026',
  },
  {
    // api-exploration §1, „The movers of an Abänderungsantrag, by Klub": 29 motions adopted in
    // the deciding session of a Vorlage of GP XXVIII, every code a Klub.
    source: 'bund',
    step: 'vote',
    text: 'Bei jedem nennt das Parlament die Klubs, die ihn einbrachten.',
    population: '29 angenommene Abänderungsanträge zu Regierungsvorlagen der XXVIII. Gesetzgebungsperiode',
    date: '05.12.2026',
  },
  {
    // docs/decisions/laender.md, „Landtag votes read"; `LAND_VOTE_GAP_DE.ktn`.
    source: 'ktn',
    step: 'vote',
    text: 'Bei keinem nennen die Seiten eine Abstimmung.',
    population: '35 Beschlüsse auf den Seiten des Verfassungsdienstes von 2021 und 2026',
    date: '05.12.2026',
  },
  {
    // docs/decisions/laender.md, „Landtag votes read": 86 records in the cache.
    source: 'ooe',
    step: 'vote',
    text: 'Bei 64 nennt das Verzeichnis die Klubs, bei 17 nur „mehrstimmig“.',
    population: '81 Beschlüsse des Landtags',
    date: '05.12.2026',
  },
  {
    // docs/decisions/laender.md, „Landtag votes read": 22 name the Klubs, 29 „einstimmig".
    source: 'sbg',
    step: 'vote',
    text: 'Bei 53 las der Monitor die Abstimmung aus dem Bericht.',
    population: '54 Berichte des Ausschusses',
    date: '05.12.2026',
  },
  {
    // `LAND_VOTE_GAP_DE` (`sbgNoReport`): the law page then says so.
    source: 'sbg',
    step: 'vote',
    text: 'Bei 6 verknüpft das RIS keinen Bericht des Ausschusses.',
    population: '374 Gesetze mit verknüpfter Regierungsvorlage',
    date: '05.12.2026',
  },
  {
    // `tirolCommitteeVote`: 22 of the 26 Gesetzesvorlagen in the cache; the four without, two
    // of 2025 and two still before the committee.
    source: 't',
    step: 'vote',
    text: 'Bei 22 nennt das Verzeichnis die Abstimmung im Ausschuss.',
    population: '26 Gesetzesvorlagen',
    date: '05.12.2026',
  },
  {
    // docs/decisions/laender.md, „Landtag votes read": the plenary 0 of 20.
    source: 't',
    step: 'vote',
    text: 'Bei keiner nennt das Verzeichnis die Abstimmung im Plenum.',
    population: '20 Gesetzesvorlagen, die der Landtag beschloss',
    date: '05.12.2026',
  },
]

/* ------------------------------------------------------------------ */
/* What the text comparison would need                                 */
/* ------------------------------------------------------------------ */

/**
 * The block's intro, the section's three sentences, cut around the link to
 * `/genauigkeit` so the component can link the name without retyping them.
 */
export function datenlageBedarfIntro(r = GENAUIGKEIT): DatenlageLinkedText {
  return {
    before: 'Wie viel der Monitor von einer Änderung zeigen kann, hängt an dem, was die Quellen veröffentlichen. Mit diesen Angaben könnte er mehr zeigen und sicherer prüfen. Die Zahlen sind die der Seite ',
    link: { label: 'Genauigkeit', href: GENAUIGKEIT_PATH },
    after: `, gemessen am ${datenlageBedarfDateDe(r)}.`,
  }
}

/**
 * What the text comparison would need, in groups by whom it is needed of.
 * The Länder have no need at „Textgegenüberstellung": the step's line „Was
 * der Monitor dafür bräuchte" says it (maintainer, 04.12.2026,
 * `docs/decisions/ui.md`). „Von den Ländern" keeps its need at „Texte".
 */
export function datenlageBedarf(r = GENAUIGKEIT): DatenlageBedarf[] {
  const n = formatNumberDe
  const funnel = wegFunnel(r.lesefassung.funnel)
  const cause = r.lesefassung.funnel.causes
  const ls = r.laender.stations
  return [
    {
      from: 'Vom Bund',
      needs: [
        {
          what: 'Den ganzen Paragraphen in der vorgeschlagenen Fassung, vom Ministerium selbst veröffentlicht',
          step: 'tgu',
          today: `Ein Entwurf enthält nur die Anweisungen, was zu ändern ist. Der Monitor wendet sie selbst an; bei ${n(cause.verweigert ?? 0)} von ${n(funnel.total)} Paragraphen gelingt das nicht sicher.`,
        },
        {
          what: 'Die Textgegenüberstellung als Daten: je Paragraph, mit dem Gesetz, zu dem er gehört',
          step: 'tgu',
          today: `Der Monitor liest sie aus einer Tabelle oder einem PDF. Bei ${n(cause['anhang-ungeteilt'] ?? 0)} Paragraphen liest er nicht heraus, wo ein Gesetz endet und das nächste beginnt.`,
        },
        {
          what: 'Eine Textgegenüberstellung, die jeden geänderten Paragraphen ganz zeigt',
          step: 'tgu',
          today: `Oft zeigt sie Auszüge. Bei ${n(cause['anhang-schweigt'] ?? 0)} Paragraphen zeigt sie keine Änderung, an der sich unser Ergebnis prüfen ließe.`,
        },
      ],
    },
    {
      from: 'Von den Ländern',
      needs: [
        {
          what: 'Die Dokumente von Land und Landtag als Text, nicht nur als PDF',
          step: 'texts',
          today: `Aus den PDFs liest der Monitor nicht alles: ${n(ls.unread)} Anweisungen sind als „Nicht lesbar“ benannt, ${n(ls.withheld)} nicht gezeigt.`,
        },
      ],
    },
  ]
}

/** The needs one step's panel shows, in their groups; a group without a need for the step left out. */
export function datenlageBedarfAt(step: DatenlageStep, r = GENAUIGKEIT): DatenlageBedarf[] {
  return datenlageBedarf(r)
    .map((group) => ({ from: group.from, needs: group.needs.filter((need) => need.step === step) }))
    .filter((group) => group.needs.length > 0)
}

/** „Die Zahlen sind vom 19.11.2026." */
export function datenlageBedarfDateDe(r = GENAUIGKEIT): string {
  return formatDateDe(r.date)
}

/** The name a figure's source goes by on the page: a row's source by its name, the Länder by their level. */
export function datenlageFigureSourceName(source: DatenlageFigure['source']): string {
  if (source === 'laender') return LEVEL_LABEL_DE.land
  return DATENLAGE_SOURCES.find((s) => s.key === source)!.name
}
