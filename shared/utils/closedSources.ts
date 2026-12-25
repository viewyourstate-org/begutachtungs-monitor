/**
 * The sources the monitor does not read (24.12.2026).
 *
 * THE RULE (maintainer, 24.12.2026): a source is read only where a licence,
 * its terms or its publisher allow it, or once its publisher has been asked
 * (`docs/decisions/foundations.md`). A source without that stands here, and
 * one whose publisher said no. Its reader stays in the code with its
 * fixtures and tests; the entry alone keeps it from asking.
 *
 * SWITCHING ONE ON is removing its entry. Everything that says or offers
 * what is read is derived from this list: the lists' gap sentences and
 * filters, their opening lines, `/quellen`, `/datenschutz`. So one line
 * does it, and `tests/closedSources.test.ts` holds it to that. Two things
 * it does not do: the cells of `datenlage.ts` say what a source publishes
 * and are read anew by hand, and so is the vision (`visionBestand.ts`,
 * `visionHaekchen.ts`, `WODURCH` in `visionPrompt.ts`). And
 * `landtagsevidenz-t` is a lock on an address alone: its reader and the
 * sentences on Tirol's Landtag are changed by hand
 * (`docs/decisions/laender.md`, Tirol).
 *
 * Two locks read it. By address (`isClosedUrl`): the upstream client
 * refuses the address before anything is sent, under every policy and on
 * every redirect hop (`server/utils/upstream/fetch.ts`), and so does the
 * reader of the Länder's PDFs (`landPdfBytes`). By use (`isClosedSource`):
 * the Landtag motions' registry leaves the reader out
 * (`server/utils/laender/antraege/index.ts`), and a Land's drafts are not
 * asked for (`readerOf` in `server/utils/laender/sources.ts`), so the lists
 * say „Nicht im Monitor" and not an outage. Oberösterreich needs the
 * second: its motions stand at the address its drafts are read from.
 *
 * A link is no access, so the hosts stay in `UPSTREAM_HOSTS` and the pages
 * go on linking them.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'

export type ClosedSourceKey = 'landtagsevidenz-t' | `antraege-${LandCode}` | `entwuerfe-${LandCode}`

export interface ClosedSource {
  /** `antraege-<land>`: the Land's register of the Landtag's motions. `entwuerfe-<land>`: what the Land's drafts are read from. */
  readonly key: ClosedSourceKey
  /** The exact host. */
  readonly host: string
  /** The paths that are closed, each with everything below it; without them the whole host is. */
  readonly paths?: readonly string[]
  /** The address also serves a source that is read, so it stays open and only the use is closed. */
  readonly sharedAddress?: true
  /**
   * `refused`: the publisher does not let programs read it. `unasked`:
   * neither licence nor terms allow it, and its publisher has not been asked.
   * The pages' sentences state the reason of the entries as they stand,
   * drafts refused and motions unasked (`landDraftsClosedDe`,
   * `landRegisterClosedDe`, and `closedReasonDe` beside it): an entry with
   * the other reason needs a sentence of its own first (`tests/closedSources.test.ts`).
   */
  readonly why: 'refused' | 'unasked'
  /** Since when it is not read (ISO). */
  readonly since: string
}

export const CLOSED_SOURCES: readonly ClosedSource[] = [
  // The Tiroler Landtag's Landtagsevidenz, by its operator's word.
  { key: 'landtagsevidenz-t', host: 'lte.tirol.gv.at', why: 'refused', since: '2026-12-15' },
  // Kärnten's drafts, their documents and what became of them: all of it stands on this one
  // host. Its robots.txt excludes programs, and its Impressum asks for a written permission.
  { key: 'entwuerfe-ktn', host: 'www.ktn.gv.at', why: 'refused', since: '2026-12-24' },
  // The Landtage's registers of motions; Steiermark's and Vorarlberg's are read.
  { key: 'antraege-bgld', host: 'ltmobil.bgld-landtag.at', why: 'unasked', since: '2026-12-24' },
  { key: 'antraege-noe', host: 'noe-landtag.gv.at', why: 'unasked', since: '2026-12-24' },
  { key: 'antraege-ooe', host: 'www2.land-oberoesterreich.gv.at', sharedAddress: true, why: 'unasked', since: '2026-12-24' },
  // The LPI; the drafts under `/pub/` on the same host are read.
  { key: 'antraege-sbg', host: 'service.salzburg.gv.at', paths: ['/lpi'], why: 'unasked', since: '2026-12-24' },
  // Infodat and its documents; the drafts under `/recht` on the same host are read.
  { key: 'antraege-w', host: 'www.wien.gv.at', paths: ['/infodat', '/ma08/infodat'], why: 'unasked', since: '2026-12-24' },
]

/** Whether `url` is an address the server links and never fetches. */
export function isClosedUrl(url: string, sources: readonly ClosedSource[] = CLOSED_SOURCES): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  return sources.some((s) =>
    s.host === parsed.hostname &&
    !s.sharedAddress &&
    (!s.paths || s.paths.some((p) => parsed.pathname === p || parsed.pathname.startsWith(`${p}/`))),
  )
}

/** Whether the source of this name is not read, whatever its address. */
export function isClosedSource(key: ClosedSourceKey, sources: readonly ClosedSource[] = CLOSED_SOURCES): boolean {
  return sources.some((s) => s.key === key)
}
