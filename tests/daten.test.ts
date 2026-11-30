import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATEN_BACK_DE, DATEN_PAGES, DATEN_PATH } from '../shared/utils/daten'

const pageFile = (path: string) => new URL(`../app/pages${path}.vue`, import.meta.url)

describe('the pages under „Daten"', () => {
  it('names its list as the back link\'s target', () => {
    expect(DATEN_BACK_DE).toEqual({ to: DATEN_PATH, label: 'Daten' })
  })

  it.each(DATEN_PAGES.map((p) => p.path))('%s carries the back link above its title', (path) => {
    expect(existsSync(pageFile(path))).toBe(true)
    const source = readFileSync(pageFile(path), 'utf8')
    const back = source.indexOf('<BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />')
    expect(back).toBeGreaterThan(-1)
    expect(back).toBeLessThan(source.indexOf('<h1'))
  })
})
