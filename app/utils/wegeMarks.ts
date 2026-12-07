/**
 * The marks of `/wege`, shared by the page's legend and its matrices
 * (`WegMatrix`): a round ink dot for a station, a blue square where one can
 * take part — shape and colour both — each with its „in some cases" beside
 * it (a grey dot, the blue square outlined), and a dash for „entfällt". The word stays beside it for screen readers
 * (`WEG_CELL_LABEL`, `wegCellLabel`).
 *
 * A STATION ONLY IN SOME CASES IS A GREY DOT, NOT „?" (07.12.2026,
 * maintainer): the question mark of „je nach Fall" read as „unknown",
 * while most such cells are known to differ from case to case. The grey is `/rechtslage`'s „only some"
 * (`RechtslageMark`, `--color-fill-mid`, 3.61:1 on white), at the station
 * dot's size, so a row reads as one scale: always, in some cases, never.
 * Not an empty circle: beside the ink dot it reads as „does not pass",
 * which is the dash's word, as `/rechtslage` found for „nicht geregelt".
 *
 * „STELLUNGNAHME IN MANCHEN FÄLLEN" IS THE BLUE SQUARE OUTLINED (07.12.2026,
 * maintainer: „je nach Fall" split in two, `WegCell`). The square because
 * the shape says what a mark is (a dot a station, a square a door), the
 * shade how sure: as the grey dot to the ink dot. Not a pale fill: every
 * blue pale enough to read as „less" stays under 3:1 on white (#9ec5f4
 * 1.79:1, #6da7ec 2.50:1), the 3:1 a mark needs (WCAG 2.2, 1.4.11), and
 * the first above it (#3987e5, 3.64:1) is the full blue's twin (1.21:1). So
 * the full blue draws the edge (`--color-accent`, 4.42:1 on white) and the
 * wash fills it (`--color-accent-wash`, decoration only).
 */
import type { WegCell } from './wege'

/*
 * IN A CONTRAST THEME (forced colours) the browser drops backgrounds, and
 * the three drawn marks were empty boxes (review, 07.12.2026). So the two
 * filled ones keep their fill in the system's text colours, the station's
 * in `CanvasText` and the blue square's in `LinkText`, and the grey dot
 * becomes a ring in `CanvasText`: full, ring and dash still tell always,
 * in some cases and never apart; the outlined square keeps its edge in
 * `LinkText` on the `Canvas`, so it stays apart from the filled one. Words for screen readers are unchanged.
 */
export const WEG_MARK_CLASS: Record<WegCell, string> = {
  durch: 'inline-block size-2.5 rounded-full bg-ink forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]',
  stellungnahme: 'inline-block size-3.5 rounded-[3px] bg-accent forced-colors:forced-color-adjust-none forced-colors:bg-[LinkText]',
  'stellungnahme-teils': 'inline-block size-3.5 rounded-[3px] border-2 border-accent bg-accent-wash forced-colors:forced-color-adjust-none forced-colors:border-[LinkText] forced-colors:bg-[Canvas]',
  teils: 'inline-block size-2.5 rounded-full bg-fill-mid forced-colors:border forced-colors:border-[CanvasText]',
  entfaellt: 'text-ink-secondary',
}

export const WEG_MARK_GLYPH: Record<WegCell, string> = { durch: '', stellungnahme: '', 'stellungnahme-teils': '', teils: '', entfaellt: '–' }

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
