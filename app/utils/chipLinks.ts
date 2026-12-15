/**
 * One link of a choice drawn as chips (`ChipLinks`): the choice „Land"
 * (`landChoiceLinks`) and the topics on `/bund` (`bundTopicLinks`).
 *
 * Pure: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { LocationQueryRaw } from 'vue-router'

export interface ChipLink {
  /** Unique within the choice. */
  key: string
  /** The visible name. */
  name: string
  to: { path: string; query: LocationQueryRaw }
  /** The page this link leads to is the one shown (`aria-current="page"`). */
  current: boolean
  /** The number beside the name; null where none stands (not answered yet, or not read). */
  count: number | null
  /** What a screen reader hears after the name, the number in words; null where nothing is known. */
  spoken: string | null
}
