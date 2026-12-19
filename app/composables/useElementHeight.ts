/**
 * An element's height, kept current: for a heading that sticks under a
 * sticky head whose height depends on the width and the words in it
 * (19.12.2026, the in-between headings, `SUBGROUP_HEAD`). Watches the
 * element itself, so a head that a `v-if` removes and brings back is
 * measured again (a ResizeObserver set up once at mount kept watching the
 * detached old one). 0 on the server, while the element is absent and
 * where it is hidden (`display: none`): a heading then sticks to the top.
 *
 * Accepts a component's instance too (its root element, `$el`).
 */
type Measured = HTMLElement | { $el?: unknown } | null | undefined

export function useElementHeight(target: Ref<Measured>): Ref<number> {
  const height = ref(0)
  let observer: ResizeObserver | undefined
  const elementOf = (t: Measured): HTMLElement | null =>
    t instanceof HTMLElement ? t : t && t.$el instanceof HTMLElement ? t.$el : null
  const stop = watch(
    () => elementOf(target.value),
    (el) => {
      observer?.disconnect()
      height.value = el?.getBoundingClientRect().height ?? 0
      if (!el || typeof ResizeObserver === 'undefined') return
      observer = new ResizeObserver(() => { height.value = el.getBoundingClientRect().height })
      observer.observe(el)
    },
    { flush: 'post' },
  )
  onMounted(() => { height.value = elementOf(target.value)?.getBoundingClientRect().height ?? 0 })
  onBeforeUnmount(() => { stop(); observer?.disconnect() })
  return height
}
