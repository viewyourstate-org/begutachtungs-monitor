/**
 * What the Uptime workflow does with the Länder issues after a probe
 * (`.github/workflows/uptime.yml`, third probe; `docs/decisions/foundations.md`,
 * „An alarm's decision is code with tests").
 *
 * Usage (in the workflow):
 *   OPEN=… RUNNING_1=… RUNNING_2=… ASKED_WHOLE=true WHOLE_1=… WHOLE_2=… node scripts/ci/landAlarm.ts
 *   RUNNING_1, _2  the Länder that did not read in `/api/laender`, comma-
 *                  separated, at the first try and the one 90 s later:
 *                  „stmk", „stmk=reading" where the Land's first read since a
 *                  restart is still under way (`LandSourceState.reading`), or
 *                  „api" where the endpoint gave no answer
 *   ASKED_WHOLE    „true" where this run asked `/api/laender?status=all` too
 *   WHOLE_1, _2    the same of that answer: each Land's closed drafts, and a
 *                  Land that reads but for single pages (`unreadEntries`)
 *   OPEN           the open issues, one „<number> <title>" a line
 * Prints one JSON object, `Decision`; the workflow only calls `gh` with it.
 *
 * One issue per name, and the title says which: a Land's running list
 * („ooe"), its closed drafts, or pages of them, where the running list
 * reads („ooe-archiv"), or an endpoint of ours („api", „api-archiv"). A name
 * opens an issue where it failed at both tries, and closes one only on
 * proof, an answer that reads it. What a run did not ask, was not answered or is still being read
 * says nothing either way.
 *
 * Out of the workflow's shell since 26.12.2026. Plain erasable TypeScript,
 * so Node runs it without a build.
 */

export const TITLE_PREFIX = 'Land-Quelle nicht lesbar: '
const ARCHIVE = '-archiv'
const NO_ANSWER = 'api'

/** One answer: per Land that did not read, whether it failed or is still being read. Null: no answer. */
type Answer = ReadonlyMap<string, 'failed' | 'reading'> | null

export interface Try {
  readonly running: string
  /** Null where the run did not ask. */
  readonly whole: string | null
}

export interface Decision {
  /** Failed at both tries, no issue yet. */
  readonly open: readonly string[]
  /** Read again. */
  readonly close: readonly { readonly number: number; readonly name: string }[]
  /** Open, and not shown to read again. */
  readonly kept: readonly string[]
}

function answerOf(list: string): Answer {
  const entries = list.split(',').map((s) => s.trim()).filter(Boolean)
  if (entries.includes(NO_ANSWER)) return null
  return new Map(entries.map((e) => {
    const [land, state] = e.split('=')
    return [land!, state === 'reading' ? 'reading' : 'failed'] as const
  }))
}

/** What one try says of a name: it failed, it reads, or null where the try does not tell. */
function verdictOf(name: string, t: Try): 'failed' | 'reads' | null {
  const running = answerOf(t.running)
  if (name === NO_ANSWER) return running ? 'reads' : 'failed'
  if (!running) return null
  const of = (answer: NonNullable<Answer>, land: string) => {
    const state = answer.get(land)
    return state === 'reading' ? null : state ?? 'reads'
  }
  if (!name.endsWith(ARCHIVE)) return of(running, name)
  if (t.whole === null) return null
  const whole = answerOf(t.whole)
  const land = name.slice(0, -ARCHIVE.length)
  if (land === NO_ANSWER) return whole ? 'reads' : 'failed'
  // While a Land's running list fails, nothing is known of its closed drafts.
  if (!whole || running.has(land)) return null
  return of(whole, land)
}

/** The issues a run could open on one try. */
const namesOf = (t: Try): string[] => [
  NO_ANSWER,
  NO_ANSWER + ARCHIVE,
  ...(answerOf(t.running)?.keys() ?? []),
  ...[...(answerOf(t.whole ?? '')?.keys() ?? [])].map((land) => land + ARCHIVE),
]

/** „12 Land-Quelle nicht lesbar: ooe" per line. */
export function openIssues(lines: string): { number: number; name: string }[] {
  return lines.split('\n').flatMap((line) => {
    const m = /^(\d+) (.+)$/.exec(line.trim())
    return m ? [{ number: Number(m[1]), name: m[2]!.startsWith(TITLE_PREFIX) ? m[2]!.slice(TITLE_PREFIX.length) : m[2]! }] : []
  })
}

export function decide(input: { first: Try; second: Try; open: string }): Decision {
  const { first, second } = input
  const issues = openIssues(input.open)
  const failed = [...new Set(namesOf(second))].filter((name) => verdictOf(name, first) === 'failed' && verdictOf(name, second) === 'failed')
  const reads = (name: string) => verdictOf(name, second) === 'reads'
  return {
    open: failed.filter((name) => !issues.some((i) => i.name === name)),
    close: issues.filter((i) => reads(i.name)),
    kept: issues.filter((i) => !reads(i.name)).map((i) => i.name),
  }
}

// Run, not imported: Node 22, which the workflow sets up, has no `import.meta.main`.
if (process.argv[1] === import.meta.filename) {
  const env = process.env
  const whole = (list: string | undefined) => (env.ASKED_WHOLE === 'true' ? list ?? '' : null)
  console.log(JSON.stringify(decide({
    first: { running: env.RUNNING_1 ?? '', whole: whole(env.WHOLE_1) },
    second: { running: env.RUNNING_2 ?? '', whole: whole(env.WHOLE_2) },
    open: env.OPEN ?? '',
  })))
}
