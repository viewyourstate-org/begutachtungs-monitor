import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  commentLines,
  findBreaks,
  HOUSE_RULES,
  type HouseRule,
  isScanned,
  pathMatches,
  ruleCovers,
} from '../scripts/rules/houseRules'

/**
 * The house rules a pattern can hold a line against (`scripts/rules/houseRules.ts`).
 * `pnpm check:rules` runs this file alone; `pnpm test` runs it with the rest,
 * so the pre-push hook and CI hold every push to it.
 *
 * A source scan in the shape of `templateImports.test.ts`: it reads the
 * working tree, untracked files included, so a new file is held to the rules
 * before it is committed. A failure names the line and the rule's reason;
 * either the line changes, or the maintainer grants the rule an exception
 * with its reason beside it.
 */

const ROOT = join(import.meta.dirname, '..')

/** Every scanned file under any rule's prefixes, as repository paths with `/`. */
function sourceFiles(): string[] {
  const out = new Set<string>()
  for (const root of new Set(HOUSE_RULES.flatMap((r) => r.files))) {
    const abs = join(ROOT, root)
    if (!existsSync(abs)) continue
    const paths = statSync(abs).isDirectory()
      ? readdirSync(abs, { recursive: true, encoding: 'utf8' }).map((p) => join(abs, p))
      : [abs]
    for (const p of paths) {
      const path = relative(ROOT, p).split(sep).join('/')
      if (isScanned(path) && statSync(p).isFile()) out.add(path)
    }
  }
  return [...out].sort()
}

const texts = new Map(sourceFiles().map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]))

const breaksOf = (rule: HouseRule) =>
  [...texts].flatMap(([path, text]) =>
    ruleCovers(rule, path) ? findBreaks(rule, path, text).map((b) => `${path}:${b.line}  ${b.text.slice(0, 120)}`) : [],
  )

const rule = (id: string) => HOUSE_RULES.find((r) => r.id === id)!
const breaks = (id: string, line: string, path = 'app/x.ts') => findBreaks(rule(id), path, line).length > 0

describe('house rules', () => {
  it('reads the source tree', () => {
    // Guards the scan itself: a wrong root would turn every rule green.
    expect(texts.has('app/app.vue')).toBe(true)
    expect([...texts.keys()].filter((f) => f.startsWith('server/')).length).toBeGreaterThan(50)
    expect(texts.has('.github/workflows/uptime.yml')).toBe(true)
  })

  it('lets a label description of exactly 100 characters pass', () => {
    const rule = HOUSE_RULES.find((r) => r.id === 'label-description-length')!
    for (const ok of [`--description "${'x'.repeat(100)}"`, `-d '${'x'.repeat(100)}'`]) {
      expect(findBreaks(rule, '.github/workflows/x.yml', `gh label create x ${ok}`)).toEqual([])
    }
    expect(findBreaks(rule, '.github/workflows/x.yml', `gh label create x -d '${'x'.repeat(101)}'`)).toHaveLength(1)
  })

  for (const r of HOUSE_RULES.filter((x) => x.enforced)) {
    it(`${r.id}: ${r.why}`, () => {
      expect(breaksOf(r)).toEqual([])
    })
  }

  it('lists no stale exception', () => {
    // An exception that matches nothing any more is a hole waiting for a
    // line it was never meant for.
    const stale: string[] = []
    for (const r of HOUSE_RULES) {
      for (const exception of r.except ?? []) {
        const without: HouseRule = { ...r, except: r.except!.filter((e) => e !== exception) }
        const used = [...texts].some(
          ([path, text]) =>
            pathMatches([exception.path], path) &&
            ruleCovers(without, path) &&
            findBreaks(without, path, text).some((b) => !exception.line || exception.line.test(b.text)),
        )
        if (!used) stale.push(`${r.id}: ${exception.path}`)
      }
    }
    expect(stale).toEqual([])
  })

  it('catches what each enforced rule is for', () => {
    // A pattern that no longer matches its own example would pass silently.
    const examples: Record<string, string> = {
      'no-v-html': '<div v-html="text" />',
      'link-nav-apparatus': '<NuxtLink to="/x" class="link-nav">',
      'link-nav-weight': '<NuxtLink to="/x" class="text-sm font-medium link-quiet">',
      'shared-import-alias': "import { gapDe } from '../../shared/utils/gaps'",
      'no-host-name': "const home = 'https://viewyourstate.org/at'",
      'page-address': 'const to = `/entwuerfe/${gp}/${inr}`',
      'no-third-party-runtime': '<link href="https://fonts.googleapis.com/css2">',
      'no-email-address': "const contact = 'jemand@example.org'",
      'no-debug-output': 'console.log(draft)',
      'word-paragraph': "label: 'Paragraf'",
      'word-ministerium': "const label = 'zuständiges Ressort'",
      'word-anweisung': "const label = 'die Novellierungsanordnung'",
      'no-ts-ignore': '// @ts-ignore',
      'no-model-call-in-server': "import Anthropic from '@anthropic-ai/sdk'",
      'no-cookie': "localStorage.setItem('seen', '1')",
      // Assembled, or this file would break the rule it tests.
      'nothing-from-private': `readFileSync('${'private'}/outreach/x.md')`,
      'detail-section-shell': '<section id="x" class="page-section scroll-mt-6">',
      'detail-door-card': '<DraftDoorCard compact frist :deadline="d" />',
      'detail-page-width': '<div class="mx-auto w-full max-w-4xl">',
      'label-description-length': `gh label create x --description "${'x'.repeat(101)}"`,
    }
    for (const r of HOUSE_RULES.filter((x) => x.enforced)) {
      expect(examples[r.id], `an example for ${r.id}`).toBeDefined()
      expect(findBreaks(r, 'app/x.ts', examples[r.id]!).length, r.id).toBe(1)
    }
  })

  it('holds the edges of the patterns', () => {
    expect(breaks('shared-import-alias', "const m = await import('../../shared/utils/gaps')")).toBe(true)
    expect(breaks('shared-import-alias', "import '../shared/styles.css'")).toBe(true)
    expect(breaks('word-paragraph', "'Paragrafenbezeichnung'")).toBe(true)
    expect(breaks('word-paragraph', 'NormDokument.wxe?Paragraf=9')).toBe(false)
    expect(breaks('word-paragraph', "ris('LrW', '20000046', 'Paragraf', '31')", 'shared/utils/rechtslage.ts')).toBe(false)
    expect(breaks('word-paragraph', "label: 'Paragraf'", 'shared/utils/rechtslage.ts')).toBe(true)
    expect(breaks('no-email-address', "x = 'vorname.nachname@example.gv.at'", 'server/utils/laender/salzburg.ts')).toBe(true)
    expect(breaks('no-email-address', "export const SALZBURG_FILING_EMAIL = 'post@example.gv.at'", 'server/utils/laender/salzburg.ts')).toBe(false)
    expect(breaks('no-host-name', "const url = 'https://gesetzgebungsmonitor.at/feed'", 'server/utils/feeds.ts')).toBe(true)
    for (const own of ["href: '/bundesrecht/2025/44'", "to: '/anliegen/XXVIII/petition/21'", "to: '/eu-recht/richtlinie/2024/1499'", '`${siteUrl}/entwuerfe/${id}`', '`/bund/entwuerfe/${gp}/${inr}`', '`/eu/richtlinien/${year}/${number}`']) {
      expect(breaks('page-address', own), own).toBe(true)
    }
    for (const fine of ["to: '/eu-recht'", "'/bund/entwuerfe'", '`/api/anliegen/${gp}/${kind}/${inr}`', '`/api/eu-recht/akte/${celex}`', "from '~/components/anliegen/AnliegenPage.vue'", "template: '/laender/[land]/entwuerfe/[id]'"]) {
      expect(breaks('page-address', fine), fine).toBe(false)
    }
    expect(breaks('no-cookie', "setResponseHeader(event, 'Set-Cookie', c)")).toBe(true)
    expect(breaks('no-cookie', "import { AsyncLocalStorage } from 'node:async_hooks'")).toBe(false)
    expect(breaks('nothing-from-private', `join(ROOT, '${'private'}', 'outreach')`)).toBe(true)
    expect(breaks('detail-section-shell', '<SectionHeading id="a-heading" anchor="a">A</SectionHeading>', 'app/components/land/LandLawPage.vue')).toBe(true)
    expect(breaks('detail-section-shell', '<DetailSection id="begutachtung" heading="Die Begutachtung">', 'app/components/land/LandLawPage.vue')).toBe(false)
    expect(breaks('detail-door-card', '<DoorCard :door="door" />', 'app/pages/bund/entwuerfe/[id].vue')).toBe(true)
    // A lead for the review, not a failure: a `dl` drawn as rows, also with a bound class.
    expect(breaks('object-list-as-dl', '<dl class="mt-1 divide-y divide-hairline border-y border-hairline text-sm">', 'app/pages/zahlen.vue')).toBe(true)
    expect(breaks('object-list-as-dl', "<dl :class=\"['divide-y divide-hairline text-sm', !flush && 'border-y']\">", 'app/components/x.vue')).toBe(true)
    expect(breaks('object-list-as-dl', '<dl class="grid grid-cols-[auto_1fr] gap-x-4">', 'app/pages/quellen.vue')).toBe(false)
    expect(rule('object-list-as-dl').enforced).toBe(false)
    // The skeleton draws what the detail pages may not; the list pages keep their width.
    expect(ruleCovers(rule('detail-door-card'), 'app/components/detail/DetailSection.vue')).toBe(false)
    expect(ruleCovers(rule('detail-section-shell'), 'app/components/eu/EuFensterList.vue')).toBe(false)
    expect(ruleCovers(rule('detail-page-width'), 'app/pages/bund/entwuerfe/index.vue')).toBe(false)
    expect(ruleCovers(rule('detail-page-width'), 'app/pages/bund/entwuerfe/[gp]/[inr].vue')).toBe(true)
  })

  it('reads comments as prose', () => {
    const vue = ['<!-- a comment', 'console.log( in prose', '-->', 'console.log(x)'].join('\n')
    expect(findBreaks(rule('no-debug-output'), 'app/x.vue', vue).map((b) => b.line)).toEqual([4])
    const ts = ['/* opens', ' still prose: console.log(', ' */ const a = 1', 'const b = 2 /* inline */ ; console.log(b)'].join('\n')
    expect([...commentLines(ts)]).toEqual([0, 1, 2])
    expect(findBreaks(rule('no-debug-output'), 'app/x.ts', ts).map((b) => b.line)).toEqual([4])
  })
})
