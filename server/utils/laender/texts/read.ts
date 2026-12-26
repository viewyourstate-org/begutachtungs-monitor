/**
 * Reading a Land's texts: a PDF into units and plain text, a
 * Landesgesetzblatt's XML into the same — the one pair of readers every
 * comparison of a Land's draft goes through (`landLawDiffService`).
 */
import { gapDe } from '#shared/utils/gaps'
import type { LandAnnexRef, LandDocument, LandLawUnread, LandTextDocument } from '#shared/types'
import { isClosedUrl } from '#shared/utils/closedSources'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import type { LawUnit } from '../../lawtext/lawUnits'
import { UpstreamRefusedError, upstreamBytes, upstreamText, type UpstreamPolicy } from '../../upstream/fetch'
import { landDraftUnits } from '../landLawDiff'
import { lgblReading } from '../lgblText'
import { isStmkDocumentUrl, stmkDocumentBytes } from '../steiermark'
import { documentLinkParts } from '../session'
import { STATEMENT_WORD_RE } from '../statements'
import { isVbgUrl, readVbg } from '../vorarlberg'
import { withoutSignatureStamp } from './signatureStamp'
import { styledPages, type StyledPages } from './styledPages'
import { withPdf } from '../../text/pdfDocument'
import { DocxUnreadableError, docxPages, isZip } from '../../text/docxText'
import { fromMacRoman } from '../../annex/annexPdfPages'

export const TEXT_POLICY: UpstreamPolicy = { timeoutMs: 30_000, retries: 2, upstreamHostsOnly: true }
const PDF_MAX_BYTES = 30 * 1024 * 1024

/** A text read: its units, and the plain text they came from (the promulgation clause is checked on it). */
export interface ReadText {
  units: LawUnit[] | null
  text: string
  /** A PDF's text per page, as `text` joins it: the draft reader drops a page's number only at the page's edge (`draftPdfLaw.ts`). */
  pages?: string[]
  /** The document the Land files as the draft is evidently none (`notADraft`). */
  notDraft?: true
  /** The document read, where its content chose another than the source names (`draftByContent`). */
  document?: LandTextDocument
  /** Pages with text a reader cut after the text's end (`withoutCertification`): said as the pages not read (`droppedPages`). */
  droppedPages?: number
  /** What a Landesgesetzblatt's own headings name and `units` lack (`lgblReading`); absent where nothing is. */
  unread?: LandLawUnread[]
  /** Every page is a scan's text recognition, which the reader does not compare (`plenumSource`): the gap names the scan. */
  scanned?: true
}

/** What the page says where a comparison or the Erläuterungen would read a draft that is none (`notADraft`). */
export const NOT_A_DRAFT = gapDe('notPublished', 'Als Entwurf hat das Land ein anderes Dokument veröffentlicht; der Monitor liest es nicht als Entwurf.')

/** A letter's marks: what a Stellungnahme or a cover letter carries, and no law text does. */
const LETTER_RE = /Stellungnahme|Sehr geehrte|Mit freundlichen Grüßen|Hochachtungsvoll/

/**
 * A document the Land files as the draft that evidently is none (26.10.2026):
 * the reader finds no unit of law text in it, and it either opens as a
 * Textgegenüberstellung or reads as a letter — not one „§" in it, and a
 * Stellungnahme's or a letter's marks. Salzburg files as the „Entwurf" of
 * 23088 the Gemeindeverband's Stellungnahme, of 7365 its own covering
 * letter, and of 18099 and 18140 the Textgegenüberstellung — whose columns
 * the page showed as the Land's Erläuterungen. A draft the reader cannot
 * divide into units — a new law, „Gesetz vom …, mit dem …" — prints its
 * §§ and is not one of them.
 */
export function notADraft(read: ReadText): boolean {
  if (read.units?.length) return false
  const text = read.text.replace(/\s+/g, ' ').trim()
  if (!text) return false
  return /^.{0,300}Textgegenüberstellung/iu.test(text) || (!text.includes('§') && LETTER_RE.test(text))
}

/** One text of a draft: what it is, and how to read it. */
export interface TextSource {
  document: LandTextDocument
  read: () => Promise<ReadText>
  /** The Anlagen of the text that stand apart and are not read (`LandProcedureStep.annexes`). */
  annexes?: LandAnnexRef[]
  /** The text's Erläuterungen, a document of their own (`LandProcedureStep.explanations`): the Begründungsvergleich's source for this side. */
  explanations?: LandTextDocument
}

/**
 * A Land's PDF, wherever it lives — the one door every reader of a Land's
 * documents goes through. Steiermark's have no address of their own and are
 * read through their Landtag page (`laender/session.ts`); its Landtag's law
 * texts come as Word, read by `pagesOfBytes` too. Vorarlberg's keep the pace
 * and the silence of its pages (`readVbg`). Tirol's Landtag
 * documents are never read (15.12.2026: the Landtag does not let programs
 * read its Landtagsevidenz): refused before any request, so a reader says
 * the text is not readable (`closedSources.ts`).
 */
export async function landPdfBytes(url: string): Promise<Uint8Array> {
  if (isClosedUrl(url)) throw new UpstreamRefusedError(url)
  if (isStmkDocumentUrl(url)) return stmkDocumentBytes(url)
  const policy = { ...TEXT_POLICY, maxBytes: PDF_MAX_BYTES }
  if (isVbgUrl(url)) return readVbg(url, policy)
  const { bytes } = await upstreamBytes(url, policy)
  return new Uint8Array(bytes)
}

/**
 * How a reader gets a PDF's text per page: `pdfPages`, or the server's
 * cached read of it (`pdfPagesService.ts`). A reader that serves the
 * Landtag's text (`plenumSource`) honours `options`.
 */
export type PagesReader = (url: string, options?: PdfReadOptions) => Promise<string[]>

/**
 * `withoutOcr`: a page whose every glyph is invisible — a scan with its
 * text recognition laid over the image (`isOcrPage`) — is read as a page
 * without text. Asked for by the text the Landtag passed only (12.12.2026):
 * the rule is measured there, and read elsewhere it would change the
 * reading of Oberösterreich's ooe-2026-16124, whose draft carries 26
 * scanned pages of an ÖNORM behind its Word text.
 */
export interface PdfReadOptions { withoutOcr?: true }

/**
 * A Land PDF's text per page, fetched and parsed on every call. The draft
 * page's readers go through the cached read instead (`pdfPagesService.ts`),
 * which they are handed as a `PagesReader`; this module stays free of Nitro
 * for the corpus scripts and the tests.
 */
export async function pdfPages(url: string, options?: PdfReadOptions): Promise<string[]> {
  return pagesOfBytes(await landPdfBytes(url), options)
}

/**
 * A Land document's text per page, from bytes already read — `pdfPages`
 * without the fetch. A Word document (.docx, a zip) is read as one page, a
 * line per paragraph (`docxText.ts`, 17.12.2026): the Landtag Steiermark
 * publishes the law texts of its Vorlagen and Beschlüsse as Word only. Told
 * by its bytes, not its name or type, as a PDF is; `options` concern a
 * PDF's text layer and do not apply. Every reader of a Land's document
 * reads it so: the draft, the Vorlage, the text the Landtag passed.
 */
export async function pagesOfBytes(bytes: Uint8Array, options?: PdfReadOptions): Promise<string[]> {
  if (isZip(bytes)) {
    // A Word document the reader refuses (automatic numbering, no body) is one
    // without text it reads: the comparison says „Nicht lesbar", as for a PDF
    // without a unit of law (`compareReadTexts`).
    try {
      return docxPages(bytes)
    } catch (err) {
      if (err instanceof DocxUnreadableError) return ['']
      throw err
    }
  }
  return repairMacRoman(await withPdf(bytes, async (doc) => {
    const { getResolvedPDFJS } = await import('unpdf')
    const { normalizeUnicode, OPS } = await getResolvedPDFJS()
    // Unnormalised, so a misread font's „ﬂ" is still there to be read as its „ß"; normalised below as pdf.js would have.
    const runs: TextRun[][] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      runs.push(options?.withoutOcr && isOcrPage(await page.getOperatorList(), OPS) ? [] : (await page.getTextContent({ disableNormalization: true })).items as TextRun[])
    }
    return repairMisreadFonts(runs).map((page) => withoutSignatureStamp(pageText(page.map((run) => (run.str == null ? run : { ...run, str: normalizeUnicode(run.str) })))))
  }))
}

/** The operators of a page as pdf.js lists them (`getOperatorList`), and the codes they are named by (`OPS`). */
interface OperatorList { fnArray: number[]; argsArray: unknown[][] }
type OperatorCodes = Record<string, number>

/**
 * A page whose text is all drawn invisible (render mode 3 or 7): the text
 * recognition a scanner's software lays over the scanned image, so that
 * the page can be searched (12.12.2026). Its words are the recognition's
 * guesses — Tirol's 2025-5 decided text reads „Wettuntemehmer", „LGB1.",
 * „JTort" —, and compared, they made 21 of 30 units „geändert". A page
 * with any visible glyph is a page of text.
 *
 * Measured over the 1,465 cached Land PDFs: invisible text stands in four,
 * each a scan — Tirol's decided texts of 2025-5 and 2025-445 (ABBYY
 * FineReader over a Canon copier, every page), a letter of the Kärntner
 * Landtag (Acrobat's Paper Capture, every page), and pages 65 to 90 of
 * ooe-2026-16124's draft, an ÖNORM scanned into a Word document. Not one
 * page of a document set in Word or the like. Font names are no signal:
 * ABBYY names its fonts „TimesNewRomanPSMT", as Word does.
 */
export function isOcrPage(ops: OperatorList, OPS: OperatorCodes): boolean {
  const show = new Set([OPS.showText, OPS.showSpacedText, OPS.nextLineShowText, OPS.nextLineSetSpacingShowText])
  let mode = 0
  const saved: number[] = []
  let shown = 0
  for (const [i, fn] of ops.fnArray.entries()) {
    // pdf.js lists a Form XObject's operators inline between its Begin and
    // End, without a save and restore of their own: a render mode set inside
    // a form ends with it, as the PDF's graphics state says (12.12.2026).
    if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) saved.push(mode)
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) mode = saved.pop() ?? 0
    else if (fn === OPS.setTextRenderingMode) mode = Number(ops.argsArray[i]?.[0] ?? 0)
    else if (show.has(fn)) {
      // 3: neither filled nor stroked; 7: the same, added to the clip.
      if ((mode & 3) !== 3) return false
      shown++
    }
  }
  return shown > 0
}

/** A text run as pdf.js gives it: its text, its matrix, its height, its font. */
export interface TextRun { str?: string; transform?: number[]; height?: number; hasEOL?: boolean; fontName?: string }

/**
 * The fonts of a document set in Windows-1252 and read as Mac Roman
 * (21.11.2026): a font whose runs carry the misread signs — „¸", „ˆ", „‹",
 * „÷", „ƒ", „ﬂ", „‰" before a letter, „ß" before a number — and not one real
 * umlaut or „§". Repaired run by run (`fromMacRoman`), as the Bund's annex
 * reader repairs its runs (`annexPdfPages.ts`), before the document's lines
 * are weighed (`repairMacRoman`).
 *
 * The line was too coarse: Tirol sets a draft in one misread font and two
 * sound ones, often within a line. A line with a real umlaut kept its
 * misread signs („¸ber den T‰tigkeitsbericht"), a line without one was
 * repaired whole, and the sound font's „„", „“", „–", „…" and „ß" turned
 * into „ã", „Ò", „Ð", „É" and „§" („das Wort ãSieÒ", „umfa§t"); Tirol's
 * 575/2026 showed 63 of its 81 changed units for nothing else. And the
 * normalised text layer gives a misread „ß" as „fl" („verstoflen"), which
 * no rule tells from a real one; unnormalised, it is the misread font's
 * „ﬂ".
 *
 * Measured over the 1,365 cached Land PDFs: 20 fonts in eight documents
 * of Tirol's 575, 576, 590 and 722/2026 are such fonts, and no other; only
 * those eight documents read otherwise than before, and every word that
 * moved is restored. A sound font sets a real „ﬂ" ligature (a Salzburg
 * document, „Oberﬂächenwasser") or a stray sign (a cedilla for a comma in
 * a Salzburg Vorlage, which its Landesgesetzblatt prints too), but umlauts
 * beside it; a table's per mille sign stands after a number.
 */
export function repairMisreadFonts(pages: readonly (readonly TextRun[])[]): TextRun[][] {
  const signs = new Set<string>()
  const sound = new Set<string>()
  for (const { str, fontName } of pages.flat()) {
    if (!str || !fontName) continue
    if (MISREAD_SIGN_RE.test(str)) signs.add(fontName)
    if (/[äöüÄÖÜ§]/.test(str)) sound.add(fontName)
  }
  const misread = new Set([...signs].filter((font) => !sound.has(font)))
  return pages.map((page) => page.map((run) => (run.str != null && misread.has(run.fontName ?? '') ? { ...run, str: fromMacRoman(run.str) } : run)))
}

/** A sign a misread font sets (`repairMisreadFonts`) — `fromMacRoman`'s, but „‰" only before a letter: after a number it is the per mille sign. */
const MISREAD_SIGN_RE = /[¸ˆ‹÷ƒﬂ]|‰(?=\p{L})|ß\s*\d/u

/**
 * A page's runs joined as unpdf's `extractText` joins them — a line closed
 * where pdf.js marks its end — save one thing (20.11.2026): a footnote mark
 * set smaller and raised, right after a sign, is a word of its own, as the
 * Landesgesetzblatt's XML sets it in `<sup>` and so apart (`stripMarkup`).
 * Salzburg sets the mark after an amount at 6.5 points, 3.5 above the line,
 * and the text layer read „35,821)" where the Landesgesetzblatt has „35,82
 * 1)" (sbg-31419, sbg-33547, sbg-34444).
 *
 * Only the mark, not every raised run: of the 356 places in the 849 cached
 * Land PDFs where a run set so follows a letter or a digit, 26 are such a
 * mark, 276 an exponent („m2") and 44 a bare footnote number of the
 * Erläuterungen. A Land types „m2" in its draft where its Vorlage sets
 * „m²" raised (ktn-79014-2025-14, seven times), and split, the exponent
 * would stand as „m2 → m 2" in its Entwurf → Regierungsvorlage. And only
 * after a word or a number: „*1)" is one mark,
 * as the Landesgesetzblatt has it (sbg-34574). A lowered run, an index,
 * stays welded to its word, as `<sub>` is.
 */
function pageText(runs: readonly TextRun[]): string {
  let text = ''
  let before: TextRun | null = null
  for (const run of runs) {
    if (run.str == null) continue
    if (before && FOOTNOTE_MARK_RE.test(run.str) && /[\p{L}\d]$/u.test(text) && isRaised(run, before)) text += ' '
    text += run.str + (run.hasEOL ? '\n' : '')
    if (run.str.trim()) before = run
  }
  return text
}

/** A footnote mark as a run of its own: „1)", „1)2)". */
const FOOTNOTE_MARK_RE = /^(?:\d{1,2}\))+$/

/** Set upright, under four fifths of the run before it, and its baseline above that run's by a fifth of its height or more. */
function isRaised(run: TextRun, before: TextRun): boolean {
  const [a, b, c, , , y] = run.transform ?? []
  const [pa, pb, pc, , , py] = before.transform ?? []
  const h = run.height ?? 0
  const ph = before.height ?? 0
  if (b !== 0 || c !== 0 || pb !== 0 || pc !== 0 || !(a! > 0) || !(pa! > 0) || !(h > 0) || !(ph > 0)) return false
  return h < 0.8 * ph && y! - py! >= 0.2 * ph && y! - py! < ph
}

/**
 * A text layer in Windows-1252 read as Mac Roman (`annexPdfPages.ts`,
 * `isMacRomanMisread`), repaired line by line: Tirol's 722/2026 came back
 * with „ß" for each of its 58 „§" (24.10.2026), and no § of it could be
 * found. Decided for the document, as there; a „ß" the reading turned into
 * „ﬂ" is lost to the normalisation here („Strafle") — what is restored is
 * every „§" and every umlaut. Since the runs of a misread font are repaired
 * first (`repairMisreadFonts`, 21.11.2026), this decides for none of the 1,365
 * cached Land PDFs: it stays for a document whose misread font that rule
 * does not know.
 *
 * And in every document, a „ß" standing alone before a number: no German
 * word is „ß", so it is a „§" set in the misread font — in a line the repair
 * leaves alone for a real „§" or umlaut beside it (21.11.2026). Tirol's
 * 575/2026 and 722/2026 set an instruction's address in the one font and
 * its quotes in the other, „15. Im ß 16b Abs. 1 wird das Zitat „§ 2 Abs.
 * 2a,“ aufgehoben.", and no instruction named § 16b. Over the 731 cached
 * Land PDFs, four carried such a „ß" after the repair, every one a „§".
 */
export function repairMacRoman(pages: string[]): string[] {
  const text = pages.join('')
  const misread = (text.match(/[¸‰ˆ]/g) ?? []).length
  const real = (text.match(/[äöüÄÖÜ§]/g) ?? []).length
  // Or the one sign a law text cannot do without: 722's draft mixes a font
  // that reads right (8 umlauts, 5 „§") with one that does not (58 „ß 4").
  const paraSigns = (text.match(/ß\s*\d/g) ?? []).length
  const realParas = (text.match(/§/g) ?? []).length
  const byParas = paraSigns >= 10 && paraSigns >= 5 * realParas
  // Or a short text in which not one sign reads right: Tirol's 576/2026
  // draft, one page, 9 misread and not one umlaut or „§" (20.11.2026). Of
  // the 855 cached Land PDFs no other has misread signs and no right one.
  const noneRight = real === 0 && misread >= 5
  const repaired = !byParas && !noneRight && (misread < 20 || misread < 20 * real) ? pages : pages.map((page) => page.split('\n').map(fromMacRoman).join('\n'))
  return repaired.map((page) => page.replace(LOST_PARAGRAPH_SIGN_RE, '§'))
}

/** „ß" alone before a number (`repairMacRoman`). */
const LOST_PARAGRAPH_SIGN_RE = /(?<![\p{L}])ß(?=\s*\d)/gu

/** `pdfPages`, with the weight of each line (`styledPages`) — for the headings of the Erläuterungen. */
export async function pdfStyledPages(url: string): Promise<StyledPages> {
  return styledPages(await landPdfBytes(url))
}

/**
 * The pages of a PDF with no text on them between the first and the last
 * page that has some (20.11.2026): a scanned page in a document set in
 * Word, whose §§ read as removed or inserted. Said on the page as the
 * Textgegenüberstellung's dropped pages are (`compareReadTexts`). A
 * document with no text at all is said otherwise („Nicht lesbar", no
 * unit). Of the 849 cached Land PDFs one has such pages, a scanned letter
 * of the Kärntner Landtag in no station pair.
 */
export function textlessPages(pages: readonly string[] | undefined): number {
  const has = (pages ?? []).map((p) => p.trim().length > 0)
  const first = has.indexOf(true)
  return first < 0 ? 0 : has.slice(first, has.lastIndexOf(true)).filter((h) => !h).length
}

export async function readPdf(url: string, pagesOf: PagesReader = pdfPages): Promise<ReadText> {
  const pages = await pagesOf(url)
  return { units: landDraftUnits(pages), text: pages.join('\n'), pages }
}

export async function readLgbl(xmlUrl: string | null): Promise<ReadText> {
  if (!xmlUrl) return { units: null, text: '' }
  const xml = await upstreamText(xmlUrl, TEXT_POLICY)
  const { units, unread } = lgblReading(xml)
  return { units, text: xml.replace(/<[^>]+>/g, ' '), ...(unread.length ? { unread } : {}) }
}

export function pdfSource(label: string, url: string, publisher: string, pagesOf?: PagesReader): TextSource {
  return { document: { label, url, publisher }, read: () => readPdf(url, pagesOf) }
}

/**
 * The text a Landtag passed (`plenum`, 12.12.2026): Tirol's „Gesetz nach
 * Beschlussfassung im Landtag am …", named by the document's own title
 * where its address carries it (`documentLinkParts`). Read without a
 * scan's text recognition (`withoutOcr`): a scanned decided text has no
 * text the monitor reads, and the comparison says „Nicht lesbar" as for
 * any text without a unit of law (`compareReadTexts`); a scanned page
 * inside one is a page without text, said as such (`textlessPages`). And
 * without the Landtag's certification after the law (`withoutCertification`),
 * every page with text cut after it said as a page not read (`droppedPages`).
 */
export function plenumSource(url: string, publisher: string, pagesOf: PagesReader = pdfPages, stepLabel?: string): TextSource {
  // Tirol's link names the text („Gesetz nach Beschlussfassung im Landtag am …"); Steiermark's
  // only its Beilage („Gesetzestext"), and the step names the Beschluss (17.12.2026).
  const linked = documentLinkParts(url)?.label
  const label = (linked && !/^Gesetzestext$/i.test(linked) ? linked : stepLabel ?? linked) ?? 'Beschluss des Landtags'
  return {
    document: { label, url, publisher },
    read: async () => {
      const visible = await pagesOf(url, { withoutOcr: true })
      const { pages, droppedPages } = withoutCertification(visible)
      const units = landDraftUnits(pages)
      // Nothing visible to read: a scan, where the same pages read with their
      // text recognition do carry text (maintainer, 12.12.2026: the gap names
      // the scan). Asked only then; the cached read answers it.
      if (!units?.length && visible.every((p) => !p.trim()) && (await pagesOf(url)).some((p) => p.trim())) {
        return { units: null, text: '', pages, scanned: true }
      }
      return { units, text: pages.join('\n'), pages, ...(droppedPages ? { droppedPages } : {}) }
    },
  }
}

/**
 * The text a Landtag passed ends where the Landtag certifies it: „Das
 * verfassungsmäßige Zustandekommen wird beurkundet.", and below it, where
 * the document carries them, the signatures of the Landtag's president and
 * the Landeshauptmann (Tirol, 12.12.2026). Neither is law text; read on,
 * the reader glued the sentence to the last § (2026-135 § 88, 2026-273 §
 * 82, 2026-563 § 80, 2026-567 § 9), which then read as changed. The
 * sentence stands in the 20 decided texts read, and in none of the other
 * 1,445 cached Land PDFs.
 *
 * Cut at the sentence's last place, with the rest of its page, the place
 * of the signatures. Measured over the 20 cached decided texts
 * (12.12.2026): 18 carry the sentence, each as the last text of its last
 * page, with no text after it on that page and no page after it (the
 * signatures are no text); the other two are scans without text. So the
 * pages after the certification's page are not known to hold only
 * signatures: one with text is cut, but counted (`droppedPages`), so the
 * comparison says pages were not read (`annexDroppedPagesNote`), never
 * dropping law text, an Anlage say, unsaid.
 */
export function withoutCertification(pages: readonly string[]): { pages: string[]; droppedPages: number } {
  for (let n = pages.length - 1; n >= 0; n--) {
    const at = [...pages[n]!.matchAll(CERTIFICATION_RE)].at(-1)?.index
    if (at !== undefined) {
      const after = pages.slice(n + 1).filter((p) => p.trim()).length
      return { pages: [...pages.slice(0, n), pages[n]!.slice(0, at)], droppedPages: after }
    }
  }
  return { pages: [...pages], droppedPages: 0 }
}

/** The certification, at a line's start (`withoutCertification`). */
const CERTIFICATION_RE = /(?<=^|\n)[ \t]*Das\s+verfassungsmäßige\s+Zustandekommen\s+wird\s+beurkundet\b/g

/**
 * What a document's title says it is NOT: the draft's companions, filed as
 * entries of their own — and the Land's letter that sends the draft out,
 * Kärnten's „Anschreiben" and „Begutachtung - Akt" (v1065, v1369), which
 * stood in for the Verordnung beside it until 26.10.2026, Kärnten's
 * „Begleitschreiben" (the same pattern, `VO_LETTER_RE` in kaernten.ts),
 * Steiermark's „Versendeschreiben", and Tirol's „Begutachtungsschreiben
 * extern" in the Informationsregister, which `tirolVoOf` keeps among the
 * documents (05.12.2026). The page still links a letter; it is only never
 * opened to find the draft (`docs/decisions/legal.md`, „A file a Land lists
 * without saying what it is…"). The archive withholds the words in
 * „-schreiben" too (`LETTER_WORD_RE` in deploy/bin/laender-archive.mjs;
 * tests/laenderTitleRules.test.ts holds the two in step).
 */
const COMPANION_RE = /gegenüberstellung|\btgü(?!\p{L})|erläuter|vorblatt|anlage|beilage|anhang|stellungnahme|folgenabschätzung|\bplan|lageplan|pläne|karte|planungsgebiet|anschreiben|begleitschreiben|versendeschreiben|begutachtungsschreiben|(?<!\p{L})akt(?!\p{L})/iu

/**
 * A document that is the draft and its Erläuterungen in one, as Burgenland
 * titles every one of them (30.10.2026): a companion by its title, and the
 * draft's text all the same. Only this exact title — a looser rule would take
 * Salzburg's separate Erläuterungen for drafts.
 */
export function isDraftWithExplanations(title: string): boolean {
  return /^Entwurf und Erläuterungen$/i.test(title.trim())
}

/**
 * The draft's own Erläuterungen among its documents, where the Land files
 * them as a document of their own — never the Vorlage's. Kärnten and Tirol
 * list the Vorlage's documents in the same record, „Regierungsvorlage,
 * Erläuterungen" (`kaernten.ts`, `tirol.ts`); the Erläuterungen section took
 * the first title with „erläuter" in it and, where the draft has none of its
 * own, would have read the Vorlage's as the draft's (20.11.2026). The one
 * rule for the section and the Begründungsvergleich (`landReasoningService.ts`).
 */
export function draftExplanationsDocument(documents: readonly LandDocument[]): LandDocument | null {
  return documents.find((d) => /^(?!Regierungsvorlage).*erläuter/i.test(d.title) && !isMailTitle(d.title)) ?? null
}

/**
 * The draft's own text among its documents. Salzburg files Erläuterungen,
 * the Textgegenüberstellung and plans as documents of their own; seven of
 * its drafts carry no draft at all, and until 23.10.2026 the first document
 * stood in for it — the comparison then read „Erläuterungen" as law text.
 */
export function draftDocument(documents: readonly LandDocument[]): LandDocument | null {
  return draftCandidates(documents)[0] ?? null
}

/**
 * A document of another station, or none of law text, that a Land lists in
 * the draft's record (20.11.2026): Kärnten and Tirol add the Vorlage's
 * documents to it, titled „Regierungsvorlage" (`kaernten.ts`, `tirol.ts`),
 * and Tirol its „Leicht Lesen". Where the Entwurf read no unit, the choice
 * by content went on to them, and Entwurf → Regierungsvorlage held Tirol's
 * 576/2026 Vorlage against itself. Never a candidate: where the Entwurf
 * cannot be read, the page says so.
 */
const NOT_THE_DRAFT_RE = /^Regierungsvorlage\b|^Leicht Lesen$/i

/**
 * A reply or a forwarded mail, by the mark its title opens with (05.12.2026):
 * Tirol's Informationsregister lists one beside a Verordnungsentwurf,
 * „AW: LW-LR-13/6/12-2026 - Verordnung … ; Begutachtungsverfahren". A file
 * whose title does not say what it is may be opened to tell whether it is
 * the draft; a mail never is (`docs/decisions/legal.md`, „A file a Land
 * lists without saying what it is…"). Never a candidate, never the
 * Erläuterungen; the page still links it as the Land lists it. Only the mark
 * with its colon: „AWG-Novelle", „WG-Sanierungsverordnung" are law titles.
 */
const MAIL_MARK_RE = /^(?:AW|WG|RE|FW|Fwd|Antwort)\s?:/i

/** Whether a document's title opens with a mail's reply or forward mark (`MAIL_MARK_RE`). */
export function isMailTitle(title: string): boolean {
  return MAIL_MARK_RE.test(title.trim())
}

/** Every document that may be the draft's own text, in the order `draftDocument` takes them: titled „Entwurf" first. */
export function draftCandidates(documents: readonly LandDocument[]): LandDocument[] {
  const candidates = documents.filter((d) => !NOT_THE_DRAFT_RE.test(d.title.trim()) && !isMailTitle(d.title) && !STATEMENT_WORD_RE.test(d.title) && (!COMPANION_RE.test(d.title) || isDraftWithExplanations(d.title)))
  return [...candidates.filter((d) => /entwurf/i.test(d.title)), ...candidates.filter((d) => !/entwurf/i.test(d.title))]
}

/** How many of a draft's candidates are read, at most, to find the one with law text in it (`draftByContent`). */
export const CONTENT_CANDIDATES = 8

/**
 * The draft among several candidates, by what it holds (14.11.2026): where
 * the reader finds no law text in the first, the first of the next that
 * holds some — read in order, at most `CONTENT_CANDIDATES`. Where none
 * does, the first stays, as before. Tirol files its covering letter as
 * „Entwurf einer Verordnung …; Begutachtung", or as the first of seven
 * „Dokument", beside the Verordnung („FS ÖRK FV Sillian VO Begutachtung",
 * „Roppen VO"); of the 17 Tirol Verordnungen of GP XXVIII with several
 * candidates, 10 read the letter or the Erläuterungen until then. The title
 * cannot decide: the letter carries the draft's name, the Verordnung an
 * abbreviation or none. A candidate that fails to be read fails the choice
 * — a document not read is not one without law text.
 */
export async function draftByContent(
  candidates: readonly LandDocument[],
  pagesOf: PagesReader = pdfPages,
): Promise<{ doc: LandDocument; url: string; pages: string[] } | null> {
  let first: { doc: LandDocument; url: string; pages: string[] } | null = null
  for (const doc of candidates.slice(0, CONTENT_CANDIDATES)) {
    const url = safeExternalUrl(doc.url)
    if (!url) continue
    const pages = await pagesOf(url)
    if (landDraftUnits(pages)?.length) return { doc, url, pages }
    first ??= { doc, url, pages }
  }
  return first
}

/**
 * The draft's own text, read (`draftByContent`) — and marked where the
 * document is evidently none (`notADraft`), if it is the only one that
 * could be the draft: the Land filed nothing else as it. Beside others,
 * none of which holds law text, the monitor cannot tell which is the
 * draft, and the page's sentence would not be true.
 */
export function draftSource(documents: readonly LandDocument[], publisher: string, pagesOf?: PagesReader): TextSource | null {
  const candidates = draftCandidates(documents)
  const doc = candidates[0]
  const url = doc ? safeExternalUrl(doc.url) : null
  if (!doc || !url) return null
  const document = { label: doc.title, url, publisher }
  return {
    document,
    read: async () => {
      if (candidates.length === 1) {
        const read = await readPdf(url, pagesOf)
        return notADraft(read) ? { ...read, notDraft: true } : read
      }
      const chosen = (await draftByContent(candidates, pagesOf))!
      const read: ReadText = { units: landDraftUnits(chosen.pages), text: chosen.pages.join('\n'), pages: chosen.pages }
      return chosen.url === url ? read : { ...read, document: { label: chosen.doc.title, url: chosen.url, publisher } }
    },
  }
}
