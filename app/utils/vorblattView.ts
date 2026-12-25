/**
 * The row „Wesentliche Auswirkungen" of „Der Entwurf" (`EntwurfFrame`), as
 * words: what the ministry's Vorblatt says about the draft's significant
 * effects, in its own terms and attributed to it.
 *
 * WHOSE STATEMENT. Every sentence is the ministry's, said in its Vorblatt:
 * the names of the Wirkungsdimensionen as the WFA tool prints them, or its
 * negative sentence quoted whole. „Keine wesentlichen Auswirkungen" is the
 * ministry's finding under a legal threshold (§ 17 Abs. 1 BHG 2013), not a
 * finding that a draft affects nobody: the sentence is never paraphrased
 * and „wesentlich" never dropped. No colour, no icon, no badge, and no
 * sentence in the monitor's own voice about an effect
 * (`docs/decisions/framing.md`, „The row „Wesentliche Auswirkungen"").
 *
 * WHAT IS MISSING is said through the gap sentences (`gapDe`), never left
 * as an absent row: a reader must be able to tell „the ministry says none"
 * from „not read".
 *
 * Pure: the component renders what this returns, the tests read it without
 * a page. Copy in one place (`VORBLATT_DE`).
 */
import type { TraceLink, VorblattGap, VorblattResponse } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'

/** The answer of `/vorblatt`, or `'failed'` where the request failed (`useVorblatt`). */
export type VorblattFact = VorblattResponse | 'failed'

export const VORBLATT_DE = {
  /** The row's title: the Vorblatt's own heading. */
  title: 'Wesentliche Auswirkungen',
  /** Before the names, which follow as the WFA prints them. */
  named: 'Das Ministerium nennt im Vorblatt:',
  /** Before the ministry's negative sentence, quoted whole. */
  none: 'Das Ministerium schreibt im Vorblatt:',
  /** The credit line's name for one Vorblatt; with several, numbered. */
  source: 'Vorblatt',
  gaps: {
    'no-ris-record': gapDe('unreadable', 'Der Entwurf ließ sich keinem Eintrag im RIS zuordnen; nur von dort liest der Monitor das Vorblatt.'),
    'no-vorblatt': gapDe('unreadable', 'Im RIS-Eintrag dieses Entwurfs findet der Monitor kein Vorblatt.'),
    'no-text': gapDe('unreadable', 'Das Vorblatt dieses Entwurfs hat keinen lesbaren Text.'),
    'unknown-form': gapDe('unreadable', 'Im Vorblatt dieses Entwurfs findet der Monitor keine Angabe zu wesentlichen Auswirkungen in der Form, die er liest.'),
    'partly-unread': gapDe('unreadable', 'ein weiteres Vorblatt dieses Entwurfs.'),
    'part-unread': gapDe('unreadable', 'ein weiterer Teil des Vorblatts dieses Entwurfs.'),
  } satisfies Record<VorblattGap, string>,
  /** The request failed, as the page says it for its other late blocks. */
  failed: gapDe('unavailable', 'das Vorblatt dieses Entwurfs.'),
} as const

/** The row's value: the ministry's statement, a gap sentence under it, or both. */
export interface VorblattRowView {
  /** „Das Ministerium nennt im Vorblatt: Finanzielle Auswirkungen, Kinder und Jugend."; null where nothing was read. */
  text: string | null
  /** A gap sentence with its lead word (`GapNote`); null where everything was read. */
  gap: string | null
}

/** The row, or null while the answer is on its way — then the frame has no row. */
export function vorblattRowView(fact: VorblattFact | null | undefined): VorblattRowView | null {
  if (!fact) return null
  if (fact === 'failed') return { text: null, gap: VORBLATT_DE.failed }
  const r = fact.reading
  const text = !r
    ? null
    : r.kind === 'named'
      ? `${VORBLATT_DE.named} ${r.dimensions.join(', ')}.`
      : `${VORBLATT_DE.none} „${r.sentence}“`
  const gap = fact.gap ? VORBLATT_DE.gaps[fact.gap] : null
  return text || gap ? { text, gap } : null
}

/** The Vorblatt PDFs for the frame's credit line, linked: „Vorblatt", or „Vorblatt 1", „Vorblatt 2". */
export function vorblattSourceLinks(fact: VorblattFact | null | undefined): TraceLink[] {
  if (!fact || fact === 'failed') return []
  const many = fact.sources.length > 1
  return fact.sources.map((s, i) => ({ label: many ? `${VORBLATT_DE.source} ${i + 1}` : VORBLATT_DE.source, url: s.url }))
}
