/**
 * Which law of RIS to ask for an item of Parliament, where it links none
 * and to check a link it sets (`kundmachungOfItem`): the
 * query by the exact key of period and item (`findBgblIForItem`), shared by
 * the item's page (`enactmentOfItem`) and the comparison's station
 * „Bundesgesetzblatt" (`lawDiffService`, 22.12.2026).
 *
 * PURE MODULE — relative imports only, so vitest runs it directly.
 *
 * Asked only where a Kundmachung can exist: a „Beschluss im Nationalrat" in
 * the record, or a status that means one (`5`, `4`). From that day on (else
 * the day the caller names, else the item's arrival, `einlangen`), because
 * a law is promulgated after its Beschluss.
 * The key is the item's kind's: a Vorlage's (`Regierungsvorlage`), an
 * Antrag's (`Initiativantrag`), a committee's own motion's by its report
 * (`committeeMotion`, `committeeMotionsOfRecord`). A record that names the
 * item is its Kundmachung, so the lookup names that law or none, and a
 * link of Parliament's to another law is set aside. Not for a treaty's Vorlage, whose Kundmachung is in Teil
 * III or I by another key (`findBgblForTreaty`).
 */
import { bgblShortDe } from '../../../shared/utils/citations'
import { STATUS_AT_BUNDESRAT, STATUS_FINISHED } from '../../../shared/utils/draftStations'
import { findHouseDecisionDate, type RawPhase } from '../parliament/detailJson'

export interface RisBgblQuery {
  gp: string
  item: { ityp: 'I' | 'A'; inr: number; committeeMotion: boolean }
  /** The first day a Kundmachung can carry, ISO. */
  from: string
}

export function risBgblQueryOf(
  item: { gp: string; ityp: string; inr: number },
  date: string | null,
  content: { doktyp?: string | null; einlangen?: unknown; phase?: RawPhase[] | null; status?: { number?: unknown } | null } | null | undefined,
): RisBgblQuery | null {
  if (item.ityp !== 'I' && item.ityp !== 'A') return null
  const decidedAt = findHouseDecisionDate(content?.phase)
  const status = content?.status?.number == null ? null : String(content.status.number)
  if (!decidedAt && status !== STATUS_FINISHED && status !== STATUS_AT_BUNDESRAT) return null
  const arrived = typeof content?.einlangen === 'string' && /^\d{4}-\d{2}-\d{2}/.test(content.einlangen) ? content.einlangen.slice(0, 10) : null
  const from = decidedAt ?? date ?? arrived
  if (!from) return null
  return { gp: item.gp, item: { ityp: item.ityp, inr: item.inr, committeeMotion: content?.doktyp === 'BUA' }, from }
}

/**
 * Whether RIS sets aside a Kundmachung Parliament's link or the Einspruch
 * named (22.12.2026): RIS names the item by its key, and only on other
 * laws. The one rule for the comparison (`kundmachungOfItem`), the item's
 * and the draft's page (`draftDetail.ts`) and „Geltende Fassung". Held by
 * Teil, number and year, whatever spelling each side writes; a link that
 * reads as no number, and a RIS answer without the item's issues (none,
 * or a treaty's lookup), disprove nothing. 3654/A XXVII: Parliament links
 * BGBl. I Nr. 162/2022 (AVRAG), RIS names the Antrag on 162/2023
 * (Nachtschwerarbeitsgesetz).
 */
export function risSetsAsideLink(linked: string, ris: { named?: readonly string[] } | null | undefined): boolean {
  const key = bgblShortDe(linked)
  if (!key || !ris?.named?.length) return false
  return !ris.named.some((n) => bgblShortDe(n) === key)
}
