/**
 * A link to one § of a text comparison (19.12.2026), so a reader can send a
 * single Paragraph to someone: every § row of the three comparisons
 * (`DiffUnitFold`) carries an id and a `#` link to it.
 *
 * THE ID: the comparison section's own anchor, then the law, then the unit,
 * joined by `--`:
 *
 *   textvergleich--aenderung-des-asylgesetzes-2005--z-3
 *   textvergleich-gesetz--p-19a
 *
 * Readable, so an address says where it leads. The section's anchor first,
 * so a page with two comparisons (Bund: the Textgegenüberstellung and up to
 * four steps; a Land: up to five) never gives one § id twice, and so a
 * section can tell from the hash alone that the link is its own
 * (`unitAnchorOf`). `--` as the joint because no section anchor and no slug
 * holds two hyphens in a row (`anchorSlug` folds every run into one), so
 * `textvergleich--…` is never mistaken for `textvergleich-ausschuss--…`.
 *
 * The law is left out where the comparison has only one (most Länder, every
 * single-law draft): there it says nothing and would double the length. A
 * law's name is cut at a word to 48 characters; the Länder name a group by
 * its whole Kundmachung („31. Gesetz vom 25. März 2026, mit dem das …").
 *
 * STABLE: computed once per response over every unit, never over what the
 * search or the cut of a long group leaves, so an id is the same after a
 * reload, a search and „weitere anzeigen". A slug met twice in one section
 * (a Ziffer removed and one inserted under the same number, a § the annex
 * prints twice, „§ 5.#2") takes `-2`, `-3` in reading order.
 *
 * The German words of the link stand here too (`UNIT_LINK_DE`), so a second
 * language replaces this table and nothing in the template.
 */

/** Between the section's anchor, the law and the unit. */
const UNIT_ANCHOR_SEP = '--'

/** A law's name in an id, at most; cut at a word. */
const GROUP_SLUG_MAX = 48

/** The rows before a law's first §, which have no designation. */
const LEAD_SLUG = 'eingang'

export const UNIT_LINK_DE = {
  /** The `#` link's accessible name: „Link zu § 19a Kleinkindgruppen". */
  label: (subject: string) => `Link zu ${subject}`,
} as const

const TRANSLIT: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/**
 * Lowercase ASCII words joined by single hyphens: umlauts written out
 * („Änderung" → „aenderung"), „§" as „p" and „§§" as „pp" („§ 19a" →
 * „p-19a"), other accents dropped, everything else a joint. Cut at a word
 * to `max` characters where one is given.
 */
export function anchorSlug(text: string, max = Number.POSITIVE_INFINITY): string {
  let s = text
    .toLowerCase()
    .replace(/§§/g, ' pp ')
    .replace(/§/g, ' p ')
    .replace(/[äöüß]/g, (c) => TRANSLIT[c] ?? c)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (s.length > max) {
    const cut = s.slice(0, max + 1)
    const end = cut.lastIndexOf('-')
    s = (end > 0 ? cut.slice(0, end) : s.slice(0, max)).replace(/-+$/, '')
  }
  return s
}

/** Where a § id leads within its section (`useUnitAnchors`). */
export interface UnitAnchorTarget {
  /** The group's key, as `useDiffFilters` opens it. */
  group: string
  /** The § as `useUnitFolds` folds it. */
  foldKey: string
}

/** One unit as the id sees it: its law (the group's key) and its designation as printed. */
export interface UnitAnchorItem {
  group: string
  unit: string
}

/** `base`, or `base-2`, `base-3` … — the first not yet taken. */
function unique(base: string, taken: Set<string>): string {
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
  taken.add(id)
  return id
}

/**
 * The ids of a section's units, in the order given — which must be the
 * response's whole order, unsearched and uncut (see the head of this file).
 */
export function unitAnchorIds(section: string, items: readonly UnitAnchorItem[]): string[] {
  const groups = [...new Set(items.map((i) => i.group))]
  const groupSlugs = new Map<string, string>()
  if (groups.length > 1) {
    const taken = new Set<string>()
    groups.forEach((g, i) => groupSlugs.set(g, unique(anchorSlug(g, GROUP_SLUG_MAX) || String(i + 1), taken)))
  }
  const taken = new Set<string>()
  return items.map((item) => {
    const unit = anchorSlug(item.unit) || LEAD_SLUG
    const group = groupSlugs.get(item.group)
    return unique([section, group, unit].filter(Boolean).join(UNIT_ANCHOR_SEP), taken)
  })
}

/** The § id a hash names if it is one of `section`'s, else null. */
export function unitAnchorOf(hash: string, section: string): string | null {
  let id: string
  try {
    id = decodeURIComponent(hash.replace(/^#/, ''))
  } catch {
    return null
  }
  return id.startsWith(section + UNIT_ANCHOR_SEP) && id.length > section.length + UNIT_ANCHOR_SEP.length ? id : null
}
