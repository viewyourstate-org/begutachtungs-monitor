/**
 * A Land's Textgegenüberstellung as the Land served it, held for a day, for
 * the comparison of the text in force with the draft (`compareTgu`,
 * 13.12.2026).
 *
 * WHY. The comparison above is kept for a day only when it is complete
 * (`landLawDiffService.ts`, `onlyComplete`): a § whose RIS check failed must
 * not stand for a day as unchecked. So while RIS was down, every view of a
 * Land's comparison fetched the Textgegenüberstellung from the Land again and
 * parsed it again — Vorarlberg's at the Crawl-delay of 1 s the Land asks
 * for, Oberösterreich's, Kärnten's, Tirol's (until 15.12.2026) and the
 * others alike. Behind
 * this cache a RIS outage costs the Land one request per document and day,
 * not one per view; the parse is cheap beside the fetch and stays fresh,
 * so a fix to a reader shows at once.
 *
 * THE BYTES, NOT THE PAGES: each Land's reader loads its pages its own way
 * (text, geometry, colour and rule), and only the bytes are one thing for
 * all six. Fetched, not derived (`cache/base.ts`), base64 because a cached
 * value goes through JSON (`annex/annexPdfService.ts`). For Wien they are
 * the draft's whole PDF, whose text the draft check holds as pages beside
 * them (`pdfPagesService.ts`): one document twice, for a day.
 *
 * KEYED BY THE URL (`storageKeyOf`), as the comparison is
 * (`landComparisonKey`). Where a replaced document gets a new address —
 * Vorarlberg's carries an id and a timestamp — it is a new key. Where the
 * address names the document by its label, as Tirol's on the Landtag's
 * page did until 15.12.2026 (`tirol.ts`; the Landtag does not let programs
 * read its Landtagsevidenz), a replacement under the same label is read after
 * the day, as the complete comparison above it is. The URL comes from the draft's documents as the
 * list was last read, never from this cache, so a version the Land stopped
 * linking is not read from here either (Vorarlberg's condition,
 * `docs/decisions/foundations.md`).
 *
 * BOUNDED in a memory mount of its own, apart from `cache`
 * (`nuxt.config.ts`, `cache:nitro:functions:land-tgu-pdf`, 8 MB): a run of
 * opened comparisons evicts Textgegenüberstellungen, never the RIS corpus.
 * Each one is kept for every view, complete or not — which comparison will
 * fail is known only after the read —, and a complete one's bytes are not
 * asked again that day; the mount's budget is what that costs. A document
 * past `KEEP_MAX_BYTES` is read and not kept. The 124
 * Textgegenüberstellungen the land guard holds measured 250 kB at the
 * median and 2,2 MB at the largest (13.12.2026); the fetch itself stops at
 * 30 MB (`texts/read.ts`).
 *
 * A failed fetch throws, and Nitro stores no throw: the next view asks the
 * Land again.
 */
import { storageKeyOf } from '../../cache/key'
import { LAND_TGU_BYTES_TTL_S } from '../../cache/ttl'
import { landPdfBytes } from './read'

/** The largest document kept: twice the largest measured. */
export const KEEP_MAX_BYTES = 4 * 1024 * 1024

/** `validate`: a document kept only up to `KEEP_MAX_BYTES`, counted from its base64 without decoding it. */
export function keptIfSmall(entry: { value?: unknown }): boolean {
  return typeof entry.value === 'string' && Buffer.byteLength(entry.value, 'base64') <= KEEP_MAX_BYTES
}

const fetchTguBase64 = defineCachedFunction(
  async (url: string): Promise<string> => Buffer.from(await landPdfBytes(url)).toString('base64'),
  {
    name: 'land-tgu-pdf',
    getKey: (url: string) => storageKeyOf(url),
    maxAge: LAND_TGU_BYTES_TTL_S,
    swr: false,
    validate: keptIfSmall,
  },
)

/** The Textgegenüberstellung's bytes, through the cache: a `BytesReader` for `compareTgu`. */
export async function cachedTguBytes(url: string): Promise<Uint8Array> {
  return new Uint8Array(Buffer.from(await fetchTguBase64(url), 'base64'))
}
