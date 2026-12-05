#!/usr/bin/env vite-node
/**
 * The weekly alarm for the motion routes' matcher (04.12.2026).
 *
 * Reads the report `scripts/corpus/meAntragJoin.ts` writes for the running
 * period and exits 1 as soon as the calibration no longer separates: the
 * documented draft → Vorlage pairs must still reach the floor the server
 * judges by, and „belegt“; and no foreign pair may read as a route
 * (05.12.2026; until then a threshold of three times a sampled worst false
 * pair, which a reordered list lifted above the floor overnight, issue
 * #26). The workflow
 * `.github/workflows/route-calibration.yml` turns that into an issue.
 *
 * **Why this alarm exists.** The server matches a draft to the motion that
 * carried its text live, with the script's measure and thresholds
 * (`server/utils/lawtext/textMatch.ts`). That measure fails silently: on
 * 04.12.2026 a shifted „false" pair turned out to share a provision
 * (26/ME against 129 d.B.), the threshold rose to 1,36 and the run named no
 * match at all — unnoticed since the table's last run in September. The
 * server would not have noticed either; the page reads „Bisher keine
 * Regierungsvorlage" both when no motion carried the draft and when the
 * measure broke.
 *
 * Exit 0: separates. Exit 1: a finding, written as Markdown to stdout, with
 * `summary` and `count` in GITHUB_OUTPUT. Exit 2: no report to read.
 *
 * Usage:
 *   npx vite-node scripts/ci/routeCalibration.ts -- <report.json>
 *   npx vite-node scripts/ci/routeCalibration.ts -- --gp      (prints the running period)
 */
import { appendFileSync, readFileSync } from 'node:fs'
import { gpOfDay } from '../../shared/utils/gp'
import { calibrationFindings, overFloorLines, setAsideLines } from '../lib/routeCalibration'
import type { MeAntragReport } from '../lib/skippedReport'

const args = process.argv.slice(2).filter((a) => a !== '--')
if (args[0] === '--gp') {
  const gp = gpOfDay(new Date().toISOString().slice(0, 10))
  if (!gp) process.exit(2)
  console.log(gp)
  process.exit(0)
}
let report: MeAntragReport
try {
  report = JSON.parse(readFileSync(args[0] ?? '', 'utf8')) as MeAntragReport
} catch {
  console.error(`Bericht nicht lesbar: ${args[0] ?? '(keiner angegeben)'}`)
  process.exit(2)
}
const findings = calibrationFindings(report)
const c = report.calibration
const lines = [
  `GP ${report.gp}, gemessen ${report.measuredAt}: ${Math.round(c.recall * 100)} % von ${c.truePairs} belegten Paaren über dem Boden ${report.method.threshold}, ` +
  `das schlechteste von ${c.noisePairs} falschen bei ${c.noiseMax}.`,
]
const over = overFloorLines(report)
if (over.length) lines.push('', 'Falsche Paare über dem Boden (auf dem Server ein Zweifel, nie ein Weg):', ...over)
const aside = setAsideLines(report)
if (aside.length) lines.push('', 'Als Paare mit gemeinsamer Bestimmung beiseitegelegt:', ...aside)
if (!findings.length) {
  console.log(lines.join('\n'))
  process.exit(0)
}
console.log(['**Der Abgleich der Anträge trennt nicht mehr.**', '', ...findings.map((f) => `- ${f.text}`), '', ...lines].join('\n'))
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `summary=${findings.map((f) => f.title).join('; ')}\n`)
  appendFileSync(process.env.GITHUB_OUTPUT, `count=${findings.length}\n`)
}
process.exit(1)
