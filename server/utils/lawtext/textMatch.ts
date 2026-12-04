/**
 * Two Gesetzestexte compared by their wording: the share of one text's
 * five-word sequences („Schindeln") that stand word for word in the other
 * (04.12.2026, out of `scripts/corpus/meAntragJoin.ts`).
 *
 * WHY WORDING: no pointer in Parliament's data leads from a
 * Ministerialentwurf to the Initiativantrag or the committee's own motion
 * that carried its text (`shared/utils/antragPath.ts`). The measure and its
 * thresholds were calibrated by the script against documented draft →
 * Vorlage pairs and against shifted false pairs; the server's live match
 * (`routePathsService.ts`) and the script read this one module, so both
 * judge a pair alike.
 *
 * CONTAINMENT, NOT JACCARD: an Antrag often lifts a piece out of a large
 * draft, and Jaccard punishes the size ratio (the comment at the script's
 * `containment`).
 *
 * MEMORY: a text's shingles are kept as one sorted `Uint32Array` (4 bytes a
 * shingle), not as a `Set` (~40): the live match holds a period's open
 * drafts at once on a 384 MB heap.
 *
 * A SECOND SUCH MEASURE stands in `laender/vorlageMatch.ts` (22.10.2026):
 * Salzburg's draft against its Regierungsvorlage, five-word runs as text,
 * its own word split and threshold. The two are calibrated on different
 * documents and are not merged here.
 *
 * PURE MODULE — no Nuxt auto-imports, no I/O.
 */

/** Words per shingle. */
export const SHINGLE = 5
/** Below this many shingles (~64 words) nothing is judged: a dozen shingles stand in some Gesetzestext or other. */
export const MIN_JUDGED_SHINGLES = 60
/** „belegt": the share of the shorter text found in the longer, read off a gap in the data (0,41 → 0,77 in GP XXVIII). */
export const STRONG_SHARE = 0.6
/** The floor under every match: below it a share is evidence for nothing, whatever the corpus offers. */
export const FLOOR_SHARE = 0.25

/* Words and Paragraph signs only. Numbers stay in: amounts and dates are
 * what tells two Novellen to the same law apart. HTML entities are removed,
 * not decoded — both sides come from the same source and are encoded
 * alike. */
export function plainLawText(html: string): string {
  return String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#?[a-z0-9]+;/gi, ' ')
    .replace(/[^A-Za-zÄÖÜäöüß0-9§ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim()
}

/** FNV-1a, 32 bit. No cryptographic need, just spread. */
export function hash32(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/**
 * A plain text's shingles, hashed, without the formulae every Gesetzestext
 * shares („tritt mit dem der Kundmachung folgenden Tag in Kraft"), sorted
 * and unique.
 */
export function shinglesOf(text: string, formulae?: ReadonlySet<number>): Uint32Array {
  const words = text.split(' ')
  const out = new Set<number>()
  for (let i = 0; i + SHINGLE <= words.length; i++) {
    const h = hash32(words.slice(i, i + SHINGLE).join(' '))
    if (!formulae?.has(h)) out.add(h)
  }
  return Uint32Array.from(out).sort()
}

/** How many shingles two sorted arrays share. */
export function sharedShingles(a: Uint32Array, b: Uint32Array): number {
  let i = 0
  let j = 0
  let n = 0
  while (i < a.length && j < b.length) {
    if (a[i]! === b[j]!) { n++; i++; j++ } else if (a[i]! < b[j]!) i++
    else j++
  }
  return n
}

/** The two shares of one pair: how much of `a` stands in `b`, and of `b` in `a`. */
export function sharesOf(a: Uint32Array, b: Uint32Array): { aInB: number; bInA: number } {
  if (!a.length || !b.length) return { aInB: 0, bInA: 0 }
  const n = sharedShingles(a, b)
  return { aInB: n / a.length, bInA: n / b.length }
}

/** The script's measure: the share of the shorter text found in the longer. */
export function containmentOf(a: Uint32Array, b: Uint32Array): number {
  const { aInB, bInA } = sharesOf(a, b)
  return Math.max(aInB, bInA)
}

/**
 * The link to a Gegenstand's Gesetzestext as HTML. Draft, Antrag, Vorlage
 * and committee report all carry a group of that name (on a motion
 * „Gesetzestext (Arbeitsdokument ParlDion)"); Erläuterungen and
 * Textgegenüberstellung stay out, being of different length on the two
 * sides. Null where there is none.
 */
export function gesetzestextLink(groups: readonly { title?: string | null; documents?: readonly { type?: string | null; link?: string | null }[] | null }[] | null | undefined): string | null {
  const all = groups ?? []
  const preferred = all.find((g) => /^Gesetzestext/i.test(String(g?.title ?? '')))
  const group = preferred ?? all.find((g) => /Initiativantrag|Entwurf|Vorlage/i.test(String(g?.title ?? '')))
  return (group?.documents ?? []).find((d) => d?.type === 'HTML')?.link ?? null
}
