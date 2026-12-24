/**
 * The Landtag motions' readers, by Land (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`).
 *
 * One reader per Land in `<land>.ts`, each pure over its pages
 * (`common.ts`); the service hands each the paced upstream client
 * (`antraegeService.ts`). A Land without a reader in `LAND_ANTRAG_READERS`
 * answers `notFollowed`: its register is not read (`closedSources.ts`), its
 * reader is not in yet, or the monitor does not follow it, with its reason
 * (`LAND_ANTRAEGE_NOT_FOLLOWED_DE`). Each is said on the list in a gap
 * sentence (`landAntraegeGapNotesDe`).
 *
 * Deliberately free of Nitro globals.
 */
import type { LandCode } from '#shared/types'
import { LAND_ANTRAEGE_READ } from '#shared/utils/landAntraege'
import type { LandAntragReader } from './common'
import { bgldAntragReader } from './burgenland'
import { noeAntragReader } from './niederoesterreich'
import { ooeAntragReader } from './oberoesterreich'
import { sbgAntragReader } from './salzburg'
import { stmkAntragReader } from './steiermark'
import { vbgAntragReader } from './vorarlberg'
import { wAntragReader } from './wien'

/** Every reader there is, whether its register is read or not. Each is added here with its fixture and tests (plan, section 0, „Je Land mit Leser"). */
export const ALL_LAND_ANTRAG_READERS: Partial<Record<LandCode, LandAntragReader>> = {
  bgld: bgldAntragReader,
  noe: noeAntragReader,
  ooe: ooeAntragReader,
  sbg: sbgAntragReader,
  stmk: stmkAntragReader,
  vbg: vbgAntragReader,
  w: wAntragReader,
}

/** The readers that are asked: those whose register is read (`LAND_ANTRAEGE_READ`). Whatever reads motions takes its reader from here. */
export const LAND_ANTRAG_READERS: Partial<Record<LandCode, LandAntragReader>> = Object.fromEntries(
  LAND_ANTRAEGE_READ.map((land) => [land, ALL_LAND_ANTRAG_READERS[land]]),
)
