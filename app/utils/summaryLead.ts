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
import type { DescriptionBlock, VorblattZiele } from '#shared/types'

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
  // The section's units in order, each with the separator before it: „ · " after a list item, so the
  // boundary of an item stays visible whatever follows it; a space after a
  // paragraph, which ends in its own punctuation or introduces what follows.
  const units: { text: string; sep: string; item: boolean }[] = []
  const sepAfter = () => (units.at(-1)?.item ? ' · ' : ' ')
  for (const block of label === null ? blocks : blocks.slice(1)) {
    if (block.kind === 'heading') break
    if (block.kind === 'list') {
      for (const text of block.items.map((i) => i.trim()).filter(Boolean)) units.push({ text, sep: sepAfter(), item: true })
    } else if (block.text.trim()) {
      units.push({ text: block.text.trim(), sep: sepAfter(), item: false })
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

/**
 * The lead's link name where it leads to a section of the same page: the
 * visible „mehr" first (WCAG 2.5.3), then where it goes (2.4.4). The page
 * passes the heading the section itself carries, from one constant.
 */
export function leadLinkNameDe(section: string): string {
  return `Mehr unter „${section}“`
}

/** The lead's link on a RIS record's page, which opens the Vorblatt: its visible words, which name the source, and its accessible name. */
export const VORBLATT_LEAD_LINK_TEXT_DE = 'mehr im Vorblatt'
export const VORBLATT_LEAD_LINK_DE = 'Mehr im Vorblatt des Ministeriums (PDF, neues Fenster)'

/**
 * A RIS record's lead from its Vorblatt's goals (`vorblattZiele.ts`), and the
 * PDF they were read from, which „mehr" opens; null without goals.
 */
export function vorblattLead(ziele: VorblattZiele | null | undefined): { lead: SummaryLead; href: string } | null {
  if (!ziele) return null
  const lead = summaryLead([{ kind: 'heading', text: ziele.heading }, { kind: 'list', items: ziele.items }])
  return lead ? { lead, href: ziele.url } : null
}
