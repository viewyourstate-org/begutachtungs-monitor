/**
 * Where a navigation within one page scrolls (`router.options.ts`): nowhere,
 * to its hash, or to a position. Nuxt's rules with two of ours in front.
 * Pure module.
 */
interface Address { readonly query: unknown; readonly hash: string }
interface Position { readonly left?: number; readonly top?: number }

const queryChanged = (a: Address, b: Address) => JSON.stringify(a.query) !== JSON.stringify(b.query)

/**
 * `saved`: the position the browser's history holds, on Back and Forward
 * alone.
 *
 * A change of the query alone never scrolls: it is a state the page writes,
 * not a way to somewhere. Except Back from an anchor (24.12.2026): the link
 * that opened a line of `/vision/aenderungen` and led down to it is a step
 * in the history, and its way back leads to where the reader stood. Without
 * the position the window stayed at the anchor, 1,900 px from the line.
 */
export function samePageScroll<P extends Position>(to: Address, from: Address, saved: P | null): false | 'hash' | P | { left: 0; top: 0 } {
  if (to.hash) return 'hash'
  if (from.hash && saved) return saved
  if (queryChanged(to, from)) return false
  return from.hash ? { left: 0, top: 0 } : false
}
