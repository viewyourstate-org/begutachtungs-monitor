#!/usr/bin/env vite-node
/**
 * The Vorlagen nobody has read yet: every Regierungsvorlage of a period with
 * a linked Ministerialentwurf that no classes file holds
 * (`data/bedingungen-gp<n>-klassen.json`), with the finder's candidate
 * passages, as a reading sheet for a session to class by hand and the
 * maintainer to check (skill `taken-up-reading`, 29.11.2026). No model is
 * called here, and none is called by the product: a session reads the
 * sheet, and its classes go into the repository only after the
 * maintainer's check.
 *
 *     pnpm corpus:taken-up-unread -- --gp XXVII [--cache <dir>]
 *
 * Writes into `<cache>/<gp>/` (default `.cache/taken-up/`):
 *
 * - `vorlagen.json` — every Vorlage with a linked draft (from either side:
 *   `preconst` of the Vorlage, stage links of the draft), its Erläuterungen,
 *   its class where one was read, and every candidate of the finder
 *   (`server/utils/parliament/takenUpFinder.ts`) with the person guard's
 *   verdict (`takenUpGuard.ts`).
 * - `reading-sheet.md` — the unread ones, in the shape of the count's sheet:
 *   per Vorlage its drafts, the Erläuterungen, every candidate with its
 *   place („¶", the index the classes file records) and part.
 * - `persons.md` — every candidate the guard would not quote on a draft's
 *   page, and a wider net for reading by hand: any name-shaped run the
 *   submitter classifier does not call an organisation.
 *
 * The fetching is the count's (`bedingungen.ts`): Parliament's lists 81
 * and 101, one request at a time, everything raw cached, so a rerun is
 * free; the same cache layout, so the count's cache can be copied in.
 * Erläuterungen as HTML, else the PDF through `pdfParagraphs` and
 * `erlSentencesOfPdfText`, as the count read them.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import type { DraftSummary } from '../../shared/types'
import { mapDocuments, findRvLinks, parseStages, type RawDocumentGroup, type RawStage } from '../../server/utils/parliament/detailJson'
import { dedupeDraftList } from '../../server/utils/parliament/draftList'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { mapVorlageRow } from '../../server/utils/parliament/list101'
import { explanationsFormats, pdfParagraphs } from '../../server/utils/parliament/namedInRv'
import { besondererTeilStart, erlParagraphsOfHtml, erlSentencesOfPdfText, takenUpHits } from '../../server/utils/parliament/takenUpFinder'
import { classRowOf, type TakenUpClassesFile } from '../../server/utils/parliament/takenUp'
import { personRiskOf } from '../../server/utils/parliament/takenUpGuard'
import { classifySubmitter } from '../../server/utils/parliament/privacy'
import { decodeHtml } from '../../server/utils/upstream/decodeHtml'
import { upstreamBytes } from '../../server/utils/upstream/fetch'
import { cachedJson, cachedText } from '../lib/diskCache'
import { PARLIAMENT as BASE, getJson, scriptUserAgent } from '../lib/http'
import { argPair } from '../lib/args'

const SCRIPT = 'corpus/taken-up-unread'

const gp = argPair('gp')
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:taken-up-unread -- --gp <GP, e.g. XXVII> [--cache <dir>]')
  process.exit(1)
}
const cacheDir = argPair('cache') ?? join('.cache', 'taken-up')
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
    preconst?: { gp_code?: string | null; ityp?: string | null; inr?: number | string | null }[] | null
  }
}
const detail = (g: string, ityp: string, inr: number) =>
  cachedJson<Detail>(join(outDir, 'raw', `${g}-${ityp}-${inr}.json`), () => getJson<Detail>(`${BASE}/gegenstand/${g}/${ityp}/${inr}?json=True`, http))

/* Every classes file there is: a Vorlage in any of them was read. */
const classes: TakenUpClassesFile[] = []
for (const file of (await readdir('data')).filter((f) => /^bedingungen-gp\d+-klassen\.json$/.test(f))) {
  classes.push(JSON.parse(await readFile(join('data', file), 'utf8')) as TakenUpClassesFile)
}

// --- the period's lists, and which drafts each Vorlage carries ------------------
const drafts: DraftSummary[] = dedupeDraftList(
  ((await filterList(81, 'list81.json', { GP_CODE: [gp] })).rows ?? []).filter((r) => Array.isArray(r) && r[0] === gp).map(mapDraftRow),
)
const vorlagen = ((await filterList(101, 'list101-rv.json', { GP_CODE: [gp], ITYP: ['I'], VHG: ['RV'] })).rows ?? [])
  .filter((r) => Array.isArray(r) && r[0] === gp)
  .map(mapVorlageRow)
console.error(`${gp}: ${drafts.length} Entwürfe, ${vorlagen.length} Regierungsvorlagen`)

const rvToDrafts = new Map<string, DraftSummary[]>()
let i = 0
for (const d of drafts) {
  if (++i % 50 === 0) console.error(`  Entwürfe ${i}/${drafts.length}`)
  try {
    for (const l of findRvLinks(parseStages((await detail(gp, 'ME', d.inr)).content?.stages))) {
      const key = `${l.gp}/${l.inr}`
      rvToDrafts.set(key, [...(rvToDrafts.get(key) ?? []), d])
    }
  } catch (e) {
    console.error(`  ${d.citation}: ${String(e).slice(0, 100)}`)
  }
}

// --- per Vorlage with a draft: the Erläuterungen and the finder ----------------
interface Candidate {
  idx: number
  part: string
  text: string
  verb: boolean
  /** Why the guard would not quote it on a draft's page; null where it would. */
  risk: string | null
}
interface Row {
  citation: string
  inr: number
  date: string
  title: string
  drafts: string[]
  erl: string | null
  erlSource: 'html' | 'pdf' | ''
  readError: string
  /** The class of the hand reading, or null where nobody read it. */
  class: number | null
  candidates: Candidate[]
}

/** Two or three capitalised words, or „Nachname, Vorname": the wider net of `persons.md`. */
const NAME_RUN_RE = /(?<![\p{L}])(?!(?:Der|Die|Das|Den|Dem|Des|Ein|Eine|Einer|Eines|Einem|Im|In|Mit|Zu|Zum|Zur|Auf|Aus|Bei|Nach|Von|Vom|Für|Durch|Dieser|Diese|Dieses|Diesem|Diesen|Es|Sie|Er)\s)\p{Lu}[\p{Ll}'’-]+(?:\s+\p{Lu}[\p{Ll}'’-]+){1,2}(?![\p{L}])/gu

const rows: Row[] = []
i = 0
for (const v of vorlagen) {
  if (++i % 50 === 0) console.error(`  Vorlagen ${i}/${vorlagen.length}`)
  let det: Detail = {}
  let readError = ''
  try {
    det = await detail(v.gp, 'I', v.inr)
  } catch (e) {
    readError = String(e).slice(0, 120)
  }
  const fromPreconst = (det.content?.preconst ?? []).filter((p) => p?.ityp === 'ME' && p.inr != null).map((p) => `${p.inr}/ME ${p.gp_code}`)
  const fromStages = (rvToDrafts.get(`${v.gp}/${v.inr}`) ?? []).map((d) => `${d.citation} ${d.gp}`)
  const linked = [...new Set([...fromPreconst, ...fromStages])]
  if (!linked.length) continue
  const { html, pdf } = explanationsFormats(mapDocuments(det.content?.documents))
  let paragraphs: string[] = []
  let btStart = -1
  let erlSource: Row['erlSource'] = ''
  if (html) {
    try {
      const text = await cachedText(join(cacheDir, 'docs', `${sha1(html)}.html`), async () => {
        const body = await upstreamBytes(html, { timeoutMs: 30_000, retries: 2, userAgent: scriptUserAgent(SCRIPT), maxBytes: Number.POSITIVE_INFINITY })
        return decodeHtml(body.bytes, /charset=([\w-]+)/i.exec(body.contentType ?? '')?.[1])
      })
      paragraphs = erlParagraphsOfHtml(text)
      btStart = besondererTeilStart(paragraphs)
      erlSource = 'html'
    } catch (e) {
      readError ||= `Erläuterungen: ${String(e).slice(0, 100)}`
    }
  } else if (pdf) {
    try {
      const file = join(cacheDir, 'docs', `${sha1(pdf)}.pdf`)
      let bytes: Uint8Array
      try {
        bytes = new Uint8Array(await readFile(file))
      } catch {
        bytes = new Uint8Array((await upstreamBytes(pdf, { timeoutMs: 60_000, retries: 2, userAgent: scriptUserAgent(SCRIPT), maxBytes: Number.POSITIVE_INFINITY })).bytes)
        await writeFile(file, bytes)
      }
      const pages = await pdfParagraphs(bytes)
      if (pages === null) throw new Error('pdf.js konnte das PDF nicht öffnen')
      paragraphs = erlSentencesOfPdfText(pages)
      erlSource = 'pdf'
    } catch (e) {
      readError ||= `Erläuterungen PDF: ${String(e).slice(0, 100)}`
    }
  }
  const read = classRowOf(classes, v.gp, v.inr)
  rows.push({
    citation: `${v.citation} ${v.gp}`,
    inr: v.inr,
    date: v.date,
    title: v.title,
    drafts: linked,
    erl: html ?? pdf ?? null,
    erlSource,
    readError,
    class: read?.row.class ?? null,
    candidates: takenUpHits(paragraphs, btStart).map((h) => {
      const risk = personRiskOf(h.text)
      return { ...h, risk: risk ? `${risk.reason}: ${risk.match}` : null }
    }),
  })
}

await writeFile(join(outDir, 'vorlagen.json'), JSON.stringify(rows, null, 1))

// --- the reading sheet: the Vorlagen nobody has read ---------------------------
const unread = rows.filter((r) => r.class === null)
const draftLink = (c: string) => {
  const m = /^(\d+)\/ME (\S+)$/.exec(c)
  return m ? `${c} (https://www.parlament.gv.at/gegenstand/${m[2]}/ME/${m[1]})` : c
}
const sheet: string[] = [
  `# Reading sheet: does the Regierungsvorlage say what it took up? (GP ${gp}, not yet read)`,
  '',
  `Made by \`pnpm corpus:taken-up-unread -- --gp ${gp}\`: ${unread.length} of ${rows.length} Vorlagen with a Ministerialentwurf are in no classes file. Yardstick: Entschließung 200/E XXV. GP, Punkt 2e. A passage counts only if it is new against the Erläuterungen of the draft. How to read: skill \`taken-up-reading\`.`,
  '',
  'Classes: 1 says it as a whole · 2 says it at single provisions · 3 mentions the Begutachtung without saying what was taken up · 4 says nothing · 5 not readable.',
  '',
]
for (const r of unread) {
  sheet.push(`### ${r.citation} — ${r.title}`, '')
  sheet.push(`Eingebracht ${r.date} · Entwürfe: ${r.drafts.map(draftLink).join(', ')}`)
  sheet.push(`Erläuterungen (${r.erlSource || 'nicht gelesen'}): ${r.erl ?? 'keine gefunden'}${r.readError ? ` · Fehler: ${r.readError}` : ''}`, '')
  if (!r.candidates.length) sheet.push('_Keine Kandidaten._', '')
  for (const c of r.candidates) sheet.push(`- **${c.part}** ¶${c.idx}${c.verb ? ' [Verb]' : ''}${c.risk ? ' [Person?]' : ''}: „${c.text}"`)
  sheet.push('', '- [ ] Klasse: ', '')
}
await writeFile(join(outDir, 'reading-sheet.md'), sheet.join('\n'))

// --- persons: what the guard withholds, and the wider net -----------------------
const persons: string[] = [`# Passages that name, or might name, a person (GP ${gp})`, '']
let guarded = 0
let wide = 0
for (const r of rows) {
  for (const c of r.candidates) {
    const runs = [...c.text.matchAll(NAME_RUN_RE)].map((m) => m[0]).filter((run) => classifySubmitter(run).kind === 'person')
    if (!c.risk && !runs.length) continue
    if (c.risk) guarded++
    else wide++
    persons.push(`- ${r.citation}${r.class === null ? '' : ` (gelesen, Klasse ${r.class})`} ¶${c.idx} ${c.part} · ${c.risk ? `GUARD ${c.risk}` : 'nur weites Netz'}${runs.length ? ` · Namensform: ${[...new Set(runs)].join('; ')}` : ''}`)
    persons.push(`  „${c.text}"`)
  }
}
const total = rows.reduce((a, r) => a + r.candidates.length, 0)
persons.splice(2, 0, `${rows.length} Vorlagen mit Ministerialentwurf, ${total} Kandidaten; der Guard hält ${guarded} zurück, das weite Netz zeigt ${wide} weitere.`, '')
await writeFile(join(outDir, 'persons.md'), persons.join('\n'))
console.error(`${gp}: ${rows.length} Vorlagen mit Entwurf (${unread.length} ungelesen), ${total} Kandidaten, Guard ${guarded}, weites Netz +${wide}`)
console.error(`geschrieben: ${outDir}/{vorlagen.json,reading-sheet.md,persons.md}`)
