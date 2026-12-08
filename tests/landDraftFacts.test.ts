/**
 * What a Land's draft page says where the Land publishes a thing the
 * monitor does not read: a row of the frame (`app/utils/landDraftFacts.ts`),
 * and which draft gets it.
 */
import { describe, expect, it } from 'vitest'
import { landFristElsewhere, landFristElsewhereRows, landTguDocument } from '../app/utils/landDraftFacts'

describe('landFristElsewhere — Steiermark’s Frist on the Landtag’s page', () => {
  const draft = (over: Record<string, unknown>) => ({ deadline: null, startedAt: '2026-11-20', ...over }) as Parameters<typeof landFristElsewhere>[0]

  it('is a row for an open draft and for a closed period’s draft with its start', () => {
    expect(landFristElsewhere(draft({ fristUnknown: 'outOfScope' }))).toBe(true)
    expect(landFristElsewhere(draft({ fristGap: 'outOfScope' }))).toBe(true)
  })

  it('is no row where a Frist stands, where the Land publishes none, or without a start', () => {
    expect(landFristElsewhere(draft({ deadline: '2026-12-20', fristUnknown: 'outOfScope' }))).toBe(false)
    // Tirol's register has no field for it: the Land's gap, a sentence.
    expect(landFristElsewhere(draft({ fristUnknown: 'notPublished' }))).toBe(false)
    expect(landFristElsewhere(draft({ fristUnknown: 'notPublished', fristGap: 'outOfScope' }))).toBe(false)
    expect(landFristElsewhere(draft({ startedAt: null, fristGap: 'outOfScope' }))).toBe(false)
    // A closed draft whose Land names no Frist any more („Nicht veröffentlicht").
    expect(landFristElsewhere(draft({}))).toBe(false)
  })

  it('names the start where known, and the Frist for the page to link', () => {
    expect(landFristElsewhereRows({ startedAt: '2026-11-20' })).toEqual([
      { key: 'beginn', title: 'Beginn der Begutachtung', text: 'am 20.11.2026' },
      { key: 'frist', title: 'Begutachtungsfrist' },
    ])
    expect(landFristElsewhereRows({ startedAt: null })).toEqual([{ key: 'frist', title: 'Begutachtungsfrist' }])
  })
})

describe('landTguDocument — the Land’s own Textgegenüberstellung', () => {
  it('finds it by its title, never a Regierungsvorlage’s', () => {
    const tgu = { title: 'Textgegenüberstellung', url: 'https://example.invalid/tgu.pdf' }
    expect(landTguDocument([{ title: 'Entwurf', url: 'https://example.invalid/e.pdf' }, tgu])).toBe(tgu)
    expect(landTguDocument([{ title: 'TGÜ zum Entwurf', url: 'https://example.invalid/t.pdf' }])?.title).toBe('TGÜ zum Entwurf')
    expect(landTguDocument([{ title: 'Regierungsvorlage samt Textgegenüberstellung', url: 'https://example.invalid/rv.pdf' }])).toBeNull()
    expect(landTguDocument([])).toBeNull()
  })
})

describe('noeStatementsPlace — Niederösterreich’s Stellungnahmen by the draft’s kind', () => {
  it('names the Landtag’s register for a Gesetzesentwurf, and claims no place for a Verordnungsentwurf', async () => {
    const { noeStatementsPlace } = await import('../server/utils/laender/niederoesterreich')
    const gesetz = noeStatementsPlace('gesetz')
    expect(gesetz.statementsGap).toBeNull()
    expect(gesetz.statementsElsewhere?.href).toBe('https://noe-landtag.gv.at/gegenstaende')
    expect(noeStatementsPlace('verordnung')).toEqual({ statementsGap: 'Nicht im Monitor: die Stellungnahmen zu diesem Entwurf.', statementsElsewhere: null })
  })
})
