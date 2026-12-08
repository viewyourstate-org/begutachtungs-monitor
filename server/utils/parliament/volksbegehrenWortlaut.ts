/**
 * What a Volksbegehren asks for, in its own words: the „Wortlaut" its
 * supporters applied for, as Parliament prints it in the Volksbegehren's
 * Beilage („N der Beilagen … Volksbegehren"), for the lead under the title
 * of its page (08.12.2026, `SummaryLead`).
 *
 * THE FORM, one in every period read: section „1." says „Die Unterstützer
 * dieses Volksbegehrens haben die Einleitung eines Verfahrens für ein
 * Volksbegehren mit folgendem Wortlaut beantragt:", then the Volksbegehren's
 * name once more, then the demand, then „Begründung:" and the reasons;
 * section „2." names the Bevollmächtigte and their deputies, private
 * persons, and „3." the Bundeswahlbehörde's finding. Taken: the demand, the
 * paragraphs between the repeated name and „Begründung:" — never further
 * than the start of section „2." or the first paragraph that speaks of a
 * Bevollmächtigter, so no name of the second section can come along. Since
 * the Volksbegehrengesetz 2018 the reasons mostly stand inside the Wortlaut,
 * without a heading, and are taken with it.
 *
 * Measured 08.12.2026 over every Volksbegehren of GP XXII–XXVIII (the
 * periods followed): 53 of 54 publish the Beilage as HTML, and the demand
 * is read on all 53; each ends before „Begründung" or section „2.". The
 * 54th (206 d.B. XXII) is a PDF only and gets no lead.
 *
 * The reasons are not taken (maintainer, 08.12.2026): a median of 2,500
 * characters and up to 79,000, quotations of third parties, and at least
 * one names a private person (2173 d.B. XXVII). `reasons` says whether the
 * demand is followed by „Begründung", so the page can say where they stand.
 *
 * PURE MODULE, relative imports only: a rule about what a document says.
 * A form not found, a demand that is empty, or a guard that fires is a
 * refusal (`WortlautRefusal`): no lead and no Wortlaut, and the page says
 * „Nicht lesbar" in „Eingelangt", because a reading failed. A Beilage not
 * read at all (a PDF only, late) is no gap: the lead is no step of the
 * procedure (as `vorblattZiele.ts`).
 */
import type { WortlautRefusal } from '../../../shared/types'
import { erlParagraphsOfHtml } from './takenUpFinder'

/** The sentence that opens the Wortlaut, whatever the line breaks. */
const WORTLAUT_OPENS = /folgende[mn]\s+Wortlaut\s+beantragt\s*:?/i

const BEVOLLMAECHTIGT = /bevollmächtigt/i

/**
 * Where the demand ends: its reasons, or the Beilage's section „2.", or a
 * Bevollmächtigter wherever named. A „2." ends it only where it or the
 * paragraph after it speaks of the Bevollmächtigte: a demand that is a
 * numbered list has a „2." of its own (Kinderrechte-Volksbegehren, 1796
 * d.B. XXVII; four of the 53 read on 08.12.2026).
 */
function endsDemand(p: string, next: string | undefined): boolean {
  if (REASONS.test(p) || BEVOLLMAECHTIGT.test(p)) return true
  return /^2\.(\s|$)/.test(p) && BEVOLLMAECHTIGT.test(next ?? '')
}

const REASONS = /^Begründung\b/i

/** The demand's paragraphs, and whether its reasons follow it. */
export interface VolksbegehrenWortlaut {
  paragraphs: string[]
  reasons: boolean
}

/** For comparing the repeated name with the title: letters and digits only, lower case, without the word „Volksbegehren". */
function nameKey(s: string): string {
  return s.toLowerCase().replace(/volksbegehren/g, '').replace(/[^\p{L}\p{N}]+/gu, '')
}

/**
 * The demand's paragraphs from the Beilage's HTML. `title` is the item's
 * title (`Volksbegehren „Essen nicht wegwerfen!“`): a first paragraph that
 * only repeats it is the name, not the demand.
 */
export function volksbegehrenWortlaut(html: string, title: string): VolksbegehrenWortlaut | null {
  return readWortlaut(erlParagraphsOfHtml(html), title).wortlaut
}

/**
 * The guards a demand passes before it is shown (08.12.2026, maintainer):
 * a new Volksbegehren's Wortlaut goes onto its page unread, so the reader
 * refuses one whose shape says the cut went wrong — no name is screened
 * for (no rule tells a name from a noun in German), but a Beilage whose
 * form changed fails safe, with the count alone on the page.
 *
 * - It ended at its boundary (Begründung, section „2.", a Bevollmächtigter),
 *   never at the end of the document: a demand that runs on has passed the
 *   Bevollmächtigte.
 * - At most `MAX_DEMAND_CHARS`: the longest of the 53 of GP XXII–XXVIII is
 *   1,123 (550 d.B. XXII).
 * - No street address, no birth date and no deputy (the Bevollmächtigte's
 *   section names them with profession and address, before 2018).
 *
 * The 53 all pass (measured 08.12.2026). A demand may name a holder of
 * public office (2079 d.B. XXVII, the Bundeskanzler); `/datenschutz#names`
 * says so.
 */
export const MAX_DEMAND_CHARS = 1500
const STREET_ADDRESS = /[A-Za-zÄÖÜäöüß-]+(?:straße|strasse|gasse|weg|platz|allee|ring|zeile)\s+\d+/i
const PERSONAL_MARKS = /\bgeb(?:\.|oren\b)|stellvertret|\bwohnhaft\b/i

/*
 * A refusal is said (08.12.2026, maintainer): logged, an issue opened by
 * the Uptime workflow, and „Nicht lesbar" on the page (`WortlautRefusal`).
 * Each means the Beilage's form is not the one read.
 */

/** The first guard a demand fails, or null where it passes all. */
function guardOf(demand: readonly string[], endedAtBoundary: boolean): WortlautRefusal | null {
  if (!endedAtBoundary) return 'no-boundary'
  const text = demand.join(' ')
  if (text.length > MAX_DEMAND_CHARS) return 'too-long'
  if (STREET_ADDRESS.test(text)) return 'address'
  if (PERSONAL_MARKS.test(text)) return 'personal'
  return null
}

/** The demand, or why it was not taken; exactly one of the two. */
interface WortlautReading {
  wortlaut: VolksbegehrenWortlaut | null
  refused: WortlautRefusal | null
}

function readWortlaut(paragraphs: readonly string[], title: string): WortlautReading {
  const refused = (why: WortlautRefusal): WortlautReading => ({ wortlaut: null, refused: why })
  const start = paragraphs.findIndex((p) => WORTLAUT_OPENS.test(p))
  if (start < 0) return refused('no-opening')
  // The demand may begin in the opening paragraph itself, after its colon.
  const rest = paragraphs[start]!.split(WORTLAUT_OPENS)[1]?.trim() ?? ''
  const following = [...(rest ? [rest] : []), ...paragraphs.slice(start + 1)]
  const demand: string[] = []
  let reasons = false
  let endedAtBoundary = false
  for (const [i, p] of following.entries()) {
    if (endsDemand(p, following[i + 1])) {
      reasons = REASONS.test(p)
      endedAtBoundary = true
      break
    }
    demand.push(p)
  }
  const key = nameKey(title)
  if (demand.length && key && nameKey(demand[0]!) === key) demand.shift()
  if (!demand.length) return refused('empty')
  const failed = guardOf(demand, endedAtBoundary)
  if (failed) return refused(failed)
  return { wortlaut: { paragraphs: demand, reasons }, refused: null }
}

// ---------------------------------------------------------------------------
// The Bundeswahlbehörde's result, for the station „Eintragung"
// ---------------------------------------------------------------------------

/**
 * The total of the Bundeswahlbehörde's result as the Beilage reprints it
 * (08.12.2026, maintainer; `docs/research/volksbegehren-eintragung.md`):
 * section „3." quotes its finding, „… folgendes Ergebnis der Eintragungen
 * … festgestellt", a table per Land whose last row is „Österreich" —
 * Stimmberechtigte, gültige Eintragungen (Unterstützungserklärungen
 * included), Beteiligung in per cent. An official announcement (§ 14, § 16
 * VoBeG 2018), so no new source: the same document as the Wortlaut.
 *
 * Measured over the 53 Beilagen of GP XXII–XXVIII (08.12.2026): read in
 * all 53, each count equal to the Innenministerium's table. The row in all 53, its
 * four cells one paragraph each, the numbers set with dots („126.767"),
 * spaces („627 559", 550 d.B. XXII) or a stray comma („6,335.137", 781
 * d.B. XXV). So every separator is dropped and the row is held against
 * itself: the share must be the count over the entitled to within a
 * hundredth, or nothing is read — a swapped column or a misread number
 * gives no figure, never a wrong one. Only the numbers are kept; the
 * section's other paragraphs (the Bevollmächtigte before it, the official
 * who signs it) are passed over.
 */
export interface VolksbegehrenResult {
  /** Gültige Eintragungen, Unterstützungserklärungen included. */
  valid: number
  /** Stimmberechtigte. */
  entitled: number
  /** Beteiligung in per cent as the Beilage prints it, „2,00". */
  share: string
}

/** „Ergebnis der Eintragungen", also broken across a line („Eintra-gungen", 345 d.B. XXVII). */
const RESULT_OPENS = /Ergebnis\s+der\s+Eintra-?\s*gungen/
const COUNT = /^\d{1,3}(?:[ .,]?\d{3})*$/
const SHARE = /^\d{1,2},\d{2}$/

function resultOf(paragraphs: readonly string[]): VolksbegehrenResult | null {
  const start = paragraphs.findIndex((p) => RESULT_OPENS.test(p))
  if (start < 0) return null
  const at = paragraphs.findIndex((p, i) => i > start && p.trim() === 'Österreich')
  if (at < 0) return null
  const [entitledCell, validCell, shareCell] = paragraphs.slice(at + 1, at + 4).map((c) => c.trim())
  if (!entitledCell || !validCell || !shareCell) return null
  if (!COUNT.test(entitledCell) || !COUNT.test(validCell) || !SHARE.test(shareCell)) return null
  const entitled = Number(entitledCell.replace(/[ .,]/g, ''))
  const valid = Number(validCell.replace(/[ .,]/g, ''))
  if (!entitled || !valid || valid > entitled) return null
  if (Math.abs((valid / entitled) * 100 - Number(shareCell.replace(',', '.'))) > 0.01) return null
  return { valid, entitled, share: shareCell }
}

/** The Bundeswahlbehörde's total from the Beilage's HTML; null where the table is not found or does not hold together. */
export function volksbegehrenResult(html: string): VolksbegehrenResult | null {
  return resultOf(erlParagraphsOfHtml(html))
}

/** What the page takes from one Beilage, read once: the demand or why it was refused, and the result. */
export interface VolksbegehrenBeilage {
  wortlaut: VolksbegehrenWortlaut | null
  /** Why no demand was taken; null where one was. */
  refused: WortlautRefusal | null
  result: VolksbegehrenResult | null
}

export function readVolksbegehrenBeilage(html: string, title: string): VolksbegehrenBeilage {
  const paragraphs = erlParagraphsOfHtml(html)
  return { ...readWortlaut(paragraphs, title), result: resultOf(paragraphs) }
}
