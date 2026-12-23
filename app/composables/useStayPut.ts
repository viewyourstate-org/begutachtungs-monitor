/**
 * Keeps a clicked line under the pointer when what it opens closes
 * something above it (23.12.2026, the figures of `/vision` that open one
 * answer at a time): the answer that closes would pull the line up by its
 * height, out from under the finger. The line's place is taken on the click
 * and put back once the page has changed. Browsers with scroll anchoring
 * hold it themselves, and then the measured shift is 0 (as `DraftListView`
 * does for rows that sort in).
 *
 * Returns the click handler; `opened` is what the click changes.
 */
export function useStayPut(opened: () => unknown): (event: MouseEvent) => void {
  let clicked: { el: HTMLElement; top: number } | null = null
  watch(opened, () => {
    if (!clicked) return
    const shift = clicked.el.getBoundingClientRect().top - clicked.top
    clicked = null
    if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: 'instant' })
  }, { flush: 'post' })
  return (event) => {
    const el = event.currentTarget as HTMLElement
    clicked = { el, top: el.getBoundingClientRect().top }
  }
}
