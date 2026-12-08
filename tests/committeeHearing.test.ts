/**
 * Whether a committee heard Auskunftspersonen, read from its report's prose
 * (`server/utils/parliament/committeeHearing.ts`, 08.12.2026).
 *
 * The paragraphs are the reports' own where they name nobody (cited by
 * their Beilage number); where a hearing needs a guest list, the list is
 * invented with placeholder names. No real person's name stands here: the
 * guest lists name private persons as often as not.
 */
import { describe, expect, it } from 'vitest'
import {
  firedHearingRules,
  hearingFeaturesOf,
  reportDocumentOf,
  reportHeardPersons,
  reportItemOf,
  reportParagraphs,
} from '../server/utils/parliament/committeeHearing'

/** A report's Word HTML of the given paragraphs, in the export's shape. */
function report(...paras: string[]): string {
  return `<html><body><div class=WordSection1>${paras.map((p) => `<p class=MsoNormal>${p}</p>`).join('\n')}</div></body></html>`
}

/** A guest list line, as the export sets it. */
const guest = (text: string) => `<span class=Aufzaehlung>${text}</span>`

const kindsOf = (text: string) => firedHearingRules(hearingFeaturesOf(text)).map((r) => r.kind)

describe('an oral hearing counts', () => {
  it('a Beiziehung under § 40 GOG-NR with its guest list', () => {
    const html = report(
      'Der Ausschuss hat einstimmig beschlossen, gemäß § 40 Abs. 1 GOG-NR folgende Expertinnen und Experten als Auskunftspersonen beizuziehen:',
      guest('Univ.-Prof. Dr. Erika Musterfrau (Universität Beispielstadt)'),
      guest('Mag. Max Mustermann (Bundesministerium für Finanzen)'),
    )
    expect(reportHeardPersons(html)).toBe(true)
  })

  it('a public hearing with experts (§ 37a)', () => {
    expect(kindsOf('Im Rahmen eines öffentlichen Hearings gemäß § 37a Abs. 1 Z 3 GOG-NR nahmen folgende Expertinnen und Experten Stellung:')).toContain('oral')
  })

  it('the Petitionsausschuss\'s Anhörung (1632 d.B. XXVII)', () => {
    const lead = 'Zu den Petitionen Nr. 28, 77, 80, 88 und 90 wurde in der Sitzung am 30. Juni 2022 eine Anhörung gem. § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 der Geschäftsordnung des Nationalrates unter Beteiligung folgender Auskunftspersonen abgehalten:'
    expect(kindsOf(lead)).toContain('oral')
  })

  it('a Rechnungshof-Unterausschuss that questioned Auskunftspersonen (1024 d.B. XXVII)', () => {
    expect(kindsOf('Im Rahmen des gegenständlichen Verlangens wurden insgesamt 11 Sitzungen abgehalten in denen 21 Auskunftspersonen befragt wurden.')).toContain('oral')
  })

  it('an Auskunftsperson present at the sitting', () => {
    expect(kindsOf('Als Auskunftsperson war der Rektor einer Universität anwesend.')).toContain('oral')
  })
})

describe('what is not a hearing', () => {
  it('a motion for one that failed (757, 2296 d.B. XXVII)', () => {
    for (const text of [
      'Ein Antrag auf Einholung von schriftlichen Stellungnahmen gemäß § 40 Absatz 1 der Geschäftsordnung fand keine Mehrheit.',
      'Ferner wurde ein Antrag auf Durchführung einer Ausschussbegutachtung gem. § 40 Abs. 1 GOG-NR abgelehnt.',
      'Der Antrag der Abgeordneten, ein öffentliches Hearing abzuhalten, wurde abgelehnt.',
    ]) {
      expect(kindsOf(text)).toEqual(['rejected'])
      expect(reportHeardPersons(report(text))).toBe(false)
    }
  })

  it('§ 40 GOG-NR and nothing else (1024 d.B. XXVII)', () => {
    const text = 'Anlässlich der 2. Sitzung des Ständigen Unterausschusses in der XXVII. GP am 8. Jänner 2021 befasste sich dieser erstmalig mit dem gegenständlichen Prüfverlangen und haben gemäß § 40 Abs. 1 GOG einstimmig folgende Beschlüsse gefasst.'
    expect(kindsOf(text)).toEqual(['unclear'])
    expect(reportHeardPersons(report(text))).toBe(false)
  })

  it('the written Ausschussbegutachtung (2010 d.B. XXVII)', () => {
    const text = 'Der Verhandlungsgegenstand wurde einer Ausschussbegutachtung gemäß § 40 Abs. 1 GOG-NR unterzogen. Die eingelangten Stellungnahmen wurden auf der Website des Parlaments veröffentlicht.'
    expect(kindsOf(text)).toEqual(['written'])
    expect(reportHeardPersons(report(text))).toBe(false)
  })

  it('„Auskunftsperson" in a law\'s text (112 d.B. XXVII, an AVG provision)', () => {
    const text = 'Diese Regelung soll insbesondere für mündliche Verhandlungen und Vernehmungen gelten, aber auch für vergleichbare Verfahrenshandlungen der Behörde (arg. ‚und dergleichen‘). In Betracht kommen etwa die öffentliche Erörterung im Großverfahren (§ 44c AVG) oder formlose mündliche Befragungen von ‚Auskunftspersonen‘ uam.'
    expect(reportHeardPersons(report(text))).toBe(false)
  })

  it('a Volksbegehren\'s own text quoted in its report (2447 d.B. XXVII)', () => {
    const text = 'Weil der Öffentlichkeit die Befragungen von zumindest jenen Auskunftspersonen, welche Personen des öffentlichen Interesses sind, in Bild und Ton zur Verfügung zu stellen sind.“'
    expect(reportHeardPersons(report(text))).toBe(false)
  })

  it('the Untersuchungsausschuss, singular and plural', () => {
    expect(kindsOf('Der Untersuchungsausschuss hat die Auskunftsperson in seiner Sitzung befragt.')).not.toContain('oral')
    expect(kindsOf('Die Befragung von Auskunftspersonen in Untersuchungsausschüssen soll in seiner Sitzung öffentlich sein.')).not.toContain('oral')
  })

  it('an Anhörungsrecht in the Erläuterungen', () => {
    expect(reportHeardPersons(report('Dem Beschuldigten ist vor der Entscheidung ein Anhörungsrecht einzuräumen.'))).toBe(false)
  })

  it('a report that does not mention any of it', () => {
    expect(reportHeardPersons(report('Der Ausschuss hat die gegenständliche Regierungsvorlage in seiner Sitzung am 3. März 2025 in Verhandlung genommen.'))).toBe(false)
  })
})

describe('a Sammelbericht counts for the items its hearing names', () => {
  // 742 d.B. XXVII names both kinds, 2169 d.B. „bzw." between them.
  const both = report('Zu den Bürgerinitiativen Nr. 26 und 25 sowie zu den Petitionen Nr. 22, 37 und 43 wurde in der Sitzung am 17. März 2021 eine Anhörung gem. § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 der Geschäftsordnung des Nationalrates unter Beteiligung folgender Auskunftspersonen abgehalten:', guest('Erika Musterfrau'))

  it('by kind and number in the lead-in', () => {
    expect(reportHeardPersons(both, { ityp: 'BI', inr: 25 })).toBe(true)
    expect(reportHeardPersons(both, { ityp: 'PET', inr: 22 })).toBe(true)
    expect(reportHeardPersons(both, { ityp: 'PET', inr: 43 })).toBe(true)
  })

  it('never for another item of the report, nor across kinds', () => {
    expect(reportHeardPersons(both, { ityp: 'PET', inr: 25 })).toBe(false)
    expect(reportHeardPersons(both, { ityp: 'BI', inr: 22 })).toBe(false)
    expect(reportHeardPersons(both, { ityp: 'PET', inr: 9 })).toBe(false)
    // Without an item the report as a whole recorded a hearing.
    expect(reportHeardPersons(both)).toBe(true)
  })

  it('„1/BI", not the predecessor of another period (65 d.B. XXVIII)', () => {
    const html = report('Zur neu verteilten Bürgerinitiative 1/BI (25/BI XXVII. GP) und weiteren Verhandlungsgegenständen wurde in der Sitzung des Ausschusses für Petitionen und Bürgerinitiativen am 17. März 2021 eine Anhörung gem. § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 GOG-NR unter Beteiligung folgender Auskunftspersonen abgehalten:')
    expect(reportHeardPersons(html, { ityp: 'BI', inr: 1 })).toBe(true)
    expect(reportHeardPersons(html, { ityp: 'BI', inr: 25 })).toBe(false)
  })

  it('by the agenda items of its guest list (274 d.B. XXVIII), never by a name inside it', () => {
    const html = report(
      'In der Sitzung am 23. Oktober 2025 hat der Ausschuss für Petitionen und Bürgerinitiativen eine Anhörung gemäß § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 Geschäftsordnungsgesetz des Nationalrates unter Beteiligung folgender Auskunftspersonen abgehalten:',
      'TOP 1: 6/PET: „Eine Petition“',
      guest('Dr. Erika Musterfrau'),
      'TOP 2: 3/BI: „Eine Bürgerinitiative“',
      guest('Max Mustermann, Petition Nr. 12 betreffend'),
      'In den Debatten zu diesen Bürgerinitiativen und Petitionen meldeten sich die Abgeordneten der Klubs zu Wort, deren Ausführungen hier über dreihundert Zeichen lang sind, damit der Absatz als Prosa gilt und die Liste der Gäste davor endet; was danach kommt, gehört zu keiner Anhörung mehr, auch wenn eine Zeile wie die folgende wieder mit TOP beginnt.',
      'TOP 3: 7/PET: „Eine Petition, über die später beraten wurde“',
    )
    expect(reportHeardPersons(html, { ityp: 'PET', inr: 6 })).toBe(true)
    expect(reportHeardPersons(html, { ityp: 'BI', inr: 3 })).toBe(true)
    expect(reportHeardPersons(html, { ityp: 'PET', inr: 12 })).toBe(false)
    expect(reportHeardPersons(html, { ityp: 'PET', inr: 7 })).toBe(false)
  })
})

describe('the report and its document', () => {
  it('reads paragraphs as plain text, empty ones dropped', () => {
    expect(reportParagraphs('<p class=MsoNormal>Der&nbsp;<b>Ausschuss</b></p><p class=MsoNormal>&nbsp;</p>')).toEqual([{ cls: 'MsoNormal', text: 'Der Ausschuss' }])
  })

  it('takes the „Berichterstattung" document, else „Bericht…", else the first', () => {
    const doc = (title: string) => ({ title, formats: [{ type: 'html' as const, url: `https://www.parlament.gv.at/dokument/${title}` }] })
    expect(reportDocumentOf([doc('Gesetzestext'), doc('Berichterstattung')])?.title).toBe('Berichterstattung')
    expect(reportDocumentOf([doc('Gesetzestext'), doc('Bericht des Ausschusses')])?.title).toBe('Bericht des Ausschusses')
    expect(reportDocumentOf([doc('Gesetzestext')])?.title).toBe('Gesetzestext')
    expect(reportDocumentOf([])).toBeNull()
  })

  it('knows a Nationalrat report by its address, and nothing else', () => {
    expect(reportItemOf('https://www.parlament.gv.at/gegenstand/XXVII/I/2420')).toEqual({ gp: 'XXVII', inr: 2420 })
    expect(reportItemOf('https://www.parlament.gv.at/gegenstand/BR/BRA/7765')).toBeNull()
    expect(reportItemOf('https://example.org/gegenstand/XXVII/I/2420')).toBeNull()
    expect(reportItemOf(null)).toBeNull()
  })
})
