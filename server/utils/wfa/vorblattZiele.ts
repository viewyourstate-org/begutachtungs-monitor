/**
 * The „Ziele" of a federal Vorblatt: the lead under the title of a RIS
 * record's page (05.12.2026, maintainer's request), where no parliamentary
 * Kurzinformation exists — a Verordnung, a Begutachtung only RIS holds.
 *
 * The form, read on 05.12.2026 in the cached Vorblätter of four
 * Verordnungen (Zulassungsstellenverordnung, Niederlassungsverordnung
 * 2026/2027, the F-Gas Durchführungsverordnungen, Prüfungstermine 2028–2030):
 * page 1 opens with „Vorblatt", then the heading „Ziele" (or „Ziel"), its
 * goals as „Ziel 1: …", „Ziel 2: …", then the heading „Inhalt". The same
 * order as Parliament's Kurzinformation of a Ministerialentwurf, which
 * shows the same Vorblatt's goals.
 *
 * Read only in exactly that form: „Vorblatt", directly under it „Ziel" or
 * „Ziele", and „Inhalt" before „Wesentliche Auswirkungen" or the end of
 * `MAX_LINES`. Anything else is no reading, and the page shows no lead:
 * a lead is a convenience, not a step of the procedure, so its absence
 * says nothing and needs no gap sentence. The words are the ministry's;
 * nothing is summarised or rephrased.
 *
 * A line that does not open „Ziel n:" goes on the item above it. A hyphen
 * at a line's end stays, with no space: the WFA tool's PDFs are not
 * hyphenated, so a hyphen there is the word's own („Reife- und
 * Diplomprüfung" keeps its space only where the next word is „und", as in
 * `explanationsPdf.ts`).
 *
 * Pure: no Nuxt, no I/O.
 */
import { WFA_HEADING, wfaLines } from './wirkungsdimensionen'

/** How far below „Vorblatt" the heading „Inhalt" must stand. */
const MAX_LINES = 40

const ITEM_RE = /^Ziel\s+\d+\s*:\s*(.*)$/
/** Words a line-end hyphen stands before and keeps, with a space: „Bundes- und Landesrecht". */
const KEEPS_SPACE_RE = /^(?:und|oder|bzw|sowie|bis|als|wie)\b/

function joined(text: string, next: string): string {
  if (!text) return next
  if (/[\p{L}\d]-$/u.test(text) && /^\p{Ll}/u.test(next) && !KEEPS_SPACE_RE.test(next)) return text + next
  return `${text} ${next}`
}

export interface ZieleReading {
  heading: 'Ziel' | 'Ziele'
  items: string[]
}

/** The goals of one Vorblatt (`linesOfPages`), or null where its page 1 has not the form read. */
export function vorblattZiele(raw: readonly string[]): ZieleReading | null {
  const lines = wfaLines(raw)
  const start = lines.indexOf('Vorblatt')
  if (start < 0) return null
  const heading = lines[start + 1]
  if (heading !== 'Ziel' && heading !== 'Ziele') return null
  const items: string[] = []
  let open = -1
  for (let i = start + 2; i < Math.min(lines.length, start + 2 + MAX_LINES); i++) {
    const line = lines[i]!
    if (line === 'Inhalt') {
      const read = items.map((t) => t.trim()).filter(Boolean)
      return read.length ? { heading, items: read } : null
    }
    if (line === WFA_HEADING) return null
    const item = ITEM_RE.exec(line)
    if (item) {
      items.push(item[1]!.trim())
      open = items.length - 1
    } else if (open >= 0) {
      items[open] = joined(items[open]!, line)
    } else {
      // Text under the heading before any „Ziel 1:": a form not read.
      return null
    }
  }
  return null
}
