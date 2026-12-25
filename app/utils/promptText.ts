/**
 * A prompt as it is copied, taken apart for reading (`VisionPromptText`):
 * its paragraphs, each with the keyword it opens with, their lines, and the
 * addresses in them as links. Drawn from the copied text itself and not written a second
 * time, so that what one reads is what one copies (25.12.2026). Pure module.
 */

/** Words as they stand, or an address. */
export type PromptPart = string | { href: string }
/** The first line stands behind the keyword, and is empty where a list follows at once. */
export interface PromptParagraph { label: string; lines: PromptPart[][] }

/** An address ends before the bracket or the punctuation mark of the sentence it stands in. */
const ADDRESS = /(https?:\/\/[^\s()]*[^\s().,;:!?])/

export function promptParagraphs(text: string): PromptParagraph[] {
  return text.split('\n\n').map((paragraph) => {
    const colon = paragraph.indexOf(':')
    return {
      label: paragraph.slice(0, colon),
      // A capturing group keeps what it splits at, at every odd place.
      lines: paragraph.slice(colon + 1).split('\n').map((line) => line.split(ADDRESS).map((part, i) => (i % 2 ? { href: part } : part)).filter((part) => part !== '')),
    }
  })
}
