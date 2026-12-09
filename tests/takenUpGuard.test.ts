import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BEDINGUNGEN, takenUpView, withheldDe } from '../shared/utils/bedingungen'
import { shownCandidatesOf, classRowOf, readTakenUp, type TakenUpClassesFile } from '../server/utils/parliament/takenUp'
import { guardCandidates, personRiskOf } from '../server/utils/parliament/takenUpGuard'

/*
 * Passages nobody has read are not quoted where they name, or might name, a
 * natural person (29.11.2026). The shapes below are the ones the
 * measurement over GP XXVI–XXVIII found (`pnpm corpus:taken-up-unread`,
 * `persons.md`), with the names replaced; the institutions are real.
 */
describe('the person guard', () => {
  it('withholds a personal title', () => {
    expect(personRiskOf('… einer Arbeitsgruppe unter der Leitung von o. Univ. Prof. Dr. Max Muster und deren Schlussbericht, die im Begutachtungsverfahren …')).toMatchObject({ reason: 'title' })
    expect(personRiskOf('In der Stellungnahme von Frau Muster wurde angeregt, die Frist zu verlängern.')).toMatchObject({ reason: 'title' })
    expect(personRiskOf('Einer Anregung von Mag. Muster folgend …')).toMatchObject({ reason: 'title' })
  })

  it('withholds a name beside a searched noun or a request', () => {
    expect(personRiskOf('Einer Anregung von Max Mustermann folgend wird die Frist verlängert.')).toMatchObject({ reason: 'name' })
    expect(personRiskOf('Den Bedenken (Mustermann, Max) im Begutachtungsverfahren wurde Rechnung getragen.')).toMatchObject({ reason: 'name' })
  })

  it('withholds a citation of authors', () => {
    expect(personRiskOf('… die primären Geschlechtsmerkmale (EvBl 1979/223; Muster in Höpfel/Ratz, WK² StGB § 207a Rz 13). Im Begutachtungsverfahren …')).toMatchObject({ reason: 'citation', match: 'Höpfel/Ratz' })
    expect(personRiskOf('Stellungnahmen … (vgl. zu dieser Tagung Stabentheiner/Wieser/Borkowski , Das zweite Symposium, ZVR 2022, 23).')).toMatchObject({ reason: 'citation' })
    expect(personRiskOf('… zumindest beantragen können (Tipold/Zerbes in Fuchs/Ratz , WK-StPO § 111 Rz 25). Begutachtung …')).toMatchObject({ reason: 'citation' })
  })

  it('quotes what names institutions only', () => {
    for (const text of [
      'Einer Anregung des OGH im Begutachtungsverfahren folgend, soll im Sinne der Rechtssicherheit festgehalten werden …',
      'Den in einigen Stellungnahmen (Österreichischer Rechtsanwaltskammertag, Bundeswettbewerbsbehörde und Verein für Konsumenteninformation) zum Ausdruck gebrachten Bedenken wurde Rechnung getragen.',
      'Im Zuge des Begutachtungsverfahrens ersuchte die Europäische Staatsanwaltschaft um Aufnahme einer Bestimmung.',
      'Diese Ergänzung folgt der Anregung der Kommunikationsbehörde Austria und diverser Interessenvertretungen im Begutachtungsverfahren.',
      'Die Stellungnahme des Bundesministeriums für Finanzen wurde berücksichtigt.',
      'Die Begutachtung betrifft Ärztinnen/Ärzte und Projektwerber/Projektwerberin gleichermaßen.',
    ]) expect(personRiskOf(text), text).toBeNull()
  })

  it('counts the withheld, quotes the rest', () => {
    const hits = [{ text: 'Die Anregung des OGH wurde aufgegriffen.' }, { text: 'Laut Stellungnahme von Dr. Muster …' }, { text: 'Die Begutachtung (Höpfel/Ratz, WK²) …' }]
    expect(guardCandidates(hits).withheld).toBe(2)
    expect(shownCandidatesOf(hits)).toEqual({ passages: ['Die Anregung des OGH wurde aufgegriffen.'], total: 3, withheld: 2 })
  })

  it('says in the fold how many were not quoted, and still counts them in the line', () => {
    const v = takenUpView({ kind: 'searched', citation: '17 d.B.', passages: ['Die Anregung des OGH wurde aufgegriffen.'], total: 3, withheld: 2, explanationsUrl: 'https://www.parlament.gv.at/x.html' })
    expect(v.line).toMatch(/^Eine Suche hat 3 Stellen gefunden/)
    expect(v.withheld).toBe(withheldDe(2))
    expect(v.withheld).toBe('2 Stellen sind hier nicht wiedergegeben, weil sie eine Person nennen könnten; sie stehen in den Erläuterungen.')
    expect(v.summary).toBe('Die Stelle im Wortlaut')
    expect(v.more).toBeNull()
    const none = takenUpView({ kind: 'searched', citation: '17 d.B.', passages: [], total: 1, withheld: 1, explanationsUrl: 'https://www.parlament.gv.at/x.html' })
    expect(none.passages).toEqual([])
    expect(none.summary).toBeNull()
    expect(none.withheld).toBe(withheldDe(1))
  })
})

describe('the passages read by hand are not guarded', () => {
  const classes = JSON.parse(readFileSync(join(process.cwd(), 'data', 'bedingungen-gp28-klassen.json'), 'utf8')) as TakenUpClassesFile

  it('quotes all 14 as the reading quotes them', () => {
    expect(BEDINGUNGEN.accounts.examples).toHaveLength(14)
    for (const e of BEDINGUNGEN.accounts.examples) {
      const t = readTakenUp(e.citation, classRowOf([classes], e.gp, e.inr)!, null, e.sourceUrl)
      expect(t.kind === 'read' && t.passages[0], e.citation).toBe(e.quote)
    }
  })

  it('quotes a read paragraph even where the guard would trip', () => {
    const row = { citation: '9 d.B. XXVIII', class: 2, paragraphs: ['¶1 BT', '¶2 BT'], quote: 'Einer Anregung folgend bleibt es so.' }
    const doc = ['Besonderer Teil', 'Einer Anregung folgend bleibt es so.', 'Die Stellungnahme (Muster in Höpfel/Ratz, WK² § 1 Rz 2) wurde berücksichtigt.']
    const t = readTakenUp('9 d.B.', { row, readOn: '2026-11-28' }, doc, null)
    expect(personRiskOf(doc[2]!)).not.toBeNull()
    expect(t.kind === 'read' && t.passages).toEqual([row.quote, doc[2]])
  })
})
