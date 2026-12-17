/**
 * A Word document's text, line by line (17.12.2026): the law texts the
 * Landtag Steiermark publishes are .docx only — the Regierungsvorlage's
 * „Gesetzestext" and the Landtagsbeschluss's (`steiermark.ts`). Read where a
 * PDF is read (`pagesOfBytes` in `laender/texts/read.ts`), so the Land's
 * comparison gets the same lines from either.
 *
 * WHAT IS READ: `word/document.xml` alone — the body. Headers and footers
 * („1 von 4"), footnotes and the document's properties (its authors) are
 * other parts of the package and are never opened. Each paragraph (`w:p`)
 * is one line, a table cell's paragraphs too; a line break inside a
 * paragraph (`w:br`, `w:cr`) starts a line. A tab is a space: the
 * Landtag's documents set „20.⇥Öffentlichkeit" and „„c)⇥unregelmäßige", and
 * the reader wants „20. Öffentlichkeit". A non-breaking hyphen is „-", a
 * soft one nothing.
 *
 * WHAT IS NOT: text Word does not print — a tracked deletion (`w:del`,
 * `w:moveFrom`, whose words stand in `w:delText`), hidden text
 * (`w:vanish`), a field's instruction (`w:instrText`; its result is read),
 * the fallback copy of a drawing (`mc:Fallback`). A symbol set by code
 * (`w:sym`) is dropped: its character is a font's, not a letter.
 *
 * AUTOMATIC NUMBERING IS REFUSED. A paragraph Word numbers itself
 * (`w:numPr`, on the paragraph or its style) carries its number in
 * `numbering.xml`, not in the text; read without it, „1. Im § 2 …" would
 * lose its „1." and the comparison would pair the wrong instructions. None
 * of the four documents read on 17.12.2026 numbers so — every „§ 9",
 * „(1)", „2." is typed — so the reader throws rather than guess, and the
 * page says the text could not be read.
 *
 * A Word document has no pages; the text comes back as one page, so the
 * page rules of the PDF reader (a page number at a page's edge) see only
 * its first and last line.
 *
 * Pure: fflate and string work, no Nitro, so tests and scripts use it.
 */
import { unzipSync } from 'fflate'

/** The parts read; nothing else of the package is inflated. */
const DOCUMENT = 'word/document.xml'
const STYLES = 'word/styles.xml'

/** A body larger than this is no law text (the largest read, 1409/1: 0.2 MB); refused before it is inflated. */
export const DOCX_MAX_XML_BYTES = 40 * 1024 * 1024

export class DocxUnreadableError extends Error {
  constructor(reason: string) {
    super(`Word-Dokument nicht lesbar: ${reason}`)
    this.name = 'DocxUnreadableError'
  }
}

/** A zip's local header: „PK\x03\x04". A .docx is a zip; so is any other Office file, which `docxPages` then refuses for want of a body. */
export function isZip(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number.parseInt(e.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : all
    }
    return ENTITY[e] ?? all
  })
}

/** Whether a toggle property is on: `<w:vanish/>`, unless its value says off. */
function on(attrs: string): boolean {
  return !/\bw:val="(?:0|false|off)"/.test(attrs)
}

/** The paragraph styles that number their paragraphs themselves (`w:numPr` with a list, in `styles.xml`). */
function numberedStyles(styles: string | null): Set<string> {
  const out = new Set<string>()
  if (!styles) return out
  for (const m of styles.matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)) {
    const id = /\bw:styleId="([^"]+)"/.exec(m[1]!)?.[1]
    if (id && /\bw:type="paragraph"/.test(m[1]!) && numbers(m[2]!)) out.add(id)
  }
  return out
}

/** A `w:numPr` that names a list: `w:numId` 0 means none. */
function numbers(xml: string): boolean {
  for (const m of xml.matchAll(/<w:numPr\b[^>]*>([\s\S]*?)<\/w:numPr>/g)) {
    const id = /<w:numId\b[^>]*\bw:val="(\d+)"/.exec(m[1]!)?.[1]
    if (id !== '0') return true
  }
  return false
}

const TOKEN_RE = /<(\/?)([A-Za-z][\w.]*:[\w.]+|[A-Za-z][\w.]*)([^>]*?)(\/?)>|([^<]+)/g

/** Elements whose content is never printed text (see the module's head). */
const SKIPPED = new Set(['w:del', 'w:moveFrom', 'w:instrText', 'w:delText', 'mc:Fallback'])

/**
 * The body of `word/document.xml` → its lines, one per paragraph. Throws
 * `DocxUnreadableError` for a paragraph Word numbers itself.
 */
export function docxBodyLines(document: string, styles: string | null = null): string[] {
  const numbered = numberedStyles(styles)
  const lines: string[] = []
  // A paragraph can hold another (a text box's): each open paragraph keeps its own line.
  const open: string[] = []
  let skip = 0
  let inText = false
  let hidden = false
  let inRunProps = false
  // Paragraph properties nest: a tracked change keeps the old ones inside (`w:pPrChange`).
  let paraDepth = 0
  let paraProps = ''
  for (const m of document.matchAll(TOKEN_RE)) {
    const [, close, name, attrs = '', self, text] = m
    if (text !== undefined) {
      if (paraDepth > 0) paraProps += text
      if (inText && !skip && !hidden && open.length) open[open.length - 1] += decode(text)
      continue
    }
    const tag = `<${close}${name}${attrs}${self}>`
    const inParaProps = paraDepth > 0
    if (inParaProps && !(name === 'w:pPr' && paraDepth === 1 && close)) paraProps += tag
    // Run and paragraph properties are read for what they say, never as text.
    if (name === 'w:rPr') {
      inRunProps = !close && !self
      continue
    }
    if (name === 'w:pPr') {
      if (self) continue
      if (!close) {
        if (!paraDepth) paraProps = ''
        paraDepth++
        continue
      }
      paraDepth--
      if (!paraDepth) {
        // A tracked change of the properties keeps the old ones beside them: not what is printed.
        const props = paraProps.replace(/<w:pPrChange\b[\s\S]*?<\/w:pPrChange>/g, '')
        const style = /<w:pStyle\b[^>]*\bw:val="([^"]+)"/.exec(props)?.[1]
        if (numbers(props) || (style && numbered.has(style) && !/<w:numId\b[^>]*\bw:val="0"/.test(props))) {
          throw new DocxUnreadableError('Absatz mit automatischer Nummerierung')
        }
      }
      continue
    }
    if (inParaProps) continue
    if (inRunProps) {
      if (name === 'w:vanish' && on(attrs)) hidden = true
      continue
    }
    if (SKIPPED.has(name!)) {
      if (self) continue
      skip += close ? -1 : 1
      continue
    }
    switch (name) {
      case 'w:p':
        if (self) lines.push('')
        else if (close) lines.push(open.pop() ?? '')
        else open.push('')
        break
      case 'w:r':
        hidden = false
        break
      case 'w:t':
        inText = !close && !self
        break
      default:
        if (skip || hidden || !open.length || close) break
        if (name === 'w:tab') open[open.length - 1] += ' '
        else if (name === 'w:noBreakHyphen') open[open.length - 1] += '-'
        else if (name === 'w:br' || name === 'w:cr') {
          lines.push(open[open.length - 1]!)
          open[open.length - 1] = ''
        }
    }
  }
  // A no-break space is a space here, as the PDF's text layer gives it.
  return lines.map((l) => l.replace(/\s+/g, ' ').trim())
}

/** The two parts the reader needs, inflated; every other part of the package stays packed. */
function parts(bytes: Uint8Array): { document: string; styles: string | null } {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, {
      filter: (file) => {
        if (file.name !== DOCUMENT && file.name !== STYLES) return false
        if (file.originalSize > DOCX_MAX_XML_BYTES) throw new DocxUnreadableError(`${file.name} zu groß`)
        return true
      },
    })
  } catch (err) {
    if (err instanceof DocxUnreadableError) throw err
    throw new DocxUnreadableError(err instanceof Error ? err.message : String(err))
  }
  const document = files[DOCUMENT]
  if (!document) throw new DocxUnreadableError('ohne word/document.xml')
  const utf8 = new TextDecoder('utf-8')
  return { document: utf8.decode(document), styles: files[STYLES] ? utf8.decode(files[STYLES]) : null }
}

/**
 * A .docx → its text as one page, a line per paragraph, empty paragraphs
 * left out — the shape `pagesOfBytes` gives a PDF.
 */
export function docxPages(bytes: Uint8Array): string[] {
  const { document, styles } = parts(bytes)
  const body = /<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(document)?.[1]
  if (body === undefined) throw new DocxUnreadableError('ohne Textkörper')
  // The section's own properties name its headers and footers; their text is in other parts.
  const lines = docxBodyLines(body.replace(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g, ''), styles).filter((l) => l.trim())
  return [lines.join('\n')]
}
