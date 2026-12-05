/**
 * A counted number of slots with a first-come queue — what
 * `upstream/fetch.ts` takes one of per request attempt, per upstream host.
 *
 * Pure module: no timers, no Nitro, so vitest can execute it directly. How
 * long a caller may wait is the caller's signal, not a clock in here.
 *
 * FIFO, and strictly so: a freed slot is handed to the longest waiter
 * before anyone else can take it, so a steady stream of new requests cannot
 * starve one that has been queued since before them. The count never drops
 * on a hand-over, which is what keeps a newcomer from slipping in between.
 *
 * A waiter whose signal aborts leaves the queue and is never handed a slot
 * (04.12.2026). Until then a place in the queue was held for good: on
 * 04.12.2026 a stalled Parliament held 16 slots with timing-out attempts,
 * 150 reads waited behind them, and the draft list's own read waited minutes
 * at the back (`fetch.ts`, „the deadline").
 */

export interface Slots {
  /**
   * Resolves once a slot is free — at once while one is — with the function
   * that gives it back. Calling that function twice gives back one slot.
   * Rejects with the signal's reason if `signal` aborts first; the caller
   * then holds nothing and has nothing to give back.
   */
  acquire(signal?: AbortSignal): Promise<() => void>
  /** Slots taken now. */
  readonly active: number
  /** Callers queued for one. */
  readonly waiting: number
}

export function createSlots(limit: number): Slots {
  let active = 0
  const queue: Array<(release: () => void) => void> = []

  function handOver(): void {
    const next = queue.shift()
    if (next) next(releaser())
    else active--
  }

  function releaser(): () => void {
    let released = false
    return () => {
      if (released) return
      released = true
      handOver()
    }
  }

  return {
    acquire(signal) {
      if (signal?.aborted) return Promise.reject(signal.reason)
      if (active < limit) {
        active++
        return Promise.resolve(releaser())
      }
      return new Promise((resolve, reject) => {
        const onAbort = () => {
          // Still queued: leave. Already handed a slot: the hand-over removed
          // this waiter and took the listener with it, so this never runs.
          const at = queue.indexOf(waiter)
          if (at >= 0) queue.splice(at, 1)
          reject(signal!.reason)
        }
        const waiter = (release: () => void) => {
          signal?.removeEventListener('abort', onAbort)
          resolve(release)
        }
        signal?.addEventListener('abort', onAbort, { once: true })
        queue.push(waiter)
      })
    },
    get active() {
      return active
    },
    get waiting() {
      return queue.length
    },
  }
}
