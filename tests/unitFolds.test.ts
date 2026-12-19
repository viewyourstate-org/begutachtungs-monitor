import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { createReadMarkStore } from '../app/utils/readMarks'
import { createUnitFolds } from '../app/utils/unitFolds'

function setup() {
  const folding = ref(true)
  const store = createReadMarkStore(() => null, () => 9)
  store.load()
  return { folding, store, folds: createUnitFolds(folding, store) }
}

describe('createUnitFolds', () => {
  it('opens every § by default', () => {
    const { folds } = setup()
    expect(folds.isOpen('k', 'fp')).toBe(true)
    expect(folds.isRead('fp')).toBe(false)
  })

  it('closes a § on the tick and opens it on the untick', () => {
    const { folds } = setup()
    folds.setRead('k', 'fp', true)
    expect(folds.isRead('fp')).toBe(true)
    expect(folds.isOpen('k', 'fp')).toBe(false)
    folds.setRead('k', 'fp', false)
    expect(folds.isOpen('k', 'fp')).toBe(true)
  })

  it('keeps the mark when a read § is opened', () => {
    const { folds } = setup()
    folds.setRead('k', 'fp', true)
    folds.toggle('k', 'fp')
    expect(folds.isOpen('k', 'fp')).toBe(true)
    expect(folds.isRead('fp')).toBe(true)
  })

  it('drops an earlier fold on the tick, so the tick always closes', () => {
    const { folds } = setup()
    folds.toggle('k', 'fp')
    folds.toggle('k', 'fp')
    folds.setRead('k', 'fp', true)
    expect(folds.isOpen('k', 'fp')).toBe(false)
  })

  it('changes nothing on a toggle while a search runs, and shows every § open then', () => {
    const { folds, folding } = setup()
    folds.setRead('k', 'fp', true)
    folding.value = false
    expect(folds.isOpen('k', 'fp')).toBe(true)
    folds.toggle('k', 'fp')
    folding.value = true
    // Still closed by its mark: the press during the search was not stored.
    expect(folds.isOpen('k', 'fp')).toBe(false)
  })

  it('opens a § find-in-page reveals, and keeps its mark', () => {
    const { folds } = setup()
    folds.setRead('k', 'fp', true)
    folds.reveal('k')
    expect(folds.isOpen('k', 'fp')).toBe(true)
    expect(folds.isRead('fp')).toBe(true)
  })

  it('never reads a § without a fingerprint as read', () => {
    const { folds } = setup()
    expect(folds.isRead(null)).toBe(false)
    expect(folds.isOpen('k', null)).toBe(true)
    folds.toggle('k', null)
    expect(folds.isOpen('k', null)).toBe(false)
  })

  it('counts the marks among the given fingerprints', () => {
    const { folds } = setup()
    folds.setRead('a', 'fa', true)
    folds.setRead('b', 'fb', true)
    expect(folds.readCount(['fa', 'fb', 'fc'])).toBe(2)
  })
})
