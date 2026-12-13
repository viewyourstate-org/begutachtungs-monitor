/**
 * The method text of a Land's Textgegenüberstellung says whose text it is
 * (13.12.2026): in Kärnten only the old one is the Land's, the new wording
 * the monitor's; every other Land prints both, and keeps „Der Text ist vom
 * Land". Read at the source: the repo mounts no components.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(new URL(`../app/components/${path}`, import.meta.url), 'utf8')

describe('MethodLandGegenueberstellung', () => {
  const method = source('method/MethodLandGegenueberstellung.vue')
  const block = (cond: string) => method.slice(method.indexOf(cond), method.indexOf('</div>', method.indexOf(cond)))

  it('says „Der alte Text ist vom Land" in Kärnten only, and how the new wording comes about', () => {
    const ktn = block(`<div v-if="land === 'ktn'">`)
    expect(ktn).toContain('<dt>Der alte Text ist vom Land</dt>')
    expect(ktn).toContain('„Was ändert der Entwurf?“ liest die Textgegenüberstellung des Landes; in Kärnten setzt der Monitor den neuen Wortlaut aus ihren Anweisungen zusammen (siehe unten).')
    const other = block('<div v-else>')
    expect(other).toContain('<dt>Der Text ist vom Land</dt>')
    expect(other).not.toContain('Kärnten')
  })

  it('is told the Land by the section that shows it', () => {
    expect(source('land/LandLawDiffSection.vue')).toContain('<MethodLandGegenueberstellung :land="land" />')
  })
})
