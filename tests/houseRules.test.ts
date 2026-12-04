import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HOUSE_RULES, lineBreaks, ruleCovers, SCANNED_EXTENSIONS } from '../scripts/lib/houseRules'

/**
 * The house rules a pattern can hold a line against (`scripts/lib/houseRules.ts`).
 * `pnpm check:rules` runs this file alone; `pnpm test` runs it with the rest,
 * so the pre-push hook and CI hold every push to it.
 *
 * A source scan in the shape of `templateImports.test.ts`: it reads the
 * working tree, untracked files included, so a new file is held to the rules
 * before it is committed. A failure names the line and the rule's reason;
 * either the line changes, or the rule gets a reviewed exception with its
 * reason beside it.
 */

const ROOT = join(import.meta.dirname, '..')

/** Every scanned file under the rules' prefixes, as repository paths with `/`. */
function sourceFiles(): string[] {
  const roots = new Set(HOUSE_RULES.filter((r) => r.enforced).flatMap((r) => r.files))
  const out: string[] = []
  for (const root of roots) {
    const abs = join(ROOT, root)
    if (!existsSync(abs)) continue
    const paths = statSync(abs).isDirectory()
      ? readdirSync(abs, { recursive: true, encoding: 'utf8' }).map((p) => join(abs, p))
      : [abs]
    for (const p of paths) {
      if (!SCANNED_EXTENSIONS.some((ext) => p.endsWith(ext))) continue
      if (!statSync(p).isFile()) continue
      out.push(relative(ROOT, p).split(sep).join('/'))
    }
  }
  return [...new Set(out)].sort()
}

const files = sourceFiles()
const lines = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8').split('\n')]))

describe('house rules', () => {
  it('reads the source tree', () => {
    // Guards the scan itself: a wrong root would turn every rule green.
    expect(files).toContain('app/app.vue')
    expect(files.filter((f) => f.startsWith('server/')).length).toBeGreaterThan(50)
  })

  for (const rule of HOUSE_RULES.filter((r) => r.enforced)) {
    it(`${rule.id}: ${rule.why}`, () => {
      const hits: string[] = []
      for (const [file, text] of lines) {
        if (!ruleCovers(rule, file)) continue
        text.forEach((line, i) => {
          if (lineBreaks(rule, line)) hits.push(`${file}:${i + 1}  ${line.trim().slice(0, 120)}`)
        })
      }
      expect(hits).toEqual([])
    })
  }

  it('lists no stale exception', () => {
    // An exception that matches nothing any more is a hole waiting for a
    // line it was never meant for.
    const stale: string[] = []
    for (const rule of HOUSE_RULES) {
      for (const exception of rule.except ?? []) {
        const used = [...lines].some(
          ([file, text]) =>
            (file === exception.path || (exception.path.endsWith('/') && file.startsWith(exception.path))) &&
            text.some((line) => lineBreaks(rule, line)),
        )
        if (!used) stale.push(`${rule.id}: ${exception.path}`)
      }
    }
    expect(stale).toEqual([])
  })

  it('catches what each enforced rule is for', () => {
    // A pattern that no longer matches its own example would pass silently.
    const examples: Record<string, string> = {
      'no-v-html': '<div v-html="text" />',
      'shared-import-alias': "import { gapDe } from '../../shared/utils/gaps'",
      'no-host-name': "const home = 'https://viewyourstate.org/at'",
      'no-third-party-runtime': '<link href="https://fonts.googleapis.com/css2">',
      'no-email-address': "const contact = 'jemand@example.org'",
      'no-debug-output': 'console.log(draft)',
      'word-paragraph': "const label = 'Paragraf 3'",
      'word-anweisung': "const label = 'eine Anordnung'",
      'no-ts-ignore': '// @ts-ignore',
      'no-model-call-in-server': "import Anthropic from '@anthropic-ai/sdk'",
      'one-cookie': "const c = useCookie('seen')",
      // Assembled, or this file would break the rule it tests.
      'nothing-from-private': `readFileSync('${'private'}/outreach/x.md')`,
    }
    for (const rule of HOUSE_RULES.filter((r) => r.enforced)) {
      expect(examples[rule.id], `an example for ${rule.id}`).toBeDefined()
      expect(lineBreaks(rule, examples[rule.id]!), rule.id).toBe(true)
    }
    const email = HOUSE_RULES.find((r) => r.id === 'no-email-address')!
    expect(lineBreaks(email, "'post.begutachtung@noel.gv.at'")).toBe(false)
    const paragraph = HOUSE_RULES.find((r) => r.id === 'word-paragraph')!
    expect(lineBreaks(paragraph, "ris('LrW', '20000046', 'Paragraf', '31')")).toBe(false)
    expect(lineBreaks(paragraph, 'NormDokument.wxe?Paragraf=9')).toBe(false)
    expect(lineBreaks(paragraph, "'Paragraf 3 gilt'")).toBe(true)
  })
})
