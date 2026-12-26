/**
 * How a committee voted, read from its report
 * (`server/utils/parliament/committeeVote.ts`, 26.12.2026), and the row it
 * makes (`app/utils/committeeVote.ts`); and how the Nationalrat voted where it
 * held no third reading (`plenaryDecision.ts`). The records under
 * `fixtures/vorlage/` are Parliament's own, cut to the fields read. The stages and sentences below them carry Parliament's wordings,
 * each beside the report it was read on, with the Klubs set to the case.
 */
import { describe, expect, it } from 'vitest'
import { committeeVoteOf, voteOnItem } from '../server/utils/parliament/committeeVote'
import { parseVote } from '../server/utils/parliament/detailJson'
import { mainItemsOfReport } from '../server/utils/parliament/mergedInto'
import { findPlenaryDecision } from '../server/utils/parliament/plenaryDecision'
import { COMMITTEE_VOTE_DE, PLENARY_DECISION_DE, committeeVoteRow, plenaryDecisionRow } from '../app/utils/committeeVote'
import motion from './fixtures/vorlage/XXVII-A-1179.json'
import report from './fixtures/vorlage/XXVIII-I-100.json'
import treaty from './fixtures/vorlage/XXVIII-I-119.json'
import type { CommitteeVote } from '../shared/types'

const stage = (text: string) => ({ date: '03.06.2025', text })
const adopted = (said: string, motion = 'Annahme des unveränderten Gesetzesvorschlags') => stage(`<a href="/ausschuss/XXVIII/A-BU/1/00907">Budgetausschuss</a>: Antrag auf ${motion}<br>${said}`)
const refused = (said: string) => stage(`Verfassungsausschuss : Antrag auf Kenntnisnahme eines ablehnenden Ausschussberichts<br>${said}`)
const bill = (vote: string) => `Bei der Abstimmung wurde der in der Regierungsvorlage enthaltene Gesetzentwurf ${vote} beschlossen.`

/** The row a report makes, its gap in brackets. */
function rowOf(stages: { text: string }[], paragraphs: string[] = []): string | null {
  const row = committeeVoteRow(committeeVoteOf(stages, paragraphs))
  return row === null ? null : 'text' in row ? row.text : `[${row.gap.kind}] ${row.gap.text}`
}
const gap = (why: keyof typeof COMMITTEE_VOTE_DE.gapWhy) => `${COMMITTEE_VOTE_DE.gapObject} ${COMMITTEE_VOTE_DE.gapWhy[why]}`

describe('the committee\'s vote on a Vorlage', () => {
  it('is read off Parliament\'s own record (100 d.B. XXVIII), on the item the report names', () => {
    const { stages, reference } = report.content
    const vote = committeeVoteOf(stages, [])
    expect(vote).toEqual({ refused: false, votes: [{ infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] }] })
    expect(mainItemsOfReport(reference)).toEqual([{ gp: 'XXVIII', ityp: 'I', inr: 69, citation: '69 und Zu 69 d.B.' }])
    expect(voteOnItem(vote, mainItemsOfReport(reference), { gp: 'XXVIII', ityp: 'I', inr: 69 })).toBe(vote)
  })

  it('is the stage\'s, by Klub (100 d.B. XXVIII)', () => {
    const stages = [
      stage('Budgetausschuss: Abänderungsantrag <b>abgelehnt</b><br>Dafür: GRÜNE, dagegen: FPÖ, ÖVP, SPÖ, NEOS'),
      adopted('Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE', 'Annahme des veränderten Gesetzesvorschlags'),
    ]
    expect(committeeVoteOf(stages, [bill('mit Stimmenmehrheit (dafür: V, S, N, dagegen: F, G)')])).toEqual({
      refused: false, votes: [{ infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] }],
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
    expect(rowOf([adopted('Getrennte Abstimmung (mit wechselnden Mehrheiten (dafür: V, G, N, dagegen: S, F bzw. einstimmig))')])).toBe('Über Teile getrennt abgestimmt, mit diesen Ergebnissen: ÖVP, GRÜNE und NEOS dafür, SPÖ und FPÖ dagegen; einstimmig. Welches Ergebnis zu welchem Teil gehört, nennt das Parlament nicht.')
    expect(rowOf([adopted('Getrennte Abstimmung (teils einstimmig, teils mit Stimmenmehrheit (dafür: V, S, N, dagegen: F, G))')])).toBe('Über Teile getrennt abgestimmt, mit diesen Ergebnissen: einstimmig; ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen. Welches Ergebnis zu welchem Teil gehört, nennt das Parlament nicht.')
    // Two stages of one bill, one of them on its Verfassungsbestimmungen: one result, said once.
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
    expect(committeeVoteOf(stages, [bill('mit Stimmenmehrheit (dafür: V, F, G, N, dagegen: S)')])).toEqual({ votes: null, unread: 'contradiction' })
    expect(rowOf(stages, [bill('mit Stimmenmehrheit (dafür: V, F, G, N, dagegen: S)')])).toBe(`[unreadable] ${gap('contradiction')}`)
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
    ['nobody on either side', 'mehrstimmig (dafür: -, dagegen: -)'],
    ['nobody in one part of a split vote', 'Getrennte Abstimmung (dafür: V, dagegen: S bzw. dafür: -, dagegen: -)'],
    ['one Klub for and against', 'Dafür: ÖVP, SPÖ, dagegen: SPÖ'],
  ])('%s leaves the whole vote unread', (_, said) => {
    expect(rowOf([adopted(said)])).toBe(`[unreadable] ${gap('form')}`)
  })

  // 183 d.B. XXVII: one stage reads, the other carries a remark. Never half of it.
  it('one stage unread leaves the other unshown', () => {
    expect(committeeVoteOf([adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ'), adopted('Dafür: ÖVP, GRÜNE, dagegen: SPÖ (hinsichtlich Anlagen I bis IV)')], [])).toEqual({ votes: null, unread: 'form' })
  })

  it('a record without the stage says so, unless the committee passed the item on (202 d.B. XXVII)', () => {
    expect(committeeVoteOf([stage('Einlangen im Nationalrat')], [])).toEqual({ votes: null, unread: 'form' })
    expect(committeeVoteOf([stage('Ersuchen des Ausschusses um Zuweisung an den Ausschuss für Arbeit und Soziales<br>Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: -'), stage('Ausschuss für innere Angelegenheiten : Bericht')], [])).toBeNull()
  })

  it('an answer that did not come is „gerade nicht abrufbar"', () => {
    expect(committeeVoteRow({ votes: null, unread: 'unavailable' })).toEqual({ gap: { kind: 'unavailable', text: gap('unavailable') } })
  })
})

// 720 d.B. XXVII: the stage's „Dafür" is for refusing the motion, the sentence's for the motion.
describe('a refusing report', () => {
  const stages = [refused('Dafür: ÖVP, GRÜNE, NEOS, dagegen: SPÖ, FPÖ')]
  const sentence = (letters: string) => `Bei der Abstimmung fand der gegenständliche Initiativantrag keine Mehrheit (für den Antrag: ${letters}).`

  it('gives the vote on the motion, not the one on refusing it', () => {
    expect(committeeVoteOf(stages, [sentence('S, F, dagegen: V, G, N')])).toEqual({ refused: true, votes: [{ infavor: ['SPÖ', 'FPÖ'], against: ['ÖVP', 'GRÜNE', 'NEOS'] }] })
    expect(rowOf(stages, [sentence('S, F, dagegen: V, G, N')])).toBe('Abgelehnt. Für den Antrag: SPÖ und FPÖ. Gegen den Antrag: ÖVP, GRÜNE und NEOS.')
    // The slips of 124 and 1939 d.B. XXVII.
    expect(rowOf(stages, [sentence('S, F, dagegen: V, G; N')])).toBe('Abgelehnt. Für den Antrag: SPÖ und FPÖ. Gegen den Antrag: ÖVP, GRÜNE und NEOS.')
    expect(rowOf(stages, [sentence('S, F dagegen: V, G. N')])).toBe('Abgelehnt. Für den Antrag: SPÖ und FPÖ. Gegen den Antrag: ÖVP, GRÜNE und NEOS.')
  })

  it('says „alle Klubs" where nobody was for the motion', () => {
    expect(rowOf([refused('Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, NEOS, dagegen: -')])).toBe('Abgelehnt. Gegen den Antrag: alle Klubs.')
  })

  // 569 d.B. XXVII: the stage was entered as the vote on the motion.
  it('shows none where the stage was entered the other way round', () => {
    expect(committeeVoteOf(stages, [sentence('V, G, N, dagegen: S, F')])).toEqual({ votes: null, unread: 'contradiction' })
  })

  it('does not turn „einstimmig" into a vote on the motion', () => {
    expect(committeeVoteOf([refused('einstimmig')], [])).toEqual({ votes: null, unread: 'form' })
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

describe('a report on another item', () => {
  const vote: CommitteeVote = { votes: [{ einstimmig: true }], refused: false }
  const main = (reference: Parameters<typeof mainItemsOfReport>[0]) => mainItemsOfReport(reference)
  const item = { gp: 'XXVIII', ityp: 'I', inr: 69 }

  it('gives no vote, and one that names no item says so', () => {
    expect(voteOnItem(vote, main([{ art: 'HG', url: '/gegenstand/XXVIII/I/69' }, { art: 'MG', url: '/gegenstand/XXVIII/A/12' }]), item)).toBe(vote)
    expect(voteOnItem(vote, main([{ art: 'HG', url: '/gegenstand/XXVIII/A/12' }, { art: 'MG', url: '/gegenstand/XXVIII/I/69' }]), item)).toBeNull()
    expect(voteOnItem(vote, main([{ art: 'HG', url: 'https://example.test/gegenstand/XXVIII/I/69' }]), item)).toEqual({ votes: null, unread: 'form' })
    expect(voteOnItem(vote, main(null), item)).toEqual({ votes: null, unread: 'form' })
    expect(voteOnItem(null, [], item)).toBeNull()
  })
})

describe('the Nationalrat\'s vote without a third reading', () => {
  const plenary = (...texts: string[]) => [{ name: 'Plenarberatungen NR', stages: texts.map((text) => ({ date: '10.07.2025', text })) }]
  const row = (phase: Parameters<typeof findPlenaryDecision>[0]) => plenaryDecisionRow(findPlenaryDecision(phase))

  it('is a treaty\'s Genehmigung (119 d.B. XXVIII)', () => {
    expect(parseVote(treaty.content.vote)).toBeNull()
    expect(findPlenaryDecision(treaty.content.phase)).toEqual({ kind: 'genehmigung', vote: { infavor: ['ÖVP', 'SPÖ', 'NEOS', 'GRÜNE'], against: ['FPÖ'] } })
    expect(row(treaty.content.phase)).toEqual({ text: 'ÖVP, SPÖ, NEOS und GRÜNE dafür, FPÖ dagegen.' })
  })

  // The vote is on taking note of the report, said as such: never turned into one on the motion.
  it('is the vote on the report that refuses a motion (1179/A XXVII)', () => {
    expect(row(motion.content.phase)).toEqual({ text: 'Den ablehnenden Bericht des Ausschusses zur Kenntnis genommen: ÖVP, GRÜNE und NEOS dafür, SPÖ und FPÖ dagegen.' })
    expect(row(plenary('36. Sitzung des Nationalrates: Antrag, den Ausschussbericht zur Kenntnis zu nehmen, angenommen<br>Dafür: ÖVP, SPÖ, dagegen: -'))).toEqual({ text: 'Den Bericht des Ausschusses zur Kenntnis genommen: alle Klubs dafür.' })
  })

  it('says why where the Klubs are not read (1081 d.B. XX)', () => {
    expect(row(plenary('102. Sitzung des Nationalrates: Genehmigung<br>Dafür: SPÖ, ÖVP, F, L, dagegen: GRÜNE (G tw.)'))).toEqual({ gap: { kind: 'unreadable', text: PLENARY_DECISION_DE.gap } })
  })

  it('takes no other vote of the sitting for it, and none of another phase', () => {
    expect(row(plenary(
      '37. Sitzung des Nationalrates: Antrag auf besondere Kundmachung angenommen<br>Dafür: ÖVP, SPÖ, dagegen: FPÖ',
      '37. Sitzung des Nationalrates: Unselbständiger Entschließungsantrag betreffend Genehmigung von Verträgen abgelehnt<br>Dafür: FPÖ, dagegen: ÖVP, SPÖ',
    ))).toBeNull()
    expect(row([{ name: 'Ausschussberatungen NR', stages: [{ text: '37. Sitzung des Nationalrates: Genehmigung<br>Dafür: ÖVP, dagegen: -' }] }])).toBeNull()
    expect(row(null)).toBeNull()
  })
})
