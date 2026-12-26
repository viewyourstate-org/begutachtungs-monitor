import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decide, openIssues, TITLE_PREFIX } from '../scripts/ci/landAlarm'

const issue = (number: number, name: string) => `${number} ${TITLE_PREFIX}${name}`

/** A run of the half-hourly schedule: only the running lists are asked. */
const running = (first: string, second: string, ...open: string[]) =>
  decide({ first: { running: first, whole: null }, second: { running: second, whole: null }, open: open.join('\n') })

/** The daily run: both questions, `[running, whole]` per try. */
const daily = (first: [string, string], second: [string, string], ...open: string[]) =>
  decide({
    first: { running: first[0], whole: first[1] },
    second: { running: second[0], whole: second[1] },
    open: open.join('\n'),
  })

describe('the Länder alarm (scripts/ci/landAlarm.ts)', () => {
  it('opens an issue where a running list failed at both tries, and only then', () => {
    expect(running('ooe', 'ooe').open).toEqual(['ooe'])
    expect(running('ooe', '').open).toEqual([])
    expect(running('ooe', 'bgld').open).toEqual([])
    expect(running('ooe,bgld', 'bgld,ooe', issue(4, 'bgld'))).toEqual({ open: ['ooe'], close: [], kept: ['bgld'] })
  })

  it('names the closed drafts of a Land whose running list reads', () => {
    expect(daily(['', 'ooe'], ['', 'ooe']).open).toEqual(['ooe-archiv'])
    // The running list fails too: one issue, not two.
    expect(daily(['ooe', 'ooe'], ['ooe', 'ooe']).open).toEqual(['ooe'])
  })

  it('keeps the running answer where the second question got none, under a name of its own', () => {
    expect(daily(['ooe', 'api'], ['ooe', 'api'], issue(4, 'bgld'))).toEqual({
      open: ['api-archiv', 'ooe'],
      close: [{ number: 4, name: 'bgld' }],
      kept: [],
    })
    expect(daily(['', 'api'], ['', '']).open).toEqual([])
  })

  it('says nothing of any Land where the endpoint gives no answer at all', () => {
    const all = [issue(1, 'ooe'), issue(2, 'ooe-archiv'), issue(3, 'api-archiv')]
    expect(daily(['api', 'api'], ['api', 'api'], ...all)).toEqual({ open: ['api'], close: [], kept: ['ooe', 'ooe-archiv', 'api-archiv'] })
  })

  it('passes over a Land that is still being read since a restart', () => {
    expect(daily(['', 'stmk=reading'], ['', 'stmk=reading'])).toEqual({ open: [], close: [], kept: [] })
    // It proves no repair either.
    expect(daily(['', 'stmk=reading'], ['', 'stmk=reading'], issue(7, 'stmk-archiv')).kept).toEqual(['stmk-archiv'])
    // Its reads failed at the second try only: not yet twice.
    expect(daily(['', 'stmk=reading'], ['', 'stmk']).open).toEqual([])
    // A Land that is blocked fails, whatever another one is doing.
    expect(daily(['', 'stmk,ooe=reading'], ['', 'stmk,ooe=reading']).open).toEqual(['stmk-archiv'])
  })

  it('leaves the issues on closed drafts alone in a run that did not ask for them', () => {
    const open = [issue(2, 'ooe-archiv'), issue(3, 'api-archiv')]
    expect(running('', '', ...open)).toEqual({ open: [], close: [], kept: ['ooe-archiv', 'api-archiv'] })
  })

  it('closes an issue on closed drafts once they read, and not while the running list fails', () => {
    expect(daily(['', ''], ['', ''], issue(2, 'ooe-archiv'), issue(3, 'api-archiv')).close).toEqual([
      { number: 2, name: 'ooe-archiv' },
      { number: 3, name: 'api-archiv' },
    ])
    expect(daily(['ooe', 'ooe'], ['ooe', 'ooe'], issue(2, 'ooe-archiv'))).toEqual({ open: ['ooe'], close: [], kept: ['ooe-archiv'] })
    expect(daily(['', 'ooe'], ['', 'ooe'], issue(2, 'ooe-archiv'))).toEqual({ open: [], close: [], kept: ['ooe-archiv'] })
  })

  it('closes „api" and a Land that is no longer read, which the workflow leaves out of the list', () => {
    expect(running('', '', issue(1, 'api'), issue(5, 'sbg')).close.map((i) => i.number)).toEqual([1, 5])
  })

  it('reads the open issues line by line', () => {
    expect(openIssues(`${issue(12, 'ooe-archiv')}\n\n${issue(9, 'api')}`)).toEqual([
      { number: 12, name: 'ooe-archiv' },
      { number: 9, name: 'api' },
    ])
    expect(openIssues('')).toEqual([])
  })
})

describe('the workflow around it (.github/workflows/uptime.yml)', () => {
  const workflow = readFileSync(new URL('../.github/workflows/uptime.yml', import.meta.url), 'utf8')

  it('asks for the closed drafts in the run of one of its own schedule entries', () => {
    // The two places are free text to GitHub: where they differ, the question is never asked.
    const asked = /github\.event\.schedule == '([^']+)'/.exec(workflow)![1]
    expect([...workflow.matchAll(/- cron: '([^']+)'/g)].map((m) => m[1])).toContain(asked)
  })

  // A Land that is closed to programs is not read, and that is no failure.
  it.skipIf(spawnSync('jq', ['--version']).status !== 0)('counts only what could not be read, and marks what is still being read', () => {
    const filter = /jq -er '(\[\.sources\[\][^']+)'/.exec(workflow)![1]!
    const sources = [
      { land: 'w', state: 'ok' },
      { land: 'noe', state: 'outOfScope' },
      { land: 'ooe', state: 'unavailable' },
      { land: 'sbg', state: 'unreadable' },
      { land: 'stmk', state: 'unavailable', reading: true },
      // It reads, but for a page of its closed drafts.
      { land: 'vbg', state: 'ok', unreadEntries: [{ title: 'Gesetz, das jemand „a,b" nennt', url: 'https://vorarlberg.at/-/x', state: 'unreadable' }] },
      { land: 'bgld', state: 'ok', unreadEntries: [] },
    ]
    const jq = (read: typeof sources) => spawnSync('jq', ['-er', filter], { input: JSON.stringify({ sources: read }), encoding: 'utf8' })
    expect(jq(sources).stdout.trim()).toBe('ooe,sbg,stmk=reading,vbg')
    // „Every Land reads" is an empty line and no error, which would say „api".
    expect(jq(sources.slice(0, 2))).toMatchObject({ status: 0, stdout: '\n' })
  })

  it('titles its issues as the decision reads them', () => {
    expect(workflow).toContain(`--title "${TITLE_PREFIX}$name"`)
  })
})
