/**
 * The two controls at each § of a text comparison (19.12.2026), modelled on
 * a GitHub review: the fold — „do I want to see this now?" — and
 * „Gelesen" — „have I read this?" (`DiffUnitFold`).
 *
 * Two controls on purpose: closing a § that does not concern the reader
 * must not claim it was read, and opening a read one to look again must not
 * take the mark away. So the fold is a transient override per unit, kept
 * for this page only and gone on reload, and the mark is the reader's
 * stored one (`app/utils/readMarks.ts`). Without an override a § is open
 * unless it is marked read; ticking or unticking drops the override, so
 * the tick closes the § and the untick opens it. While the section's
 * search runs every § is open (`useDiffFilters`' `folding`): the reader
 * named what they are looking for, as with the groups.
 *
 * One instance per section, provided to its `DiffUnitFold`s, so the
 * overrides are the section's, as its open groups are; the marks are the
 * page's. The key of an override is the unit's within its section
 * (`diffUnitKey`, or the annex's group and § key); the mark's is its
 * fingerprint, which also holds the text. A unit without a fingerprint
 * (null: the annex could not tie a block to its §) folds and is never read.
 *
 * The rules are here, plain Vue reactivity and no component, so a test
 * holds them; `useUnitFolds` wires them to the section and the page's
 * store (`readMarks`).
 */
import { ref, type InjectionKey, type Ref } from 'vue'
import type { ReadMarkStore } from './readMarks'

export interface UnitFolds {
  isOpen(key: string, fingerprint: string | null): boolean
  isRead(fingerprint: string | null): boolean
  toggle(key: string, fingerprint: string | null): void
  /** Find-in-page found text in a closed § (`beforematch`): open it, mark kept. */
  reveal(key: string): void
  setRead(key: string, fingerprint: string, read: boolean): void
  /** How many of these units are marked read — for the group header's count (`ReadCount`). */
  readCount(fingerprints: readonly string[]): number
}

export const UNIT_FOLDS: InjectionKey<UnitFolds> = Symbol('unit-folds')

export function createUnitFolds(folding: Ref<boolean>, store: ReadMarkStore): UnitFolds {
  const overrides = ref<Map<string, boolean>>(new Map())

  function setOverride(key: string, open: boolean | null) {
    const next = new Map(overrides.value)
    if (open === null) next.delete(key)
    else next.set(key, open)
    overrides.value = next
  }

  const isRead = (fp: string | null) => fp !== null && store.has(fp)

  const folds: UnitFolds = {
    isRead,
    isOpen(key, fp) {
      if (!folding.value) return true
      return overrides.value.get(key) ?? !isRead(fp)
    },
    toggle(key, fp) {
      // While searching the press changes nothing, as a group's header's
      // does then (`groupOpen`); stored, it would close the § unasked the
      // moment the search is cleared.
      if (!folding.value) return
      setOverride(key, !folds.isOpen(key, fp))
    },
    reveal(key) {
      setOverride(key, true)
    },
    setRead(key, fp, read) {
      store.set(fp, read)
      setOverride(key, null)
    },
    readCount(fps) {
      let n = 0
      for (const fp of fps) if (store.has(fp)) n++
      return n
    },
  }
  return folds
}
