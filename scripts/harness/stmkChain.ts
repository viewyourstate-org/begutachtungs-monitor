#!/usr/bin/env vite-node
/**
 * Steiermark's chain over every draft of the three periods (17.12.2026):
 * which Begutachtung finds its Regierungsvorlage by the production's rule
 * (`stmkVorlageFinds` in `server/utils/laender/stmkLandtag.ts`), and with
 * what title check.
 *
 *   npx vite-node -c vitest.config.ts scripts/harness/stmkChain.ts -- [--cache <dir>] [--seed <dir>] [--max-requests <n>] [--out <file>]
 *
 * THE FILL. Everything the index reads (`stmkLandtagIndexOf`): per period
 * the searches for Begutachtungen and Vorlagen, the answer of every
 * Begutachtung and of every Vorlage whose title names a law
 * (`isLawVorlageRow`) — some 500 requests, one every ten seconds
 * (`STMK_PACER`'s pace), through `scripts/lib/http.ts`. Each answer lands in
 * the cache directory (default `$HARNESS_CACHE/stmk-chain`, `.harness-cache`
 * when unset) as it comes, and nothing on disk is asked again: a run broken
 * off goes on where it stopped. `--seed <dir>` names a directory of
 * searches saved earlier (`search-<GP>-<TYPE>.json`); one found there is
 * copied, not asked. `--max-requests <n>` stops asking after n; what is
 * then missing is counted, not guessed. A 403 ends the run at once.
 *
 * THE MEASUREMENT runs the production's match over what is on disk: per
 * period how many closed Gesetzesentwürfe find their Vorlage (and by which
 * title check), how many find two equally good, how many none, how many
 * carry no Geschäftszahl the rule reads, each found one by its route
 * (`titel`, `akt`, `beide`); and lists the drafts the title route alone
 * found. The TSV (`--out`, default
 * `<cache>/chain.tsv`) holds every draft: its period, UUID, Geschäftszahl,
 * start, the state, the route, the Vorlage chosen (EZ, Geschäftszahl, day, title),
 * the title check, the Stücke of the other Begutachtungen of its Akt, and
 * its title — for reading samples by hand.
 *
 * MEASURED 17.12.2026 over the XVII., XVIII. and XIX. period: 175 of 213 find
 * their Vorlage (both routes 120, the title alone 19, the Akt alone 36), 2
 * find two equally good, 32 none, 4 carry no readable Geschäftszahl; no
 * Vorlage is given to two drafts. By the Akt alone 156 would, one of them the
 * wrong one.
 *
 * Never a Stellungnahme: Begutachtungen and Vorlagen are asked for their
 * own answers only, never for a Beilage.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argPair } from '../lib/args'
import { getJson } from '../lib/http'
import { draftKindOfTitle } from '../../server/utils/laender/draftKind'
import { STMK_PERIODS, droppedConnection, stmkDetailUrl, stmkSearchBody, stmkSearchUrl, type StmkLandtagType, type StmkPeriod } from '../../server/utils/laender/steiermark'
import {
  parseStmkEntwurf,
  parseStmkVorlage,
  stmkAkten,
  stmkEntwurfKey,
  stmkEzOz,
  stmkLandtagIndexOf,
  stmkLandtagRowsOf,
  stmkTitleCheck,
  stmkVorlageFinds,
} from '../../server/utils/laender/stmkLandtag'
import { UpstreamHttpError } from '../../server/utils/upstream/fetch'

const cache = argPair('cache') ?? join(process.env.HARNESS_CACHE ?? '.harness-cache', 'stmk-chain')
const seed = argPair('seed')
const maxRequests = Number(argPair('max-requests') ?? Number.POSITIVE_INFINITY)
const out = argPair('out') ?? join(cache, 'chain.tsv')
mkdirSync(cache, { recursive: true })

const PACE_MS = 10_000
let asked = 0
let last = 0

/** Not on disk, and the run may ask no more (`--max-requests`). */
class NotFetched extends Error {}

async function cached(file: string, ask: () => Promise<unknown>): Promise<unknown> {
  const path = join(cache, file)
  if (!existsSync(path) && seed && existsSync(join(seed, file))) copyFileSync(join(seed, file), path)
  if (existsSync(path)) return JSON.parse(readFileSync(path, 'utf8')) as unknown
  if (asked >= maxRequests) throw new NotFetched(file)
  const wait = last + PACE_MS - Date.now()
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  asked++
  last = Date.now()
  try {
    const answer = await ask()
    writeFileSync(path, JSON.stringify(answer))
    return answer
  } catch (err) {
    // A block is PALLAST's word: no further request, from this run or the next minutes'.
    if (err instanceof UpstreamHttpError && err.status === 403) {
      console.error('stmk-chain: 403 — abgebrochen')
      process.exit(2)
    }
    throw err
  } finally {
    last = Date.now()
  }
}

const opts = { script: 'harness/stmk-chain', timeoutMs: 60_000 }
/** A connection the Land's network dropped is asked again, a few times at the same pace, as the reader does (`droppedConnection`, dossier: „einfach wiederholen"). */
async function withResets<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run()
    } catch (err) {
      if (attempt >= 3 || !droppedConnection(err)) throw err
      await new Promise((r) => setTimeout(r, 10_000))
    }
  }
}
const search = (period: StmkPeriod, type: StmkLandtagType) =>
  cached(`search-${period.gp}-${type}.json`, () => withResets(() => getJson(stmkSearchUrl(period), { ...opts, method: 'POST', body: stmkSearchBody(type) })))
const record = (period: StmkPeriod, ref: string) => cached(`doc-${period.gp}-${ref}.json`, () => withResets(() => getJson(stmkDetailUrl(ref, period), opts)))

const index = await stmkLandtagIndexOf({
  rows: async (period, type) => stmkLandtagRowsOf(await search(period, type), type, period),
  entwurf: async (period, ref) => parseStmkEntwurf(await record(period, ref), ref, period),
  vorlage: async (period, ref) => parseStmkVorlage(await record(period, ref), ref, period),
}, STMK_PERIODS, (err) => err instanceof NotFetched)
const finds = stmkVorlageFinds(index)

const today = new Date().toISOString().slice(0, 10)
const gpOf = (key: string) => STMK_PERIODS.find((p) => p.key === key)!.gp
const counts = new Map<string, Record<string, number>>()
const titleOnly: string[] = []
const rows: string[] = [['GP', 'Entwurf', 'GZ', 'Beginn', 'Art', 'Ergebnis', 'Weg', 'Vorlage', 'GZ Vorlage', 'Eingelangt', 'Titelprüfung', 'Andere Begutachtungen des Akts', 'Titel Entwurf', 'Titel Vorlage'].join('\t')]
for (const draft of index.entwuerfe) {
  const kind = draftKindOfTitle(draft.title)
  const find = finds[stmkEntwurfKey(draft)]!
  const v = find.state === 'gefunden' ? find.vorlage : null
  const own = stmkAkten(draft.gz)
  const siblings = index.entwuerfe
    .filter((e) => e.ref !== draft.ref)
    .flatMap((e) => stmkAkten(e.gz).filter((a) => own.some((o) => o.akt === a.akt)).map((a) => `${a.stueck} (${e.startedAt ?? '?'})`))
  const state = find.state === 'gefunden' ? 'gefunden' : find.state === 'mehrdeutig' ? `mehrdeutig: ${find.names.join(', ')}` : find.state
  const route = find.state === 'gefunden' ? find.route : ''
  if (find.state === 'gefunden' && find.route === 'titel') titleOnly.push([gpOf(draft.period), draft.startedAt ?? '', stmkEzOz(find.vorlage) ?? '', find.vorlage.submittedAt ?? '', draft.gz ?? '', find.vorlage.gz ?? '', draft.title, find.vorlage.title].join('\t'))
  if (kind === 'gesetz' && (draft.startedAt ?? '') < today) {
    const c = counts.get(gpOf(draft.period)) ?? {}
    const key = find.state === 'gefunden' ? `gefunden (${find.route})` : find.state
    c[key] = (c[key] ?? 0) + 1
    counts.set(gpOf(draft.period), c)
  }
  rows.push([
    gpOf(draft.period), draft.ref, draft.gz ?? '', draft.startedAt ?? '', kind, state, route,
    v ? stmkEzOz(v) ?? '' : '', v?.gz ?? '', v?.submittedAt ?? '', v ? stmkTitleCheck(draft.title, v.title) : '',
    siblings.join(', '), draft.title, v?.title ?? '',
  ].map((cell) => cell.replace(/[\t\n]+/g, ' ')).join('\t'))
}
writeFileSync(out, `${rows.join('\n')}\n`)

console.log(`Anfragen in diesem Lauf: ${asked}; nicht gelesen: ${index.missing}`)
console.log(`Gelesen: ${index.entwuerfe.length} Begutachtungen, ${index.vorlagen.length} Vorlagen zu Gesetzen`)
for (const p of STMK_PERIODS) console.log(`${p.gp}: ${JSON.stringify(counts.get(p.gp) ?? {})}`)
console.log(`Tabelle: ${out}`)
console.log(`Nur über den Titel gefunden (${titleOnly.length}): GP · Beginn · EZ · eingelangt · GZ Entwurf · GZ Vorlage · Titel Entwurf · Titel Vorlage`)
for (const line of titleOnly) console.log(line)
if (index.missing) console.log('Unvollständig: die Zahlen gelten erst, wenn nichts mehr fehlt (ein Entwurf ohne gelesene Nachbarn im Akt kann eine falsche Vorlage finden).')
