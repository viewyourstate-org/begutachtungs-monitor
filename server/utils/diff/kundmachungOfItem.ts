/**
 * Which Kundmachung an item of Parliament reached, and by which route —
 * the station „Bundesgesetzblatt" of the § comparison (`lawDiffService`)
 * and the measurement of it (`pnpm harness:bgbl-reach`), one function for
 * both (22.12.2026).
 *
 * Steps 1 and 2 each only where the one before named none; step 3 after
 * every Beschluss, to find a law or to check the one named (below):
 *  1. Parliament's own link on the item (`status.bgbllinks`);
 *  2. the Bundesrat's Einspruch, whose item carries the link after a
 *     Beharrungsbeschluss or a changed decision (`bgblViaObjection`,
 *     14.11.2026);
 *  3. RIS by the item's exact key (`risBgblQueryOf`, 22.12.2026): a
 *     record that names the item is its Kundmachung, so it finds that law
 *     or none. Only after a Beschluss; never for a treaty's Vorlage, which
 *     the comparison reads no law text of.
 *
 * RIS is asked after a Beschluss even when step 1 or 2 named a law
 * (22.12.2026): Parliament's link can point at an unrelated law (3654/A
 * XXVII links BGBl. I Nr. 162/2022, the AVRAG, while RIS names the Antrag
 * on 162/2023, the Nachtschwerarbeitsgesetz; 4068/A and 1698/A XXVII the
 * same; found by `pnpm harness:bgbl-reach`, `abweichend`), and the
 * comparison then counted the other law's §§ as „neu". Where RIS names the
 * item on other laws only, its earliest one is taken (`via: 'ris'`,
 * `overrode` keeps the link set aside). Where RIS names the linked law
 * too, or names none (a record RIS keys late or never), or does not
 * answer, the link stands as before: only a record naming the item on
 * another law disproves it.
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
import { bgblShortDe } from '#shared/utils/citations'

export type KundmachungRoute = 'parlament' | 'einspruch' | 'ris'

export interface KundmachungOfItem {
  /** „Bundesgesetzblatt I Nr. 11/2020"; null where no route named one. */
  number: string | null
  /** The route that named it; null with `number`. */
  via: KundmachungRoute | null
  /** A step that did not answer; the search stopped there. */
  failed: unknown
  /** Whether the search came to RIS: a Beschluss, no treaty. */
  askedRis: boolean
  /** The law Parliament's link or the Einspruch named, set aside because RIS names the item on another. */
  overrode?: string
  /** A law was named, and RIS did not answer the check of it: served, never stored. */
  unchecked?: true
}

type ItemContent = Parameters<typeof risBgblQueryOf>[2] & Parameters<typeof treatyKindOf>[0] & {
  status?: { number?: unknown; bgbllinks?: Parameters<typeof extractBgblLink>[0] } | null
  phase?: RawPhase[] | null
}

export async function kundmachungOfItem(item: ProcedureRoot, content: ItemContent | null | undefined, date: string | null): Promise<KundmachungOfItem> {
  let named: { number: string; via: 'parlament' | 'einspruch' } | null = null
  const linked = extractBgblLink(content?.status?.bgbllinks)?.number ?? null
  if (linked) named = { number: linked, via: 'parlament' }
  else {
    try {
      const objection = (await bgblViaObjection(item, content?.phase))?.number ?? null
      if (objection) named = { number: objection, via: 'einspruch' }
    } catch (err) {
      return { number: null, via: null, failed: err, askedRis: false }
    }
  }
  const query = treatyKindOf(content) ? null : risBgblQueryOf(item, date, content)
  if (!query) return named ? { ...named, failed: null, askedRis: false } : { number: null, via: null, failed: null, askedRis: false }
  let ris: Awaited<ReturnType<typeof findBgblIForItem>>
  try {
    ris = await findBgblIForItem(query.gp, query.item, query.from)
  } catch (err) {
    // A check that did not answer disproves nothing: the named law stands,
    // unchecked, so the caller does not keep it.
    return named ? { ...named, failed: null, askedRis: true, unchecked: true } : { number: null, via: null, failed: err, askedRis: true }
  }
  if (named) {
    // Compared by Teil, number and year, whatever spelling each side
    // writes („BGBl. I Nr. 5/2026", „Bundesgesetzblatt I Nr. 5/2026"); a
    // link that reads as no number is not disproved.
    const linked = bgblShortDe(named.number)
    if (ris && linked && !ris.named.some((n) => bgblShortDe(n) === linked)) {
      return { number: ris.number, via: 'ris', failed: null, askedRis: true, overrode: named.number }
    }
    return { ...named, failed: null, askedRis: true }
  }
  return { number: ris?.number ?? null, via: ris ? 'ris' : null, failed: null, askedRis: true }
}
