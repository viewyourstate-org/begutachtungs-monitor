#!/usr/bin/env vite-node
/**
 * Writes `shared/data/antrag-wording.json`: per period, which Initiativanträge
 * and which Ministerialentwürfe the wording check of Anträge read, and every
 * pair of the two that shares a passage of SHARED_PASSAGE words word for
 * word (13.12.2026).
 *
 * Usage:   pnpm corpus:antrag-wording -- [cacheDir] XXVI XXVII XXVIII
 *          (reads the Gesetzestexte `corpus/meAntragJoin.ts` left in
 *           `<cacheDir>/<GP>/text/`; the default cacheDir is
 *           `.cache/begutachtung-skipped`. Reads nothing upstream.
 *           A period not named keeps its entry in the file; a period
 *           without texts stops the run before anything is written.)
 *
 * WHAT READS IT: the list of laws without a Begutachtung
 * (`server/utils/ris/skippedLaws.ts`, `wordingClears`). For an
 * Initiativantrag a draft that went its own way is no plausible draft by
 * title, but only where this file shows the wording check covered the pair:
 * both texts read and long enough to be judged (MIN_JUDGED_SHINGLES, after
 * the formulae the server filters), and no passage of SHARED_PASSAGE words
 * both share. 459/A XXVIII shares 58 words with 43/ME while its share stays
 * below the floor; the share alone would have released it.
 *
 * WHY ITS OWN FILE and not a third export of `antragPathTable.ts`: that
 * table is written from the join's reports over freshly read lists, and the
 * reports behind the table of 05.12.2026 were not kept. Writing this beside
 * it leaves the routes as measured. The file follows the texts: a text the
 * join did not read is not in it, and a pair with such a text keeps its
 * doubt. Re-run it after `meAntragJoin.ts` whenever the table is refreshed.
 *
 * The texts are read as the server reads them (`lawTextShingles`, the frame
 * of an amendment cut, the merged formulae of `law-text-formulae.json`).
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { MIN_JUDGED_SHINGLES, SHARED_PASSAGE, lawTextShingles, longestSharedPassage, type LawTextShingles } from '../../server/utils/lawtext/textMatch'
import type { AntragWording } from '../../shared/utils/antragWording'
import formulaeList from '../../shared/data/law-text-formulae.json'
import { romanToInt } from '../../shared/utils/gp'

const args = process.argv.slice(2).filter((a) => a !== '--')
const cacheDir = args[0] && !/^[IVXLC]+$/.test(args[0]) ? args.shift()! : join('.cache', 'begutachtung-skipped')
const gps = args.length ? args : ['XXVI', 'XXVII', 'XXVIII']
const OUT = join('shared', 'data', 'antrag-wording.json')
const FORMULAE: ReadonlySet<number> = new Set(formulaeList as number[])

/** The texts of one kind the join kept, by number; an empty or near-empty file is a text not read (`docOf` in the join). */
async function textsOf(dir: string, prefix: 'A' | 'ME'): Promise<Map<number, LawTextShingles>> {
  const out = new Map<number, LawTextShingles>()
  const names = await readdir(dir)
  for (const name of names) {
    const m = new RegExp(`^${prefix}-(\\d+)\\.txt$`).exec(name)
    if (!m) continue
    const text = await readFile(join(dir, name), 'utf8')
    if (text.length > 200) out.set(Number(m[1]), lawTextShingles(text, FORMULAE))
  }
  return out
}

// The periods not run keep what the last run wrote: a refresh of the running
// period must not drop the closed ones, which the list then could not clear.
const out: Record<string, AntragWording> = existsSync(OUT) ? JSON.parse(await readFile(OUT, 'utf8')) : {}
for (const gp of gps) {
  const dir = join(cacheDir, gp, 'text')
  if (!existsSync(dir)) {
    console.error(`${gp}: keine Texte in ${dir}; zuerst corpus/meAntragJoin.ts. Nichts geschrieben.`)
    process.exit(1)
  }
  const judged = (texts: Map<number, LawTextShingles>) => new Map([...texts].filter(([, t]) => t.shingles.length >= MIN_JUDGED_SHINGLES))
  const motions = judged(await textsOf(dir, 'A'))
  const drafts = judged(await textsOf(dir, 'ME'))
  const sharedPassage: Record<string, number[]> = {}
  let pairs = 0
  for (const [a, motion] of motions) {
    for (const [d, draft] of drafts) {
      if (longestSharedPassage(motion.sequence, draft.shinglesWithFormulae) < SHARED_PASSAGE) continue
      ;(sharedPassage[a] ??= []).push(d)
      pairs++
    }
  }
  const sorted = (xs: Iterable<number>) => [...xs].sort((x, y) => x - y)
  out[gp] = {
    motions: sorted(motions.keys()),
    drafts: sorted(drafts.keys()),
    sharedPassage: Object.fromEntries(sorted(Object.keys(sharedPassage).map(Number)).map((a) => [String(a), sorted(sharedPassage[a]!)])),
  }
  console.error(`${gp}: ${motions.size} Anträge und ${drafts.size} Entwürfe gelesen, ${pairs} Paare mit ${SHARED_PASSAGE} Wörtern am Stück`)
}

// One line per list, so a re-run's diff shows what moved; periods in order.
const periods = Object.entries(out).sort(([a], [b]) => (romanToInt(a) ?? 0) - (romanToInt(b) ?? 0)).map(([gp, w]) => [
  `  ${JSON.stringify(gp)}: {`,
  `    "motions": ${JSON.stringify(w.motions)},`,
  `    "drafts": ${JSON.stringify(w.drafts)},`,
  `    "sharedPassage": ${JSON.stringify(w.sharedPassage)}`,
  '  }',
].join('\n'))
await writeFile(OUT, `{\n${periods.join(',\n')}\n}\n`)
console.error(`Geschrieben: ${OUT}`)
