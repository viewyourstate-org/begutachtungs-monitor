/**
 * Pages of the site that moved to a new address, old → successor
 * (10.12.2026). The redirects themselves are the 301s in `routeRules`
 * (`nuxt.config.ts`); this record is for what keeps an old address as
 * data: an entry of „Feedback zum Monitor" stores the path it was written
 * on, and one written before the move carries the old list's address. It
 * stays a page of the site (`isSitePage`) and is named by its successor's
 * name (`pageNameDe`, „Umgesetzt auf der Seite …").
 *
 * Only pages an entry can carry: the feedback form exists since
 * 30.11.2026, so older moves (`/so-funktionierts`, `/begutachtungen`) have
 * no entry to name. `tests/sitePages.test.ts` holds each line against its
 * redirect.
 *
 * Pure module.
 */
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, WEGE_PATH } from './levelPaths'
import { VISION_CHANGES_PATH } from './visionAddress'

/**
 * The header turned from kinds to levels, and two lists it named moved with
 * it; the EU's ways joined the one page of ways. `/eu-recht` is no line
 * here: it stays a page, „EU-Recht in Österreich" (10.12.2026), and an
 * entry written on it is named by it.
 */
export const MOVED_PAGES: Readonly<Record<string, string>> = {
  '/entwuerfe': BUND_DRAFTS_PATH,
  '/anliegen': BUND_ANLIEGEN_PATH,
  // The EU's ways, on the one page of ways since 10.12.2026.
  '/eu-recht/wege': WEGE_PATH,
  // „Datenlage der Quellen“: what each publishes stands on the vision's third part.
  '/datenlage': VISION_CHANGES_PATH,
}

/** The successor of a moved page's path (one slash at its end ignored), or null. */
export function movedPageSuccessor(path: string): string | null {
  const bare = path.replace(/(.)\/$/, '$1')
  return Object.hasOwn(MOVED_PAGES, bare) ? MOVED_PAGES[bare]! : null
}
