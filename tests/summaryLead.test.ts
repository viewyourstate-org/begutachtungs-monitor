import { describe, expect, it } from 'vitest'
import { LEAD_CHARS, leadLinkNameDe, summaryLead, vorblattLead } from '../app/utils/summaryLead'

describe('summaryLead', () => {
  it('takes the first section under its own heading, list items in one run', () => {
    expect(summaryLead([
      { kind: 'heading', text: 'Ziele' },
      { kind: 'list', items: ['Budgetkonsolidierung', 'Stärkung des Wirtschaftsstandorts'] },
      { kind: 'heading', text: 'Inhalt' },
      { kind: 'list', items: ['Nicht im Lead'] },
    ])).toEqual({ label: 'Ziele', text: 'Budgetkonsolidierung · Stärkung des Wirtschaftsstandorts', cut: false })
  })

  it('joins a paragraph and a list of one section', () => {
    expect(summaryLead([
      { kind: 'heading', text: 'Ziele' },
      { kind: 'paragraph', text: 'Es sollen folgende Ziele erreicht werden:' },
      { kind: 'list', items: ['Budgetkonsolidierung'] },
    ])).toEqual({ label: 'Ziele', text: 'Es sollen folgende Ziele erreicht werden: Budgetkonsolidierung', cut: false })
  })

  it('keeps the boundary after a list item, whatever follows it', () => {
    expect(summaryLead([
      { kind: 'heading', text: 'Ziele' },
      { kind: 'list', items: ['Budgetkonsolidierung'] },
      { kind: 'paragraph', text: 'Weitere Ziele:' },
      { kind: 'list', items: ['Entlastung'] },
    ])?.text).toBe('Budgetkonsolidierung · Weitere Ziele: Entlastung')
  })

  it('stops at the last whole item that fits, and says it cut', () => {
    const item = 'x'.repeat(70)
    const lead = summaryLead([{ kind: 'heading', text: 'Ziele' }, { kind: 'list', items: [item, item, item] }])
    expect(lead).toEqual({ label: 'Ziele', text: `${item} · ${item}`, cut: true })
  })

  it('cuts a first unit longer than the limit at a word', () => {
    const words = Array.from({ length: 40 }, (_, i) => `Wort${i}`).join(' ')
    const lead = summaryLead([{ kind: 'paragraph', text: words }])!
    expect(lead.cut).toBe(true)
    expect(lead.text.length).toBeLessThanOrEqual(LEAD_CHARS)
    expect(words.startsWith(lead.text)).toBe(true)
    expect(words[lead.text.length]).toBe(' ')
  })

  it('takes a summary without headings with no label', () => {
    expect(summaryLead([{ kind: 'paragraph', text: 'Die Bauordnung wird digitalisiert.' }]))
      .toEqual({ label: null, text: 'Die Bauordnung wird digitalisiert.', cut: false })
  })

  it('drops a trailing colon from the heading', () => {
    expect(summaryLead([{ kind: 'heading', text: 'Ziel:' }, { kind: 'paragraph', text: 'Anpassung' }])?.label).toBe('Ziel')
  })

  it('gives nothing where there is no text to show', () => {
    expect(summaryLead([])).toBeNull()
    expect(summaryLead([{ kind: 'heading', text: 'Ziele' }, { kind: 'heading', text: 'Inhalt' }])).toBeNull()
    expect(summaryLead([{ kind: 'list', items: [' ', ''] }])).toBeNull()
  })
})

describe('vorblattLead', () => {
  it('makes the Vorblatt\'s goals a lead that links the PDF they came from', () => {
    expect(vorblattLead({ heading: 'Ziele', items: ['Erstens', 'Zweitens'], url: 'https://ris/v.pdf' }))
      .toEqual({ lead: { label: 'Ziele', text: 'Erstens · Zweitens', cut: false }, href: 'https://ris/v.pdf' })
  })

  it('gives nothing without goals', () => {
    expect(vorblattLead(null)).toBeNull()
    expect(vorblattLead(undefined)).toBeNull()
    expect(vorblattLead({ heading: 'Ziel', items: [], url: 'https://ris/v.pdf' })).toBeNull()
  })
})

describe('leadLinkNameDe', () => {
  it('opens with the visible word and names the section', () => {
    expect(leadLinkNameDe('Worum geht es?')).toBe('Mehr unter „Worum geht es?“')
  })
})
