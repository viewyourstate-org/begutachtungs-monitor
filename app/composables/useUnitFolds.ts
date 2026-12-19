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
 * fingerprint, which also holds the text.
 */
import type { InjectionKey, Ref } from 'vue'
import { readMarks } from '~/utils/readMarks'

export interface UnitFolds {
  isOpen(key: string, fingerprint: string): boolean
  isRead(fingerprint: string): boolean
  toggle(key: string, fingerprint: string): void
  /** Find-in-page found text in a closed § (`beforematch`): open it, mark kept. */
  reveal(key: string): void
  setRead(key: string, fingerprint: string, read: boolean): void
  /** How many of these units are marked read — for the group header's count. */
  readCount(fingerprints: readonly string[]): number
}

export const UNIT_FOLDS: InjectionKey<UnitFolds> = Symbol('unit-folds')

export function useUnitFolds(folding: Ref<boolean>): UnitFolds {
  const overrides = ref<Map<string, boolean>>(new Map())

  // After mount, never on the server or during hydration: the server
  // rendered every § open and unread, and the first client render must match.
  onMounted(() => readMarks.load())

  function setOverride(key: string, open: boolean | null) {
    const next = new Map(overrides.value)
    if (open === null) next.delete(key)
    else next.set(key, open)
    overrides.value = next
  }

  const folds: UnitFolds = {
    isRead: (fp) => readMarks.has(fp),
    isOpen(key, fp) {
      if (!folding.value) return true
      return overrides.value.get(key) ?? !readMarks.has(fp)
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
      readMarks.set(fp, read)
      setOverride(key, null)
    },
    readCount(fps) {
      let n = 0
      for (const fp of fps) if (readMarks.has(fp)) n++
      return n
    },
  }
  provide(UNIT_FOLDS, folds)
  return folds
}
