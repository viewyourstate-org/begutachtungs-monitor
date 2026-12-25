/**
 * A Land's own summary of a draft („Kurzinformation des Landes") as the
 * blocks `DraftDescription` draws, so the source's summary has one face on
 * both page kinds (03.12.2026).
 *
 * Why the shape: the reader (`parseOoeDetail`,
 * `server/utils/laender/oberoesterreich.ts`) returns the Kurzinformation as
 * its list items, or, where the Land wrote one paragraph and no list, that
 * paragraph as the single entry. Drawn as list items, a paragraph showed as
 * one bullet (`/laender/oberoesterreich/entwuerfe/2026-16126`). So one entry is a
 * paragraph, two or more are a list, none is nothing.
 *
 * Pure: no Vue, no Nuxt.
 */
import type { DescriptionBlock } from '#shared/types'

export function landSummaryBlocks(summary: readonly string[] | null | undefined): DescriptionBlock[] {
  if (!summary?.length) return []
  if (summary.length === 1) return [{ kind: 'paragraph', text: summary[0]! }]
  return [{ kind: 'list', items: [...summary] }]
}
