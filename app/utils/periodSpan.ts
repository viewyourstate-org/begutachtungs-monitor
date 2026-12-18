/**
 * A set of periods as running text: „die XXVI. bis XXVIII. GP" where three
 * or more follow each other, else listed („die XXVII. und XXVIII. GP").
 * Read off the data that holds them (the route table, the file of
 * `antragAfterMoving`), so the sentence stays true when a period is added.
 */
import { romanToInt } from '#shared/utils/gp'
import { listDe } from './geltendeFassung'

export function periodsSpanDe(periods: Iterable<string>): string {
  const gps = [...periods].sort((a, b) => (romanToInt(a) ?? 0) - (romanToInt(b) ?? 0))
  const nums = gps.map((gp) => romanToInt(gp) ?? 0)
  const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1]! + 1)
  if (gps.length > 2 && contiguous) return `die ${gps[0]}. bis ${gps.at(-1)}. GP`
  return `die ${listDe(gps.map((gp) => `${gp}.`))} GP`
}
