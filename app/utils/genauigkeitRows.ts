/**
 * The parts of `/genauigkeit`'s figures as the rows of a `StackChart`
 * (29.11.2026, maintainer: the page draws with the charts of `/zahlen`; a
 * square of 100 until then). Pure module.
 *
 * EACH CLASS IN THE SHADE OF THE § ON A DRAFT'S PAGE, in the grammar of
 * `app/utils/chart.ts`: ink where nothing stands at it, the dark grey where
 * a check did not go through („nicht bestätigt"), the dotted outline of the
 * „nicht geprüft" pill, the dashed outline of „nicht gezeigt" (`DiffGroup`).
 * „Nicht ganz ausgeschrieben" is hollow, not dashed: the § is not hidden,
 * its Textgegenüberstellung stays to be seen, only the whole § is not
 * written out — the class where a step did not take place.
 */
import { percentLabelDe } from '#shared/utils/bedingungen'
import { formatNumberDe } from '#shared/utils/format'
import type { GanzGrund, HundertArt, HundertTeil } from '#shared/utils/genauigkeit'
import type { StackRow, StackTone } from '~/utils/chart'

export const GENAUIGKEIT_TONE: Record<HundertArt, StackTone> = {
  ohne: 'ink',
  nichtBestaetigt: 'dark',
  nichtGeprueft: 'dotted',
  nichtGezeigt: 'dashed',
}

/** The classes of one whole: label, count, share, what the class means. */
export function genauigkeitRows(parts: readonly HundertTeil[], tones: Partial<Record<HundertArt, StackTone>> = {}): StackRow[] {
  const whole = parts.reduce((n, p) => n + p.count, 0)
  return parts.map((p) => ({
    key: p.art,
    label: p.label,
    count: formatNumberDe(p.count),
    figure: percentLabelDe(p.count, whole, p.of100),
    part: p.count,
    tone: tones[p.art] ?? GENAUIGKEIT_TONE[p.art],
    note: p.meaning,
  }))
}

/**
 * How many changed §§ are written out whole: the two classes, and under
 * the second its reasons, in the order of the steps, as rows of that class
 * (no tone, no segment of their own).
 */
export function ganzRows(parts: readonly HundertTeil[], reasons: readonly GanzGrund[]): StackRow[] {
  const [shown, rest] = genauigkeitRows(parts, { nichtGezeigt: 'hollow' })
  return [
    shown!,
    rest!,
    ...reasons.map((r) => ({
      key: r.key,
      label: r.label,
      count: formatNumberDe(r.count),
      figure: `${r.of100}\u00a0%`,
      part: r.count,
      note: r.why,
    })),
  ]
}
