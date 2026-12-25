/**
 * What of a copied text a button can say again, as its tooltip and in the
 * status a screen reader hears (`CopyButton`, `useClipboardCopy`): a line, an
 * address or a citation. Not a text of several lines: the prompts on
 * `/vision` covered the page as a tooltip and were read out for minutes
 * (25.12.2026). Pure module.
 */
export const repeatable = (text: string): string | undefined => (text.includes('\n') ? undefined : text)
