/**
 * What a caller holds while an expired entry refreshes
 * (`server/utils/cache/stale.ts`, 26.12.2026): nothing.
 *
 * Nitro parses the entry once per caller and keeps that caller's copy until
 * the refresh behind it ends, though the caller has long been answered.
 * Twenty visitors at an expired Salzburg register (1.5 MB, 13 s to fetch)
 * left their copies on the heap until V8 stopped the process.
 *
 * Runs nitropack's own `defineCachedFunction` over a storage that keeps every
 * entry it handed out, so the test sees what the waiting calls see.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keepIncompleteFor, onlyComplete } from '../server/utils/cache/gathered'
import { staleWithin, waitingForFresh, type StaleEntry } from '../server/utils/cache/stale'
import { nitroDefineCachedFunction, unstorageOver } from './helpers/nitropack'

const MAX_AGE_S = 30 * 60
const LIMIT_S = 3 * 60 * 60
const NOW = 1_000_000_000_000
const CALLERS = 20

/** A storage as unstorage behaves: JSON in, a fresh object out — each one kept in `handedOut`. */
function storage() {
  const stored = new Map<string, string>()
  const handedOut: StaleEntry[] = []
  return {
    handedOut,
    stored: () => [...stored.values()].map((raw) => (JSON.parse(raw) as StaleEntry).value),
    getItem: async (key: string) => {
      const raw = stored.get(key)
      if (raw === undefined) return null
      const entry = JSON.parse(raw) as StaleEntry
      handedOut.push(entry)
      return entry
    },
    // Serialised in the call, before anything is awaited, as unstorage does.
    setItem: (key: string, value: unknown) => {
      stored.set(key, JSON.stringify(value))
      return Promise.resolve()
    },
  }
}

/** A cached function whose upstream answers when the test says so. */
function cached<T>(first: T, inner?: (entry: never) => boolean) {
  const store = storage()
  const answers: { resolve: (value: T) => void; reject: (err: Error) => void }[] = []
  let held = false
  const read = nitroDefineCachedFunction(store)(
    () => (held ? new Promise<T>((resolve, reject) => answers.push({ resolve, reject })) : Promise.resolve(first)),
    { name: 'list', getKey: () => 'k', ...staleWithin(MAX_AGE_S, LIMIT_S, inner as (entry: StaleEntry) => boolean) },
  )
  return { store, answers, read, hold: () => { held = true } }
}

const settle = () => vi.advanceTimersByTimeAsync(0)
const pass = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000)

describe('a caller at an expired entry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('gets the stale value at once, and leaves no copy of it with the refresh', async () => {
    const { store, answers, read, hold } = cached('old')
    await read()
    hold()
    pass(MAX_AGE_S + 1)

    const got = await Promise.all(Array.from({ length: CALLERS }, () => read()))
    expect(got).toEqual(Array(CALLERS).fill('old'))
    expect(answers).toHaveLength(1)
    // The refresh still runs, and every caller's entry waits for it — empty.
    expect(store.handedOut).toHaveLength(CALLERS)
    expect(store.handedOut.map((entry) => entry.value)).toEqual(Array(CALLERS).fill(undefined))

    answers[0]!.resolve('new')
    await settle()
    expect(store.stored()).toEqual(['new'])
    expect(await read()).toBe('new')
  })

  it('keeps the entry in the cache where the refresh fails', async () => {
    const { store, answers, read, hold } = cached('old')
    await read()
    hold()
    pass(MAX_AGE_S + 1)
    expect(await read()).toBe('old')
    answers[0]!.reject(new Error('Zeitüberschreitung'))
    await settle()
    expect(store.stored()).toEqual(['old'])
    expect(await read()).toBe('old')
    expect(answers).toHaveLength(2)
  })

  it.each([
    ['past the limit, a visitor', LIMIT_S + 1, <T>(fn: () => T) => fn()],
    ['expired, a request that waits for fresh values', MAX_AGE_S + 1, waitingForFresh],
  ])('waits without a copy: %s', async (_, age, as) => {
    const { store, answers, read, hold } = cached('old')
    await read()
    hold()
    pass(age)

    const waiting = Array.from({ length: CALLERS }, () => as(() => read()))
    await settle()
    expect(store.handedOut).toHaveLength(CALLERS)
    expect(store.handedOut.map((entry) => entry.value)).toEqual(Array(CALLERS).fill(undefined))

    answers[0]!.resolve('new')
    expect(await Promise.all(waiting)).toEqual(Array(CALLERS).fill('new'))
    expect(store.stored()).toEqual(['new'])
  })

  it('waits without a copy where the value was incomplete and its short window is over', async () => {
    type Read = { value: string; complete: boolean }
    const { store, answers, read, hold } = cached<Read>({ value: 'half', complete: false }, keepIncompleteFor(10 * 60 * 1000) as never)
    await read()
    hold()
    pass(11 * 60)

    const waiting = Array.from({ length: CALLERS }, () => read())
    await settle()
    expect(answers).toHaveLength(1)
    expect(store.handedOut.map((entry) => entry.value)).toEqual(Array(CALLERS).fill(undefined))

    answers[0]!.resolve({ value: 'whole', complete: true })
    expect((await Promise.all(waiting)).map((r) => r.value)).toEqual(Array(CALLERS).fill('whole'))
  })

  it.each([
    ['a request that waits for fresh values', MAX_AGE_S, undefined, waitingForFresh],
    ['an incomplete value', 10 * 60, keepIncompleteFor(10 * 60 * 1000 + 1), <T>(fn: () => T) => fn()],
  ])('gets the value it was granted, though its time runs out between Nitro\'s two questions: %s', async (_, age, inner, as) => {
    const { answers, read, hold } = cached({ value: 'old', complete: false }, inner as never)
    await read()
    hold()
    pass(age)
    // Nitro reads the clock and asks `validate` twice in one call; here every look at the clock takes a millisecond
    // from the third on, so the first answer is yes and the second no, and no refresh runs.
    let looks = 0
    const at = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => at + Math.max(0, ++looks - 3))
    expect(await as(() => read())).toEqual({ value: 'old', complete: false })
    expect(looks).toBeGreaterThan(3)
    expect(answers).toHaveLength(0)
  })

  it('gets the error of a refresh it had to wait for', async () => {
    const { answers, read, hold } = cached('old')
    await read()
    hold()
    pass(LIMIT_S + 1)
    const waiting = Promise.allSettled([read(), read()])
    await settle()
    answers[0]!.reject(new Error('Zeitüberschreitung'))
    expect((await waiting).map((r) => r.status)).toEqual(['rejected', 'rejected'])
  })
})

describe('what the release leaves as it was', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => vi.useRealTimers())

  it.each([[0], [''], [false], [null], [[]]])('%j is an answer, cold and from the cache', async (value) => {
    const { read } = cached<unknown>(value)
    expect(await read()).toEqual(value)
    expect(await read()).toEqual(value)
  })

  it('every caller of a cold key gets the one value', async () => {
    const { answers, read, hold } = cached('unused')
    hold()
    const waiting = Array.from({ length: CALLERS }, () => read())
    await settle()
    expect(answers).toHaveLength(1)
    answers[0]!.resolve('first')
    expect(await Promise.all(waiting)).toEqual(Array(CALLERS).fill('first'))
  })

  it('a value the function refuses to keep still reaches its callers, stale or cold', async () => {
    type Read = { value: string; complete: boolean }
    const { store, answers, read, hold } = cached<Read>({ value: 'old', complete: true }, onlyComplete as never)
    await read()
    hold()
    pass(LIMIT_S + 1)
    const waiting = [read(), read()]
    await settle()
    answers[0]!.resolve({ value: 'half', complete: false })
    expect((await Promise.all(waiting)).map((r) => r.value)).toEqual(['half', 'half'])
    expect(store.stored()).toEqual([{ value: 'old', complete: true }])
  })

  it('a value taken out right after the write began is stored whole, in the installed unstorage', async () => {
    const written: string[] = []
    const store = await unstorageOver(async (value) => {
      await Promise.resolve()
      written.push(value)
    })
    const entry: StaleEntry = { value: 'fresh', mtime: NOW }
    const writing = store.setItem('nitro:functions:list:k.json', entry)
    entry.value = undefined
    await writing
    expect(written.map((raw) => (JSON.parse(raw) as StaleEntry).value)).toEqual(['fresh'])
  })

  it('an entry emptied once is not emptied again when the fresh value has arrived in it', () => {
    const { validate } = staleWithin(MAX_AGE_S, LIMIT_S)
    // `expires`: the call's start plus `maxAge`, as Nitro writes it before it asks.
    const entry: StaleEntry = { value: 'old', mtime: NOW - (LIMIT_S + 1) * 1000, expires: NOW + MAX_AGE_S * 1000 }
    expect(validate(entry)).toBe(false)
    expect(entry.value).toBeUndefined()
    // Nitro lays the shared fresh value into a waiting caller's entry and stamps only the first one's time.
    entry.value = 'new'
    expect(validate(entry)).toBe(false)
    expect(entry.value).toBe('new')
  })
})
