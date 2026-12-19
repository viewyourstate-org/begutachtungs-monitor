/**
 * The Landtag motions' readers, by Land (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`).
 *
 * One reader per Land in `<land>.ts`, each pure over its pages
 * (`common.ts`); the service hands each the paced upstream client
 * (`antraegeService.ts`). A Land without a reader here answers
 * `notFollowed`: either it is to be read (`LAND_ANTRAEGE_FOLLOWED`) and its
 * reader is not in yet, or the monitor does not follow it, with its reason
 * (`LAND_ANTRAEGE_NOT_FOLLOWED`). Both are said on the list in a gap
 * sentence (`landAntraegeGapNotesDe`).
 *
 * Deliberately free of Nitro globals.
 */
import type { LandCode } from '#shared/types'
import { LAND_ANTRAEGE_NOT_FOLLOWED_DE } from '#shared/utils/landAntraege'
import type { LandAntragReader } from './common'
import { bgldAntragReader } from './burgenland'
import { noeAntragReader } from './niederoesterreich'
import { ooeAntragReader } from './oberoesterreich'
import { sbgAntragReader } from './salzburg'
import { stmkAntragReader } from './steiermark'
import { vbgAntragReader } from './vorarlberg'
import { wAntragReader } from './wien'

/** The readers. Each is added here with its fixture and tests (plan, section 0, „Je Land mit Leser"). */
export const LAND_ANTRAG_READERS: Partial<Record<LandCode, LandAntragReader>> = {
  bgld: bgldAntragReader,
  noe: noeAntragReader,
  ooe: ooeAntragReader,
  sbg: sbgAntragReader,
  stmk: stmkAntragReader,
  vbg: vbgAntragReader,
  w: wAntragReader,
}

/**
 * The Länder whose motions the monitor does not follow, with the reason
 * the gap sentence gives (the words in `LAND_ANTRAEGE_NOT_FOLLOWED_DE`):
 * Kärnten, whose lists hold no motion carrying a draft law (read
 * 18.12.2026), and Tirol, whose Landtag lets no program read its
 * Landtagsevidenz (15.12.2026). No request goes to either.
 */
export const LAND_ANTRAEGE_NOT_FOLLOWED: Readonly<Partial<Record<LandCode, string>>> = LAND_ANTRAEGE_NOT_FOLLOWED_DE
