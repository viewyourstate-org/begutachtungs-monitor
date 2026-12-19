import { describe, expect, it } from 'vitest'
import {
  READ_MARKS_KEY,
  createReadMarkStore,
  cyrb53,
  parseReadMarks,
  readFingerprint,
  withReadMark,
} from '../app/utils/readMarks'

/** A Storage in memory, optionally refusing to write or to be read at all. */
function memoryStorage(initial: Record<string, string> = {}, opts: { failWrite?: boolean; failRead?: boolean } = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => {
      if (opts.failRead) throw new Error('SecurityError')
      return data.get(k) ?? null
    },
    setItem: (k: string, v: string) => {
      if (opts.failWrite) throw new Error('QuotaExceededError')
      data.set(k, v)
    },
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('readFingerprint', () => {
  const parts = ['lawdiff', '', 'XXVIII', '40', 'me', 'rv', 'Art. 1|Z 3|changed', 'alter Text', 'neuer Text']

  it('is stable for the same unit and text', () => {
    expect(readFingerprint(parts)).toBe(readFingerprint([...parts]))
    expect(readFingerprint(parts)).toMatch(/^[0-9a-z]+$/)
  })

  it('changes when the text the row shows changes', () => {
    const changed = [...parts.slice(0, -1), 'neuer Text, anders']
    expect(readFingerprint(changed)).not.toBe(readFingerprint(parts))
  })

  it('changes with the comparison, so a mark on one pair is not one on the next', () => {
    const otherPair = [...parts]
    otherPair[5] = 'ausschuss'
    expect(readFingerprint(otherPair)).not.toBe(readFingerprint(parts))
  })

  it('keeps the boundary between parts', () => {
    expect(readFingerprint(['ab', 'c'])).not.toBe(readFingerprint(['a', 'bc']))
    // A missing text is an empty part, not a dropped one.
    expect(readFingerprint(['a', null, 'b'])).not.toBe(readFingerprint(['a', 'b']))
  })

  it('is cyrb53', () => {
    expect(cyrb53('')).toBe(cyrb53(''))
    expect(cyrb53('a')).not.toBe(cyrb53('b'))
  })
})

describe('parseReadMarks', () => {
  it('reads a stored map', () => {
    expect([...parseReadMarks('{"x":20000,"y":20001}')]).toEqual([['x', 20000], ['y', 20001]])
  })

  it('takes anything else as no marks', () => {
    expect(parseReadMarks(null).size).toBe(0)
    expect(parseReadMarks('{').size).toBe(0)
    expect(parseReadMarks('[1,2]').size).toBe(0)
    expect(parseReadMarks('"text"').size).toBe(0)
    expect([...parseReadMarks('{"a":"1","b":1.5,"c":-1,"d":7}')]).toEqual([['d', 7]])
  })
})

describe('withReadMark', () => {
  it('sets and takes off a mark', () => {
    const set = withReadMark(new Map(), 'a', 5)
    expect(set.get('a')).toBe(5)
    expect(withReadMark(set, 'a', null).has('a')).toBe(false)
  })

  it('drops the oldest days past the cap, the earliest set first among equal days', () => {
    let marks = new Map<string, number>()
    marks = withReadMark(marks, 'old', 1, 3)
    marks = withReadMark(marks, 'b', 2, 3)
    marks = withReadMark(marks, 'c', 2, 3)
    marks = withReadMark(marks, 'd', 3, 3)
    expect([...marks.keys()].sort()).toEqual(['b', 'c', 'd'])
    marks = withReadMark(marks, 'e', 3, 3)
    expect([...marks.keys()].sort()).toEqual(['c', 'd', 'e'])
  })
})

describe('createReadMarkStore', () => {
  it('knows nothing before it is loaded, as the server rendered it', () => {
    const store = createReadMarkStore(() => memoryStorage({ [READ_MARKS_KEY]: '{"a":1}' }), () => 9)
    expect(store.has('a')).toBe(false)
    store.load()
    expect(store.has('a')).toBe(true)
  })

  it('writes every change, on top of what another tab stored meanwhile', () => {
    const storage = memoryStorage()
    const store = createReadMarkStore(() => storage, () => 9)
    store.load()
    store.set('a', true)
    expect(JSON.parse(storage.getItem(READ_MARKS_KEY)!)).toEqual({ a: 9 })
    storage.setItem(READ_MARKS_KEY, JSON.stringify({ a: 9, other: 8 }))
    store.set('b', true)
    expect(JSON.parse(storage.getItem(READ_MARKS_KEY)!)).toEqual({ a: 9, other: 8, b: 9 })
    store.set('a', false)
    expect(store.has('a')).toBe(false)
    expect(JSON.parse(storage.getItem(READ_MARKS_KEY)!)).toEqual({ other: 8, b: 9 })
  })

  it('reads corrupt storage as empty and replaces it on the next change', () => {
    const storage = memoryStorage({ [READ_MARKS_KEY]: 'not json' })
    const store = createReadMarkStore(() => storage, () => 9)
    store.load()
    expect(store.marks.value.size).toBe(0)
    store.set('a', true)
    expect(JSON.parse(storage.getItem(READ_MARKS_KEY)!)).toEqual({ a: 9 })
  })

  it('keeps the marks in memory where storage throws or is missing', () => {
    for (const storage of [
      () => memoryStorage({}, { failRead: true, failWrite: true }),
      () => memoryStorage({}, { failWrite: true }),
      () => null,
      () => {
        throw new Error('SecurityError')
      },
    ]) {
      const store = createReadMarkStore(storage, () => 9)
      expect(() => store.load()).not.toThrow()
      expect(() => store.set('a', true)).not.toThrow()
      expect(store.has('a')).toBe(true)
      store.set('a', false)
      expect(store.has('a')).toBe(false)
    }
  })

  it('keeps every tick where storage reads but refuses to write', () => {
    const storage = memoryStorage({ [READ_MARKS_KEY]: '{"stored":8}' }, { failWrite: true })
    const store = createReadMarkStore(() => storage, () => 9)
    store.load()
    store.set('a', true)
    store.set('b', true)
    expect(store.has('a')).toBe(true)
    expect(store.has('b')).toBe(true)
    expect(store.has('stored')).toBe(true)
  })
})
