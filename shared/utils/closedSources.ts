/**
 * The sources the monitor does not read (24.12.2026).
 *
 * THE RULE (maintainer, 26.12.2026): a publisher is asked where its terms
 * demand consent; what its terms allow, or say nothing about, is read with
 * its source named, until the publisher says no
 * (`docs/decisions/foundations.md`; from 24.12.2026 a source without a
 * stated permission was not read either). A source whose terms demand a
 * consent that is not there stands here, and one whose publisher said no.
 * Its reader stays in the code with its fixtures and tests; the entry alone
 * keeps it from asking.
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
 * (`docs/decisions/laender.md`, Tirol). Before an entry goes, its reader is
 * held against the source's pages as they are then, and gets its row back in
 * `docs/decisions/watch.md`.
 *
 * Two locks read it. By address (`isClosedUrl`): the upstream client
 * refuses the address before anything is sent, under every policy and on
 * every redirect hop (`server/utils/upstream/fetch.ts`), and so does the
 * reader of the Länder's PDFs (`landPdfBytes`). By use (`isClosedSource`):
 * the Landtag motions' registry leaves the reader out
 * (`server/utils/laender/antraege/index.ts`), and a Land's drafts are not
 * asked for (`readerOf` in `server/utils/laender/sources.ts`; for Tirol's
 * Gesetzesentwürfe its reader there), so the lists
 * say „Nicht im Monitor" and not an outage. Oberösterreich needed the
 * second until 26.12.2026: its motions stand at the address its drafts are
 * read from (`sharedAddress`).
 *
 * A link is no access, so the hosts stay in `UPSTREAM_HOSTS` and the pages
 * go on linking them.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'

export type ClosedSourceKey = 'landtagsevidenz-t' | `antraege-${LandCode}` | `entwuerfe-${LandCode}` | 'gesetzentwuerfe-t'

export interface ClosedSource {
  /** `antraege-<land>`: the Land's register of the Landtag's motions. `entwuerfe-<land>`: what the Land's drafts are read from. `gesetzentwuerfe-t`: Tirol's list of Gesetzesentwürfe alone; its Verordnungsentwürfe come from another source, which is read. */
  readonly key: ClosedSourceKey
  /** The exact host. */
  readonly host: string
  /** The paths that are closed, each with everything below it; without them the whole host is. */
  readonly paths?: readonly string[]
  /** The address also serves a source that is read, so it stays open and only the use is closed. */
  readonly sharedAddress?: true
  /**
   * `refused`: the publisher does not let programs read it. `unsettled`:
   * whether the monitor may read it is not settled, because its terms demand
   * a consent that is not there, or because the maintainer has not decided.
   * The pages' sentences state the reason of the entries as they stand,
   * drafts refused, Gesetzesentwürfe alone and motions unsettled (`landDraftsClosedDe`,
   * `landRegisterClosedDe`, and `closedReasonDe` beside it): an entry with
   * the other reason needs a sentence of its own first (`tests/closedSources.test.ts`).
   */
  readonly why: 'refused' | 'unsettled'
  /** Since when it is not read (ISO). */
  readonly since: string
}

export const CLOSED_SOURCES: readonly ClosedSource[] = [
  // The Tiroler Landtag's Landtagsevidenz, by its operator's word (15.12.2026): no automated access, the petition
  // overview included.
  { key: 'landtagsevidenz-t', host: 'lte.tirol.gv.at', why: 'refused', since: '2026-12-15' },
  // Kärnten's drafts, their documents and what became of them: all of it stands on this one
  // host. Its robots.txt excludes programs, and its Impressum asks for a written permission.
  { key: 'entwuerfe-ktn', host: 'www.ktn.gv.at', why: 'refused', since: '2026-12-24' },
  // Tirol's list of Gesetzesentwürfe. The Land's Impressum demands an application before any use beyond one's own
  // information; until 26.12.2026 the list was read all the same. The Verordnungsentwürfe come from data.gv.at (CC BY 4.0).
  { key: 'gesetzentwuerfe-t', host: 'www.tirol.gv.at', paths: ['/buergerservice/landesgesetze-verordnungen-und-richtlinien/gesetzentwuerfe-in-begutachtung'], why: 'unsettled', since: '2026-12-26' },
  // The Landtage's registers of motions; Burgenland's, Oberösterreich's, Steiermark's and Vorarlberg's are read.
  // The Landtag's Impressum demands a written permission.
  { key: 'antraege-noe', host: 'noe-landtag.gv.at', why: 'unsettled', since: '2026-12-24' },
  // The LPI; the drafts under `/pub/` on the same host are read. Its terms demand no consent; it stays off until the maintainer has decided.
  { key: 'antraege-sbg', host: 'service.salzburg.gv.at', paths: ['/lpi'], why: 'unsettled', since: '2026-12-24' },
  // Infodat and its documents; the drafts under `/recht` on the same host are read. The city's Impressum demands
  // consent and exempts its „offiziellen, kostenlosen Informationen"; whether the Infodat is among them is open.
  { key: 'antraege-w', host: 'www.wien.gv.at', paths: ['/infodat', '/ma08/infodat'], why: 'unsettled', since: '2026-12-24' },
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
