/**
 * The kinds of program the page-view count tells apart (15.12.2026,
 * maintainer), and the providers named within a kind. A closed set: the
 * server writes a day file's `programme` keys only from these lists
 * (`programmArt`, server/utils/zaehlung/bots.ts), so no text of a user agent
 * reaches the file or the page. The German names stand here, apart from the
 * logic, so a second language can replace them.
 *
 * A key is `<art>` or `<art>/<anbieter>`. A provider is named only where the
 * name says something a reader of `/zugriffe` wants to know: which search
 * engines index the drafts, which AI companies collect them, which assistants
 * fetch them on someone's request, which feed services poll the feed.
 */
export const PROGRAMM_ARTEN = [
  'suchmaschine',
  'ki-crawler',
  'ki-abruf',
  'feeddienst',
  'vorschau',
  'seo',
  'messung',
  'skript',
  'ohne-kennung',
  'sonstige',
] as const

export type ProgrammArt = (typeof PROGRAMM_ARTEN)[number]

export const PROGRAMM_ART_DE: Record<ProgrammArt, string> = {
  suchmaschine: 'Suchmaschine',
  'ki-crawler': 'KI-Crawler',
  'ki-abruf': 'KI-Assistent, Abruf für eine Person',
  feeddienst: 'Feeddienst',
  vorschau: 'Linkvorschau in Messengern und sozialen Netzwerken',
  seo: 'Werkzeuge zur Suchmaschinenoptimierung',
  messung: 'Mess- und Prüfdienste',
  skript: 'Skripte und automatisierte Browser',
  'ohne-kennung': 'Ohne Browserangabe',
  sonstige: 'Andere Programme',
}

/** Provider codes to their names, for the kinds that name one. */
export const PROGRAMM_ANBIETER_DE: Record<string, string> = {
  google: 'Google',
  bing: 'Microsoft Bing',
  apple: 'Apple',
  duckduckgo: 'DuckDuckGo',
  yandex: 'Yandex',
  baidu: 'Baidu',
  qwant: 'Qwant',
  seznam: 'Seznam',
  ecosia: 'Ecosia',
  mojeek: 'Mojeek',
  petal: 'Petal (Huawei)',
  yahoo: 'Yahoo',
  // Codes by the bots' name: `server/` carries no AI company's name (house rule `no-model-call-in-server`).
  chatgpt: 'OpenAI',
  claude: 'Anthropic',
  perplexity: 'Perplexity',
  commoncrawl: 'Common Crawl',
  bytedance: 'ByteDance',
  meta: 'Meta',
  amazon: 'Amazon',
  cohere: 'Cohere',
  mistral: 'Mistral AI',
  diffbot: 'Diffbot',
  ai2: 'Ai2',
  you: 'You.com',
  timpi: 'Timpi',
  feedly: 'Feedly',
  inoreader: 'Inoreader',
  newsblur: 'NewsBlur',
  feedbin: 'Feedbin',
  theoldreader: 'The Old Reader',
  bazqux: 'BazQux',
}

/** A day file's key: a kind, or a kind and a provider of `PROGRAMM_ANBIETER_DE`. */
export type ProgrammSchluessel = ProgrammArt | `${ProgrammArt}/${string}`

export function programmSchluessel(art: ProgrammArt, anbieter: string | null): ProgrammSchluessel {
  return anbieter ? `${art}/${anbieter}` : art
}

export function istProgrammAnbieter(s: string): boolean {
  return Object.hasOwn(PROGRAMM_ANBIETER_DE, s)
}

export function istProgrammArt(s: string): s is ProgrammArt {
  return (PROGRAMM_ARTEN as readonly string[]).includes(s)
}

/**
 * A row's name on `/zugriffe`: the kind, and the provider where one is named.
 * A provider this release has no name for is never shown by its code; the
 * summary folds it into its kind (`nachProgramm`).
 */
export function programmNameDe(art: ProgrammArt, anbieter: string | null): string {
  const name = PROGRAMM_ART_DE[art]
  const wer = anbieter === null ? undefined : PROGRAMM_ANBIETER_DE[anbieter]
  return wer ? `${name}: ${wer}` : name
}
