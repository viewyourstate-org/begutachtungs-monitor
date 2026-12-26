/**
 * The addresses of `/vision` (23.12.2026) and its two further parts
 * (24.12.2026): their paths, and the parameters that choose a publisher's
 * checklist and open a line of it. A module of its own, without the page's
 * texts, so a page that only links there carries no more than these words.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { SourceCode } from './laender'

/** The first part: what it is about. */
export const VISION_PATH = '/vision'
/** The second: what every station should say, and which answers are missing today. */
export const VISION_GAPS_PATH = '/vision/luecken'
/** The third: who can change what, as a checklist per publisher. `/datenlage`, which said per source what it publishes, answers with a 301 to it (`nuxt.config.ts`). */
export const VISION_CHANGES_PATH = '/vision/aenderungen'

/**
 * On the third part, `?quelle=tirol` chooses whose checklist stands there. It
 * is `/datenlage`'s own parameter, with the same values and the same anchor,
 * so an old link that opened a Land there (`/datenlage?quelle=tirol#tirol`)
 * opens its checklist. With an unknown value the page asks whose list
 * (`visionGewaehlt`). Not `?quellen=`, the lists' choice of sources
 * (`SOURCE_PARAM`).
 */
export const VISION_SOURCE_PARAM = 'quelle'
/** On the third part, `?dokument=vorlage` opens a line of the checklist. */
export const VISION_DOC_PARAM = 'dokument'
/** The anchor of that line. */
export const visionZeileId = (key: string) => `dokument-${key}`
/** On the second part, the questions per station with who answers them, and its address: where the site says what the Bund and the Länder publish. */
export const VISION_OVERVIEW_ID = 'uebersicht'
export const VISION_OVERVIEW_PATH = `${VISION_GAPS_PATH}#${VISION_OVERVIEW_ID}`
/** The anchor of one standard in our proposal on the third part, by its key there (`VISION_VORSCHLAG`). */
export const visionStandardId = (key: string) => `standard-${key}`
export const visionStandardHref = (key: string) => `${VISION_CHANGES_PATH}#${visionStandardId(key)}`

/** One of the ten that make laws: the Bund or a Land. Its `?quelle=`, and the anchor of its checklist, is its `sourceSlug`. */
export type VisionStelle = SourceCode
