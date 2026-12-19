/**
 * „Gelesen" at a § of a text comparison (19.12.2026): the reader ticks a
 * Paragraph as read, the way a GitHub review ticks a file as viewed, and
 * the tick closes it. Kept in the reader's own browser and nowhere else.
 *
 * WHY THE BROWSER, AGAINST THE SITE'S RULE (maintainer, 19.12.2026). The
 * site keeps nothing in the reader's browser (`no-cookie` in
 * `scripts/rules/houseRules.ts`). This file is the one exception: the mark
 * is set by the reader alone, for a function they asked for, read back only
 * by this page in their browser and never sent anywhere — no request
 * carries it, the server never sees it. Without storage the function is
 * gone on the next visit, and the long comparisons (58/ME: 413 units) are
 * read over several. Every other file stays under the rule.
 *
 * WHAT A MARK IS KEYED BY: a fingerprint of the comparison (the draft and
 * the pair of texts), the law, the unit, and THE TEXT THE ROW SHOWS — both
 * sides. So a mark belongs to the text that was read, not to a number:
 * where a later version or another pair shows the same § with other words,
 * the fingerprint differs, the mark does not match, and the § opens again
 * as unread. That is wanted. A „Gelesen" that survived a change of text
 * would claim the reader had read words they never saw. The price: a mark
 * also lapses where only our reading of the text changes (a reader fix), and
 * a mark on one pair is not one on the next. Both err towards „read it
 * again".
 *
 * The hash is cyrb53, short and not cryptographic: it only has to keep
 * two units of one page apart, and the stored map should stay small. A
 * collision marks a § read that was not; at 53 bits over a few thousand
 * entries that is not a case worth more code.
 *
 * THE STORE. One key (`READ_MARKS_KEY`), one JSON object fingerprint → day
 * (days since 1970, a number). At most `READ_MARKS_CAP` entries; past it
 * the oldest days go first. Every access in try/catch: storage that is
 * missing, blocked (a private window, a sandbox), full or holding something
 * that is not our map leaves the marks in memory for this page only, and
 * nothing else changes. One state for the whole page, loaded once after
 * mount (never on the server, never during hydration: the server renders
 * every § open and unread, `DiffUnitFold`), written on every change. A
 * write first reads what is stored, so a second tab's marks are not
 * overwritten by this tab's older copy — unless a write was refused, after
 * which this tab's memory is the fuller copy and the base.
 *
 * The German words of the control stand here too (`READ_MARKS_DE`), so a
 * second language replaces this table and nothing in the templates.
 */
import { shallowRef, type ShallowRef } from 'vue'

/** Neutral on purpose: no host name, so a copy of the site under another address keeps its own. */
export const READ_MARKS_KEY = 'gelesen'

/** About 100 KB of JSON at 20 bytes an entry; far more §§ than a reader works through. */
export const READ_MARKS_CAP = 5000

const DAY_MS = 86_400_000

export const READ_MARKS_DE = {
  label: 'Gelesen',
  /** Read after the label, so the checkbox's name says which unit: „Gelesen, § 6 Erweiterte Gefahrenerforschung". */
  subject: (subject: string) => `, ${subject}`,
  /**
   * The group header's count. „als gelesen markiert", not „gelesen"
   * (maintainer, 19.12.2026): on these pages „gelesen" also says that the
   * monitor read a text, and the bare count could read as its coverage.
   */
  count: (read: number, total: number) => `${read} von ${total} als gelesen markiert`,
} as const

/**
 * cyrb53 (bryc, public domain): two 32-bit multiply-xorshift lanes
 * folded to 53 bits, written in base 36.
 */
export function cyrb53(text: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/**
 * The fingerprint of one unit as shown: the parts in order, joined by a
 * character no law text carries, so „a|bc" and „ab|c" stay two. A missing
 * part (a removed unit's new text) is an empty string, never dropped.
 */
export function readFingerprint(parts: readonly (string | null | undefined)[]): string {
  return cyrb53(parts.map((p) => p ?? '').join('\u0000'))
}

function todayDay(now = Date.now()): number {
  return Math.floor(now / DAY_MS)
}

/** The stored map, or an empty one for anything that is not ours: an entry that is no whole number is dropped. */
export function parseReadMarks(raw: string | null | undefined): Map<string, number> {
  const out = new Map<string, number>()
  if (!raw) return out
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return out
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out
  for (const [fp, day] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof day === 'number' && Number.isInteger(day) && day >= 0) out.set(fp, day)
  }
  return out
}

/**
 * The map with one mark set (`day`) or taken off (null), cut to `cap` by
 * dropping the oldest days. A mark set again moves to the end, so among one
 * day's marks the earliest set go first.
 */
export function withReadMark(marks: ReadonlyMap<string, number>, fp: string, day: number | null, cap = READ_MARKS_CAP): Map<string, number> {
  const next = new Map(marks)
  next.delete(fp)
  if (day !== null) next.set(fp, day)
  if (next.size <= cap) return next
  // Stable sort: equal days keep their order of setting.
  const kept = [...next.entries()].sort((a, b) => a[1] - b[1]).slice(next.size - cap)
  return new Map(kept)
}

export interface ReadMarkStore {
  /** The marks this page knows; empty until `load`. */
  readonly marks: ShallowRef<ReadonlyMap<string, number>>
  /** Whether `load` ran: until then every unit reads as unread, as the server rendered it. */
  readonly loaded: ShallowRef<boolean>
  load(): void
  has(fp: string): boolean
  set(fp: string, read: boolean): void
}

/** The storage, or null where the browser refuses it; reading `localStorage` itself can throw. */
function browserStorage(): Storage | null {
  try {
    // Through `globalThis`, which the tools' typecheck knows without the DOM's types.
    return (globalThis as { localStorage?: Storage }).localStorage ?? null
  } catch {
    return null
  }
}

export function createReadMarkStore(storage: () => Storage | null = browserStorage, today: () => number = todayDay): ReadMarkStore {
  const marks = shallowRef<ReadonlyMap<string, number>>(new Map())
  const loaded = shallowRef(false)

  function read(): Map<string, number> | null {
    try {
      const s = storage()
      return s ? parseReadMarks(s.getItem(READ_MARKS_KEY)) : null
    } catch {
      return null
    }
  }

  /*
   * Whether the last write was refused (full, or a browser that reads and
   * will not write). From then on memory holds marks storage lacks, so a
   * change builds on memory, not on what is stored: on the stored map every
   * tick dropped the ticks before it. A write that succeeds again stores
   * the whole of memory and ends it.
   */
  let writeFailed = false

  function write(next: ReadonlyMap<string, number>): void {
    try {
      storage()?.setItem(READ_MARKS_KEY, JSON.stringify(Object.fromEntries(next)))
      writeFailed = false
    } catch {
      // Full or refused: the marks stay in memory for this page.
      writeFailed = true
    }
  }

  return {
    marks,
    loaded,
    load() {
      if (loaded.value) return
      const stored = read()
      // Marks set before the load (none in practice) are kept beside the stored ones.
      if (stored) marks.value = new Map([...stored, ...marks.value])
      loaded.value = true
    },
    has(fp) {
      return loaded.value && marks.value.has(fp)
    },
    set(fp, isRead) {
      // What another tab stored since, with this one change on top; once a
      // write was refused, this tab's memory (`writeFailed`).
      const base = (writeFailed ? null : read()) ?? marks.value
      const next = withReadMark(base, fp, isRead ? today() : null)
      marks.value = next
      write(next)
    },
  }
}

/**
 * The page's one store. Module state is shared across requests on the
 * server, which is why nothing there loads or sets it: `load` runs in
 * `onMounted` only (`useUnitFolds`), and a change comes from a click.
 */
export const readMarks: ReadMarkStore = createReadMarkStore()
