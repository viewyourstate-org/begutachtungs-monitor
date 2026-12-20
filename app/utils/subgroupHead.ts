/**
 * The heading of a group of rows inside a box (19.12.2026, maintainer: one
 * look for every in-between heading, white, and sticky). Used on `/wege`
 * (`WegMatrix`: „Gesetz aus einem Entwurf eines Ministeriums"), in the
 * lists (`EntryList`: the groups under „Meiste Stellungnahmen"), on
 * `/datenlage` (`DatenlageMatrix`: the levels' bars) and on `/zahlen`
 * (the groups of „Wie oft welcher Weg genutzt wird", 20.12.2026: a copy
 * of the old grey band in the page had escaped the change of 19.12.).
 *
 * On the rows' white, sentence case in the rows' face and the secondary
 * ink, so it is not mistaken for the column header's small capitals; air
 * above it and hairlines above and below set it off from the rows. Opaque,
 * because it sticks: under the box's sticky column header where there is
 * one, else at the window's top, until the next group's heading covers it.
 * The caller sets `top` (the header's measured height) and adds
 * `text-left` in a table.
 *
 * `SUBGROUP_HEAD_TYPE` is the look without the band's lines and padding,
 * for a bar that sets them itself (`DatenlageMatrix`, whose bar and note
 * read as one band).
 */
export const SUBGROUP_HEAD_TYPE = 'sticky z-[5] bg-surface px-4 font-sans text-sm font-medium text-ink-secondary'
export const SUBGROUP_HEAD = `${SUBGROUP_HEAD_TYPE} border-y border-hairline pt-4 pb-2`
