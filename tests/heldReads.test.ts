import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { heldReads } from '../server/utils/cache/held'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('heldReads', () => {
  it('shares a running read and a recent one, and reads again once the time is over', async () => {
    const read = vi.fn(async () => 'a')
    const held = heldReads<string>({ ms: 1_000, max: 3 })
    expect(await Promise.all([held.of('k', read), held.of('k', read)])).toEqual(['a', 'a'])
    vi.advanceTimersByTime(999)
    await held.of('k', read)
    expect(read).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    await held.of('k', read)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('lets go of an entry by itself, also when nobody asks again', async () => {
    const held = heldReads<string>({ ms: 1_000, max: 3 })
    await held.of('k', async () => 'a')
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(1_000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not hold a read that failed, nor drop the one that came after it', async () => {
    const held = heldReads<string>({ ms: 1_000, max: 3 })
    let fail = (_: Error): void => {}
    const first = held.of('k', () => new Promise<string>((_resolve, reject) => { fail = reject }))
    held.keep('k', 'b')
    fail(new Error('timeout'))
    await expect(first).rejects.toThrow('timeout')
    const read = vi.fn(async () => 'c')
    expect(await held.of('k', read)).toBe('b')
    await expect(held.of('x', async () => { throw new Error('timeout') })).rejects.toThrow('timeout')
    expect(await held.of('x', read)).toBe('c')
  })

  it('holds no more than `max`, the oldest going first', async () => {
    const held = heldReads<string>({ ms: 1_000, max: 2 })
    for (const k of ['a', 'b', 'c']) held.keep(k, k)
    const read = vi.fn(async () => 'neu')
    expect([await held.of('c', read), await held.of('b', read), await held.of('a', read)]).toEqual(['c', 'b', 'neu'])
  })
})
