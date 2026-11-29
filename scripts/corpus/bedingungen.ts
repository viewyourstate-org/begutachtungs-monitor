#!/usr/bin/env vite-node
/**
 * The conditions for taking part over one Gesetzgebungsperiode — the RAW
 * rows, one per draft and one per Vorlage, with the sending ministry kept on
 * each. No class and no verdict is given here: condition 1 is decided by
 * reading the candidate passages by hand (`docs/decisions/framing.md`).
 *
 *     pnpm corpus:bedingungen -- --gp XXVIII [--cache <dir>]
 *
 * Writes into `<cache>/<gp>/` (default `.cache/bedingungen/`):
 *
 * - `drafts.csv` — every draft of list 81: ministry, Einlangen
 *   (`arrivedAt`), Frist end (`deadline`), the RIS record the shipped join
 *   pairs with the draft (`risBeginn`, `risEnde`, `risJoin`), the start the
 *   Frist is counted from (`fristStart`, `fristStartSource`), the days
 *   between through `spanInDays` (`fristDays`; `fristDaysByArrival` the same
 *   from Einlangen), the class through the production `fristClassOf`
 *   (condition 2), the last linked Vorlage and its date as the station map
 *   reads it (`findLastRvLink`, the `rvDate` of `draftDetail.ts`), and
 *   `tabledBeforeFristEnd` over those two (condition 3).
 * - `vorlagen.csv` — every Regierungsvorlage of list 101 (`VHG` RV): the
 *   drafts linked to it from either side (`preconst` of the Vorlage, stage
 *   links of the draft — a missing pointer is no proof there was no draft),
 *   the periods of those drafts (`draftGps`, so that the per-ministry
 *   script can tell a Vorlage whose draft belongs to another period: four
 *   of GP XXVIII come from drafts of GP XXVII, and their `ministries` stays
 *   empty because only this period's drafts are read), the ministry of
 *   those drafts, the formats of its Erläuterungen, and how many finder
 *   hits stand in the Allgemeiner and the Besonderer Teil.
 * - `candidates.md` — per Vorlage every paragraph of the Erläuterungen' HTML
 *   that the finder matches, with its part (AT/BT; „?" where the Erläuterungen have no heading
 *   „Besonderer Teil"). The finder finds
 *   candidates; it gives no verdict. It must find 135 d.B.
 *
 * `drafts.json` and `vorlagen.json` hold the same rows for
 * `bedingungenProMinisterium.ts`.
 *
 * WHICH DAY THE FRIST STARTS (decided 28.11.2026). § 9 Abs. 3
 * WFA-Grundsatz-Verordnung speaks of the Frist the ministry sets, so the
 * Frist is counted from the start the ministry recorded in RIS
 * (`BeginnBegutachtungsfrist`, `beginn` of the record `joinRisToMe` pairs
 * with the draft), and from Parliament's Einlangen only where RIS has no
 * record. Parliament often logs a draft days after the consultation opened:
 * of the 164 drafts of GP XXVIII with a record, 141 start the same day, 21
 * earlier in RIS (up to 18 days) and 2 one day later; the ministries' cover
 * letters bear RIS out (12/ME sent out 11.04.2025, logged 29.04.). The END
 * stays Parliament's Fristende: where the two differ (56/ME, RIS 10.11.2025)
 * the cover letter says „bis längstens 10. Oktober 2025", Parliament's day.
 *
 * Condition 4 is not here: `pnpm corpus:ohne-begutachtung -- XXVIII`.
 * One request at a time; everything raw is cached, so a rerun is free.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import type { DraftSummary } from '../../shared/types'
import { mapDocuments, findRvLinks, findLastRvLink, parseStages, type RawDocumentGroup, type RawStage } from '../../server/utils/parliament/detailJson'
import { dedupeDraftList } from '../../server/utils/parliament/draftList'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { mapVorlageRow } from '../../server/utils/parliament/list101'
import { explanationsFormats, pdfParagraphs } from '../../server/utils/parliament/namedInRv'
import { stripHtmlToText } from '../../server/utils/parliament/htmlText'
import { decodeHtml } from '../../server/utils/upstream/decodeHtml'
import { upstreamBytes } from '../../server/utils/upstream/fetch'
import { fristClassOf } from '../../app/utils/deadlines'
import { spanInDays } from '../../shared/utils/format'
import { fristStartOf } from '../../shared/utils/fristStart'
import { tabledBeforeFristEnd } from '../../app/utils/outcomes'
import { dedupeMeRows, joinRisToMe, toMeListRows } from '../../server/utils/ris/risJoin'
import { cachedJson, cachedText } from '../lib/diskCache'
import { fetchRisBegutCorpus, type RisCorpus } from '../lib/corpus'
import { PARLIAMENT as BASE, getJson, scriptUserAgent } from '../lib/http'
import { argPair } from '../lib/args'

const SCRIPT = 'corpus/bedingungen'

const gp = argPair('gp')
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:bedingungen -- --gp <GP, e.g. XXVIII> [--cache <dir>]')
  process.exit(1)
}
const cacheDir = argPair('cache') ?? join('.cache', 'bedingungen')
const outDir = join(cacheDir, gp)
await mkdir(join(outDir, 'raw'), { recursive: true })
await mkdir(join(cacheDir, 'docs'), { recursive: true })

const sha1 = (s: string) => createHash('sha1').update(s).digest('hex')
const http = { script: SCRIPT, attempts: 3, backoffMs: (n: number) => 500 * n, timeoutMs: 20_000 }

interface FilterList {
  rows?: unknown[][]
}
const filterList = (id: number, file: string, body: Record<string, unknown>) =>
  cachedJson<FilterList>(join(outDir, file), () =>
    getJson<FilterList>(`${BASE}/Filter/api/filter/data/${id}?js=eval&showAll=true`, { ...http, method: 'POST', body }),
  )

interface Detail {
  content?: {
    stages?: RawStage[] | null
    documents?: RawDocumentGroup[] | null
    preconst?: { gp_code?: string | null; ityp?: string | null; inr?: number | string | null; zitation?: string | null }[] | null
  }
}
const detail = (g: string, ityp: string, inr: number) =>
  cachedJson<Detail>(join(outDir, 'raw', `${g}-${ityp}-${inr}.json`), () => getJson<Detail>(`${BASE}/gegenstand/${g}/${ityp}/${inr}?json=True`, http))

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const csv = (rows: Record<string, unknown>[]) =>
  rows.length ? [Object.keys(rows[0]!).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\n') + '\n' : ''

// --- the period's lists ----------------------------------------------------
const drafts: DraftSummary[] = dedupeDraftList(
  ((await filterList(81, 'list81.json', { GP_CODE: [gp] })).rows ?? []).filter((r) => Array.isArray(r) && r[0] === gp).map(mapDraftRow),
)
const vorlagen = ((await filterList(101, 'list101-rv.json', { GP_CODE: [gp], ITYP: ['I'], VHG: ['RV'] })).rows ?? [])
  .filter((r) => Array.isArray(r) && r[0] === gp)
  .map(mapVorlageRow)
console.error(`${gp}: ${drafts.length} Entwürfe, ${vorlagen.length} Regierungsvorlagen`)

/* The RIS record of each draft, through the SHIPPED join, so the start
 * counted here is the one the site pairs with the draft. Ascending is the
 * order of the site's own corpus; the join is stable, so the order matters
 * only for ties. */
const corpus = await cachedJson<RisCorpus>(join(outDir, 'ris-begut.json'), () => fetchRisBegutCorpus(SCRIPT, 'Ascending'))
const joinByInr = new Map(joinRisToMe(dedupeMeRows(toMeListRows(drafts)), corpus.records).map((row) => [row.inr, row]))

// --- conditions 2 and 3: per draft ------------------------------------------
const rvToDrafts = new Map<string, DraftSummary[]>()
const draftRows: Record<string, unknown>[] = []
let i = 0
for (const d of drafts) {
  if (++i % 25 === 0) console.error(`  Entwürfe ${i}/${drafts.length}`)
  let rvLinks: ReturnType<typeof findRvLinks> = []
  let last: ReturnType<typeof findLastRvLink> = null
  let readError = ''
  try {
    const trace = parseStages((await detail(gp, 'ME', d.inr)).content?.stages)
    rvLinks = findRvLinks(trace)
    last = findLastRvLink(trace)
  } catch (e) {
    readError = String(e).slice(0, 120)
  }
  for (const l of rvLinks) {
    const key = `${l.gp}/${l.inr}`
    rvToDrafts.set(key, [...(rvToDrafts.get(key) ?? []), d])
  }
  const joined = joinByInr.get(d.inr)
  const ris = joined?.risId ? joined.candidates.find((c) => c.risId === joined.risId) ?? null : null
  const risBeginn = ris?.beginn ?? ''
  const arrivedAt = d.arrivedAt || ''
  // The one rule (`shared/utils/fristStart.ts`); `?? ''` keeps the row's
  // empty cell as it was.
  const fristStart = fristStartOf(arrivedAt, risBeginn) ?? ''
  draftRows.push({
    citation: d.citation,
    inr: d.inr,
    ministryCode: d.ministryCode,
    ministryName: d.ministryName,
    title: d.title,
    arrivedAt,
    deadline: d.deadline ?? '',
    risBeginn,
    risJoin: joined?.status ?? '',
    risEnde: ris?.ende ?? '',
    risEndeOffsetDays: ris?.endOffset ?? '',
    fristStart,
    fristStartSource: risBeginn ? 'ris' : 'parlament',
    fristDays: spanInDays(fristStart, d.deadline) ?? '',
    fristDaysByArrival: spanInDays(d.arrivedAt, d.deadline) ?? '',
    fristClass: fristClassOf(fristStart, d.deadline) ?? '',
    rvCount: rvLinks.length,
    lastRv: last ? `${last.label} ${last.gp}` : '',
    rvDate: last?.date ?? '',
    rvDaysAfterFrist: last?.date && d.deadline ? (spanInDays(d.deadline, last.date) ?? '') : '',
    tabledBeforeFristEnd: last?.date && d.deadline ? tabledBeforeFristEnd(d.deadline, last.date) : '',
    readError,
  })
}

// --- condition 1: per Vorlage, the finder over the Erläuterungen -------------
/* Candidates only. The wording of the request (200/E XXV. GP, 2e) and of a
 * Vorlage that answers it: Begutachtung, Stellungnahme, Anregung, and the
 * verbs such a sentence carries („aufgegriffen", „berücksichtigt" only
 * beside one of the nouns — alone it is everywhere). „Ministerialentwurf"
 * since 28.11.2026: a Vorlage can say what it changed against the draft by
 * naming the draft alone, without any of the other words („Der zunächst im
 * Ministerialentwurf (18/ME 28. GP) zusätzlich enthaltene Begriff … soll …
 * entfallen", 129 d.B. XXVIII). */
const NOUN = /begutacht|stellungnahm|anregung|einwendung|rückmeldung|ministerialentwurf/i
/* „folgend" beside „gefolgt": the commonest form in the period („Einer
 * Anregung … im Begutachtungsverfahren folgend", 624, 136, 731, 410 d.B.)
 * went unmarked. As a whole word, so „folgende" and „nachfolgend" stay out. */
const VERB_NEAR = /(aufgegriffen|aufgreifend|berücksichtigt|eingearbeitet|übernommen|Rechnung getragen|gefolgt|(?<![A-Za-zÄÖÜäöüß])folgend(?![a-zäöüß]))/i
const splitParagraphs = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .split(/<\/(?:p|div|li|h[1-6]|tr|td)>|<br\s*\/?>/i)
    .map((chunk) => stripHtmlToText(chunk).replace(/\s+/g, ' ').trim())
    .filter((t) => t.length > 0)

const vorlageRows: Record<string, unknown>[] = []
const md: string[] = [`# Kandidaten, Bedingung 1, GP ${gp}`, '', `Finder: \`${NOUN.source}\` (und \`${VERB_NEAR.source}\` nur als Markierung). Kein Urteil.`, '']
i = 0
for (const v of vorlagen) {
  if (++i % 25 === 0) console.error(`  Vorlagen ${i}/${vorlagen.length}`)
  let det: Detail = {}
  let readError = ''
  try {
    det = await detail(v.gp, 'I', v.inr)
  } catch (e) {
    readError = String(e).slice(0, 120)
  }
  const fromPreconst = (det.content?.preconst ?? []).filter((p) => p?.ityp === 'ME' && p.inr != null).map((p) => `${p.inr}/ME ${p.gp_code}`)
  const fromStages = (rvToDrafts.get(`${v.gp}/${v.inr}`) ?? []).map((d) => `${d.citation} ${d.gp}`)
  const linkedDrafts = [...new Set([...fromPreconst, ...fromStages])]
  const ministries = [...new Set((rvToDrafts.get(`${v.gp}/${v.inr}`) ?? []).map((d) => d.ministryName))]
  const { html, pdf } = explanationsFormats(mapDocuments(det.content?.documents))
  let paragraphs: string[] = []
  let btStart = -1
  if (html) {
    try {
      const text = await cachedText(join(cacheDir, 'docs', `${sha1(html)}.html`), async () => {
        const body = await upstreamBytes(html, { timeoutMs: 30_000, retries: 2, userAgent: scriptUserAgent(SCRIPT), maxBytes: Number.POSITIVE_INFINITY })
        return decodeHtml(body.bytes, /charset=([\w-]+)/i.exec(body.contentType ?? '')?.[1])
      })
      paragraphs = splitParagraphs(text)
      /* The heading „Besonderer Teil" marks where the AT ends, in the forms
       * the period uses: „II. Besonderer Teil", „B. Besonderer Teil",
       * „Besonderer Teil:", with a non-breaking space or without. */
      btStart = paragraphs.findIndex((p) => /^(?:[IVX]+\.|[AB]\.)?\s*Besonderer\s+Teil\s*:?$/i.test(p))
    } catch (e) {
      readError ||= `Erläuterungen: ${String(e).slice(0, 100)}`
    }
  }
  /* PDF only: read through the production reader (`pdfParagraphs`), the
   * same finder after it. A scan without a text layer yields nothing and
   * stays a candidate for „nicht lesbar". */
  let erlSource = html ? 'html' : ''
  if (!html && pdf) {
    try {
      const file = join(cacheDir, 'docs', `${sha1(pdf)}.pdf`)
      let bytes: Uint8Array
      try {
        bytes = new Uint8Array(await readFile(file))
      } catch {
        bytes = new Uint8Array((await upstreamBytes(pdf, { timeoutMs: 60_000, retries: 2, userAgent: scriptUserAgent(SCRIPT), maxBytes: Number.POSITIVE_INFINITY })).bytes)
        await writeFile(file, bytes)
      }
      /* One line per page; a candidate is a sentence. Headings cannot be
       * told from text here, so the part stays „?" (btStart -1). */
      const pages = await pdfParagraphs(bytes)
      if (pages === null) throw new Error('pdf.js konnte das PDF nicht öffnen')
      paragraphs = pages
        .split('\n')
        .flatMap((page) => page.split(/(?<=[.!?:])\s+(?=[A-ZÄÖÜ„])/))
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
      erlSource = 'pdf'
    } catch (e) {
      readError ||= `Erläuterungen PDF: ${String(e).slice(0, 100)}`
    }
  }
  const hits = paragraphs.flatMap((p, idx) => (NOUN.test(p) ? [{ idx, part: btStart < 0 ? '?' : idx >= btStart ? 'BT' : 'AT', text: p, verb: VERB_NEAR.test(p) }] : []))
  vorlageRows.push({
    citation: `${v.citation} ${v.gp}`,
    inr: v.inr,
    date: v.date,
    title: v.title,
    linkedDrafts: linkedDrafts.join(' | '),
    linkSource: fromPreconst.length && fromStages.length ? 'both' : fromPreconst.length ? 'preconst' : fromStages.length ? 'stages' : 'none',
    draftGps: [...new Set(linkedDrafts.map((c) => c.split(/\s+/).pop()!))].sort().join(' | '),
    ministries: ministries.join(' | '),
    erlHtml: html ?? '',
    erlPdf: pdf ?? '',
    erlSource,
    paragraphs: paragraphs.length,
    besondererTeilFound: btStart >= 0,
    hitsAT: hits.filter((h) => h.part === 'AT').length,
    hitsBT: hits.filter((h) => h.part === 'BT').length,
    hitsNoPart: hits.filter((h) => h.part === '?').length,
    hitsWithVerb: hits.filter((h) => h.verb).length,
    readError,
  })
  md.push(`## ${v.citation} ${v.gp} — ${v.title}`, '', `Datum ${v.date} · Entwürfe: ${linkedDrafts.join(', ') || '—'} · Ministerium: ${ministries.join(', ') || '—'}`, `Erläuterungen: ${html ?? (pdf ? `nur PDF ${pdf}${erlSource === 'pdf' ? ` (gelesen, ${paragraphs.length} Absätze)` : ' (nicht gelesen)'}` : 'keine gefunden')}`, '')
  if (!hits.length) md.push('_keine Treffer_', '')
  /* The passage whole: cut at 900 characters, 19 of the period's 167 hits
   * lost every word the finder had matched (135 d.B. ¶24 among them), and
   * the classes are read from this file. */
  for (const h of hits) md.push(`- **${h.part}** ¶${h.idx}${h.verb ? ' [Verb]' : ''}: „${h.text}"`)
  md.push('')
}

await writeFile(join(outDir, 'drafts.csv'), csv(draftRows))
await writeFile(join(outDir, 'vorlagen.csv'), csv(vorlageRows))
await writeFile(join(outDir, 'drafts.json'), JSON.stringify(draftRows, null, 1))
await writeFile(join(outDir, 'vorlagen.json'), JSON.stringify(vorlageRows, null, 1))
await writeFile(join(outDir, 'candidates.md'), md.join('\n'))
/* `readAt` is when the period's lists were fetched, not when this run
 * wrote its files: the cache never expires, and a rerun days later would
 * otherwise date old lists with its own day. */
const listsReadAt = new Date(Math.min((await stat(join(outDir, 'list81.json'))).mtimeMs, (await stat(join(outDir, 'list101-rv.json'))).mtimeMs))
/* The same for the RIS corpus, read on its own day. */
const risReadAt = new Date((await stat(join(outDir, 'ris-begut.json'))).mtimeMs)
await writeFile(join(outDir, 'meta.json'), JSON.stringify({ gp, readAt: listsReadAt.toISOString(), risReadAt: risReadAt.toISOString(), writtenAt: new Date().toISOString(), drafts: drafts.length, vorlagen: vorlagen.length }, null, 2))
console.error(`geschrieben: ${outDir}/{drafts.csv,vorlagen.csv,candidates.md}`)
