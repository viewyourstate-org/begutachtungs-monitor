/**
 * The text of a rendered page's `<title>`, for the nightly SSR smoke test
 * (`scripts/ci/ssrSmoke.ts`, 09.12.2026). The test compares it with the
 * title the page sets, so the character references the renderer writes
 * (`&amp;`, `&#x27;`) are resolved first: two of the past markers carried
 * them, „Quellen &amp; Lizenzen" and „So funktioniert&#x27;s". Null when
 * the page has no `<title>`.
 */
export function renderedTitle(body: string): string | null {
  const raw = /<title>([\s\S]*?)<\/title>/.exec(body)?.[1]
  if (raw === undefined) return null
  return raw
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}
