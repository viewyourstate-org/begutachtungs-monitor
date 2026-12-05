/**
 * The first lines of the source's own summary of a draft, as the lead under
 * a draft page's title (05.12.2026, maintainer's request: a reader who does
 * not want to read much sees in a few lines what the draft is about).
 *
 * Which part: the summary's first section, which on a Ministerialentwurf is
 * Parliament's „Ziel"/„Ziele" — the why, in the fewest words. Measured on
 * 05.12.2026 over 20 drafts of GP XXVIII (every tenth or so, 1 to 165/ME):
 * all 20 open with „Ziel" or „Ziele", 55 to 438 characters, most under 300.
 * „Inhalt", the second section, is longer (54 to 1,158) and a list of
 * measures, not a sentence of purpose. Where the summary has no heading (a
 * Land's Kurzinformation, a few drafts such as 13/ME), the whole of it.
 *
 * How much: whole units, a list item or a paragraph, while they fit in
 * `LEAD_CHARS`; at least the first, cut at a word where it alone is longer.
 * Cut here, not by CSS (05.12.2026, maintainer): the link „mehr" stands at
 * the end of the text, in its line, and a CSS cut would hide it under its
 * ellipsis. The cost: the length does not follow the screen — 160
 * characters are about two lines on a laptop and four on a phone.
 *
 * The words are the source's, list items joined with „ · ", paragraphs with
 * a space. The label is the source's own heading, never ours; with no
 * heading there is no label.
 *
 * Pure: no Vue, no Nuxt.
 */
import type { DescriptionBlock } from '#shared/types'

export const LEAD_CHARS = 160

export interface SummaryLead {
  /** The source's heading of the part shown („Ziele"), or null. */
  label: string | null
  text: string
  /** Whether the section goes on beyond `text`. */
  cut: boolean
}

export function summaryLead(blocks: readonly DescriptionBlock[]): SummaryLead | null {
  const first = blocks[0]
  if (!first) return null
  const label = first.kind === 'heading' ? first.text.replace(/:\s*$/, '').trim() : null
  // The section's units in order, each with the separator that joins it to the one before.
  const units: { text: string; sep: string }[] = []
  for (const block of label === null ? blocks : blocks.slice(1)) {
    if (block.kind === 'heading') break
    if (block.kind === 'list') {
      block.items.map((i) => i.trim()).filter(Boolean).forEach((text, n) => units.push({ text, sep: n === 0 ? ' ' : ' · ' }))
    } else if (block.text.trim()) {
      units.push({ text: block.text.trim(), sep: ' ' })
    }
  }
  if (!units.length) return null
  let text = units[0]!.text
  let taken = 1
  while (taken < units.length && text.length + units[taken]!.sep.length + units[taken]!.text.length <= LEAD_CHARS) {
    text += units[taken]!.sep + units[taken]!.text
    taken += 1
  }
  let cut = taken < units.length
  if (text.length > LEAD_CHARS) {
    const space = text.lastIndexOf(' ', LEAD_CHARS)
    text = text.slice(0, space > 0 ? space : LEAD_CHARS).replace(/[\s,;:·–-]+$/, '')
    cut = true
  }
  return { label: label || null, text, cut }
}
