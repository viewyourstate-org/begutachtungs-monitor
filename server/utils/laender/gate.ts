import type { LandCode, LandSourceState } from '#shared/types'

/**
 * A Land's page was fetched but is not the list it should be (`salzburg.ts`,
 * „THE GATE"). Thrown, never caught into an empty list: the Land then reads
 * as „nicht abrufbar", and the cache keeps nothing.
 */
export class LandSourceError extends Error {
  constructor(
    readonly land: LandCode,
    reason: string,
  ) {
    super(`${land}: ${reason}`)
    this.name = 'LandSourceError'
  }
}

/**
 * The page is the Land's list, but an entry on it could not be read
 * (09.12.2026): the Land answered, the monitor's reading failed. The Land
 * then reads as „Nicht lesbar", not „Gerade nicht abrufbar"
 * (`docs/decisions/ui.md`, the four lead words). Thrown only after the
 * reader has recognised the list (its heading, its count); a page that may
 * not be the list at all, a maintenance page among them, stays a plain
 * `LandSourceError`.
 */
export class LandEntryError extends LandSourceError {
  constructor(land: LandCode, reason: string) {
    super(land, reason)
    this.name = 'LandEntryError'
  }
}

/**
 * The Land's drafts are not read (`closedSources.ts`, 24.12.2026). Thrown
 * in place of its reader, so nothing is asked; no failure, and nothing to
 * log: the Land reads as „Nicht im Monitor".
 */
export class LandNotReadError extends LandSourceError {
  constructor(land: LandCode) {
    super(land, 'wird nicht gelesen (closedSources.ts)')
    this.name = 'LandNotReadError'
  }
}

/**
 * The Land's cold read is under way and nothing says it will fail
 * (26.12.2026): Steiermark's takes minutes after a restart, at the pace its
 * firewall allows. For a reader it is „nicht abrufbar" like any other; the
 * uptime probe passes it over (`LandSourceState.reading`).
 */
export class LandReadingError extends LandSourceError {
  constructor(land: LandCode, reason: string) {
    super(land, reason)
    this.name = 'LandReadingError'
  }
}

/** A Land's read as its state: a Land not read is „Nicht im Monitor", a list whose entry could not be read „Nicht lesbar", anything else that failed „nicht abrufbar". */
export function landSourceStateOf(result: PromiseSettledResult<unknown>): LandSourceState['state'] {
  if (result.status === 'fulfilled') return 'ok'
  if (result.reason instanceof LandNotReadError) return 'outOfScope'
  return result.reason instanceof LandEntryError ? 'unreadable' : 'unavailable'
}
