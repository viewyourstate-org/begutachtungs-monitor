/**
 * The §§ of one comparison section, wired once for the three (19.12.2026):
 * the folds and „Gelesen" (`useUnitFolds`), the deep links (`useUnitAnchors`)
 * and the lookups a row and a group header need, over an index built once
 * per response (`app/utils/comparisonUnits.ts`: `lawUnitIndex` for the
 * Bund's and a Land's § comparison, `annexUnitIndex` for the
 * Textgegenüberstellung). The Bund's and the Land's section carried these
 * forty lines twice until the branch's review.
 *
 * `load` asks for the comparison at once, for a link to one of its §§;
 * called again it must do nothing.
 */
import type { Ref } from 'vue'
import type { ComparisonUnit, UnitIndex } from '~/utils/comparisonUnits'

export interface ComparisonUnitsOptions<K> {
  /** The section's anchor, which begins each § id. */
  anchor: string
  index: () => UnitIndex<K>
  /** `useDiffFilters`' `folding`: false while a search runs. */
  folding: Ref<boolean>
  load: () => void
  openGroup: (group: string) => void
  showAll: (group: string) => void
}

const NONE: readonly string[] = []

export function useComparisonUnits<K>(o: ComparisonUnitsOptions<K>) {
  const folds = useUnitFolds(o.folding)
  const index = computed(o.index)
  useUnitAnchors({
    anchor: o.anchor,
    targets: () => index.value.targets,
    load: o.load,
    openGroup: o.openGroup,
    showAll: o.showAll,
    reveal: folds.reveal,
  })
  return {
    folds,
    /** A unit's id, fingerprint and fold key; none where the index does not hold it. */
    unitOf: (key: K): ComparisonUnit | undefined => index.value.units.get(key),
    /** The fingerprints a group's header counts (`DiffGroup`'s `readPrints`); the same list until the response changes. */
    printsOf: (group: string): readonly string[] => index.value.printsByGroup.get(group) ?? NONE,
  }
}
