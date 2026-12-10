/**
 * What the Uptime workflow does with the Volksbegehren issue after a probe
 * (`.github/workflows/uptime.yml`, fifth probe; `docs/decisions/anliegen.md`,
 * „A refusal is said three ways").
 *
 * Usage (in the workflow):  TITLE=… REFUSED=… UNKNOWN=… node scripts/ci/vbAlarm.ts
 *   TITLE    the open issue's title, empty when none is open
 *   REFUSED  „<nr> d.B. <gp> (<reason>)", comma-separated: refused this run
 *   UNKNOWN  „<nr> d.B. <gp>", comma-separated: not known either way this run
 * Prints one JSON object, `Decision`; the workflow only calls `gh` with it.
 *
 * The open issue's title is the alarm's whole memory: it names every
 * Volksbegehren still taken as refused, each with the guard that refused it.
 * So the next title is computed from the old one and this run, never from
 * this run alone: one that went unanswered this time stays named with its
 * old reason, because only a read closes it („close only on proof"); one
 * read this time leaves the title.
 *
 * Moved out of the workflow's shell on 10.12.2026, after three fixes in two
 * days that each production found first. Plain erasable TypeScript, so
 * Node runs it without a build.
 */

export const TITLE_PREFIX = 'Volksbegehren-Wortlaut nicht gelesen: '

export interface Refusal {
  /** „<nr> d.B. <gp>" */
  readonly id: string
  /** The guard's name, e.g. `no-boundary`. */
  readonly reason: string
}

export type Decision =
  | { readonly kind: 'none' }
  | { readonly kind: 'open'; readonly title: string; readonly refused: string }
  | {
    readonly kind: 'update'
    /** Not named before: said with a mention. */
    readonly fresh: string
    /** Named before under another reason: said without one. */
    readonly changed: string
    /** The new title, or null where it stays. */
    readonly title: string | null
    /** Named, and not known either way this run. */
    readonly pending: string
  }
  | { readonly kind: 'close' }

const ENTRY = /^(.+?) \(([^()]+)\)$/

const split = (list: string): string[] =>
  list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

/** „A (r1), B (r2)" → refusals; an entry without a reason is not one and is skipped. */
export function parseRefusals(list: string): Refusal[] {
  return split(list).flatMap((s) => {
    const m = ENTRY.exec(s)
    return m ? [{ id: m[1]!, reason: m[2]! }] : []
  })
}

export const formatRefusals = (list: readonly Refusal[]): string =>
  list.map((r) => `${r.id} (${r.reason})`).join(', ')

/** The refusals an issue title names; a title edited by hand into another shape names none. */
export function refusalsOfTitle(title: string): Refusal[] {
  return title.startsWith(TITLE_PREFIX) ? parseRefusals(title.slice(TITLE_PREFIX.length)) : []
}

export function decide(input: { title: string; refused: string; unknown: string }): Decision {
  const refused = parseRefusals(input.refused)
  const unknown = new Set(split(input.unknown))
  if (!input.title) {
    return refused.length
      ? { kind: 'open', title: TITLE_PREFIX + formatRefusals(refused), refused: formatRefusals(refused) }
      : { kind: 'none' }
  }
  const before = refusalsOfTitle(input.title)
  const reasonBefore = new Map(before.map((r) => [r.id, r.reason]))
  const refusedIds = new Set(refused.map((r) => r.id))
  const kept = before.filter((r) => unknown.has(r.id) && !refusedIds.has(r.id))
  const next = [...refused, ...kept]
  if (!next.length) return { kind: 'close' }
  const title = TITLE_PREFIX + formatRefusals(next)
  return {
    kind: 'update',
    fresh: formatRefusals(refused.filter((r) => !reasonBefore.has(r.id))),
    changed: formatRefusals(refused.filter((r) => reasonBefore.has(r.id) && reasonBefore.get(r.id) !== r.reason)),
    title: title === input.title ? null : title,
    pending: kept.map((r) => r.id).join(', '),
  }
}

// Run, not imported: Node 22, which the workflow sets up, has no `import.meta.main`.
if (process.argv[1] === import.meta.filename) {
  const env = process.env
  console.log(JSON.stringify(decide({ title: env.TITLE ?? '', refused: env.REFUSED ?? '', unknown: env.UNKNOWN ?? '' })))
}
