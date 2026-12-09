import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { DraftDetail, TakenUp } from '../shared/types'
import {
  ACCOUNT_CLASS_DE,
  BEDINGUNGEN,
  NOTHING_SAID_DE,
  READ_AND_CHECKED_DE,
  READ_BY_DE,
  accountSentenceDe,
  passagesNoteDe,
  takenUpView,
} from '../shared/utils/bedingungen'
import {
  candidateExcerpt,
  shownCandidatesOf,
  classRowOf,
  readPassages,
  readTakenUp,
  takenUpApplies,
  TAKEN_UP_SHOWN,
  type TakenUpClassesFile,
} from '../server/utils/parliament/takenUp'
import { rvStationView } from '../app/utils/outcomes'

/*
 * „Sagt die Regierungsvorlage, was sie übernommen hat?" at a draft's Regierungsvorlage (29.11.2026): the
 * class of the hand reading → the fact line, and a Vorlage not read → what
 * the search found, never a class.
 */
const classes = JSON.parse(readFileSync(join(process.cwd(), 'data', 'bedingungen-gp28-klassen.json'), 'utf8')) as TakenUpClassesFile

describe('the hand reading, looked up', () => {
  it('finds a Vorlage by period and number, also a „Zu" pair', () => {
    expect(classRowOf([classes], 'XXVIII', 135)?.row.class).toBe(2)
    expect(classRowOf([classes], 'XXVIII', 69)?.row.citation).toBe('69 und Zu 69 d.B. XXVIII')
    expect(classRowOf([classes], 'XXVIII', 135)?.readOn).toBe(classes.readOn)
    expect(classRowOf([classes], 'XXVII', 135)).toBeNull()
    expect(classRowOf([classes], 'XXVIII', 99999)).toBeNull()
  })

  it('carries the same class and quote as the record /zahlen shows', () => {
    // The record is written from the classes file; the draft page reads the
    // file. Both must say the same of every passage.
    for (const e of BEDINGUNGEN.accounts.examples) {
      const read = classRowOf([classes], e.gp, e.inr)
      expect(read, e.citation).not.toBeNull()
      expect(read!.row.class, e.citation).toBe(e.class)
      expect(read!.row.quote, e.citation).toBe(e.quote)
      expect(read!.row.begutachtungNamed !== false, e.citation).toBe(e.begutachtungNamed)
    }
  })
})

describe('which Vorlagen the request addresses', () => {
  it('from the day the Nationalrat adopted it', () => {
    expect(takenUpApplies('XXV', '2017-05-15')).toBe(false)
    expect(takenUpApplies('XXV', '2017-05-16')).toBe(true)
    expect(takenUpApplies('XXVIII', '2025-06-18')).toBe(true)
  })

  it('undated, by the period', () => {
    expect(takenUpApplies('XXV', null)).toBe(false)
    expect(takenUpApplies('XXVI', null)).toBe(true)
  })
})

describe('the passages of a Vorlage read by hand', () => {
  const row = { citation: '9 d.B. XXVIII', class: 2, paragraphs: ['¶1 BT', '¶3 BT'], quote: '[Die Zuständigkeit] soll – Anregungen aus dem Begutachtungsverfahren folgend – bleiben.' }
  const doc = ['Besonderer Teil', 'Für die Zuständigkeit soll – Anregungen aus dem Begutachtungsverfahren folgend – bleiben.', 'Zu Z 2:', 'Einer Stellungnahme nach wird die Frist verlängert. Sonst bleibt alles gleich.']

  it('quotes the reading\'s passage as it quotes it, the others whole', () => {
    expect(readPassages(row, doc)).toEqual({ passages: [row.quote, 'Einer Stellungnahme nach wird die Frist verlängert. Sonst bleibt alles gleich.'], notShown: 0 })
  })

  it('quotes a paragraph the document holds twice once, at its first place', () => {
    const twice = { citation: '448 d.B. XXVIII', class: 3, paragraphs: ['¶1 AT', '¶3 AT', '¶4 AT'], quote: 'Die Empfehlungen wurden berücksichtigt.' }
    const said = 'Die Behörde hat eine Stellungnahme abgegeben. Die Empfehlungen wurden berücksichtigt.'
    const text = ['Vorherige Konsultation', said, 'Stellungnahme der Behörde', said, 'Allen stand es offen, Stellungnahmen abzugeben.']
    const once = { passages: [twice.quote, 'Allen stand es offen, Stellungnahmen abzugeben.'], notShown: 0 }
    expect(readPassages(twice, text)).toEqual(once)
    // The reading may list the later place first: the first place in the document still carries the quote.
    expect(readPassages({ ...twice, paragraphs: ['¶3 AT', '¶1 AT', '¶4 AT'] }, text)).toEqual(once)
  })

  it('falls back to the quote alone where the document no longer stands as read', () => {
    expect(readPassages(row, ['Besonderer Teil', 'Anderer Text.', 'x', 'y'])).toEqual({ passages: [row.quote], notShown: 1 })
    expect(readPassages(row, doc.slice(0, 2))).toEqual({ passages: [row.quote], notShown: 1 })
    expect(readPassages(row, null)).toEqual({ passages: [row.quote], notShown: 1 })
  })

  it('has none for a Vorlage that says nothing', () => {
    expect(readPassages({ citation: '1 d.B. XXVIII', class: 4 }, doc)).toEqual({ passages: [], notShown: 0 })
  })
})

describe('a candidate as shown', () => {
  it('keeps the sentences with a searched word, „…" for the rest', () => {
    expect(candidateExcerpt('Eins ist da. Die Begutachtung hat ergeben, dass. Drei kommt. Vier.')).toBe('… Die Begutachtung hat ergeben, dass. …')
    // The verb in the next sentence is the taking-up (448 d.B.).
    expect(candidateExcerpt('Die Datenschutzbehörde gab eine Stellungnahme ab. Ihre Empfehlungen wurden berücksichtigt. Sonst nichts.')).toBe('Die Datenschutzbehörde gab eine Stellungnahme ab. Ihre Empfehlungen wurden berücksichtigt. …')
    expect(candidateExcerpt('Die Stellungnahme  kam.')).toBe('Die Stellungnahme kam.')
  })

  it('shows at most TAKEN_UP_SHOWN and counts all', () => {
    const hits = Array.from({ length: TAKEN_UP_SHOWN + 3 }, (_, i) => ({ text: `Anregung ${i}.` }))
    expect(shownCandidatesOf(hits)).toMatchObject({ total: TAKEN_UP_SHOWN + 3 })
    expect(shownCandidatesOf(hits).passages).toHaveLength(TAKEN_UP_SHOWN)
  })
})

describe('the class → the fact line', () => {
  const read = (k: number, extra: Partial<Extract<TakenUp, { kind: 'read' }>> = {}): TakenUp => ({
    kind: 'read', citation: '135 d.B.', class: k, begutachtungNamed: true, readOn: '2026-11-28', passages: k < 4 ? ['Eine Stelle.'] : [], notShown: 0, explanationsUrl: 'https://www.parlament.gv.at/x.html', ...extra,
  })

  it('says classes 1 to 3 in the words of /zahlen\'s rows, every line opening with „Die Erläuterungen", with who read', () => {
    expect(takenUpView(read(1)).line).toBe('Die Erläuterungen sagen im Ganzen, welchen Anregungen gefolgt wurde.')
    expect(takenUpView(read(2)).line).toBe('Die Erläuterungen sagen bei einzelnen Bestimmungen, welchen Anregungen gefolgt wurde.')
    expect(takenUpView(read(3)).line).toBe('Die Erläuterungen erwähnen die Begutachtung, ohne zu sagen, was übernommen wurde.')
    expect(takenUpView(read(2, { begutachtungNamed: false })).line).toMatch(/ Sie nennen die Begutachtung nicht\.$/)
    for (const k of [1, 2, 3, 4]) expect(takenUpView(read(k)).line).toMatch(/^Die Erläuterungen /)
    for (const k of [1, 2, 3]) {
      const v = takenUpView(read(k))
      expect(v.how).toBe(READ_AND_CHECKED_DE)
      expect(v.summary).toBe('Die Stelle im Wortlaut')
      expect(v.passages).toEqual(['Eine Stelle.'])
      expect(v.source?.label).toBe('Erläuterungen zu 135 d.B.')
    }
  })

  it('says class 4 in the sentence chosen for it, and only for a Vorlage read by hand', () => {
    const v = takenUpView(read(4))
    expect(v.line).toBe(NOTHING_SAID_DE)
    expect(v.how).toBe(READ_BY_DE)
    expect(v.passages).toEqual([])
    expect(v.summary).toBeNull()
  })

  it('says how the passages are quoted, in /zahlen\'s words, only of what they carry', () => {
    expect(passagesNoteDe([])).toBeNull()
    expect(passagesNoteDe(['Eine.'])).toBe('Die Stelle steht so in den Erläuterungen, auch mit ihren Schreibfehlern.')
    expect(passagesNoteDe(['[Kontext] Eine.', 'Zwei. …'])).toBe('Die Stellen stehen so in den Erläuterungen, auch mit ihren Schreibfehlern; eckige Klammern ergänzen, was im Dokument in der Zeile davor steht. „…“ steht für Sätze, die ausgelassen sind.')
  })

  it('makes class 5 a gap sentence, never „nothing found"', () => {
    const v = takenUpView(read(5))
    expect(v.line).toBeNull()
    expect(v.gap).toMatch(/^Nicht lesbar: /)
  })

  it('counts further passages that cannot be shown', () => {
    expect(takenUpView(read(2, { notShown: 2 })).more).toBe('2 weitere Stellen, die die Lesung dazu zählt, stehen in den Erläuterungen.')
  })

  it('says of a Vorlage only searched what was searched, never a class', () => {
    const none = takenUpView({ kind: 'searched', citation: '800 d.B.', passages: [], total: 0, withheld: 0, explanationsUrl: 'https://www.parlament.gv.at/y.html' })
    expect(none.line).toBe('Keine Stelle gefunden, an der die Erläuterungen „Begutachtung“, „Stellungnahme“, „Anregung“, „Einwendung“, „Rückmeldung“ oder „Ministerialentwurf“ nennen.')
    expect(none.how).toBe('Die Erläuterungen sind durchsucht, nicht gelesen.')
    const some = takenUpView({ kind: 'searched', citation: '800 d.B.', passages: Array.from({ length: TAKEN_UP_SHOWN }, () => '… Die Begutachtung hat ergeben. …'), total: 12, withheld: 0, explanationsUrl: 'https://www.parlament.gv.at/y.html' })
    expect(some.line).toMatch(/^Eine Suche hat 12 Stellen gefunden, an denen /)
    expect(some.how).toMatch(/^Gefunden durch Suche, nicht gelesen/)
    expect(some.summary).toBe('Die ersten 10 von 12 Stellen im Wortlaut')
    expect(some.more).toBe('Die übrigen 2 stehen in den Erläuterungen.')
    for (const v of [none, some]) {
      expect(v.line).not.toContain('sagen nicht')
      for (const label of ACCOUNT_CLASS_DE) expect(v.line).not.toContain(label)
      expect(v.how).not.toBe(READ_BY_DE)
    }
  })

  it('passes a gap through as its sentence', () => {
    const v = takenUpView({ kind: 'gap', citation: '800 d.B.', text: 'Gerade nicht abrufbar: Die Erläuterungen.', explanationsUrl: null })
    expect(v.gap).toBe('Gerade nicht abrufbar: Die Erläuterungen.')
    expect(v.line).toBeNull()
    expect(v.own).toBeNull()
  })

  it('reads the real classes for 135 d.B., the Vorlage of 11/ME', () => {
    const t = readTakenUp('135 d.B.', classRowOf([classes], 'XXVIII', 135)!, null, null)
    const v = takenUpView(t)
    expect(v.line).toBe(accountSentenceDe(2))
    expect(v.passages[0]).toContain('Stellungnahmen im Begutachtungsverfahren 11/ME, 28. GP aufgreifend')
  })

  it('carries no word of alarm or of what a Stellungnahme achieved', () => {
    const all = [read(1), read(2), read(3), read(4), read(5), { kind: 'searched', citation: 'x', passages: [], total: 0, withheld: 0, explanationsUrl: 'u' } as TakenUp]
      .map((t) => takenUpView(t))
      .map((v) => [v.line, v.how, v.more, v.gap].join(' '))
    for (const text of all) expect(text).not.toMatch(/ignoriert|missachtet|bewirkt|erreicht|Wirkung|erfolgreich|verletzt/)
  })
})

describe('the row in „Die Regierungsvorlage"', () => {
  const taken: TakenUp = { kind: 'read', citation: '135 d.B.', class: 4, begutachtungNamed: true, readOn: '2026-11-28', passages: [], notShown: 0, explanationsUrl: null }
  const draft = (o: Partial<DraftDetail>) => ({ gp: 'XXVIII', active: false, gpEnded: false, chainCoverage: 'linked', motionPath: null, successor: null, deadline: '2025-05-01', ...o }) as unknown as DraftDetail
  const enactment = { rvCitation: '135 d.B.', furtherRv: [] } as unknown as DraftDetail['enactment']

  it('stands under „Eingebracht", in /zahlen\'s order and words', () => {
    const v = rvStationView(draft({ enactment, takenUp: taken }))
    expect(v.facts.map((f) => f.key)).toEqual(['rv', 'uebernommen'])
    expect(v.facts[1]!.title).toBe('Sagt die Regierungsvorlage, was sie übernommen hat?')
    expect(v.takenUp?.line).toBe(NOTHING_SAID_DE)
  })

  it('is absent without a Vorlage, and where the server sent none', () => {
    expect(rvStationView(draft({ enactment: null, takenUp: taken })).takenUp).toBeNull()
    expect(rvStationView(draft({ enactment, takenUp: null })).facts.map((f) => f.key)).toEqual(['rv'])
  })

  it('says when the Vorlage came, in /zahlen\'s words, where both dates are known', () => {
    const rv = (rvDate: string | null) => ({ rvCitation: '135 d.B.', rvDate, furtherRv: [] }) as unknown as DraftDetail['enactment']
    const keys = (o: Partial<DraftDetail>) => rvStationView(draft(o)).facts.map((f) => f.key)
    expect(keys({ enactment: rv('2025-06-18'), takenUp: taken })).toEqual(['rv', 'vorlage-frist', 'uebernommen'])
    const after = rvStationView(draft({ enactment: rv('2025-06-18'), deadline: '2025-05-01' })).vorlageTiming
    expect(after).toEqual({ fact: 'Nach Fristende im Parlament', deadline: 'Fristende am 01.05.2025', when: null })
    expect(rvStationView(draft({ enactment: rv('2025-05-01'), deadline: '2025-05-01' })).vorlageTiming?.fact).toBe('Bis Fristende im Parlament')
    const before = rvStationView(draft({ enactment: rv('2025-04-20'), deadline: '2025-05-01', arrivedAt: '2025-03-20' })).vorlageTiming
    expect(before?.fact).toBe('Vor Fristende im Parlament')
    expect(before?.when).toBe('Eingebracht noch während der Begutachtung')
    expect(rvStationView(draft({ enactment: rv(null) })).vorlageTiming).toBeNull()
    expect(keys({ enactment: rv(null) })).toEqual(['rv'])
  })
})

describe('the links from a draft\'s checks to /zahlen', () => {
  it('differ per check, and name the counted period only on a draft of another', async () => {
    const { checkLinkDe } = await import('../shared/utils/bedingungen')
    expect(checkLinkDe('vorlage', 'XXVIII')).toBe('Alle Vorlagen: Kam sie vor dem Ende der Begutachtungsfrist?')
    expect(checkLinkDe('uebernommen', 'XXVIII')).toBe('Alle Vorlagen: Was haben sie übernommen?')
    expect(checkLinkDe('uebernommen', 'XXVII')).toBe('Alle Vorlagen der XXVIII. GP: Was haben sie übernommen?')
  })
})
