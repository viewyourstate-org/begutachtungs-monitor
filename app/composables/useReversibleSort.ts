/**
 * The reversible order of a list (`SortHeader`, 06.11.2026): one column
 * orders, in its own direction or turned round.
 *
 * A click on the column that orders turns it round; a click on another
 * starts that one in its own direction — every list the same, so this lives
 * once. The refs are the caller's: `/entwuerfe` keeps them in its URL
 * filters, the panels in their own state.
 *
 * `selectValue` is the phone's select, where no header is drawn: one option
 * per column and direction, „frist" and „frist:umgekehrt".
 */
export function useReversibleSort<K extends string>(sort: Ref<K>, reversed: Ref<boolean>) {
  return useReversibleSortVia(
    computed(() => ({ sort: sort.value, reversed: reversed.value })),
    (next) => {
      sort.value = next.sort
      reversed.value = next.reversed
    },
  )
}

/**
 * The same, for a caller whose order is written in one step (07.12.2026,
 * `/bund/anliegen`): order and direction come from one source and go back in one
 * call. Where each write navigates, two refs set one after the other would
 * navigate twice, the second from the stale address.
 */
export function useReversibleSortVia<K extends string>(
  current: Readonly<Ref<{ sort: K; reversed: boolean }>>,
  set: (next: { sort: K; reversed: boolean }) => void,
) {
  function choose(key: K) {
    const { sort, reversed } = current.value
    set(sort === key ? { sort, reversed: !reversed } : { sort: key, reversed: false })
  }

  const selectValue = computed({
    get: () => (current.value.reversed ? reversedOption(current.value.sort) : current.value.sort),
    set: (v: string) => set({ sort: v.replace(REVERSED_SUFFIX, '') as K, reversed: v.endsWith(REVERSED_SUFFIX) }),
  })

  return { choose, selectValue }
}

const REVERSED_SUFFIX = ':umgekehrt'

/** The select's option value for a column turned round. */
export function reversedOption(key: string): string {
  return `${key}${REVERSED_SUFFIX}`
}
