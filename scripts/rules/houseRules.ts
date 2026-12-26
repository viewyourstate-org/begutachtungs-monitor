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
 *   of a branch that break any rule, enforced or not. A rule that is not
 *   enforced is a lead for the review: it has legitimate hits a pattern
 *   cannot tell from wrong ones.
 *
 * Where a rule comes from stands in its `why`: CLAUDE.md or a decision file.
 * A pattern catches only the form of a break, never its substance: green
 * here says nothing about whether a gap is named or a page is true.
 *
 * An exception is a decision, so it is the maintainer's: it names the file
 * and, where it can, the line shape it allows, and it carries its reason.
 *
 * Paths are repository-relative with `/`. `files` and `except` hold path
 * prefixes ("app/") or exact files: no glob engine, so the test runs on the
 * Node CI uses without a dependency. Plain erasable TypeScript only, because
 * scope.mjs imports this file with Node's type stripping.
 */

export interface RuleException {
  /** A path prefix or an exact file. */
  readonly path: string
  /** Only lines that match this are excepted; without it, the whole file. */
  readonly line?: RegExp
  /** Why this hit is right. An exception without a reason is a hole. */
  readonly why: string
}

export interface HouseRule {
  readonly id: string
  readonly pattern: RegExp
  /** Path prefixes or exact files the rule covers. */
  readonly files: readonly string[]
  readonly except?: readonly RuleException[]
  /** Skip comments, where the pattern would be prose. */
  readonly codeOnly?: boolean
  /** Fail the test. Otherwise a lead for the branch review only. */
  readonly enforced: boolean
  readonly why: string
}

const SOURCE = ['app/', 'server/', 'shared/'] as const

/** Any e-mail address. Official ones are excepted by file, each with its reason. */
const EMAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i

/** A Land's address for Stellungnahmen, published by the Land for this use. */
const filingAddress = (path: string): RuleException => ({
  path,
  line: /_FILING_(EMAIL|FALLBACK) = '/,
  why: 'The Land\'s published address for Stellungnahmen, a functional mailbox shown at its drafts.',
})

/**
 * The detail pages and the components that draw their chapters
 * (`docs/decisions/ui.md`, „The detail pages"). Their frame, chapters and
 * doors come from the skeleton in `app/components/detail/` (05.12.2026), so
 * these files draw none of it themselves. The list pages under the same
 * folders (`bund/entwuerfe/index.vue`, the EU lists) keep their own.
 */
const DETAIL_FILES = [
  'app/pages/bund/entwuerfe/[gp]/',
  'app/pages/bund/entwuerfe/[id].vue',
  'app/pages/bund/[kind]/',
  'app/pages/bund/gesetze/',
  'app/pages/eu/[kind]/',
  'app/pages/eu/vorschlaege/',
  'app/pages/eu/buergerinitiativen/',
  'app/pages/eu/initiativen/',
  'app/components/draft/',
  'app/components/land/',
  'app/components/anliegen/',
  'app/components/eu/EuStationSection.vue',
] as const

export const HOUSE_RULES: readonly HouseRule[] = [
  // --- Enforced: a hit fails `pnpm check:rules` ------------------------------
  {
    id: 'detail-section-shell',
    pattern: /\bpage-section\b|<SectionHeading\b|\bsection-heading\b/,
    files: DETAIL_FILES,
    codeOnly: true,
    enforced: true,
    why: 'A chapter of a detail page is a DetailSection, which draws the shell and the door once more at its end; a hand-written <section> drifts and forgets the door (docs/decisions/ui.md, „The detail pages").',
  },
  {
    id: 'detail-door-card',
    pattern: /<(?:Draft)?DoorCard\b|<DoorButton\b|<StatementFormDoors\b|<DoorActions\b/,
    files: DETAIL_FILES,
    codeOnly: true,
    enforced: true,
    why: 'A detail page passes its doors as data (PageDoor); DetailPage and DetailSection draw both cards, so the second one cannot be forgotten (docs/decisions/ui.md, „The door stands twice").',
  },
  {
    id: 'detail-page-width',
    pattern: /\bmax-w-(?:[2-7]xl|prose|screen)/,
    files: DETAIL_FILES,
    codeOnly: true,
    enforced: true,
    why: 'Every detail page is the reading column of DetailPage (max-w-3xl, maintainer 05.12.2026); text inside it runs the column\'s full width (docs/decisions/ui.md, „Text runs the full width").',
  },
  {
    id: 'no-v-html',
    pattern: /\bv-html\b/,
    files: ['app/'],
    codeOnly: true,
    enforced: true,
    why: 'No v-html for upstream content; the server reduces it to plain text (CLAUDE.md, gotchas).',
  },
  {
    id: 'link-nav-apparatus',
    // The boxes of apparatus whose links stay regular (maintainer,
    // 11.12.2026: the Maßstab fold „feels a bit heavy").
    pattern: /\blink-nav\b/,
    files: [
      'app/components/data/YardstickFrame.vue',
      // The line of ways on at the foot of an opened row, on /vision and
      // /rechtslage alike (11.12.2026).
      'app/components/ui/LinkRow.vue',
    ],
    codeOnly: true,
    enforced: true,
    why: 'A link inside a box of apparatus stays link-quiet, so the box\'s own content leads (docs/decisions/ui.md, „The weight is for the page\'s level").',
  },
  {
    id: 'link-nav-weight',
    // The weight beside `link-quiet` in one class list, either order: the
    // hand-written pair `link-nav` replaced (11.12.2026), after two links
    // on the homepage had missed the weight.
    pattern: /class="[^"]*(?:\blink-quiet\b[^"]*\bfont-(?:medium|semibold)\b|\bfont-(?:medium|semibold)\b[^"]*\blink-quiet\b)/,
    files: ['app/'],
    codeOnly: true,
    enforced: true,
    why: 'A link that takes the reader somewhere is `link-nav`, not `link-quiet` with a weight written beside it (docs/decisions/ui.md, „A link that takes the reader somewhere is medium weight").',
  },
  {
    id: 'shared-import-alias',
    // `from '…'`, `import('…')` and a bare `import '…'`, with or without a
    // path after `shared`.
    pattern: /(?:\bfrom|\bimport)\s*\(?\s*['"](?:\.\.\/)+shared(?:\/|['"])/,
    files: ['app/'],
    codeOnly: true,
    enforced: true,
    why: 'In app/, import shared/ as #shared/…; a relative path passes dev, tests and typecheck and breaks `pnpm build` (CLAUDE.md, gotchas).',
  },
  {
    id: 'no-host-name',
    pattern: /gesetzgebungsmonitor\.at|begutachtungs-monitor\.at|viewyourstate\.org/,
    files: SOURCE,
    except: [
      { path: 'server/utils/feeds.ts', line: /^export const FEED_UID_DOMAIN = /, why: 'Frozen on purpose: the feeds\' UIDs must survive a domain move, or every subscriber gets each event twice.' },
      { path: 'server/utils/upstream/fetch.ts', line: /^export const USER_AGENT = /, why: 'The user agent, one identity toward the upstream sources (decided 22.09.2026).' },
      { path: 'shared/data/site-changes.json', line: /^\s*"text": "Aus dem Begutachtungs-Monitor wurde der Gesetzgebungsmonitor, /, why: 'The change entry about the move itself: a dated text about this site, where the address is the news (25.12.2026).' },
    ],
    enforced: true,
    why: 'The address comes from runtimeConfig.public.siteUrl; no code writes a host name (CLAUDE.md, „Name").',
  },
  {
    id: 'page-address',
    // A former address of a page of one thing, or a present one put together by hand.
    pattern: /(?<![\w.\]>-])\/(?:(?:entwuerfe|anliegen|bundesrecht)\/|eu-recht\/(?:richtlinie|verordnung|beschluss|rahmenbeschluss|vorschlag|initiative|buergerinitiative|wege|\$\{)|(?:bund|eu)\/[a-z]+\/\$\{)/,
    files: SOURCE,
    codeOnly: true,
    enforced: true,
    why: 'A page of one draft, law, Anliegen or EU act is linked through its helper (draftPath, itemPath, landDraftPath, anliegenPath, euActPath, …), and only shared/utils/pagePaths.ts knows the address. A former one works from outside, by a 301 of the server; a click on it inside the site is a 404 (docs/decisions/foundations.md, „An address that goes away keeps working, for good").',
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
    pattern: EMAIL,
    files: SOURCE,
    except: [
      filingAddress('server/utils/laender/burgenland.ts'),
      filingAddress('server/utils/laender/kaernten.ts'),
      filingAddress('server/utils/laender/niederoesterreich.ts'),
      filingAddress('server/utils/laender/salzburg.ts'),
      filingAddress('server/utils/laender/sources.ts'),
      { path: 'app/pages/datenschutz.vue', line: /dsb@dsb\.gv\.at/, why: 'The data protection authority\'s address, which the page has to name for a complaint.' },
      { path: 'shared/utils/safeExternalUrl.ts', line: /evil\.example/, why: 'An attack URL with credentials in it, the example the guard refuses.' },
    ],
    enforced: true,
    why: 'No e-mail addresses in the repository (CLAUDE.md, „Private information is never committed").',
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
    // No word boundary at the end: compounds („Paragrafenbezeichnung") count.
    // RIS's query parameter (`Paragraf=`) is its spelling, not ours.
    pattern: /Paragraf(?!=)/,
    files: ['app/', 'shared/'],
    codeOnly: true,
    except: [
      { path: 'shared/utils/rechtslage.ts', line: /ris\('[^']*', '[^']*', 'Paragraf'|'Artikel' \| 'Paragraf'/, why: 'RIS\'s own name for the unit, an argument of its document address.' },
    ],
    enforced: true,
    why: '„Paragraph" in our own German text; quoted official text, the regexes that match it and API parameters keep theirs (CLAUDE.md, „Words").',
  },
  {
    id: 'word-ministerium',
    pattern: /\bRessorts?\b/,
    files: ['app/', 'shared/'],
    codeOnly: true,
    except: [
      { path: 'app/utils/statementQuote.ts', line: /^'Ihre Stellungnahme wird /, why: 'Parliament\'s own sentence, quoted.' },
    ],
    enforced: true,
    why: '„Ministerium", never „Ressort", in our own German text; quoted sources and English comments keep it (CLAUDE.md, „Words"; docs/decisions/ui.md).',
  },
  {
    id: 'word-anweisung',
    // Compounds count: „Novellierungsanordnung" stays out of reader copy.
    pattern: /[Aa]nordnung/,
    files: ['app/', 'shared/'],
    codeOnly: true,
    enforced: true,
    why: '„Anweisung", never „Anordnung", in what a reader sees (CLAUDE.md, „Words"; docs/decisions/ui.md).',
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
    id: 'no-cookie',
    // Browser storage too: /datenschutz says the site sets no cookie and
    // keeps nothing in the browser but the reader's own „Gelesen" marks.
    // Until 10.12.2026 the one exception was
    // `quellen`, the homepage's choice of Länder, which went with its chips.
    // Since 19.12.2026 the one exception is the „Gelesen" marks at the §§
    // of a comparison (maintainer's decision), in exactly one file.
    pattern: /useCookie\s*[<(]|setCookie\s*\(|document\.cookie|['"]set-cookie['"]|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b/i,
    files: SOURCE,
    codeOnly: true,
    except: [
      {
        path: 'app/utils/readMarks.ts',
        why: 'The „Gelesen" marks a reader sets at a § themselves, kept only in their own browser and never sent; strictly necessary for the function the reader asked for (maintainer, 19.12.2026).',
      },
    ],
    enforced: true,
    why: 'The site sets no cookie and keeps nothing in the browser but the reader\'s own „Gelesen" marks; anything changes /datenschutz (CLAUDE.md, „Legal").',
  },
  {
    id: 'nothing-from-private',
    pattern: /(^|[\s'"`(])private\/|['"]private['"]\s*,/,
    files: [...SOURCE, 'tests/', 'scripts/'],
    codeOnly: true,
    except: [{ path: 'scripts/rules/houseRules.ts', line: /^why: /, why: 'The rules\' reasons name the folder.' }],
    enforced: true,
    why: 'Nothing from private/ in public files (CLAUDE.md, „Private information is never committed").',
  },

  // --- Leads for the review: legitimate hits exist ---------------------------
  {
    id: 'legislative-period',
    pattern: /\b(XXVIII|XXVII)\b|\bgp\s*[:=]\s*['"]?2[78]\b/i,
    files: SOURCE,
    codeOnly: true,
    enforced: false,
    why: 'The current period is never hardcoded without a fallback; a table of measured data keyed by period is fine.',
  },
  {
    id: 'gap-wording',
    pattern: /derzeit nicht|nicht verfügbar|[Gg]erade nicht lesbar/,
    files: SOURCE,
    codeOnly: true,
    enforced: false,
    why: 'A gap says „gerade nicht abrufbar" or „nicht lesbar", never „derzeit" or „verfügbar" (docs/decisions/ui.md). A message no reader sees may differ.',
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
    id: 'object-list-as-dl',
    // The shape both hand-built lists of 06.12.2026 had. Not enforced: five
    // `dl`s of facts about one object are drawn the same way.
    pattern: /<dl\b[^>]*\bdivide-y\b/,
    files: ['app/'],
    codeOnly: true,
    enforced: false,
    why: 'A list of drafts, Vorlagen or laws is EntryItem rows in an EntryList, never a `dl` drawn as rows; a `dl` of facts about one object is fine (docs/decisions/ui.md, „The rows behind a figure are the list\'s rows").',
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
    // Not XXX: it is a period's numeral here („XXX. Landtag").
    pattern: /\b(TODO|FIXME|HACK)\b/,
    files: [...SOURCE, 'scripts/'],
    except: [{ path: 'scripts/rules/houseRules.ts', line: /pattern: /, why: 'The rule\'s own pattern.' }],
    enforced: false,
    why: 'A loose end: finish it or name it in the report.',
  },
  {
    id: 'email-elsewhere',
    pattern: EMAIL,
    files: ['scripts/', 'tests/', 'docs/'],
    enforced: false,
    why: 'No personal e-mail addresses; a made-up one (example.org) in a test or bench is fine.',
  },
  {
    id: 'label-description-length',
    pattern: /(--description|\s-d)[ =]("[^"]{101,}"|'[^']{101,}')/,
    files: ['.github/workflows/'],
    enforced: true,
    why: 'GitHub refuses a label description over 100 characters, and the step that creates the label fails the run (docs/decisions/foundations.md, „An alarm\'s decision is code with tests; the workflow only calls `gh`").',
  },
]

/** The file kinds the rules read; images, PDFs and the like are skipped. */
export const SCANNED_EXTENSIONS = ['.ts', '.mts', '.mjs', '.js', '.vue', '.css', '.md', '.sh', '.json', '.yml', '.yaml'] as const

/** Whether the rules read this kind of file at all. */
export const isScanned = (path: string): boolean => SCANNED_EXTENSIONS.some((ext) => path.endsWith(ext))

/** Whether `path` lies under one of the prefixes or is one of the files. */
export const pathMatches = (prefixes: readonly string[], path: string): boolean =>
  prefixes.some((p) => path === p || (p.endsWith('/') && path.startsWith(p)))

/** Whether `rule` reads the file at `path`; an exception without a line shape takes the whole file out. */
export function ruleCovers(rule: HouseRule, path: string): boolean {
  const wholeFile = (rule.except ?? []).filter((e) => !e.line).map((e) => e.path)
  return isScanned(path) && pathMatches(rule.files, path) && !pathMatches(wholeFile, path)
}

const LINE_COMMENT = /^\s*(\/\/|\*|#)/
const BLOCKS = [
  { open: '/*', close: '*/' },
  { open: '<!--', close: '-->' },
] as const

/**
 * The 0-based indexes of the lines that are comment, so a rule about code
 * does not read prose. A line counts when it starts inside a block comment,
 * opens one, or starts with `//`, `*` or `#`. Comment markers inside strings
 * are not told apart; a line that closes a comment and goes on with code
 * still counts as comment. Both err towards fewer hits.
 */
export function commentLines(text: string): Set<number> {
  const out = new Set<number>()
  let inside: (typeof BLOCKS)[number] | null = null
  text.split('\n').forEach((line, i) => {
    const trimmed = line.trimStart()
    if (inside || LINE_COMMENT.test(line) || BLOCKS.some((b) => trimmed.startsWith(b.open))) out.add(i)
    let rest = line
    for (;;) {
      if (inside) {
        const end = rest.indexOf(inside.close)
        if (end < 0) break
        rest = rest.slice(end + inside.close.length)
        inside = null
      } else {
        const next = BLOCKS.map((b) => ({ b, at: rest.indexOf(b.open) }))
          .filter((x) => x.at >= 0)
          .sort((x, y) => x.at - y.at)[0]
        if (!next) break
        rest = rest.slice(next.at + next.b.open.length)
        inside = next.b
      }
    }
  })
  return out
}

export interface RuleBreak {
  /** 1-based. */
  readonly line: number
  readonly text: string
}

/** Every line of a file that breaks `rule`; the caller has checked `ruleCovers`. */
export function findBreaks(rule: HouseRule, path: string, text: string): RuleBreak[] {
  const excepted = (rule.except ?? []).filter((e) => e.line && pathMatches([e.path], path))
  const comments = rule.codeOnly ? commentLines(text) : new Set<number>()
  const out: RuleBreak[] = []
  text.split('\n').forEach((line, i) => {
    if (comments.has(i) || !rule.pattern.test(line)) return
    if (excepted.some((e) => e.line!.test(line.trim()))) return
    out.push({ line: i + 1, text: line.trim() })
  })
  return out
}
