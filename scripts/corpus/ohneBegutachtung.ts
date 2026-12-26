#!/usr/bin/env node
/**
 * The laws of one period without a Begutachtung, through the PRODUCTION
 * classification (`server/utils/ris/skippedLaws.ts`) — and every row it would show, printed in full, because the list
 * is validated by reading it.
 *
 * Usage:   pnpm corpus:ohne-begutachtung -- XXVIII [cacheDir] [memoJson]
 *
 * Reads what the endpoint reads, from the sources directly: the BGBl Teil-I
 * Jahrgänge of the period (RIS, through `bgblRecordOf`), list 81 of the
 * period and of the one before, list 101's Vorlagen and Anträge, and the
 * detail record of every Ministerialentwurf of both periods for the
 * Vorlagen its stage record links (`findRvLinks` — the station map's own
 * reading, `stationMap.chainOf`). ≈ 500 detail calls for GP XXVIII, four at
 * a time, raw JSON cached in `cacheDir` (default `.cache/ohne-begutachtung/`).
 *
 * Every `none` is then refined twice, as the endpoint does it: the carrying
 * item's committee (`refineByCommittee`), then its own texts
 * (`refineByMention`, one document at a time, cached under `docs/`). The
 * mention check runs here since 28.11.2026, when the script counted two laws
 * „ohne Begutachtung" more than the site lists.
 *
 * The header dates are the days the inputs were read (the files' mtimes in
 * the cache, which never expires), not the day of the run.
 *
 * Besides the printout it writes `<cacheDir>/<GP>-totals.json` (28.11.2026):
 * the five counts of the classification with both read dates, `{ gp,
 * listsReadOn, bgblReadOn, total, consulted, none, committee, exempt,
 * unknown }` — every `consulted` route in one count, every `unknown` reason
 * in another. `bedingungenRecord.ts` reads it into `shared/data/bedingungen.json`,
 * so the page's figure is the one this script printed, not a copy by hand.
 *
 * And `<cacheDir>/<GP>-laws.json` (05.12.2026): every classified law with
 * its carrying item and route as the classification decides them, its
 * class, the item's Einlangen, the Nationalrat's Beschluss from RIS and from
 * Parliament's record of the item (`findHouseDecisionDate`), and for an
 * Antrag the movers' Klubs (`moverClubsOf`). That reads the detail record
 * of every carrying item, four at a time, cached like the others; one that
 * cannot be read stops the run before the file is written. The
 * record reads it for the two figures `scripts/lib/lawFigures.ts` defines,
 * and this script prints them row by row, with every day the two sources
 * disagree on.
 *
 * MEASURED for GP XXVII on 12.11.2026: 320 of 923 laws „ohne Begutachtung",
 * 8 more with an Ausschussbegutachtung. Laws from an Ausschussantrag were not
 * classified yet, so a new run finds more. GP XXVIII stands in
 * `shared/data/bedingungen.json`.
 *
 * ONE DIFFERENCE FROM THE ENDPOINT, on purpose: the chain's Kundmachung of a
 * Vorlage (the `bgbl` signal) needs the Vorlage's own record and RIS, i.e.
 * the whole station map; the script reads the Vorlage links only and the
 * Antrag route's Kundmachung from the table. The endpoint can therefore find
 * MORE laws consulted, never fewer — the script's `none` count is an upper
 * bound of the list's. One exception since 10.12.2026: for an Antrag, a
 * draft whose chain reached another Kundmachung is no candidate by title
 * (`wentElsewhere`), and the script knows a draft's Kundmachung from RIS
 * only, through its last Vorlage in the years it loaded. Where the endpoint
 * reads one more (Parliament's link, a successor Antrag), it can release a
 * law the script keeps; on 13.12.2026 the two readings moved no law.
 *
 * Then the comparison with the memo's corpus (`begutachtungSkipped.ts`,
 * `<GP>-skipped.json`, read-only): per BGBl number, every disagreement on
 * consulted / exempt / skipped for laws both know, and the laws only one of
 * them knows.
 */
import { readFile, mkdir, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import type { CommitteeConsultation, DraftSummary } from '../../shared/types'
import { ANTRAG_PARTIAL, ANTRAG_PATHS } from '../../shared/utils/antragPathTable'
import { ANTRAG_WORDING } from '../../shared/utils/antragWording'
import { previousGp } from '../../shared/utils/gp'
import { todayIso } from '../../shared/utils/format'
import { findHouseDecisionDate, findRvLinks, mapDocuments, parseStages, readCommitteeConsultation, type RawDocumentGroup, type RawPhase, type RawStage } from '../../server/utils/parliament/detailJson'
import { stripHtmlToText } from '../../server/utils/parliament/htmlText'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { DOKTYP_COLUMN, foreignDoktype, mapAntragRow, mapVorlageRow } from '../../server/utils/parliament/list101'
import { bundesratVariantOf, moverClubsOf, parentConsulted, relatedItemsOf, type VorlageContent } from '../../server/utils/parliament/vorlageDetailAssembly'
import { bgblIKey, classifySkippedLaws, isLawOfPeriod, mentionDocuments, mentionsBegutachtung, refineByCommittee, refineByMention, yearsOfPeriod, type AusschussantragItem, type BundesratsantragItem, type ClassifiedLaw, type ParliamentItem } from '../../server/utils/ris/skippedLaws'
import { PARLIAMENT, getJson, getParliamentHtml } from '../lib/http'
import { cachedJson, cachedText } from '../lib/diskCache'
import { fetchBgblRecords } from '../lib/corpus'
import { pool } from '../lib/async'
import type { SkippedRow } from '../lib/skippedReport'
import { moversOf, parliamentTimeOf, type LawDetail, type LawsFile } from '../lib/lawFigures'
import type { BgblRecord } from '../../server/utils/ris/bgblJoin'
import type { LawItemRoute } from '../../shared/utils/bedingungenGesetze'

const SCRIPT = 'corpus/ohneBegutachtung'
const CONCURRENCY = 4

const gp = process.argv[2] ?? 'XXVIII'
if (!/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:ohne-begutachtung -- <GP, e.g. XXVIII> [cacheDir] [memoJson]')
  process.exit(1)
}
const cacheDir = process.argv[3] ?? join('.cache', 'ohne-begutachtung')
const memoFile = process.argv[4] ?? join('.cache', 'begutachtung-skipped', `${gp}-skipped.json`)
const prev = previousGp(gp)

interface ListAnswer {
  rows?: unknown[][]
}

const http = { script: SCRIPT, attempts: 3, backoffMs: (n: number) => 1000 * n, timeoutMs: 60_000 }

function filterList(listId: number, body: unknown): Promise<ListAnswer> {
  return getJson<ListAnswer>(`${PARLIAMENT}/Filter/api/filter/data/${listId}?js=eval&showAll=true`, { ...http, method: 'POST', body })
}

const say = (line = '') => console.log(line)

// ---------------------------------------------------------------------------
// 1. The inputs, as the endpoint gathers them
// ---------------------------------------------------------------------------

const years = yearsOfPeriod(gp, todayIso())
if (!years) {
  console.error(`GP ${gp}: der Kalender (GP_STARTS) kennt die Periode nicht.`)
  process.exit(1)
}
await mkdir(join(cacheDir, gp), { recursive: true })
await mkdir(join(cacheDir, 'docs'), { recursive: true })
if (prev) await mkdir(join(cacheDir, prev), { recursive: true })

// `-v2` since 14.11.2026: the records carry `ausschussberichte`, which the
// files cached before did not — a stale file would class every law from a
// committee's motion as `no-item`. One year at a time: RIS is read paced.
const records: Awaited<ReturnType<typeof fetchBgblRecords>> = []
for (const y of years) records.push(...(await cachedJson(join(cacheDir, `bgbl-${y}-v2.json`), () => fetchBgblRecords(SCRIPT, `${y}-01-01`, `${y}-12-31`))))

const list81 = async (period: string): Promise<DraftSummary[]> =>
  ((await cachedJson(join(cacheDir, period, 'list81.json'), () => filterList(81, { GP_CODE: [period] }))).rows ?? []).map(mapDraftRow)
const drafts = await list81(gp)
const draftsBefore = prev ? await list81(prev) : []

const toItem = (map: typeof mapVorlageRow) => (row: unknown[]): ParliamentItem => {
  const v = map(row)
  return { inr: v.inr, citation: v.citation, title: v.title, date: v.date }
}
const vorlagen = ((await cachedJson(join(cacheDir, gp, 'list101-rv.json'), () => filterList(101, { GP_CODE: [gp], ITYP: ['I'], VHG: ['RV'] }))).rows ?? []).map(toItem(mapVorlageRow))
const antragRows = (await cachedJson(join(cacheDir, gp, 'list101-a.json'), () => filterList(101, { GP_CODE: [gp], ITYP: ['A'], ART: ['A'] }))).rows ?? []
if (antragRows.some((r) => r[5] !== 'A')) throw new Error('Liste 101: der ART-Filter hat nicht gegriffen')
const antraege = antragRows.map(toItem(mapAntragRow))

// The committee motions (`BUA`) the period's laws carry, with their „Bezug
// zu" — the endpoint's reading (`skippedLawsService.ausschussantraegeOf`).
const buaRows = (await cachedJson(join(cacheDir, gp, 'list101-bua.json'), () => filterList(101, { GP_CODE: [gp], ITYP: ['I'], DOKTYP: ['BUA'] }))).rows ?? []
if (buaRows.some((r) => r[DOKTYP_COLUMN] !== 'BUA')) throw new Error('Liste 101: der DOKTYP-Filter hat nicht gegriffen')
const namedAb = new Set(records.filter((r) => isLawOfPeriod(r, gp) && !r.regierungsvorlagen.length && !r.initiativantraege.length).flatMap((r) => r.ausschussberichte))
const ausschussantraege: AusschussantragItem[] = await pool(buaRows.map(toItem(mapVorlageRow)).filter((b) => namedAb.has(b.inr)), CONCURRENCY, async (b) => {
  try {
    const detail = await cachedJson<{ content?: VorlageContent }>(
      join(cacheDir, gp, `I-${b.inr}.json`),
      () => getJson(`${PARLIAMENT}/gegenstand/${gp}/I/${b.inr}?json=True`, http),
    )
    const related = []
    for (const { gp: g, ityp, inr } of relatedItemsOf(detail.content?.reference)) {
      if (ityp !== 'I' && ityp !== 'A') {
        related.push({ gp: g, ityp, inr })
        continue
      }
      const parent = await cachedJson<{ content?: VorlageContent }>(
        join(cacheDir, g, `${ityp}-${inr}.json`),
        () => getJson(`${PARLIAMENT}/gegenstand/${g}/${ityp}/${inr}?json=True`, http),
      ).catch(() => null)
      related.push(parent ? { gp: g, ityp, inr, consulted: parentConsulted(parent.content ?? {}) } : { gp: g, ityp, inr })
    }
    return { ...b, related }
  } catch {
    return { ...b, related: undefined }
  }
})

// The chains' Vorlage links, read like `stationMap.chainOf` reads them.
const meOf = [...drafts.map((d) => ({ gp, inr: d.inr })), ...draftsBefore.map((d) => ({ gp: prev!, inr: d.inr }))]
const unique = [...new Map(meOf.map((m) => [`${m.gp}/${m.inr}`, m])).values()]
console.error(`Lade ${unique.length} Ministerialentwurf-Details (${CONCURRENCY} parallel) …`)
let unread = 0
const chains = await pool(unique, CONCURRENCY, async (me) => {
  try {
    const detail = await cachedJson<{ content?: { stages?: RawStage[] } }>(
      join(cacheDir, me.gp, `ME-${me.inr}.json`),
      () => getJson(`${PARLIAMENT}/gegenstand/${me.gp}/ME/${me.inr}?json=True`, http),
    )
    return { rvLinks: findRvLinks(parseStages(detail.content?.stages)).map((l) => ({ gp: l.gp, inr: l.inr })) }
  } catch {
    unread++
    return { rvLinks: [] }
  }
})

// ---------------------------------------------------------------------------
// 2. The production classification
// ---------------------------------------------------------------------------

// The period's own drafts by number, for the title check (`wentElsewhere`,
// 10.12.2026), each with the Kundmachung of the last Vorlage its record
// links, in whichever period: the Vorlage the station map follows
// (`stationMap.chainOf`, `rvLinks.at(-1)`), looked up in RIS, which keys a
// law by its Vorlage (`bgblVorlage.ts`). What the map reads besides (the
// Vorlage's own link, a successor Antrag, a year this run did not load) is
// the difference the header names.
const lawOfVorlage = new Map(records.flatMap((r) => r.regierungsvorlagen.map((inr) => [`${r.gp}/${inr}`, r.nummer] as const)))
const draftChains = Object.fromEntries(unique.flatMap((m, i) => {
  if (m.gp !== gp) return []
  const rvLinks = chains[i]!.rvLinks
  const last = rvLinks.at(-1)
  return [[m.inr, { rvLinks, bgblNumber: last ? lawOfVorlage.get(`${last.gp}/${last.inr}`) ?? null : null }]]
}))
const firstPass = classifySkippedLaws({ gp, records, chains, motionPaths: ANTRAG_PATHS, antragPartial: ANTRAG_PARTIAL, vorlagen, antraege, drafts, draftChains, antragWording: ANTRAG_WORDING, ausschussantraege })

// The committee check (10.11.2026): every `none` against its carrying item's
// Verlauf, as the endpoint does it (`refineByCommittee`).
const candidates = firstPass.flatMap((l) => (l.class.kind === 'none' ? [l.class.item] : []))
console.error(`Lade ${candidates.length} Detaildatensätze der tragenden Gegenstände …`)
const consultations = new Map<string, CommitteeConsultation | null | undefined>()
type CarryingDetail = { content?: { phase?: RawPhase[]; documents?: RawDocumentGroup[] | null } }
const carryingDetail = (item: (typeof candidates)[number]) => {
  const ityp = item.kind === 'antrag' ? 'A' : 'I'
  return cachedJson<CarryingDetail>(
    join(cacheDir, gp, `${ityp}-${item.inr}.json`),
    () => getJson(`${PARLIAMENT}/gegenstand/${gp}/${ityp}/${item.inr}?json=True`, http),
  )
}
await pool(candidates, CONCURRENCY, async (item) => {
  try {
    consultations.set(`${item.kind}-${item.inr}`, readCommitteeConsultation((await carryingDetail(item)).content?.phase))
  } catch {
    consultations.set(`${item.kind}-${item.inr}`, undefined)
  }
})

// The mention check (28.11.2026): the item's own texts, as the endpoint
// reads them (`refineByMention`). Without it the script counted two laws
// more than the site lists (157/2024 and 93/2025 mention a Begutachtung).
// One request at a time: these are documents, not API records, and every
// one is cached on disk. A record or text that cannot be read leaves the
// check unrun (`undefined`), as on the endpoint.
const sha1 = (s: string) => createHash('sha1').update(s).digest('hex')
console.error(`Lese die Texte von ${candidates.length} tragenden Gegenständen (Erwähnung einer Begutachtung) …`)
const mentions = new Map<string, boolean | undefined>()
for (const item of candidates) {
  let mention: boolean | undefined
  try {
    const urls = mentionDocuments(mapDocuments((await carryingDetail(item)).content?.documents))
    mention = false
    for (const url of urls) {
      const text = await cachedText(join(cacheDir, 'docs', `${sha1(url)}.html`), () => getParliamentHtml(url, http))
      if (mentionsBegutachtung(stripHtmlToText(text))) mention = true
    }
  } catch {
    mention = undefined
  }
  mentions.set(`${item.kind}-${item.inr}`, mention)
}
const classified = refineByMention(
  refineByCommittee(firstPass, (item) => consultations.get(`${item.kind}-${item.inr}`)),
  (item) => mentions.get(`${item.kind}-${item.inr}`),
)

const label = (c: ClassifiedLaw['class']): string =>
  c.kind === 'consulted' ? `consulted (${c.via})` : c.kind === 'unknown' ? `unknown (${c.reason})` : c.kind

const totals = new Map<string, number>()
for (const c of classified) totals.set(label(c.class), (totals.get(label(c.class)) ?? 0) + 1)

// The days the inputs were read, not today: the disk cache never expires,
// and a rerun would otherwise date old lists with its own day (28.11.2026).
const readOn = async (file: string) => todayIso((await stat(file)).mtime)
const listsReadOn = await readOn(join(cacheDir, gp, 'list81.json'))
const bgblReadOn = await readOn(join(cacheDir, `bgbl-${years[years.length - 1]}-v2.json`))
const kindCount = (kind: ClassifiedLaw['class']['kind']) => classified.filter((c) => c.class.kind === kind).length
const lawTotals = {
  gp,
  listsReadOn,
  bgblReadOn,
  total: classified.length,
  consulted: kindCount('consulted'),
  none: kindCount('none'),
  committee: kindCount('committee'),
  exempt: kindCount('exempt'),
  unknown: kindCount('unknown'),
}
if (lawTotals.consulted + lawTotals.none + lawTotals.committee + lawTotals.exempt + lawTotals.unknown !== lawTotals.total) {
  throw new Error(`GP ${gp}: die Klassen ergeben nicht die ${lawTotals.total} Gesetze – eine neue Klasse braucht einen Platz in ${gp}-totals.json`)
}
await writeFile(join(cacheDir, `${gp}-totals.json`), `${JSON.stringify(lawTotals, null, 1)}\n`)
say(`GP ${gp} — Bundesgesetze laut RIS (Jahrgänge ${years.join(', ')}), Parlamentslisten gelesen ${listsReadOn}, Bundesgesetzblatt (RIS) gelesen ${bgblReadOn}`)
say(`  Eingaben: ${records.length} BGBl-Datensätze, ${drafts.length} + ${draftsBefore.length} Ministerialentwürfe (${gp}${prev ? ` + ${prev}` : ''}, ${unread} nicht lesbar), ${vorlagen.length} Regierungsvorlagen, ${antraege.length} Anträge, ${buaRows.length} Ausschussanträge (${ausschussantraege.length} von einem Gesetz getragen, ${ausschussantraege.filter((a) => a.related === undefined).length} nicht lesbar)`)
const typs = new Map<string, number>()
for (const r of records) if (r.teil === 'Teil1' && r.gp === gp) typs.set(r.typ ?? '(ohne Typ)', (typs.get(r.typ ?? '(ohne Typ)') ?? 0) + 1)
say(`  Teil I der Periode nach Typ: ${[...typs].map(([t, n]) => `${t} ${n}`).join(' · ')} — gezählt wird nur „Bundesgesetz"`)
say()
say(`Klassen (${classified.length} Gesetze):`)
for (const [k, n] of [...totals].sort((a, b) => b[1] - a[1])) say(`  ${String(n).padStart(4)}  ${k}`)

const none = classified.filter((c) => c.class.kind === 'none')
say()
say(`--- Alle ${none.length} Zeilen „ohne Begutachtung" ---`)
for (const { record, class: c } of none) {
  if (c.kind !== 'none') continue
  say(`  ${record.nummer.padEnd(20)} ${record.datum}  ${c.item.citation.padEnd(10)} ${c.title}`)
}
const committee = classified.filter((c) => c.class.kind === 'committee')
say()
say(`--- Ausschussbegutachtung, kein Ministerialentwurf (${committee.length}) ---`)
for (const { record, class: c } of committee) {
  if (c.kind !== 'committee') continue
  say(`  ${record.nummer.padEnd(20)} ${record.datum}  ${c.item.citation.padEnd(10)} ${(c.consultation.date ?? '').padEnd(10)} ${String(c.consultation.invited).padStart(3)} Stellen  ${c.title}`)
}
const exempt = classified.filter((c) => c.class.kind === 'exempt')
say()
say(`--- Ausgenommen (${exempt.length}) ---`)
for (const { record, class: c } of exempt) if (c.kind === 'exempt') say(`  ${record.nummer.padEnd(20)} ${c.reason}`)
const unknown = classified.filter((c) => c.class.kind === 'unknown')
say()
say(`--- Unbekannt, sagt nichts (${unknown.length}) ---`)
for (const { record, class: c } of unknown) {
  const items = [...record.regierungsvorlagen.map((n) => `${n} d.B.`), ...record.initiativantraege.map((n) => `${n}/A`)].join(', ') || '—'
  say(`  ${record.nummer.padEnd(20)} ${label(c).padEnd(26)} ${items.padEnd(14)} ${record.kurztitel ?? ''}`)
}

// Laws from a committee's motion (14.11.2026): every one, read by hand.
const noItemBefore = classified.filter((c) => !c.record.regierungsvorlagen.length && !c.record.initiativantraege.length && c.class.kind !== 'consulted' && c.class.kind !== 'exempt').length
const noItemAfter = classified.filter((c) => c.class.kind === 'unknown' && c.class.reason === 'no-item').length
const buaByInr = new Map(ausschussantraege.map((a) => [a.inr, a]))
const buaLaws = classified.filter((c) => !c.record.regierungsvorlagen.length && !c.record.initiativantraege.length && c.record.ausschussberichte.some((n) => buaByInr.has(n)))
say()
say(`--- Gesetze aus Ausschussanträgen (${buaLaws.length}) — no-item vorher ${noItemBefore}, nachher ${noItemAfter}; Bezug * = Entwurf oder Ausschussbegutachtung im eigenen Datensatz, ? = nicht lesbar ---`)
const buaTotals = new Map<string, number>()
for (const c of buaLaws) buaTotals.set(label(c.class), (buaTotals.get(label(c.class)) ?? 0) + 1)
for (const [k, n] of [...buaTotals].sort((a, b) => b[1] - a[1])) say(`  ${String(n).padStart(4)}  ${k}`)
for (const { record, class: c } of buaLaws) {
  const bua = record.ausschussberichte.map((n) => buaByInr.get(n)).find(Boolean)!
  const related = bua.related === undefined
    ? '(Bezug unlesbar)'
    : bua.related.map((r) => `${r.ityp} ${r.inr}${r.gp !== gp ? ` ${r.gp}` : ''}${r.consulted ? '*' : r.consulted === undefined && (r.ityp === 'I' || r.ityp === 'A') ? '?' : ''}`).join(', ') || '(kein Bezug)'
  say(`  ${record.nummer.padEnd(20)} ${bua.citation.padEnd(10)} ${label(c).padEnd(28)} Bezug: ${related.padEnd(18)} ${bua.title}`)
}

// ---------------------------------------------------------------------------
// 3. Law by law: the route, the days and the movers (05.12.2026)
// ---------------------------------------------------------------------------

/* Every law's carrying item, decided as `classifyOne` decides it: the
 * first of the record's Vorlagen, then Anträge; a d.B. number list 101
 * holds as no Vorlage but as a motion of the Bundesrat is one; a record
 * without either is carried by the committee's motion its Ausschussbericht
 * names (`ausschussantragOf`), else by none. For a `none` or `committee`
 * the classification names the item itself, and the two are held equal
 * below. The Bundesrat's motions are read only where a number is no
 * Vorlage: the classification above does not read them (the endpoint
 * does), and a law keyed by such a number stays `unknown` there. Such a
 * motion keeps who moved it, the Bundesrat (`GABR`) or a third of its
 * members (`GABR13`), as the endpoint's does (06.12.2026): the row of
 * `/zahlen` names the law by it. */
const vorlageByInr = new Map(vorlagen.map((v) => [v.inr, v]))
const antragByInr = new Map(antraege.map((a) => [a.inr, a]))
/* The pending read, not its result: four workers of the pool may ask at once, and the list is read once. */
let gabrByInr: Promise<Map<number, BundesratsantragItem>> | null = null
function bundesratsantraege(): Promise<Map<number, BundesratsantragItem>> {
  return (gabrByInr ??= (async () => {
    const rows = (await cachedJson(join(cacheDir, gp, 'list101-gabr.json'), () => filterList(101, { GP_CODE: [gp], ITYP: ['I'], DOKTYP: ['GABR', 'GABR13'] }))).rows ?? []
    const foreign = foreignDoktype(rows, ['GABR', 'GABR13'])
    if (foreign) throw new Error(`Liste 101: der DOKTYP-Filter hat nicht gegriffen (${foreign})`)
    return new Map(rows.map((row): [number, BundesratsantragItem] => {
      const item = toItem(mapVorlageRow)(row)
      const variant = bundesratVariantOf(row[DOKTYP_COLUMN] as string)
      if (!variant) throw new Error(`Liste 101: ${item.citation} ist kein Antrag des Bundesrates`)
      return [item.inr, { ...item, variant }]
    }))
  })())
}

type Carrying = Pick<LawDetail, 'route' | 'item' | 'arrivedOn'>
const carrying = (route: LawItemRoute, ityp: 'I' | 'A', i: ParliamentItem & { variant?: BundesratsantragItem['variant'] }): Carrying => ({
  route,
  item: { citation: i.citation, inr: i.inr, ityp, title: i.title, ...(i.variant ? { variant: i.variant } : {}) },
  arrivedOn: i.date || null,
})
async function carryingOf(r: BgblRecord): Promise<Carrying> {
  const rv = r.regierungsvorlagen[0]
  if (rv !== undefined) {
    const v = vorlageByInr.get(rv)
    if (v) return carrying('rv', 'I', v)
    const m = (await bundesratsantraege()).get(rv)
    if (m) return carrying('bundesratsantrag', 'I', m)
    throw new Error(`${r.nummer}: ${rv} d.B. ist weder Regierungsvorlage noch Antrag des Bundesrates in Liste 101 – nachlesen`)
  }
  const a = r.initiativantraege[0]
  if (a !== undefined) {
    const own = antragByInr.get(a)
    // An Antrag the list does not hold: the route is plain, its Einlangen is not.
    return own ? carrying('antrag', 'A', own) : { route: 'antrag', item: { citation: `${a}/A`, inr: a, ityp: 'A', title: '' }, arrivedOn: null }
  }
  const bua = r.ausschussberichte.map((n) => buaByInr.get(n)).find(Boolean)
  if (bua) return carrying('ausschussantrag', 'I', bua)
  return { route: 'none-item', item: null, arrivedOn: null }
}

console.error(`Lade die Detaildatensätze der tragenden Gegenstände aller ${classified.length} Gesetze (Beschluss, Klubs) …`)
type ItemDetail = { content?: VorlageContent }
const lawDetails: LawDetail[] = await pool(classified, CONCURRENCY, async ({ record, class: c }) => {
  const own = await carryingOf(record)
  if ((c.kind === 'none' || c.kind === 'committee') && (c.item.kind !== own.route || c.item.inr !== own.item?.inr || c.item.citation !== own.item.citation)) {
    throw new Error(`${record.nummer}: die Klassifikation nennt ${c.item.kind} ${c.item.citation}, der Weg hier ${own.route} ${own.item?.citation ?? '–'}`)
  }
  /* A record that cannot be read stops the run: the per-law file feeds a
   * dated record, and a law without its Beschluss or its Klubs would stand
   * there as a gap of the source when it is a failed read of ours. */
  let detail: ItemDetail | null = null
  if (own.item) {
    const { ityp, inr, citation } = own.item
    detail = await cachedJson<ItemDetail>(join(cacheDir, gp, `${ityp}-${inr}.json`), () => getJson(`${PARLIAMENT}/gegenstand/${gp}/${ityp}/${inr}?json=True`, http)).catch((e: unknown) => {
      throw new Error(`${record.nummer}: der Datensatz von ${citation} ist nicht lesbar (${e instanceof Error ? e.message : String(e)}) – Lauf abgebrochen, ${gp}-laws.json nicht geschrieben`, { cause: e })
    })
  }
  return {
    key: bgblIKey(record.nummer)!,
    nummer: record.nummer,
    kurztitel: record.kurztitel,
    titel: record.titel,
    datum: record.datum,
    ...own,
    class: c.kind === 'consulted' ? { kind: c.kind, via: c.via } : c.kind === 'exempt' || c.kind === 'unknown' ? { kind: c.kind, reason: c.reason } : { kind: c.kind },
    datumNationalrat: record.datumNationalrat,
    parlamentBeschluss: detail ? findHouseDecisionDate(detail.content?.phase) : null,
    ...(own.route === 'antrag' ? { moverClubs: detail ? moverClubsOf(detail.content?.names, detail.content?.vote) : null } : {}),
  }
})
const lawsFile: LawsFile = { gp, listsReadOn, bgblReadOn, laws: lawDetails }
await writeFile(join(cacheDir, `${gp}-laws.json`), `${JSON.stringify(lawsFile, null, 1)}\n`)

const routeTotals = new Map<string, Map<string, number>>()
for (const l of lawDetails) {
  const byClass = routeTotals.get(l.route) ?? new Map<string, number>()
  const k = l.class.kind === 'unknown' ? `unknown (${l.class.reason})` : l.class.kind
  byClass.set(k, (byClass.get(k) ?? 0) + 1)
  routeTotals.set(l.route, byClass)
}
say()
say(`--- Gesetze nach Weg ins Parlament (${lawDetails.length}; ${join(cacheDir, `${gp}-laws.json`)}) ---`)
for (const [route, byClass] of routeTotals) {
  say(`  ${route.padEnd(18)} ${String([...byClass.values()].reduce((a, b) => a + b, 0)).padStart(4)}   ${[...byClass].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ')}`)
}

// The Beschluss in both sources, for every law: each disagreement by hand.
const bothDays = lawDetails.filter((l) => l.datumNationalrat && l.parlamentBeschluss)
const differ = bothDays.filter((l) => l.datumNationalrat !== l.parlamentBeschluss)
say()
say(`--- Beschluss im Nationalrat: RIS gegen Parlament (beide ${bothDays.length}, nur RIS ${lawDetails.filter((l) => l.datumNationalrat && !l.parlamentBeschluss).length}, nur Parlament ${lawDetails.filter((l) => !l.datumNationalrat && l.parlamentBeschluss).length}, keiner ${lawDetails.filter((l) => !l.datumNationalrat && !l.parlamentBeschluss).length}; verschieden ${differ.length}) ---`)
for (const l of differ) say(`  ${l.nummer.padEnd(20)} ${(l.item?.citation ?? '—').padEnd(10)} RIS ${l.datumNationalrat}  Parlament ${l.parlamentBeschluss}  ${l.class.kind}`)
for (const l of lawDetails.filter((x) => x.item && !x.datumNationalrat && !x.parlamentBeschluss)) say(`  ${l.nummer.padEnd(20)} ${l.item!.citation.padEnd(10)} kein Beschlussdatum  ${l.class.kind}`)

// Figure 1: the time in Parliament of the laws „ohne Begutachtung".
const time = parliamentTimeOf(lawDetails)
say()
say(`--- Zeit im Parlament, Gesetze ohne Begutachtung (${time.laws}: ${time.rows.length} mit beiden Tagen, ${time.unread.length} ohne) — Einlangen → Beschluss NR ---`)
for (const t of time.rows) say(`  ${t.nummer.padEnd(20)} ${t.citation.padEnd(10)} ${t.arrivedOn} → ${t.decidedOn} ${t.decidedFrom === 'ris' ? '(RIS)' : '(Parl)'} ${String(t.days).padStart(4)} Tage  ${t.title}`)
for (const u of time.unread) say(`  ${u.nummer.padEnd(20)} ${u.citation.padEnd(10)} NICHT GEZÄHLT: ${u.reason} (Einlangen ${u.arrivedOn ?? '–'}, RIS ${u.ris ?? '–'}, Parlament ${u.parlament ?? '–'})  ${u.title}`)
say(`  Spalten, ganze Wochen: ${time.weeks.map((n, w) => `${w}:${n}`).join(' ')}`)
say(`  Median ${time.medianDays} Tage, kürzeste ${time.minDays}, längste ${time.maxDays}; 0 Tage: ${time.rows.filter((t) => t.days === 0).length}`)

// Figure 2: the Antrag laws by the Klubs that moved them.
const movers = moversOf(lawDetails)
const classLine = (laws: readonly { kind: string; reason?: string }[]) => {
  const n = new Map<string, number>()
  for (const l of laws) n.set(l.kind, (n.get(l.kind) ?? 0) + 1)
  return [...n].map(([k, v]) => `${k} ${v}`).join(' · ')
}
say()
say(`--- Gesetze aus Anträgen nach Klubs der Antragsteller (${movers.antragLaws}; ${movers.groups.length} Gruppen, ${movers.unnamed.length} ohne nennbare Klubs) ---`)
for (const g of [...movers.groups, { klubs: ['(nicht nennbar)'], laws: movers.unnamed }, { klubs: ['(Ausschuss)'], laws: movers.ausschussantrag }, { klubs: ['(Bundesrat)'], laws: movers.bundesratsantrag }]) {
  say(`  ${g.klubs.join(', ')} — ${g.laws.length}${g.laws.length ? `: ${classLine(g.laws)}` : ''}`)
  for (const l of g.laws) say(`      ${l.nummer.padEnd(20)} ${l.citation.padEnd(10)} ${(l.kind + (l.reason ? ` (${l.reason})` : '')).padEnd(28)} ${l.title}`)
}
const order = lawDetails.filter((l) => l.route === 'antrag' && l.moverClubs && l.moverClubs.join(', ') !== [...l.moverClubs].sort((a, b) => a.localeCompare(b, 'de')).join(', '))
say(`  In anderer Reihenfolge verzeichnet als sortiert: ${order.length}`)

// ---------------------------------------------------------------------------
// 4. Against the memo's corpus
// ---------------------------------------------------------------------------

let memo: { rows: SkippedRow[] } | null = null
try {
  memo = JSON.parse(await readFile(memoFile, 'utf8'))
} catch {
  say()
  say(`(Kein Memo-Korpus unter ${memoFile} — Vergleich entfällt.)`)
}

if (memo) {
  const memoClass = (r: SkippedRow) => (r.consulted ? 'consulted' : r.exemptReason ? 'exempt' : 'skipped')
  const oursClass = (c: ClassifiedLaw['class']) =>
    c.kind === 'none' || c.kind === 'committee' ? 'skipped' : c.kind === 'unknown' ? `unknown/${c.reason}` : c.kind
  const memoBy = new Map(memo.rows.map((r) => [`I ${r.bgbl.replace(/^I\s+/, '')}`, r]))
  const oursBy = new Map(classified.map((c) => [bgblIKey(c.record.nummer)!, c]))

  const rows: string[] = []
  const kinds = new Map<string, number>()
  for (const [key, ours] of oursBy) {
    const m = memoBy.get(key)
    if (!m) continue
    const a = memoClass(m)
    const b = oursClass(ours.class)
    if (a === b) continue
    const kind = `memo ${a} → hier ${b}`
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1)
    rows.push(`  ${key.padEnd(12)} ${kind.padEnd(44)} ${m.citation.padEnd(10)} ${m.title}`)
  }
  const onlyOurs = [...oursBy.keys()].filter((k) => !memoBy.has(k))
  const onlyMemo = [...memoBy.keys()].filter((k) => !oursBy.has(k))

  say()
  say(`--- Vergleich mit ${memoFile} (${memo.rows.length} Gesetze, Stand des Memos) ---`)
  say(`  beide kennen: ${[...oursBy.keys()].filter((k) => memoBy.has(k)).length} · nur RIS: ${onlyOurs.length} · nur Memo: ${onlyMemo.length}`)
  for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1])) say(`  ${String(n).padStart(4)}  ${k}`)
  say()
  say('  Jede Abweichung:')
  for (const line of rows.sort()) say(line)
  say()
  say('  Nur in RIS (nicht im Memo-Korpus):')
  for (const k of onlyOurs) {
    const c = oursBy.get(k)!
    say(`  ${k.padEnd(12)} ${oursClass(c.class).padEnd(26)} ${c.record.datum}  ${c.record.kurztitel ?? ''}`)
  }
  say()
  say('  Nur im Memo (nicht als Bundesgesetz dieser Periode in RIS):')
  for (const k of onlyMemo) {
    const m = memoBy.get(k)!
    say(`  ${k.padEnd(12)} ${memoClass(m).padEnd(10)} ${m.citation.padEnd(10)} ${m.title}`)
  }
}
