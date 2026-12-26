import { describe, expect, it } from 'vitest'
import { lawBlocksFromPdfPages } from '../server/utils/laender/draftPdfLaw'
import { diffLandDraft, landDraftUnits, packageChanges } from '../server/utils/laender/landLawDiff'
import { lgblUnits } from '../server/utils/laender/lgblUnits'
import { draftByContent, draftCandidates, draftDocument, draftExplanationsDocument, draftSource, isMailTitle, notADraft, repairMacRoman, repairMisreadFonts, type TextRun } from '../server/utils/laender/texts/read'

/* Pages as the PDF's text layer gives them: one string per page, a line per
   printed line, „Seite n" on top. The texts are built for the rules, each
   after a real draft. */
const page = (...lines: string[]) => lines.join('\n')
const ids = (pages: string[]) => landDraftUnits(pages)!.map((u) => `${(u.articleNumber ?? '').split(' ').slice(0, 2).join(' ')} ${u.id}`)

describe('lawBlocksFromPdfPages — a Land draft from its PDF', () => {
  it('starts at the enacting clause, past the explanations in front', () => {
    const pages = [
      page('Begutachtungsentwurf', 'A. Allgemeiner Teil', '1. Anlass: die Richtlinie wird umgesetzt.'),
      page('Seite 2', 'Landesgesetz, mit dem das Oö. X-Gesetz geändert wird', 'Der Oö. Landtag hat beschlossen:', 'Artikel I',
        'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', '1. § 2 lautet:', '„§ 2', '(1) Text.“'),
    ]
    expect(ids(pages)).toEqual(['Artikel I Z1'])
  })

  it('reads the Artikel title as part of its heading, and never the clause of an untitled one', () => {
    const titled = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Änderung des Oö. X-Gesetzes', 'Das Oö. X-Gesetz wird wie folgt geändert:', '1. § 1 entfällt.')])!
    expect(titled.find((b) => b.kind === 'article')!.text).toBe('Artikel I Änderung des Oö. X-Gesetzes')
    const untitled = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. Sozialberufegesetz (Oö. SBG), LGBl. Nr. 63/2008, in der Fassung des Landesgesetzes', 'LGBl. Nr. 49/2017, wird wie folgt geändert:', '1. § 1 entfällt.')])!
    expect(untitled.find((b) => b.kind === 'article')!.text).toBe('Artikel I')
  })

  it('keeps a quoted list’s numbers in the payload', () => {
    const pages = [page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. § 3 lautet:', '„§ 3', '(1) Zu bestellen sind', '1. die Leiterin,', '2. die Stellvertreterin.“', '2. § 4 entfällt.')]
    expect(ids(pages)).toEqual(['Artikel I Z1', 'Artikel I Z2'])
  })

  it('survives a quote opened twice: the next number saying what it does (16120)', () => {
    const pages = [page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. § 4 erhält folgende Überschrift: „§ 4 „Auswahlverfahren“', '2. Im § 5 wird das Wort „a“ durch „b“ ersetzt.', '3. § 6 entfällt.')]
    expect(ids(pages)).toEqual(['Artikel I Z1', 'Artikel I Z2', 'Artikel I Z3'])
  })

  it('opens an instruction where the PDF dropped the space after its number (16120)', () => {
    const pages = [page('Der Oö. Landtag hat beschlossen:', 'Artikel II', 'Das Oö. Y-Gesetz wird wie folgt geändert:',
      '1. Die §§ 6 und 7 entfallen.', '2.Im § 8 wird das Wort „x“ gestrichen.')]
    expect(ids(pages)).toEqual(['Artikel II Z1', 'Artikel II Z2'])
  })

  it('takes no numbered table row of the payload for an instruction: the sequence must go on', () => {
    const pages = [page('Der Salzburger Landtag hat beschlossen:', 'Artikel I', 'Die Verordnung wird geändert wie folgt:',
      '1. In der Anlage lautet die Tabelle:', 'Modellfunktion Anforderung', '46. Operationstechnische Assistenz 1 hoch', '47. Operationstechnische Assistenz 2 mittel',
      '2. § 4 entfällt.', '3. § 5 entfällt.')]
    expect(ids(pages)).toEqual(['Artikel I Z1', 'Artikel I Z2', 'Artikel I Z3'])
  })

  it('keeps an instruction wrapped where its next line opens with a cited § or a date: the line above runs on (16118, 16120, Tirol 730; 21.11.2026)', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. Im § 2 Abs. 1, § 27 Abs. 3 Z 5, Abs. 4 und Abs. 7 Z 1,', '§ 29 Abs. 4 und § 31 Abs. 1 wird jeweils das Wort „Beeinträchtigungen“ durch das Wort „Behinderungen“ ersetzt.',
      '2. Im § 8 wird die Wortfolge „auf Grund des Geschlechts“ durch die Wortfolge „aus einem der im', '§ 3 Abs. 1 genannten Gründe“ ersetzt.',
      '3. Im § 42a Abs. 1 wird die Wortfolge „für den Zeitraum vom 1. September des Vorjahres bis zum', '31. August des aktuellen Jahres“ durch die Wortfolge „für das laufende Kalenderjahr“ ersetzt.',
      '4. § 5 lautet:', '„§ 5', '(1) Die Behörde entscheidet nach', '§ 3 Abs. 2.“')])!
    expect(blocks.filter((b) => b.kind !== 'article').map((b) => `${b.kind} ${b.text.slice(0, 12)}`)).toEqual([
      'ziff Der Oö. Land', 'ziff Das Oö. X-Ge', 'novao 1. Im § 2 Ab', 'novao 2. Im § 8 wi', 'novao 3. Im § 42a ', 'novao 4. § 5 laute', 'ziff „§ 5', 'ziff (1) Die Behö',
    ])
    expect(blocks.find((b) => b.text.startsWith('3.'))!.text).toContain('bis zum 31. August des aktuellen Jahres“ durch')
  })

  it('counts instructions on from a first one numbered „0." (Salzburg 35591; 21.11.2026)', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Salzburger Landtag hat beschlossen:', 'Das Salzburger Grundversorgungsgesetz wird wie folgt geändert:',
      '0. Im § 2 Abs 1 lautet die Z 2:', '„2. Personen mit besonderen Bedürfnissen,“', '1. Im § 4 werden folgende Änderungen vorgenommen:', '1.1. Die Z 1 lautet:', '„1. Fremde: Menschen;“', '2. § 5 entfällt.')])!
    expect(blocks.filter((b) => b.kind === 'novao').map((b) => b.text.slice(0, 2))).toEqual(['0.', '1.', '2.'])
  })

  it('still opens a numbered item after a line ending in „und" or a comma: a list goes on', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. § 3 lautet:', '„§ 3', '(1) Zu bestellen sind', '1. die Leiterin,', '2. die Stellvertreterin und', '3. der Kassier.“')])!
    expect(blocks.filter((b) => /^\d\. d/.test(b.text)).map((b) => b.text)).toEqual(['1. die Leiterin,', '2. die Stellvertreterin und', '3. der Kassier.“'])
  })

  it('takes a single unnumbered instruction under the clause as the first (16039)', () => {
    const pages = [page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. Feuerwehrgesetz 2015 wird wie folgt geändert:',
      '§ 6 Abs. 1 letzter Satz lautet:', '„Die Kosten trägt die Gemeinde.“', 'Artikel II', 'Inkrafttreten', 'Dieses Landesgesetz tritt in Kraft.')]
    expect(ids(pages)).toEqual(['Artikel I Z1'])
  })

  it('leaves out a quoted division heading and table-of-contents entries, as the RIS parser does', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. Im Inhaltsverzeichnis werden folgende Einträge eingefügt:', '„4. HAUPTSTÜCK FRÜHE FÖRDERUNG', '§ 50a Ziel', '§ 50b Leistungen der', 'Förderung“',
      '2. Nach § 7 wird folgender 4a. Abschnitt eingefügt:', '„4a. Abschnitt', 'Gleichbehandlungs-', 'stelle', '§ 7a', '(1) Text.“')])!
    const text = blocks.map((b) => b.text).join(' | ')
    expect(text).not.toMatch(/HAUPTSTÜCK|§ 50a|Förderung“|Abschnitt Gleich/)
    expect(text).toContain('§ 7a')
    // And the quote the dropped lines closed is closed: instruction 2 opened.
    expect(blocks.filter((b) => b.kind === 'novao')).toHaveLength(2)
  })

  it('takes a line opening with „lit." for text, not for a Roman division heading (ooe-2025-16101 § 12 Abs. 1, 12.11.2026)', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. Sozialhilfe-Ausführungsgesetz wird wie folgt geändert:',
      '1. § 12 Abs. 1 lautet:', '„(1) Voraussetzung für die Leistung der Sozialhilfe ist insbesondere',
      'b) die aktive Arbeitssuche durch Bewerbungen von sich aus unabhängig von den Pflichten nach',
      'lit. a,',
      'c) die Bereitschaft, die für die Vermittelbarkeit am österreichischen Arbeitsmarkt erforderlichen',
      'Sprachkenntnisse zu erwerben,',
      'd) die Teilnahme an Maßnahmen der Hilfe zur Arbeit gemäß § 18 Abs. 1 Oö. SHG 1998 sowie',
      'e) die Inanspruchnahme einer Begleitung.“',
      '2. § 13 entfällt.')])!
    const text = blocks.map((b) => b.text).join(' | ')
    expect(text).toContain('nach lit. a, c) die Bereitschaft')
    expect(text).toContain('e) die Inanspruchnahme einer Begleitung.“')
    expect(blocks.filter((b) => b.kind === 'novao')).toHaveLength(2)
  })

  it('keeps a wrapped cross-reference and a table row that open with a Roman numeral (Stmk. Baugesetz § 97, Salzburg 34402)', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', 'Artikel I', 'Das X-Gesetz wird wie folgt geändert:',
      '1. § 97 lautet:', '„§ 97', 'Für Gebäude hat die Behörde Erleichterungen gegenüber den Vorschriften des',
      'I. Teiles dieses Hauptstückes zuzulassen, wenn die Einhaltung dieser Vorschriften unter Berücksichtigung',
      'der Eigenart des Gebäudes entbehrlich ist.“',
      '2. Die Anlage lautet:', '„Gehaltsstufe Verwendungsgruppe D C B A', 'I. Dienstklasse', '1 2.221,40 2.287,90 - -', 'II. Dienstklasse', '1 2.370,60 2.490,40 2.490,40 -“')])!
    const text = blocks.map((b) => b.text).join(' | ')
    expect(text).toContain('des I. Teiles dieses Hauptstückes zuzulassen')
    expect(text).toContain('der Eigenart des Gebäudes entbehrlich ist.“')
    expect(text).toContain('I. Dienstklasse 1 2.221,40 2.287,90 - - II. Dienstklasse 1 2.370,60')
  })

  it('still leaves out a Roman division heading and its title: „IVa. Umsetzungshinweis, …", „VIIa. ABSCHNITT", „V. ABSCHNITT"', () => {
    // Salzburg's Benützungsgebührengesetz-Novelle, as its PDF prints it.
    const salzburg = lawBlocksFromPdfPages([page('Der Salzburger Landtag hat beschlossen:', 'Artikel I', 'Das Benützungsgebührengesetz wird geändert wie folgt:',
      '1. Der IVa. Abschnitt lautet:', '„IVa. Umsetzungshinweis, Verweisungen auf Unionsrecht, Verweisungen auf Bundesrecht',
      'Umsetzungshinweis, Verweisungen auf Unionsrecht', '§ 14c', '(1) Durch dieses Gesetz wird die Richtlinie umgesetzt.“', '2. § 15 entfällt.')])!
    const text = salzburg.map((b) => b.text).join(' | ')
    expect(text).not.toMatch(/IVa\. Umsetzungshinweis|\| Umsetzungshinweis, Verweisungen/)
    expect(text).toContain('§ 14c')
    expect(salzburg.filter((b) => b.kind === 'novao')).toHaveLength(2)
    for (const heading of ['„VIIa. ABSCHNITT', '„V. ABSCHNITT']) {
      const blocks = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', 'Artikel I', 'Das X-Gesetz wird wie folgt geändert:',
        '1. Nach § 40 wird eingefügt:', heading, 'Sonderbestimmungen', '§ 41', '(1) Text.“')])!
      expect(blocks.map((b) => b.text).join(' | ')).not.toMatch(/ABSCHNITT|Sonderbestimmungen/)
    }
  })

  it('keeps a cross-reference to a division wrapped onto its own line: running text goes on in lower case (Tirol 2026-135 §§ 7, 86, 15.11.2026)', () => {
    const passed = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', '§ 7', 'Ausschreibung',
      '(1) Die Ausschreibung darf keine Anmerkungen enthalten, die auf ein bestimmtes Geschlecht schließen lassen. Soweit jedoch Förderungsmaßnahmen nach dem',
      '4. Unterabschnitt geboten sind, ist in der Ausschreibung darauf hinzuweisen. Weiters sind in der',
      'Ausschreibung für höhere Verwendungen und Funktionen Frauen zur Bewerbung besonders zu ermuntern.',
      '(2) Text.')])!
    const text = passed.map((b) => b.text).join(' ')
    expect(text).toContain('nach dem 4. Unterabschnitt geboten sind, ist in der Ausschreibung darauf hinzuweisen.')
    expect(text).toContain('Frauen zur Bewerbung besonders zu ermuntern.')
    const vorlage = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', '§ 86', 'Datenverarbeitung',
      '(1) Die Gemeinden dürfen folgende Daten verarbeiten, sofern diese Daten für die Erfüllung der ihnen nach dem',
      '2. Hauptstück dieses Gesetzes obliegenden Aufgaben jeweils erforderlich sind: Identifikationsdaten,',
      'Erreichbarkeitsdaten, Daten über Aus- und Weiterbildung.',
      '(2) Text.')])!
    expect(vorlage.map((b) => b.text).join(' ')).toContain('nach dem 2. Hauptstück dieses Gesetzes obliegenden Aufgaben jeweils erforderlich sind: Identifikationsdaten, Erreichbarkeitsdaten, Daten über Aus- und Weiterbildung.')
  })

  it('still leaves out a division heading — bare, titled, quoted, in capitals, without a space — and its title lines', () => {
    for (const heading of ['4. Abschnitt', '1. Abschnitt Dienstrecht und Organisationsrecht', '„2. Teil Gesundheitsbereich', 'V. ABSCHNITT', '2. ABSCHNITT 2. ABSCHNITT', '6.Abschnitt', '3. Hauptstück']) {
      const blocks = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', '§ 1', 'Ziel', 'Dieses Gesetz regelt die Gleichbehandlung.',
        heading, 'Sonderbestimmungen', '§ 2', 'Geltung', '(1) Text.')])!
      const text = blocks.map((b) => b.text).join(' | ')
      expect(text, heading).not.toMatch(/Abschnitt|ABSCHNITT|Teil|Hauptstück|Sonderbestimmungen/)
      expect(text, heading).toContain('(1) Text.')
    }
  })

  it('ends the law at a Vorblatt after it, as at the Erläuterungen (Burgenland 85a6a5d5, 15.11.2026)', () => {
    for (const heading of ['Vorblatt', 'Vorblatt und Erläuterungen zur Änderung des Steiermärkischen X-Gesetzes']) {
      const blocks = lawBlocksFromPdfPages([page('Auf Grund des § 22e Bgld. RPG 2019 wird verordnet:',
        'Die Verordnung, LGBl. Nr. 47/2023, wird wie folgt geändert:', '1. § 1 lautet:', '„§ 1 Allgemeines',
        '(1) Die Abgabe beträgt 3 000 Euro.“', '2. § 2 entfällt.'),
      page(heading, 'Problem:', 'Die Abgabe betrifft die überörtliche Raumplanung.', 'Ziel:', 'Eine Bemessungsgrundlage.')])!
      const text = blocks.map((b) => b.text).join(' | ')
      expect(text, heading).toContain('2. § 2 entfällt.')
      expect(text, heading).not.toMatch(/Vorblatt|Problem|Raumplanung|Ziel/)
    }
  })

  it('reads on past the word „Vorblatt" in the law\'s own sentences', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Landtag hat beschlossen:', '§ 1', 'Kosten',
      '(1) Die Kosten sind wie im', 'Vorblatt zu beziffern; siehe Vorblatt.', '(2) Text.', '§ 2', 'Inkrafttreten', 'Dieses Gesetz tritt in Kraft.')])!
    const text = blocks.map((b) => b.text).join(' | ')
    expect(text).toContain('(1) Die Kosten sind wie im Vorblatt zu beziffern; siehe Vorblatt.')
    expect(text).toContain('Dieses Gesetz tritt in Kraft.')
  })

  it('reads the law past a Vorblatt in front of it', () => {
    const blocks = lawBlocksFromPdfPages([page('Vorblatt', 'Problem:', 'Die Abgabe betrifft die Raumplanung.'),
      page('Der Landtag hat beschlossen:', '§ 1', 'Ziel', 'Dieses Gesetz regelt die Abgabe.', '§ 2', 'Inkrafttreten', 'Dieses Gesetz tritt in Kraft.')])!
    const text = blocks.map((b) => b.text).join(' | ')
    expect(text).toContain('Dieses Gesetz regelt die Abgabe.')
    expect(text).toContain('Dieses Gesetz tritt in Kraft.')
    expect(text).not.toMatch(/Vorblatt|Problem/)
  })

  it('joins a word split at the line end, and keeps a compound and a suspended part', () => {
    const blocks = lawBlocksFromPdfPages([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz wird wie folgt geändert:',
      '1. Im § 1 wird die Gleich-', 'behandlung im Oö. Agrarrecht-', 'Organisationsgesetz für die Land-', 'und Forstwirtschaft geregelt.')])!
    expect(blocks.at(-1)!.text).toBe('1. Im § 1 wird die Gleichbehandlung im Oö. Agrarrecht-Organisationsgesetz für die Land- und Forstwirtschaft geregelt.')
  })

  it('keeps a table value printed on a line of its own, and drops a bare number only at a page\'s edge (Salzburg 34234 § 130, 19.11.2026)', () => {
    const pages = [
      page('3', 'Der Salzburger Landtag hat beschlossen:', '§ 130', 'Zulagen', '(1) Die Zulage beträgt in Prozent:', 'Stufe A', '100', 'Stufe B', '60', 'Stufe C', '35', '4'),
      page('5', '(2) Text.'),
    ]
    const text = lawBlocksFromPdfPages(pages)!.map((b) => b.text).join(' | ')
    expect(text).toContain('Stufe A 100 Stufe B 60 Stufe C 35')
    expect(text).not.toMatch(/35 4|\| 5|^3 /)
    // Between two PDFs a changed cell is a change, not two values dropped alike.
    const other = [page(...pages[0]!.split('\n').map((l) => (l === '60' ? '80' : l))), pages[1]!]
    expect(diffLandDraft(landDraftUnits(pages)!, landDraftUnits(other)!).map((u) => u.change)).toEqual(['changed'])
  })

  it('drops Salzburg\'s running head wrapped onto two lines, and on a network path (33547; a 2024 draft)', () => {
    const law = (...head: string[]) => lawBlocksFromPdfPages([page('Der Salzburger Landtag hat beschlossen:', '§ 1', 'Höchstsätze', '(1) Der Tagsatz beträgt 35,82 Euro.', ...head, '(2) Das Format .docx ist zulässig.')])!.map((b) => b.text).join(' | ')
    expect(law('Q:\\2003\\GESETZ-BEARBEITEN-AKTUELL\\L-Tarifobergrenzen-Verordnung für', '2026.docx \\ 27.11.2025 07:29:00')).not.toMatch(/GESETZ-BEARBEITEN|27\.11\.2025/)
    expect(law('\\\\land-sbg\\daten\\Desktop\\A-Volksbefragungsgesetz Nov 24.docx \\ 08.05.2024 09:34:00')).not.toMatch(/land-sbg|Volksbefragungsgesetz/)
    expect(law()).toContain('(2) Das Format .docx ist zulässig.')
  })

  it('drops Kärnten\'s session stamp at a page\'s head, from the Artikel\'s title and from an instruction (ktn-104907-2025-32, Vorlage pages 1–2 and 4–5, 20.11.2026)', () => {
    const vorlage = (stamp: string[]) => [
      page(...stamp, '1 von 20', 'Regierungsvorlage', 'Gesetz vom ………….…….., mit dem die Kärntner Landesverfassung,', 'Der Landtag von Kärnten hat beschlossen:', 'Artikel II', 'Änderung des Kärntner Dienstrechtsgesetzes 1994'),
      page(...stamp, '2 von 20', 'Das Kärntner Dienstrechtsgesetz 1994 – K-DRG 1994, LGBl. Nr. 71, zuletzt in der Fassung des',
        'Gesetzes LGBl. Nr. 43/2026, wird wie folgt geändert:', '1. In § 4 Abs. 1 wird jeweils das Zitat „§ 3 Abs. 2“ durch das Zitat', '„§ 3 Abs. 4“ ersetzt.',
        '2. In § 5 Abs. 2 wird der letzte Satz durch folgende Bestimmungen ersetzt:', '„§ 10f Abs. 1 bis 5 gelten sinngemäß.“'),
      page(...stamp, '3 von 20', '3. § 5 Abs. 4 lautet:', '„(4) § 10g Abs. 1 und 2, Abs. 3 letzter Satz, Abs. 4 bis 7 sowie § 10h gelten sinngemäß.“'),
    ]
    const units = landDraftUnits(vorlage(['REG.SITZG.']))!
    expect(units.map((u) => `${u.article} ${u.id} ${u.text}`).join(' | ')).not.toMatch(/SITZG/)
    expect(units).toEqual(landDraftUnits(vorlage([]))!)
    // The other two spellings the cached Vorlagen print.
    for (const stamp of ['REG.SITZG', 'REG-SITZG.']) expect(landDraftUnits(vorlage([stamp]))).toEqual(units)
    // Only at the head: the same line inside a page is not furniture by its place.
    const inside = lawBlocksFromPdfPages([page('Gesetz vom ………….…….., mit dem die Kärntner Landesverfassung,', 'Der Landtag von Kärnten hat beschlossen:', 'Artikel I', 'Das Gesetz wird wie folgt geändert:', '1. § 1 lautet:', 'REG.SITZG.', '„§ 1 Text.“')])!
    expect(inside.map((b) => b.text).join(' ')).toContain('REG.SITZG.')
  })

  // Tirol 2026-278 (12.12.2026): „zuletzt geändert durch" cites an earlier act; it does not
  // say what the paragraph does, so the quoted list's „4." stays an item of instruction 3.
  it('keeps a quoted list of laws, each cited with its last amendment, inside its instruction', () => {
    const pages = [page('Gesetz vom …, mit dem das Tiroler X-Gesetz geändert wird', 'Der Landtag hat beschlossen:', 'Artikel 1',
      'Das Tiroler X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:',
      '1. § 2 lautet:', '„§ 2', 'Text.“',
      '2. § 3 lautet:', '„§ 3', 'Text.“',
      '3. § 126a Abs. 2 hat zu lauten:', '„(2) Verweisungen beziehen sich auf die im Folgenden angeführte Fassung:',
      '1. Schulorganisationsgesetz, BGBl. Nr. 242/1962, zuletzt geändert durch das Gesetz BGBl. I', 'Nr. 2/2026,',
      '4. Schulpflichtgesetz 1985, BGBl. Nr. 76/1985, zuletzt geändert durch das Gesetz BGBl. I', 'Nr. 117/2025,',
      '5. Schulzeitgesetz 1985, BGBl. Nr. 77/1985, geändert durch das Gesetz BGBl. I Nr. 96/2022.“',
      '4. § 127 entfällt.')]
    expect(ids(pages)).toEqual(['Artikel 1 Z1', 'Artikel 1 Z2', 'Artikel 1 Z3', 'Artikel 1 Z4'])
    expect(landDraftUnits(pages)![2]!.text).toMatch(/5\. Schulzeitgesetz 1985.*96\/2022\.“$/)
  })

  it('says null where no enacting clause marks a legal text', () => {
    expect(lawBlocksFromPdfPages([page('Erläuterungen', 'Allgemeiner Teil')])).toBeNull()
  })

  it('reads a new law § by §, past a contents list that prints its §§ the same way (16053)', () => {
    const units = landDraftUnits([page('Landesgesetz über die Jagd', 'Der Oö. Landtag hat beschlossen:', 'INHALTSVERZEICHNIS',
      '§ 1', 'Ziel', '§ 2', 'Begriffe', '§ 1', 'Ziel', 'Dieses Landesgesetz regelt die Jagd.', '§ 2', 'Begriffe',
      '(1) Im Sinn dieses Landesgesetzes', 'bedeutet Wild: …')])!
    expect(units.map((u) => [u.id, u.heading, u.text])).toEqual([
      ['§1', 'Ziel', 'Dieses Landesgesetz regelt die Jagd.'],
      ['§2', 'Begriffe', '(1) Im Sinn dieses Landesgesetzes bedeutet Wild: …'],
    ])
    expect(units[0]!.article).toBe('Landesgesetz über die Jagd')
  })

  it('reads a § cited at a line\'s end and wrapped onto its own line as the sentence\'s end, not a § (Salzburg 34234 § 81, 19.11.2026)', () => {
    const lines = (...cut: string[]) => [page('Gesetz vom …… über das Dienstrecht', 'Der Salzburger Landtag hat beschlossen:', 'Dienstbeginn', '§ 81',
      '(1) Das Dienstverhältnis beginnt mit der erstmaligen Ernennung durch die Landesregierung.', ...cut,
      '(3) Im Ernennungsbescheid sind die Modellstelle und die Planstelle anzuführen.', 'Abweichungen', '§ 82', '(1) Für Beamtinnen gilt Abweichendes.')]
    const wrapped = landDraftUnits(lines('(2) Die Erfordernisse für die erstmalige Ernennung entsprechen den Aufnahmevoraussetzungen gemäß', '§ 8.'))!
    const whole = landDraftUnits(lines('(2) Die Erfordernisse für die erstmalige Ernennung entsprechen den Aufnahmevoraussetzungen gemäß § 8.'))!
    expect(wrapped.map((u) => u.id)).toEqual(['§81', '§82'])
    expect(wrapped.map((u) => u.text)).toEqual(whole.map((u) => u.text))
    expect(diffLandDraft(wrapped, whole).map((u) => `${u.id} ${u.change}`)).toEqual(['§81 unchanged', '§82 unchanged'])
    // A § title above its „§ 1" ends in a noun: still a §.
    expect(landDraftUnits([page('Der Salzburger Landtag hat beschlossen:', 'Ziel', '§ 1', 'Dieses Gesetz regelt das Dienstrecht.', 'Begriffsbestimmungen', '§ 2', '(1) Text.')])!.map((u) => u.id)).toEqual(['§1', '§2'])
  })
})

describe('diffLandDraft — the draft against the Landesgesetzblatt', () => {
  /* The Landesgesetzblatt's RIS XML as it sets one Novelle: the Artikel as
     `art`, the clause, instructions as `novao1`, the opening quote of a
     quoted § in an element of its own. */
  const xml = (...instructions: string[]) => `<?xml version="1.0" encoding="utf-8"?><risdok xmlns="http://www.bka.gv.at"><nutzdaten><abschnitt>
    <absatz typ="promkleinlsatz">Der Oö. Landtag hat beschlossen:</absatz>
    <ueberschrift typ="art" halign="c">Artikel I<br />Änderung des Oö. X-Gesetzes</ueberschrift>
    <absatz typ="promkleinlsatz">Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:</absatz>
    ${instructions.map((i) => `<absatz typ="novao1">${i}</absatz>`).join('')}
  </abschnitt></nutzdaten></risdok>`

  const draft = [page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Änderung des Oö. X-Gesetzes', 'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:',
    '1. Im § 2 wird das Wort „zugleich Vorsitzende“ durch das Wort „Leiterin“ ersetzt.', '2. § 4 entfällt.', '3. Im § 5 wird das Wort „Median-', 'Entgelthöhe“ eingefügt.')]

  it('reports what changed, and nothing for a quote or a split compound', () => {
    const units = diffLandDraft(landDraftUnits(draft)!, lgblUnits(xml(
      '1. Im § 2 wird das Wort "zugleich Vorsitzende" durch das Wort "Leiterin" ersetzt.',
      '2. § 4 lautet: "§ 4 (1) Neu."',
      '3. Im § 5 wird das Wort "Median- Entgelthöhe" eingefügt.',
    )))
    // „§ 4 entfällt" against „§ 4 lautet: …": the same place, now one
    // changed instruction (the address pass).
    expect(units.map((u) => [u.id, u.change])).toEqual([['Z1', 'unchanged'], ['Z2', 'changed'], ['Z3', 'unchanged']])
  })

  /** A Vorarlberg package: Artikel without a title, each amending one law. */
  const untitled = (...articles: string[][]) => landDraftUnits([page('Der Landtag hat beschlossen:', ...articles.flatMap((lines, i) =>
    [`Artikel ${['I', 'II', 'III', 'IV'][i]}`, 'Das X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', ...lines]))])!

  it('pairs untitled Artikel by what they say where one fell out and the later ones moved up (Vorarlberg 30112569, 26.12.2026)', () => {
    // The two neighbours address the same §§ by chance, so the numbers alone would hold them against each other.
    const texts = {
      a: ['1. Im § 3 Abs. 1 wird das Wort „Bescheid“ durch das Wort „Erkenntnis“ ersetzt.', '2. Der § 9 entfällt.'],
      b: ['1. Im § 3 Abs. 1 wird nach dem Wort „Gemeinde“ die Wortfolge „und das Land“ eingefügt.', '2. Der § 9 Abs. 5 entfällt.'],
      c: ['1. Im § 3 Abs. 1 wird das Wort „Akteneinsicht“ durch das Wort „Einsicht“ ersetzt.', '2. Im § 9 Abs. 2 wird das Wort „schriftlich“ durch die Wortfolge „in Textform“ ersetzt.'],
    }
    const units = diffLandDraft(untitled(texts.a, texts.b, texts.c), untitled(texts.a, texts.c))
    // The one dropped is gone; the one that moved up is held against itself, not against its neighbour.
    expect(units.map((u) => u.change)).toEqual(['unchanged', 'unchanged', 'removed', 'removed', 'unchanged', 'unchanged'])
    // Both stand under „Artikel II": the one dropped is no „dropped" Artikel of its own name, and is said all the same.
    expect(packageChanges(untitled(texts.a, texts.b, texts.c), untitled(texts.a, texts.c))).toEqual({ added: [], dropped: [], replaced: ['Artikel II'] })
  })

  it('names the one put in among untitled Artikel, under the number the next one left', () => {
    const [a, b, c, put] = ['Bescheid', 'Gemeinde', 'Akteneinsicht', 'Register'].map((word, i) => [`1. Im § ${i + 3} Abs. 1 entfällt das Wort „${word}“.`, `2. Im § ${i + 13} Abs. 2 wird nach dem Wort „${word}“ das Wort „schriftlich“ eingefügt.`])
    const draft = untitled(a!, b!, c!)
    const law = untitled(a!, put!, b!, c!)
    expect(diffLandDraft(draft, law).filter((u) => u.change !== 'unchanged').map((u) => [u.article, u.change])).toEqual([['Artikel II', 'inserted'], ['Artikel II', 'inserted']])
    expect(packageChanges(draft, law)).toEqual({ added: ['Artikel II'], dropped: [], replaced: [] })
    // The other way round the next one moves up to its number.
    expect(packageChanges(law, draft)).toEqual({ added: [], dropped: [], replaced: ['Artikel II'] })
  })

  it('leaves the numbers their pairs where a small Artikel\'s one instruction also stands in a large one', () => {
    const large = (last: string) => ['1. Der § 5 entfällt.', '2. Im § 6 wird das Wort „Bescheid“ durch das Wort „Erkenntnis“ ersetzt.', '3. Der § 7 Abs. 2 entfällt.',
      '4. Im § 8 wird das Wort „schriftlich“ durch die Wortfolge „in Textform“ ersetzt.', last]
    const units = diffLandDraft(
      untitled(['1. Der § 5 entfällt.'], large('5. Im § 9 wird die Zahl „30“ durch die Zahl „40“ ersetzt.')),
      untitled(['1. Der § 5 wird aufgehoben.'], large('5. Im § 9 wird die Zahl „30“ durch die Zahl „50“ ersetzt.')))
    expect(units.map((u) => [u.article, u.change])).toEqual([['Artikel I', 'changed'],
      ['Artikel II', 'unchanged'], ['Artikel II', 'unchanged'], ['Artikel II', 'unchanged'], ['Artikel II', 'unchanged'], ['Artikel II', 'changed']])
  })

  it('does not take an instruction\'s line for the law: „Der § 2 Abs. 1 lautet:" stands in any', () => {
    const units = diffLandDraft(
      untitled(['1. Der § 9 entfällt.'], ['1. Der § 2 Abs. 1 lautet:', '„(1) Die Gemeinde hat die Hunde zu erfassen.“']),
      untitled(['1. Der § 9 entfällt.'], ['1. Der § 2 Abs. 1 und 2 lautet:', '„(1) Die Gemeinde hat die Hunde zu erfassen. (2) Sie führt ein Verzeichnis.“'], ['1. Der § 2 Abs. 1 lautet:', '„(1) Der Campingplatz ist zu bewilligen.“']))
    expect(units.filter((u) => u.change === 'inserted').map((u) => u.article)).toEqual(['Artikel III'])
  })

  it('pairs „Artikel 1" of the PDF with „Artikel I" of the Landesgesetzblatt (Salzburg 32923)', () => {
    const arabic = landDraftUnits([page('Der Oö. Landtag hat beschlossen:', 'Artikel 1', 'Änderung des Oö. X-Gesetzes', 'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:',
      '1. Im § 2 wird das Wort „zugleich Vorsitzende“ durch das Wort „Leiterin“ ersetzt.', '2. § 4 entfällt.')])!
    const units = diffLandDraft(arabic, lgblUnits(xml('1. Im § 2 wird das Wort "zugleich Vorsitzende" durch das Wort "Leiterin" ersetzt.', '2. § 4 entfällt.')))
    expect(units.map((u) => [u.id, u.change])).toEqual([['Z1', 'unchanged'], ['Z2', 'unchanged']])
  })

  it('pairs a draft of one law with the Artikel of the package that holds it word for word (Salzburg 33388)', () => {
    const single = landDraftUnits([page('Gesetz vom ........, mit dem das Oö. X-Gesetz geändert wird', 'Der Oö. Landtag hat beschlossen:',
      'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', '1. Im § 2 wird das Wort „zugleich Vorsitzende“ durch das Wort „Leiterin“ ersetzt.', '2. § 4 entfällt.')])!
    const kundmachung = lgblUnits(xml('1. Im § 2 wird das Wort "zugleich Vorsitzende" durch das Wort "Leiterin" ersetzt.', '2. § 4 entfällt.').replace('</abschnitt>',
      '<ueberschrift typ="art">Artikel II<br />Änderung des Oö. Y-Gesetzes</ueberschrift><absatz typ="promkleinlsatz">Das Oö. Y-Gesetz wird wie folgt geändert:</absatz><absatz typ="novao1">1. § 9 entfällt.</absatz></abschnitt>'))
    const units = diffLandDraft(single, kundmachung)
    expect(units.filter((u) => u.change === 'unchanged').map((u) => u.id)).toEqual(['Z1', 'Z2'])
    expect(packageChanges(single, kundmachung)).toEqual({ added: ['Artikel II Änderung des Oö. Y-Gesetzes'], dropped: [], replaced: [] })
  })

  // Kärnten 67907-2025-9, Steiermark's Wohnunterstützungsgesetz (21.11.2026):
  // the Landtag's name stands inside the clause, which went unread, and the
  // reader started at the title instead — so the law went unnamed.
  it('starts at Kärnten\'s and Steiermark\'s enacting clause, and names the law by its title above it', () => {
    for (const clause of ['Der Landtag von Kärnten hat beschlossen:', 'Der Landtag Steiermark hat beschlossen:']) {
      const units = landDraftUnits([page('Begutachtungsentwurf', 'Gesetz vom ………, mit dem das X-Gesetz geändert wird', clause,
        'Das X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', '1. § 20 Abs. 3 entfällt.')])!
      expect(units.map((u) => [u.article, u.id])).toEqual([['Gesetz vom ………, mit dem das X-Gesetz geändert wird', 'Z1']])
    }
  })

  // Niederösterreich (13.12.2026): the clause carries a blank date, and a
  // Verordnung's ends in „…, verordnet:" without „wird" — none of its ten
  // cached drafts had a law text.
  it('starts at Niederösterreich\'s dated clause and at its Verordnungen\' „…, verordnet:"', () => {
    for (const clause of ['Der Landtag von Niederösterreich hat am ……………………………… beschlossen:', 'Der Landtag von Niederösterreich hat am ...................................... beschlossen:']) {
      const blocks = lawBlocksFromPdfPages([page('Stand: Begutachtung', clause, 'Änderung des NÖ X-Gesetzes', 'Das NÖ X-Gesetz, LGBl. 6401, wird wie folgt geändert:', '1. § 1 entfällt.')])
      expect(blocks).not.toBeNull()
    }
    for (const last of ['BGBl. I Nr. 181/2023, verordnet:', 'Abs. 3 NÖ Landschaftsabgabegesetzes 2007, LGBl. 3630 in der Fassung LGBl. Nr. 81/2022 verordnet:']) {
      const units = landDraftUnits([page('Die Landeshauptfrau von Niederösterreich hat am …………… aufgrund der', last, 'Änderung der NÖ X-Verordnung', 'Die NÖ X-Verordnung, LGBl. Nr. 75/2016, wird wie folgt geändert:', '1. § 1 entfällt.')])!
      expect(units.map((u) => u.id)).toEqual(['Z1'])
    }
    // A clause's word inside the text is none: the line must end in it.
    expect(lawBlocksFromPdfPages([page('Die Behörde hat verordnet: das Folgende', '1. § 1 entfällt.')])).toBeNull()
    // A dated decision in prose, wrapped at its verb, is none: the dated clause ends in its colon.
    expect(lawBlocksFromPdfPages([page('Der Landtag hat am 5. Mai 2024 beschlossen', 'die Landesregierung aufzufordern, das Folgende zu prüfen.', '1. § 1 entfällt.')])).toBeNull()
  })

  // NÖ's tenth (13.12.2026, the Totenbeschau-Vergütungsverordnung): the PDF
  // wraps the clause before its last word. Read across the break by the same
  // rule, after a comma, a digit or „wird" (26.12.2026: eight Verordnungen of
  // Burgenland and four of Salzburg had no text for it).
  it('reads „verordnet:" wrapped onto its own line after a comma, a digit or „wird", and not after a sentence', () => {
    const wrapped = (before: string) => lawBlocksFromPdfPages([page('Die NÖ Landesregierung hat am ............ aufgrund des § 8 Abs. 2 des', before, 'verordnet:', 'NÖ X-Verordnung', '§ 1', 'Die Vergütung beträgt 158 Euro.')])
    expect(wrapped('NÖ Bestattungsgesetzes 2007, LGBl. 9480 in der Fassung LGBl. Nr. 104/2025,')).not.toBeNull()
    expect(wrapped('NÖ Bestattungsgesetzes 2007, LGBl. 9480 in der Fassung LGBl. Nr. 104/2025')).not.toBeNull()
    expect(wrapped('Auf Grund des § 2 Abs 3 des Landes-Sonderpensionengesetzes, LGBl Nr 63/2016, wird')).not.toBeNull()
    expect(wrapped('Die Behörde hat Folgendes')).toBeNull()
  })

  // Salzburg 33358 (19.11.2026): no „Artikel I" in the draft, and its new
  // texts differ from the Kundmachung in what the Kundmachung fills in. By
  // whole text they matched none, and stood as removed and inserted.
  it('pairs an unnamed Artikel by its instruction lines where the quoted texts differ in what the Kundmachung fills in', () => {
    const draftUnits = landDraftUnits([page('Verordnung der Landesregierung vom ……, mit der die X-Verordnung und die Y-Verordnung geändert werden', 'wird verordnet:',
      'Die X-Verordnung, LGBl Nr 1/2020, wird geändert wie folgt:', '1. Im § 2 wird die Zeile „Wolf 1.1. – 31.12.“ angefügt.', '2. Im § 3 wird angefügt:', '„(10) § 2 in der Fassung LGBl Nr …/2025 tritt in Kraft.“',
      'Artikel II', 'Die Y-Verordnung, LGBl Nr 2/2020, wird geändert wie folgt:', 'Im § 6 wird angefügt:', '„(22) Neu.“')])!
    const kundmachung = lgblUnits(xml('1. Im § 2 wird die Zeile "Wolf 1.1. - 31.12." angefügt.', '2. Im § 3 wird angefügt: "(10) § 2 in der Fassung LGBl Nr 126/2025 tritt in Kraft."').replace('</abschnitt>',
      '<ueberschrift typ="g1">Artikel II</ueberschrift><absatz typ="promkleinlsatz">Die Y-Verordnung, LGBl Nr 2/2020, wird geändert wie folgt:</absatz><absatz typ="novao1">Im § 6 wird angefügt: "(22) Neu."</absatz></abschnitt>'))
    const units = diffLandDraft(draftUnits, kundmachung)
    expect(units.filter((u) => u.change === 'inserted' || u.change === 'removed')).toEqual([])
    expect(units.map((u) => u.id)).toEqual(['Z1', 'Z2', 'Z1'])
  })

  it('reads a § whose one sentence was taken for its title, and stops at the Erläuterungen (Salzburg 33878)', () => {
    const units = landDraftUnits([page('Gesetz vom ........, mit dem das X-Gesetz 1998 aufgehoben wird', 'Der Salzburger Landtag hat beschlossen:',
      '§ 1', 'Das X-Gesetz 1998, LGBl Nr 47, wird mit Wirkung ab 1. Jänner 2027', 'aufgehoben.',
      '§ 2', 'Bis zum 31. Dezember 2026 gewährte Befrei-', 'ungen bleiben unberührt.'), page('Erläuterungen', '1. Allgemeines', 'Die Befreiung entfällt.')])!
    expect(units.map((u) => [u.id, u.text])).toEqual([
      ['§1', 'Das X-Gesetz 1998, LGBl Nr 47, wird mit Wirkung ab 1. Jänner 2027 aufgehoben.'],
      ['§2', 'Bis zum 31. Dezember 2026 gewährte Befreiungen bleiben unberührt.'],
    ])
  })

  it('does not name an Artikel after its „(Verfassungsbestimmung)" (LGBl. Nr. 76/2025)', () => {
    const units = lgblUnits('<abschnitt><ueberschrift typ="g1">Artikel 1</ueberschrift><ueberschrift typ="para">(Verfassungsbestimmung)</ueberschrift>' +
      '<absatz typ="promkleinlsatz">Das L-VG wird geändert wie folgt:</absatz><absatz typ="novao1">1. Art 28 entfällt.</absatz>' +
      '<ueberschrift typ="g1">Artikel 4</ueberschrift><ueberschrift typ="para">(Verfassungsbestimmung)</ueberschrift>' +
      '<absatz typ="promkleinlsatz">Das Stadtrecht wird geändert wie folgt:</absatz><absatz typ="novao1">1. § 4 entfällt.</absatz></abschnitt>')
    expect([...new Set(units.map((u) => u.article))]).toEqual(['Artikel 1', 'Artikel 4'])
  })

  it('pairs the Artikel by title, and names a law the Landtag added', () => {
    const kundmachung = lgblUnits(xml('1. Im § 2 wird das Wort "zugleich Vorsitzende" durch das Wort "Leiterin" ersetzt.').replace('</abschnitt>',
      '<ueberschrift typ="art">Artikel II<br />Änderung des Oö. Y-Gesetzes</ueberschrift><absatz typ="promkleinlsatz">Das Oö. Y-Gesetz wird wie folgt geändert:</absatz><absatz typ="novao1">1. § 9 entfällt.</absatz></abschnitt>'))
    expect(packageChanges(landDraftUnits(draft)!, kundmachung).added).toEqual(['Artikel II Änderung des Oö. Y-Gesetzes'])
  })

  it('joins Salzburg\'s sub-instructions of any depth and form to their instruction, on the Landesgesetzblatt\'s side as on the PDF\'s (32075, 19.11.2026)', () => {
    const lines = ['1. Im § 2 wird das Wort „alt“ durch das Wort „neu“ ersetzt.', '2. Im § 18 werden folgende Änderungen vorgenommen:', '2.1. Im Abs 1 werden geändert:',
      '2.1.1. In der Z 6 wird nach dem Wort „bereitstellt“ die Wortfolge „oder verwendet“ eingefügt.', '2.1a. Im Abs 2 wird die Z 16a angefügt.', '2.2 Abs 3 entfällt.',
      '3. Im § 77c werden folgende Änderungen vorgenommen:', '3.1.Nach Abs 1 wird eingefügt: „(1a) Text.“', '4. § 4 entfällt.']
    const lgbl = `<?xml version="1.0" encoding="utf-8"?><risdok xmlns="http://www.bka.gv.at"><nutzdaten><abschnitt>
      <absatz typ="promkleinlsatz">Der Salzburger Landtag hat beschlossen:</absatz>
      <ueberschrift typ="art" halign="c">Artikel I<br />Änderung des Salzburger X-Gesetzes</ueberschrift>
      <absatz typ="promkleinlsatz">Das Salzburger X-Gesetz, LGBl Nr 1/2020, wird geändert wie folgt:</absatz>
      ${lines.map((l) => `<absatz typ="${/^\d+\.\s/.test(l) ? 'novao1' : 'novao2'}">${l}</absatz>`).join('')}</abschnitt></nutzdaten></risdok>`
    const pdf = [page('Der Salzburger Landtag hat beschlossen:', 'Artikel I', 'Änderung des Salzburger X-Gesetzes', 'Das Salzburger X-Gesetz, LGBl Nr 1/2020, wird geändert wie folgt:', ...lines)]
    const kundmachung = lgblUnits(lgbl)
    expect(kundmachung.map((u) => u.id)).toEqual(['Z1', 'Z2', 'Z3', 'Z4'])
    // The instruction's own line stays, also where it is short.
    expect(kundmachung[2]!.text).toMatch(/^Im § 77c werden folgende Änderungen vorgenommen: 3\.1\.Nach Abs 1/)
    expect(diffLandDraft(landDraftUnits(pdf)!, kundmachung).map((u) => `${u.id} ${u.change}`)).toEqual(['Z1 unchanged', 'Z2 unchanged', 'Z3 unchanged', 'Z4 unchanged'])
  })

  it('keeps an instruction whose address opens with an ordinal division its own: „2. 3.Teil Z 16 lautet:" is no sub-instruction of 1 (review, 19.11.2026)', () => {
    const lgbl = `<risdok><nutzdaten><abschnitt><absatz typ="promkleinlsatz">Das Salzburger X-Gesetz, LGBl Nr 1/2020, wird geändert wie folgt:</absatz>
      <absatz typ="novao1">1. Im § 2 wird das Wort „alt“ durch das Wort „neu“ ersetzt.</absatz><absatz typ="novao1">2. 3.Teil Z 16 lautet:</absatz>
      <absatz typ="abs">„16. die Behörde;“</absatz><absatz typ="novao1">3. 2. Abschnitt entfällt.</absatz><absatz typ="novao1">4. § 4 entfällt.</absatz></abschnitt></nutzdaten></risdok>`
    expect(lgblUnits(lgbl).map((u) => u.id)).toEqual(['Z1', 'Z2', 'Z3', 'Z4'])
    const pdf = [page('Der Salzburger Landtag hat beschlossen:', 'Artikel I', 'Änderung des Salzburger X-Gesetzes', 'Das Salzburger X-Gesetz, LGBl Nr 1/2020, wird geändert wie folgt:',
      '1. Im § 2 wird das Wort „alt“ durch das Wort „neu“ ersetzt.', '2. 3.Teil Z 16 lautet:', '„16. die Behörde;“', '3. 2. Abschnitt entfällt.', '4. § 4 entfällt.')]
    expect(landDraftUnits(pdf)!.map((u) => u.id)).toEqual(['Z1', 'Z2', 'Z3', 'Z4'])
  })

  it('splits a package at Salzburg\'s Artikel, typed `g1`, so a new law in Artikel I keeps its §§', () => {
    // LGBl. Nr. 95/2022: unsplit, the instructions of Artikel II made the
    // whole document a Novelle, and the 73 §§ of the new law read as two units.
    const units = lgblUnits('<abschnitt><ueberschrift typ="g1">Artikel I</ueberschrift><ueberschrift typ="para">§ 1</ueberschrift><absatz typ="abs">(1) Erstens.</absatz>' +
      '<ueberschrift typ="para">§ 2</ueberschrift><absatz typ="abs">(1) Zweitens.</absatz>' +
      '<ueberschrift typ="g1">Artikel II</ueberschrift><absatz typ="promkleinlsatz">Das Y-Gesetz wird wie folgt geändert:</absatz><absatz typ="novao1">1. § 9 entfällt.</absatz></abschnitt>')
    expect(units.map((u) => u.id)).toEqual(['§1', '§2', 'Z1'])
  })

  it('pairs a reworded instruction at the same place as changed, and not two places of one §', () => {
    const draftAt = (...instructions: string[]) => landDraftUnits([page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Änderung des Oö. X-Gesetzes',
      'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', ...instructions)])!
    // 16101: the same Z 3a, worded anew.
    const same = diffLandDraft(
      draftAt('1. Im § 1 Abs. 2 wird folgende Z 3a eingefügt:', '„3a. Eltern dazu befähigen, ihren Kindern die bestmöglichen Chancen im Leben zu ermöglichen;“'),
      lgblUnits(xml('1. Im § 1 Abs. 2 wird nach Z 3 folgende Z 3a eingefügt: "3a. Eltern darin unterstützen, ihren Kindern die bestmöglichen Chancen für die Entwicklung zu ermöglichen;"')),
    )
    expect(same.map((u) => u.change)).toEqual(['changed'])
    // Too different for the engine's own pairing, close enough for the
    // address pass: paired at the same place, kept apart at Z 1 and Z 2.
    const before = '„1. die Gemeinde, in der der Hund überwiegend gehalten wird, sofern die Halterin dort wohnt;“'
    const after = 'die Bezirksverwaltungsbehörde, in deren Sprengel der Hund gehalten wird, sofern keine Gemeinde zuständig ist;"'
    const at = (z: string) => diffLandDraft(draftAt('1. § 22 Abs. 5 Z 1 lautet:', before), lgblUnits(xml(`1. § 22 Abs. 5 Z ${z} lautet: "${z}. ${after}`)))
    expect(at('1').map((u) => u.change)).toEqual(['changed'])
    expect(at('2').map((u) => u.change).sort()).toEqual(['inserted', 'removed'])
  })

  it('marks the changed words of a long instruction past the word diff\'s ceiling, as the Bund\'s comparison does (21.11.2026)', () => {
    // Two changes 1,800 words apart: the part left between them exceeds the
    // matrix's ceiling, where the words came out unmarked and the page said
    // „Texte dieser Länge vergleicht der Monitor nicht Wort für Wort"
    // (Kärnten 20258 Z 4, Oberösterreich 16110 § 2, Salzburg 32001 Z 7).
    const body = Array.from({ length: 1_800 }, (_, k) => `Wort${k}`).join(' ')
    const units = diffLandDraft(
      lgblUnits(xml(`1. § 4 lautet: "§ 4 (1) Die Behörde ${body} binnen 14 Tagen."`)),
      lgblUnits(xml(`1. § 4 lautet: "§ 4 (1) Das Amt ${body} binnen 15 Tagen."`)),
    )
    expect(units.map((u) => u.change)).toEqual(['changed'])
    expect(units[0]!.segments?.filter((s) => s.type !== 'equal').map((s) => `${s.type === 'inserted' ? '+' : '-'}${s.text}`)).toEqual(['-Die Behörde', '+Das Amt', '-14', '+15'])
  })
})

describe('what the Land files as the draft (26.10.2026)', () => {
  const read = (...pages: string[]) => notADraft({ units: landDraftUnits(pages), text: pages.join('\n') })
  const DRAFT = ['Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Das Oö. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', '1. § 2 lautet:', '„§ 2', '(1) Text.“']

  // Salzburg 23088 files the Gemeindeverband's Stellungnahme as its „Entwurf".
  it('is none where it reads as a letter and prints no law text', () => {
    expect(read(page('Betrifft: Zahl: Datum:', 'Stellungnahme zu Do. Zl. 20031-VERF/107/192-2020', 'Sehr geehrte Damen und Herren!',
      'Bezugnehmend auf die oben bezeichneten Gesetzesentwürfe wird festgehalten, dass die genannten Änderungen positiv gesehen werden.', 'Mit freundlichen Grüßen'))).toBe(true)
  })

  // 18099 and 18140 file their Textgegenüberstellung so.
  it('is none where it opens as a Textgegenüberstellung', () => {
    expect(read(page('1 von 11', 'Textgegenüberstellung – Haushaltsrechts- und Verwaltungsabgabenreformgesetz 2018', 'Geltende Fassung Vorgeschlagene Fassung', '§ 5 Alter Text. § 5 Neuer Text.'))).toBe(true)
  })

  it('is one where it prints law text the reader does not divide, or sends a draft out with a letter', () => {
    expect(read(page('E n t w u r f', 'Gesetz vom …, mit dem das Gebrauchsabgabegesetz erlassen wird', '§ 1 Die Abgabe beträgt fünf Euro.'))).toBe(false)
    expect(read(page('Sehr geehrte Damen und Herren!', 'Wir ersuchen um Stellungnahme zum folgenden Entwurf.', 'Mit freundlichen Grüßen'), page(...DRAFT))).toBe(false)
    // A scan without a text layer says nothing either way.
    expect(read('')).toBe(false)
  })
})

describe('draftDocument', () => {
  // Kärnten v1065 and v1369: the letter that sends the Verordnung out stood in for it.
  it('passes over the Land\'s letter that sends the draft out', () => {
    expect(draftDocument([{ title: 'Anschreiben', url: 'a' }, { title: 'Verordnung', url: 'b' }, { title: 'Erläuterungen', url: 'c' }])?.title).toBe('Verordnung')
    expect(draftDocument([{ title: 'Begutachtung - Akt', url: 'a' }, { title: 'Begutachtung VOText', url: 'b' }])?.title).toBe('Begutachtung VOText')
  })

  // What a title says decides before a file is opened (05.12.2026,
  // docs/decisions/legal.md): a letter is no candidate, so `draftByContent`
  // never downloads it. Kärnten's „Begleitschreiben", Tirol's
  // „Begutachtungsschreiben extern" (`tirolVoOf` keeps it among the documents).
  it('takes no covering letter for a candidate, by any of the words the Länder title one with', () => {
    const letters = ['Anschreiben', 'Begleitschreiben', 'Begleitschreiben zur Verordnung', 'Versendeschreiben', 'Begutachtungsschreiben extern']
    const docs = [...letters, 'Verordnungsentwurf', 'Antwortschreiben-Verordnung', 'Rundschreiben'].map((title, i) => ({ title, url: `https://example.org/${i}` }))
    expect(draftCandidates(docs).map((d) => d.title)).toEqual(['Verordnungsentwurf', 'Antwortschreiben-Verordnung', 'Rundschreiben'])
  })
})

describe('draftByContent — the draft among several, by what it holds (14.11.2026)', () => {
  // Tirol t-v8bd158450… (Sillian, 19.10.2026): the covering letter carries
  // the draft's name, the Verordnung an abbreviation. The texts as the PDFs
  // give them, the letter shortened and the signature left out.
  const LETTER = page('Geschäftszahl – beim Antworten bitte angeben', 'RoBau-2-728/9/69-2026', 'Innsbruck, 19.10.2026',
    'Entwurf einer Verordnung der Landesregierung, mit der eine längere Frist für die zweite Fortschreibung des örtlichen Raumordnungskonzeptes der Marktgemeinde Sillian festgelegt wird; Begutachtung',
    'Sehr geehrte Damen und Herren!', 'Es wird ersucht, zum angeschlossenen Entwurf bis 16. November 2026 eine Stellungnahme abzugeben.', 'Mit freundlichen Grüßen')
  const VERORDNUNG = page('E n t w u r f', 'Verordnung der Landesregierung vom ………………, mit der eine längere Frist für die',
    'zweite Fortschreibung des örtlichen Raumordnungskonzeptes der Marktgemeinde Sillian', 'festgelegt wird',
    'Aufgrund des § 31d Abs. 1 des Tiroler Raumordnungsgesetzes 2022, LGBl. Nr. 43/2022, zuletzt', 'geändert durch das Gesetz LGBl. Nr. 51/2026, wird verordnet:',
    '§ 1', 'Fortschreibung, Fristen', '(1) Die Frist für die zweite Fortschreibung des örtlichen Raumordnungskonzeptes der Marktgemeinde', 'Sillian wird mit 13 Jahren festgelegt.',
    '§ 2', 'Inkrafttreten', 'Diese Verordnung tritt mit dem Ablauf des Tages der Kundmachung in Kraft.')
  const EB = page('1 von 2', 'Erläuternde Bemerkungen', 'zum Entwurf einer Verordnung der Landesregierung, mit der eine längere Frist für die zweite Fortschreibung festgelegt wird', 'Zu § 1:', 'Die Frist wird verlängert.')
  const docs = [
    { title: 'Entwurf einer Verordnung der Landesregierung, mit der eine längere Frist für die zweite Fortschreibung des örtlichen Raumordnungskonzeptes der Marktgemeinde Sillian festgelegt wird; Begutachtung', url: 'https://dokumente.tirol.gv.at/get/brief' },
    { title: 'FS ÖRK FV Sillian VO Begutachtung', url: 'https://dokumente.tirol.gv.at/get/vo' },
    { title: 'FS ÖRK FV Sillian EB Begutachtung', url: 'https://dokumente.tirol.gv.at/get/eb' },
  ]
  const texts: Record<string, string> = { brief: LETTER, vo: VERORDNUNG, eb: EB }
  const asked: string[] = []
  const pagesOf = async (url: string) => {
    asked.push(url)
    return [texts[url.split('/').at(-1)!]!]
  }

  it('takes the document with law text in it, not the letter titled as the draft', async () => {
    expect((await draftByContent(docs, pagesOf))?.doc.title).toBe('FS ÖRK FV Sillian VO Begutachtung')
    const read = await draftSource(docs, 'Land Tirol', pagesOf)!.read()
    expect(read.units?.map((u) => u.id)).toEqual(['§1', '§2'])
    expect(read.document?.label).toBe('FS ÖRK FV Sillian VO Begutachtung')
  })

  it('reads no further than the first with law text, and keeps the first where none holds any', async () => {
    asked.length = 0
    await draftByContent([docs[1]!, docs[0]!], pagesOf)
    expect(asked).toEqual(['https://dokumente.tirol.gv.at/get/vo'])
    expect((await draftByContent([docs[0]!, docs[2]!], pagesOf))?.doc.title).toBe(docs[0]!.title)
  })

  it('fails where a candidate it has to read fails — a document not read is not one without law text', async () => {
    const failing = async (url: string) => (url.endsWith('/vo') ? Promise.reject(new Error('503')) : pagesOf(url))
    await expect(draftByContent(docs, failing)).rejects.toThrow('503')
  })
})

// Tirol 2026-576 (20.11.2026): the Entwurf's text layer is Mac Roman, too
// short for the repair, and read no unit; the choice went on to „Leicht
// Lesen" and then to the „Regierungsvorlage" listed in the same record —
// Entwurf → Regierungsvorlage would have held the Vorlage against itself.
// Kärnten lists its Vorlage in the draft's record the same way.
describe('the draft is never read from another station\'s document', () => {
  const ENTWURF_576 = '1 von 1\nVD-1590/1/33-2026 Fassung vom 24. August 2026\nE n t w u r f\nGesetz vom …………, mit dem der Tiroler Landeswohnbaufonds aufgelˆst und das Gesetz\n¸ber die Errichtung eines Tiroler Landeswohnbaufonds aufgehoben werden\nDer Landtag hat beschlossen:\nß 1\nAuflˆsung\n(1) Der mit dem Gesetz ¸ber die Errichtung eines Tiroler Landeswohnbaufonds, LGBl. Nr. 27/1951,\nzuletzt ge‰ndert durch das Gesetz LGBl. Nr. 50/1970, errichtete Tiroler Landeswohnbaufonds wird mit\ndem Ablauf des 30. Dezember 2026 aufgelˆst.\n(2) Das Land Tirol tritt mit 31. Dezember 2026 in das Vermˆgen, die Forderungen und die\nVerbindlichkeiten dieses Fonds ein.\nß 2\nAufhebung\nDas Gesetz ¸ber die Errichtung eines Tiroler Landeswohnbaufonds, LGBl. Nr. 27/1951, zuletzt\nge‰ndert durch das Gesetz LGBl. Nr. 50/1970, wird aufgehoben.\nß 3\nInkrafttreten\n(1) Dieses Gesetz tritt mit dem Ablauf des Tages der Kundmachung in Kraft, soweit im Abs. 2 nichts\nanderes bestimmt ist.\n(2) ß 2 tritt mit 31. Dezember 2026 in Kraft.'
  const VORLAGE = page('Gesetz vom …, mit dem der Tiroler Landeswohnbaufonds aufgelöst wird', 'Der Landtag hat beschlossen:', '§ 1', 'Auflösung', '(1) Der Fonds wird aufgelöst.', '§ 2', 'Inkrafttreten', 'Dieses Gesetz tritt in Kraft.')
  const record = (n: string) => `https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=576&gj=2026#dok=${n}`
  const docs = [
    { title: 'Entwurf', url: record('Begutachtungsentwurf') },
    { title: 'Erläuterungen', url: record('Begutachtungsentwurf%2FErl%C3%A4uternde%20Bemerkungen') },
    { title: 'Leicht Lesen', url: record('Begutachtungsentwurf%2FLeicht%20Lesen') },
    { title: 'Regierungsvorlage', url: record('Regierungsvorlage') },
    { title: 'Regierungsvorlage, Erläuterungen', url: record('Regierungsvorlage%2FErl%C3%A4uternde%20Bemerkungen') },
  ]

  it('admits neither the Vorlage nor the easy-language version as a candidate', () => {
    expect(draftCandidates(docs).map((d) => d.title)).toEqual(['Entwurf'])
    expect(draftCandidates([{ title: 'Entwurf', url: 'a' }, { title: 'Erläuterungen', url: 'b' }, { title: 'Regierungsvorlage', url: 'c' }]).map((d) => d.title)).toEqual(['Entwurf'])
  })

  it('reads the Entwurf where it holds no unit, and never the Vorlage in its place', async () => {
    const pagesOf = async (url: string) => [url.endsWith('#dok=Regierungsvorlage') ? VORLAGE : url.endsWith('#dok=Begutachtungsentwurf') ? '1 von 1\nE n t w u r f\nGesetz vom …' : 'Leicht Lesen']
    const read = await draftSource(docs, 'Land Tirol', pagesOf)!.read()
    expect(read.document).toBeUndefined()
    expect(read.units ?? []).toEqual([])
  })

  it('repairs a short text layer read as Mac Roman in which not one sign reads right', () => {
    const [repaired] = repairMacRoman([ENTWURF_576])
    expect(repaired).toContain('§ 1\nAuflösung')
    expect(repaired).toContain('über die Errichtung')
    expect(landDraftUnits([repaired!])?.map((u) => u.id)).toEqual(['§1', '§2', '§3'])
  })
})

// Tirol's Informationsregister lists a reply mail beside a Verordnungsentwurf
// (b2f33043…, read 23.11.2026): a mail is never opened to find the draft
// (05.12.2026, docs/decisions/legal.md).
describe('a reply or forwarded mail is never a candidate', () => {
  const doc = (title: string) => ({ title, url: `https://dokumente.tirol.gv.at/get/${encodeURIComponent(title)}` })
  const AW = 'AW: LW-LR-13/6/12-2026 - Verordnung der Landesregierung mit der die Verordnung über den Inhalt und die Form der nach dem Tiroler Grundverkehrsgesetz 1996 auszustellenden Bestätigungen und zu erbringenden Nachweisen geändert wird; Begutachtungsverfahren'

  it('drops every mark, case-insensitively, with or without a space before the colon', () => {
    const marks = [AW, 'WG: Begutachtung', 'RE: Entwurf', 'FW: Verordnung', 'Fwd: Entwurf einer Verordnung', 'Antwort: Begutachtung', 'aw : Entwurf', ' Wg:Entwurf']
    expect(draftCandidates([doc('Entwurf Verordnung der Landesregierung'), ...marks.map(doc)]).map((d) => d.title)).toEqual(['Entwurf Verordnung der Landesregierung'])
    for (const title of marks) expect(isMailTitle(title), title).toBe(true)
  })

  it('leaves a law whose title merely starts with those letters', () => {
    const laws = ['AWG-Novelle 2026', 'Reform der Tiroler Bauordnung', 'WG-Sanierungsverordnung', 'Fwd-Test', 'Antwortschreiben-Verordnung', 'Dokument']
    expect(draftCandidates(laws.map(doc)).map((d) => d.title)).toEqual(laws)
  })

  it('never takes a mail for the Erläuterungen either', () => {
    expect(draftExplanationsDocument([doc('AW: Erläuterungen zur Verordnung'), doc('Erläuternde Bemerkungen')])?.title).toBe('Erläuternde Bemerkungen')
    expect(draftExplanationsDocument([doc('AW: Erläuterungen zur Verordnung')])).toBeNull()
  })
})

// Tirol 575/2026 and 722/2026 (21.11.2026): the address of an instruction
// set in a misread font beside a quote set in a sound one.
describe('repairMacRoman — a „§" read as „ß"', () => {
  it('turns „ß" before a number back into „§" in a line the repair leaves alone for a real „§" beside it', () => {
    expect(repairMacRoman(['15. Im ß 16b Abs. 1 wird das Zitat „§ 2 Abs. 2a,“ aufgehoben.'])).toEqual(['15. Im § 16b Abs. 1 wird das Zitat „§ 2 Abs. 2a,“ aufgehoben.'])
    expect(repairMacRoman(['13. Im ß 22 Abs. 3 lit. b wird das Wort „ordnungsgemäßen“ durch das Wort „bestimmungsgemäßen“'])[0]).toBe('13. Im § 22 Abs. 3 lit. b wird das Wort „ordnungsgemäßen“ durch das Wort „bestimmungsgemäßen“')
  })

  it('leaves a „ß" inside a word alone, also before a number', () => {
    expect(repairMacRoman(['Das Maß 3 gilt; die Straße 12 ist gesperrt.'])).toEqual(['Das Maß 3 gilt; die Straße 12 ist gesperrt.'])
  })
})

// Tirol 575/2026 (21.11.2026): a draft set in a misread font and sound ones,
// often within a line, as pdf.js gives the runs unnormalised (`fontName`
// as pdf.js names them); and the page's footer with a Geschäftszahl of
// three parts. Runs of the draft.
describe('repairMisreadFonts — a misread font repaired run by run', () => {
  const run = (fontName: string, str: string): TextRun => ({ str, fontName })
  const texts = (pages: TextRun[][]) => pages.map((page) => page.map((r) => r.str))

  it('repairs every run of the misread font, „ﬂ" for „ß" too, and leaves the quotes of the sound fonts alone', () => {
    const pages = [[
      run('g_d0_f1', '2. Im ß 106 Abs. 6 werden der erste Satz aufgehoben und im bisherigen zweiten Satz das Wort '),
      run('g_d0_f4', '„Sie“'),
      run('g_d0_f1', 'c) die ‹berwachung der bestimmungsgem‰ﬂen Verwendung der Zusch¸sse'),
      run('g_d0_f1', 'Grundst¸cksver‰uﬂerungen'),
      run('g_d0_f5', '„(2) Die Beschlussfassung über den Rechnungsabschluss und '),
      run('g_d0_f1', '¸ber den T‰tigkeitsbericht hat zeitlich'),
      run('g_d0_f4', 'das Wort „umfaßt“ – BGBl. I Nr. 98/2025 …'),
    ]]
    expect(texts(repairMisreadFonts(pages))).toEqual([[
      '2. Im § 106 Abs. 6 werden der erste Satz aufgehoben und im bisherigen zweiten Satz das Wort ',
      '„Sie“',
      'c) die Überwachung der bestimmungsgemäßen Verwendung der Zuschüsse',
      'Grundstücksveräußerungen',
      '„(2) Die Beschlussfassung über den Rechnungsabschluss und ',
      'über den Tätigkeitsbericht hat zeitlich',
      'das Wort „umfaßt“ – BGBl. I Nr. 98/2025 …',
    ]])
  })

  it('leaves a font alone that sets a real umlaut or „§" beside a sign, and a per mille sign after a number', () => {
    const pages = [[
      run('g_d1_f5', 'Rohstoﬀvorkommen, Oberﬂächenwasser'),
      run('g_d2_f1', 'qualitativer Hinsicht¸ bei der Personalbeschaffung gemäß § 3'),
      run('g_d3_f5', 'A 3,58 ‰ 3,78 ‰ 3,98 ‰'),
    ]]
    expect(texts(repairMisreadFonts(pages))).toEqual(texts(pages))
  })

  it('drops the footer with a Geschäftszahl of three parts', () => {
    const pages = [
      page('Der Landtag hat beschlossen:', 'Artikel I', 'Das Gesetz wird wie folgt geändert:', '1. Im § 3 wird das Wort „alt“ durch das Wort „neu“ ersetzt.', 'VD-1590/1/33-2026 Fassung vom 24. August 2026'),
      page('2. § 4 entfällt.', 'VD-173/2-2026 Fassung vom 9. März 2026'),
    ]
    expect(landDraftUnits(pages)!.map((u) => u.text)).toEqual(['Im § 3 wird das Wort „alt“ durch das Wort „neu“ ersetzt.', '§ 4 entfällt.'])
  })
})

// sbg-31605, Salzburg's Glücksspielgesetz (19.11.2026): both the PDFs and
// the Landesgesetzblatt's RIS XML lost the „§" of § 36, and § 38's title
// runs over two lines. Every one read as a change of the § before.
describe('a § whose sign is lost, and a title over two lines', () => {
  const law = (...lines: string[]) => [page('Der Salzburger Landtag hat beschlossen:', ...lines)]
  const ids = (pages: string[]) => landDraftUnits(pages)!.map((u) => u.id)
  const headings = (pages: string[]) => lawBlocksFromPdfPages(pages)!.filter((b) => b.kind === 'para_head').map((b) => b.text)

  it('reads a bare number as the next § where a title stands above it and „(1)" opens below', () => {
    const pages = law('Werbung', '§ 35', '(1) Werbung ist maßvoll.', 'Spielgeheimnis', '36', '(1) Alle Organe haben Verschwiegenheit zu bewahren.')
    expect(ids(pages)).toEqual(['§35', '§36'])
    expect(headings(pages)).toEqual(['Werbung', 'Spielgeheimnis'])
    // Not the next number, or no „(1)" below it: a value, as before.
    expect(ids(law('Werbung', '§ 35', '(1) Werbung ist maßvoll.', 'Höchstbetrag', '37', '(1) Alle Organe.'))).toEqual(['§35'])
    expect(ids(law('Werbung', '§ 35', '(1) Der Betrag beträgt in Euro', '36', 'für jedes Jahr.'))).toEqual(['§35'])
  })

  it('takes back a title over two lines, where the text before them ends a sentence', () => {
    const pages = law('Hinweisgeber', '§ 37', '(1) Meldungen sind vertraulich zu behandeln.', 'Verarbeitung personenbezogener Daten durch den Konzessionsinhaber, Beschränkung des Zu-', 'gangs zu personenbezogenen Daten', '§ 38', '(1) Der Konzessionsinhaber ist ermächtigt.')
    expect(headings(pages)).toEqual(['Hinweisgeber', 'Verarbeitung personenbezogener Daten durch den Konzessionsinhaber, Beschränkung des Zugangs zu personenbezogenen Daten'])
    expect(landDraftUnits(pages)![0]!.text).toMatch(/vertraulich zu behandeln\.$/)
    expect(headings(law('Ziel', '§ 3', '(1) Text eins.', 'Arten, Geltungsbereich', 'und Umfang der Bewilligung', '§ 4', '(1) Text vier.'))).toEqual(['Ziel', 'Arten, Geltungsbereich und Umfang der Bewilligung'])
  })

  // Oberösterreich's KFG and Oö. EEffG (16087, 16110), as the committee's report prints them (21.11.2026).
  it('takes a title that breaks off mid-phrase over its next line, whatever its case, and „(Verfassungsbestimmung)" with the title under it', () => {
    const law16087 = [page('Der Oö. Landtag hat beschlossen:', '§ 23', 'Erstattung', '(1) Die Beiträge werden erstattet.',
      '§ 24', 'Beiträge in der Krankenfürsorge von mit inländischen Pensionsleistungen (Ruhe- und', 'Versorgungsbezüge) vergleichbaren ausländischen Renten', '(1) Wird eine ausländische Rente bezogen, ist ein Beitrag zu leisten.',
      '§ 43', 'Beziehungen zu anderen Kranken- und Unfallfürsorgeeinrichtungen und zu den', 'Sozialversicherungsträgern', '(1) Hat die KFG Leistungen erbracht, ist sie zu entschädigen.',
      '§ 72', '(Verfassungsbestimmung)', 'Inkrafttreten', 'Dieses Landesgesetz tritt mit dem Ablauf des Tages seiner Kundmachung in Kraft.')]
    expect(headings(law16087)).toEqual(['Erstattung', 'Beiträge in der Krankenfürsorge von mit inländischen Pensionsleistungen (Ruhe- und Versorgungsbezüge) vergleichbaren ausländischen Renten',
      'Beziehungen zu anderen Kranken- und Unfallfürsorgeeinrichtungen und zu den Sozialversicherungsträgern', '(Verfassungsbestimmung) Inkrafttreten'])
    expect(landDraftUnits(law16087)!.map((u) => u.text.slice(0, 12))).toEqual(['(1) Die Beit', '(1) Wird ein', '(1) Hat die ', 'Dieses Lande'])
    // Not the § 's first sentence under a title that ends.
    expect(headings(law('§ 3', 'Ziel', '(1) Text eins.', '§ 4', 'Begriffe', 'Die Begriffe dieses Gesetzes gelten auch für Verordnungen.'))).toEqual(['Ziel', 'Begriffe'])
  })

  it('drops the heading „Anlagen" after a § that ends its sentence, never a title\'s last line', () => {
    const pages = [page('Der Oö. Landtag hat beschlossen:', 'Artikel I', 'Landesgesetz über Maßnahmen zur Steigerung der Energieeffizienz', '§ 19', 'Übergangsbestimmungen',
      '(1) Das Verfahren ist nach der bisherigen Rechtslage fortzuführen.', 'Anlagen', 'Artikel II', 'Änderung des Oö. EU-Begleitregelungs- und Umsetzungsgesetzes')]
    expect(landDraftUnits(pages)!.find((u) => u.id === '§19')!.text).toBe('(1) Das Verfahren ist nach der bisherigen Rechtslage fortzuführen.')
    const title = law('§ 70', 'Ziel', '(1) Text.', '§ 71', 'Übergangsbestimmungen für am 28. Februar 1998 bestehende bauliche', 'Anlagen', '(1) Wird ein Gebäude saniert, gilt Abs. 2.')
    expect(headings(title).at(-1)).toBe('Übergangsbestimmungen für am 28. Februar 1998 bestehende bauliche Anlagen')
  })

  it('reads the Landesgesetzblatt’s bare „36" heading as § 36 too', () => {
    const lgbl = '<?xml version="1.0" encoding="utf-8"?><risdok xmlns="http://www.bka.gv.at"><nutzdaten><abschnitt>' +
      '<ueberschrift typ="para">Werbung</ueberschrift><ueberschrift typ="para">§ 35</ueberschrift><absatz typ="abs">(1) Werbung ist maßvoll.</absatz>' +
      '<ueberschrift typ="para">Spielgeheimnis</ueberschrift><ueberschrift typ="para">36</ueberschrift><absatz typ="abs">(1) Alle Organe haben Verschwiegenheit zu bewahren.</absatz>' +
      '</abschnitt></nutzdaten></risdok>'
    expect(lgblUnits(lgbl).map((u) => u.id)).toEqual(['§35', '§36'])
  })
})

// A new law's „§ N" over a § with no title: its first line is text. Taken
// for the title, the page showed it as a heading the Landesgesetzblatt
// inserted (Salzburg 31933 § 1, 32477 § 2, 33078 § 3; 20.11.2026).
describe('the first line of an untitled § is its text, not its title', () => {
  const headings = (pages: string[]) => lawBlocksFromPdfPages(pages)!.filter((b) => b.kind === 'para_head').map((b) => b.text)
  const texts = (pages: string[]) => landDraftUnits(pages)!.map((u) => `${u.id} ${u.text}`)

  it('reads a line that fills the measure, with no „(1)" under it, as the start of the text (sbg-32477)', () => {
    const pages = [page('Verordnung der Salzburger Landesregierung vom ........................................... über die',
      'Umlegung der Landesstraße L 214 Kleinarler Straße im Bereich der Marktgemeinde',
      'Wagrain (Straßenumlegungsverordnung Marktgemeinde Wagrain)',
      'Auf Grund § 19 Abs 2 des Salzburger Landesstraßengesetzes 1972, LGBl Nr 119/1972, in der',
      'geltenden Fassung wird verordnet:',
      '§ 1',
      '(1) Die L 214 Kleinarler Landesstraße wird im Ortsgebiet von Wagrain wie folgt umgelegt:',
      'Die neue Trasse der L 214 Kleinarler Straße beginnt bei dem neu errichteten Kreisverkehr bei',
      'Bezugspunkt Straßenkilometer D 0,00 (neu), verläuft sodann westlich der Kleinarler Ache entlang des',
      'Grafenberges, schwenkt in der Folge in Richtung Süd-Osten und bindet im Bereich des',
      'Kirchbodenanschlusses beim neu errichteten Kreisverkehr bei Straßenkilometer D 0,51 (neu) wieder in',
      'den Bestand der L 214 ein.',
      '(2) Im Einzelnen ist der Verlauf der neuen Straßentrasse aus der einen wesentlichen Bestandteil',
      'dieser Verordnung bildenden Anlage (Verordnungsplan vom 14.02.2022, M 1:1000) zu entnehmen.',
      '§ 2',
      'Mit der Umlegung des neuen Straßenabschnittes gemäß § 1 gilt die bestehende L 214 Kleinarler',
      'Straße zwischen Bezugspunkt Straßenkilometer 0,00 (alt) und Bezugspunkt Straßenkilometer 0,36 (alt)',
      'als Landesstraße L aufgelassen.')]
    expect(headings(pages)).toEqual([])
    expect(texts(pages).at(-1)).toBe('§2 Mit der Umlegung des neuen Straßenabschnittes gemäß § 1 gilt die bestehende L 214 Kleinarler Straße zwischen Bezugspunkt Straßenkilometer 0,00 (alt) und Bezugspunkt Straßenkilometer 0,36 (alt) als Landesstraße L aufgelassen.')
  })

  it('reads a line closed by a full stop as text (Salzburg 32027 § 2)', () => {
    const pages = [page('Verordnung der Salzburger Landesregierung vom ...', 'wird verordnet:', '§ 1', '(1) Die Grenze wird geändert.',
      '§ 2', 'Diese Verordnung tritt mit 1. Juli 2025 in Kraft.')]
    expect(headings(pages)).toEqual([])
    expect(texts(pages).at(-1)).toBe('§2 Diese Verordnung tritt mit 1. Juli 2025 in Kraft.')
  })

  it('keeps a title as long, where „(1)" opens below it (Wettunternehmer, § 5)', () => {
    const pages = [page('Der Landtag hat beschlossen:', '§ 5',
      'Voraussetzungen für die Erteilung der Bewilligung als Wettunternehmer und Anzeigepflichten',
      '(1) Die Ausübung der Tätigkeit eines Wettunternehmers in einer oder mehreren Betriebsstätten',
      'bedarf einer Bewilligung.')]
    expect(headings(pages)).toEqual(['Voraussetzungen für die Erteilung der Bewilligung als Wettunternehmer und Anzeigepflichten'])
  })
})

// The drafts of Burgenland against their Landesgesetzblätter (26.12.2026):
// what the reader did not know of a draft's form read as a change of its §.
// Lines of real drafts; the office that signs stays, its name does not.
describe('the whole law text of a draft, whatever its form (26.12.2026)', () => {
  const read = (...lines: string[]) => landDraftUnits([page(...lines)])!
  const ids = (...lines: string[]) => read(...lines).map((u) => u.id)
  const texts = (...lines: string[]) => read(...lines).map((u) => `${u.id} ${u.text}`)
  const titles = (...lines: string[]) => read(...lines).map((u) => [u.id, u.heading])
  const LANDTAG = 'Der Landtag hat beschlossen:'
  const NOVELLE = [LANDTAG, 'Das Bgld. X-Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:']

  it('reads a law on behind a line that opens with „Erläuterungen" and is no heading (Burgenland\'s Raumplanungsgesetz)', () => {
    const law = [...NOVELLE, '10. § 31 Abs. 7 lautet:', '„(7) Das vom Gemeinderat erlassene Örtliche Entwicklungskonzept und die erforderlichen',
      'Erläuterungen samt den vorgebrachten Erinnerungen sind der Landesregierung zur Genehmigung vorzulegen.“', '11. Dem § 32 wird folgender Abs. 6 angefügt:', '„(6) Text.“']
    expect(ids(...law.map((l) => l.replace(/^10\./, '1.').replace(/^11\./, '2.')))).toEqual(['Z1', 'Z2'])
    for (const heading of ['Erläuterungen', 'Erläuterungen:', 'Erläuterungen zum Entwurf', 'Erläuterungen zur Verordnung', 'E r l ä u t e r u n g e n', 'ERLÄUTERNDE BEMERKUNGEN', 'Vorblatt:', 'Vorblatt']) {
      expect(texts(...NOVELLE, '1. § 1 entfällt.', '2. § 2 entfällt.', heading, 'Die Bestimmung ist entbehrlich.')).toEqual(['Z1 § 1 entfällt.', 'Z2 § 2 entfällt.'])
    }
  })

  describe('the signature is no law text', () => {
    const VERORDNUNG = ['Auf Grund des § 5 wird verordnet:', '§ 1', '(1) Text.', '§ 2', '(1) Diese Verordnung tritt mit dem der Kundmachung folgenden Tag in Kraft.']
    const LAST = '§2 (1) Diese Verordnung tritt mit dem der Kundmachung folgenden Tag in Kraft.'

    it('ends the law at the office that signs', () => {
      for (const signed of [['Für die Landesregierung:', 'Der Landeshauptmann:', 'N. N.'], ['Der Landeshauptmann:', 'N. N.'], ['Die Landeshauptfrau:', 'N. N.'], ['Für den Landeshauptmann:', 'Der Landesrat:', 'N. N.'],
        ['Für die Oö. Landesregierung', 'N. N.', 'Landeshauptmann-Stellvertreter'], ['Für die Kärntner Landesregierung', 'Der Landeshauptmann:', 'N. N.'],
        ['Der Landeshauptmann: Der Landesamtsdirektor:', 'N. N. N. N.']]) {
        expect(texts(...VERORDNUNG, ...signed).at(-1)).toBe(LAST)
      }
    })

    it('takes no line of the law for one: an office without its colon signs only below the end of a sentence', () => {
      expect(texts('Auf Grund des § 5 wird verordnet:', '§ 1', '(1) Die Vertretung nach außen besorgt', 'Für die Landesregierung', 'der Landesrat.').at(-1)).toBe('§1 (1) Die Vertretung nach außen besorgt Für die Landesregierung der Landesrat.')
      expect(texts('Auf Grund des § 5 wird verordnet:', '§ 1', '(1) Text.', 'Für die Landesregierung handelt der Landeshauptmann.').at(-1)).toBe('§1 (1) Text. Für die Landesregierung handelt der Landeshauptmann.')
    })

    it('leaves the Anlage behind it with the last §, up to the Erläuterungen', () => {
      expect(texts(...VERORDNUNG, 'Für die Landesregierung:', 'Die Landeshauptmannstellvertreterin:', 'N. N.', 'Anlage 1', 'TARIF', 'Euro 9,70', 'A. Allgemeiner Teil', 'Der Tarif steigt.').at(-1)).toBe(`${LAST} Anlage 1 TARIF Euro 9,70`)
      expect(texts(...VERORDNUNG, 'Für die Kärntner Landesregierung', 'Der Landeshauptmann:', 'Anlage zu § 4 Abs.1', 'Merkblatt zur Entfernung von Biberdämmen').at(-1)).toBe(`${LAST} Anlage zu § 4 Abs.1 Merkblatt zur Entfernung von Biberdämmen`)
    })

    it('ends no law where the law goes on: behind a form the Novelle quotes, and before a second law', () => {
      expect(ids(...NOVELLE, '1. Die Anlage lautet:', '„Anlage', 'Ausweis', 'Der Landeshauptmann:', '(Unterschrift)“', '2. § 9 entfällt.')).toEqual(['Z1', 'Z2'])
      expect(texts(...NOVELLE, '1. Die Anlage lautet:', '„Anlage', 'Ausweis', 'Der Landeshauptmann:', '(Unterschrift)“')).toEqual(['Z1 Die Anlage lautet: „Anlage Ausweis Der Landeshauptmann: (Unterschrift)“'])
      expect(texts(...VERORDNUNG, 'Für die Landesregierung:', 'N. N.', 'Verordnung über das Zweite', '§ 1', '(1) Zweites.', 'Für die Landesregierung:', 'N. N.').at(-1)).toBe('§1 (1) Zweites.')
      expect(ids(...NOVELLE, '1. § 1 entfällt.', 'Der Landeshauptmann:', '2. § 2 entfällt.')).toEqual(['Z1', 'Z2'])
    })
  })

  it('opens an instruction at „7.§ 13a" and at „10 In § 62"', () => {
    expect(ids(...NOVELLE, '1. § 2 entfällt.', '2.§ 9 Abs. 1 dritter Satz entfällt.', '3.Dem § 11 wird folgender Abs. 5 angefügt:', '„(5) Text.“')).toEqual(['Z1', 'Z2', 'Z3'])
    expect(ids(...NOVELLE, '1. In § 48 Abs. 5 wird das Wort „Amtsverschwiegenheit“ durch das Wort', '„Geheimhaltung“ ersetzt.',
      '2 In § 62 Abs. 6 wird die Wortfolge „behinderten Kindes“ durch die Wortfolge „Kindes mit', 'Behinderungen“ ersetzt.', '3. § 65 entfällt.')).toEqual(['Z1', 'Z2', 'Z3'])
  })

  it('leaves a package\'s list of its Artikel at the first of them', () => {
    expect(ids(LANDTAG, 'Inhaltsverzeichnis', '1. Abschnitt', 'Änderung von Landesgesetzen', 'Artikel 1 Änderung des Bgld. X-Gesetzes', 'Artikel 2 Änderung des Bgld. Y-Gesetzes',
      'Artikel 1', 'Änderung des Bgld. X-Gesetzes', 'Das Bgld. X-Gesetz, LGBl. Nr. 7/2009, wird wie folgt geändert:', '1. § 1 entfällt.', '2. § 2 entfällt.')).toEqual(['Z1', 'Z2'])
  })

  it('reads a Novelle without its clause: the first instruction says what it does and where', () => {
    // Burgenland's GHO 2019 closes the clause with a full stop, Kärnten's K-SBBG sets it above the Artikel.
    expect(ids('Auf Grund des § 88 wird verordnet:', 'Die Verordnung, LGBl. Nr. 102/2019, wird wie folgt geändert.', '1. Nach § 1 Z 27 wird folgende Ziffer 27a eingefügt:', '„27a. Text.“', '2. § 2 entfällt.')).toEqual(['Z1', 'Z2'])
    expect(ids('Der Landtag von Kärnten hat beschlossen:', 'Das K-SBBG, LGBl. Nr. 53/2007, wird wie folgt geändert:', 'Artikel I', '1. Im Inhaltsverzeichnis wird der Eintrag zu § 2 durch den Eintrag', '„Sprachliche Gleichbehandlung“ ersetzt.', '2. § 2 lautet:', '„§ 2', 'Text.“')).toEqual(['Z1', 'Z2'])
    // Not a list under an introduction of its own, whose items name what other laws changed.
    expect(ids(LANDTAG, '§ 1', 'Verweise', '(1) Verwiesen wird auf', '1. § 5 des X-Gesetzes, der durch LGBl. Nr. 3/2020 geändert wurde,', '2. § 6 des Y-Gesetzes.')).toEqual(['§1'])
    expect(ids('Auf Grund des § 88 wird verordnet:', 'Mit dem Inkrafttreten dieser Verordnung treten außer Kraft:', '1. § 5 der X-Verordnung, der durch LGBl. Nr. 3/2020 geändert wurde,', '2. § 6 der Y-Verordnung, der ergänzt wurde.')).toEqual([])
    // Nor a line that does not open with its place (a comparison's column that reads on below the clause, Steiermark).
    expect(ids(LANDTAG, 'Artikel 2', '1. Bei Neubauten nach § 80 kann die Behörde erleichterte Bedingungen, die nach Abs. 3 ergänzt werden, vorsehen.', '§ 1', '(1) Text.')).toEqual(['§1'])
    // A package can enact one law and amend the next without its clause.
    expect(ids(LANDTAG, 'Artikel 1', 'Gesetz über das Eine', '§ 1', '(1) Text.', 'Artikel 2', 'Änderung des X-Gesetzes', '1. § 3 entfällt.', '2. § 4 entfällt.')).toEqual(['§1', 'Z1', 'Z2'])
  })

  it('opens the instruction behind an unclosed quote where a number is skipped, and no item of the quoted list', () => {
    const open = [...NOVELLE, '1. § 158 Abs. 2 lautet:', '„(2) Verwiesen wird auf']
    expect(ids(...open, '3. In § 159 entfallen die Absatzbezeichnung „(1)“ und Abs. 2.', '4. § 160 entfällt.')).toEqual(['Z1', 'Z3', 'Z4'])
    expect(ids(...open, '2. Die Anlagen 4 und 5 entfallen.')).toEqual(['Z1', 'Z2'])
    expect(ids(...open, '2. Es wird nach § 4 ein neuer § 4a eingefügt, der lautet:', '„§ 4a Text.“')).toEqual(['Z1', 'Z2'])
    expect(ids(...open, '3. Richtlinie 91/414/EWG, zuletzt ergänzt um den Anhang II,', '4. das Zustellgesetz.“')).toEqual(['Z1'])
    // Nor the very next number of one: „Grünland bezeichnet" says nothing done to a place.
    expect(ids(...NOVELLE, '1. § 9 Abs. 2 lautet:', '„(2) Bauland umfasst', '1. Baugebiete nach § 3,', '2. Flächen, die im Plan nach § 4 als Grünland bezeichnet sind,', '3. sonstige Flächen.“', '2. § 10 entfällt.')).toEqual(['Z1', 'Z2'])
  })

  it('opens both instructions a draft counts under one number', () => {
    expect(texts(...NOVELLE, '1. § 40 entfällt.', '2. § 74 entfällt.', '2. In § 79 wird das Wort „a“ durch das Wort „b“ ersetzt.', '3. § 80 entfällt.'))
      .toEqual(['Z1 § 40 entfällt.', 'Z2 § 74 entfällt.', 'Z2#dup In § 79 wird das Wort „a“ durch das Wort „b“ ersetzt.', 'Z3 § 80 entfällt.'])
  })

  it('keeps an instruction whose place comes further on when its number is met again', () => {
    for (const second of ['Der bisherige § 7 erhält die Bezeichnung „§ 8“.', 'Die bisherigen §§ 7 und 8 entfallen.', 'Im ersten Satz des § 5 entfällt das Wort „a“.', 'Das Wort „a“ in § 4 wird durch „b“ ersetzt.', 'Die Z 3 des § 5 entfällt.']) {
      expect(ids(...NOVELLE, '1. § 1 entfällt.', `2. ${second}`, '2. § 9 entfällt.', '3. § 10 entfällt.')).toEqual(['Z1', 'Z2', 'Z2#dup', 'Z3'])
    }
  })

  it('opens nothing at a lower number below real instructions: the item of a list, though it names a place and a verb', () => {
    expect(ids(...NOVELLE, '1. § 1 entfällt.', '2. § 5 Abs. 2 lautet:', '(2) Das Dienstverhältnis endet durch Erklärung, wenn', '1. eine der Voraussetzungen nach Abs. 1 entfällt,', '3. § 6 entfällt.')).toEqual(['Z1', 'Z2', 'Z3'])
  })

  it('makes a list quoted without marks text again when the real instruction comes (Kärnten)', () => {
    expect(texts(...NOVELLE, '1. § 3 Abs. 5 lautet:', '(5) Die Funktionen enden', '1. mit dem Ablauf der Funktionsdauer,', '2. durch Verzicht,', '3. mit dem Tod.', '2. § 4 entfällt.', '3. § 5 entfällt.'))
      .toEqual(['Z1 § 3 Abs. 5 lautet: (5) Die Funktionen enden 1. mit dem Ablauf der Funktionsdauer, 2. durch Verzicht, 3. mit dem Tod.', 'Z2 § 4 entfällt.', 'Z3 § 5 entfällt.'])
    // An item can hold an instruction's verb: „ergänzt oder ersetzt werden" (Burgenland's KennV).
    expect(ids(...NOVELLE, '1. § 5 Abs. 3 lautet:', '„(3) Die Kennzeichnung nach Abs. 1 kann', '1. durch zusätzliche Information ergänzt werden;',
      '2. beim innerbetrieblichen Transport durch Gefahrzettel ergänzt oder ersetzt werden.', '(4) Text.“', '2. § 6 entfällt.')).toEqual(['Z1', 'Z2'])
    // And a division is a place as a § is: „4. Nach dem IV. Hauptstück …", counted twice (Burgenland).
    expect(ids(...NOVELLE, '1. Nach dem IV. Hauptstück wird folgendes IVa. Hauptstück eingefügt:', '„Text.“', '1. Nach § 157o wird folgender § 157p eingefügt:', '„§ 157p Text.“')).toEqual(['Z1', 'Z1#dup'])
  })

  it('reads the lines under a clause that only names the Inhaltsverzeichnis: what comes into force is no list of contents (Steiermark, Salzburg, Burgenland)', () => {
    const IN_FORCE = ['1. das Inhaltsverzeichnis, § 5 Abs. 2, § 6 Abs. 1 und', '§ 7 Abs. 3 mit 1. Jänner 2025;', '2. § 8 Abs. 1 mit 1. Februar 2025.“']
    expect(texts(...NOVELLE, '1. § 5 Abs. 2 entfällt.', '2. Dem § 40 wird folgender Abs. 9 angefügt:', '„(9) In der Fassung des Gesetzes LGBl. Nr. 1/2025 treten in Kraft:', ...IN_FORCE).at(-1))
      .toBe('Z2 Dem § 40 wird folgender Abs. 9 angefügt: „(9) In der Fassung des Gesetzes LGBl. Nr. 1/2025 treten in Kraft: 1. das Inhaltsverzeichnis, § 5 Abs. 2, § 6 Abs. 1 und § 7 Abs. 3 mit 1. Jänner 2025; 2. § 8 Abs. 1 mit 1. Februar 2025.“')
    // An instruction on the list keeps its entries out, as the Landesgesetzblatt's side does.
    expect(texts(...NOVELLE, '1. Im Inhaltsverzeichnis lautet der Eintrag zu § 7:', '§ 7 Mitwirkung', '2. § 8 entfällt.')).toEqual(['Z1 Im Inhaltsverzeichnis lautet der Eintrag zu § 7:', 'Z2 § 8 entfällt.'])
    expect(texts(...NOVELLE, '1. Im Inhaltsverzeichnis wird nach der den § 59 betreffenden Zeile eingefügt', '„§ 59a Befristete Entgelterhöhung für das Pflege- und Betreuungspersonal“', '2. § 60 entfällt.'))
      .toEqual(['Z1 Im Inhaltsverzeichnis wird nach der den § 59 betreffenden Zeile eingefügt', 'Z2 § 60 entfällt.'])
  })

  it('closes a quote at the English mark too, and knows the verbs „bezeichnet", „gestrichen", „vorangestellt", „ergänzt"', () => {
    expect(ids(...NOVELLE, '1. Im § 86a wird der Verweis „§ 115” durch den Verweis „§ 214” ersetzt.', '3. Im § 117 wird:', '„§ 99”', '5. § 118 entfällt.')).toEqual(['Z1', 'Z3', 'Z5'])
    for (const verb of ['als Abs. 3 bezeichnet', 'gestrichen', 'die Bezeichnung „(1)“ vorangestellt', 'um den Satz „a“ ergänzt']) {
      expect(ids(...NOVELLE, '1. Im § 2 wird folgender Abs. 2 eingefügt:', '„(2) Text. „Energie', `2. Im § 2 wird der bisherige Abs. 2 ${verb}.`)).toEqual(['Z1', 'Z2'])
    }
  })

  describe('a new law\'s titles stand where its §§ show them to', () => {
    it('leaves the last line of a § to it where the titles stand below the number, or nowhere', () => {
      expect(titles('Auf Grund des § 50 wird verordnet:', '§ 1', 'Höhe der Jagdkartenabgabe', 'Die Höhe wird mit folgenden Beträgen festgesetzt:', 'a) einen Tag 24,30 Euro', 'b) einen Monat 46,90 Euro',
        '§ 2', 'Geltungsbereich', 'Die Jagdkartenabgabe gilt für Jagdkarten des Jagdjahres 2026.')).toEqual([['§1', 'Höhe der Jagdkartenabgabe'], ['§2', 'Geltungsbereich']])
      expect(texts('Auf Grund des § 10 wird verordnet:', '§ 1', '„(1) Die Gemeinden Andau, Weiden am See, Winden', 'am See und Zurndorf werden dem „Tourismusverband Nordburgenland“ zugewiesen.“',
        '§ 2', '(1) Diese Verordnung tritt in Kraft.')).toEqual(['§1 „(1) Die Gemeinden Andau, Weiden am See, Winden am See und Zurndorf werden dem „Tourismusverband Nordburgenland“ zugewiesen.“', '§2 (1) Diese Verordnung tritt in Kraft.'])
    })

    it('asks each Artikel of a package for itself', () => {
      const below = [1, 2, 3, 4, 5].flatMap((n) => [`§ ${n}`, `Titel ${n}`, `(1) Text ${n}.`])
      const above = [2, 3].flatMap((n) => [`Überschrift ${n}`, `§ ${n}`, `(1) Satz ${n}.`])
      const law = titles('Der Landtag Steiermark hat beschlossen:', 'Artikel 1', 'Gesetz über das Eine', ...below, 'Artikel 2', 'Gesetz über das Andere', '§ 1', '(1) Satz 1.', ...above)
      expect(law).toEqual([...[1, 2, 3, 4, 5].map((n) => [`§${n}`, `Titel ${n}`]), ['§1', null], ['§2', 'Überschrift 2'], ['§3', 'Überschrift 3']])
    })

    it('reads a long line under „§ 1" as text where no § has a title (Burgenland\'s Gemeindegrenzen)', () => {
      expect(titles('Auf Grund des § 8 wird verordnet:', '§ 1', 'Die Gemeindegrenze zwischen der Stadtgemeinde Stadtschlaining (Nr. 34051 Neumarkt im', 'Tauchental) und der Marktgemeinde Rotenturm an der Pinka wird nach', 'Maßgabe des § 2 geändert.',
        '§ 2', '(1) Die Grundstücke sind im Plan bezeichnet.')).toEqual([['§1', null], ['§2', null]])
    })

    it('takes everything between „§ N" and its first Absatz as the title, over up to three lines', () => {
      expect(titles('Auf Grund des § 39 wird verordnet:', '§ 1', 'Öffentliche Versteigerung von Genossenschaftsjagdgebieten;', 'Versteigerungsbedingungen (Pachtbedingungen)', '(1) Der Entwurf ist vorzulegen.',
        '§ 2', 'Verarbeitung personenbezogener Daten durch die Bezirksverwaltungsbehörden und Verantwortung', 'Gemeinsam Verantwortlicher', '(1) Die Daten sind zu löschen.')).toEqual([
        ['§1', 'Öffentliche Versteigerung von Genossenschaftsjagdgebieten; Versteigerungsbedingungen (Pachtbedingungen)'],
        ['§2', 'Verarbeitung personenbezogener Daten durch die Bezirksverwaltungsbehörden und Verantwortung Gemeinsam Verantwortlicher'],
      ])
      expect(titles(LANDTAG, '§ 55', 'Zusammensetzung und Aufgaben des Intramuralen Rates in', 'Angelegenheiten der Entschädigung nach Schäden im', 'Zusammenhang mit medizinischer Behandlung', '(1) Der Rat hat fünf Mitglieder.'))
        .toEqual([['§55', 'Zusammensetzung und Aufgaben des Intramuralen Rates in Angelegenheiten der Entschädigung nach Schäden im Zusammenhang mit medizinischer Behandlung']])
      // A semicolon ends no sentence, „(1)" below the title or not (Burgenland's Landwirtschaftskammerwahlordnung, § 61).
      expect(titles(LANDTAG, '§ 60', 'Wahlakt', '(1) Text.', '§ 61', 'Zweites Ermittlungsverfahren;', 'Im zweiten Ermittlungsverfahren nehmen alle Gruppen teil.')).toEqual([['§60', 'Wahlakt'], ['§61', 'Zweites Ermittlungsverfahren;']])
      // A line that ends a sentence is the §'s text, „(1)" below it or not.
      expect(titles(LANDTAG, '§ 1', 'Dieses Gesetz gilt für alle Gemeinden.', '(1) Es tritt mit 1. Jänner 2027 in Kraft.')).toEqual([['§1', null]])
    })
  })
})
