/**
 * Holding a deep link's target in view while the page grows above it: the
 * rule `hash-anchor.client.ts` explains, in one place since 19.12.2026,
 * when a § of a comparison (`useUnitAnchors`) became its second user.
 *
 * Every change of the page's height scrolls the target back, until the
 * reader does anything (wheel, touch, key, pointer) or `SETTLE_MS` have
 * passed. Their own scrolling always wins: a position nobody has chosen yet
 * is held, never one somebody left. The target is looked up again on each
 * pass, since it may not stand in the page yet.
 *
 * `readerActed` says whether the reader has done anything since the page
 * loaded, for a target that arrives after the plugin's window has closed:
 * the § of a cold comparison, which can take longer than ten seconds to read
 * (two documents fetched and parsed on a cold cache). Once the reader has
 * scrolled, no late arrival moves them. The plugin starts the listening
 * (`trackReaderInput`) as the app starts.
 */
export const SETTLE_MS = 10_000
export const USER_INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

let acted = false
let tracking = false

export function trackReaderInput(): void {
  if (tracking) return
  tracking = true
  const mark = () => {
    acted = true
    for (const type of USER_INPUT) removeEventListener(type, mark, true)
  }
  for (const type of USER_INPUT) addEventListener(type, mark, { capture: true, passive: true })
}

export function readerActed(): boolean {
  return acted
}

/**
 * Keep `find()`'s element in view across changes of the page's height.
 * `now`: scroll at once too, for a target that has just mounted; the
 * plugin's first pass is the browser's own jump to the hash.
 */
export function holdInView(find: () => HTMLElement | null, options: ScrollIntoViewOptions, now = false): void {
  const keep = () => find()?.scrollIntoView(options)
  if (now) keep()
  if (typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(keep)
  const stop = () => {
    observer.disconnect()
    clearTimeout(timer)
    for (const type of USER_INPUT) removeEventListener(type, stop, true)
  }
  const timer = setTimeout(stop, SETTLE_MS)
  for (const type of USER_INPUT) addEventListener(type, stop, { capture: true, passive: true, once: true })
  observer.observe(document.body)
}
