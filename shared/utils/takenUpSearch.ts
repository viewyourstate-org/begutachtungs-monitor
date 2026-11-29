/**
 * What the search for an account of the Begutachtung looks for in a
 * Regierungsvorlage's Erläuterungen (condition 1 of the count of
 * 28.11.2026, `docs/decisions/framing.md`; on a draft's page since
 * 29.11.2026). One list for the finder and for the sentence that says what
 * was searched: the finder's pattern is built from the stems
 * (`server/utils/parliament/takenUpFinder.ts`), and a page that says
 * „Keine Stelle gefunden, an der …" names the words from the same list, so
 * the two cannot drift apart.
 *
 * PURE MODULE — no imports: the server's finder, the corpus script and the
 * page read it alike.
 */

/** A word of the search: the stem the finder matches (case-insensitive, also inside a longer word), and the word as a sentence names it. */
export interface TakenUpWord {
  stem: string
  word: string
}

/**
 * The wording of the request (200/E XXV. GP, Punkt 2e) and of a Vorlage that
 * answers it: Begutachtung, Stellungnahme, Anregung, Einwendung, Rückmeldung,
 * and since 28.11.2026 „Ministerialentwurf": a Vorlage can say what it
 * changed against the draft by naming the draft alone („Der zunächst im
 * Ministerialentwurf (18/ME 28. GP) zusätzlich enthaltene Begriff … soll …
 * entfallen", 129 d.B. XXVIII). The order is the finder's.
 */
export const TAKEN_UP_WORDS: readonly TakenUpWord[] = [
  { stem: 'begutacht', word: 'Begutachtung' },
  { stem: 'stellungnahm', word: 'Stellungnahme' },
  { stem: 'anregung', word: 'Anregung' },
  { stem: 'einwendung', word: 'Einwendung' },
  { stem: 'rückmeldung', word: 'Rückmeldung' },
  { stem: 'ministerialentwurf', word: 'Ministerialentwurf' },
]

/** „„Begutachtung“, „Stellungnahme“, … oder „Ministerialentwurf“": the words searched, quoted, for a sentence. */
export function takenUpWordsDe(words: readonly TakenUpWord[] = TAKEN_UP_WORDS): string {
  const quoted = words.map((w) => `„${w.word}“`)
  return quoted.length > 1 ? `${quoted.slice(0, -1).join(', ')} oder ${quoted.at(-1)}` : (quoted[0] ?? '')
}
