/**
 * The search description of a Ministerialentwurf's page (`useDraftSeo`),
 * out of the composable so it is tested without Nuxt (08.12.2026).
 */
import type { DescriptionBlock, DraftDetail } from '#shared/types'
import { truncate } from '#shared/utils/format'
import { fristStateDe } from './deadlines'

/** What a search result shows of a description, about. */
const SNIPPET_CHARS = 160

/**
 * The kind and the Frist first, then the Kurzinformation: „Ministerialentwurf,
 * in Begutachtung bis 16.10.2026 · …". Since 08.12.2026 the same opening as
 * the RIS record's page and a Land draft's page, so a search result says
 * whether one can still take part before it says what the draft is about.
 * Neither the number of Stellungnahmen nor the Ministerium: a search engine
 * keeps a snippet for weeks, and a count in it goes stale; the Ministerium's
 * name, up to 80 characters, would take the room the Kurzinformation needs.
 * The RIS record's page has no Kurzinformation and names the Ministerium in
 * that place (`app/pages/bund/entwuerfe/[id].vue`). Both stand in the link
 * preview (`useDraftSeo`), which is read when the link is shared.
 *
 * Headings of the Kurzinformation are structure, not content: a snippet
 * opening with the bare word „Ziel" wastes the characters a search result
 * shows. The whole is cut at 160 characters (`truncate`).
 *
 * @param description The Kurzinformation as the page holds it, whole.
 */
export function draftSearchDescriptionDe(
  d: Pick<DraftDetail, 'active' | 'deadline' | 'citation'>,
  description: readonly DescriptionBlock[],
): string {
  const frist = fristStateDe(d.active, d.deadline, 'clause')
  const prose = description
    .flatMap((b) => (b.kind === 'heading' ? [] : b.kind === 'list' ? b.items : [b.text]))
    .join(' · ')
    .replace(/\s+/g, ' ')
    .trim()
  if (prose) return truncate(`Ministerialentwurf, ${frist} · ${prose}`, SNIPPET_CHARS)
  return `Ministerialentwurf ${d.citation}, ${frist}: Stellungnahmen und weiterer Verlauf.`
}
