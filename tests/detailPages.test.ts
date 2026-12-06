import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PageDoor } from '../app/utils/pageDoors'
import { compactHeadingOf, doorActionsIn, doorGroupActions, doorSections, doorStationsShown, doorsIn } from '../app/utils/pageDoors'

/**
 * Every detail page stands on one skeleton (05.12.2026,
 * `app/components/detail/`, `docs/decisions/ui.md` „The detail pages").
 *
 * A source scan in the shape of `templateImports.test.ts`: a page with a
 * dynamic segment in its route is the page of one thing (a draft, a law, a
 * Vorlage, an Anliegen, an EU act), and it renders `DetailPage` itself or
 * through a component that does (the nine Länder's pages through
 * `LandDraftPage` and `LandLawPage`). A new country's or a new kind's page
 * fails here until it does, and with it the door at the end of its section
 * follows from its data. What the pages may not draw themselves (a section's
 * shell, a door card, a width) is held by `scripts/rules/houseRules.ts`
 * (`detail-*`).
 */

const ROOT = join(import.meta.dirname, '..')
const PAGES = join(ROOT, 'app/pages')

const detailRoutes = (): string[] =>
  readdirSync(PAGES, { encoding: 'utf8', recursive: true })
    .filter((f) => f.endsWith('.vue') && f.includes('['))
    .map((f) => f.split('\\').join('/'))
    .sort()

/** Components a thin route renders that stand on the skeleton themselves. */
const SKELETON_COMPONENTS = ['LandDraftPage', 'LandLawPage'] as const

const read = (path: string) => readFileSync(path, 'utf8')

describe('the detail pages', () => {
  it('are found', () => {
    // Guard against an empty walk: the four families are there.
    const routes = detailRoutes()
    expect(routes).toContain('entwuerfe/[gp]/[inr].vue')
    expect(routes).toContain('anliegen/[gp]/[kind]/[nr].vue')
    expect(routes).toContain('eu-recht/initiative/[id].vue')
    expect(routes.filter((r) => /^entwuerfe\/[a-z]+\/\[id\]\.vue$/.test(r)).length).toBe(9)
  })

  it('each render DetailPage, directly or through a skeleton component', () => {
    const missing = detailRoutes().filter((route) => {
      const text = read(join(PAGES, route))
      return !text.includes('<DetailPage') && !SKELETON_COMPONENTS.some((c) => text.includes(`<${c}`))
    })
    expect(missing).toEqual([])
  })

  it('the skeleton components render DetailPage themselves', () => {
    for (const c of SKELETON_COMPONENTS) {
      expect(read(join(ROOT, 'app/components/land', `${c}.vue`)), c).toContain('<DetailPage')
    }
  })
})

const door = (over: Partial<PageDoor> = {}): PageDoor => ({
  id: 'begutachtung',
  section: 'begutachtung',
  frist: true,
  deadline: '2026-12-14',
  actions: [{ kind: 'forms', itemUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/ME/1' }],
  ...over,
})

describe('the doors as page data', () => {
  it('repeat in their own section, and nowhere else', () => {
    const d = door()
    expect(doorActionsIn(d, 'begutachtung')).toEqual(d.actions)
    expect(doorActionsIn(d, 'entwurf')).toEqual([])
  })

  it('send an action to its own section where it names one (an Anliegen\'s Unterstützen)', () => {
    const d = door({
      id: 'anliegen',
      section: 'stellungnahmen',
      frist: false,
      actions: [
        { kind: 'link', href: 'https://example.org/u', label: 'Unterstützen', section: 'eingebracht', group: 'support' },
        { kind: 'link', href: 'https://example.org/s', label: 'Stellung nehmen', group: 'statement' },
      ],
    })
    expect(doorActionsIn(d, 'eingebracht').map((a) => a.kind === 'link' && a.label)).toEqual(['Unterstützen'])
    expect(doorActionsIn(d, 'stellungnahmen').map((a) => a.kind === 'link' && a.label)).toEqual(['Stellung nehmen'])
    expect(doorSections([d])).toEqual(['eingebracht', 'stellungnahmen'])
    expect(doorGroupActions(d, 'support')).toHaveLength(1)
    // Each short card says what its own buttons do.
    const grouped = { ...d, groups: [{ key: 'support', heading: 'Unterstützung möglich' }, { key: 'statement', heading: 'Stellungnahme möglich' }] }
    expect(compactHeadingOf(grouped, doorActionsIn(grouped, 'eingebracht'))).toBe('Unterstützung möglich')
    expect(compactHeadingOf(grouped, doorActionsIn(grouped, 'stellungnahmen'))).toBe('Stellungnahme möglich')
    expect(compactHeadingOf(grouped, grouped.actions)).toBeNull()
  })

  it('leave out an action that is no action at the section\'s end, and a short card without buttons', () => {
    const d = door({ actions: [{ kind: 'link', href: 'https://www.ris.bka.gv.at/x', label: 'RIS-Eintrag öffnen', repeat: false }] })
    expect(doorsIn([d], 'begutachtung')).toEqual([])
    expect(doorSections([d])).toEqual([])
  })

  it('stand at the top only where no section holds their window (an EU station that does not render)', () => {
    const d = door({ section: null })
    expect(doorsIn([d], 'begutachtung')).toEqual([])
    expect(doorSections([d])).toEqual([])
  })

  it('stack in order, and name their windows only where two cards stand', () => {
    const a = door()
    const b = door({ id: 'vorlage', section: 'begutachtung', frist: false, heading: 'Stellungnahme zur Regierungsvorlage möglich' })
    expect(doorsIn([a, b], 'begutachtung').map((x) => x.door.id)).toEqual(['begutachtung', 'vorlage'])
    expect(doorStationsShown([a])).toBe(false)
    expect(doorStationsShown([a, b])).toBe(true)
  })
})
