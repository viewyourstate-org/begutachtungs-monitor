/**
 * The folds and „Gelesen" of one comparison section (19.12.2026): the rules
 * stand in `app/utils/unitFolds.ts`; this wires them to the section — one
 * instance per section, provided to its `DiffUnitFold`s and `ReadCount`s —
 * and to the page's one store of marks (`readMarks`), loaded after mount.
 */
import { inject, onMounted, provide, type Ref } from 'vue'
import { readMarks } from '~/utils/readMarks'
import { UNIT_FOLDS, createUnitFolds, type UnitFolds } from '~/utils/unitFolds'

export function useUnitFolds(folding: Ref<boolean>): UnitFolds {
  // After mount, never on the server or during hydration: the server
  // rendered every § open and unread, and the first client render must match.
  onMounted(() => readMarks.load())
  const folds = createUnitFolds(folding, readMarks)
  provide(UNIT_FOLDS, folds)
  return folds
}

/** The section's folds, for a piece inside it; a piece outside one is a mistake to see at once, not a § that silently never folds. */
export function injectUnitFolds(component: string): UnitFolds {
  const folds = inject(UNIT_FOLDS, null)
  if (!folds) throw new Error(`${component} stands outside a comparison: its section must call useUnitFolds (or useComparisonUnits).`)
  return folds
}
