/**
 * The classes of a `<table>` in a `TableFrame` whose head sticks to the
 * window (28.11.2026, `/zahlen`; the site's table style of `/statistik`).
 * Pure module.
 *
 *  - `border-separate`, not the default `collapse`: a collapsed border
 *    belongs to the table and stays behind when a head cell sticks, so rows
 *    would show through under the head. Each cell carries its own hairline
 *    instead (`TABLE_BODY`: the top line of every row after the first).
 *  - the whole `<thead>` sticks, not each cell, so a head that wraps needs
 *    no offset measured or written down. Its cells are opaque in the white
 *    of the frame (`bg-surface`): a table whose head sticks has rows that
 *    lead on, and those stand on white (`TableFrame`).
 */
export const TABLE = 'w-full border-separate border-spacing-0 text-sm'
export const TABLE_HEAD = 'sticky top-0 z-10 bg-surface text-ink-muted'
export const TABLE_HEAD_CELL = 'border-b border-hairline bg-surface'
export const TABLE_BODY = 'tabular-nums [&>tr+tr>*]:border-t [&>tr+tr>*]:border-hairline'
export const TH = 'px-3 py-2 font-medium'
export const TD = 'px-3 py-2'
