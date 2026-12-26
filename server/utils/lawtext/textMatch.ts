/**
 * Two Gesetzestexte compared by their wording: the share of one text's
 * five-word sequences („Schindeln") that stand word for word in the other
 * (04.12.2026, out of `scripts/corpus/meAntragJoin.ts`).
 *
 * WHY WORDING: no pointer in Parliament's data leads from a
 * Ministerialentwurf to the Initiativantrag or the committee's own motion
 * that carried its text (`shared/utils/motionPath.ts`). The measure and its
 * thresholds were calibrated by the script against documented draft →
 * Vorlage pairs and against every foreign pair. The server's live match
 * (`routePathsService.ts`) and the script share this module's constants,
 * text reading, shingles, hash and link finder, and `routeMatch.ts`'s
 * judgement (`candidatesOf`, `carriedDrafts`); only the formulae differ,
 * the script filtering its period's and the server the periods' merged
 * list. The script counted in its own `Set`s until 05.12.2026; the switch
 * changed no row of the three periods' reports.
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
/**
 * „belegt": the share of the shorter text found in the longer, read off a
 * gap in the data. 0,6 until 05.12.2026 (the gap 0,50 → 0,62 over GP
 * XXVI–XXVIII); without the frame of an amendment the gap lies at
 * 0,49 → 0,59, and 0,6 would have cut 1301/A XXVII, the Homeoffice law that
 * carried 94/ME, off its draft.
 */
export const STRONG_SHARE = 0.55
/** The floor under every match: below it a share is evidence for nothing, whatever the corpus offers. From here to „belegt" it is a doubt: a part of the text may have been consulted. */
export const FLOOR_SHARE = 0.25
/**
 * Words in a row two texts must share for one to carry the other: a
 * provision, word for word (05.12.2026). The share alone cannot tell a
 * continuation from a law passed every year on one template: the
 * IFI-Beitragsgesetz 2023 stood at 0,60 in that of 2021 (XXVII), the
 * Homeoffice law 1301/A at 0,59 in 94/ME. Their longest passages: 46 words
 * against 66. Every „belegt" hit of GP XXVI–XXVIII shares one of at least
 * 57 (763/A); a false pair that shares one is set aside by the calibration
 * as sharing a provision, since 04.12.2026 with this length.
 */
export const SHARED_PASSAGE = 50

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

/* THE FRAME OF AN AMENDMENT (05.12.2026). Every Novelle to a law opens with
 * the same words: its own title („Bundesgesetz, mit dem das … geändert
 * wird"), „Der Nationalrat hat beschlossen", and per Artikel the law's full
 * name with its BGBl. citation, „zuletzt geändert durch das Bundesgesetz
 * BGBl. I Nr. …, wird wie folgt geändert". Two Novellen to the same law
 * share that frame and nothing else, and for a short text the frame alone is
 * a quarter to two fifths of it: 1020/A XXVIII stood at 0,41 in 91/ME, 628/A
 * at 0,35 in 5/ME, the IFI-Beitragsgesetz 2026 at 0,44 in that of 2025 —
 * each read as „a part of a consulted text" although no provision of the
 * one stands in the other. The formula filter does not catch it: a frame
 * repeats in the few Novellen to one law, not in eight documents.
 *
 * So the frame goes before the texts are compared, and with it what is
 * compared is what the law says. The title is cut up to „Der Nationalrat
 * hat beschlossen" (or „wolle beschließen"). A span after it is cut only where it ends in
 * „wird/werden wie folgt geändert", starts at „(Artikel n) Änderung
 * des/der" at most FRAME_WORDS before (not „Abänderung", „Veränderung"; or,
 * where the title was cut, at the text's start, a Novelle of one Artikel
 * having no such heading), names a BGBl. and holds none of the
 * words an amending instruction is made of („lautet", „ersetzt",
 * „angefügt", „eingefügt", „entfällt"): those are what the law says. A §
 * is no such sign, Parliament writes it as an entity, and entities are
 * removed, not decoded (`plainLawText`) — so „geändert" reads „ge ndert"
 * and „Änderung" „ nderung"; both spellings are matched. */
const FRAME_WORDS = 120
const FRAME_END = / (?:wird|werden) wie folgt ge(?:ä| )?ndert(?= |$)/g
const FRAME_START = /(?:^|(?<!(?:^| )(?:ab|ver|um)) )(?:artikel [0-9a-z]+ )?ä?nderung de[sr] /g
const INSTRUCTION = / (?:lautet|lauten|ersetzt|angef(?:ü| )?gt|eingef(?:ü| )?gt|entf(?:ä| )?llt|aufgehoben) /
/* „Hat beschlossen" in a Gesetzestext, „wolle beschließen" in a motion's —
 * and in some drafts (208/ME XXVII). */
const TITLE_END = / der nationalrat (?:hat beschlossen|wolle beschlie(?:ß| )?en)(?= |$)/

/** A plain law text without the frame every amendment to the same law shares. */
export function withoutAmendmentFrame(plain: string): string {
  let text = plain
  // The title, up to „Der Nationalrat hat beschlossen", where it opens the text.
  const end = TITLE_END.exec(text)
  const title = end?.index ?? -1
  const titleCut = title >= 0 && !INSTRUCTION.test(text.slice(0, title)) && text.slice(0, title).split(' ').length <= FRAME_WORDS * 2
  if (titleCut) text = text.slice(title + end![0].length).trimStart()
  const cuts: [number, number][] = []
  for (const end of text.matchAll(FRAME_END)) {
    const stop = end.index + end[0].length
    const windowStart = nthSpaceBefore(text, end.index, FRAME_WORDS)
    // The text's start counts only right after a cut title: a slice of a
    // text, or one whose title stayed, may open with what the law says.
    let start = titleCut && windowStart === 0 ? 0 : -1
    for (const s of text.slice(windowStart, end.index).matchAll(FRAME_START)) start = windowStart + s.index
    if (start < 0 || (cuts.length && start < cuts.at(-1)![1])) continue
    const span = text.slice(start, stop)
    if (!/ bgbl /.test(span) || INSTRUCTION.test(span)) continue
    cuts.push([start, stop])
  }
  if (!cuts.length) return text
  let out = ''
  let at = 0
  for (const [s, e] of cuts) { out += `${text.slice(at, s)} `; at = e }
  return `${out}${text.slice(at)}`.replace(/\s+/g, ' ').trim()
}

/** The index of the space `n` words before `at`, or 0. */
function nthSpaceBefore(text: string, at: number, n: number): number {
  let i = at
  for (let k = 0; k < n && i > 0; k++) i = text.lastIndexOf(' ', i - 1)
  return Math.max(0, i)
}

/** FNV-1a, 32 bit. No cryptographic need, just spread. */
export function hash32(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/** A Gesetzestext's shingles in the three forms the match reads (`routeMatch.ts`). */
export interface LawTextShingles {
  /** Sorted and unique, without the formulae: what the shares count. */
  shingles: Uint32Array
  /** Sorted and unique, the formulae kept: where a passage is looked up, so a formula inside a provision does not cut it in two. */
  shinglesWithFormulae: Uint32Array
  /** In reading order: the side a shared passage is read along. */
  sequence: Uint32Array
}

/**
 * A plain text's shingles, hashed, without the frame of an amendment
 * (`withoutAmendmentFrame`), in all three forms; the frame is cut and the
 * words hashed once. `formulae`: the formulae every Gesetzestext shares
 * („tritt mit dem der Kundmachung folgenden Tag in Kraft").
 */
export function lawTextShingles(text: string, formulae?: ReadonlySet<number>): LawTextShingles {
  const words = withoutAmendmentFrame(text).split(' ')
  const sequence = new Uint32Array(Math.max(0, words.length - SHINGLE + 1))
  for (let i = 0; i < sequence.length; i++) sequence[i] = hash32(words.slice(i, i + SHINGLE).join(' '))
  const shinglesWithFormulae = Uint32Array.from(new Set(sequence)).sort()
  const shingles = formulae ? shinglesWithFormulae.filter((h) => !formulae.has(h)) : shinglesWithFormulae
  return { shingles, shinglesWithFormulae, sequence }
}

/** A plain text's shingles without the frame and the `formulae`, sorted and unique (`lawTextShingles`). */
export function shinglesOf(text: string, formulae?: ReadonlySet<number>): Uint32Array {
  return lawTextShingles(text, formulae).shingles
}

/** A plain text's shingles without the frame, in reading order (`lawTextShingles`). */
export function shingleSequence(text: string): Uint32Array {
  return lawTextShingles(text).sequence
}

/**
 * The longest passage, in words, of the text `sequence` was read from whose
 * every shingle stands in `other` (sorted, unique; `shinglesWithFormulae`,
 * so a formula inside a provision does not cut it in two).
 */
export function longestSharedPassage(sequence: Uint32Array, other: Uint32Array): number {
  let best = 0
  let run = 0
  for (const h of sequence) {
    run = has(other, h) ? run + 1 : 0
    if (run > best) best = run
  }
  return best === 0 ? 0 : best + SHINGLE - 1
}

function has(sorted: Uint32Array, h: number): boolean {
  let lo = 0
  let hi = sorted.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    const v = sorted[mid]!
    if (v === h) return true
    if (v < h) lo = mid + 1
    else hi = mid - 1
  }
  return false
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
