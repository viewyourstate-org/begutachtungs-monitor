#!/usr/bin/env vite-node
/**
 * The record of the conditions for taking part (28.11.2026):
 * `shared/data/bedingungen.json`, the dated count a page lays out
 * (`shared/utils/bedingungen.ts`). It fetches nothing and classifies
 * nothing; it adds up rows four other steps wrote:
 *
 *     pnpm corpus:bedingungen -- --gp XXVIII              # drafts.json, vorlagen.json, meta.json
 *     pnpm corpus:bedingungen-statements -- --gp XXVIII   # statements.json, read on that day or later
 *     pnpm corpus:ohne-begutachtung -- XXVIII > /dev/null # <GP>-totals.json, <GP>-laws.json
 *     # the classes read by hand: data/bedingungen-gp28-klassen.json
 *     pnpm corpus:bedingungen-record -- --gp XXVIII --since 2025-03-03 [--cache <dir>] [--laws <totals.json>] [--laws-detail <laws.json>]
 *
 * WHY A RECORD AND NOT THE ROWS. The ministries are sent their figures
 * before a page shows them, so the page must show the figures they were
 * sent, not whatever a later run of the lists would count; and condition 1
 * is read by hand and dated anyway. The record is regenerated only on
 * purpose, and `tests/bedingungen.test.ts` fails when a number moves.
 *
 * THE DEFINITIONS ARE THE SCRIPTS'. The Frist is `fristDays`: from the start
 * the ministry recorded in RIS where RIS has the draft, else from
 * Parliament's Einlangen, to Parliament's Fristende (decided 28.11.2026; the
 * reason stands in `bedingungen.ts`). `byArrival` keeps the count from
 * Einlangen (`fristDaysByArrival`) for comparison with counts made that way.
 * A week bin is whole weeks of `fristDays`, the last one six weeks and more —
 * the Regelfall of § 9 Abs. 3 WFA-Grundsatz-Verordnung, asserted equal to the
 * drafts the production `fristClassOf` called 'full'. A median is of the
 * known days, the mean of the two middle ones for an even count. The cut
 * stays on Einlangen; it stops when a draft's RIS start lies on the other
 * side of it. A Vorlage is assigned to a ministry exactly
 * as `bedingungenProMinisterium.ts` does it: it counts when a draft of this
 * period is linked and every such draft arrived on or after the cut; it has
 * a row only when it names ONE ministry. A Vorlage of several ministries is
 * listed under `shared`, one left out under `leftOut` with its reason:
 * nothing drops silently.
 *
 * THE LAWS ONE BY ONE (05.12.2026): the time in Parliament of the laws
 * „ohne Begutachtung" and the Antrag laws by their movers' Klubs, both from
 * the per-law file the classification script wrote, by the definitions of
 * `scripts/lib/lawFigures.ts` (which that script prints row by row). The
 * file has to be the same count as the totals: the same read days, the
 * same number of laws and of each class. Written to
 * `shared/data/bedingungen-gesetze.json`, beside the record, not into it
 * (06.12.2026): only `/zahlen` reads the laws one by one.
 *
 * It stops, naming the Vorlage, when a Vorlage with a linked draft has no
 * class or one outside 1–5, and when any input is missing.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { romanToInt } from '../../shared/utils/gp'
import { todayIso } from '../../shared/utils/format'
import type {
  BedingungenAccountExample,
  BedingungenEarlyItem,
  BedingungenLeftOut,
  BedingungenMinistryRow,
  BedingungenReading,
  BedingungenRecord,
  BedingungenSharedVorlage,
} from '../../shared/utils/bedingungen'
import type { BedingungenGesetzeRecord } from '../../shared/utils/bedingungenGesetze'
import { argPair } from '../lib/args'
import { moversOf, parliamentTimeOf, type LawsFile } from '../lib/lawFigures'

const USAGE = 'Usage: pnpm corpus:bedingungen-record -- --gp <GP> --since <YYYY-MM-DD> [--cache <dir>] [--laws <totals.json>] [--laws-detail <laws.json>]'
const gp = argPair('gp')
const since = argPair('since')
const gpNumber = gp && /^[IVXLC]+$/.test(gp) ? romanToInt(gp) : null
if (!gp || gpNumber === null || !since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
  console.error(USAGE)
  process.exit(1)
}
const dir = join(argPair('cache') ?? join('.cache', 'bedingungen'), gp)
const lawsFile = argPair('laws') ?? join('.cache', 'ohne-begutachtung', `${gp}-totals.json`)
const lawsDetailFile = argPair('laws-detail') ?? join('.cache', 'ohne-begutachtung', `${gp}-laws.json`)
const classesFile = join('data', `bedingungen-gp${gpNumber}-klassen.json`)
const OUT = join('shared', 'data', 'bedingungen.json')
const OUT_GESETZE = join('shared', 'data', 'bedingungen-gesetze.json')

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

async function readJson<T>(file: string): Promise<T> {
  let raw: string
  try {
    raw = await readFile(file, 'utf8')
  } catch {
    fail(`Eingabe fehlt: ${file}`)
  }
  return JSON.parse(raw) as T
}

// --- inputs -------------------------------------------------------------------

interface DraftRow {
  citation: string
  inr: number
  ministryCode: string
  ministryName: string
  title: string
  arrivedAt: string
  deadline: string
  risBeginn: string
  risEnde: string
  risEndeOffsetDays: number | ''
  fristStartSource: 'ris' | 'parlament'
  /** From RIS's start where RIS has the draft, else from Einlangen. */
  fristDays: number | ''
  /** From Einlangen, for comparison. */
  fristDaysByArrival: number | ''
  fristClass: 'short' | 'under' | 'full' | ''
  lastRv: string
  rvDate: string
  tabledBeforeFristEnd: boolean | ''
}
interface VorlageRow {
  citation: string
  inr: number
  date: string
  title: string
  linkedDrafts: string
  draftGps: string
  ministries: string
  erlHtml: string
  erlPdf: string
}
interface ClassRow {
  citation: string
  class: number
  begutachtungNamed?: false
  paragraphs?: string[]
  quote?: string
}
interface ClassesFile {
  gp: string
  readOn: string
  reading: BedingungenReading
  rows: ClassRow[]
}
interface LawTotals {
  gp: string
  listsReadOn: string
  bgblReadOn: string
  total: number
  consulted: number
  none: number
  committee: number
  exempt: number
  unknown: number
}

const drafts = await readJson<DraftRow[]>(join(dir, 'drafts.json'))
const vorlagen = await readJson<VorlageRow[]>(join(dir, 'vorlagen.json'))
const meta = await readJson<{ readAt: string }>(join(dir, 'meta.json'))
const classes = await readJson<ClassesFile>(classesFile)
const laws = await readJson<LawTotals>(lawsFile)
const statements = await readJson<{ gp: string; readOn: string; drafts: Record<string, Record<string, number>> }>(join(dir, 'statements.json'))
if (classes.gp !== gp) fail(`${classesFile} gilt für GP ${classes.gp}, nicht ${gp}`)
if (statements.gp !== gp) fail(`${dir}/statements.json gilt für GP ${statements.gp}, nicht ${gp}`)
const countedOn = todayIso(new Date(meta.readAt))
if (statements.readOn < countedOn) fail(`${dir}/statements.json ist vom ${statements.readOn}, die Entwürfe vom ${countedOn} – neu lesen`)
if (laws.gp !== gp) fail(`${lawsFile} gilt für GP ${laws.gp}, nicht ${gp}`)
/* The record carries one day for the laws. Two days would be two counts
 * mixed: the lists and RIS are re-read together or not at all. */
if (laws.listsReadOn !== laws.bgblReadOn) fail(`${lawsFile}: Parlamentslisten ${laws.listsReadOn}, RIS ${laws.bgblReadOn} – beide neu lesen`)
/* The laws one by one: the same count as the totals, or neither is used. */
const lawsDetail = await readJson<LawsFile>(lawsDetailFile)
if (lawsDetail.gp !== gp) fail(`${lawsDetailFile} gilt für GP ${lawsDetail.gp}, nicht ${gp}`)
if (lawsDetail.listsReadOn !== laws.listsReadOn || lawsDetail.bgblReadOn !== laws.bgblReadOn) fail(`${lawsDetailFile} ist vom ${lawsDetail.listsReadOn}/${lawsDetail.bgblReadOn}, ${lawsFile} vom ${laws.listsReadOn}/${laws.bgblReadOn} – beide aus einem Lauf`)
if (lawsDetail.laws.length !== laws.total) fail(`${lawsDetailFile}: ${lawsDetail.laws.length} Gesetze, ${lawsFile}: ${laws.total}`)
for (const kind of ['consulted', 'none', 'committee', 'exempt', 'unknown'] as const) {
  const n = lawsDetail.laws.filter((l) => l.class.kind === kind).length
  if (n !== laws[kind]) fail(`${lawsDetailFile}: ${n} Gesetze „${kind}", ${lawsFile}: ${laws[kind]} – beide aus einem Lauf`)
}

const split = (s: string) => s.split(' | ').filter((x) => x !== '')
/* „135 d.B. XXVIII" → „135 d.B.": the record is of one period. */
const withoutGp = (citation: string) => citation.replace(new RegExp(`\\s+${gp}$`), '')

// --- the Frist: whole weeks ---------------------------------------------------

const knownFrist = (d: DraftRow): d is DraftRow & { fristDays: number } => d.fristDays !== '' && d.fristDays >= 1
const weekOf = (days: number) => Math.min(6, Math.floor(days / 7))
const binWeeks = (days: readonly number[]) => {
  const weeks = [0, 0, 0, 0, 0, 0, 0]
  for (const n of days) weeks[weekOf(n)]!++
  return weeks
}
function weeksOf(rows: readonly DraftRow[], what: string): number[] {
  const weeks = binWeeks(rows.filter(knownFrist).map((d) => d.fristDays))
  const full = rows.filter((d) => d.fristClass === 'full').length
  if (weeks[6] !== full) fail(`${what}: ${weeks[6]} Entwürfe mit sechs Wochen und mehr, aber ${full} mit fristClass 'full'`)
  return weeks
}
/* One median for the period, the cut and each ministry. */
function median(days: readonly number[], what: string): number {
  const sorted = [...days].sort((a, b) => a - b)
  if (!sorted.length) fail(`${what}: kein Entwurf mit bekannter Frist`)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}
/* How many drafts per length in days: the histogram of `/zahlen` bins it into weeks. */
function countByDay(days: readonly number[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const n of days) counts[n] = (counts[n] ?? 0) + 1
  return counts
}
const daysOf = (rows: readonly DraftRow[]) => rows.filter(knownFrist).map((d) => d.fristDays)
const daysByArrivalOf = (rows: readonly DraftRow[]) =>
  rows.flatMap((d) => (d.fristDaysByArrival !== '' && d.fristDaysByArrival >= 1 ? [d.fristDaysByArrival] : []))

const known = daysOf(drafts).sort((a, b) => a - b)
const medianDays = median(known, `${dir}/drafts.json`)
const knownByArrival = daysByArrivalOf(drafts)

/* Where the start came from, and how RIS's start lies against Einlangen. */
const fromParliament = drafts.filter((d) => d.fristStartSource !== 'ris').sort((a, b) => a.inr - b.inr)
const withRis = drafts.filter((d) => d.fristStartSource === 'ris')
const startCompared = {
  same: withRis.filter((d) => d.risBeginn === d.arrivedAt).length,
  risEarlier: withRis.filter((d) => d.risBeginn < d.arrivedAt).length,
  risLater: withRis.filter((d) => d.risBeginn > d.arrivedAt).length,
}
const endDiffers = drafts
  .filter((d) => d.risEndeOffsetDays !== '' && d.risEndeOffsetDays !== 0)
  .sort((a, b) => a.inr - b.inr)
  .map((d) => ({ citation: d.citation, inr: d.inr, parliament: d.deadline, ris: d.risEnde }))

// --- tabled on or before the end of the Frist ---------------------------------

/* The Stellungnahmen Parliament lists to a draft („164/ME XXVIII"), dated up
 * to the day of the count, and how many are dated after a day. One dated the
 * day itself is not „after". */
function statementsAfter(citation: string, day: string): { total: number; after: number } {
  const days = statements.drafts[citation]
  if (!days) fail(`${citation}: steht nicht in ${dir}/statements.json`)
  const entries = Object.entries(days).filter(([d]) => d <= countedOn)
  return {
    total: entries.reduce((a, [, n]) => a + n, 0),
    after: entries.reduce((a, [d, n]) => a + (d > day ? n : 0), 0),
  }
}

const earlyItems: BedingungenEarlyItem[] = drafts
  .filter((d) => d.tabledBeforeFristEnd === true)
  .sort((a, b) => a.inr - b.inr)
  .map((d) => ({
    gp,
    inr: d.inr,
    citation: d.citation,
    title: d.title,
    ministry: d.ministryName,
    arrivedAt: d.arrivedAt,
    // The start `fristDays` counts from: RIS's where RIS has the draft, else Einlangen.
    fristStart: d.fristStartSource === 'ris' ? d.risBeginn : d.arrivedAt,
    deadline: d.deadline,
    rvCitation: withoutGp(d.lastRv),
    rvDate: d.rvDate,
    statements: statementsAfter(`${d.inr}/ME ${gp}`, d.rvDate),
  }))
const withVorlage = drafts.filter((d) => d.tabledBeforeFristEnd !== '').length

// --- the accounts of what a Vorlage took up -----------------------------------

const classOf = new Map<string, ClassRow>()
for (const c of classes.rows) {
  if (classOf.has(c.citation)) fail(`${classesFile}: ${c.citation} steht zweimal`)
  classOf.set(c.citation, c)
}
const linkedVorlagen = vorlagen.filter((v) => split(v.linkedDrafts).length > 0)
for (const v of linkedVorlagen) {
  const c = classOf.get(v.citation)
  if (!c) fail(`${v.citation}: Regierungsvorlage mit verknüpftem Entwurf ohne Klasse in ${classesFile}`)
  if (![1, 2, 3, 4, 5].includes(c.class)) fail(`${v.citation}: Klasse ${c.class} in ${classesFile} liegt nicht zwischen 1 und 5`)
  if (c.class <= 3 && !c.quote) fail(`${v.citation}: Klasse ${c.class} ohne Zitat in ${classesFile}`)
}
const linkedCitations = new Set(linkedVorlagen.map((v) => v.citation))
for (const c of classes.rows) if (!linkedCitations.has(c.citation)) fail(`${classesFile}: ${c.citation} ist keine Regierungsvorlage mit verknüpftem Entwurf in vorlagen.json`)

const classCounts = [0, 0, 0, 0, 0]
for (const v of linkedVorlagen) classCounts[classOf.get(v.citation)!.class - 1]!++
const examples: BedingungenAccountExample[] = linkedVorlagen
  .filter((v) => classOf.get(v.citation)!.class <= 3)
  .sort((a, b) => a.inr - b.inr)
  .map((v) => {
    const c = classOf.get(v.citation)!
    const sourceUrl = v.erlHtml || v.erlPdf
    if (!sourceUrl) fail(`${v.citation}: keine Adresse der Erläuterungen in vorlagen.json`)
    return {
      gp,
      inr: v.inr,
      citation: withoutGp(v.citation),
      title: v.title,
      ministries: split(v.ministries),
      drafts: split(v.linkedDrafts),
      class: c.class,
      begutachtungNamed: c.begutachtungNamed !== false,
      passages: c.paragraphs ?? [],
      quote: c.quote!,
      sourceUrl,
    }
  })

/* Vorlagen tabled before Parliament listed a Stellungnahme to any of their
 * drafts: every one is dated after the Vorlage. A Vorlage whose drafts have
 * none at all stops the count: a zero nobody has decided how to show. */
const beforeStatements = linkedVorlagen
  .filter((v) => {
    const all = split(v.linkedDrafts).map((c) => statementsAfter(c, v.date))
    if (all.every((s) => s.total === 0)) fail(`${v.citation}: keine Stellungnahme zu einem verknüpften Entwurf – wie das steht, ist nicht entschieden`)
    return all.every((s) => s.after === s.total)
  })
  .sort((a, b) => a.inr - b.inr)
  .map((v) => ({ citation: withoutGp(v.citation), class: classOf.get(v.citation)!.class }))

// --- the cut, and per ministry ------------------------------------------------

/* ISO dates compare as strings; a draft without a start date cannot be
 * shown to fall after the cut (as in `bedingungenProMinisterium.ts`). The
 * cut stays on Einlangen although the Frist starts at RIS's day: no draft's
 * RIS start crossed it on 28.11.2026, and one that does would have to be
 * decided, not silently put on one side. */
const inCut = (d: DraftRow) => d.arrivedAt !== '' && d.arrivedAt >= since
for (const d of drafts) {
  if (!d.risBeginn) continue
  if (inCut(d) !== (d.risBeginn >= since)) fail(`${d.citation}: Einlangen ${d.arrivedAt || '–'}, Beginn laut RIS ${d.risBeginn} – liegen auf zwei Seiten des Schnitts ${since}`)
}
const cut = drafts.filter(inCut)
const cutWeeks = weeksOf(cut, `ab ${since}`)
const cutByArrival = daysByArrivalOf(cut)

const draftByCitation = new Map(drafts.map((d) => [d.citation, d]))
const rowsByName = new Map<string, BedingungenMinistryRow>()
for (const d of cut) {
  const row = rowsByName.get(d.ministryName)
  if (row && row.code !== d.ministryCode) fail(`${d.ministryName}: zwei Kürzel, ${row.code} und ${d.ministryCode}`)
  if (row) continue
  rowsByName.set(d.ministryName, { code: d.ministryCode, name: d.ministryName, drafts: 0, weeks: [], medianDays: 0, withVorlage: 0, early: 0, vorlagen: 0, says: 0, mentions: 0, nothing: 0 })
}
for (const row of rowsByName.values()) {
  const own = cut.filter((d) => d.ministryName === row.name)
  row.drafts = own.length
  row.weeks = weeksOf(own, row.name)
  row.medianDays = median(daysOf(own), row.name)
  row.withVorlage = own.filter((d) => d.tabledBeforeFristEnd !== '').length
  row.early = own.filter((d) => d.tabledBeforeFristEnd === true).length
}

const shared: BedingungenSharedVorlage[] = []
const leftOut: BedingungenLeftOut[] = []
for (const v of linkedVorlagen) {
  const linked = split(v.linkedDrafts)
  const k = classOf.get(v.citation)!.class
  if (!split(v.draftGps).includes(gp)) {
    leftOut.push({ citation: withoutGp(v.citation), reason: 'earlier-period', drafts: linked })
    continue
  }
  /* Every linked draft of this period inside the cut; one missing from
   * drafts.json cannot be dated and counts as outside. */
  const own = linked.filter((c) => c.split(/\s+/).pop() === gp)
  if (!own.every((c) => {
    const d = draftByCitation.get(c.split(/\s+/)[0]!)
    return d !== undefined && inCut(d)
  })) {
    leftOut.push({ citation: withoutGp(v.citation), reason: 'before-cut', drafts: linked })
    continue
  }
  const names = split(v.ministries)
  if (names.length !== 1) {
    shared.push({ gp, inr: v.inr, citation: withoutGp(v.citation), title: v.title, ministries: names, drafts: linked, class: k })
    continue
  }
  const row = rowsByName.get(names[0]!)
  if (!row) fail(`${v.citation}: das Ministerium „${names[0]}" hat keinen Entwurf ab ${since}`)
  row.vorlagen++
  if (k === 1 || k === 2) row.says++
  else if (k === 3) row.mentions++
  else if (k === 4) row.nothing++
}
shared.sort((a, b) => a.inr - b.inr)

/* Ordered by name, never by a result. */
const ministryRows = [...rowsByName.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'))

// --- the laws one by one --------------------------------------------------------

/* `parliamentTimeOf` and `moversOf` assert their own sums, and the file's
 * classes were held to the totals above, so the time figure's whole is
 * `laws.none` by construction. Left to hold: the movers' figure keeps every
 * law that came by a motion, of members, of a committee or of the
 * Bundesrat, none lost between the routes. */
const parliamentTime = parliamentTimeOf(lawsDetail.laws)
const movers = moversOf(lawsDetail.laws)
const byMotion = lawsDetail.laws.filter((l) => l.route === 'antrag' || l.route === 'ausschussantrag' || l.route === 'bundesratsantrag').length
const inMovers = movers.antragLaws + movers.ausschussantrag.length + movers.bundesratsantrag.length
if (inMovers !== byMotion) fail(`Anträge nach Klubs: ${inMovers} Gesetze in der Zählung, ${byMotion} aus einem Antrag in ${lawsDetailFile}`)

// --- the record -----------------------------------------------------------------

const record: BedingungenRecord = {
  gp,
  countedOn,
  frist: {
    drafts: drafts.length,
    weeks: weeksOf(drafts, `GP ${gp}`),
    byDay: countByDay(known),
    medianDays,
    minDays: known[0]!,
    maxDays: known[known.length - 1]!,
    unknown: drafts.length - known.length,
    startFromRis: withRis.length,
    startFromParliament: fromParliament.map((d) => ({ citation: d.citation, inr: d.inr })),
    startCompared,
    endDiffers,
    byArrival: { weeks: binWeeks(knownByArrival), medianDays: median(knownByArrival, `GP ${gp}, ab Einlangen`) },
  },
  early: {
    withVorlage,
    early: earlyItems.length,
    withoutVorlage: drafts.length - withVorlage,
    items: earlyItems,
  },
  accounts: {
    readOn: classes.readOn,
    vorlagen: linkedVorlagen.length,
    fromEarlierPeriod: linkedVorlagen.filter((v) => !split(v.draftGps).includes(gp)).length,
    withoutDraft: vorlagen.length - linkedVorlagen.length,
    classes: classCounts,
    singleWithoutNaming: linkedVorlagen.filter((v) => {
      const c = classOf.get(v.citation)!
      return c.class === 2 && c.begutachtungNamed === false
    }).length,
    beforeStatements,
    reading: classes.reading,
    examples,
  },
  laws: {
    readOn: laws.listsReadOn,
    total: laws.total,
    consulted: laws.consulted,
    none: laws.none,
    committee: laws.committee,
    exempt: laws.exempt,
    unknown: laws.unknown,
  },
  sinceCut: {
    since,
    drafts: cut.length,
    earlier: drafts.length - cut.length,
    weeks: cutWeeks,
    medianDays: median(daysOf(cut), `ab ${since}`),
    byArrival: {
      regelfall: binWeeks(cutByArrival)[6]!,
      under14: cutByArrival.filter((n) => n < 14).length,
      upTo14: cutByArrival.filter((n) => n <= 14).length,
      under28: cutByArrival.filter((n) => n < 28).length,
    },
  },
  ministries: {
    since,
    rows: ministryRows,
    shared,
    leftOut,
  },
}

/* The laws one by one in a file of their own (06.12.2026): only `/zahlen`
 * reads them, and the record above is imported by a Regierungsvorlage's
 * page too. One day for both: `laws.readOn`. */
const gesetze: BedingungenGesetzeRecord = { gp, readOn: laws.listsReadOn, parliamentTime, movers }

await writeFile(OUT, `${JSON.stringify(record, null, 1)}\n`)
await writeFile(OUT_GESETZE, `${JSON.stringify(gesetze, null, 1)}\n`)
console.log(`${OUT}: GP ${gp}, gezählt am ${record.countedOn}, ${drafts.length} Entwürfe, ${linkedVorlagen.length} Regierungsvorlagen mit Entwurf, ${ministryRows.length} Ministerien ab ${since}`)
