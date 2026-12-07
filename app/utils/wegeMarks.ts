/**
 * The marks of `/wege`, shared by the page's legend and its matrices
 * (`WegMatrix`): a round ink dot for a station, a blue square where one can
 * take part — shape and colour both — a grey dot for „je nach Fall" and a
 * dash for „entfällt". The word stays beside it for screen readers
 * (`WEG_CELL_LABEL`, `wegCellLabel`).
 *
 * „JE NACH FALL" IS A GREY DOT, NOT „?" (07.12.2026, maintainer): the
 * question mark read as „unknown", while most such cells are known to
 * differ from case to case. The grey is `/rechtslage`'s „only some"
 * (`RechtslageMark`, `--color-fill-mid`, 3.61:1 on white), at the station
 * dot's size, so a row reads as one scale: always, in some cases, never.
 * Not an empty circle: beside the ink dot it reads as „does not pass",
 * which is the dash's word, as `/rechtslage` found for „nicht geregelt".
 */
import type { WegCell } from './wege'

/*
 * IN A CONTRAST THEME (forced colours) the browser drops backgrounds, and
 * the three drawn marks were empty boxes (review, 07.12.2026). So the two
 * filled ones keep their fill in the system's text colours, the station's
 * in `CanvasText` and the blue square's in `LinkText`, and the grey dot
 * becomes a ring in `CanvasText`: full, ring and dash still tell always,
 * in some cases and never apart. Words for screen readers are unchanged.
 */
export const WEG_MARK_CLASS: Record<WegCell, string> = {
  durch: 'inline-block size-2.5 rounded-full bg-ink forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]',
  stellungnahme: 'inline-block size-3.5 rounded-[3px] bg-accent forced-colors:forced-color-adjust-none forced-colors:bg-[LinkText]',
  entfaellt: 'text-ink-secondary',
  offen: 'inline-block size-2.5 rounded-full bg-fill-mid forced-colors:border forced-colors:border-[CanvasText]',
}

export const WEG_MARK_GLYPH: Record<WegCell, string> = { durch: '', stellungnahme: '', entfaellt: '–', offen: '' }

/* A group's bar inside the card, at both widths: the page's ground as a
 * quiet band between the white rows, the name in the rows' size AND in the
 * rows' typeface (`font-sans`, 16.11.2026): the bar is a `th` in a table
 * and an `h2` elsewhere, and the base style sets every h2 in the heading
 * serif — so „Nicht im Monitor" stood in another typeface than the bars
 * above it. */
export const WEG_SECTION_BAR = 'border-b border-hairline bg-page px-4 py-2 text-left font-sans text-sm font-semibold text-ink'

/* A subgroup's heading under the group's bar (07.12.2026, `WEG_SECTIONS`):
 * quieter than the bar, on the rows' white, the start of the rows under it
 * in the secondary ink; the hairline under it ties it to them. Same
 * typeface rule as the bar: a `th` and an `h3`. */
export const WEG_SUBSECTION_HEAD = 'border-b border-hairline px-4 pt-4 pb-2 text-left font-sans text-sm font-medium text-ink-secondary'
