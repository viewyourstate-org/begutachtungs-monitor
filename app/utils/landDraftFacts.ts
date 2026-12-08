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

/**
 * The Land's own Textgegenüberstellung among the draft's documents, by its
 * title (Kärnten, Tirol: 23.10.2026); a Regierungsvorlage's is not the
 * draft's. Null where the Land lists none.
 */
export function landTguDocument(documents: readonly LandDocument[]): LandDocument | null {
  return documents.find((d) => /gegenüberstellung|\bTGÜ/i.test(d.title) && !/^Regierungsvorlage\b/.test(d.title)) ?? null
}
