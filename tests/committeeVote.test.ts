/**
 * How a committee voted, read from its report
 * (`server/utils/parliament/committeeVote.ts`, 26.12.2026), and the row it
 * makes (`app/utils/committeeVote.ts`). Every stage and sentence below is
 * Parliament's own, with the movers' names left out.
 */
import { describe, expect, it } from 'vitest'
import { committeeVoteOf, reportSubjectsOf } from '../server/utils/parliament/committeeVote'
import { COMMITTEE_VOTE_DE, committeeVoteRow } from '../app/utils/committeeVote'
import type { CommitteeVote } from '../shared/types'

const stage = (text: string) => ({ date: '03.06.2025', text })
const adopted = (said: string, motion = 'Annahme des unveränderten Gesetzesvorschlags') => stage(`<a href="/ausschuss/XXVIII/A-BU/1/00907">Budgetausschuss</a>: Antrag auf ${motion}<br>${said}`)
const refused = (said: string) => stage(`Verfassungsausschuss : Antrag auf Kenntnisnahme eines ablehnenden Ausschussberichts<br>${said}`)
const bill = (vote: string) => `Bei der Abstimmung wurde der in der Regierungsvorlage enthaltene Gesetzentwurf ${vote} beschlossen.`

/** The row a report makes, its gap in brackets. */
function rowOf(stages: { text: string }[], paragraphs: string[] = []): string | null {
  const r = committeeVoteOf(stages, paragraphs)
  const row = committeeVoteRow(r === null ? null : r.read ? { votes: r.votes, refused: r.refused } : { votes: null, unread: r.why })
  return row === null ? null : 'text' in row ? row.text : `[${row.gap.kind}] ${row.gap.text}`
}

describe('the committee\'s vote on a Vorlage', () => {
  it('is the stage\'s, by Klub (100 d.B. XXVIII)', () => {
    const stages = [
      stage('Budgetausschuss: Abänderungsantrag <b>abgelehnt</b><br>Dafür: GRÜNE, dagegen: FPÖ, ÖVP, SPÖ, NEOS'),
      adopted('Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE', 'Annahme des veränderten Gesetzesvorschlags'),
    ]
    expect(committeeVoteOf(stages, [bill('mit Stimmenmehrheit (dafür: V, S, N, dagegen: F, G)')])).toEqual({
      read: true, refused: false, votes: [{ infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] }],
    })
    // A rejected Abänderungsantrag's vote is not the one on the bill.
    expect(rowOf(stages)).toBe('ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen.')
  })

  it('says „alle Klubs dafür" of a list with nobody against, though the sentence says „einstimmig"', () => {
    expect(rowOf([adopted('Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: -')], [bill('einstimmig')])).toBe('alle Klubs dafür.')
  })

  it('reads a treaty\'s Genehmigung', () => {
    expect(rowOf([adopted('Dafür: ÖVP, SPÖ, NEOS, GRÜNE, dagegen: FPÖ', 'Genehmigung des Abschlusses')])).toBe('ÖVP, SPÖ, NEOS und GRÜNE dafür, FPÖ dagegen.')
  })

  it('names each result of a vote in parts, and each once', () => {
    expect(rowOf([adopted('Getrennte Abstimmung (mit wechselnden Mehrheiten (dafür: V, G, N, dagegen: S, F bzw. einstimmig))')])).toBe('Getrennt abgestimmt: teils ÖVP, GRÜNE und NEOS dafür, SPÖ und FPÖ dagegen; teils einstimmig.')
    expect(rowOf([adopted('Getrennte Abstimmung (teils einstimmig, teils mit Stimmenmehrheit (dafür: V, S, N, dagegen: F, G))')])).toBe('Getrennt abgestimmt: teils einstimmig; teils ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen.')
    // Two stages of one bill, its Verfassungsbestimmungen voted on alone (2222 d.B. XXVII's form).
    expect(rowOf([
      adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ, FPÖ, NEOS', 'Annahme des veränderten Gesetzesvorschlags'),
      adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ, FPÖ, NEOS', 'Annahme des veränderten Gesetzesvorschlags - Verfassungsbestimmungen'),
    ])).toBe('ÖVP und GRÜNE dafür, SPÖ, FPÖ und NEOS dagegen.')
  })
})

describe('what is not shown says why', () => {
  // 2157 d.B. XXVII: every Klub in the stage, the SPÖ against in the sentence.
  it('a sentence that states another vote sets the stage aside', () => {
    const stages = [adopted('Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: -')]
    expect(committeeVoteOf(stages, [bill('mit Stimmenmehrheit (dafür: V, F, G, N, dagegen: S)')])).toEqual({ read: false, why: 'contradiction' })
    expect(rowOf(stages, [bill('mit Stimmenmehrheit (dafür: V, F, G, N, dagegen: S)')])).toBe(`[unreadable] ${COMMITTEE_VOTE_DE.gap.contradiction}`)
  })

  it('a sentence without Klubs, or none at all, sets nothing aside', () => {
    const stages = [adopted('Dafür: SPÖ, ÖVP, dagegen: F, L, GRÜNE')]
    expect(rowOf(stages, ['Bei der Abstimmung wurde der Gesetzentwurf mehrstimmig angenommen.'])).toBe('SPÖ und ÖVP dafür, FPÖ, Liberales Forum und GRÜNE dagegen.')
    expect(rowOf(stages, [])).toBe('SPÖ und ÖVP dafür, FPÖ, Liberales Forum und GRÜNE dagegen.')
  })

  // A slip of the pen is no contradiction: the comma missing, a full stop for one, the sentence broken in two.
  it.each([
    [[bill('mit Stimmenmehrheit (dafür: V, S, G, N dagegen: F)')]],
    [[bill('mit Stimmenmehrheit (dafür: V, S G.N, dagegen: F)')]],
    [['Bei der Abstimmung wurde der in der Regierungsvorlage enthaltene Gesetzentwurf mit Stimmenmehrheit (dafür: V, S, G, N,', 'dagegen: F) beschlossen.']],
  ])('reads over the sentence\'s slips: %j', (paragraphs) => {
    expect(rowOf([adopted('Dafür: ÖVP, SPÖ, GRÜNE, NEOS, dagegen: FPÖ')], paragraphs)).toBe('ÖVP, SPÖ, GRÜNE und NEOS dafür, FPÖ dagegen.')
  })

  // A vote on something else in the report is no witness against the bill's.
  it('does not take another vote in the text for the one on the bill', () => {
    expect(rowOf([adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ, FPÖ, NEOS')], [
      'Ein im Zuge der Debatte eingebrachter Abänderungsantrag fand keine Mehrheit (dafür: S, F, N, dagegen: V, G).',
      'Bei der Abstimmung wurde der Entschließungsantrag einstimmig beschlossen.',
    ])).toBe('ÖVP und GRÜNE dafür, SPÖ, FPÖ und NEOS dagegen.')
  })

  it.each([
    ['a remark beside the list (2584 d.B. XXVII)', 'Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: - (nicht anwesend: N)'],
    ['a Klub on both sides (487 d.B. XXVII)', 'mehrstimmig ((dafür: V, S, F, G, tlw. N, dagegen: tlw. N))'],
    ['a free note (1050 d.B. XXI)', 'Getrennte Abstimmung (hinsichtlich des Abschnittes 4 des Gesetzentwurfes einstimmig, restliche Teile mit Stimmenmehrheit (dafür F, V))'],
    ['a name that is no Klub', 'Dafür: ÖVP, Musterklub, dagegen: SPÖ'],
    ['nothing after the motion', ''],
  ])('%s leaves the whole vote unread', (_, said) => {
    expect(rowOf([adopted(said)])).toBe(`[unreadable] ${COMMITTEE_VOTE_DE.gap.form}`)
  })

  // 183 d.B. XXVII: one stage reads, the other carries a remark. Never half of it.
  it('one stage unread leaves the other unshown', () => {
    expect(committeeVoteOf([adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ'), adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ (hinsichtlich Anlagen I bis IV)')], [])).toEqual({ read: false, why: 'form' })
  })

  it('a record without the stage says so, unless the committee passed the item on (202 d.B. XXVII)', () => {
    expect(committeeVoteOf([stage('Einlangen im Nationalrat')], [])).toEqual({ read: false, why: 'form' })
    expect(committeeVoteOf([stage('Ersuchen des Ausschusses um Zuweisung an den Ausschuss für Arbeit und Soziales<br>Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: -'), stage('Ausschuss für innere Angelegenheiten : Bericht')], [])).toBeNull()
  })

  it('an answer that did not come is „gerade nicht abrufbar"', () => {
    expect(committeeVoteRow({ votes: null, unread: 'unavailable' })).toEqual({ gap: { kind: 'unavailable', text: COMMITTEE_VOTE_DE.gap.unavailable } })
  })
})

// 720 d.B. XXVII: the stage's „Dafür" is for refusing the motion, the sentence's for the motion.
describe('a refusing report', () => {
  const stages = [refused('Dafür: ÖVP, GRÜNE, NEOS, dagegen: SPÖ, FPÖ')]
  const sentence = (letters: string) => `Bei der Abstimmung fand der gegenständliche Initiativantrag keine Mehrheit (für den Antrag: ${letters}).`

  it('gives the vote on the motion, not the one on refusing it', () => {
    expect(committeeVoteOf(stages, [sentence('S, F, dagegen: V, G, N')])).toEqual({ read: true, refused: true, votes: [{ infavor: ['SPÖ', 'FPÖ'], against: ['ÖVP', 'GRÜNE', 'NEOS'] }] })
    expect(rowOf(stages, [sentence('S, F, dagegen: V, G, N')])).toBe('Abgelehnt: SPÖ und FPÖ dafür, ÖVP, GRÜNE und NEOS dagegen.')
    // The slips of 124 and 1939 d.B. XXVII.
    expect(rowOf(stages, [sentence('S, F, dagegen: V, G; N')])).toBe('Abgelehnt: SPÖ und FPÖ dafür, ÖVP, GRÜNE und NEOS dagegen.')
    expect(rowOf(stages, [sentence('S, F dagegen: V, G. N')])).toBe('Abgelehnt: SPÖ und FPÖ dafür, ÖVP, GRÜNE und NEOS dagegen.')
  })

  // 569 d.B. XXVII: the stage was entered as the vote on the motion.
  it('shows none where the stage was entered the other way round', () => {
    expect(committeeVoteOf(stages, [sentence('V, G, N, dagegen: S, F')])).toEqual({ read: false, why: 'contradiction' })
  })

  it('does not turn „einstimmig" into a vote on the motion', () => {
    expect(committeeVoteOf([refused('einstimmig')], [])).toEqual({ read: false, why: 'form' })
  })
})

describe('the row', () => {
  it('is missing where there is no vote to tell of', () => {
    expect(committeeVoteRow(null)).toBeNull()
    expect(committeeVoteRow(undefined)).toBeNull()
  })

  it('never says „einstimmig" of a Klub list, and never compares with the plenary', () => {
    const all: CommitteeVote = { votes: [{ infavor: ['ÖVP', 'SPÖ'], against: [] }], refused: false }
    expect(JSON.stringify(committeeVoteRow(all))).not.toContain('einstimmig')
    expect(JSON.stringify(COMMITTEE_VOTE_DE)).not.toMatch(/Nationalrat|Plenum|dritte/)
  })
})

describe('the items a report is about', () => {
  it('are its Hauptgegenstände, by number', () => {
    expect(reportSubjectsOf([
      { art: 'HG', url: '/gegenstand/XXVIII/I/69' },
      { art: 'MG', url: '/gegenstand/XXVIII/A/12' },
      { art: 'HG', url: 'https://example.test/gegenstand/XXVIII/I/70' },
    ])).toEqual(['XXVIII-I-69'])
    expect(reportSubjectsOf(null)).toEqual([])
  })
})
