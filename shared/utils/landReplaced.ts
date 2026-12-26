/**
 * A document the Land links under a draft whose address holds another
 * draft's file today (`LandDraftDetail.documentsReplaced`, Oberösterreich,
 * 26.12.2026): where the page says so. Each one is said in exactly one
 * place, the section „Was das Land begründet" or a row beside the list of
 * documents, so both ask here (`readLandExplanations` on the server,
 * `landDocumentGapRows` on the page).
 */
import type { LandDocument, LandDraftDetail } from '../types'

/** The one sentence for it, after what is missing. */
export const DOCUMENT_REPLACED_DE = 'unter der Adresse, die das Land dafür nennt, steht heute ein Dokument zu einem anderen Entwurf.'

const isExplanations = (title: string) => /erläuter/i.test(title)

export interface LandReplaced {
  /** The draft's own text is gone, and no other version of it is listed: nothing can be read from it. */
  draft: boolean
  /** The Erläuterungen are gone and none are left: their section says it. */
  explanations: boolean
  /** The titles that get a row beside the documents: every other one. */
  rows: string[]
}

export function landReplaced(detail: { draft: { documents: readonly Pick<LandDocument, 'title'>[] } } & Pick<LandDraftDetail, 'documentsReplaced'>): LandReplaced {
  const gone = detail.documentsReplaced ?? []
  const left = detail.draft.documents.map((d) => d.title)
  const explanations = gone.some(isExplanations) && !left.some(isExplanations)
  return {
    draft: gone.some((title) => !isExplanations(title)) && !left.some((title) => /^Entwurf\b/.test(title)),
    explanations,
    rows: explanations ? gone.filter((title) => !isExplanations(title)) : gone,
  }
}
