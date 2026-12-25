/**
 * A prompt as it is copied, and the same taken apart for reading
 * (`VisionPromptText`): its paragraphs, each with the keyword it opens with,
 * their lines, and the addresses in them as links. What is read is drawn from
 * the copied text itself and not written a second time, so that what one
 * reads is what one copies (25.12.2026). Pure module.
 */

/** The text to copy: each paragraph after its keyword. One without words is left out. */
export function promptText(absaetze: readonly (readonly [stichwort: string, text: string | undefined])[]): string {
  return absaetze.filter(([, text]) => text).map(([stichwort, text]) => `${stichwort}:${text!.startsWith('\n') ? '' : ' '}${text}`).join('\n\n')
}
/** A list in it, each item on a line of its own; what is not there is left out. */
export const promptListe = (...punkte: readonly (string | false | undefined)[]): string => punkte.filter(Boolean).map((p) => `\n- ${p}`).join('')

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
