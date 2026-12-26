import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A `mailto:` link shows the address it opens, never „E-Mail" or a label
 * (maintainer). What the mail should hold is said on the page; the address is
 * configuration (`useContact`), and the server sends no mail.
 *
 * What such a link does is up to the reader's machine: without a mail
 * program behind it a click does nothing and says nothing. Written out, the
 * address still works by hand. As a rule in the docs alone it was written
 * past three times.
 *
 * A source scan over whole templates, not a house rule: those read line by
 * line, and most of these links run over several.
 */

const APP = join(import.meta.dirname, '..', 'app')

/** Every `<a>` whose address is a mail address, with the words between its tags. */
function mailLinksOf(source: string): { href: string; words: string }[] {
  return [...source.matchAll(/<a\b[^>]*?\bhref="([^"]*(?:mailto|reportHref)[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map((m) => ({ href: m[1]!, words: m[2]!.trim() }))
}

/** The words are the address: the one variable that holds it, or the same one spelled out. */
function showsAddress(link: { href: string; words: string }): boolean {
  return /^\{\{\s*(?:[\w.]+\.)?(?:email|address)\s*\}\}$/.test(link.words) || link.href === `mailto:${link.words}`
}

const links = readdirSync(APP, { encoding: 'utf8', recursive: true })
  .filter((f) => f.endsWith('.vue'))
  .flatMap((file) => mailLinksOf(readFileSync(join(APP, file), 'utf8')).map((link) => ({ file, ...link })))

describe('mail links', () => {
  it('finds them, those over several lines too', () => {
    expect(links.length).toBeGreaterThan(10)
    expect(links.map((l) => l.file)).toContain(join('pages', 'impressum.vue'))
  })

  it('show the address they open', () => {
    expect(links.filter((l) => !showsAddress(l)).map((l) => `${l.file}: „${l.words}“`)).toEqual([])
  })

  it('catches a link that hides it', () => {
    const [hidden] = mailLinksOf('<a\n  :href="contact.mailto"\n  class="link-inline"\n>E-Mail</a>')
    expect(showsAddress(hidden!)).toBe(false)
    const [label] = mailLinksOf('<a :href="mailtoOf(email, m.betreff)" class="link-nav">{{ m.label }}</a>')
    expect(showsAddress(label!)).toBe(false)
  })
})
