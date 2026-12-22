/**
 * Which Kundmachung an item of Parliament reached, and by which route —
 * the station „Bundesgesetzblatt" of the § comparison (`lawDiffService`)
 * and the measurement of it (`pnpm harness:bgbl-reach`), one function for
 * both (22.12.2026).
 *
 * In this order, each only where the one before named none:
 *  1. Parliament's own link on the item (`status.bgbllinks`);
 *  2. the Bundesrat's Einspruch, whose item carries the link after a
 *     Beharrungsbeschluss or a changed decision (`bgblViaObjection`,
 *     14.11.2026);
 *  3. RIS by the item's exact key (`risBgblQueryOf`, 22.12.2026): a
 *     record that names the item is its Kundmachung, so it finds that law
 *     or none. Only after a Beschluss; never for a treaty's Vorlage, which
 *     the comparison reads no law text of.
 *
 * A step that throws ends the search: the answer says so (`failed`), and
 * the caller decides what a lookup that did not answer means for it (the
 * comparison throws for the pair against the law and serves every other
 * pair unstored). „None" is an answer only where no step failed.
 */
import type { ProcedureRoot } from '#shared/types'
import { bgblViaObjection } from '../parliament/bundesratObjection'
import { extractBgblLink, type RawPhase } from '../parliament/detailJson'
import { treatyKindOf } from '../parliament/vorlageDetailAssembly'
import { findBgblIForItem } from '../ris/bgblService'
import { risBgblQueryOf } from '../ris/bgblRisKey'

export type KundmachungRoute = 'parlament' | 'einspruch' | 'ris'

export interface KundmachungOfItem {
  /** „Bundesgesetzblatt I Nr. 11/2020"; null where no route named one. */
  number: string | null
  /** The route that named it; null with `number`. */
  via: KundmachungRoute | null
  /** A step that did not answer; the search stopped there. */
  failed: unknown
  /** Whether the search came to RIS: a Beschluss, no treaty, nothing named before. */
  askedRis: boolean
}

type ItemContent = Parameters<typeof risBgblQueryOf>[2] & Parameters<typeof treatyKindOf>[0] & {
  status?: { number?: unknown; bgbllinks?: Parameters<typeof extractBgblLink>[0] } | null
  phase?: RawPhase[] | null
}

export async function kundmachungOfItem(item: ProcedureRoot, content: ItemContent | null | undefined, date: string | null): Promise<KundmachungOfItem> {
  const linked = extractBgblLink(content?.status?.bgbllinks)?.number ?? null
  if (linked) return { number: linked, via: 'parlament', failed: null, askedRis: false }
  try {
    const objection = (await bgblViaObjection(item, content?.phase))?.number ?? null
    if (objection) return { number: objection, via: 'einspruch', failed: null, askedRis: false }
  } catch (err) {
    return { number: null, via: null, failed: err, askedRis: false }
  }
  const query = treatyKindOf(content) ? null : risBgblQueryOf(item, date, content)
  if (!query) return { number: null, via: null, failed: null, askedRis: false }
  try {
    const ris = (await findBgblIForItem(query.gp, query.item, query.from))?.number ?? null
    return { number: ris, via: ris ? 'ris' : null, failed: null, askedRis: true }
  } catch (err) {
    return { number: null, via: null, failed: err, askedRis: true }
  }
}
