#!/usr/bin/env vite-node
/**
 * How often each way into the Bund's lawmaking was taken, per
 * Gesetzgebungsperiode (07.12.2026): the record `shared/data/wege-nutzung.json`
 * that `/zahlen`'s section „Wie oft welcher Weg genutzt wird" lays out
 * (`shared/utils/wegeNutzung.ts`).
 *
 *     pnpm corpus:wege-nutzung                 # print the table, write nothing
 *     pnpm corpus:wege-nutzung -- --write      # and write the record
 *
 * WHAT IS COUNTED: what was brought in, by its kind, in the period it was
 * brought in — never which way it then took, how it ended or what it
 * achieved (`docs/decisions/framing.md`). One list read per kind and period,
 * each row checked against the period and kind asked for and the answer
 * against its own `count`, before a row is counted:
 *
 *  - Ministerialentwurf: list 81 `{ GP_CODE }`, distinct `inr` (a draft of
 *    several ministries stands there once per ministry, `dedupeDraftList`).
 *  - Regierungsvorlage, Ausschussantrag, Gesetzesantrag des Bundesrates,
 *    Staatsvertrag: list 101 `{ GP_CODE, ITYP: I, DOKTYP }` with `RV`,
 *    `BUA`, `GABR`/`GABR13`, `RVS` (`ITEM_DOKTYPES`).
 *  - Initiativantrag: list 101 `{ GP_CODE, ITYP: A, ART: A }`, the
 *    selbständige Antrag on a Bundesgesetz (`getAntraegeForGp`).
 *  - Petition, Bürgerinitiative, Volksbegehren: list 101 as `/anliegen`
 *    reads them (`rowIsAnliegen`); Volksbegehren from GP XXII on
 *    (`anliegenIsFollowed`). A Bürgerinitiative or Volksbegehren not dealt
 *    with by a period's end is assigned again in the next (§ 21 Abs. 1a
 *    GOG-NR) and stands there as a new item that names its predecessor
 *    („Neuverteilung", `carriedFromOf`). It counts only where it was first
 *    brought in, so every one of their records is read (measured 07.12.2026
 *    on the records of 15.11.: Bürgerinitiativen 33 of 121 in XXV, 37 of 67
 *    in XXVI, 17 of 74 in XXVII, 18 of 36 in XXVIII, and 4 of 5 Volksbegehren
 *    in XXVIII were carried over; Petitionen lapse and carry none).
 *  - Petition an den Bundesrat: list 101 `{ ITYP: PET-BR }` once; the
 *    Bundesrat has no periods, so a row counts to the period its Einlangen
 *    falls in (`gpOfDay`).
 *  - Verordnungsentwurf: RIS Begut, the records `classifyRisRecord` calls
 *    a Verordnung, to the period its Begutachtungsbeginn falls in. RIS
 *    reaches back only so far: a period that began before its earliest
 *    record OF ANY KIND (17.12.2003, a Gesetz; the first Verordnung came a
 *    day later) is counted from that day (`coversFrom`). The records whose
 *    title names neither are counted once, as `risUnclassified`.
 *
 * It stops rather than write a record that would hide a gap: a Verordnung
 * without a Begutachtungsbeginn, a petition without an Einlangen, or a
 * source that starts after a counted period ended (that period would read
 * as 0), or a Bürgerinitiative or Volksbegehren whose record could not be
 * read (it might be carried over).
 *
 * The running period is counted up to the day of the run (`countedOn`).
 * Lists are kept under `.cache/wege-nutzung/<day>/`; a new day reads anew.
 * The records of Bürgerinitiativen and Volksbegehren are kept where
 * `corpus:anliegen` keeps them (`.cache/anliegen/<gp>/`), shared: whether
 * one was carried over does not change once it is filed.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { mapVorlageRow } from '../../server/utils/parliament/list101'
import { ANLIEGEN_FILTERS, bundesratRowOf, carriedFromOf, namesPredecessor, rowIsAnliegen, type AnliegenContent } from '../../server/utils/parliament/anliegen'
import { classifyRisRecord } from '../../server/utils/ris/risJoin'
import { GP_STARTS, gpEndedOn, gpOfDay, romanToInt } from '../../shared/utils/gp'
import { todayIso } from '../../shared/utils/format'
import { WEGE_NUTZUNG_FIRST_GP, WEGE_NUTZUNG_KINDS, perYear, yearsCounted, type WegeNutzungKind, type WegeNutzungRecord } from '../../shared/utils/wegeNutzung'
import { PARLIAMENT, getJson } from '../lib/http'
import { cachedJson } from '../lib/diskCache'
import { argFlag } from '../lib/args'
import { sleep } from '../lib/async'
import { fetchRisBegutCorpus } from '../lib/corpus'

const SCRIPT = 'corpus/wege-nutzung'
/** One request at a time, and a pause between them (as `corpus/anliegen`). */
const PACE_MS = 300
const http = { script: SCRIPT, attempts: 3, backoffMs: (n: number) => 1000 * n, timeoutMs: 60_000 }
const today = todayIso()
const cacheDir = join('.cache', 'wege-nutzung', today)
const OUT = join('shared', 'data', 'wege-nutzung.json')

const RUNNING = gpOfDay(today)
if (!RUNNING) throw new Error(`no period for ${today}`)
const PERIODS = Object.keys(GP_STARTS)
  .map((gp) => ({ gp, n: romanToInt(gp) ?? 0 }))
  .filter(({ n }) => n >= (romanToInt(WEGE_NUTZUNG_FIRST_GP) ?? 0) && n <= (romanToInt(RUNNING) ?? 0))
  .sort((a, b) => a.n - b.n)
  .map(({ gp }) => gp)

interface ListAnswer { count?: number; rows?: unknown[][] }

/** A list read, checked against its own count and against what was asked for. */
async function list(id: number, name: string, body: Record<string, string[]>, holds: (row: unknown[]) => boolean): Promise<unknown[][]> {
  const answer = await cachedJson<ListAnswer>(join(cacheDir, `${name}.json`), async () => {
    await sleep(PACE_MS)
    return getJson(`${PARLIAMENT}/Filter/api/filter/data/${id}?js=eval&showAll=true`, { ...http, method: 'POST', body })
  })
  const rows = answer.rows ?? []
  if (answer.count !== rows.length) throw new Error(`Liste ${id} (${name}): ${rows.length} Zeilen, count ${answer.count}`)
  if (!rows.every(holds)) throw new Error(`Liste ${id} (${name}): der Filter hat nicht gegriffen`)
  return rows
}

await mkdir(cacheDir, { recursive: true })
const counts: Record<string, Partial<Record<WegeNutzungKind, number>>> = Object.fromEntries(PERIODS.map((gp) => [gp, {}]))
const add = (gp: string, kind: WegeNutzungKind, n: number) => {
  counts[gp]![kind] = (counts[gp]![kind] ?? 0) + n
}
/** Per kind, the day from which a period is counted where the source starts later than the period. */
const coversFrom: Partial<Record<WegeNutzungKind, string>> = {}

/** Per period, the Bürgerinitiativen and Volksbegehren carried over from the one before: printed, not counted. */
const carriedOver: Record<string, Partial<Record<WegeNutzungKind, number>>> = {}
/** Records that could not be read or were of another item: the run stops on them. */
const unreadRecords: string[] = []
const anliegenCache = join('.cache', 'anliegen')

/**
 * Whether a Bürgerinitiative or Volksbegehren was carried over from the
 * previous period: its record, read as `corpus:anliegen` reads it (the same
 * cache file, the same check that the endpoint answered with this item:
 * volksbegehren.md §5.1).
 */
async function isCarriedOver(gp: string, kind: 'buergerinitiative' | 'volksbegehren', inr: number): Promise<boolean> {
  const ityp = ANLIEGEN_FILTERS[kind].ityp
  const label = `${inr}/${ityp} ${gp}`
  const file = join(anliegenCache, gp, `${ityp}-${inr}.json`)
  try {
    await mkdir(join(anliegenCache, gp), { recursive: true })
    const d = await cachedJson<{ content?: AnliegenContent & { ityp?: string; doktyp?: string } }>(file, async () => {
      await sleep(PACE_MS)
      return getJson(`${PARLIAMENT}/gegenstand/${gp}/${ityp}/${inr}?json=True`, http)
    })
    const c = d.content
    const right = kind === 'volksbegehren' ? c?.doktyp === 'VOLKBG' : c?.ityp === ityp
    if (!right) {
      // The answer was another item's: not kept, so the next run asks again (review, 07.12.2026).
      await rm(file, { force: true })
      unreadRecords.push(label)
      return false
    }
    if (carriedFromOf(c?.reference) !== null) return true
    // A „Neuverteilung" whose predecessor cannot be read is no first submission either: say so, never count it twice.
    if (namesPredecessor(c?.reference)) unreadRecords.push(label)
    return false
  } catch {
    unreadRecords.push(label)
    return false
  }
}

const ITEM_KINDS: [WegeNutzungKind, string[]][] = [
  ['regierungsvorlage', ['RV']],
  ['ausschussantrag', ['BUA']],
  ['bundesrat-antrag', ['GABR', 'GABR13']],
  ['staatsvertrag', ['RVS']],
]

for (const gp of PERIODS) {
  process.stderr.write(`GP ${gp} … `)
  const me = await list(81, `${gp}-me`, { GP_CODE: [gp] }, (r) => r[0] === gp)
  add(gp, 'ministerialentwurf', new Set(me.map((r) => mapDraftRow(r).inr)).size)

  for (const [kind, doktyp] of ITEM_KINDS) {
    const rows = await list(101, `${gp}-${kind}`, { GP_CODE: [gp], ITYP: ['I'], DOKTYP: doktyp }, (r) => r[0] === gp && doktyp.includes(String(r[11])))
    add(gp, kind, new Set(rows.map((r) => mapVorlageRow(r).inr)).size)
  }

  const antraege = await list(101, `${gp}-initiativantrag`, { GP_CODE: [gp], ITYP: ['A'], ART: ['A'] }, (r) => r[0] === gp && r[5] === 'A')
  add(gp, 'initiativantrag', new Set(antraege.map((r) => mapVorlageRow(r).inr)).size)

  const anliegen: ['petition' | 'buergerinitiative' | 'volksbegehren', Record<string, string[]>][] = [
    ['petition', { GP_CODE: [gp], ITYP: ['PET'] }],
    ['buergerinitiative', { GP_CODE: [gp], ITYP: ['BI'] }],
    ['volksbegehren', { GP_CODE: [gp], ITYP: ['I'], DOKTYP: ['VOLKBG'] }],
  ]
  for (const [kind, body] of anliegen) {
    const rows = await list(101, `${gp}-${kind}`, body, (r) => rowIsAnliegen(r, gp, kind))
    if (kind === 'petition') {
      add(gp, kind, rows.length)
      continue
    }
    // Only what was first brought in this period: a carried-over one counted where it began.
    let carried = 0
    for (const r of rows) if (await isCarriedOver(gp, kind, mapVorlageRow(r).inr)) carried++
    add(gp, kind, rows.length - carried)
    ;(carriedOver[gp] ??= {})[kind] = carried
  }
  process.stderr.write('ok\n')
}
if (unreadRecords.length) throw new Error(`Nicht lesbar, ob übernommen: ${unreadRecords.join(', ')}`)

// The Bundesrat's petitions: once, by Einlangen.
const br = await list(101, 'petition-bundesrat', { ITYP: ['PET-BR'] }, (r) => bundesratRowOf(r) !== null)
const brUndated: string[] = []
for (const r of br) {
  const v = mapVorlageRow(r)
  const gp = v.date ? gpOfDay(v.date) : null
  if (!gp) brUndated.push(String(bundesratRowOf(r)!.citation ?? v.inr))
  else if (counts[gp]) add(gp, 'petition-bundesrat', 1)
}
if (brUndated.length) throw new Error(`Petitionen an den Bundesrat ohne Einlangen: ${brUndated.join(', ')}`)
const brFirst = br.map((r) => mapVorlageRow(r).date).filter(Boolean).sort()[0]!
coversFrom['petition-bundesrat'] = brFirst

// The Verordnungsentwürfe in RIS, by Begutachtungsbeginn.
const ris = await cachedJson(join(cacheDir, 'ris-begut.json'), () => fetchRisBegutCorpus(SCRIPT))
if (ris.records.length < ris.hits) throw new Error(`RIS Begut: ${ris.records.length} von ${ris.hits} Datensätzen`)
const classes = ris.records.map((r) => classifyRisRecord(r))
const vo = ris.records.filter((_, i) => classes[i] === 'verordnung')
const voNoStart = vo.filter((r) => !r.beginn)
if (voNoStart.length) throw new Error(`Verordnungsentwürfe im RIS ohne Begutachtungsbeginn: ${voNoStart.map((r) => r.kurztitel).join(' · ')}`)
const risUnclassified = classes.filter((c) => c === 'other').length
for (const r of vo) {
  const gp = gpOfDay(r.beginn!)
  if (gp && counts[gp]) add(gp, 'verordnungsentwurf', 1)
}
// Where the source starts: its earliest record of any kind, not the earliest Verordnung.
coversFrom.verordnungsentwurf = ris.records.map((r) => r.beginn).filter((d): d is string => !!d).sort()[0]!

// ---------------------------------------------------------------------------
const periods = PERIODS.map((gp) => ({ gp, from: GP_STARTS[gp]!, to: gpEndedOn(gp) ?? null }))
for (const [kind, from] of Object.entries(coversFrom)) {
  const before = periods.filter((p) => p.to !== null && p.to < from)
  if (before.length) throw new Error(`${kind}: die Quelle beginnt am ${from}, nach dem Ende von ${before.map((p) => p.gp).join(', ')}; diese Perioden stünden als 0 da`)
}
const record: WegeNutzungRecord = {
  countedOn: today,
  periods,
  coversFrom,
  risUnclassified,
  counts: Object.fromEntries(PERIODS.map((gp) => [gp, Object.fromEntries(WEGE_NUTZUNG_KINDS.map((k) => [k, counts[gp]![k] ?? 0]))])) as WegeNutzungRecord['counts'],
}

const pad = (s: string | number, n: number) => String(s).padStart(n)
console.log(`Gezählt am ${today}; Petitionen an den Bundesrat ab ${coversFrom['petition-bundesrat']}, Verordnungsentwürfe (RIS) ab ${coversFrom.verordnungsentwurf}`)
console.log(`RIS Begut: ${ris.records.length} Datensätze, ${vo.length} Verordnungen, ${risUnclassified} ohne erkennbare Art`)
console.log(`${'Art'.padEnd(22)}${PERIODS.map((gp) => pad(gp, 8)).join('')}`)
for (const k of WEGE_NUTZUNG_KINDS) console.log(`${k.padEnd(22)}${PERIODS.map((gp) => pad(record.counts[gp]![k], 8)).join('')}`)
for (const k of ['buergerinitiative', 'volksbegehren'] as const) console.log(`${`${k} übernommen`.padEnd(22)}${PERIODS.map((gp) => pad(carriedOver[gp]?.[k] ?? 0, 8)).join('')}`)
// The years and rates the page draws, through its own module.
console.log(`${'Jahre'.padEnd(22)}${record.periods.map((p) => pad(yearsCounted(p, 'petition', record).toFixed(2), 8)).join('')}`)
for (const k of WEGE_NUTZUNG_KINDS) console.log(`${`${k} je Jahr`.padEnd(22)}${record.periods.map((p) => pad(perYear(p, k, record).toFixed(1), 8)).join('')}`)

if (argFlag('write')) {
  await writeFile(OUT, `${JSON.stringify(record, null, 2)}\n`)
  console.log(`→ ${OUT}`)
}
