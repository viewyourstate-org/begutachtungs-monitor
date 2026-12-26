/**
 * What a Land's draft says, read once for every fact drawn from it: the
 * Erläuterungen' reading with the pages it opened, and the draft's own
 * text where that is a document of its own.
 *
 * TWO CALLERS, ONE READ. The EU fact (`eu/landEuService.ts`) and the Bund
 * fact (`bund-land/landBundesrechtService.ts`) read the same pages — the
 * draft page asks both endpoints after its first paint, the prewarm build
 * reads both facts of a draft one after the other. Neither PDF bytes nor
 * pages are cached anywhere else, so without this step each fact fetched
 * the Land's PDFs on its own — at one request a second where a Land's
 * firewall paces us. Here the read is held briefly: the promise while it
 * runs (two concurrent callers share it), the answer a few minutes after.
 *
 * SMALL ON PURPOSE. The pages of a draft are tens to hundreds of kB; the
 * memo holds a handful of drafts and drops them after minutes. It is not a
 * cache of the Länder's documents — the facts' own caches are
 * (`land-eu-recht-4`, `land-bundesrecht-2`).
 */
import type { LandCode, LandExplanationsResponse } from '#shared/types'
import { landReplaced } from '#shared/utils/landReplaced'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { storageKeyOf } from '../cache/key'
import type { LandEuInput } from '../eu/landEuReading'
import { readLandExplanations } from './landExplanationsRead'
import { heldReads } from '../cache/held'
import { pdfPages } from './texts/read'
import type { LandDraftRecord } from './texts/stations'

export interface LandDraftTexts {
  /** The Erläuterungen' answer, as their section reads them. */
  erl: LandExplanationsResponse
  /** What the facts read: the documents, the pages, the Erläuterungen' parts, the draft's text. */
  input: LandEuInput
  /** False where the draft's PDF was asked for and did not arrive — no fact from it is stored. */
  complete: boolean
}

const held = heldReads<LandDraftTexts>({ ms: 5 * 60 * 1000, max: 8 })

/** The draft's documents as one token: a replaced document has a new URL, so a new token. */
function documentsKey(detail: LandDraftRecord): string {
  return detail.draft.documents.map((d) => d.url).sort().join(' ')
}

/** The key: the Land and the documents read, so a replaced document is a new read. */
function keyOf(land: LandCode, detail: LandDraftRecord): string {
  return `${land}|${documentsKey(detail)}`
}

/**
 * The cache key of a reading drawn from a Land's draft: its number and the
 * documents as the Land links them now. Keyed by the number alone, a
 * reading kept for a day carried a replaced document's old URL that long,
 * a URL the Land no longer links (`docs/decisions/foundations.md`,
 * Vorarlberg, 11.12.2026).
 */
export function landDraftCacheKey(land: LandCode, number: string, detail: LandDraftRecord): string {
  return storageKeyOf(`${land}-${number}|${documentsKey(detail)}`)
}

async function read(land: LandCode, detail: LandDraftRecord): Promise<LandDraftTexts> {
  const r = await readLandExplanations(land, detail)
  const erl = r.response
  // The draft's text: read with the Erläuterungen, or — where they could
  // not be parsed and the draft is a document of its own — now, once.
  let complete = !r.draftFailed
  let draftPages = r.draftUrl ? r.pages.get(r.draftUrl) ?? null : null
  if (r.draftUrl && !draftPages && !r.draftFailed) {
    draftPages = await pdfPages(r.draftUrl).catch(() => {
      complete = false
      return null
    })
  }
  return {
    erl,
    complete,
    input: {
      land,
      documents: detail.draft.documents.map((d) => ({ title: d.title, url: safeExternalUrl(d.url) ?? d.url })),
      pages: r.pages,
      explanations: { available: erl.available, general: erl.general, particular: erl.particular, url: erl.document?.url ?? null },
      draft: { url: r.draftUrl, pages: draftPages, ...(landReplaced(detail).draft ? { replaced: true as const } : {}) },
    },
  }
}

/** The texts of one Land draft, shared by the facts drawn from it (`heldReads`). */
export function readLandDraftTexts(land: LandCode, detail: LandDraftRecord): Promise<LandDraftTexts> {
  return held.of(keyOf(land, detail), () => read(land, detail))
}
