import { describe, expect, it } from 'vitest'
import { hashAnchor } from '../app/utils/hashAnchor'

interface Fake {
  id: string
  dataset: Record<string, string | undefined>
}

const page = (...els: Fake[]) => (id: string) => els.find((el) => el.id === id) ?? null

describe('hashAnchor', () => {
  it('lands on the element with the hash as its id', () => {
    const tirol: Fake = { id: 'tirol', dataset: {} }
    expect(hashAnchor('#tirol', page(tirol))).toBe(tirol)
  })

  it('lands on the stand-in an anchor in a sticky head names', () => {
    const head: Fake = { id: 'kundmachung', dataset: { anchorTarget: 'kundmachung-angaben' } }
    const panel: Fake = { id: 'kundmachung-angaben', dataset: {} }
    expect(hashAnchor('#kundmachung', page(head, panel))).toBe(panel)
  })

  it('keeps the anchor where its stand-in is not on the page', () => {
    const head: Fake = { id: 'kundmachung', dataset: { anchorTarget: 'kundmachung-angaben' } }
    expect(hashAnchor('#kundmachung', page(head))).toBe(head)
  })

  it('decodes the hash, and a malformed or empty one names nothing', () => {
    const el: Fake = { id: 'eu-bezug', dataset: {} }
    const umlaut: Fake = { id: 'änderung', dataset: {} }
    expect(hashAnchor('#eu-bezug', page(el))).toBe(el)
    expect(hashAnchor('#%C3%A4nderung', page(umlaut))).toBe(umlaut)
    expect(hashAnchor('#%E0%A4%A', page(el))).toBeNull()
    expect(hashAnchor('#', page(el))).toBeNull()
    expect(hashAnchor('#nirgends', page(el))).toBeNull()
  })
})
