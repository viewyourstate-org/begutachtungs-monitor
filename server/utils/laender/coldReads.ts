/**
 * Reads that take longer than any request waits, minutes after a restart
 * (Steiermark's closed periods, at the pace its firewall allows): what is
 * not in within the budget goes on behind the answer, and the Land is „nicht
 * abrufbar" meanwhile.
 *
 * Whether such a read is still coming or has failed is told apart for the
 * uptime probe (26.12.2026), which else took every restart for a broken
 * source. A read that failed counts as failed until it comes through: one
 * of them under way again is no sign that it will, so a source that blocks
 * us raises the alarm.
 */
import type { LandCode } from '#shared/types'
import { withinBudget } from '../http/budget'
import { LandReadingError, LandSourceError } from './gate'
import { LandSiteBusyError } from './session'

export function coldReads(land: LandCode, budgetMs: number) {
  const failed = new Set<string>()
  return {
    /** The read, by its name, or null where it is not in within the budget. */
    within<T>(name: string, read: Promise<T>): Promise<T | null> {
      return withinBudget(read.then((value) => {
        failed.delete(name)
        return value
      }, (err: unknown) => {
        // Our own queue refused it: that says nothing about the source.
        if (!(err instanceof LandSiteBusyError)) failed.add(name)
        throw err
      }), budgetMs)
    },
    /** What to throw where a read is not in. */
    notIn(): LandSourceError {
      return failed.size
        ? new LandSourceError(land, `nicht lesbar oder gesperrt: ${[...failed].join(', ')}`)
        : new LandReadingError(land, 'wird gerade gelesen')
    },
  }
}
