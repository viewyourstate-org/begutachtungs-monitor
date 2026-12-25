import { describe, expect, it } from 'vitest'
import { renderedTitle } from '../scripts/lib/renderedTitle'

/**
 * The SSR smoke test reads a page's `<title>` and looks for the title the
 * page sets (09.12.2026). The renderer writes character references; two of
 * the hand-copied markers the test used before carried them.
 */
describe('renderedTitle', () => {
  it('reads the text of the title', () => {
    const body = '<head><meta charset="utf-8"><title>Impressum · Gesetzgebungsmonitor</title></head>'
    expect(renderedTitle(body)).toBe('Impressum · Gesetzgebungsmonitor')
  })

  it('resolves the references the renderer writes', () => {
    expect(renderedTitle('<title>Quellen &amp; Lizenzen · Gesetzgebungsmonitor</title>')).toBe('Quellen & Lizenzen · Gesetzgebungsmonitor')
    expect(renderedTitle('<title>So funktioniert&#x27;s</title>')).toBe("So funktioniert's")
    expect(renderedTitle('<title>&quot;A&quot; &lt;b&gt; &#39;c&#39;</title>')).toBe('"A" <b> \'c\'')
  })

  it('resolves &amp; last, so an escaped reference stays a reference', () => {
    expect(renderedTitle('<title>&amp;lt;</title>')).toBe('&lt;')
  })

  it('reads the first title only, the page’s own and not one in an SVG', () => {
    expect(renderedTitle('<title>Seite</title><svg><title>Icon</title></svg>')).toBe('Seite')
  })

  it('is null without a title', () => {
    expect(renderedTitle('<head></head>')).toBeNull()
  })
})
