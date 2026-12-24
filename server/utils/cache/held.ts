/**
 * Reads shared for a few minutes in the process's memory: who asks for the
 * same key while one runs, or shortly after it, gets that one. For what one
 * page view asks several times over from different places.
 *
 * Beside Nitro's cached functions, not instead of them: it holds the
 * promise itself, so a value that does not go through JSON can be shared,
 * and it runs without Nitro, for the readers the scripts import too.
 *
 * A read that fails is not held: the next caller asks again. And nothing
 * stays longer than `ms`, asked for or not: an entry goes by a timer, not at
 * the next call (25.12.2026), since a Landtag's raw answer names the senders
 * of Stellungnahmen, which the monitor does not keep.
 *
 * Pure module, no Nitro globals.
 */
export interface HeldReads<T> {
  /** The held read of `key`, else `read`'s, which is held from now on. */
  of: (key: string, read: () => Promise<T>) => Promise<T>
  /** Holds a value somebody else has read. */
  keep: (key: string, value: T) => void
}

/** `max`: how many are held at once; the oldest goes first. */
export function heldReads<T>({ ms, max }: { ms: number; max: number }): HeldReads<T> {
  const held = new Map<string, { read: Promise<T>; timer: ReturnType<typeof setTimeout> }>()
  const drop = (key: string) => {
    clearTimeout(held.get(key)?.timer)
    held.delete(key)
  }
  const hold = (key: string, read: Promise<T>): Promise<T> => {
    drop(key)
    const timer = setTimeout(() => held.delete(key), ms)
    // The process may end while something is held.
    timer.unref?.()
    held.set(key, { read, timer })
    read.catch(() => {
      if (held.get(key)?.read === read) drop(key)
    })
    while (held.size > max) drop(held.keys().next().value!)
    return read
  }
  return {
    of: (key, read) => held.get(key)?.read ?? hold(key, read()),
    keep: (key, value) => void hold(key, Promise.resolve(value)),
  }
}
