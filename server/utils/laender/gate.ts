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

/** A Land's read as its state: a list whose entry could not be read is „Nicht lesbar", anything else that failed „nicht abrufbar". */
export function landSourceStateOf(result: PromiseSettledResult<unknown>): LandSourceState['state'] {
  if (result.status === 'fulfilled') return 'ok'
  return result.reason instanceof LandEntryError ? 'unreadable' : 'unavailable'
}
