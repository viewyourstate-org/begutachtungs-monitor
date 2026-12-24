/**
 * Keeps a deep link's anchor in view while the page grows above it.
 *
 * A draft page loads most of its sections on the client — the comparisons,
 * the Vorlage's Stellungnahmen — after the browser has already jumped to the
 * hash. Each block that arrives above the anchor pushes it down, and a link to
 * `#parlament` landed 498 px below the top of the window, one to
 * `#textvergleich-parlament` 773 px (115/ME XXVIII, measured 01.10.2026). The
 * reader followed a link to a section and saw the one before it.
 *
 * So on the first load with a hash, every change of the page's height scrolls
 * the anchor back to the top — until the reader does anything (wheel, touch,
 * key, pointer), or after ten seconds. Their own scrolling always wins: the
 * plugin holds a position nobody has chosen yet, never one somebody left.
 * (The hold itself is `holdInView` in `anchorHold.ts` since 19.12.2026,
 * shared with a § of a comparison, which can arrive after the ten seconds:
 * `useUnitAnchors`.)
 *
 * The anchor is looked up again on each pass, not once: a component may
 * rewrite the hash while the page settles (`LawDiffSection` sends a link from
 * before 01.10.2026 on to the section that now holds its comparison), and
 * the anchor may not stand in the page yet: `#gesetzestext` of a new law
 * mounts once the client knows the draft creates one (23.11.2026), so its
 * arrival is one more change of height to answer. Client-side navigation is
 * the router's business and is left alone — there the sections above have
 * usually loaded already.
 *
 * An address that opens something without an anchor is held the same way
 * (04.12.2026): an element the page marks `data-deep-link` stands in for
 * the hash. `/vision/aenderungen?dokument=vorlage` opens a line by its query alone,
 * so that a click on a row does not scroll; sent to someone, the address
 * landed at the top of the page, on a phone at the heading and a legend,
 * and a second reader's test found the opened row nowhere in view. The page
 * marks the opened row's panel; the first load brings it under the
 * sticky head as its anchor would, at once and without the glide a hash
 * jump has, for no hash was followed. Not where the browser puts a position
 * back: Back, Forward, reload, told by the router's saved position
 * (`history.state.scroll`) or by the browser's navigation type, since a
 * page loaded afresh by Back may carry no saved position. Without
 * JavaScript the page stays at its top.
 *
 * An anchor inside a sticky head may name the element that stands in for
 * it (`data-anchor-target`, 04.12.2026): once the head sticks, the anchor's
 * place is where it sticks, and scrolling to it lands short or long. An
 * opened row whose head sticks names its panel, which stands under the head
 * and does not stick. The router resolves a hash by the same rule
 * (`hashAnchor`).
 */
import { hashAnchor } from '~/utils/hashAnchor'
import { START_LOCATION } from 'vue-router'
import { holdInView, markNavigatedInApp, trackReaderInput } from '~/utils/anchorHold'

const DEEP_LINK = '[data-deep-link]'

function anchor(): HTMLElement | null {
  return location.hash ? hashAnchor(location.hash, (id) => document.getElementById(id)) : document.querySelector<HTMLElement>(DEEP_LINK)
}

function holdAnchor() {
  if (typeof ResizeObserver === 'undefined') return
  const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  const restored = Boolean((history.state as { scroll?: unknown } | null)?.scroll) || navigation?.type === 'back_forward' || navigation?.type === 'reload'
  if (!location.hash && (restored || !document.querySelector(DEEP_LINK))) return
  const options: ScrollIntoViewOptions = location.hash ? { block: 'start' } : { block: 'start', behavior: 'instant' }
  holdInView(anchor, options)
}

export default defineNuxtPlugin((nuxtApp) => {
  // From the start, so a target that arrives after the hold's window knows
  // whether the reader has moved since (`anchorHold.ts`).
  trackReaderInput()
  // Every navigation after the first load: a § a later address names is
  // scrolled to once, not held (`useUnitAnchors`). Marked before the new
  // page's components are set up, which happens on render.
  nuxtApp.$router.afterEach((_to, from) => {
    if (from !== START_LOCATION) markNavigatedInApp()
  })
  // Once: the first load is the only one the browser scrolled for itself.
  let done = false
  nuxtApp.hook('app:suspense:resolve', () => {
    if (done) return
    done = true
    holdAnchor()
  })
})
