/**
 * The words of a button that opens tick boxes (`ChoiceChips`): „Themen" and
 * the route „Eingebracht als" speak one grammar (18.12.2026), so it stands
 * here once. Pure: vitest tests it.
 */

/** One tick box. */
export interface ChoiceOption {
  value: string
  label: string
  /** A count after the label (the homepage's topics until 10.12.2026). */
  count?: number
  /** Why this option cannot apply here: it stands disabled and says it after its label. */
  reason?: string | null
}

/** The closed button with nothing chosen: nothing narrowed. */
export const CHOICE_NONE_DE = 'alle'

/**
 * What the closed button says (03.12.2026, for „Themen" first), so a closed
 * control never hides a choice: „<question>: alle" with none chosen —
 * nothing narrowed —, the one value by its name, and a count from two on:
 * two labels of up to 30 characters do not fit a phone's line.
 */
export function choiceButtonLabelDe(question: string, chosenLabels: readonly string[]): string {
  if (!chosenLabels.length) return `${question}: ${CHOICE_NONE_DE}`
  if (chosenLabels.length === 1) return `${question}: ${chosenLabels[0]}`
  return `${question}: ${chosenLabels.length} gewählt`
}
