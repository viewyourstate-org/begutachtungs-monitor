#!/usr/bin/env vite-node
/**
 * Finds the laws that were in Begutachtung as a Ministerialentwurf and then
 * arrived in the House as a selbständiger Antrag — by the GESETZESTEXT, not
 * by the title.
 *
 * Usage:   npx vite-node scripts/corpus/meAntragJoin.ts XXVIII [cacheDir]
 *          (assumes corpus/begutachtungSkipped.ts has run for the same GP —
 *           its `<GP>-skipped.json` is the input.)
 *
 * Result: `<cacheDir>/<GP>-me-antrag.json`. `corpus/begutachtungSkipped.ts`
 * reads the file when it is there and replaces its own title match with it.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS SCRIPT EXISTS
 *
 * A ressort can put a draft through Begutachtung and then have its own MPs
 * file it as an Initiativantrag instead of a Regierungsvorlage. The law WAS
 * in Begutachtung then. Whoever does not take that out counts too many laws
 * as „ohne Begutachtung" — Parliament's Rechts-, Legislativ- und
 * Wissenschaftlicher Dienst described the route in 2024 (Fachdossier
 * 31.10.2024: 19 of the 93 motions of one session;
 * `docs/research/begutachtung-uebersprungen.md` §4b).
 *
 * In the data this route does not exist. A Ministerialentwurf's `stages` do
 * carry a successor pointer, but measured over GP XXVIII all 96 pointers
 * present point at a Regierungsvorlage and not one at a motion. Nor does the
 * motion's own text name its draft (checked against four known pairs,
 * 16.09.2026).
 *
 * WHY NOT BY THE TITLE: measured over 91 pairs that demonstrably belong
 * together, a quarter falls below any usable threshold — „Einkommensteuer-
 * gesetz, Änderung" is worthless as a key, and over the large corpus the same
 * title produces false pairs by the hundred.
 *
 * WHAT INSTEAD: both sides publish a document „Gesetzestext". 5-word shingles
 * of it are compared, and by CONTAINMENT — the share of the shorter text that
 * sits inside the longer one. Not by Jaccard: a motion often lifts only a
 * piece out of a large draft, and Jaccard punishes the size ratio so hard
 * that a fully contained motion lands below every threshold (see the comment
 * at `containment`).
 *
 * The threshold is not guessed but calibrated: against pairs with a
 * documented link (draft → its own Regierungsvorlage), against ARTIFICIALLY
 * ASYMMETRIC pairs built from those, and against shifted false pairs. Where
 * no separating threshold is found, the script delivers no result.
 *
 * It reports in two steps: „belegt" (containment ≥ 0,55) carries the
 * correction, „schwach" is named as a range. The boundary is read off a gap
 * in the data, not chosen.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PARLIAMENT as BASE, getJson, getText } from '../lib/http'
import { cachedJson } from '../lib/diskCache'
import { pool } from '../lib/async'
import type { MeAntragHit, SkippedReport, SkippedRow } from '../lib/skippedReport'
import { FLOOR_SHARE, MIN_JUDGED_SHINGLES, SHARED_PASSAGE, SHINGLE, STRONG_SHARE, gesetzestextLink as linkOfGroups, lawTextShingles, longestSharedPassage, plainLawText as plainText, sharedShingles, type LawTextShingles } from '../../server/utils/lawtext/textMatch'
import { candidatesOf, carriedDrafts, type RouteDraft, type RouteMotion } from '../../server/utils/parliament/routeMatch'

const SCRIPT = 'corpus/meAntragJoin'
const CONCURRENCY = 4
/* No sampling (a mod sketch until 30.09.2026): Initiativanträge are short —
 * half the corpus is under 250 words — and at 1/4, 36 of 64 motions were
 * „zu kurz für ein Urteil", which turned the measurement into an
 * assumption. Every shingle is kept; the report says `sketchMod: 1`. */
/* Below this number of shingles (~64 words) nothing is judged; the report
 * says the text is too short instead: a dozen shingles are always
 * „enthalten" in some Gesetzestext or other. */
const MIN_SKETCH = MIN_JUDGED_SHINGLES

const gp = process.argv[2] ?? ''
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: npx vite-node scripts/corpus/meAntragJoin.ts <GP, e.g. XXVIII> [cacheDir]')
  process.exit(1)
}
const cacheDir = process.argv[3] ?? join('.cache', 'begutachtung-skipped')
await mkdir(join(cacheDir, gp, 'text'), { recursive: true })

/** Three attempts on 5xx and a dropped connection; a 4xx is the answer and is not retried. */
const RETRY = { script: SCRIPT, attempts: 3, backoffMs: (retry: number) => 500 * retry, timeoutMs: 20_000 } as const
function fetchJson<T>(url: string, body?: unknown): Promise<T> {
  return getJson<T>(url, { ...RETRY, ...(body === undefined ? {} : { method: 'POST' as const, body }) })
}
const fetchText = (url: string): Promise<string> => getText(url, RETRY)

// ---------------------------------------------------------------------------
// Text → shingles
// ---------------------------------------------------------------------------

/* The text, its shingles and the constants are the server's
 * (`server/utils/lawtext/textMatch.ts`, `lawTextShingles`), the frame of an
 * amendment cut first: two Novellen to one law share it and nothing else
 * (05.12.2026). The cached texts keep it; it is cut where they are
 * compared. `shingles` holds them after this period's formula filter
 * (below), the other two forms as read. */
type Doc = LawTextShingles

function jaccard(a: Doc | null | undefined, b: Doc | null | undefined): number {
  if (!a?.shingles.length || !b?.shingles.length) return 0
  const n = sharedShingles(a.shingles, b.shingles)
  return n / (a.shingles.length + b.shingles.length - n)
}

/* WHY NOT JACCARD — the mistake of 16.09.2026.
 *
 * An Initiativantrag often lifts a piece out of a large draft: 72/A has 570
 * words, the matching 6/ME has 11.934. Even where the motion sits fully
 * inside the draft, Jaccard can then reach at most 570/11.934 ≈ 4,8 % —
 * below any sensible threshold. That is exactly how 72/A failed despite an
 * identical title; the containment measure says 95 %.
 *
 * The calibration could not see it: true pairs were a draft against its OWN
 * Regierungsvorlage, and those are roughly the same length. So it was
 * calibrated on a population that lacks the decisive property. Hence the
 * artificially asymmetric pairs below as well.
 *
 * Containment is not symmetrically harmless: a very short text is quickly
 * „enthalten". MIN_SKETCH answers that. */
function containment(a: Doc | null | undefined, b: Doc | null | undefined): number {
  if (!a?.shingles.length || !b?.shingles.length) return 0
  return sharedShingles(a.shingles, b.shingles) / Math.min(a.shingles.length, b.shingles.length)
}

/* The longest passage both share, as the server reads it
 * (`longestSharedPassage`): `a` along, `b` looked up. */
function passageOf(a: Doc | null | undefined, b: Doc | null | undefined): number {
  return a && b ? longestSharedPassage(a.sequence, b.shinglesWithFormulae) : 0
}

// ---------------------------------------------------------------------------
// 1. Corpus
// ---------------------------------------------------------------------------

const skippedFile = join(cacheDir, `${gp}-skipped.json`)
let skippedData: SkippedReport
try { skippedData = JSON.parse(await readFile(skippedFile, 'utf8')) as SkippedReport } catch {
  console.error(`Fehlt: ${skippedFile}\nZuerst laufen lassen: npx vite-node scripts/corpus/begutachtungSkipped.ts ${gp}`)
  process.exit(1)
}
const antraege = skippedData.rows.filter((r) => !r.consulted && !r.exemptReason && r.ityp === 'A')

interface ListRows { rows?: unknown[][] }

const meList = await cachedJson<ListRows>(join(cacheDir, gp, 'list81.json'), () =>
  fetchJson(`${BASE}/Filter/api/filter/data/81?js=eval&showAll=true`, { GP_CODE: [gp] }))

console.error(`GP ${gp}: ${antraege.length} übersprungene Initiativanträge, ${(meList.rows ?? []).length} Ministerialentwürfe.`)

/** A Gegenstand's detail JSON; shares the cache with corpus/begutachtungSkipped.ts. */
interface Detail {
  content?: {
    title?: string
    einlangen?: string
    stages?: { text?: string }[]
    documents?: { title?: string; documents?: { type?: string; link?: string }[] }[]
  }
}
const detailOf = (ityp: string, inr: string): Promise<Detail> => cachedJson<Detail>(
  join(cacheDir, gp, `${ityp}-${inr}.json`),
  () => fetchJson(`${BASE}/gegenstand/${gp}/${ityp}/${inr}?json=True`),
)

/** The HTML version of the Gesetzestext (`gesetzestextLink` in `textMatch.ts`). */
function gesetzestextLink(detail: Detail): string | null {
  return linkOfGroups(detail?.content?.documents)
}

/* A record without a Gesetzestext yet gives an empty text, and that is not
 * kept (05.12.2026): Parliament adds the document later, and a kept empty
 * text would hide it for good. An empty file an older run left is read as
 * none. */
async function textOf(ityp: string, inr: string): Promise<string> {
  const file = join(cacheDir, gp, 'text', `${ityp}-${inr}.txt`)
  const kept = await readFile(file, 'utf8').catch(() => '')
  if (kept) return kept
  const link = gesetzestextLink(await detailOf(ityp, inr))
  if (!link) return ''
  const text = plainText(await fetchText(BASE + link))
  await writeFile(file, text)
  return text
}

async function docOf(ityp: string, inr: string): Promise<Doc | null> {
  const text = await textOf(ityp, inr)
  return text.length > 200 ? lawTextShingles(text) : null
}

// ---------------------------------------------------------------------------
// 2. Calibration against pairs whose truth is known
// ---------------------------------------------------------------------------

/* True pairs: a Ministerialentwurf and the Regierungsvorlage its own
 * successor pointer names. That is the same textual relation as the one we
 * are after (consulted draft → the version filed), only documented. */
interface MeRow {
  inr: string
  title: string
  start: string | null
  frist: string | null
  rv: string | null
  /** Every Vorlage of this GP the record names: 27/ME XXVIII names 129 and 134 d.B. None of them is a false pair. */
  rvs: string[]
  /** Any Regierungsvorlage at all, in this GP or a later one. */
  becameRv: boolean
}
const meInrs = (meList.rows ?? []).map((r) => String(r[2]))
console.error(`Lese ${meInrs.length} Ministerialentwurf-Details …`)
const mes: MeRow[] = await pool(meInrs, CONCURRENCY, async (inr) => {
  const c = (await detailOf('ME', inr))?.content ?? {}
  const stages = Array.isArray(c.stages) ? c.stages : []
  let frist: string | null = null
  for (const s of stages) {
    const m = /Ende der Begutachtungsfrist\s+(\d{2})\.(\d{2})\.(\d{4})/.exec(String(s.text ?? ''))
    if (m) frist = `${m[3]}-${m[2]}-${m[1]}`
  }
  /* The pointer names its own GP, and a carry-over points into the NEXT
   * one (XXVI/37/ME → XXVII/I/…). Read with this GP's prefix that asks for
   * a different Vorlage with the same number — or, as for GP XXVI on
   * 30.09.2026, for one that does not exist (404). Such a Vorlage is still a
   * Vorlage (`becameRv`), but it is no calibration pair: its text lives in
   * another period's corpus. */
  const links = stages.flatMap((s) => [...String(s.text ?? '').matchAll(/\/gegenstand\/([IVXLC]+)\/I\/(\d+)/g)])
  const rvs = [...new Set(links.filter((m) => m[1] === gp).map((m) => m[2]!))]
  return { inr, title: c.title ?? '', start: String(c.einlangen ?? '').slice(0, 10) || null, frist, rv: rvs[0] ?? null, rvs, becameRv: links.length > 0 }
})

const pairs = mes.filter((m): m is MeRow & { rv: string } => Boolean(m.rv))
console.error(`Lade Gesetzestexte: ${mes.length} Entwürfe, ${antraege.length} Anträge, ${pairs.length} Regierungsvorlagen …`)

const meDocs = new Map<string, Doc | null>()
await pool(mes, CONCURRENCY, async (m) => meDocs.set(m.inr, await docOf('ME', m.inr)))
const aDocs = new Map<string, Doc | null>()
await pool(antraege, CONCURRENCY, async (a) => aDocs.set(a.inr, await docOf('A', a.inr)))
const rvDocs = new Map<string, Doc | null>()
await pool(pairs, CONCURRENCY, async (m) => rvDocs.set(m.rv, await docOf('I', m.rv)))

/* Formulaic language out. Gesetzestexte share building blocks — „tritt mit
 * dem der Kundmachung folgenden Tag in Kraft", „in der Fassung des
 * Bundesgesetzes BGBl. I Nr." — and at a window five words wide those produce
 * a small but reliable overlap between any two texts whatsoever. The first
 * run (16.09.2026) pinned four different motions to the same draft on that
 * basis, all at 3 % coverage. So: discard every shingle that occurs in more
 * than DF_MAX of the documents — the usual IDF cut, here as a hard boundary
 * instead of a weight, because a threshold follows after it. */
const DF_MAX = 0.02
const allDocs = [...meDocs.values(), ...aDocs.values(), ...rvDocs.values()].filter((d): d is Doc => Boolean(d))
const df = new Map<number, number>()
for (const d of allDocs) for (const h of d.shinglesWithFormulae) df.set(h, (df.get(h) ?? 0) + 1)
const dfLimit = Math.max(2, Math.ceil(allDocs.length * DF_MAX))
const formulae = new Set([...df].filter(([, n]) => n > dfLimit).map(([h]) => h))
let dropped = 0
for (const d of allDocs) {
  d.shingles = d.shinglesWithFormulae.filter((h) => !formulae.has(h))
  dropped += d.shinglesWithFormulae.length - d.shingles.length
}
/* The formulae as the server reads them (04.12.2026): `meAntragTable.ts`
 * merges the periods' lists into `shared/data/law-text-formulae.json`, so the
 * live match (`routePathsService.ts`) filters what this run filtered. */
await writeFile(join(cacheDir, `${gp}-formulae.json`), JSON.stringify([...formulae].sort((a, b) => a - b)))
console.error(`Formelfilter: ${df.size} verschiedene Schindeln, ` +
  `${formulae.size} kommen in mehr als ${dfLimit} Dokumenten vor und fliegen raus ` +
  `(${dropped} Vorkommen).`)

const truth: number[] = []
/* How many documented pairs the server would call „belegt": the share
 * and a shared passage. Where reading the passage breaks, this falls. */
let truthStrong = 0
for (const m of pairs) {
  const s = containment(meDocs.get(m.inr), rvDocs.get(m.rv))
  if (s > 0) truth.push(s)
  if (s >= STRONG_SHARE && passageOf(meDocs.get(m.inr), rvDocs.get(m.rv)) >= SHARED_PASSAGE) truthStrong++
}

/* ARTIFICIALLY ASYMMETRIC TRUE PAIRS — the population missing at the first
 * attempt. A contiguous tenth is cut out of every Regierungsvorlage and held
 * against the matching draft: the same size ratio as „kurzer Antrag hebt ein
 * Stück aus großem Entwurf". Where the measure fails here, it is no good for
 * the actual purpose. */
const truthAsym: number[] = []
for (const m of pairs) {
  const text = await textOf('I', m.rv)
  const words = text.split(' ')
  if (words.length < 500) continue
  const cut = Math.max(200, Math.floor(words.length * 0.1))
  const start = Math.floor(words.length * 0.3)
  const piece = lawTextShingles(words.slice(start, start + cut).join(' '), formulae)
  if (piece.shingles.length < MIN_SKETCH) continue
  truthAsym.push(containment(meDocs.get(m.inr), piece))
}

/* False pairs: every draft against every Regierungsvorlage but its own
 * (05.12.2026). Until then each draft was held against the Vorlage seven
 * places on in Parliament's list, a sample of some 130 pairs — and the
 * list's order changes from one day to the next, so the sample did too:
 * on 04.12.2026 at night it paired 30/ME with 526 d.B., two Novellen
 * carrying out the same EU act (0,0848, issue #26), the next morning it did
 * not (0,0305). All pairs are some 15.000 for GP XXVIII, a few seconds; the
 * worst of them is a measurement, not a draw.
 *
 * A shifted pair is only presumed false. Where the two texts share one
 * passage of SHARED_PASSAGE words word for word, they share a provision, and
 * the pair is a partial true one: it leaves the population and is named
 * (04.12.2026). The case that forced it: 26/ME (Bildungsdirektionen) against
 * 129 d.B., the Informationsfreiheits-Anpassungsgesetz, which carries 26/ME's
 * Amtsverschwiegenheit provisions verbatim (327 of its 723 words, the longest
 * run 64). That pair scored 0,45, the threshold rose to 1,36, and the run
 * named no match at all. Formulae never reach the length: the longest run of
 * the other shifted pairs of GP XXVIII is printed beside it. */
/* Below RUN_FROM a pair is not read for a shared passage: it cannot move
 * the calibration, whose checks start at the floor. */
const RUN_FROM = 0.02
const noise: number[] = []
const setAside: { me: string; rv: string; score: number; run: number }[] = []
const worst: { me: string; rv: string; score: number; run: number }[] = []
let longestKeptRun = 0
// Several drafts can lead to one Vorlage (six to 129 d.B. XXVIII): each Vorlage once.
const vorlagen = [...new Set(pairs.map((p) => p.rv))]
for (const m of pairs) {
  for (const rv of vorlagen) {
    if (m.rvs.includes(rv)) continue
    const s = containment(meDocs.get(m.inr), rvDocs.get(rv))
    const run = s >= RUN_FROM ? passageOf(meDocs.get(m.inr), rvDocs.get(rv)) : 0
    if (run >= SHARED_PASSAGE) {
      console.log(`Falsches Paar mit gemeinsamer Bestimmung, beiseitegelegt: ${m.inr}/ME gegen ${rv} d.B. ` +
        `(Containment ${s.toFixed(3)}, ${run} Wörter am Stück)`)
      setAside.push({ me: String(m.inr), rv: String(rv), score: Number(s.toFixed(3)), run })
      continue
    }
    longestKeptRun = Math.max(longestKeptRun, run)
    noise.push(s)
    if (s >= RUN_FROM) worst.push({ me: String(m.inr), rv: String(rv), score: Number(s.toFixed(4)), run })
  }
}
worst.sort((a, b) => b.score - a.score)
console.log(`Längste gemeinsame Passage der übrigen falschen Paare: ${longestKeptRun} Wörter`)
for (const w of worst.slice(0, 5)) console.log(`  ${w.score.toFixed(4)}  ${w.me}/ME gegen ${w.rv} d.B. (${w.run} Wörter am Stück)`)
truth.sort((a, b) => a - b); noise.sort((a, b) => a - b); truthAsym.sort((a, b) => a - b)
const q = (arr: readonly number[], p: number): number => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(arr.length * p))]! : NaN)

const trueLow = q(truth, 0.05)
const noiseHigh = q(noise, 0.95)
console.log(`\n=== Kalibrierung (GP ${gp}) — Maß: Containment des kleineren Texts ===`)
console.log(`Wahre Paare (Entwurf → eigene Regierungsvorlage): ${truth.length}`)
console.log(`  5 % ${trueLow.toFixed(3)}  Median ${q(truth, 0.5).toFixed(3)}  95 % ${q(truth, 0.95).toFixed(3)}`)
console.log(`Wahre Paare, künstlich asymmetrisch (Zehntel der Vorlage): ${truthAsym.length}`)
console.log(`  5 % ${q(truthAsym, 0.05).toFixed(3)}  Median ${q(truthAsym, 0.5).toFixed(3)}  95 % ${q(truthAsym, 0.95).toFixed(3)}`)
console.log(`Falsche Paare (jeder Entwurf gegen jede fremde Vorlage): ${noise.length}`)
console.log(`  Median ${q(noise, 0.5).toFixed(4)}  95 % ${noiseHigh.toFixed(4)}  max ${noise.at(-1)?.toFixed(4)}`)

/* The script judges with the server's constants (05.12.2026), and the
 * calibration checks them, not a threshold of its own. Until then the
 * threshold was three times the worst false pair: a sample's luck moved it
 * (issue #26), and over all pairs it lies above 1, where nothing is found.
 *
 * What the two steps cost differs, and so does what is checked:
 *  - from STRONG_SHARE („belegt"), with a passage of SHARED_PASSAGE words
 *    both share, a draft's route is claimed. A false pair that shares such
 *    a passage is set aside above; where it also reaches STRONG_SHARE it
 *    would read as a route, and the weekly alarm names it for a person to
 *    judge (the IFI-Beitragsgesetz 2023 against 2021 in XXVII: 0,64, its
 *    yearly sentence on the report to the Nationalrat 57 words long).
 *  - from FLOOR_SHARE to STRONG_SHARE a motion carries a part of a
 *    consulted text, which the list of laws without a Begutachtung reads as
 *    a doubt and says nothing about (`ANTRAG_PARTIAL`). A false pair there
 *    costs a law its row, never a false claim. Two Novellen to a law passed
 *    every year (the IFI-Beitragsgesetz 2026 against 2025: 0,42) repeat its
 *    sentences with new amounts and land there; they are named below, by
 *    pair, and stay a doubt — the weakest state the wording supports.
 *  - below FLOOR_SHARE a share is evidence for nothing.
 *
 * What that costs stands below it: the share of the known true pairs that
 * reach the floor. True pairs with low coverage really do exist — a draft
 * can be rewritten between Begutachtung and filing — and this method does
 * not find those, in principle. */
const recall = truth.filter((s) => s >= FLOOR_SHARE).length / Math.max(truth.length, 1)
const recallAsym = truthAsym.filter((s) => s >= FLOOR_SHARE).length / Math.max(truthAsym.length, 1)
const falsePos = noise.filter((s) => s >= FLOOR_SHARE).length
const strongRecall = truthStrong / Math.max(truth.length, 1)
const falseRoutes = setAside.filter((p) => p.score >= STRONG_SHARE)
console.log(`Boden ${FLOOR_SHARE}, „belegt" ab ${STRONG_SHARE} mit ${SHARED_PASSAGE} Wörtern am Stück (die Regeln des Servers)`)
console.log(`  über dem Boden: ${(recall * 100).toFixed(0)} % der wahren Paare, ${(recallAsym * 100).toFixed(0)} % der asymmetrischen;`)
console.log(`  „belegt": ${(strongRecall * 100).toFixed(0)} % der wahren Paare.`)
console.log(`  ${falsePos} der ${noise.length} falschen über dem Boden — als Zweifel gelesen, nie als Weg:`)
for (const w of worst.filter((x) => x.score >= FLOOR_SHARE)) console.log(`    ${w.score.toFixed(4)}  ${w.me}/ME gegen ${w.rv} d.B. (${w.run} Wörter am Stück)`)
console.log(`  ${falseRoutes.length} fremde Paare, die als Weg gelesen würden:`)
for (const w of falseRoutes) console.log(`    ACHTUNG ${w.score.toFixed(3)}  ${w.me}/ME gegen ${w.rv} d.B. (${w.run} Wörter am Stück) — von Hand prüfen`)
/* The asymmetric rate is a lower bound, not a defect: the tenth cut out can
 * contain material that reached the Vorlage only AFTER the Begutachtung — and
 * then zero is the right answer. Hence a note, not an alarm. */
console.log(`  (Die asymmetrische Quote ist eine Untergrenze: manche Ausschnitte enthalten Material,`)
console.log(`   das erst nach der Begutachtung dazukam — dort ist das Nichtfinden korrekt.)`)

/* TWO STEPS, and the boundary is not chosen but read off (`STRONG_SHARE`):
 * over GP XXVI–XXVIII the hits without the frame of an amendment jump from
 * 49 % to 59 % (05.12.2026). What lies above is a continuation; what lies
 * below shares passages with the draft without being its continuation —
 * typically another Novelle to the same law. Only the strong step goes into
 * the correction, the weak one is reported as a range. */

// ---------------------------------------------------------------------------
// 3. The match itself
// ---------------------------------------------------------------------------

/* The judgement is the server's own (`candidatesOf`, `carriedDrafts` in
 * `routeMatch.ts`, 05.12.2026): the drafts a motion is held against, and
 * the ones it carries — the best-scoring draft that is „belegt" (the share
 * and a passage), and every further one „belegt" on its own and apart from
 * those taken (2586/A XXVII carries 198 and 200/ME). Where none is, the
 * best-scoring draft is the hit, as a doubt. The formulae are this
 * period's, as measured above. */
const hits: MeAntragHit[] = []
const zuKurz: (SkippedRow & { sketchSize: number })[] = []
const meByInr = new Map(mes.map((m) => [Number(m.inr), m]))
const routeDrafts: RouteDraft[] = mes.flatMap((m) => {
  const d = meDocs.get(m.inr)
  return d && m.start && d.shingles.length >= MIN_SKETCH
    ? [{ inr: Number(m.inr), start: m.start, deadline: m.frist, hasVorlage: m.becameRv, shingles: d.shingles, shinglesWithFormulae: d.shinglesWithFormulae }]
    : []
})
for (const a of antraege) {
  const doc = aDocs.get(a.inr)
  const when = String(a.einlangen ?? a.date).slice(0, 10)
  if (!doc || doc.shingles.length < MIN_SKETCH) { zuKurz.push({ ...a, sketchSize: doc?.shingles.length ?? 0 }); continue }
  const motion: RouteMotion = {
    route: 'initiativantrag', inr: Number(a.inr), citation: a.citation, title: a.title, einlangen: when, bgblNumber: '',
    shingles: doc.shingles, sequence: doc.sequence,
  }
  const candidates = candidatesOf(motion, routeDrafts)
  if (!candidates.length) continue
  const carried = carriedDrafts(motion, candidates)
  const best = carried[0] ?? candidates[0]!
  const meOf = (c: typeof best) => meByInr.get(c.draft.inr)!
  const jaccardOf = (c: typeof best) => Number(jaccard(doc, meDocs.get(meOf(c).inr)).toFixed(3))
  const passage = (c: typeof best) => longestSharedPassage(motion.sequence, c.draft.shinglesWithFormulae)
  const alsoCarries: NonNullable<MeAntragHit['alsoCarries']> = carried.slice(1).map((c) => ({
    meInr: meOf(c).inr, meTitle: meOf(c).title, meStart: meOf(c).start, meFrist: meOf(c).frist, meBecameRv: meOf(c).becameRv,
    score: Number(c.score.toFixed(3)), jaccard: jaccardOf(c), passage: passage(c),
    fristOffen: Boolean(meOf(c).frist && when <= meOf(c).frist!),
  }))
  const me = meOf(best)
  hits.push({
    citation: a.citation, inr: a.inr, title: a.title, bgbl: a.bgbl,
    einlangen: when, kind: a.kind ?? null,
    meInr: me.inr, meTitle: me.title, meStart: me.start, meFrist: me.frist,
    meBecameRv: me.becameRv,
    score: Number(best.score.toFixed(3)),
    jaccard: jaccardOf(best),
    passage: passage(best),
    strong: carried.length > 0,
    titleIdentical: a.title.trim() === me.title.trim(),
    fristOffen: Boolean(me.frist && when <= me.frist),
    weitereKandidaten: candidates.length - 1,
    ...(alsoCarries.length ? { alsoCarries } : {}),
  })
}
hits.sort((a, b) => a.einlangen.localeCompare(b.einlangen))

const stark = hits.filter((h) => h.strong)
console.log(`\n=== Treffer: ${stark.length} belegt, ${hits.length - stark.length} schwach, von ${antraege.length} Initiativanträgen ===`)
console.log(`(belegt = Containment ≥ ${STRONG_SHARE} mit ${SHARED_PASSAGE} Wörtern am Stück; die Lücke in den Daten liegt zwischen ` +
  `${Math.max(...hits.filter((h) => !h.strong).map((h) => h.score), 0).toFixed(2)} und ` +
  `${Math.min(...stark.map((h) => h.score), 1).toFixed(2)})`)
if (zuKurz.length) {
  console.log(`(${zuKurz.length} Anträge zu kurz für ein Urteil — unter ${MIN_SKETCH} Schindeln, ~250 Wörter.`)
  console.log(` Sie zählen weiter als „ohne Begutachtung", aber das ist eine Annahme, keine Messung:`)
  console.log(` ${zuKurz.slice(0, 8).map((z) => z.citation).join(', ')}${zuKurz.length > 8 ? ' …' : ''})`)
}
for (const h of hits) {
  console.log(`  ${h.einlangen}  ${String(h.citation).padEnd(9)} ${h.title}`)
  console.log(`      ← ${h.meInr}/ME ab ${h.meStart}, Frist bis ${h.meFrist ?? '—'}  Containment ${(h.score * 100).toFixed(1)} %` +
    ` (Jaccard ${(h.jaccard * 100).toFixed(1)} %)` +
    `${h.titleIdentical ? '' : '  [Titel weicht ab]'}${h.meBecameRv ? '  [Entwurf wurde auch Regierungsvorlage]' : ''}` +
    `${h.fristOffen ? '  ⚠ Antrag eingebracht, WÄHREND die Frist lief' : ''}`)
  for (const x of h.alsoCarries ?? []) {
    console.log(`      ← und ${x.meInr}/ME ab ${x.meStart}  Containment ${(x.score * 100).toFixed(1)} %, ${x.passage} Wörter am Stück` +
      `${x.meBecameRv ? '  [Entwurf wurde auch Regierungsvorlage]' : ''}`)
  }
}

const outFile = join(cacheDir, `${gp}-me-antrag.json`)
await writeFile(outFile, JSON.stringify({
  gp,
  measuredAt: new Date().toISOString().slice(0, 10),
  method: { shingle: SHINGLE, sketchMod: 1, threshold: FLOOR_SHARE },
  calibration: {
    measure: 'containment',
    truePairs: truth.length, trueP05: Number(trueLow.toFixed(4)), trueMedian: Number(q(truth, 0.5).toFixed(4)),
    asymPairs: truthAsym.length, asymP05: Number((q(truthAsym, 0.05) || 0).toFixed(4)), asymRecall: Number(recallAsym.toFixed(3)),
    noisePairs: noise.length, noiseP95: Number(noiseHigh.toFixed(4)), noiseMax: Number((noise.at(-1) ?? 0).toFixed(4)),
    recall: Number(recall.toFixed(3)), strongRecall: Number(strongRecall.toFixed(3)), falsePositives: falsePos,
    setAside,
    overFloor: worst.filter((w) => w.score >= FLOOR_SHARE),
    falseRoutes,
  },
  antraegeGeprueft: antraege.length,
  antraegeZuKurz: zuKurz.length,
  zuKurz: zuKurz.map((z) => ({ citation: z.citation, title: z.title, sketchSize: z.sketchSize })),
  treffer: hits.length,
  trefferBelegt: stark.length,
  strongThreshold: STRONG_SHARE,
  hits,
}, null, 1))
console.log(`\nErgebnis: ${outFile}`)
console.log(`Wird von corpus/begutachtungSkipped.ts gelesen, sobald die Datei da ist.`)
