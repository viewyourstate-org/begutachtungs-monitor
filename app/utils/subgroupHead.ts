/**
 * The heading of a group of rows inside a box (19.12.2026, maintainer: one
 * look for every in-between heading). Used on `/wege` (`WegMatrix`: the
 * matrix's subgroups, „Gesetz aus einem Entwurf eines Ministeriums") and
 * in the lists (`EntryList`: the groups under „Meiste Stellungnahmen").
 *
 * On the frame's grey, a step below the rows' white, so the band reads as
 * the start of what follows and not as one more row; sentence case in the
 * rows' face, so it is not mistaken for the column header's small capitals
 * above it. `ink-secondary` on `frame` is 7.55:1 (AAA). Hairlines above
 * and below, so the band stays closed where it sticks over a row. A caller
 * adds `text-left` in a table and its own `sticky`.
 */
export const SUBGROUP_HEAD = 'border-y border-hairline bg-frame px-4 py-2 font-sans text-sm font-medium text-ink-secondary'
