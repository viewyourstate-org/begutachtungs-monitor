/**
 * Keeps a clicked line under the pointer when what it opens closes
 * something above it (23.12.2026, the figures of `/vision` that open one
 * answer at a time): the answer that closes would pull the line up by its
 * height, out from under the finger. The line's place is taken on the click
 * and put back once the page has changed. Browsers with scroll anchoring
 * hold it themselves, and then the measured shift is 0 (as `DraftListView`
 * does for rows that sort in).
 *
 * Returns the click handler; `opened` is what the click changes. A click
 * that opens the link in another tab or window changes nothing here and is
 * not kept: the next change, made elsewhere, would jump by as much as the
 * reader had scrolled since (24.12.2026).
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
    clicked = null
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const el = event.currentTarget as HTMLElement
    clicked = { el, top: el.getBoundingClientRect().top }
  }
}
