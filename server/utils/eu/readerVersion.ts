/**
 * The version of what the EU readers say.
 *
 * The EU map keeps every draft's fact on disk (`euMapStore.ts`), and a fact
 * on disk outlives the code that read it: a reader that learns a new
 * Vorblatt sentence, a new citation form or a sharper D4 changes what a
 * stored fact would say today, and nothing in the stored fact shows it.
 *
 * **Bump this number in the same commit as any change under
 * `server/utils/eu/` (or a reader they call: the Länder' Erläuterungen,
 * the draft's law-text parse) that changes what a fact says** — a marker,
 * an act, `isNew`, a date. The store is then dropped whole on its next read
 * and the next prewarm reads every draft again. A change that only moves
 * code, or adds a test, does not bump it.
 *
 * Still 8 after the Land draft's reader changed on 26.12.2026
 * (`laender/draftPdfLaw.ts`): old against new, no fact of the 419 cached Land
 * drafts of GP XXVIII moves. Every one of the 1,973 cached Land PDFs read as
 * if it were a draft, five say something else, all of them
 * Textgegenüberstellungen of Kärnten's, which no fact reads as the law text
 * (`draftCandidates`).
 *
 * PURE MODULE — no imports at all.
 */
export const EU_READER_VERSION = 8
