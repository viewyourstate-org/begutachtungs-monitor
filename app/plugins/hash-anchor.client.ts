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
 * the hash. `/datenlage?quelle=tirol` opens Tirol's row by its query alone,
 * so that a click on a row does not scroll; sent to someone, the address
 * landed at the top of the page, on a phone at the heading and a legend,
 * and a second reader's test found the opened row nowhere in view. The page
 * marks the opened row or step's panel; the first load brings it under the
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
 * opened step of `/datenlage` names its panel, which stands under the head
 * and does not stick.
 */
const SETTLE_MS = 10_000
const USER_INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
const DEEP_LINK = '[data-deep-link]'

function anchor(): HTMLElement | null {
  if (!location.hash) return document.querySelector<HTMLElement>(DEEP_LINK)
  try {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    const target = el?.dataset.anchorTarget
    return (target && document.getElementById(target)) || el
  } catch {
    return null
  }
}

function holdAnchor() {
  if (typeof ResizeObserver === 'undefined') return
  const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  const restored = Boolean((history.state as { scroll?: unknown } | null)?.scroll) || navigation?.type === 'back_forward' || navigation?.type === 'reload'
  if (!location.hash && (restored || !document.querySelector(DEEP_LINK))) return
  const options: ScrollIntoViewOptions = location.hash ? { block: 'start' } : { block: 'start', behavior: 'instant' }
  const keep = () => anchor()?.scrollIntoView(options)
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

export default defineNuxtPlugin((nuxtApp) => {
  // Once: the first load is the only one the browser scrolled for itself.
  let done = false
  nuxtApp.hook('app:suspense:resolve', () => {
    if (done) return
    done = true
    holdAnchor()
  })
})
