/**
 * The house rules a line of source can be held against by pattern.
 *
 * One list, two readers:
 * - `tests/houseRules.test.ts` (`pnpm check:rules`, and with it `pnpm test`,
 *   the pre-push hook and CI) fails on every line that breaks an `enforced`
 *   rule anywhere in the files the rule covers. Each enforced rule was
 *   clean on the day it was made enforced, apart from the exceptions it
 *   lists, so a hit is new.
 * - `.claude/skills/branch-review/scripts/scope.mjs` shows the added lines
 *   of a branch that match any rule, enforced or not. A rule that is not
 *   enforced is a lead for the review: it has legitimate hits a pattern
 *   cannot tell from wrong ones.
 *
 * The rules themselves stand in CLAUDE.md and docs/decisions/; `why` points
 * there. A pattern catches only the form of a break, never its substance:
 * green here says nothing about whether a gap is named or a page is true.
 *
 * Paths are repository-relative with `/`. `files` and `except` hold path
 * prefixes ("app/") or exact files: no glob engine, so the test runs on the
 * Node CI uses without a dependency. Plain erasable TypeScript only, because
 * scope.mjs imports this file with Node's type stripping.
 */

export interface RuleException {
  /** A path prefix or an exact file. */
  readonly path: string
  /** Why this hit is right. An exception without a reason is a hole. */
  readonly why: string
}

export interface HouseRule {
  readonly id: string
  readonly pattern: RegExp
  /** Path prefixes or exact files the rule covers. */
  readonly files: readonly string[]
  readonly except?: readonly RuleException[]
  /** Skip comment lines, where the pattern would be prose. */
  readonly codeOnly?: boolean
  /** Fail the test. Otherwise a lead for the branch review only. */
  readonly enforced: boolean
  readonly why: string
}

const SOURCE = ['app/', 'server/', 'shared/'] as const

export const HOUSE_RULES: readonly HouseRule[] = [
  // --- Enforced: a hit fails `pnpm check:rules` ------------------------------
  {
    id: 'no-v-html',
    pattern: /\bv-html\b/,
    files: ['app/'],
    codeOnly: true,
    enforced: true,
    why: 'No v-html for upstream content; the server reduces it to plain text (CLAUDE.md, gotchas).',
  },
  {
    id: 'shared-import-alias',
    pattern: /from\s+['"](\.\.\/)+shared\//,
    files: ['app/'],
    codeOnly: true,
    enforced: true,
    why: 'In app/, import shared/ as #shared/…; a relative path passes dev, tests and typecheck and breaks `pnpm build`.',
  },
  {
    id: 'no-host-name',
    pattern: /begutachtungs-monitor\.at|viewyourstate\.org/,
    files: SOURCE,
    except: [
      { path: 'server/utils/feeds.ts', why: 'FEED_UID_DOMAIN is frozen on purpose: the feeds\' UIDs must survive a domain move, or every subscriber gets each event twice.' },
      { path: 'server/utils/upstream/fetch.ts', why: 'The user agent, one identity toward the upstream sources (decided 22.09.2026).' },
      { path: 'server/utils/zaehlung/herkunft.ts', why: 'Tells our own pages from referring hosts in the page-view count. Open: the new host has to join SAME_SITE when the site moves.' },
    ],
    enforced: true,
    why: 'The address comes from runtimeConfig.public.siteUrl; no code writes a host name (CLAUDE.md, „Name").',
  },
  {
    id: 'no-third-party-runtime',
    pattern: /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs|googletagmanager|google-analytics|plausible\.io|matomo/i,
    files: [...SOURCE, 'nuxt.config.ts'],
    enforced: true,
    why: 'No web fonts, CDN or analytics service at runtime (CLAUDE.md, „Legal").',
  },
  {
    id: 'no-email-address',
    // Official addresses of public bodies (.gv.at) are published for exactly
    // this use, a Land's filing address or the data protection authority.
    pattern: /[\w.%+-]+@(?![\w-]+(?:\.[\w-]+)*\.gv\.at\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i,
    files: SOURCE,
    except: [
      { path: 'shared/utils/safeExternalUrl.ts', why: 'An attack URL with credentials in it, as the example the guard refuses.' },
    ],
    enforced: true,
    why: 'No e-mail addresses in the repository, apart from public bodies\' official ones (CLAUDE.md, „Private information").',
  },
  {
    id: 'no-debug-output',
    pattern: /console\.(log|debug)\(|\bdebugger\b/,
    files: SOURCE,
    codeOnly: true,
    enforced: true,
    why: 'Debug output left in; the server logs through console.warn/error on purpose.',
  },
  {
    id: 'word-paragraph',
    // RIS's own spelling passes in its two shapes: the query parameter
    // (`Paragraf=9`) and the bare unit literal (`'Paragraf'`).
    pattern: /(?<!['"])\bParagraf(?:en|s)?\b(?!=)|\bParagraf(?:en|s)?\b(?!['"=])/,
    files: ['app/', 'shared/'],
    enforced: true,
    why: '„Paragraph" in our own German text; quoted official text, its regexes and RIS\'s `Paragraf=` keep theirs (CLAUDE.md, „Words").',
  },
  {
    id: 'word-anweisung',
    pattern: /\bAnordnung(en)?\b/,
    files: ['app/', 'shared/'],
    enforced: true,
    why: '„Anweisung", never „Anordnung" (CLAUDE.md, „Words").',
  },
  {
    id: 'no-ts-ignore',
    pattern: /@ts-ignore/,
    files: SOURCE,
    enforced: true,
    why: 'Use @ts-expect-error with its reason beside it: it fails once the error is gone.',
  },
  {
    id: 'no-model-call-in-server',
    pattern: /anthropic|openai|ollama/i,
    files: ['server/'],
    enforced: true,
    why: 'No model call while a request is served (CLAUDE.md, gotchas).',
  },
  {
    id: 'one-cookie',
    pattern: /useCookie\s*[<(]|setCookie\s*\(|document\.cookie/,
    files: ['app/', 'server/'],
    codeOnly: true,
    except: [
      { path: 'app/composables/useSourceChoice.ts', why: 'The one cookie, `quellen`, named on /datenschutz.' },
    ],
    enforced: true,
    why: 'The one cookie is `quellen`; another one changes /datenschutz (CLAUDE.md, „Legal").',
  },
  {
    id: 'nothing-from-private',
    pattern: /(^|[\s'"`(])private\//,
    files: [...SOURCE, 'tests/'],
    enforced: true,
    why: 'Nothing from private/ in public files (CLAUDE.md, „Private information").',
  },

  // --- Leads for the review: legitimate hits exist ---------------------------
  {
    // Not enforced: the English comments use „Ressort" as the domain term,
    // and Parliament's quoted sentences carry it (statementQuote.ts).
    id: 'word-ministerium',
    pattern: /\bRessorts?\b/,
    files: SOURCE,
    enforced: false,
    why: '„Ministerium", never „Ressort", in our own German text (CLAUDE.md, „Words").',
  },
  {
    id: 'legislative-period',
    pattern: /\b(XXVIII|XXVII)\b|\bgp\s*[:=]\s*['"]?2[78]\b/i,
    files: SOURCE,
    codeOnly: true,
    enforced: false,
    why: 'The current period is never hardcoded without a fallback; a table of measured data keyed by period is fine.',
  },
  {
    id: 'gap-lead-word-by-hand',
    pattern: /Nicht veröffentlicht|Gerade nicht abrufbar|Nicht lesbar|Nicht im Monitor/,
    files: SOURCE,
    except: [{ path: 'shared/utils/gaps.ts', why: 'The lead words\' home.' }],
    enforced: false,
    why: 'A gap sentence is written through shared/utils/gaps.ts and rendered with GapNote; the exceptions are in docs/decisions/ui.md.',
  },
  {
    id: 'use-fetch-placeholder',
    pattern: /enabled:\s*false/,
    files: ['app/'],
    codeOnly: true,
    enforced: false,
    why: 'A shared useFetch key keeps the options of its first registration (CLAUDE.md, gotchas).',
  },
  {
    id: 'type-escape',
    pattern: /\bas any\b|:\s*any\b|@ts-expect-error|eslint-disable/,
    files: SOURCE,
    codeOnly: true,
    enforced: false,
    why: 'A type or lint escape needs its reason beside it.',
  },
  {
    id: 'loose-end',
    pattern: /\b(TODO|FIXME|XXX|HACK)\b/,
    files: [...SOURCE, 'scripts/'],
    enforced: false,
    why: 'A loose end: finish it or name it in the report.',
  },
  {
    id: 'email-elsewhere',
    pattern: /[\w.%+-]+@(?![\w-]+(?:\.[\w-]+)*\.gv\.at\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i,
    files: ['scripts/', 'tests/', 'docs/', '.claude/'],
    enforced: false,
    why: 'No personal e-mail addresses; a made-up one in a test or bench is fine.',
  },
]

const COMMENT_LINE = /^\s*(\/\/|\/\*|\*|<!--|#)/

const covers = (prefixes: readonly string[], path: string) =>
  prefixes.some((p) => path === p || (p.endsWith('/') && path.startsWith(p)))

/** Whether `rule` covers the file at `path`, exceptions taken into account. */
export function ruleCovers(rule: HouseRule, path: string): boolean {
  return covers(rule.files, path) && !covers((rule.except ?? []).map((e) => e.path), path)
}

/** Whether the line breaks the rule; the file is assumed covered. */
export function lineBreaks(rule: HouseRule, line: string): boolean {
  if (rule.codeOnly && COMMENT_LINE.test(line)) return false
  return rule.pattern.test(line)
}

/** The file kinds the rules read; everything else (images, PDFs, JSON data) is skipped. */
export const SCANNED_EXTENSIONS = ['.ts', '.mts', '.mjs', '.js', '.vue', '.css', '.md', '.sh'] as const
