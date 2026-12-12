/**
 * What a Land's draft page shows where the Land publishes a thing the
 * monitor does not read (08.12.2026, maintainer): a row of a facts frame
 * saying where it stands, with the link, not a „Nicht im Monitor" sentence
 * (`docs/decisions/ui.md`, „What exists elsewhere is a row of the facts
 * frame"). Decided here, not in the template, so the conditions are tested.
 *
 * Pure: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { LandConsultation, LandDocument } from '#shared/types'
import { formatDateDe } from '#shared/utils/format'
import type { GapKind } from '#shared/utils/gaps'

/** A facts frame's row; the page fills the value of a row without `text` (`FactList`). */
export interface LandFactRow {
  key: string
  title: string
  text?: string
}

/**
 * Steiermark's Frist (07.12.2026): on the Landtag's page, which is the
 * draft's own here, and not in the interface the monitor reads — while the
 * Begutachtung may run (`fristUnknown: 'outOfScope'`) and for a closed
 * period's draft with its start (`fristGap: 'outOfScope'`). A Frist the
 * page has, Tirol's register without one (`'notPublished'`) and a closed
 * draft whose Land names none stay as they are.
 */
export function landFristElsewhere(d: Pick<LandConsultation, 'deadline' | 'fristUnknown' | 'fristGap' | 'startedAt'>): boolean {
  if (d.deadline) return false
  if (d.fristUnknown) return d.fristUnknown === 'outOfScope'
  return !!d.startedAt && d.fristGap === 'outOfScope'
}

/** Its rows: the start where known, then the Frist, whose value the page links to the draft's page. */
export function landFristElsewhereRows(d: Pick<LandConsultation, 'startedAt'>): LandFactRow[] {
  return [
    ...(d.startedAt ? [{ key: 'beginn', title: 'Beginn der Begutachtung', text: `am ${formatDateDe(d.startedAt)}` }] : []),
    { key: 'frist', title: 'Begutachtungsfrist' },
  ]
}

/** A row whose value is a gap: what the Land does not name, in the row where it would stand (`GapNote`). */
export interface LandGapRow extends LandFactRow {
  gap?: { kind: GapKind; text: string }
}

/**
 * The Begutachtung's frame where the Land names no Frist and no other row
 * says where it stands (12.12.2026): what the Land does give, and the Frist's
 * row holding the gap — a gap is a row of its step's frame, never a sentence
 * beside it. Until then each case was a paragraph of its own. Null where a
 * Frist stands (`fristFact`) or stands elsewhere (`landFristElsewhereRows`).
 */
export function landFristGapRows(
  d: Pick<LandConsultation, 'deadline' | 'fristUnknown' | 'fristGap' | 'startedAt' | 'runBy' | 'placedAt'>,
): LandGapRow[] | null {
  if (d.deadline || landFristElsewhere(d)) return null
  const frist = (text: string): LandGapRow => ({ key: 'frist', title: 'Begutachtungsfrist', gap: { kind: 'notPublished', text } })
  // Tirol's Verordnungen: the register they are published in has no field for the Frist.
  if (d.fristUnknown) {
    return [
      ...(d.startedAt ? [{ key: 'veroeffentlicht', title: 'Veröffentlicht', text: `am ${formatDateDe(d.startedAt)} im Informationsregister` }] : []),
      frist('das Land nennt sie im Informationsregister nicht; wenn überhaupt, steht sie im Begutachtungsschreiben unter den Dokumenten. Ob der Entwurf noch offen ist, sagt der Monitor deshalb nicht.'),
    ]
  }
  // A closed draft read from a register keeps its start and not its Frist (Salzburg).
  if (d.startedAt) {
    return [
      { key: 'beginn', title: 'Beginn der Begutachtung', text: `am ${formatDateDe(d.startedAt)}` },
      frist('das Land nennt sie nicht mehr.'),
    ]
  }
  // The Landtag's own Begutachtung (Kärnten, § 18a K-LTGO): who runs it is a fact, the dates are the Land's gap.
  if (d.runBy === 'landtag') {
    const on = d.placedAt ? ` am ${formatDateDe(d.placedAt)}` : ''
    return [
      { key: 'gefuehrt', title: 'Geführt von', text: `dem Landtag. Sein Ausschuss hat den Antrag${on} in Begutachtung geschickt, versandt hat ihn der Verfassungsdienst.` },
      frist('das Land nennt weder Beginn noch Frist.'),
    ]
  }
  return [frist(`das Land nennt weder Beginn noch Frist dieser Begutachtung${d.placedAt ? '; in der Liste steht der Entwurf beim Datum seiner Regierungsvorlage' : ''}.`)]
}

/**
 * The Land's own Textgegenüberstellung among the draft's documents, by its
 * title (Kärnten, Tirol: 23.10.2026); a Regierungsvorlage's is not the
 * draft's. Null where the Land lists none.
 */
export function landTguDocument(documents: readonly LandDocument[]): LandDocument | null {
  return documents.find((d) => /gegenüberstellung|\bTGÜ/i.test(d.title) && !/^Regierungsvorlage\b/.test(d.title)) ?? null
}
