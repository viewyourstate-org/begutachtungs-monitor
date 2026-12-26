/**
 * Reads that take longer than any request waits, minutes after a restart
 * (Steiermark's closed periods, Vorarlberg's project pages, each at the pace
 * its site is asked): what is not in within the budget goes on behind the
 * answer, and the Land is „nicht abrufbar" meanwhile.
 *
 * Whether such a read is still coming or has failed is told apart for the
 * uptime probe (26.12.2026), which else took every restart for a broken
 * source. A read that failed counts as failed until it comes through: one
 * of them under way again is no sign that it will, so a source that blocks
 * us raises the alarm.
 */
import type { LandCode } from '#shared/types'
import { settleWithinBudget, type Settled } from '../http/budget'
import { LandReadingError, LandSourceError } from './gate'
import { LandSiteBusyError } from './session'

export function coldReads(land: LandCode, budgetMs: number) {
  const failed = new Set<string>()
  /** The read, by its name, with the error it failed with. Refused by our own queue it is still to come: that says nothing about the source. */
  async function settled<T>(name: string, read: Promise<T>, ms: number = budgetMs): Promise<Settled<T>> {
    const outcome = await settleWithinBudget(read.then((value) => {
      failed.delete(name)
      return value
    }, (err: unknown) => {
      if (!(err instanceof LandSiteBusyError)) failed.add(name)
      throw err
    }), ms)
    return outcome.state === 'failed' && outcome.error instanceof LandSiteBusyError ? { state: 'pending' } : outcome
  }
  return {
    settled,
    /** The read, by its name, or null where it is not in within the budget. */
    async within<T>(name: string, read: Promise<T>): Promise<T | null> {
      const outcome = await settled(name, read)
      return outcome.state === 'answered' ? outcome.value : null
    },
    /** What to throw where a read is not in. */
    notIn(): LandSourceError {
      return failed.size
        ? new LandSourceError(land, `nicht lesbar oder gesperrt: ${[...failed].join(', ')}`)
        : new LandReadingError(land, 'wird gerade gelesen')
    },
  }
}
