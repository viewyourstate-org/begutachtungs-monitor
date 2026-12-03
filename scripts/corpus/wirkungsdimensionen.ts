/**
 * What the Vorblätter say about significant effects — the measurement behind
 * the row „Wesentliche Auswirkungen" (03.12.2026), run through the SHIPPED
 * reader (`server/utils/wfa/wirkungsdimensionen.ts`), so a run stays the
 * oracle for the page.
 *
 * Walks the `*.pdf` files of a directory — by default the EU corpus's disk
 * cache, `.cache/eu/docs`, where `pnpm corpus:eu` keeps every Vorblatt PDF
 * it read — extracts the page texts the way production does (`withPdf`,
 * unpdf, `mergePages: false`), and prints: how many files, how many with a
 * text layer (`hasTextLayer`), how many `named` / `none` / `unknown`, the
 * names with their counts, how many `named` hold a name other than
 * „Finanzielle Auswirkungen", and every `unknown` with the lines around
 * any „Wirkungsdimension" or „wesentliche" in it.
 *
 *     pnpm corpus:wirkungsdimensionen                      # .cache/eu/docs
 *     pnpm corpus:wirkungsdimensionen -- --dir path/to/pdfs
 *     pnpm corpus:wirkungsdimensionen -- --show <file>     # one file's lines, as the reader sees them
 *
 * Where the directory holds the EU corpus's record list
 * (`../ris-begut-corpus.json`, written by `pnpm corpus:eu`), each file is
 * named by its RIS record and document name too: the cache names a PDF by
 * the SHA-1 of its URL.
 *
 * Reads only, and from disk only: NO network request.
 */
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { withPdf } from '../../server/utils/text/pdfDocument'
import { PAGE_NOISE, hasTextLayer, linesOfPages } from '../../server/utils/eu/vorblatt'
import { WFA_HEADING, WFA_NEGATIVE, WFA_POSITIVE, readWirkungsdimensionen, wirkungsdimensionenParts, type WfaDocumentReading } from '../../server/utils/wfa/wirkungsdimensionen'
import { WFA_DIMENSIONS } from '../../shared/types/wfa'
import { argPair } from '../lib/args'

const dir = argPair('dir') ?? join('.cache', 'eu', 'docs')
const show = argPair('show')

/** The PDF's text, one string per page — `scripts/corpus/eu.ts`'s `pdfPages`. */
async function pdfPages(bytes: Uint8Array): Promise<string[]> {
  const { extractText } = await import('unpdf')
  const { text } = await withPdf(bytes.slice(), (doc) => extractText(doc, { mergePages: false }), { verbosity: 0 })
  return text as string[]
}

const sha1 = (s: string) => createHash('sha1').update(s).digest('hex')

/** File name → „BEGUT_… · Kurztitel · document name", from the EU corpus's record list where it lies beside the directory. */
async function namesOfFiles(): Promise<Map<string, string>> {
  const names = new Map<string, string>()
  try {
    const corpus = JSON.parse(await readFile(join(dirname(dir), 'ris-begut-corpus.json'), 'utf8')) as {
      records: { id: string; kurztitel: string | null; otherDocuments: { name: string; urls: { pdf?: string | null } }[] }[]
    }
    for (const r of corpus.records) {
      for (const d of r.otherDocuments) {
        if (d.urls.pdf) names.set(`${sha1(d.urls.pdf)}.pdf`, `${r.id} · ${r.kurztitel ?? '—'} · „${d.name}"`)
      }
    }
  } catch {
    // No record list: files stay by their hash.
  }
  return names
}

/** The lines the reader sees, trimmed, without blanks and page footers — for printing. */
function visibleLines(lines: readonly string[]): string[] {
  return lines.map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && !PAGE_NOISE.test(l))
}

interface Row {
  file: string
  text: boolean
  reading: WfaDocumentReading | null
  lines: string[]
  /** The negative sentence stands on one line (not broken over two). */
  negativeOneLine: boolean
  /** The line after the list of names. */
  after: string | null
  /** „Wirkungsdimension" anywhere. */
  mentions: boolean
  /** How often each fixed sentence stands, on one line or over two. */
  positives: number
  negatives: number
  /** The sections „Wesentliche Auswirkungen", each read (`wirkungsdimensionenParts`). */
  parts: WfaDocumentReading[]
  /** Fixed sentences standing directly under the heading — the ones read. */
  anchored: number
}

/** How many fixed sentences stand directly under a heading line. */
function anchoredSentences(lines: readonly string[]): number {
  return lines.filter((l, i) => l === WFA_HEADING && [WFA_POSITIVE, WFA_NEGATIVE].some((s) => lines[i + 1] === s || `${lines[i + 1]} ${lines[i + 2]}` === s)).length
}

/** How often `sentence` stands as one line or as two joined — the reader's own test, counted. */
function occurrences(lines: readonly string[], sentence: string): number {
  return lines.filter((l, i) => l === sentence || (i + 1 < lines.length && `${l} ${lines[i + 1]}` === sentence)).length
}

async function readFileRow(file: string): Promise<Row> {
  let lines: string[] = []
  try {
    lines = visibleLines(linesOfPages(await pdfPages(new Uint8Array(await readFile(join(dir, file))))))
  } catch {
    return { file, text: false, reading: null, lines, negativeOneLine: false, after: null, mentions: false, positives: 0, negatives: 0, parts: [], anchored: 0 }
  }
  if (!hasTextLayer(lines)) return { file, text: false, reading: null, lines, negativeOneLine: false, after: null, mentions: false, positives: 0, negatives: 0, parts: [], anchored: 0 }
  const reading = readWirkungsdimensionen(lines)
  let after: string | null = null
  if (reading.kind === 'named') {
    const start = lines.findIndex((l, i) => l.startsWith('Das Vorhaben hat wesentliche Auswirkungen') || `${l} ${lines[i + 1] ?? ''}`.startsWith('Das Vorhaben hat wesentliche Auswirkungen auf folgende'))
    let i = start + 1
    while (i < lines.length && !(WFA_DIMENSIONS as readonly string[]).includes(lines[i]!)) i++
    while (i < lines.length && (WFA_DIMENSIONS as readonly string[]).includes(lines[i]!)) i++
    after = lines[i] ?? null
  }
  return {
    file,
    text: true,
    reading,
    lines,
    negativeOneLine: reading.kind === 'none' && lines.includes(reading.sentence),
    after,
    mentions: lines.some((l) => /Wirkungsdimension/.test(l)),
    positives: occurrences(lines, WFA_POSITIVE),
    negatives: occurrences(lines, WFA_NEGATIVE),
    parts: wirkungsdimensionenParts(lines),
    anchored: anchoredSentences(lines),
  }
}

function count<T>(items: readonly T[]): [T, number][] {
  const m = new Map<T, number>()
  for (const x of items) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

/** The lines around any „Wirkungsdimension" or „wesentliche", two either side, merged. */
function context(lines: readonly string[]): string[] {
  const hits = lines.flatMap((l, i) => (/Wirkungsdimension|wesentliche/i.test(l) ? [i] : []))
  const keep = new Set<number>()
  for (const i of hits) for (let k = Math.max(0, i - 2); k <= Math.min(lines.length - 1, i + 2); k++) keep.add(k)
  const out: string[] = []
  let last = -2
  for (const k of [...keep].sort((a, b) => a - b)) {
    if (k > last + 1 && out.length) out.push('      …')
    out.push(`      ${String(k).padStart(4)}  ${lines[k]}`)
    last = k
  }
  return out
}

async function main() {
  const names = await namesOfFiles()
  if (show) {
    const row = await readFileRow(basename(show))
    console.log(`${row.file}  ${names.get(row.file) ?? ''}`)
    console.log(`  text layer: ${row.text}  reading: ${JSON.stringify(row.reading)}`)
    row.lines.forEach((l, i) => console.log(`  ${String(i).padStart(4)}  ${l}`))
    return
  }
  const files = (await readdir(dir)).filter((f) => f.endsWith('.pdf')).sort()
  const rows: Row[] = []
  for (const f of files) rows.push(await readFileRow(f))

  const withText = rows.filter((r) => r.text)
  const named = withText.filter((r) => r.reading?.kind === 'named')
  const none = withText.filter((r) => r.reading?.kind === 'none')
  const unknown = withText.filter((r) => r.reading?.kind === 'unknown')
  const dims = (r: Row) => (r.reading?.kind === 'named' ? r.reading.dimensions : [])

  console.log(`\nWirkungsdimensionen in ${dir} — through server/utils/wfa/wirkungsdimensionen.ts\n`)
  console.log(`  PDF files                     ${files.length}`)
  console.log(`  with a text layer             ${withText.length}`)
  console.log(`    named                       ${named.length}`)
  console.log(`    none                        ${none.length}  (on one line ${none.filter((r) => r.negativeOneLine).length}, over two ${none.filter((r) => !r.negativeOneLine).length})`)
  console.log(`    unknown                     ${unknown.length}  (no part ${unknown.filter((r) => !r.parts.length).length}, only unknown parts ${unknown.filter((r) => r.parts.length).length}; without „Wirkungsdimension" anywhere ${unknown.filter((r) => !r.mentions).length})`)
  const outside = (r: Row) => r.positives + r.negatives - r.anchored
  console.log(`  more than one part:            ${withText.filter((r) => r.parts.length > 1).length} documents  (named ${named.filter((r) => r.parts.length > 1).length}, none ${none.filter((r) => r.parts.length > 1).length})`)
  console.log(`  a read part beside an unknown: ${withText.filter((r) => r.reading?.kind !== 'unknown' && r.parts.some((p) => p.kind === 'unknown')).length} documents`)
  console.log(`  sentences outside a heading:   ${withText.reduce((n, r) => n + outside(r), 0)}, not read  (in ${withText.filter((r) => outside(r) > 0).length} documents)`)
  for (const r of withText.filter((x) => outside(x) > 0)) {
    console.log(`    ${r.file}  ${names.get(r.file) ?? ''}`)
    r.lines.forEach((l, i) => {
      if ((l === WFA_POSITIVE || l === WFA_NEGATIVE || `${l} ${r.lines[i + 1] ?? ''}` === WFA_NEGATIVE || `${l} ${r.lines[i + 1] ?? ''}` === WFA_POSITIVE) && r.lines[i - 1] !== WFA_HEADING) {
        console.log(`      ${String(i).padStart(4)}  under „${r.lines[i - 1]}": ${l}`)
      }
    })
  }
  console.log(`\n  Names, by documents:`)
  for (const d of WFA_DIMENSIONS) console.log(`    ${d.padEnd(28)}${named.filter((r) => dims(r).includes(d)).length}`)
  console.log(`\n  named with a name other than „Finanzielle Auswirkungen": ${named.filter((r) => dims(r).some((d) => d !== 'Finanzielle Auswirkungen')).length}`)
  console.log(`  named with „Finanzielle Auswirkungen" alone:              ${named.filter((r) => dims(r).length === 1 && dims(r)[0] === 'Finanzielle Auswirkungen').length}`)
  console.log(`\n  The line after the list:`)
  for (const [line, n] of count(named.map((r) => r.after ?? '(end of document)'))) console.log(`    ${String(n).padStart(4)}  ${line}`)

  console.log(`\n  Without a text layer (${rows.length - withText.length}):`)
  for (const r of rows.filter((x) => !x.text)) console.log(`    ${r.file}  ${names.get(r.file) ?? ''}`)

  console.log(`\n  unknown (${unknown.length}):`)
  for (const r of unknown) {
    console.log(`\n    ${r.file}  ${names.get(r.file) ?? ''}`)
    const lines = context(r.lines)
    console.log(lines.length ? lines.join('\n') : '      (neither „Wirkungsdimension" nor „wesentliche")')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
