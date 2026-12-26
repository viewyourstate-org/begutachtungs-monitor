#!/usr/bin/env vite-node
/**
 * How the Nationalrat's committee voted on a Regierungsvorlage: in which
 * forms its report writes it, what the page's reader makes of each, and
 * whether the report's two places say the same (26.12.2026, for the row
 * „Abstimmung" under „Im Ausschuss").
 *
 *   pnpm harness:committee-vote \
 *     [--root <checkout>] [--gp XXVII,XXVIII] [--sample <n>] [--seed <n>] [--out <file.tsv>]
 *
 * TWO WITNESSES IN ONE REPORT. The Ausschussbericht (`/gegenstand/<GP>/I/<n>`,
 * document type AUB) is an item of its own, and its RECORD, the detail JSON,
 * carries the committee's vote as a stage: „Budgetausschuss: Antrag auf
 * Annahme des veränderten Gesetzesvorschlags<br>Dafür: ÖVP, SPÖ, NEOS,
 * dagegen: FPÖ, GRÜNE" (100 d.B. XXVIII). Its „Berichterstattung" DOCUMENT
 * says it again in prose: „Bei der Abstimmung wurde der in der
 * Regierungsvorlage enthaltene Gesetzentwurf … mit Stimmenmehrheit (dafür:
 * V, S, N, dagegen: F, G) beschlossen." The Vorlage's own record carries
 * neither; it links the report (`findCommitteeReport`).
 *
 * THE POPULATION: every Regierungsvorlage (type RV) of the periods whose
 * record is on disk, and the report its Verlauf links. Read from the caches
 * other scripts and the dev server left under `--root` (default: here): the
 * newest copy of a record wins, by Parliament's own `update`.
 *   .cache/anhoerungen/<GP>/          reports, their HTML, their Vorlagen
 *   .cache/begutachtung-skipped/<GP>/ Vorlagen and Anträge
 *   .nuxt/cache/nitro/functions/gegenstand/  what the dev server read
 *
 * THE MEASUREMENT, through the production's readers:
 *  1. Vorlagen per period: with a report linked, with the report on disk;
 *  2. the stage: its forms with counts, and what the shipped rule makes of
 *     each (`server/utils/parliament/committeeVote.ts`); and whether its
 *     „veränderten" and „unveränderten" agree with the text versions the
 *     Vorlage's record lists (`amendedStationsOf`);
 *  3. the prose: the sentence on the Vorlage by form, and every other vote
 *     in the report, which must not be taken for it;
 *  4. stage against prose: the same Klubs on the same sides, or not. The two
 *     contradict each other in a few reports, so the rule lets the sentence
 *     veto the stage, and every one is listed;
 *  5. committee against plenary (`parseVote`): how many Vorlagen, by Klub.
 *     A count to know whether the row says something new, never a figure
 *     for a page;
 *  6. the same on reports about other items (treaties, Anträge, refused ones
 *     among them) and on the committees' own motions, whose own record
 *     carries the stage; the page does not read those;
 *  7. the Nationalrat's own vote where the record keeps no third reading
 *     (`findPlenaryDecision`): treaties and motions, by kind, and every
 *     stage whose Klubs are not read.
 * MEASURED on 26.12.2026, GP XXVII and XXVIII: a vote is shown on 470 of 477
 * Vorlagen; stage and sentence disagree in 4; in 69 of 444 at least one Klub
 * stood otherwise at the third reading, so the row says something new.
 *
 * What the page shows is counted with both halves of its rule: the vote
 * (`committeeVoteOf`) and whether the report is on the item (`voteOnItem`).
 * `--sample <n>` prints n reports drawn by `--seed`, stage, reading and the
 * vote sentence, to be read by eye. `--out` writes one row per Vorlage.
 *
 * Cached only: nothing is fetched, and a report not on disk is counted as
 * such. To fill a period, run `scripts/corpus/anhoerungen.ts -- --gp <GP>`,
 * which reads list 101 and keeps every report's record and HTML. Movers'
 * names are cut from every form and sentence printed.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CommitteeVote, RecordedVote } from '../../shared/types'
import { CLUB_NAMES } from '../../shared/utils/clubs'
import { committeeVoteRow, plenaryDecisionRow } from '../../app/utils/committeeVote'
import { voteLineDe } from '../../app/utils/spine'
import { reportItemOf, reportParagraphs } from '../../server/utils/parliament/committeeHearing'
import { committeeVoteOf, sameVotes, sentenceVotesOf, voteOnItem, voteSentenceOf, voteStagesOf, type ItemRef } from '../../server/utils/parliament/committeeVote'
import { amendedStationsOf, findCommitteeReport, parseVote, type RawDocumentGroup, type RawPhase, type RawStage, type RawVote } from '../../server/utils/parliament/detailJson'
import { mainItemsOfReport, type ReportReference } from '../../server/utils/parliament/mergedInto'
import { findPlenaryDecision } from '../../server/utils/parliament/plenaryDecision'
import { argPair } from '../lib/args'

const root = argPair('root') ?? '.'
const gps = (argPair('gp') ?? 'XXVI,XXVII,XXVIII').split(',').map((g) => g.trim().toUpperCase()).filter(Boolean)
const sampleSize = Number(argPair('sample') ?? 0)
const seed = Number(argPair('seed') ?? 1)
const out = argPair('out')

// ---------------------------------------------------------------------------
// The records on disk
// ---------------------------------------------------------------------------

interface ItemRecord {
  gp_code?: string
  ityp?: string
  inr?: number | string
  doktyp?: string
  update?: string
  phase?: RawPhase[] | null
  stages?: RawStage[] | null
  vote?: RawVote | null
  reference?: ReportReference
  statements?: { documents?: RawDocumentGroup[] | null } | null
}

const records = new Map<string, ItemRecord>()
const keyOf = (gp: string, ityp: string, inr: number | string) => `${gp}-${ityp}-${Number(inr)}`

function readDir(dir: string, name: RegExp): void {
  if (!existsSync(dir)) return
  for (const file of readdirSync(dir)) {
    if (!name.test(file)) continue
    let content: ItemRecord | undefined
    try {
      const json = JSON.parse(readFileSync(join(dir, file), 'utf8')) as { content?: ItemRecord; value?: { content?: ItemRecord } }
      content = json.value?.content ?? json.content
    } catch {
      continue
    }
    if (!content?.doktyp || !content.gp_code || !content.ityp || content.inr == null) continue
    const key = keyOf(content.gp_code, content.ityp, content.inr)
    const held = records.get(key)
    if (!held || (content.update ?? '') > (held.update ?? '')) records.set(key, content)
  }
}
for (const gp of gps) {
  readDir(join(root, '.cache/anhoerungen', gp), /^(?:AB|RV)-\d+\.json$/)
  readDir(join(root, '.cache/begutachtung-skipped', gp), /^[AI]-\d+\.json$/)
  readDir(join(root, '.nuxt/cache/nitro/functions/gegenstand'), new RegExp(`^${gp}-(?:I|A)-\\d+\\.json$`))
}

// ---------------------------------------------------------------------------
// The report's text
// ---------------------------------------------------------------------------

/** A Klub list in the code's letters, for the forms printed below. */
const LETTERS = `(?:[${Object.keys(CLUB_NAMES).join('')}](?:\\s*,\\s*[${Object.keys(CLUB_NAMES).join('')}])*|-)`

/** A sentence without its movers' names: what stands between the motion or „Abgeordnete" and the next word of the vote. */
const nameless = (sentence: string | null) =>
  sentence?.replace(/\s+/g, ' ').replace(/\b(Abänderungsantrag(?:e?s)?|Abgeordneten?)\b(?! …).+?(?=,?\s+(?:mit (?:Stimmenmehrheit|wechselnden)|einstimmig|teils|in getrennter|im Zuge|eingebracht|gem|fand|wurde|betreffend|auf |keine ))/g, '$1 …') ?? '(keiner)'

/** The same without numbers and Klubs: what is left is the form. */
function shapeOf(text: string): string {
  return nameless(text)
    .replace(/\((?:dafür|einstimmig)[^()]*\)/g, (m) => m.replace(new RegExp(`${LETTERS}(?=\\s*[,;)]|\\s+bzw)`, 'g'), 'K').replace(/K(?:\s*,\s*K)+/g, 'K'))
    .replace(/\d+/g, 'N')
    .trim()
}

const VOTE_WORD = /\beinstimmig|Stimmenmehrheit|\bmehrstimmig|\bMehrheit(?:en)?\b|Ausschussmehrheit|\bdafür:/

/** A report's paragraphs from the disk; none where its HTML is not there. */
function reportText(gp: string, inr: number): string[] {
  const file = join(root, '.cache/anhoerungen', gp, `AB-${inr}.html`)
  return existsSync(file) ? reportParagraphs(readFileSync(file, 'utf8')).map((p) => p.text.replace(/\u00AD/g, '').replace(/\s+/g, ' ').trim()) : []
}

/** What another vote in the report is about. */
function otherVoteKind(p: string): string {
  if (/Feststellung/.test(p)) return 'Ausschussfeststellung'
  if (/Entschließung/.test(p)) return 'Entschließungsantrag'
  if (/Abänderungsantrag|Antrag de[rs] Abgeordneten?/.test(p)) return 'Abänderungsantrag'
  if (/vertagt|Vertagung/.test(p)) return 'Vertagung'
  if (/Hearing|Auskunftsperson|beizuziehen|Expert|zu laden|Präsidenten? des V|Zuweisung|Veröffentlichung/.test(p)) return 'Verfahren des Ausschusses (Hearing, Zuweisung …)'
  if (/Anlage I/.test(p)) return 'Anlagen des Bundesfinanzgesetzes'
  return 'Text des Gesetzes oder der Erläuterungen, keine Abstimmung'
}

/** One report's vote, read as the page reads it and by each witness alone. */
interface Witnesses {
  /** The stages' own texts. */
  stages: string[]
  /** The stage alone, no sentence to veto it. */
  stage: CommitteeVote | null
  sentence: string | null
  /** The sentence alone; null where it names no Klubs. */
  stated: RecordedVote[] | null
  /** What the page of the item shows. */
  shown: CommitteeVote | null
}

function witnessesOf(report: ItemRecord, paragraphs: readonly string[], item: ItemRef): Witnesses {
  const stages = voteStagesOf(report.stages)
  const recommends = stages[0]?.recommends ?? 'adoption'
  const sentence = voteSentenceOf(paragraphs, recommends)
  return {
    stages: stages.map((s) => s.text),
    stage: committeeVoteOf(report.stages, []),
    sentence,
    stated: sentence ? sentenceVotesOf(sentence, recommends) : null,
    shown: voteOnItem(committeeVoteOf(report.stages, paragraphs), mainItemsOfReport(report.reference), item),
  }
}

/** A reading as the row says it. */
function rowDe(reading: CommitteeVote | null): string {
  const row = committeeVoteRow(reading)
  return !row ? '(keine Zeile)' : 'text' in row ? row.text : `[Lücke] ${row.gap.text}`
}
const votesDe = (votes: RecordedVote[] | null) => (votes ? rowDe({ votes, refused: false }) : '')

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

const count = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
const table = (title: string, m: Map<string, number>, examples?: Map<string, string>) => {
  console.log(`\n${title}`)
  for (const [k, n] of [...m].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}${examples?.has(k) ? `   [${examples.get(k)}]` : ''}`)
}

/** A stage's form: the Klubs and letters give way to K. */
const stageForm = (text: string) => text
  .replace(/^[^:]*[Aa]ussch(?:uss|uß)[^:]*:\s*/, '')
  .replace(/Dafür: [^()]*?, dagegen: (-|[^()]+)/, (_, contra: string) => `Dafür: K, dagegen: ${contra.trim() === '-' ? '-' : 'K'}`)
  .replace(new RegExp(`(dafür:|dagegen:|bzw\\.)\\s*${LETTERS}(?=\\s*[,;)]|\\s+bzw|$)`, 'g'), '$1 K')
  .replace(/\s+/g, ' ')

interface Row extends Witnesses {
  gp: string
  inr: number
  report: number
  plenary: ReturnType<typeof parseVote>
}
const rows: Row[] = []
const stageForms = new Map<string, number>()
const stageExample = new Map<string, string>()
const sentenceForms = new Map<string, number>()
const sentenceExample = new Map<string, string>()
const others = new Map<string, number>()
const versions = new Map<string, number>()

console.log('1. Regierungsvorlagen mit Ausschussbericht (laut ihrem Verlauf)')
for (const gp of gps) {
  const rvs = [...records.values()].filter((r) => r.gp_code === gp && r.ityp === 'I' && r.doktyp === 'RV')
  let linked = 0
  let onDisk = 0
  let foreign = 0
  for (const rv of rvs) {
    const ref = reportItemOf(findCommitteeReport(rv.phase)?.url)
    if (!ref) continue
    linked++
    const report = records.get(keyOf(ref.gp, 'I', ref.inr))
    if (report?.doktyp !== 'AUB') continue
    onDisk++
    const item = { gp, ityp: 'I', inr: Number(rv.inr) }
    // The report has to be on this Vorlage: the page shows no vote else.
    if (!mainItemsOfReport(report.reference).some((m) => keyOf(m.gp, m.ityp, m.inr) === keyOf(gp, 'I', item.inr))) foreign++
    const id = `${ref.inr} d.B. ${ref.gp}`
    const paragraphs = reportText(ref.gp, ref.inr)
    const row: Row = { gp, inr: item.inr, report: ref.inr, plenary: parseVote(rv.vote), ...witnessesOf(report, paragraphs, item) }
    rows.push(row)
    for (const text of row.stages) {
      const form = stageForm(text)
      count(stageForms, form)
      if (!stageExample.has(form)) stageExample.set(form, id)
    }
    if (paragraphs.length) {
      const form = row.sentence ? shapeOf(row.sentence) : '(kein Satz dieser Form)'
      count(sentenceForms, form)
      if (!sentenceExample.has(form)) sentenceExample.set(form, id)
      for (const p of paragraphs) if (VOTE_WORD.test(p) && !row.sentence?.includes(p)) count(others, otherVoteKind(p))
    }
    // „veränderten" in the stage against the Ausschussfassung the Vorlage's record lists.
    const changed = row.stages.some((t) => /des veränderten Gesetzesvorschlags/.test(t))
    const listed = amendedStationsOf(rv.statements?.documents)?.includes('ausschuss') ?? null
    count(versions, `Schritt „${changed ? 'veränderten' : 'unveränderten'}", ${listed === null ? 'keine Fassungsliste' : listed ? 'Ausschussfassung gelistet' : 'keine Ausschussfassung gelistet'}`)
  }
  console.log(`  ${gp}: ${rvs.length} Vorlagen, ${linked} mit Bericht, ${rvs.length - linked} ohne; Bericht im Cache ${onDisk}, davon über einen anderen Gegenstand ${foreign}`)
}

table('2. Der Verlaufsschritt im Bericht, nach Form', stageForms, stageExample)
const stageRead = rows.filter((r) => r.stage?.votes)
console.log(`\n   gelesen ${stageRead.length} von ${rows.length}; ohne Schritt ${rows.filter((r) => !r.stages.length).length}`)
const shapes = new Map<string, number>()
for (const { stage } of stageRead) {
  if (!stage?.votes) continue
  const [first] = stage.votes
  count(shapes, stage.votes.length > 1 ? `getrennt (${stage.votes.length} Abstimmungsergebnisse)` : 'einstimmig' in first! || !first!.against.length ? 'alle Klubs dafür' : 'nach Klubs geteilt')
}
table('   Ergebnis der Lesung', shapes)
table('   Hat der Ausschuss den Text geändert?', versions)

table('3. Der Satz im Bericht über die Vorlage, nach Form', sentenceForms, sentenceExample)
table('   Andere Absätze mit einem Wort der Abstimmung', others)

console.log('\n4. Verlaufsschritt gegen Satz')
const shown = rows.filter((r) => r.shown?.votes)
const agreed = rows.filter((r) => r.stage?.votes && r.stated && sameVotes(r.stage.votes, r.stated))
console.log(`   gleich ${agreed.length} von ${rows.length}; Satz ohne Klubs oder nicht da ${rows.filter((r) => !r.stated).length}`)
console.log(`   auf der Seite gezeigt ${shown.length} von ${rows.length}`)
for (const r of rows) {
  if (agreed.includes(r)) continue
  console.log(`   ${r.report} d.B. ${r.gp} (zu ${r.inr} d.B.): ${rowDe(r.shown)}\n      Schritt: ${r.stages.join(' // ') || '(keiner)'}\n      Satz: ${nameless(r.sentence).slice(-200)}\n      dritte Lesung: ${voteLineDe(r.plenary) ?? '–'}`)
}

console.log('\n5. Ausschuss gegen dritte Lesung')
const klubSides = (v: RecordedVote | null | undefined) => (v && !('einstimmig' in v) ? v : null)
const moved: Row[] = []
const notComparable = new Map<string, number>()
const moves = new Map<string, number>()
let sameSides = 0
for (const r of rows) {
  if (!r.shown?.votes) { count(notComparable, 'Ausschuss nicht gezeigt'); continue }
  if (r.shown.votes.length > 1) { count(notComparable, 'Ausschuss getrennt abgestimmt'); continue }
  const a = klubSides(r.shown.votes[0])
  const b = klubSides(r.plenary)
  if (!a || !b) { count(notComparable, r.plenary ? 'ohne Klubliste' : 'keine dritte Lesung im Datensatz'); continue }
  const changed = [...a.infavor.filter((k) => b.against.includes(k)).map((k) => `${k}: dafür → dagegen`), ...a.against.filter((k) => b.infavor.includes(k)).map((k) => `${k}: dagegen → dafür`)]
  if (!changed.length) { sameSides++; continue }
  moved.push(r)
  for (const c of changed) count(moves, c)
}
console.log(`   vergleichbar ${sameSides + moved.length}: gleich ${sameSides}, mindestens ein Klub anders ${moved.length}`)
table('   nicht vergleichbar', notComparable)
table('   welche Seite', moves)

console.log('\n6. Andere Gegenstände')
const KIND_DE: Readonly<Record<string, string>> = { A: 'Initiativantrag', RVS: 'Staatsvertrag', GABR: 'Antrag des Bundesrates', GABR13: 'Antrag des Bundesrates' }
const kinds = new Map<string, Map<string, number>>()
const kindOf = (name: string) => kinds.get(name) ?? kinds.set(name, new Map()).get(name)!
const outcomeOf = (reading: CommitteeVote | null) => (!reading ? 'weitergereicht, keine Abstimmung' : !reading.votes ? `Lücke: ${reading.unread}` : reading.refused ? 'gezeigt, abgelehnt' : 'gezeigt')
for (const item of records.values()) {
  if (item.doktyp === 'BUA') {
    const stages = (item.phase ?? []).filter((p) => /^Ausschussberatungen NR$/i.test((p?.name ?? '').trim())).flatMap((p) => p.stages ?? [])
    count(kindOf('Ausschussantrag (eigener Datensatz, liest die Seite nicht)'), outcomeOf(committeeVoteOf(stages, [])))
    continue
  }
  const kind = KIND_DE[item.doktyp ?? '']
  const ref = kind ? reportItemOf(findCommitteeReport(item.phase)?.url) : null
  const report = ref ? records.get(keyOf(ref.gp, 'I', ref.inr)) : null
  if (!kind || !ref || report?.doktyp !== 'AUB') continue
  const w = witnessesOf(report, reportText(ref.gp, ref.inr), { gp: item.gp_code!, ityp: item.ityp!, inr: Number(item.inr) })
  count(kindOf(kind), outcomeOf(w.shown))
  if (w.shown && !w.shown.votes) console.log(`   ${ref.inr} d.B. ${ref.gp} (zu ${item.inr}/${item.ityp}): ${w.stages.join(' // ')}\n      Satz: ${nameless(w.sentence).slice(-200)}`)
}
for (const [name, outcomes] of kinds) table(`   ${name}`, outcomes)

console.log('\n7. Der Nationalrat, wo es keine dritte Lesung gibt')
const decided = new Map<string, Map<string, number>>()
for (const item of records.values()) {
  const kind = KIND_DE[item.doktyp ?? '']
  if (!kind || parseVote(item.vote)) continue
  const decision = findPlenaryDecision(item.phase)
  const outcomes = decided.get(kind) ?? decided.set(kind, new Map()).get(kind)!
  count(outcomes, !decision ? `keine solche Entscheidung im Verlauf${findCommitteeReport(item.phase) ? ', Bericht verlinkt' : ''}` : `${decision.kind}${decision.vote ? '' : ', Klubs nicht gelesen'}`)
  const row = plenaryDecisionRow(decision)
  if (row && 'gap' in row) console.log(`   nicht gelesen: ${item.inr}/${item.ityp} ${item.gp_code}`)
}
for (const [name, outcomes] of decided) table(`   ${name}`, outcomes)

if (sampleSize > 0) {
  console.log(`\n8. Stichprobe (${sampleSize}, seed ${seed})`)
  // mulberry32: the same seed draws the same reports.
  let state = seed >>> 0
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pool = [...rows]
  for (let i = 0; i < sampleSize && pool.length; i++) {
    const r = pool.splice(Math.floor(random() * pool.length), 1)[0]!
    console.log(`\n   ${r.report} d.B. ${r.gp} (zu ${r.inr} d.B.)`)
    for (const text of r.stages) console.log(`     Schritt: ${text.replace(/\s+/g, ' ')}`)
    console.log(`     Satz:    ${nameless(r.sentence)}`)
    console.log(`     Zeile:   ${rowDe(r.shown)}`)
  }
}

if (out) {
  const line = (r: Row) => [r.gp, r.inr, r.report, rowDe(r.stage), votesDe(r.stated), rowDe(r.shown), voteLineDe(r.plenary) ?? '', moved.includes(r) ? 'anders' : ''].join('\t')
  writeFileSync(out, `${['GP', 'Vorlage', 'Bericht', 'Schritt', 'Satz', 'Zeile', 'dritte Lesung', 'Unterschied'].join('\t')}\n${rows.map(line).join('\n')}\n`)
}
