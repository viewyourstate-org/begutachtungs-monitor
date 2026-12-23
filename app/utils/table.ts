/**
 * The classes of a `<table>` in a `TableFrame`, whose head sticks to the
 * window as every table's does (28.11.2026, `/zahlen`; every table since
 * 29.11.2026, `docs/decisions/ui.md`).
 * Pure module.
 *
 *  - `border-separate`, not the default `collapse`: a collapsed border
 *    belongs to the table and stays behind when a head cell sticks, so rows
 *    would show through under the head. Each cell carries its own hairline
 *    instead (`TABLE_BODY`: the top line of every row after the first).
 *  - the whole `<thead>` sticks, not each cell, so a head that wraps needs
 *    no offset measured or written down. Its cells are opaque in the
 *    white of the sheet (`TableFrame`), so rows never show through.
 */
export const TABLE = 'w-full border-separate border-spacing-0 text-sm'
export const TABLE_HEAD = 'sticky top-0 z-10 bg-surface text-ink-muted'
/*
 * A head cell's names are smaller than the data under them (maintainer,
 * 04.12.2026): at the cells' size and in grey they read as one more row.
 * Labels small, data large, as the matrix of `/vision` names its stations;
 * the grey stays AAA at 12 px (ink-secondary on white, 9:1). The line under
 * the head is one step darker than the rows' hairlines (`hairline-on-frame`,
 * the site's next line), so the head ends where the data begins. Tried and
 * taken back the same day: the page's grey ground and semibold ink.
 */
export const TABLE_HEAD_CELL = 'border-b border-hairline-on-frame bg-surface text-xs'
/*
 * The names' column of the tables of `/rechtslage`, wide enough that
 * „Niederösterreich" stands on one line (the matrices of `/vision` set
 * their own, by their names), and for both a line on its right from 44rem
 * (maintainer, 04.12.2026): a vertical line marks where a group of columns
 * begins, and the names are a group of their own. Bars, notes and opened
 * panels span the whole sheet and draw none.
 */
export const TABLE_NAME_COL = 'w-[10.75rem]'
export const TABLE_NAME_LINE = '@[44rem]:border-r @[44rem]:border-r-hairline'
/*
 * A row's one control covers its whole line by a stretched `::after` (one
 * control, no script), with its focus ring there, inside the line so the
 * frame's clipping cannot cut it. Its anchor changes with the width,
 * because a positioned `table-row` is not reliable in every browser and its
 * overlay would cover the sheet: below 44rem the line is a block or grid
 * `<tr>` and holds it; from 44rem the `<th>` holds it and it reaches the
 * sheet's right edge (`right: calc(100% - 100cqw)`); a browser without
 * container units drops that rule and keeps the name alone. The tables of
 * `/rechtslage` (04.12.2026); a matrix of `/vision` opens cell by cell and
 * so has a control per cell (23.12.2026).
 */
export const TABLE_ROW_STRETCH = [
  'after:absolute after:inset-0 @[44rem]:after:right-[calc(100%_-_100cqw)]',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')
export const TABLE_BODY = 'tabular-nums [&>tr+tr>*]:border-t [&>tr+tr>*]:border-hairline'
export const TH = 'px-3 py-2 font-medium'
export const TD = 'px-3 py-2'
