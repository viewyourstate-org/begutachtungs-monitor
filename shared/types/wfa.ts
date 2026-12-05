/**
 * What the ministry's Vorblatt (WFA) says about a draft's significant
 * effects: under the heading „Wesentliche Auswirkungen" the WFA tool prints
 * one of two fixed sentences, the positive one followed by the names of the
 * Wirkungsdimensionen (§ 17 Abs. 1 BHG 2013) the ministry names. The
 * ministry's statement, never the monitor's: the page quotes it and
 * attributes it to the Vorblatt (`docs/decisions/framing.md`).
 *
 * The reader is `server/utils/wfa/wirkungsdimensionen.ts`; the EU fact
 * (`EuRechtResponse`) reads the same PDF for another heading and is not
 * part of this answer.
 */
import type { TraceLink } from './common'

/**
 * The ten Wirkungsdimensionen as the WFA tool prints them after its
 * positive sentence, one per line — exactly these ten over the 248 Vorblätter
 * since 2024 (03.12.2026, `pnpm corpus:wirkungsdimensionen`), in the order
 * of how many documents name them. A line that is not one of them ends the
 * list.
 */
export const WFA_DIMENSIONS = [
  'Finanzielle Auswirkungen',
  'Kinder und Jugend',
  'Unternehmen',
  'Umwelt',
  'Gesamtwirtschaft',
  'Klima',
  'Verwaltungskosten',
  'Gleichstellung',
  'Konsumentenschutz',
  'Soziales',
] as const

export type WfaDimension = (typeof WFA_DIMENSIONS)[number]

/**
 * A Vorblatt's statement, read: the dimensions it names after „Das Vorhaben
 * hat wesentliche Auswirkungen auf folgende Wirkungsdimension(en):", in
 * document order; or its negative sentence, verbatim on one line.
 */
export type WfaReading =
  | { kind: 'named'; dimensions: WfaDimension[] }
  | { kind: 'none'; sentence: string }

/**
 * Why the row says less than a reading, as a key; the app writes the
 * sentence (`app/utils/vorblattView.ts`).
 * - `no-ris-record`: the draft could not be joined to a RIS record, where
 *   alone its Vorblatt stands.
 * - `no-vorblatt`: its record lists no Vorblatt.
 * - `no-text`: no Vorblatt has a text layer.
 * - `unknown-form`: a Vorblatt with text, and no section „Wesentliche
 *   Auswirkungen" in the form the reader knows.
 * - `partly-unread`: beside the reading, another Vorblatt of the draft
 *   could not be read.
 * - `part-unread`: beside the reading, another part of a Vorblatt (another
 *   section „Wesentliche Auswirkungen") could not be read.
 */
export type VorblattGap = 'no-ris-record' | 'no-vorblatt' | 'no-text' | 'unknown-form' | 'partly-unread' | 'part-unread'

/** GET /api/drafts/:gp/:inr/vorblatt and /api/ris-drafts/:id/vorblatt. */
export interface VorblattResponse {
  /** „Wesentliche Auswirkungen": null where nothing could be read; then `gap` says why. */
  reading: WfaReading | null
  /** Why `reading` is null or partial; it says nothing about `ziele`. */
  gap: VorblattGap | null
  /** The Vorblatt PDFs read, for the frame's credit line. */
  sources: TraceLink[]
  /** The Vorblatt's „Ziele" (05.12.2026, `vorblattZiele.ts`): the lead under a RIS record's title. Null where no Vorblatt carries them in the form read, and always for a Ministerialentwurf, whose lead is Parliament's. */
  ziele: VorblattZiele | null
}

/** A Vorblatt's section „Ziel"/„Ziele", in its words, and the PDF it was read from. */
export interface VorblattZiele {
  /** The section's own heading. */
  heading: 'Ziel' | 'Ziele'
  /** „Ziel 1: …" without its number, a wrapped line joined to its item. */
  items: string[]
  url: string
}
