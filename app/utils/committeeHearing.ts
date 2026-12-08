/**
 * Whether the committee heard Auskunftspersonen, as the committee's step
 * says it (08.12.2026, `docs/research/debatte-um-entwuerfe.md` §7, decision
 * 4): „Im Ausschuss" in „Im Parlament" of a draft, a Vorlage or a motion
 * (`ParliamentStationSection`) and an Anliegen's committee steps
 * (`anliegenView`). One module of copy, so a second language replaces it.
 *
 * THREE STATES (`CommitteeHearing.heard`):
 *  - true: one sentence after the report, which is its source;
 *  - false: nothing. The report not mentioning a hearing is the weakest
 *    state it supports, and „keine Anhörung" would be a claim of absence
 *    without proof (CLAUDE.md, „Say what cannot be shown");
 *  - null: a gap sentence, its lead word by whose gap it is
 *    (`shared/utils/gaps.ts`).
 * No name and no guest list, ever (`docs/decisions/legal.md`, Privacy).
 *
 * Pure module.
 */
import type { CommitteeHearing } from '#shared/types'
import type { GapKind } from '#shared/utils/gaps'

export const COMMITTEE_HEARING_DE = {
  /** The fact, before its source. */
  heard: 'Der Ausschuss hat Auskunftspersonen angehört',
  /** The source where the report is linked in the same row. */
  byReport: ' (laut Bericht).',
  /** The source where it is not: a Petition's or Bürgerinitiative's Sammelbericht, linked by its citation. */
  bySammelbericht: { before: ' (laut Sammelbericht ', after: ').' },
  /** What a gap sentence says is not shown, after its lead word. */
  gapObject: 'ob der Ausschuss Auskunftspersonen angehört hat.',
  gapWhy: {
    unavailable: ' Der Monitor liest das aus dem Bericht des Ausschusses.',
    pdfOnly: ' Der Monitor liest das aus dem Text des Berichts, und diesen Bericht gibt es nur als PDF.',
    unreadable: ' Der Monitor liest das aus dem Text des Berichts, und dieser ließ sich nicht lesen.',
  },
} as const

/** The lead word of each reason: a failed request is Parliament's moment, a PDF-only report the monitor's rule, a text without paragraphs a reading that failed. */
const GAP_KIND: Readonly<Record<NonNullable<CommitteeHearing['unread']>, GapKind>> = {
  unavailable: 'unavailable',
  pdfOnly: 'outOfScope',
  unreadable: 'unreadable',
}

/** The sentence where the report is linked in the same row: „Der Ausschuss hat Auskunftspersonen angehört (laut Bericht)." */
export function committeeHeardDe(): string {
  return `${COMMITTEE_HEARING_DE.heard}${COMMITTEE_HEARING_DE.byReport}`
}

/**
 * The gap sentence for a report that was not read, after its lead word;
 * null where it was read (true or false) or there is no reading at all.
 */
export function committeeHearingGap(h: CommitteeHearing | null | undefined): { kind: GapKind; text: string } | null {
  if (!h || h.heard !== null) return null
  const why = h.unread ?? 'unavailable'
  return { kind: GAP_KIND[why], text: `${COMMITTEE_HEARING_DE.gapObject}${COMMITTEE_HEARING_DE.gapWhy[why]}` }
}

/** Whether the step says anything about it — the sentence or the gap — and so its „Methode" explains it. */
export function committeeHearingShown(h: CommitteeHearing | null | undefined): boolean {
  return Boolean(h && h.heard !== false)
}
