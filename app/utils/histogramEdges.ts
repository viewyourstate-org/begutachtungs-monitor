/**
 * The edge labels of a histogram on a phone (06.12.2026, out of
 * `HistogramChart`, so a test can hold the rule). Pure module, no imports.
 */

/**
 * Whether a phone hides a histogram's edge label (06.12.2026, the time in
 * Parliament, nineteen columns): over a dozen columns a phone cannot hold a
 * number at every edge. The first and the last always stand, so the axis
 * says where it starts and where it ends; of the others every odd one goes,
 * and the one just before the last too, where it is even and would stand a
 * column from it (19 columns name 0, 2 … 16 and 19). `i` counts the edges,
 * from 0 to `columns`. Until 06.12.2026 every odd edge went, the last one
 * with it when the count was odd.
 */
export function edgeHiddenOnPhone(i: number, columns: number): boolean {
  if (columns <= 12 || i === 0 || i === columns) return false
  return i % 2 === 1 || i === columns - 1
}
