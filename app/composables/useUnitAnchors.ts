/**
 * A link to one § of a comparison lands on it (19.12.2026, `unitAnchors.ts`
 * for the ids), although four things stand between the address and the §:
 *
 *   - the comparison is asked for only when it nears the viewport
 *     (`useNearViewportSection`), so a § far down the page is not there;
 *   - its law's group starts closed (`useDiffFilters`);
 *   - a group prints 30 changes before „weitere anzeigen";
 *   - the § may be marked „Gelesen" in the recipient's browser, and closed.
 *
 * So a section whose anchor begins the hash asks for its comparison at once
 * (`load`). Once the answer is there it opens the group, opens the §
 * (`reveal`, transient: the mark stays) and, where the § is still not in the
 * page, shows the rest of the group.
 *
 * SCROLLING. On the first load `hash-anchor.client.ts` holds the anchor in
 * view for ten seconds, and a cold comparison can take longer (two documents
 * fetched and parsed). So the § holds itself in view once it mounts, by the
 * same rule (`holdInView`): unless the reader has done anything since the
 * page loaded, and never where the browser puts a position back (Back,
 * Forward). On a hash change within the page (another `#` link clicked, the
 * address edited, Back between two §§) the router scrolls to an element
 * that is already there; a § that is not yet scrolls itself into view once
 * it is.
 *
 * A page reached by a navigation within the app (a link to a § from
 * another page, Back or Forward between pages; `navigatedInApp`) claims
 * its hash when the section mounts, as the first load does, and holds the §
 * in view by the same rule: the router looked for it when the page
 * rendered, before the comparison was there, and the sections above it
 * still load. Not where Back or Forward puts a position back
 * (`isRestoringScroll`): the § opens, the position stays. Until 19.12.2026
 * only the first load claimed it, and such a link opened nothing.
 *
 * `targets`: each § id of the whole response with its group and fold key,
 * empty until the answer is there.
 */
import { holdInView, navigatedInApp, readerActed } from '~/utils/anchorHold'
import { isRestoringScroll } from '~/utils/scrollRestore'
import { unitAnchorOf, type UnitAnchorTarget } from '~/utils/unitAnchors'

export interface UnitAnchorOptions {
  /** The section's own anchor, which begins each of its § ids. */
  anchor: string
  targets: () => ReadonlyMap<string, UnitAnchorTarget>
  /** Ask for the comparison now; called again must do nothing. */
  load: () => void
  openGroup: (group: string) => void
  showAll: (group: string) => void
  reveal: (foldKey: string) => void
}

type Scroll = 'hold' | 'once' | null

export function useUnitAnchors(o: UnitAnchorOptions): void {
  if (import.meta.server) return
  const route = useRoute()
  // Set up while the server's page is hydrated, or before any navigation
  // within the app (a section that mounts after hydration): the first load.
  const firstLoad = useNuxtApp().isHydrating === true || !navigatedInApp()

  let pending: { id: string; scroll: Scroll } | null = null

  function claim(hash: string, scroll: Scroll) {
    const id = unitAnchorOf(hash, o.anchor)
    if (!id) return
    pending = { id, scroll }
    o.load()
    void settle()
  }

  async function settle() {
    const targets = o.targets()
    if (!pending || !targets.size) return
    const { id, scroll } = pending
    pending = null
    // A § this answer does not hold (the text has changed since the link
    // was sent): the section stays as it is.
    const t = targets.get(id)
    if (!t) return
    o.openGroup(t.group)
    o.reveal(t.foldKey)
    await nextTick()
    if (!document.getElementById(id)) {
      o.showAll(t.group)
      await nextTick()
    }
    const find = () => document.getElementById(id)
    if (scroll === 'hold' && !readerActed()) holdInView(find, { block: 'start', behavior: 'instant' }, true)
    else if (scroll === 'once') find()?.scrollIntoView({ block: 'start' })
  }

  onMounted(() => {
    if (!route.hash) return
    if (!firstLoad) return claim(route.hash, isRestoringScroll() ? null : 'hold')
    const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
    claim(route.hash, navigation?.type === 'back_forward' ? null : 'hold')
  })

  // Within the page: the router scrolls to a § already in the page.
  watch(() => route.hash, (hash) => {
    const id = unitAnchorOf(hash, o.anchor)
    claim(hash, id && !document.getElementById(id) ? 'once' : null)
  })

  watch(o.targets, () => void settle())
}
