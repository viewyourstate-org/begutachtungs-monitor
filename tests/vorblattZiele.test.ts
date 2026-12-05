import { describe, expect, it } from 'vitest'
import { vorblattZiele } from '../server/utils/wfa/vorblattZiele'

/* Page 1 as `linesOfPages` gives it, from the cached Vorblätter read on
   05.12.2026 (Niederlassungsverordnung 2026/2027, the F-Gas
   Durchführungsverordnungen), cut after „Wesentliche Auswirkungen". */
const NIEDERLASSUNG = [
  '1 von 9',
  'Vorblatt',
  'Ziele',
  'Ziel 1: Steuerung der jährlichen quotenpflichtigen Zuwanderung nach Österreich',
  'Inhalt',
  'Das Vorhaben umfasst hauptsächlich folgende Maßnahmen:',
  'Maßnahme 1: Festlegung der Anzahl der quotenpflichtigen Aufenthaltstitel für das Jahr 2026',
  'Wesentliche Auswirkungen',
]

const F_GASE = [
  '1 von 10',
  'Vorblatt',
  'Ziele',
  'Ziel 1: Legistische Anpassungen von vier bestehenden Durchführungsverordnungen',
  'Ziel 2: Erlassung einer Durchführungsverordnung',
  'Inhalt',
  'Das Vorhaben umfasst hauptsächlich folgende Maßnahmen:',
  'Wesentliche Auswirkungen',
]

describe('vorblattZiele', () => {
  it('reads the goals between „Ziele" and „Inhalt", without their numbers', () => {
    expect(vorblattZiele(F_GASE)).toEqual({
      heading: 'Ziele',
      items: ['Legistische Anpassungen von vier bestehenden Durchführungsverordnungen', 'Erlassung einer Durchführungsverordnung'],
    })
    expect(vorblattZiele(NIEDERLASSUNG)?.items).toEqual(['Steuerung der jährlichen quotenpflichtigen Zuwanderung nach Österreich'])
  })

  it('keeps the heading „Ziel" as the Vorblatt prints it', () => {
    expect(vorblattZiele(['Vorblatt', 'Ziel', 'Ziel 1: Anpassung', 'Inhalt'])?.heading).toBe('Ziel')
  })

  it('joins a wrapped line to its goal, a line-end hyphen kept', () => {
    expect(vorblattZiele([
      'Vorblatt',
      'Ziele',
      'Ziel 1: Sicherstellung einer terminlich geordneten Durchführung der',
      'abschließenden Prüfungen',
      'Ziel 2: Versorgung mit Zulassungs-',
      'bescheinigungen im Chipkartenformat und Reife-',
      'und Diplomprüfung',
      'Inhalt',
    ])?.items).toEqual([
      'Sicherstellung einer terminlich geordneten Durchführung der abschließenden Prüfungen',
      'Versorgung mit Zulassungs-bescheinigungen im Chipkartenformat und Reife- und Diplomprüfung',
    ])
  })

  it('joins a hyphen before a capital without a space (corpus: „EU-" / „Verordnungen flankierende Maßnahmen")', () => {
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Ziel 1: Setzung der für die', 'EU-', 'Verordnungen flankierende Maßnahmen', 'Inhalt'])?.items)
      .toEqual(['Setzung der für die EU-Verordnungen flankierende Maßnahmen'])
  })

  it('drops a line-end hyphen where the document prints the word whole', () => {
    expect(vorblattZiele([
      'Vorblatt',
      'Ziele',
      'Ziel 1: Versorgung mit Zulassungs-',
      'bescheinigungen im Chipkartenformat',
      'Inhalt',
      'Maßnahme 1: Die Kosten für Zulassungsbescheinigungen werden erhöht.',
    ])?.items).toEqual(['Versorgung mit Zulassungsbescheinigungen im Chipkartenformat'])
  })

  it('skips page furniture between the lines', () => {
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Ziel 1: Erstens', '2 von 8', 'Inhalt'])?.items).toEqual(['Erstens'])
  })

  it('reads nothing in any other form', () => {
    // No „Vorblatt"; no heading under it; text before „Ziel 1:"; no „Inhalt" before the effects; no end.
    expect(vorblattZiele(['Ziele', 'Ziel 1: Erstens', 'Inhalt'])).toBeNull()
    expect(vorblattZiele(['Vorblatt', 'Problemanalyse', 'Ziel 1: Erstens', 'Inhalt'])).toBeNull()
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Mit dem Vorhaben soll', 'Ziel 1: Erstens', 'Inhalt'])).toBeNull()
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Ziel 1: Erstens', 'Wesentliche Auswirkungen', 'Inhalt'])).toBeNull()
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Ziel 1: Erstens'])).toBeNull()
    expect(vorblattZiele(['Vorblatt', 'Ziele', 'Inhalt'])).toBeNull()
  })
})
