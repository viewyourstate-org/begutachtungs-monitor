import { describe, expect, it } from 'vitest'
import type { DescriptionBlock } from '../shared/types'
import { draftSearchDescriptionDe } from '../app/utils/draftSeo'

/**
 * A Ministerialentwurf's search description opens with the kind and the
 * Frist, as the RIS record's and a Land draft's do (08.12.2026).
 */

const running = { active: true, deadline: '2026-12-22', citation: '88/ME' }
const closed = { active: false, deadline: '2026-10-16', citation: '88/ME' }
const kurzinfo: DescriptionBlock[] = [
  { kind: 'heading', text: 'Ziele' },
  { kind: 'list', items: ['Senkung der Abgabenquote', 'Vereinfachung   der Lohnverrechnung'] },
  { kind: 'heading', text: 'Inhalt' },
  { kind: 'paragraph', text: 'Das Vorhaben umfasst\nfolgende Maßnahme.' },
]

describe('draftSearchDescriptionDe', () => {
  it('opens a running Frist with its day, then the Kurzinformation without its headings', () => {
    expect(draftSearchDescriptionDe(running, kurzinfo)).toBe(
      'Ministerialentwurf, in Begutachtung bis 22.12.2026 · Senkung der Abgabenquote · Vereinfachung der Lohnverrechnung · Das Vorhaben umfasst folgende Maßnahme.',
    )
  })

  it('says a closed Begutachtung ended, never „in Begutachtung"', () => {
    const text = draftSearchDescriptionDe(closed, kurzinfo)
    expect(text.startsWith('Ministerialentwurf, Begutachtung endete am 16.10.2026 · Senkung der Abgabenquote')).toBe(true)
    expect(text).not.toContain('in Begutachtung')
  })

  it('says a running Begutachtung without a Frist as running, without a day', () => {
    expect(draftSearchDescriptionDe({ ...running, deadline: null }, kurzinfo).startsWith('Ministerialentwurf, in Begutachtung · Senkung')).toBe(true)
  })

  it('names the draft by its number where there is no Kurzinformation', () => {
    expect(draftSearchDescriptionDe(running, [])).toBe('Ministerialentwurf 88/ME, in Begutachtung bis 22.12.2026: Stellungnahmen und weiterer Verlauf.')
    expect(draftSearchDescriptionDe(closed, [])).toBe('Ministerialentwurf 88/ME, Begutachtung endete am 16.10.2026: Stellungnahmen und weiterer Verlauf.')
    // Headings alone are no Kurzinformation.
    expect(draftSearchDescriptionDe(closed, [{ kind: 'heading', text: 'Ziele' }])).toBe(
      'Ministerialentwurf 88/ME, Begutachtung endete am 16.10.2026: Stellungnahmen und weiterer Verlauf.',
    )
  })

  it('never runs past 160 characters, cut at a word', () => {
    const long: DescriptionBlock[] = [{ kind: 'paragraph', text: 'Wort '.repeat(80) }]
    for (const d of [running, closed, { ...running, deadline: null }, { ...closed, deadline: null }]) {
      for (const blocks of [long, kurzinfo, []]) {
        expect(draftSearchDescriptionDe(d, blocks).length).toBeLessThanOrEqual(160)
      }
    }
    const cut = draftSearchDescriptionDe(running, long)
    expect(cut.startsWith('Ministerialentwurf, in Begutachtung bis 22.12.2026 · Wort Wort')).toBe(true)
    expect(cut.endsWith('Wort…')).toBe(true)
  })
})
