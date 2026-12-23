/**
 * The addresses of `/vision` (23.12.2026) and its two further parts
 * (24.12.2026): their paths, the parameters that open a row of their
 * tables, and the link that opens one publisher's row in view. A module of its own, without the page's texts, so a page that
 * only links there (the lists' coverage line) carries no more than these
 * words.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { LAND_SLUG } from './laender'

/** The first part: what it is about. */
export const VISION_PATH = '/vision'
/** The second: what every station should say, and what the ten and one law say today. `/datenlage`, whose question it took over, answers with a 301 to it (`nuxt.config.ts`). */
export const VISION_GAPS_PATH = '/vision/luecken'
/** The third: who can change what, with which standard. */
export const VISION_CHANGES_PATH = '/vision/aenderungen'

/**
 * On the second part, `?quelle=tirol` opens a publisher's row in the
 * overview of all ten, `?quelle=tirol.vorlage` one station of it,
 * `?frage=zusammenhang` a question's row in the example (`visionMarks.ts`). The first is
 * `/datenlage`'s own parameter, with the same values, so an old link that
 * opened a Land there (`/datenlage?quelle=tirol#tirol`) opens it here. An
 * unknown value opens nothing. Not `?quellen=`, the lists' choice of
 * sources (`SOURCE_PARAM`).
 */
export const VISION_SOURCE_PARAM = 'quelle'
export const VISION_QUESTION_PARAM = 'frage'
/** On the third part, `?aenderung=7` opens a change. */
export const VISION_CHANGE_PARAM = 'aenderung'

/** One of the ten that make laws: the Bund or a Land. */
export type VisionStelle = 'bund' | LandCode

/** The anchor of a publisher's row in the overview, and its `?quelle=`: the Land's slug, `bund` for the Bund. */
export function visionSourceId(stelle: VisionStelle): string {
  return stelle === 'bund' ? 'bund' : LAND_SLUG[stelle]
}

/** The address of one publisher's row, opened and in view: `/vision/luecken?quelle=tirol#tirol`. */
export function visionSourceHref(stelle: VisionStelle): string {
  const id = visionSourceId(stelle)
  return `${VISION_GAPS_PATH}?${VISION_SOURCE_PARAM}=${id}#${id}`
}
