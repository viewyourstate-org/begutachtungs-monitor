/**
 * What „Im Parlament" and „Im Bundesgesetzblatt" are drawn with for an item
 * that came to the Nationalrat by itself — a Regierungsvorlage without a
 * draft, a motion, a treaty — named once (22.12.2026).
 *
 * Two pages draw these sections for such an item: its own page
 * (`/entwuerfe/<GP>/<kind>/<nr>`) and, since 22.12.2026, the page of a
 * Ministerialentwurf whose text a motion carried whole (`MotionRecord`).
 * Both must say the same about the same motion: whose text Parliament had,
 * where every comparison starts and what it calls that text, which versions
 * there are, and why a kind shows no comparison.
 */
import type { BundesratMotionVariant, DraftDetail, EnactmentInfo, LawStationId, ProcedureItemKind } from '#shared/types'
import { firstTextNameOf, itemVersionsUnlisted, type FirstTextName, type UnlistedSubject } from '#shared/utils/lawStations'
import { NO_COMPARISON_DE } from './itemKind'
import { lastParliamentStation, parliamentTexts, type ParliamentItem } from './spine'

/** Whose text „Im Parlament" and the Stellungnahmen speak of. */
export function parliamentItemOf(kind: ProcedureItemKind): ParliamentItem {
  if (kind === 'ausschussantrag' || kind === 'bundesratsantrag') return kind
  return kind === 'initiativantrag' ? 'antrag' : 'rv'
}

export interface ItemStationOptions {
  item: ParliamentItem
  /** The procedure's first text, where every comparison on the page starts:
   *  an Initiativantrag's own (item `A`), every other kind's at the `rv` station. */
  origin: 'rv' | 'antrag'
  /** That text's own name where its station's would be false (`firstTextNameOf`). */
  firstText: FirstTextName | null
  /** Parliament's versions, in order (`parliamentTexts`). */
  parliamentTexts: LawStationId[]
  /** A changed text to compare, and a kind that is compared. */
  showDiff: boolean
  /** The record lists no versions (`itemVersionsUnlisted`). */
  versionsUnlisted: UnlistedSubject | null
  /** Why the kind shows no comparison (`NO_COMPARISON_DE`), or null. */
  comparisonGap: string | null
}

export function itemStationOptions(d: {
  itemKind: ProcedureItemKind
  variant?: BundesratMotionVariant | null
  enactment: EnactmentInfo | null | undefined
  textEvolution: DraftDetail['textEvolution']
}): ItemStationOptions {
  const comparisonGap = NO_COMPARISON_DE[d.itemKind] ?? null
  return {
    item: parliamentItemOf(d.itemKind),
    origin: d.itemKind === 'initiativantrag' ? 'antrag' : 'rv',
    firstText: firstTextNameOf({ itemKind: d.itemKind, variant: d.variant }),
    parliamentTexts: parliamentTexts(d),
    showDiff: Boolean(lastParliamentStation(d)) && !comparisonGap,
    versionsUnlisted: itemVersionsUnlisted(d.enactment, d.itemKind),
    comparisonGap,
  }
}
