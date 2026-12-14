import { describe, expect, it } from 'vitest'
import { addressKey, addressedUnits, addressesWholeText, createdParagraphs, createdUnits, expandRange, mentionedUnits, namedParagraphs, opAddress, parseAddress, parseAddressList, parseInstruction, splitCompound, splitPayloadScope, type NovaoAddress, type NovaoOp } from '../server/utils/kons/novao'

/** The single operation of an instruction, or a failure that names the reason. */
function op(line: string): NovaoOp {
  const parsed = parseInstruction(line)
  expect(parsed.ops, `refused: ${parsed.reason}`).toHaveLength(1)
  return parsed.ops[0]!
}

describe('parseAddress', () => {
  it('reads the full ladder down to the sentence', () => {
    const a = parseAddress('§ 9 Abs. 1 Z 3 lit. b zweiter Satz')!
    expect(a).toMatchObject({ para: '§ 9', abs: '1', z: '3', lit: 'b', satz: 'zweiter', level: 'satz' })
    expect(addressKey(a)).toBe('§ 9 Abs. 1 Z 3 lit. b zweiter Satz')
  })

  it('keeps lettered ids as identifiers, never as numbers', () => {
    expect(parseAddress('§ 12b Abs. 2a')).toMatchObject({ para: '§ 12b', abs: '2a', level: 'abs' })
  })

  it('ignores references inside quoted operands', () => {
    // The Ausdruck is the operand; the target is § 12 Abs. 3, not Abs. 1 Z 1.
    const a = parseAddress('In § 12 Abs. 3 wird der Ausdruck "Abs. 1 Z 1 bis 5" durch den Ausdruck "Abs. 1 Z 1 bis 6" ersetzt.')!
    expect(a).toMatchObject({ para: '§ 12', abs: '3', z: null })
  })

  it('marks "samt Überschrift" as a second place, not as a heading-only address', () => {
    const a = parseAddress('In § 22 samt Überschrift')!
    expect(a).toMatchObject({ para: '§ 22', heading: false, alsoHeading: true })
    // "Die Überschrift zu § 5" stays heading-*only*: one place, not two.
    expect(parseAddress('In der Überschrift zu § 5')).toMatchObject({ heading: true, alsoHeading: false })
  })

  it('gives a "samt Überschrift" target its own heading operation', () => {
    const parsed = parseInstruction('In § 22 samt Überschrift, § 23 Abs. 1 und § 25 Abs. 4 wird jeweils das Wort "Generalprokuratur" durch das Wort "Bundesstaatsanwaltschaft" ersetzt.')
    expect(parsed.reason).toBeNull()
    const headings = parsed.ops.filter((o) => 'target' in o && o.target.heading)
    expect(headings).toHaveLength(1)
    expect(headings[0]).toMatchObject({ target: { para: '§ 22', level: 'para', abs: null } })
    expect(parsed.ops).toHaveLength(4)
  })

  // „jeweils" inside the quoted old text is the law's word, not the
  // instruction's (148/ME XXVIII, VersStG § 12 Abs. 3 Z 36): since „jeweils"
  // takes every occurrence in each unit, it must not be read there (20.11.2026).
  it('reads „jeweils" outside the quotations only', () => {
    const quoted = parseInstruction('In § 12 Abs. 3 und 4 wird die Wortfolge "§ 7, jeweils in der Fassung BGBl. I Nr. 97/2025" durch die Wortfolge "§ 8" ersetzt.')
    expect(quoted.ops[0]).toMatchObject({ kind: 'replacePhrase', eachUnit: false })
    const own = parseInstruction('In § 12 Abs. 3 und 4 wird jeweils die Wortfolge "§ 7" durch die Wortfolge "§ 8" ersetzt.')
    expect(own.ops[0]).toMatchObject({ kind: 'replacePhrase', eachUnit: true })
  })

  it('expands "und" lists and integer ranges', () => {
    expect(parseAddress('§ 5 Abs. 2 und 3')!.siblings).toEqual(['3'])
    expect(parseAddress('§ 5 Z 4 bis 7')!.siblings).toEqual(['5', '6', '7'])
  })

  it('expands a lettered range that shares its numeric stem', () => {
    expect(parseAddress('§ 6 Abs. 4a bis 4c')).toMatchObject({ abs: '4a', siblings: ['4b', '4c'] })
    expect(expandRange('4a', '4c')).toEqual(['4b', '4c'])
  })

  it('refuses a range it cannot expand rather than acting on the first target', () => {
    expect(expandRange('5', '4')).toBeNull()
    expect(expandRange('2a', '5c')).toBeNull()
    expect(parseAddress('§ 5 Abs. 2a bis 5c')).toBeNull()
  })

  it('returns null when nothing is addressed, and inherits from a container', () => {
    expect(parseAddress('wird wie folgt geändert')).toBeNull()
    const container = parseAddress('§ 12 wird wie folgt geändert')!
    expect(parseAddress('In Abs. 5 entfällt der letzte Satz', container)).toMatchObject({ para: '§ 12', abs: '5' })
  })
})

describe('splitPayloadScope', () => {
  it('cuts the address scope before the announced new unit', () => {
    // Reading "Abs. 4" as the target would have appended inside the wrong unit.
    expect(splitPayloadScope('Dem § 5 wird folgender Abs. 4 angefügt').scope.trim()).toBe('Dem § 5 wird')
    expect(op('Dem § 5 wird folgender Abs. 4 angefügt:')).toMatchObject({ kind: 'append', child: 'abs', childIds: ['4'] })
  })
})

describe('parseInstruction', () => {
  it('distinguishes replacing a heading from replacing a § including it', () => {
    expect(op('Die Überschrift zu § 5 lautet:')).toMatchObject({ kind: 'replaceHeading' })
    expect(op('§ 5 lautet samt Überschrift:')).toMatchObject({ kind: 'replace', withHeading: true })
    expect(op('§ 5 lautet:')).toMatchObject({ kind: 'replace', withHeading: false })
  })

  it('reads phrase operations inside a unit, not as unit operations', () => {
    expect(op('In § 5 Abs. 1 entfällt die Wortfolge "auf Antrag".')).toMatchObject({ kind: 'deletePhrase', text: 'auf Antrag' })
    expect(op('§ 5 Abs. 1 entfällt.')).toMatchObject({ kind: 'delete' })
  })

  it('keeps the operand order of "ersetzt" and of "tritt an die Stelle"', () => {
    expect(op('In § 5 Abs. 1 wird die Wortfolge "alt" durch die Wortfolge "neu" ersetzt.')).toMatchObject({ from: 'alt', to: 'neu' })
    expect(op('In § 218 tritt an die Stelle der Wortfolge "alt" die Wortfolge "neu".')).toMatchObject({ from: 'alt', to: 'neu' })
    // Fronted new text is the one form that flips the order.
    expect(op('In § 218 tritt die Wortfolge "neu" an die Stelle der Wortfolge "alt".')).toMatchObject({ from: 'alt', to: 'neu' })
  })

  it('reads the anchor side of a phrase insertion', () => {
    expect(op('In § 9 Abs. 1 wird nach der Wortfolge "Eingriff" die Wortfolge "in das Grundrecht" eingefügt.')).toMatchObject({
      kind: 'insertPhrase',
      where: 'after',
      anchor: 'Eingriff',
      text: 'in das Grundrecht',
    })
  })

  it('resolves unquoted punctuation operands', () => {
    expect(op('In § 1 Abs. 4 Z 8 wird der Punkt am Ende durch einen Strichpunkt ersetzt.')).toMatchObject({ from: '.', to: ';' })
  })

  it('splits a line that carries two instructions', () => {
    const parsed = parseInstruction('In § 1 Abs. 4 Z 8 wird der Punkt am Ende durch einen Strichpunkt ersetzt sowie folgende Z 9 angefügt:')
    expect(parsed.ops.map((o) => o.kind)).toEqual(['replacePhrase', 'append'])
    // The second half has no address of its own and inherits the first one's.
    expect(parsed.ops[1]).toMatchObject({ target: { para: '§ 1', abs: '4' }, childIds: ['9'] })
    expect(splitCompound('§ 5 lautet:')).toHaveLength(1)
  })

  it('splits two text operations joined by a conjunction', () => {
    const parsed = parseInstruction('In § 21 Abs. 1 wird die Wortfolge "A B" durch das Wort "B" ersetzt und es entfällt die Wortfolge "C".')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops.map((o) => o.kind)).toEqual(['replacePhrase', 'deletePhrase'])
  })

  it('leaves a conjunction inside an address or an operand list alone', () => {
    // Both carry their verb at the end, so neither half in front of the "und"
    // has one — the test that makes the wider split safe.
    expect(splitCompound('In § 12 Abs. 1 Z 1 und § 13 Abs. 1 wird das Wort "A" durch "B" ersetzt.')).toHaveLength(1)
    expect(splitCompound('In § 5 wird der Ausdruck "A" durch "B" und die Wortfolge "C" durch "D" ersetzt.')).toHaveLength(1)
  })

  it('carries every address of the first clause into the second', () => {
    // Carrying only the first wrote the insertion into both §§ and the
    // deletion into one — an instruction half carried out.
    const parsed = parseInstruction('In § 12 Abs. 1 und § 13 Abs. 1 wird nach dem Zitat "Abs. 4" das Zitat "46a" eingefügt und entfällt das Zitat "Abs. 2".')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops.filter((o) => o.kind === 'deletePhrase')).toHaveLength(2)
    expect(parsed.ops.map((o) => ('target' in o ? o.target.para : null))).toEqual(['§ 12', '§ 13', '§ 12', '§ 13'])
  })

  it('reads a deletion by the role of its operands, not their order', () => {
    const several = parseInstruction('In § 131 Abs. 4 entfallen die Zitierungen "ABl. L 71" und "ABl. L 326".')
    expect(several.ops).toMatchObject([{ kind: 'deletePhrase', text: 'ABl. L 71' }, { kind: 'deletePhrase', text: 'ABl. L 326' }])
    // The anchor says where the text stands; deleting it removed the wrong one.
    const anchored = parseInstruction('In § 12 Abs. 1 entfällt nach dem Zitat "49 Abs. 1" das Zitat ", 2".')
    expect(anchored.ops).toMatchObject([{ kind: 'deletePhrase', text: ', 2' }])
  })

  it('does not pair a replacement with its anchor', () => {
    // "nach dem Ausdruck „AsylG 2005"" says where to look; pairing it with the
    // word wrote the citation over the word it was meant to find (BFA-VG § 14).
    expect(op('In § 14 wird nach dem Ausdruck "AsylG 2005" das Wort "und" durch einen Beistrich ersetzt.')).toMatchObject({ from: 'und', to: ',' })
  })

  it('reads a replacement whose second operand is named rather than quoted', () => {
    expect(op('In § 15 Abs. 1 Z 3 wird das Wort "oder" durch einen Punkt ersetzt.')).toMatchObject({ from: 'oder', to: '.' })
    expect(op('In § 15 Abs. 1 Z 2 wird der Strichpunkt am Ende durch das Wort " oder" ersetzt.')).toMatchObject({ from: ';', to: 'oder' })
  })

  it('separates two clauses at a comma as well', () => {
    // "… durch das Wort „sowie" ersetzt, entfällt die Z 6 und erhält die
    // bisherige Z 7 …": the replacement was carried out and the deletion
    // dropped while only "und" and ";" separated clauses (Ärztegesetz § 14).
    const parsed = parseInstruction('In § 14 Abs. 1 wird der Beistrich am Ende der Z 5 durch das Wort "sowie" ersetzt, entfällt die Z 6 und erhält die bisherige Z 7 die Ziffernbezeichnung "6." .')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops.map((o) => o.kind)).toEqual(['replacePhrase', 'delete', 'renumber'])
  })

  it('names the unit an unresolvable address points at', () => {
    // The refusal is the same as before; the word is what makes the census
    // of 55 readable. No colon — the harness cuts its tally at one.
    const of = (line: string): string | null => parseInstruction(line).reason
    expect(of('Die Anhänge II und III entfallen.')).toBe('Anhang ohne eigene Ebene')
    expect(of('In der Tarifpost 9 Anmerkung 16 entfällt der letzte Satz.')).toBe('Tarifpost ohne eigene Ebene')
    expect(of('Der Titel lautet:')).toBe('Titel ohne eigene Ebene')
    // An Artikel of a directive standing in front of a § is refused by the
    // guard in `parseAddress`; the refusal now says what it saw.
    expect(of('In Umsetzung von Art. VI der Richtlinie wird in § 3 Abs. 1 die Wortfolge "A" gestrichen.')).toBe('Artikel in römischer Zahl ohne eigene Ebene')
    expect(of('Die Überschrift des 2. Hauptstücks lautet:')).toBe('Hauptstück ohne eigene Ebene')
    // A § the parser can read is not touched by any of this.
    expect(of('In § 5 Abs. 1 entfällt die Wortfolge "A".')).toBeNull()
  })

  it('keeps a sibling Absatz that stands inside a longer list', () => {
    // „In § 9, § 10 Abs. 1 und 2, § 11a …": the „2" carries no § of its own,
    // and the list reader dropped every part that carries none — so § 10 was
    // addressed in one of its two Absätze and the instruction reported
    // success. 27 of 219 such addresses over 300 Entwürfe (26.09.2026).
    const list = parseAddressList('In § 9, § 10 Abs. 1 und 2, § 11a')!
    expect(list.map((a) => addressKey(a))).toEqual(['§ 9', '§ 10 Abs. 1', '§ 11a'])
    expect(list[1]!.siblings).toEqual(['2'])
    // Standing alone it was always right, and stays so.
    expect(parseAddressList('In § 9 Abs. 1 und 2')![0]!.siblings).toEqual(['2'])
  })

  it('reads a schedule that names no number, and its unit in front of it', () => {
    // „Z 1 lit. d des Anhangs entfällt" — the law has exactly one Anhang, so
    // the definite article is the designation, and German puts the unit
    // first. Read from behind the designation the address was the whole
    // schedule, and the deletion would have taken it instead of the litera.
    expect(op('Z 1 lit. d des Anhangs entfällt.')).toMatchObject({ kind: 'delete', target: { para: 'Anhang', z: '1', lit: 'd' } })
    expect(op('Z 1 lit. c des Anhangs lautet:')).toMatchObject({ kind: 'replace', target: { para: 'Anhang', z: '1', lit: 'c' } })
    // A number behind it reads the same as it always did.
    expect(op('In Anlage 2 Z 3 entfällt die Wortfolge "A".')).toMatchObject({ target: { para: 'Anlage 2', z: '3' } })
  })

  it('reads an Artikel written in Roman as the unit RIS labels in arabic', () => {
    // „Dem Art. VI wird folgende Z 85 angefügt" (GGG) against RIS's „Art. 6"
    // — the same join `articleNumberKey` already does for „Art. II § 7".
    expect(op('Dem Art. VI wird folgende Z 85 angefügt:')).toMatchObject({ kind: 'append', target: { para: 'Art. 6' } })
    expect(op('Dem Art. VII wird folgender Abs. 28 angefügt:')).toMatchObject({ kind: 'append', target: { para: 'Art. 7' } })
    // An Artikel in front of a § stays the container it was.
    expect(op('In Art. II § 7 Abs. 1 entfällt die Wortfolge "A".')).toMatchObject({ target: { artikel: '2', para: '§ 7', abs: '1' } })
  })

  it('refuses a unit deletion that names a text', () => {
    // A unit deletion takes a whole Absatz out; a quotation says the clause
    // was about a text whose noun this parser has no word for.
    const parsed = parseInstruction('In § 5 Abs. 1 entfällt die Passage "auf Antrag".')
    expect(parsed.ops).toHaveLength(0)
    expect(parsed.reason).toMatch(/nennt einen Text/)
  })

  it('marks the table of contents as derivable, never applied', () => {
    expect(op('Im Inhaltsverzeichnis wird nach dem Eintrag zu § 5 folgender Eintrag eingefügt:')).toMatchObject({ kind: 'toc' })
  })

  it('refuses with a reason instead of guessing', () => {
    const parsed = parseInstruction('In § 5 Abs. 4 wird nach "§ 2 Abs. 1" ein Leerzeichen entfernt.')
    expect(parsed.ops).toHaveLength(0)
    expect(parsed.reason).toBeTruthy()
  })

  it('treats "wird wie folgt geändert" as a container, not a change', () => {
    expect(op('§ 5 wird wie folgt geändert:')).toMatchObject({ kind: 'container', target: { para: '§ 5' } })
  })
})

describe('laws organised in Artikel', () => {
  // "Art. II § 1" resolved to the document's first § — Art. 1's
  // Verfassungsbestimmung — and only missed editing it because that § had no
  // Abs. 5. Refused until 25.09.2026; now the Artikel is part of the address,
  // normalised to the arabic form RIS keys its documents by.
  it('carries the Artikel of a § addressed inside one', () => {
    expect(op('Art. II § 1 Abs. 5 lautet:')).toMatchObject({ target: { artikel: '2', para: '§ 1', abs: '5' } })
    expect(op('In Art. 2 § 7 Abs. 1 entfällt die Wortfolge "und".')).toMatchObject({ target: { artikel: '2', para: '§ 7', abs: '1' } })
  })

  it('reads the components out of the §, not out of the Artikel in front of it', () => {
    // `PARA_RE` matches "Artikel 1" too, so the arabic form is the dangerous
    // one: read from the start, "Artikel 1 § 2 Abs. 3" becomes "Art. 1 Abs. 3".
    expect(op('In Artikel 1 § 2 Abs. 3 entfällt die Wortfolge "und".')).toMatchObject({ target: { artikel: '1', para: '§ 2', abs: '3' } })
  })

  it('writes the Artikel into the key, so two Artikel never share one', () => {
    const [a] = parseAddressList('Art. II § 3 Abs. 2')!
    const [b] = parseAddressList('Art. III § 3 Abs. 2')!
    expect(addressKey(a!)).toBe('Art. 2 § 3 Abs. 2')
    expect(addressKey(b!)).toBe('Art. 3 § 3 Abs. 2')
  })

  it('carries the Artikel to the further §§ of one instruction', () => {
    // The Artikel is written once and holds for the rest of the list, exactly
    // like the § sign in the plural shorthand.
    const parsed = parseInstruction('In Artikel II § 8 und § 9 Abs. 1 wird folgender Satz angefügt: "Neu."')
    expect(parsed.ops).toHaveLength(2)
    expect(parsed.ops.map((o) => addressKey(opAddress(o)!))).toEqual(['Art. 2 § 8', 'Art. 2 § 9 Abs. 1'])
  })

  // Only the Artikel written DIRECTLY in front of the § is a container. One
  // standing further ahead is a citation, and `PARA_RE` would read it as the
  // target — "Art. 5 Abs. 1" instead of "§ 3 Abs. 1", a change to the wrong §.
  // So that shape keeps the refusal it always had.
  it('refuses a cited Artikel ahead of the §, rather than targeting it', () => {
    expect(parseInstruction('In Umsetzung von Art. 5 der Richtlinie wird in § 3 Abs. 1 die Wortfolge "alt" durch "neu" ersetzt.').ops).toHaveLength(0)
  })

  it('refuses a numeral it cannot read rather than guessing at it', () => {
    // "IIII" is no roman numeral; joining it to an Artikel would pick one.
    expect(parseInstruction('In Artikel IIII § 3 entfällt die Wortfolge "und".').ops).toHaveLength(0)
  })

  it('still reads an Artikel address that names no §', () => {
    expect(parseInstruction('Art. 3 Abs. 2 lautet:').ops).toHaveLength(1)
  })

  it('still reads a citation of an EU article after the §', () => {
    const parsed = parseInstruction('In § 120 Abs. 1 wird die Wortfolge "Art. 9 der Verordnung (EG) Nr. 550/2004" durch die Wortfolge "Art. 10" ersetzt.')
    expect(parsed.ops).toHaveLength(1)
  })
})

describe('sentence addresses (2026-09-09)', () => {
  // 46 of 459 instructions in the harness corpus address sentences, in 26
  // surface forms; only "der zweite Satz" was read. The rest fell back to
  // the whole Absatz — "entfallen die letzten beiden Sätze" deleted § 169
  // Abs. 3 of the Luftfahrtgesetz outright.
  it('reads every declension, the numeric form and the runs', () => {
    expect(parseAddress('In § 5 Abs. 2 entfällt der zweite Satz')).toMatchObject({ satz: 'zweiter', satzCount: 1, level: 'satz' })
    expect(parseAddress('In § 5 Abs. 2 wird im zweiten Satz')).toMatchObject({ satz: 'zweiter', satzCount: 1 })
    expect(parseAddress('In § 23 Abs. 1 wird am Ende des zweiten Satzes')).toMatchObject({ satz: 'zweiter' })
    expect(parseAddress('In § 99 Abs. 1 2. Satz wird')).toMatchObject({ satz: 'zweiter', satzCount: 1 })
    expect(parseAddress('§ 134a Abs. 3 erster und zweiter Satz lautet')).toMatchObject({ satz: 'erster', satzCount: 2 })
    expect(parseAddress('In § 24j Abs. 2 lauten die ersten beiden Sätze')).toMatchObject({ satz: 'erster', satzCount: 2 })
    expect(parseAddress('In § 169 Abs. 3 entfallen die letzten beiden Sätze')).toMatchObject({ satz: 'letzter', satzCount: 2 })
  })

  it('reads the Einleitungssatz and the Schlussteil as parts of the unit', () => {
    expect(parseAddress('In § 40 Abs. 1 lautet der Einleitungssatz')).toMatchObject({ satz: 'einleitung', level: 'satz' })
    expect(parseAddress('In § 18 Abs. 2 entfällt der Schlusssatz')).toMatchObject({ satz: 'schluss' })
    expect(parseAddress('Im Schlussteil des § 169 Abs. 1 wird')).toMatchObject({ para: '§ 169', abs: '1', satz: 'schluss' })
  })

  it('reads „die Einleitung" as the Einleitungsteil, not as the whole unit', () => {
    // Read as the whole Absatz, the new opening replaced the Ziffern below it (26.10.2026).
    expect(op('Die Einleitung des § 3c Abs. 1 lautet:')).toMatchObject({ kind: 'replace', target: { para: '§ 3c', abs: '1', satz: 'einleitung', level: 'satz' } })
    expect(op('In § 10.07 lautet die Einleitung der Z 3:')).toMatchObject({ target: { para: '§ 10.07', z: '3', satz: 'einleitung' } })
    expect(op('In der Einleitung des § 36 Abs. 2 wird der Ausdruck "a" durch den Ausdruck "b" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { abs: '2', satz: 'einleitung' } })
    // The name of a section in an Anlage is not a sentence word.
    expect(op('Anlage 2 Allgemeine Einleitung Z 1 lautet wie folgt:')).toMatchObject({ target: { satz: null } })
  })

  it('reads a unit named in front of its § as part of the address', () => {
    // Read behind the § only, these widened to the § or its Absatz (26.10.2026).
    expect(op('Die Einleitung der Z 4 in § 11 lautet:')).toMatchObject({ target: { para: '§ 11', abs: null, z: '4', satz: 'einleitung' } })
    expect(op('Die Einleitung der Z 2 in § 17 Abs. 4 lautet:')).toMatchObject({ target: { para: '§ 17', abs: '4', z: '2', satz: 'einleitung' } })
    expect(op('Die Z 1 und 2 des § 130 Abs. 5 lauten:')).toMatchObject({ kind: 'replace', target: { abs: '5', z: '1', siblings: ['2'], level: 'z' } })
    expect(op('Abs. 6 des § 2 entfällt.')).toMatchObject({ kind: 'delete', target: { para: '§ 2', abs: '6', level: 'abs' } })
    expect(op('Der nunmehrige Abs. 7 des § 5 lautet:')).toMatchObject({ kind: 'replace', target: { para: '§ 5', abs: '7', level: 'abs' } })
    expect(op('Im neu bezeichneten Abs. 1 des § 81 lautet Z 2:')).toMatchObject({ target: { para: '§ 81', abs: '1', z: '2', level: 'z' } })
    expect(op('Der bisherige Abs. 2a des § 110 erhält die Bezeichnung "Abs. 2b".')).toMatchObject({ kind: 'renumber', target: { para: '§ 110', abs: '2a', level: 'abs' } })
  })

  it('refuses a unit in front of its § that it cannot place, and leaves a unit the line brings in alone', () => {
    expect(parseInstruction('Der zweite mit Absatz 6 bezeichnete Absatz des § 7 erhält die Bezeichnung "(7)".').ops).toHaveLength(0)
    // A Ziffer in front of an Absatz behind is placed; an Absatz in front of a Ziffer behind is not.
    expect(parseAddress('Abs. 2 des § 5 Z 3')).toBeNull()
    const moved = parseInstruction('In § 27 entfällt der bisherige Abs. 11, dieser wird als Abs. 4a in § 28 nach Abs. 4 eingefügt.')
    expect(moved.ops[1]).toMatchObject({ kind: 'insertAfter', anchor: { para: '§ 28', abs: '4' } })
  })

  it('refuses a sentence word it cannot place instead of widening to the Absatz', () => {
    // „erster Halbsatz" stood here until 27.09.2026; it is read now, as a Halbsatz.
    expect(parseAddress('§ 169 Abs. 5 erster Halbsatz lautet')).toMatchObject({ abs: '5', satz: null, halbsatz: 'erster', level: 'satz' })
    expect(parseAddress('In § 5 Abs. 2 entfallen die Sätze')).toBeNull()
    // Non-consecutive pair: which sentences?
    expect(parseAddress('§ 5 Abs. 3 erster und dritter Satz lautet')).toBeNull()
    expect(parseInstruction('In § 18 Abs. 2 entfällt der Halbsatz nach dem Beistrich.').ops).toHaveLength(0)
  })

  it('leaves "folgender Satz" in the payload announcement alone', () => {
    expect(op('Dem § 5 Abs. 1 wird folgender Satz angefügt:')).toMatchObject({ kind: 'append', child: 'satz', target: { satz: null } })
  })

  it('names the sentence in the address key', () => {
    expect(addressKey(parseAddress('In § 40 Abs. 1 lautet der Einleitungssatz')!)).toBe('§ 40 Abs. 1 Einleitungssatz')
    expect(addressKey(parseAddress('In § 24j Abs. 2 lauten die ersten beiden Sätze')!)).toBe('§ 24j Abs. 2 erster Satz +1')
  })
})

describe('renumbering (2026-09-09)', () => {
  it('reads every spelling and number of the noun, and a run', () => {
    expect(op('Der bisherige § 10 erhält die Paragrafenbezeichnung "§ 11."')).toMatchObject({ kind: 'renumber', to: '§ 11.', toLast: null })
    expect(op('Die §§ 5 bis 7 erhalten die Paragraphenbezeichnungen "§ 7." bis "§ 9."')).toMatchObject({ kind: 'renumber', to: '§ 7.', toLast: '§ 9.', target: { siblings: ['6', '7'] } })
  })

  it('splits the compound whose second half is a renumbering', () => {
    // "Ziffernbezeichnungen" did not count as a verb, so the line was not
    // split and the renumbering silently dropped (LMSVG § 107).
    const parsed = parseInstruction('In § 107 entfällt Z 4; die Z 5 bis 9 erhalten die Ziffernbezeichnungen "4." bis "8".')
    expect(parsed.ops.map((o) => o.kind)).toEqual(['delete', 'renumber'])
    expect(parsed.ops[1]).toMatchObject({ target: { para: '§ 107', z: '5', siblings: ['6', '7', '8', '9'] }, to: '4.', toLast: '8' })
  })

  // Refused since 09.09.2026 because nothing paired a list yet; Absatz and
  // Ziffer lists of the same shape are paired since. A § list now is too,
  // where every designation carries its sign and the counts match
  // (20.11.2026, 147/ME XXVIII: JN §§ 92b, 92c; ZPO §§ 423, 424).
  it('pairs a list of §§ with as many § designations, in order', () => {
    const parsed = parseInstruction('Die §§ 92b und 92c erhalten die Paragraphenbezeichnungen "§ 92c." und "§ 92d.".')
    expect(parsed.ops).toMatchObject([
      { kind: 'renumber', target: { para: '§ 92b', siblings: [] }, to: '§ 92c' },
      { kind: 'renumber', target: { para: '§ 92c', siblings: [] }, to: '§ 92d' },
    ])
  })

  it('refuses several new designations it cannot pair', () => {
    expect(parseInstruction('Die §§ 5 und 9 erhalten die Bezeichnungen "§ 6." , "§ 7." und "§ 10."').ops).toHaveLength(0)
    // „8." without its sign (116/ME XXVIII): which kind it names is a guess.
    expect(parseInstruction('Die §§ 10 und 11 erhalten die Paragraphenbezeichnungen "§ 7." und "8.".').ops).toHaveLength(0)
  })

  // „§ 15 erhält die Paragraphenbezeichnung ‚§ 18.' und wird nach § 17
  // eingereiht" (2/ME XXVIII, StRegG): the place is not a second target.
  it('reads „und wird nach § X eingereiht" as the place of one renumbered §', () => {
    const parsed = parseInstruction('§ 15 erhält die Paragraphenbezeichnung "§ 18." und wird nach § 17 eingereiht.')
    expect(parsed.ops).toMatchObject([{ kind: 'renumber', target: { para: '§ 15', siblings: [] }, to: '§ 18.', after: '17' }])
    // A clause behind it (122/ME XXVIII, StGB § 322) keeps the line refused.
    expect(parseInstruction('Der bisherige § 322 erhält die Paragrafenbezeichnung "§ 324" , wird nach § 323 eingereiht und erhält folgende Überschrift:').reason).toMatch(/eingereiht/)
  })

  it('reads „die nachfolgenden Absätze" as the units behind the one just deleted (58/ME XXVIII)', () => {
    // The clause names no unit; it inherited the deleted Abs. 1 and renamed
    // that one Absatz to five designations.
    const parsed = parseInstruction('In § 7 entfällt Abs. 1; die nachfolgenden Absätze erhalten die Absatzbezeichnungen "(1)" bis "(5)".')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops[1]).toMatchObject({ kind: 'renumber', target: { para: '§ 7', abs: '1', siblings: [] }, to: '(1)', toLast: '(5)', following: true })
    // „nachfolgend" is relative to one deleted unit, and to nothing else.
    expect(parseInstruction('In § 7 entfallen Abs. 1 und 2; die nachfolgenden Absätze erhalten die Absatzbezeichnungen "(1)" bis "(4)".').reason).toMatch(/nachfolgenden/)
    expect(parseInstruction('In § 7 entfällt Z 1; die nachfolgenden Absätze erhalten die Absatzbezeichnungen "(1)" bis "(4)".').reason).toMatch(/nachfolgenden/)
  })

  it('reads one „(neu)" behind a range as the range (IVS-Gesetz, BGBl. I Nr. 24/2026)', () => {
    // Taken for a mixed address since 14.11.2026: eleven §§ that matched the
    // RIS were refused, in a law beyond the 40 Bundesgesetzblätter measured.
    expect(op('Die §§ 18 bis 20 (neu) samt Überschriften lauten:')).toMatchObject({ kind: 'replace', target: { para: '§ 18', siblings: ['19', '20'] } })
    expect(op('Die §§ 7 bis 9 (neu) samt Überschriften werden durch folgende §§ 7 bis 14 samt Überschriften ersetzt:')).toMatchObject({ target: { para: '§ 7', siblings: ['8', '9'] } })
    // What enumerates on behind the range is not guessed at.
    expect(parseInstruction('In § 7 Abs. 3 bis 5 (neu) und 7 wird das Wort "a" durch das Wort "b" ersetzt.').ops).toHaveLength(0)
  })

  it('reads an enumeration marked „(neu)" at every member, and refuses a mixed one (58/ME XXVIII)', () => {
    // The step stopped at the first „(neu)" and the line ran on Abs. 3 alone.
    expect(op('In § 7 Abs. 3 (neu) und 4 (neu) wird der Verweis "Abs. 1 bis 3" jeweils durch den Verweis "Abs. 1 und 2" ersetzt.')).toMatchObject({ target: { abs: '3', siblings: ['4'] } })
    expect(parseInstruction('In § 7 Abs. 3 (neu) und 4 wird das Wort "a" durch das Wort "b" ersetzt.').ops).toHaveLength(0)
    expect(parseInstruction('In § 7 Abs. 3 und 4 (neu) wird das Wort "a" durch das Wort "b" ersetzt.').ops).toHaveLength(0)
  })
})

describe('what "jeweils" means (2026-09-09)', () => {
  it('is every occurrence only for a single place', () => {
    expect(op('In § 5 wird jeweils das Wort "alt" durch das Wort "neu" ersetzt.')).toMatchObject({ everywhere: true })
    const two = parseInstruction('In § 28 Abs. 3 und § 99 Abs. 1 wird jeweils die Wortfolge "alt" durch die Wortfolge "neu" ersetzt.')
    expect(two.ops).toHaveLength(2)
    expect(two.ops.every((o) => o.kind === 'replacePhrase' && !o.everywhere)).toBe(true)
    expect(op('In § 5 Abs. 1 und 2 wird jeweils das Wort "alt" durch das Wort "neu" ersetzt.')).toMatchObject({ everywhere: false })
  })

  it('appends to every named place', () => {
    const parsed = parseInstruction('§ 3 Abs. 1 und § 4 Abs. 1 wird jeweils folgender Satz angefügt:')
    expect(parsed.ops.map((o) => o.kind === 'append' && o.target.para)).toEqual(['§ 3', '§ 4'])
  })
})

describe('a comma set before the inserted phrase (2026-09-09)', () => {
  it('carries the comma into the inserted text', () => {
    // The Beistrich is unquoted, so reading only the quoted pair dropped it.
    expect(op('In § 131 Abs. 5 wird nach dem Wort "vorzuschreiben" ein Beistrich gesetzt und danach die Wortfolge "außer der Status" eingefügt.')).toMatchObject({
      kind: 'insertPhrase',
      anchor: 'vorzuschreiben',
      text: ', außer der Status',
    })
  })
})

describe('the explicit run form is marked', () => {
  it('sets run only for "durch folgende … ersetzt"', () => {
    expect(op('§ 5 lautet:')).toMatchObject({ kind: 'replace', run: false })
    expect(op('Die §§ 7 bis 9 werden durch folgende §§ 7 bis 14 ersetzt:')).toMatchObject({ kind: 'replace', run: true })
  })
})

describe('forms from the held-out corpus (2026-09-09)', () => {
  it('reads the Wegfall of a designation as a renumbering to nothing, not as a deletion', () => {
    // "entfällt die Absatzbezeichnung „(1)“" deleted § 33 Abs. 1 of the Tierschutzgesetz.
    expect(op('In § 33 Abs. 1 entfällt die Absatzbezeichnung "(1)".')).toMatchObject({ kind: 'renumber', to: '', target: { abs: '1' } })
  })

  it('refuses the Wegfall of a designation another unit carries (A0DA8D19, 121/ME XXVIII; 26.10.2026)', () => {
    // Read as one renumbering, the Absatz to be deleted lost its number and stayed.
    for (const line of [
      'In § 6 entfallen die Absatzbezeichnung "(1)" sowie Abs. 2.',
      'In § 70 entfallen die Absatzbezeichnung "(1)" sowie die Abs. 2 bis 7.',
      '§ 154 Abs. 1 sowie die Absatzbezeichnung "(2)" entfallen.',
      'In der Anlage 1 entfallen die Ziffernbezeichnung "1." und die Z 2.',
    ]) expect(parseInstruction(line), line).toMatchObject({ ops: [], reason: 'Wegfall einer Bezeichnung — Ziel nicht eindeutig' })
    expect(op('In § 7 Z 3 entfällt die Ziffernbezeichnung "3.".')).toMatchObject({ kind: 'renumber', to: '', target: { z: '3' } })
  })

  // Lebensmittelbewirtschaftungsgesetz 1997, BGBl. I Nr. 11/2026: the address
  // stops at the §, and the quote names the Absatz. Refused, the result kept
  // „(1)" over a § of one Absatz.
  it('reads „In § 8 entfällt die Absatzbezeichnung ‚(1)‘" as the Absatz the quote names (19.11.2026)', () => {
    expect(op('In Art. II § 8 entfällt die Absatzbezeichnung "(1)" .')).toMatchObject({ kind: 'renumber', to: '', target: { artikel: '2', para: '§ 8', abs: '1', level: 'abs' } })
    expect(op('In § 33 entfällt die Absatzbezeichnung "(1)".')).toMatchObject({ kind: 'renumber', to: '', target: { para: '§ 33', abs: '1', level: 'abs' } })
    // Any other shape stays refused: a second unit, a designation of another kind.
    for (const line of [
      'In § 6 entfallen die Absatzbezeichnung "(1)" sowie Abs. 2.',
      'In § 8 entfällt die Ziffernbezeichnung "1.".',
      'In den §§ 8 und 9 entfällt jeweils die Absatzbezeichnung "(1)".',
      'In § 8 entfällt die Absatzbezeichnung "1.".',
    ]) expect(parseInstruction(line).ops, line).toEqual([])
  })

  it('places a § appended "nach § X" behind it, not inside it', () => {
    expect(op('Nach § 408a wird folgender § 408b samt Überschrift angefügt:')).toMatchObject({ kind: 'insertAfter', child: 'para', childIds: ['408b'], where: 'after' })
  })

  it('reads the third comma form', () => {
    expect(op('In § 5 Abs. 1 wird nach der Wortfolge "S. 1" ein Beistrich sowie die Wortfolge "in der jeweils geltenden Fassung" angefügt.')).toMatchObject({ kind: 'insertPhrase', text: ', in der jeweils geltenden Fassung' })
  })
})

describe('Adressen über mehrere Paragraphen', () => {
  // "In den §§ 48 Abs. 13 und 217 Abs. 13": only the first Paragraph carries
  // its § sign, the rest stand as a bare number. That used to be read as
  // "§ 48 Abs. 217" — and where that Absatz happens to exist, the engine
  // changes standing law the instruction never named (18.09.2026).
  it('verweigert, wenn die aufgezählte Zahl eine eigene Komponente trägt', () => {
    expect(parseAddress('In den §§ 48 Abs. 13 und 217 Abs. 13')).toBeNull()
    expect(parseAddress('In den §§ 19 Abs. 1, 48 Abs. 13, 192 Abs. 1')).toBeNull()
    expect(parseAddress('In den §§ 30 Abs. 3 zweiter Satz, 32 Abs. 4 zweiter Satz')).toBeNull()
    expect(parseAddress('In den §§ 2 Z 3 und 17 Z 4')).toBeNull()
  })

  it('liest eine echte Aufzählung derselben Ebene weiterhin', () => {
    const a = parseAddress('In § 5 Abs. 1 und 2')
    expect(a?.para).toBe('§ 5')
    expect(a?.abs).toBe('1')
    expect(a?.siblings).toEqual(['2'])
    const z = parseAddress('In § 5 Abs. 1 Z 3, 4 und 7')
    expect(z?.z).toBe('3')
    expect(z?.siblings).toEqual(['4', '7'])
  })

  it('lässt zwei vollständig bezeichnete Paragraphen unberührt — die trägt parseAddressList', () => {
    const list = parseAddressList('In § 28 Abs. 3 und § 99 Abs. 1')
    expect(list?.map((a) => a.para)).toEqual(['§ 28', '§ 99'])
    expect(list?.every((a) => a.siblings.length === 0)).toBe(true)
  })
})

// BMSVG, BGBl. I Nr. 88/2026, Z 46: found by the first new-law run (24.11.2026).
describe('parseAddressList — der Paragraph, zu dem Anlagen gehören', () => {
  it('liest „Anlage 1 und 2 zu § 40" als zwei Anlagen, nicht als § 40', () => {
    const list = parseAddressList('Die Anlage 1 und 2 zu § 40')
    expect(list?.map((a) => [a.para, a.siblings])).toEqual([['Anlage 1', ['2']]])
    const parsed = parseInstruction('46. Die Anlage 1 und 2 zu § 40 entfällt.')
    expect(parsed.ops.map((o) => opAddress(o)?.para)).toEqual(['Anlage 1'])
  })

  it('lässt keinen Paragraphen stehen, wo die Anlagen nicht gelesen werden', () => {
    const parsed = parseInstruction('Die Anlagen 1 bis 3 zu § 40 entfallen.')
    expect(parsed.ops.map((o) => opAddress(o)?.para)).not.toContain('§ 40')
  })

  it('liest wie bisher eine einzelne Anlage und einen Paragraphen neben ihr', () => {
    expect(parseAddressList('Die Anlage 1 zu § 40')?.map((a) => a.para)).toEqual(['Anlage 1'])
    expect(parseAddressList('§ 39 und die Anlage 2 zu § 40')?.map((a) => a.para)).toEqual(['§ 39', 'Anlage 2'])
  })

  it('rührt einen zitierten Text nicht an', () => {
    const parsed = parseInstruction('In § 5 wird der Ausdruck "Anlage 1 und 2 zu § 40" durch den Ausdruck "Anlage 3" ersetzt.')
    expect(parsed.ops).toHaveLength(1)
    expect(parsed.ops[0]).toMatchObject({ kind: 'replacePhrase', from: 'Anlage 1 und 2 zu § 40' })
  })
})

describe('parseAddressList — die Plural-Kurzschreibweise', () => {
  const keys = (t: string) => parseAddressList(t)?.map(addressKey)

  it('zerlegt „§§ X Abs. n und Y Abs. m" in zwei Paragraphen', () => {
    expect(keys('In den §§ 48 Abs. 13 und 217 Abs. 13')).toEqual(['§ 48 Abs. 13', '§ 217 Abs. 13'])
    expect(keys('In den §§ 19 Abs. 1, 48 Abs. 13, 192 Abs. 1')).toEqual(['§ 19 Abs. 1', '§ 48 Abs. 13', '§ 192 Abs. 1'])
  })

  it('unterscheidet ein weiteres Geschwister von einem weiteren Paragraphen', () => {
    // The 7 is an Absatz of § 20, the 193 a Paragraph of its own — the
    // difference stands after the number, not in the conjunction.
    const list = parseAddressList('In den §§ 20 Abs. 6 und 7 sowie 193 Abs. 6 und 7')
    expect(list?.map((a) => a.para)).toEqual(['§ 20', '§ 193'])
    expect(list?.[0]!.siblings).toEqual(['7'])
    expect(list?.[1]!.siblings).toEqual(['7'])
  })

  it('lässt einen Paragraphen, der sein Zeichen selbst trägt, unverändert', () => {
    expect(keys('In den §§ 184 Abs. 4 sowie in § 380 Abs. 1 Z 3')).toEqual(['§ 184 Abs. 4', '§ 380 Abs. 1 Z 3'])
  })

  it('zerlegt die Satz-Form, die keine nackte Zahl hinterlässt', () => {
    expect(keys('In den §§ 30 Abs. 3 zweiter Satz, 32 Abs. 4 zweiter Satz')).toEqual([
      '§ 30 Abs. 3 zweiter Satz',
      '§ 32 Abs. 4 zweiter Satz',
    ])
  })

  it('rührt eine echte Aufzählung auf Paragraphenebene nicht an', () => {
    const list = parseAddressList('In den §§ 23 und 24')
    expect(list).toHaveLength(1)
    expect(list?.[0]!.para).toBe('§ 23')
    expect(list?.[0]!.siblings).toEqual(['24'])
  })
})

describe('Operandenvokabular und ausgeschriebene Umbenennungen', () => {
  it('liest den Prozentsatz als Operanden', () => {
    const { ops } = parseInstruction('In § 4 Z 2 wird der Prozentsatz "65%" durch den Prozentsatz "50%" ersetzt.')
    expect(ops).toHaveLength(1)
    expect(ops[0]).toMatchObject({ kind: 'replacePhrase', from: '65%', to: '50%' })
  })

  it('liest eine Umbenennung mit ausgeschriebenem Subjekt', () => {
    // "In § 213 erhält Abs. 4 die Absatzbezeichnung": the same renaming as
    // without a subject, and the address is already right — § 213 Abs. 4.
    const { ops } = parseInstruction('In § 213 erhält Abs. 4 die Absatzbezeichnung "(5)".')
    expect(ops).toHaveLength(1)
    expect(ops[0]).toMatchObject({ kind: 'renumber', to: '(5)' })
    expect((ops[0] as { target: { para: string; abs: string } }).target).toMatchObject({ para: '§ 213', abs: '4' })
  })

  it('liest auch „der bisherige Abs. n"', () => {
    const { ops } = parseInstruction('In § 7 erhält der bisherige Abs. 8 die Absatzbezeichnung "(9)".')
    expect((ops[0] as { target: { abs: string } }).target).toMatchObject({ abs: '8' })
  })

  it('liest „der bisherige Inhalt" als das unbezifferte Absatz, nie als den Paragraphen', () => {
    // The whole Paragraph's text becomes Abs. 1: a level drawn in, not a new
    // number for the §. Every word order lands on the Absatz without a
    // designation — „Der bisherige Inhalt des § 29 erhält …" ran as a
    // renumbering of § 29 to § 1 (Notariatsprüfungsgesetz, 26.09.2026).
    for (const line of [
      'In § 10 erhält der bisherige Inhalt die Absatzbezeichnung "(1)".',
      'Der bisherige Inhalt des § 29 erhält die Absatzbezeichnung "(1)" .',
      'Der Text des § 26 erhält die Absatzbezeichnung "(1)".',
      'Dem Text des § 26 wird die Absatzbezeichnung "(1)" vorangestellt.',
      // ASVG § 459f: the bare noun, carried by the „(1)" alone (28.09.2026).
      'Dem bisherigen Text des § 459f wird die Bezeichnung "(1)" vorangestellt.',
    ]) {
      const { ops, reason } = parseInstruction(line)
      expect(reason, line).toBeNull()
      expect(ops, line).toHaveLength(1)
      expect(ops[0], line).toMatchObject({ kind: 'renumber', to: '(1)', target: { abs: '', level: 'abs' } })
    }
  })

  it('verweigert jede andere Absatzbezeichnung für einen ganzen Paragraphen', () => {
    const { ops, reason } = parseInstruction('Der bisherige Inhalt des § 29 erhält die Absatzbezeichnung "(2)".')
    expect(ops).toEqual([])
    expect(reason).toMatch(/ganzen Paragraphen/)
  })
})

describe('sub-units the address model has no level for (2026-09-23)', () => {
  // `NovaoAddress` ends at `lit` and `lawtext/konsTree.ts` has no level below
  // it either — RIS files "aa)" as a `lit` SIBLING of "a)". So an address that
  // named a sublit was read as if the word were not there and the operation
  // ran one level too high: a whole Litera rewritten or deleted, with no
  // refusal and both gate signals green. 18 sublit, 19 Teilstrich and 8
  // Spiegelstrich addresses in the 6.576-instruction corpus, 13 of them
  // whole-unit operations.
  it('refuses a Neufassung addressed at a sublit', () => {
    const parsed = parseInstruction('§ 7 Abs. 1 Z 2 lit. h sublit. bb lautet:')
    expect(parsed.ops).toEqual([])
    expect(parsed.reason).toBe('Untergliederung ohne eigene Ebene: sublit')
  })

  it('refuses a deletion addressed at a sublit — the case that deleted the Litera', () => {
    const parsed = parseInstruction('§ 5 Z 20 lit. a sublit. bb entfällt.')
    expect(parsed.ops).toEqual([])
    expect(parsed.reason).toMatch(/^Untergliederung ohne eigene Ebene: sublit/)
  })

  it('refuses a Teilstrich and a Spiegelstrich, which are no units of the tree at all', () => {
    expect(parseInstruction('In § 1 Abs. 1 Z 2 lautet der erste Teilstrich:').reason).toBe('Untergliederung ohne eigene Ebene: Teilstrich')
    expect(parseInstruction('In Anlage 2 Z 1 entfällt der vierte Spiegelstrich.').reason).toBe('Untergliederung ohne eigene Ebene: Spiegelstrich')
    expect(parseAddress('In § 5 Abs. 2 Teilstrich 4')).toBeNull()
  })

  // The word has to stand in the address. A quoted operand that carries it is
  // text, not a target, and an ordinary Litera address is untouched — this
  // refusal may not cost the level it is meant to protect.
  it('leaves lit. a alone, and reads the word only where it addresses', () => {
    expect(parseAddress('§ 5 Z 20 lit. a')).toMatchObject({ para: '§ 5', z: '20', lit: 'a', level: 'lit' })
    expect(op('§ 5 Z 20 lit. a lautet:')).toMatchObject({ kind: 'replace', target: { lit: 'a' } })
    expect(op('In § 5 Abs. 1 wird die Wortfolge "der zweite Spiegelstrich" durch die Wortfolge "die zweite Litera" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: '§ 5', abs: '1' } })
  })
})

describe('a word operand is a word, not a substring (2026-09-23)', () => {
  // "das Wort X" names a lexical unit, "die Wortfolge X" a stretch of text.
  // The engine matched both as substrings, so "das Wort ‚Amt'" hit inside
  // "Amtsstelle". `kons/lawApply.ts` is where that is decided, and only this
  // module can see which noun the instruction used.
  it('marks Wort and Worte, and leaves Wortfolge literal', () => {
    expect(op('In § 5 Abs. 1 wird das Wort "Amt" durch das Wort "Behörde" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: 'Amt', to: 'Behörde', wordBound: true })
    expect(op('In § 5 Abs. 1 wird die Wortfolge "Amt" durch die Wortfolge "Behörde" ersetzt.')).toMatchObject({ kind: 'replacePhrase', wordBound: false })
    expect(op('In § 5 Abs. 1 entfallen die Worte "und der Partei".')).toMatchObject({ kind: 'deletePhrase', wordBound: true })
  })

  it('reads the noun in front of the operand it searches for, not the first one in the line', () => {
    // What is searched for is the anchor, and the anchor is the "Wort"; the
    // inserted text is a Wortfolge and says nothing about how to find it.
    expect(op('In § 5 Abs. 1 wird nach dem Wort "Behörde" die Wortfolge "am Sitz der Partei" eingefügt.')).toMatchObject({ kind: 'insertPhrase', anchor: 'Behörde', wordBound: true })
    // The other way round: what is searched for is the Wortfolge.
    expect(op('In § 5 Abs. 1 wird die Wortfolge "die Behörde" durch das Wort "Bezirksverwaltungsbehörde" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: 'die Behörde', wordBound: false })
  })
})

describe('what the second half of a compound line keeps of the first (26.09.2026)', () => {
  const targets = (line: string) => parseInstruction(line).ops.map((o) => {
    const t = (o as { target: NovaoAddress }).target
    return { kind: o.kind, abs: t.abs, z: t.z, lit: t.lit, satz: t.satz, siblings: t.siblings }
  })

  it('keeps the Ziffer and the Litera where the second half names no place of its own', () => {
    // It kept the § and the Absatz only: the deletion ran across all of Abs. 1.
    expect(targets('In § 5 Abs. 1 Z 6 wird das Wort "a" durch das Wort "b" ersetzt und entfällt das Wort "c".')[1]).toMatchObject({ kind: 'deletePhrase', abs: '1', z: '6', lit: null })
    expect(targets('In § 5 Abs. 1 Z 6 lit. a wird das Wort "a" durch das Wort "b" ersetzt und entfällt das Wort "c".')[1]).toMatchObject({ abs: '1', z: '6', lit: 'a' })
  })

  it('keeps the siblings of the first half, and not its sentence', () => {
    expect(targets('In § 5 Abs. 1 und 2 wird das Wort "a" durch das Wort "b" ersetzt und entfällt das Wort "c".')[1]).toMatchObject({ abs: '1', siblings: ['2'] })
    // „nach dem zweiten Satz" is the anchor of the insertion, not the place of
    // the deletion behind it (Niederlassungs- und Aufenthaltsgesetz § 12).
    const parsed = parseInstruction('In § 12 Abs. 3 wird nach dem zweiten Satz der Satz "Neu." eingefügt; die Wortfolge "alt" entfällt.')
    expect(parsed.ops.at(-1)).toMatchObject({ kind: 'deletePhrase', target: { abs: '3', satz: null } })
  })

  it('replaces what lies below the place the second half names', () => {
    expect(targets('In § 5 Abs. 1 Z 6 lit. a wird das Wort "a" durch das Wort "b" ersetzt und in Z 7 entfällt das Wort "c".')[1]).toMatchObject({ abs: '1', z: '7', lit: null })
  })

  it('reads a sentence-only half against the Absatz, as before', () => {
    // „in Z 1 … und im Schlussteil …" means the Absatz's Schlussteil.
    expect(targets('In § 59 Abs. 4 Z 1 wird das Wort "a" durch das Wort "b" ersetzt; im Schlussteil entfällt das Wort "c".')[1]).toMatchObject({ abs: '4', z: null, satz: 'schluss' })
  })

  it('hands a renumbered unit on under its new designation', () => {
    // „In § 7 erhält Abs. 6 die Absatzbezeichnung ‚(5)' und wird …": one Absatz, called (5) by then.
    expect(targets('In § 7 erhält Abs. 6 die Absatzbezeichnung "(5)" und wird die Wortfolge "x" durch die Wortfolge "y" ersetzt.')[1]).toMatchObject({ kind: 'replacePhrase', abs: '5' })
    expect(targets('In § 32 entfällt Abs. 2; Abs. 3 erhält die Absatzbezeichnung "(2)" und lautet:')[2]).toMatchObject({ kind: 'replace', abs: '2' })
    // One level down, where the old reading replaced the whole Absatz.
    expect(targets('In § 5 Abs. 1 erhält Z 6 die Ziffernbezeichnung "5." und lautet:')[1]).toMatchObject({ kind: 'replace', abs: '1', z: '5' })
  })
})

describe('a clause that opens with its own payload appends to the place before it (26.09.2026)', () => {
  const last = (line: string) => {
    const parsed = parseInstruction(line)
    expect(parsed.reason, line).toBeNull()
    return parsed.ops.at(-1) as { kind: string; target: NovaoAddress; child: string; childIds: string[] }
  }

  it('appends new Ziffern to the Absatz, not to the Ziffer they follow', () => {
    // The address used to be read out of the payload: „Z 5", which does not exist yet.
    const op = last('In § 31a Abs. 1 wird der Punkt am Ende der Z 4 durch einen Strichpunkt ersetzt; folgende Z 5 und 6 werden angefügt:')
    expect(op).toMatchObject({ kind: 'append', child: 'z', target: { para: '§ 31a', abs: '1', z: null, level: 'abs' } })
    expect(last('In § 1 Abs. 4 Z 10 werden der Punkt am Ende durch einen Strichpunkt ersetzt sowie folgende Z 11 bis Z 17 angefügt:').target).toMatchObject({ abs: '4', z: null })
  })

  it('appends a Litera to the Ziffer, and an Absatz to the §', () => {
    expect(last('In § 21h Abs. 6 Z 2 wird der Punkt am Ende der lit. i durch einen Beistrich ersetzt und folgende lit. j angefügt:').target).toMatchObject({ abs: '6', z: '2', lit: null, level: 'z' })
    expect(last('Der Text des § 26 erhält die Absatzbezeichnung "(1)" ; folgender Abs. 2 wird angefügt:').target).toMatchObject({ para: '§ 26', abs: null, level: 'para' })
  })

  it('refuses where the place before names several units at the host level', () => {
    const parsed = parseInstruction('In § 5 Abs. 1 und 2 wird das Wort "a" durch das Wort "b" ersetzt; folgende Z 9 wird angefügt:')
    expect(parsed.reason).toMatch(/nicht eindeutig/)
  })
})

describe('two quotations under two „durch" (26.09.2026)', () => {
  it('refuses to pair them into one replacement', () => {
    // Each replacement has one operand in words; the two quotes belong to different pairs.
    const parsed = parseInstruction('In § 81 Abs. 1 wird das Wort " oder" durch einen Beistrich und der Punkt durch das Wort " , oder" ersetzt.')
    expect(parsed.ops.filter((o) => o.kind === 'replacePhrase' && o.from === ' oder' && o.to === ' , oder')).toEqual([])
    expect(parsed.reason).toMatch(/Paarbildung/)
  })

  it('reads them as two replacements where each names its own place', () => {
    // Fremdenpolizeigesetz 2005 § 81, read by `splitPlaces` since the same day.
    const parsed = parseInstruction('In § 81 Abs. 1 wird in Z 1 das Wort " oder" durch einen Beistrich und in Z 2 der Punkt durch das Wort " , oder" ersetzt.')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops.map((o) => (o.kind === 'replacePhrase' ? [o.target.z, o.to] : null))).toEqual([['1', ','], ['2', ', oder']])
  })
})

describe('one verb, several places (26.09.2026)', () => {
  const read = (line: string) => parseInstruction(line).ops.map((o) => {
    const t = (o as { target: NovaoAddress }).target
    return `${o.kind} ${t.abs ?? '-'}/${t.z ?? '-'}/${t.satz ?? '-'}`
  })

  it('gives each operation the place in front of it', () => {
    // AsylG 2005 § 59 Abs. 4: read as the Schlussteil of Z 1, which does not exist.
    expect(read('In § 59 Abs. 4 wird in Z 1 die Wortfolge "a" durch die Wortfolge "b" und im Schlussteil der Ausdruck "c" durch den Ausdruck "d" ersetzt.')).toEqual(['replacePhrase 4/1/-', 'replacePhrase 4/-/schluss'])
    expect(read('In § 9 Abs. 2 entfällt in Z 2 die Wortfolge "a" und im Schlussteil die Wortfolge "b" .')).toEqual(['deletePhrase 2/2/-', 'deletePhrase 2/-/schluss'])
  })

  it('shares one operation between two places in a row', () => {
    // Transparenzdatenbankgesetz 2012 § 40b Abs. 2.
    expect(read('In § 40b Abs. 2 wird im Einleitungsteil und in der Z 6 der Ausdruck "a" jeweils durch die Wortfolge "b" ersetzt.')).toEqual(['replacePhrase 2/-/einleitung', 'replacePhrase 2/6/-'])
  })

  it('leaves a line whole where only the first operation names a place', () => {
    expect(read('In § 5 Abs. 1 wird in Z 1 das Wort "a" durch das Wort "b" und das Wort "c" durch das Wort "d" ersetzt.')).toEqual(['replacePhrase 1/1/-', 'replacePhrase 1/1/-'])
  })

  it('reads the Schlussteil behind a Litera as the Ziffer\'s', () => {
    // Ärztegesetz 1998 § 59 Abs. 1 Z 3: lit. f joins the Ziffer's list.
    expect(read('In § 59 Abs. 1 Z 3 wird in der lit. e der Beistrich durch den Ausdruck " , sowie" ersetzt; der Schlussteil lautet:').at(-1)).toBe('replace 1/3/schluss')
  })
})

describe('one address names one place (26.09.2026)', () => {
  const places = (line: string) => {
    const parsed = parseInstruction(line)
    return parsed.ops.map((o) => {
      const t = (o as { target: NovaoAddress }).target
      return [t.para, t.abs, t.z, t.lit, t.siblings.join(',') || null].map((x) => x ?? '-').join(' ')
    })
  }

  it('reads a sibling that repeats its designator', () => {
    // „In § 139a Abs. 1 und Abs. 2 wird jeweils …" changed Abs. 1 and reported success.
    expect(places('In § 5 Abs. 1 und Abs. 2 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual(['§ 5 1 - - 2'])
    expect(places('In § 1 Z 7 und Z 7a wird jeweils nach dem Wort "x" das Wort "y" eingefügt.')).toEqual(['§ 1 - 7 - 7a'])
  })

  it('reads a chain of siblings however it is joined', () => {
    // `parseAddressList` hands „Abs. 1, Abs. 2 und Abs. 3" back as „… und … und …".
    expect(places('In § 14a Abs. 1, Abs. 2 und Abs. 3 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual(['§ 14a 1 - - 2,3'])
    expect(places('In § 55 werden die Abs. 1, 1a, 2, 3 und 4 durch folgende Abs. 1 bis 4 ersetzt:')).toEqual(['§ 55 1 - - 1a,2,3,4'])
  })

  it('reads Litera letters as siblings', () => {
    // „§ 21c Z 1 lit. b, c, e und f entfällt." deleted lit. b alone.
    expect(places('§ 21c Z 1 lit. b, c, e und f entfällt.')).toEqual(['§ 21c - 1 b c,e,f'])
    expect(places('In § 5 Abs. 1 Z 2 lit. a und lit. b wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual(['§ 5 1 2 a b'])
    // „und im Schlussteil" is no Litera „im".
    expect(places('In § 5 Abs. 1 Z 2 lit. a und im Schlussteil wird das Wort "x" durch das Wort "y" ersetzt.')[0]).toBe('§ 5 1 2 a -')
  })

  it('reads a place that opens a higher level as a place of its own', () => {
    // KFG § 48: „§ 48 Abs. 1 Z 2 und Abs. 4" lost the Abs. 4.
    expect(places('In § 48 Abs. 1 Z 2 und Abs. 4 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual(['§ 48 1 2 - -', '§ 48 4 - - -'])
    // Pflichtschulabschluss-Prüfungs-Gesetz § 6: read as „Abs. 3 Z 1", a place neither names.
    expect(places('In § 6 Abs. 3 und Abs. 6 Z 1 wird das Zitat "a" jeweils durch das Zitat "b" ersetzt.')).toEqual(['§ 6 3 - - -', '§ 6 6 1 - -'])
  })

  it('refuses a place the reading would leave out or fuse', () => {
    expect(parseInstruction('In § 5 Abs. 1 und Z 3 wird das Wort "x" durch das Wort "y" ersetzt.').ops).toEqual([])
    expect(parseInstruction('In § 5 Abs. 1 und 2 werden der Punkt am Ende der Z 3 durch einen Strichpunkt ersetzt.').ops).toEqual([])
  })
})

describe('„der Halbsatz ‚…‘" is the noun of a quotation (27.09.2026)', () => {
  it('reads it like „die Wortfolge"', () => {
    // Zahnärztegesetz § 19 Abs. 2.
    const parsed = parseInstruction('In § 19 Abs. 2 wird nach dem Wort "ermöglichen" der Halbsatz " , wobei eine erste Kopie unentgeltlich ist" eingefügt.')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops[0]).toMatchObject({ kind: 'insertPhrase', anchor: 'ermöglichen', where: 'after', target: { abs: '2', satz: null } })
  })

  it('reads the mark at the end as the anchor', () => {
    // Zahnärztegesetz § 22 Abs. 2: six full stops in the Absatz, and the one meant is the last.
    const parsed = parseInstruction('In § 22 Abs. 2 wird vor dem Punkt am Ende der Halbsatz " , sofern Standards betroffen sind" eingefügt.')
    expect(parsed.ops[0]).toMatchObject({ kind: 'insertPhrase', anchor: '.', where: 'before', atEnd: true })
    // The same form with the unit named behind „am Ende" (Amt für Betrugsbekämpfung § 3 Z 2).
    expect(parseInstruction('In § 3 Z 2 wird vor dem Strichpunkt am Ende der lit. h die Wortfolge "und x" eingefügt.').ops[0]).toMatchObject({ anchor: ';', atEnd: true, target: { z: '2', lit: 'h' } })
  })

  it('leaves „folgender Halbsatz angefügt" to the append branch', () => {
    expect(parseInstruction('Dem § 27 Abs. 1 lit. b wird folgender Halbsatz angefügt:').ops[0]).toMatchObject({ kind: 'append' })
  })

  it('reads a Halbsatz as an address of its own, inside the sentence it names', () => {
    expect(parseInstruction('§ 169 Abs. 5 erster Halbsatz lautet:').ops[0]).toMatchObject({ kind: 'replace', target: { abs: '5', halbsatz: 'erster', satz: null } })
    expect(parseAddress('In § 24 Abs. 7 lautet im letzten Satz der zweite Halbsatz')).toMatchObject({ satz: 'letzter', halbsatz: 'zweiter' })
    // „der nachfolgende Halbsatz" names no ordinal and stays refused.
    expect(parseAddress('In § 27 Abs. 2 entfällt der nachfolgende Halbsatz')).toBeNull()
  })
})

describe('a clause that opens with „folgender (Halb)Satz" (27.09.2026)', () => {
  it('appends to the place handed on, with its sentence', () => {
    // The replaced mark travels with the append (`mergeEndMarks`): one act, one operation.
    const ops = parseInstruction('In § 49 Abs. 1a zweiter Satz wird der Punkt durch einen Strichpunkt ersetzt und folgender Halbsatz angefügt:').ops
    expect(ops).toHaveLength(1)
    expect(ops[0]).toMatchObject({ kind: 'append', child: 'halbsatz', endMark: { from: '.', to: ';' }, target: { abs: '1a', satz: 'zweiter' } })
    // „folgender Satz" was refused as a sentence word the parser could not place.
    expect(parseInstruction('In § 5 Abs. 1 wird der Punkt durch einen Beistrich ersetzt und folgender Satz angefügt:').reason).toBeNull()
  })

  it('reads „am Ende des Satzes" as the end of the unit, not as a sentence', () => {
    expect(parseInstruction('In § 19 Abs. 1 wird der Punkt am Ende des Satzes durch einen Beistrich ersetzt und danach folgender Halbsatz angefügt:').ops[0]).toMatchObject({ endMark: { from: '.', to: ',' }, target: { satz: null } })
    expect(parseInstruction('In § 19 Abs. 1 wird der Punkt am Ende des Satzes durch einen Beistrich ersetzt.').ops[0]).toMatchObject({ kind: 'replacePhrase', atEnd: true, target: { satz: null } })
  })
})

describe('two instruction sentences in one line (28.09.2026)', () => {
  it('reads each sentence on its own', () => {
    // Notarversorgungsgesetz § 57: read as one, Abs. 2 was renumbered to (1).
    const ops = parseInstruction('Der bisherige § 57 erhält die Absatzbezeichnung "(1)" . Als neuer Abs. 2 wird angefügt:').ops
    expect(ops[0]).toMatchObject({ kind: 'renumber', to: '(1)', target: { abs: '' } })
    expect(ops[1]).toMatchObject({ kind: 'append', child: 'abs', target: { para: '§ 57', abs: null } })
  })

  it('does not split at an abbreviation', () => {
    expect(parseInstruction('In § 323 erhält der mit der Novelle BGBl. I Nr. 98/2025 angefügte Abs. 90 die Absatzbezeichnung "(91)".').ops).toHaveLength(1)
  })
})

describe('a segment that carries its place inside it (28.09.2026)', () => {
  it('splits „in Z 3 … und der Punkt am Ende der Z 4 durch …"', () => {
    // AsylG 2005 § 53 Abs. 1.
    const ops = parseInstruction('In § 53 Abs. 1 wird in Z 3 das Wort "oder" durch einen Strichpunkt und der Punkt am Ende der Z 4 durch das Wort "oder" ersetzt.').ops
    expect(ops.map((o) => (o.kind === 'replacePhrase' ? [o.target.z, o.from, o.to] : o.kind))).toEqual([['3', 'oder', ';'], ['4', '.', 'oder']])
    expect(ops[1]).toMatchObject({ atEnd: true })
  })
})

describe('the table of contents as a whole line (28.09.2026)', () => {
  it('reads every clause of it, and the spelling without s', () => {
    for (const line of [
      'Im Inhaltsverzeichnis entfällt der Eintrag zu § 17; die Einträge zu den §§ 18 und 19 lauten:',
      'Im Inhaltverzeichnis wird nach dem Eintrag zu § 33 folgender Eintrag eingefügt:',
    ]) expect(parseInstruction(line).ops, line).toEqual([{ kind: 'toc' }])
  })
})

describe('an address behind its verb (28.09.2026)', () => {
  it('does not read two places as one, nor the locator as the target', () => {
    for (const line of [
      // Z 7 was dropped: Z 5 lit. a (AsylG § 72).
      'In § 72 wird in den Z 5 und 7 lit. a jeweils die Wortfolge "A" durch die Wortfolge "B" ersetzt.',
      // „In § 10 entfällt nach Abs. 2 der Abs. 3." deleted Abs. 2 and „… als Abs. 9 bezeichnet
      // und nach Abs. 7 folgender Abs. 8 eingefügt" lost the renumbering; both are read since
      // 30.09.2026 (below).
    ]) expect(parseInstruction(line).ops, line).toEqual([])
  })
})

describe('designations listed with „und" (28.09.2026)', () => {
  it('pairs them with the units one each, and does not split the line between them', () => {
    // AsylG § 22.
    const { ops, reason } = parseInstruction('In § 22 erhalten die Abs. 7 und 8 die Absatzbezeichnungen "(3)" und "(4)" ; in Abs. 3 (neu) wird das Wort "a" durch das Wort "b" ersetzt.')
    expect(reason).toBeNull()
    expect(ops.map((o) => o.kind === 'renumber' ? `${o.target.abs}→${o.to}` : o.kind)).toEqual(['7→(3)', '8→(4)', 'replacePhrase'])
  })

  it('still refuses where the counts differ', () => {
    expect(parseInstruction('In § 22 erhalten die Abs. 7 bis 9 die Absatzbezeichnungen "(3)" und "(4)".').ops).toEqual([])
  })
})

describe('a conjunction inside an enumeration (28.09.2026)', () => {
  it('does not split „Z 2 und 3; …" into „Z 2" and a stray „3"', () => {
    const { ops } = parseInstruction('In § 52 Abs. 4 entfallen die Z 2 und 3; im Schlussteil wird nach dem Wort "verpflichtet" ein Beistrich eingefügt.')
    expect(ops[0]).toMatchObject({ kind: 'delete', target: { z: '2', siblings: ['3'] } })
    expect(parseInstruction('In § 6 entfallen Abs. 1 und 1a; die Abs. 2 und 3 erhalten die Absatzbezeichnungen "(1)" und "(2)".').ops[0]).toMatchObject({ kind: 'delete', target: { abs: '1', siblings: ['1a'] } })
  })
})

describe('a verb inside a quotation (28.09.2026)', () => {
  it('licenses no cut of the line', () => {
    expect(splitCompound('In § 5 wird die Wortfolge "a und b wird ersetzt" durch die Wortfolge "c" ersetzt.')).toHaveLength(1)
  })
})

describe('two sentences of one unit (30.09.2026)', () => {
  const sentences = (line: string) => parseInstruction(line).ops.map((o) => opAddress(o)!.satz)

  it('reads „im ersten und letzten Satz" as two places of a text operation, the later one first', () => {
    const parsed = parseInstruction('In § 5 Abs. 1 wird im ersten und letzten Satz jeweils das Wort "A" durch das Wort "B" ersetzt.')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops).toMatchObject([{ kind: 'replacePhrase', everywhere: false, eachUnit: true }, { kind: 'replacePhrase' }])
    expect(sentences('In § 5 Abs. 1 wird im ersten und letzten Satz jeweils das Wort "A" durch das Wort "B" ersetzt.')).toEqual(['letzter', 'erster'])
    expect(sentences('In § 5 Abs. 1 entfällt im ersten und dritten Satz jeweils das Wort "A".')).toEqual(['dritter', 'erster'])
    // Counted from the end, the front one goes first.
    expect(sentences('In § 5 Abs. 1 wird im vorletzten und letzten Satz jeweils das Wort "A" durch das Wort "B" ersetzt.')).toEqual(['vorletzter', 'letzter'])
  })

  it('never reads „im ersten und im zweiten Satz" as the second sentence alone', () => {
    // The first sentence dropped out without a refusal (Hochschulgesetz-Entwurf § 38c Abs. 6).
    expect(sentences('In § 38c Abs. 6 wird im ersten und im zweiten Satz jeweils nach der Wendung "A" die Wendung "B" eingefügt.')).toEqual(['zweiter', 'erster'])
    expect(parseAddress('In § 2 Abs. 2 entfallen der zweite und der vierte Satz')).toBeNull()
  })

  it('keeps the consecutive pair a run of two', () => {
    expect(parseAddress('§ 134a Abs. 3 erster und zweiter Satz lautet')).toMatchObject({ satz: 'erster', satzCount: 2 })
  })

  it('refuses a unit operation over two sentences, a mark named in words, and a pair without a known order', () => {
    for (const line of [
      // Deleted the fourth, or the last, alone.
      'In § 2 Abs. 2 entfallen der zweite und der vierte Satz.',
      '§ 3 Abs. 1b zweiter und letzter Satz lautet:',
      'In § 5 Abs. 1 wird im ersten und letzten Satz jeweils der Punkt durch einen Strichpunkt ersetzt.',
      'In § 5 Abs. 1 wird im zweiten und vorletzten Satz jeweils das Wort "A" durch das Wort "B" ersetzt.',
    ]) expect(parseInstruction(line).ops, line).toEqual([])
  })
})

// „der vorletzte und der letzte Satz" stood in the list above until
// 20.11.2026, against the bug of deleting one of the two. It names the last
// two sentences without a gap, as „die letzten beiden Sätze" does, and is
// read as that run since (`sentenceRunPlaces`; 116/ME XXVIII, UFG § 23).
it('reads „der vorletzte und der letzte Satz" of a deletion as the last two', () => {
  expect(parseInstruction('In § 23 Abs. 3 entfallen der vorletzte und der letzte Satz.').ops).toMatchObject([{ kind: 'delete', target: { abs: '3', satz: 'letzter', satzCount: 2 } }])
})

// Three address forms of the corpus that named a place and were refused as
// „keine auflösbare Adresse" (20.11.2026).
it.each([
  ['In § 270 Abs. 3 lautet Satz 7:', { kind: 'replace', target: { para: '§ 270', abs: '3', satz: 'siebenter' } }],
  ['Im § 4 Abs. 2 einleitender Satz wird der Ausdruck "62. Lebensjahres" durch den Ausdruck "63. Lebensjahres" ersetzt.', { kind: 'replacePhrase', target: { para: '§ 4', abs: '2', satz: 'einleitung' } }],
  ['In § 5 wird nach Abs. 3 ein neuer Abs. 3a eingefügt:', { kind: 'insertAfter', anchor: { para: '§ 5', abs: '3' }, childIds: ['3a'] }],
])('reads „%s"', (line, op) => {
  const parsed = parseInstruction(line)
  expect(parsed.reason).toBeNull()
  expect(parsed.ops[0]).toMatchObject(op)
})

describe('two clauses under one participle (30.09.2026)', () => {
  // AsylG 2005 § 22: the second pair was looked for in both sentences of the first.
  const line = 'In § 22 erhält Abs. 10 die Absatzbezeichnung "(6)" ; das Wort "A" im ersten und letzten Satz wird jeweils durch die Wortfolge "B" und der Ausdruck "C" wird durch den Ausdruck "D" ersetzt.'

  it('cuts where each side has its own subject and „wird", and hands the participle on', () => {
    expect(splitCompound(line)).toEqual([
      'In § 22 erhält Abs. 10 die Absatzbezeichnung "(6)"',
      'das Wort "A" im ersten und letzten Satz wird jeweils durch die Wortfolge "B" ersetzt',
      'der Ausdruck "C" wird durch den Ausdruck "D" ersetzt.',
    ])
    const { ops, reason } = parseInstruction(line)
    expect(reason).toBeNull()
    expect(ops).toMatchObject([
      { kind: 'renumber', target: { abs: '10' }, to: '(6)' },
      { kind: 'replacePhrase', target: { abs: '6', satz: 'letzter' }, from: 'A' },
      { kind: 'replacePhrase', target: { abs: '6', satz: 'erster' }, from: 'A' },
      { kind: 'replacePhrase', target: { abs: '6', satz: null }, from: 'C', to: 'D' },
    ])
  })

  it('leaves the pairs under one verb as they were', () => {
    expect(splitCompound('In § 5 wird der Ausdruck "A" durch "B" und die Wortfolge "C" durch "D" ersetzt.')).toHaveLength(1)
    expect(splitCompound('In § 5 wird das Wort "A" durch das Wort "B" und das Wort "C" durch das Wort "D" ersetzt.')).toHaveLength(1)
  })
})

describe('a noun broken by a space (30.09.2026)', () => {
  it('joins it back outside the quotations', () => {
    // Kontenregister- und Konteneinschaugesetz § 1: the anchor had no noun.
    expect(op('In § 1 Abs. 1 wird nach der Wortfolg e "der Abgaben des Bundes" die Wortfol ge ", der Sozialbetrugsbekämpfung" samt Satzzeichen eingefügt.')).toMatchObject({
      kind: 'insertPhrase',
      anchor: 'der Abgaben des Bundes',
      text: ', der Sozialbetrugsbekämpfung',
    })
  })

  it('never inside one: the operand stays as printed', () => {
    expect(op('In § 17 wird die Wend ung "mit der Maßgabe d ass" durch die Wend ung "mit der Maßgabe, dass" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: 'mit der Maßgabe d ass' })
  })
})

describe('a locator in front of the deleted unit (30.09.2026)', () => {
  it('drops „nach Abs. 2" before „der Abs. 3", and only there', () => {
    // Seilbahn-Verordnung § 10; the Beilage deletes Abs. 3.
    expect(op('In § 10 entfällt nach Abs. 2 der Abs. 3.')).toMatchObject({ kind: 'delete', target: { para: '§ 10', abs: '3', level: 'abs' } })
    expect(op('In § 5 Abs. 1 entfällt nach Z 3 die Z 4.')).toMatchObject({ kind: 'delete', target: { abs: '1', z: '4', level: 'z' } })
    // Not the unit right behind: a second place, refused.
    expect(parseInstruction('In § 10 entfällt nach Abs. 2 der Abs. 4.').ops).toEqual([])
  })
})

describe('„als Abs. 9 bezeichnet" (30.09.2026)', () => {
  it('reads a renumbering without a quoted designation, and the insertion behind it', () => {
    const { ops, reason } = parseInstruction('In § 7 wird der bisherige Abs. 8 als Abs. 9 bezeichnet und nach Abs. 7 folgender Abs. 8 eingefügt:')
    expect(reason).toBeNull()
    expect(ops).toMatchObject([
      { kind: 'renumber', target: { para: '§ 7', abs: '8' }, to: '(9)', toLast: null },
      { kind: 'insertAfter', anchor: { para: '§ 7', abs: '7' }, child: 'abs', childIds: ['8'] },
    ])
    expect(op('In § 7 wird die bisherige Z 8 als Z 9 bezeichnet.')).toMatchObject({ kind: 'renumber', to: '9.' })
  })

  it('refuses another level, a sentence, and „durch … bezeichnet"', () => {
    for (const line of [
      'In § 7 wird der bisherige Abs. 8 als Z 9 bezeichnet.',
      'In § 7 Abs. 1 wird der erste Satz als Abs. 9 bezeichnet.',
      'In § 174 wird der bisherige Abs. 8 durch Abs. 11 bezeichnet und werden nach Abs. 7 folgende neue Abs. 8 bis 10 eingefügt:',
    ]) expect(parseInstruction(line).ops, line).toEqual([])
  })
})

describe('a unit named by its designation (01.10.2026)', () => {
  it('refuses „der Absatz mit der Bezeichnung (6)" instead of deleting the text „(6)"', () => {
    for (const line of [
      // Abgabenänderungsgesetz 2025, KfzStG 1992 § 5: a second „(6)" behind „(7)".
      'In § 5 entfällt nach Abs. 7 der Absatz mit der Bezeichnung "(6)" .',
      // 1. AußWV 2011: a document, not the words of its name.
      'Darstellung der Anlage als PDF mit der Bezeichnung "CHEMIKALISCHER ANNEX" entfällt.',
    ]) {
      const parsed = parseInstruction(line)
      expect(parsed.ops, line).toEqual([])
      expect(parsed.reason, line).toMatch(/Bezeichnung benannt/)
    }
  })

  it('still reads a designation as an operand where it is one', () => {
    expect(op('In § 5 wird die Bezeichnung "Bundesminister" durch die Bezeichnung "Bundesministerin" ersetzt.')).toMatchObject({ kind: 'replacePhrase' })
  })
})

describe('„angefügt" beside a unit of the new one\'s own level (25.10.2026)', () => {
  // KommAustria-Gesetz § 35 of 48/ME XXVIII: read as an append, Abs. 1h became
  // a child of Abs. 2 and the page printed (1f), (2), (1h), (3).
  it('reads the place word, and the side it names', () => {
    expect(op('In § 35 wird vor Abs. 2 folgender Abs. 1h angefügt:')).toMatchObject({ kind: 'insertAfter', where: 'before', child: 'abs', childIds: ['1h'], anchor: { para: '§ 35', abs: '2', level: 'abs' } })
    expect(op('In § 47 wird nach dem Abs. 1 folgender Abs. 1a angefügt:')).toMatchObject({ kind: 'insertAfter', where: 'after', child: 'abs', anchor: { para: '§ 47', abs: '1' } })
    // Without a place word the new unit follows the one named.
    expect(op('Dem § 63 Abs. 4 wird folgender Absatz 4a angefügt:')).toMatchObject({ kind: 'insertAfter', where: 'after', anchor: { abs: '4', level: 'abs' } })
  })

  it('cuts a deeper place handed on to the new unit\'s level', () => {
    const { ops, reason } = parseInstruction('In § 78 Abs. 1 wird in Z 11 lit. c der Punkt durch den Ausdruck " , oder" ersetzt und es wird folgende Z 12 angefügt:')
    expect(reason).toBeNull()
    expect(ops[1]).toMatchObject({ kind: 'insertAfter', where: 'after', child: 'z', childIds: ['12'], anchor: { abs: '1', z: '11', lit: null, level: 'z' } })
  })

  it('keeps the append where the address names the host', () => {
    expect(op('Dem § 5 Abs. 2 wird folgende Z 4 angefügt:')).toMatchObject({ kind: 'append', child: 'z', target: { abs: '2', level: 'abs' } })
    expect(op('Dem § 5 wird folgender Abs. 4 angefügt:')).toMatchObject({ kind: 'append', child: 'abs', target: { para: '§ 5', level: 'para' } })
  })

  it('honours „vor" for a § and a Satz, and refuses it where nothing can stand in front', () => {
    expect(op('Vor § 5 wird folgender § 4a samt Überschrift angefügt:')).toMatchObject({ kind: 'insertAfter', where: 'before', child: 'para' })
    expect(op('In § 6 Abs. 1 wird vor dem letzten Satz folgender Satz angefügt:')).toMatchObject({ kind: 'insertAfter', where: 'before', child: 'satz', anchor: { satz: 'letzter' } })
    expect(parseInstruction('Dem § 5 wird vor Abs. 2 folgende Z 3 angefügt:').reason).toMatch(/„vor"/)
    // Two Absätze to stand beside, one new one: no place.
    expect(parseInstruction('Dem § 13 Abs. 1 und 3 wird jeweils folgender Abs. 5 angefügt:').ops).toEqual([])
  })
})

describe('a heading named by the § below it (25.10.2026)', () => {
  // PRIIP-Vollzugsgesetz § 3 (30/ME XXVIII), Unternehmensgesetzbuch § 283
  // (4/ME XXVIII): read through the plain „lautet", the § was the target and
  // its text was replaced by the heading.
  it('reads „die Überschrift vor § 3" as that §\'s own heading', () => {
    expect(op('Die Überschrift vor § 3 lautet:')).toMatchObject({ kind: 'replaceHeading', target: { para: '§ 3', heading: true } })
    expect(op('Die Überschrift vor § 283 wird durch folgende Paragrafenüberschrift ersetzt:')).toMatchObject({ kind: 'replaceHeading', target: { para: '§ 283', heading: true } })
  })

  it('refuses the heading of a group above the §', () => {
    for (const line of ['Die Zwischenüberschrift vor § 48a lautet:', 'Die Abschnittsbezeichnung vor § 22 lautet:', 'Die Abschnittsüberschrift vor § 6 lautet:']) {
      expect(parseInstruction(line).reason, line).toMatch(/Gliederungseinheit/)
    }
  })
})

describe('the units an instruction brings into being (26.10.2026)', () => {
  it('reads them off the op, its payload and its line — one reading for lock, denominator and guard', () => {
    // A whole Abschnitt replaced by its §§: the line names the Abschnitt only.
    const division = op('Im 3. Hauptstück wird der 1. Abschnitt durch folgenden 1., 2. und 3. Abschnitt samt Überschriften ersetzt:')
    expect(createdParagraphs(division, [{ level: 'para', id: '14' }, { level: 'para', id: '14a' }], '')).toEqual(['§ 14', '§ 14a'])
    // The new numbers of a renumbering run.
    expect(createdParagraphs(op('Die §§ 88 bis 90 erhalten die Paragraphenbezeichnungen "§ 69." bis "§ 71." .'), [], '')).toEqual(['§ 69', '§ 70', '§ 71'])
    // A schedule stays a schedule.
    const line = 'Nach der Anlage 4 wird folgende Anlage 5 eingefügt:'
    expect(createdParagraphs(op(line), [], line)).toEqual(['Anlage 5'])
  })

  it('reads a plural of schedules as the list it is', () => {
    expect(createdUnits('Der Verordnung werden folgende Anlagen 11 und 12 angefügt:')).toEqual(['Anlage 11', 'Anlage 12'])
    expect(mentionedUnits('Die Anlagen 6, 7 und 10 entfallen.')).toEqual(['Anlage 6', 'Anlage 7', 'Anlage 10'])
    expect(mentionedUnits('Die Anhänge VIII und IX entfallen.')).toEqual(['Anhang VIII', 'Anhang IX'])
  })

  it('reads the places a line lists behind its colon', () => {
    // 64/ME XXVIII: refused for „in der grammatikalisch richtigen Form", and
    // §§ 5c and 8a were neither counted nor locked.
    const line = 'In der jeweils grammatikalisch richtigen Form wird in den folgenden Paragraphen die Bezeichnung "das Bundesministerium für Gesundheit und Frauen" durch die Bezeichnung "das zuständige Bundesministerium" ersetzt: § 5a Abs. 2 bis 4 sowie Abs. 7 Z 3, § 5c Abs. 1, § 6a Abs. 1 und § 8a.'
    expect(parseInstruction(line).ops).toEqual([])
    expect(mentionedUnits(line)).toEqual(['§ 5a', '§ 5c', '§ 6a', '§ 8a'])
    // A payload behind the colon is no list of places.
    expect(mentionedUnits('In § 5 wird folgender Satz angefügt: "Gemäß § 7 gilt das."')).toEqual(['§ 5'])
  })

  it('names the lettered §§ of a range for the lock, and still refuses what it cannot apply', () => {
    // 83/ME XXVIII: the Abschnitt heading keeps the line refused, the lock
    // names § 68a to § 68e as well as the two ends.
    const line = 'Die Überschrift des VII. Abschnittes sowie die §§ 68 bis 68f lauten:'
    expect(parseInstruction(line).ops).toEqual([])
    expect(mentionedUnits(line)).toEqual(['§ 68', '§ 68a', '§ 68b', '§ 68c', '§ 68d', '§ 68e', '§ 68f'])
    expect(expandRange('68', '68f')).toBeNull()
  })

  it('knows a line on the whole text', () => {
    expect(addressesWholeText('Im gesamten Gesetzestext wird jeweils')).toBe(true)
    expect(addressesWholeText('In § 5 wird die Wortfolge "im gesamten Gesetzestext" gestrichen.')).toBe(false)
  })
})

describe('ranges and lists the address reading missed (26.10.2026)', () => {
  const target = (line: string): NovaoAddress => opAddress(op(line))!
  it('reads a range whose end repeats the § sign, or names its letter alone', () => {
    expect(namedParagraphs(target('Die § 48a bis § 48d samt Überschrift lauten:'))).toEqual(['§ 48a', '§ 48b', '§ 48c', '§ 48d'])
    expect(namedParagraphs(target('§ 14 bis § 20 jeweils samt Überschrift lauten:'))).toEqual(['§ 14', '§ 15', '§ 16', '§ 17', '§ 18', '§ 19', '§ 20'])
    expect(namedParagraphs(target('§§ 34a bis e samt Überschriften lauten:'))).toEqual(['§ 34a', '§ 34b', '§ 34c', '§ 34d', '§ 34e'])
  })

  it('reads the second schedule of „Die Anlage 1 und 2 lauten"', () => {
    expect(namedParagraphs(target('Die Anlage 1 und 2 lauten:'))).toEqual(['Anlage 1', 'Anlage 2'])
  })

  it('takes a bare number above the § behind an Absatz for the next § of a plural list', () => {
    // 58/ME XXVIII: read as Abs. 63 of § 55 and Abs. 233 of § 224.
    const places = parseInstruction('In den §§ 55 Abs. 2, 63, 224 Abs. 2 und 233 wird das Wort "elektronisch" jeweils durch die Wortfolge "mit Formular" ersetzt.').ops.map((o) => addressKey(opAddress(o)!))
    expect(places).toEqual(['§ 55 Abs. 2', '§ 63', '§ 224 Abs. 2', '§ 233'])
    // Below the § it stands under, the number stays an Absatz — and behind a
    // Ziffer, a number above the § stays a Ziffer („§§ 2 Z 5, 12 und 19").
    expect(parseInstruction('In den §§ 143 Abs. 108 und 109 wird jeweils das Wort "a" durch das Wort "b" ersetzt.').ops.map((o) => addressKey(opAddress(o)!))).toEqual(['§ 143 Abs. 108'])
    expect(parseInstruction('In den §§ 2 Z 5, 12 und 19 wird jeweils das Wort "a" durch das Wort "b" ersetzt.').ops.map((o) => [addressKey(opAddress(o)!), opAddress(o)!.siblings])).toEqual([['§ 2 Z 5', ['12', '19']]])
  })

  it('keeps a word glued to the § number out of the number', () => {
    // 61/ME XXVIII: „13. § 42wird wie folgt geändert:" was § „42wird".
    expect(target('§ 42wird wie folgt geändert:').para).toBe('§ 42')
    expect(target('§ 12aa lautet:').para).toBe('§ 12aa')
  })
})

describe('a § renumbered with its new designation written out (26.10.2026)', () => {
  const renames = (line: string): string[] => {
    const { ops, reason } = parseInstruction(line)
    expect(reason, line).toBeNull()
    return ops.map((o) => (o.kind === 'renumber' ? `${o.target.para} → ${o.to}` : o.kind))
  }

  it('reads „wird zu § 22", „erhält die Bezeichnung § 22", „wird in § 22 umbenannt" and „wird als § 22 bezeichnet"', () => {
    // 51/ME XXVIII: „Der bisherige § 14 wird zu § 22." stayed § 14.
    for (const line of ['16. Der bisherige § 14 wird zu § 22.', 'Der bisherige § 14 erhält die Bezeichnung § 22 .', '§ 14 wird in § 22 umbenannt.', 'Der bisherige § 14 wird als § 22 bezeichnet.']) {
      expect(renames(line), line).toEqual(['§ 14 → § 22'])
    }
  })

  it('renames a list one by one, in order, and a range as its §§', () => {
    expect(renames('Die bisherigen §§ 4 und 5 erhalten die Paragraphenbezeichnungen §§ 12 und 13.')).toEqual(['§ 4 → § 12', '§ 5 → § 13'])
    expect(renames('Die bisherigen §§ 14 bis 16 werden zu den §§ 22 bis 24.')).toEqual(['§ 14 → § 22', '§ 15 → § 23', '§ 16 → § 24'])
    expect(renames('Die bisherigen §§ 3 und 5 erhalten die Bezeichnungen §§ 2 und 3 und im § 2 entfällt die Wortfolge "erster Satz".')).toEqual(['§ 3 → § 2', '§ 5 → § 3', 'deletePhrase'])
  })

  it('hands the renamed § on to the clause behind it', () => {
    // 125/ME XXVIII: „§ 56a erhält die Bezeichnung § 56 und wird wie folgt geändert:"
    const { ops } = parseInstruction('§ 56a erhält die Bezeichnung § 56 und wird wie folgt geändert:')
    expect(ops).toMatchObject([{ kind: 'renumber', target: { para: '§ 56a' }, to: '§ 56' }, { kind: 'container', target: { para: '§ 56' } }])
    expect(renames('§ 3 erhält die Bezeichnung § 1 und lautet:')).toEqual(['§ 3 → § 1', 'replace'])
  })

  it('reads „wird zu § 17 und lautet" as the renumbering and the new text of the § it arrives as', () => {
    expect(parseInstruction('Der bisherige § 10 wird zu § 17 und lautet samt Überschrift:').ops).toMatchObject([
      { kind: 'renumber', target: { para: '§ 10' }, to: '§ 17' },
      { kind: 'replace', target: { para: '§ 17', level: 'para' } },
    ])
  })

  it('reads a § drawn into Abs. 1 on the way, and hands on that Absatz (51/ME XXVIII: § 15 → § 23 Abs. 1)', () => {
    expect(parseInstruction('Der bisherige § 15 wird zu § 23 Abs. 1; ihm wird folgender Abs. 2 angefügt:').ops).toMatchObject([
      { kind: 'renumber', target: { para: '§ 15', level: 'para' }, to: '§ 23' },
      { kind: 'renumber', target: { para: '§ 15', abs: '', level: 'abs' }, to: '(1)' },
      { kind: 'insertAfter', anchor: { para: '§ 23', abs: '1' }, child: 'abs', childIds: ['2'] },
    ])
    for (const line of ['Der bisherige Text des § 3 wird zu § 3 Abs. 1 und es wird folgender Abs. 2 angefügt:', '§ 13 erhält die Bezeichnung § 13 Abs. 1; es wird folgender Abs. 2 angefügt:', '§ 19 erhält die Bezeichnung § 19. (1) ; folgender Abs. 2 wird angefügt:']) {
      const { ops, reason } = parseInstruction(line)
      expect(reason, line).toBeNull()
      expect(ops[0], line).toMatchObject({ kind: 'renumber', target: { abs: '', level: 'abs' }, to: '(1)' })
      expect(ops.some((o) => o.kind === 'renumber' && o.target.level === 'para'), line).toBe(false)
    }
  })

  it('hands a § renumbered earlier in the line on under its new number (2/ME XXVIII)', () => {
    const { ops } = parseInstruction('§ 14b erhält die Paragraphenbezeichnung "§ 16." ; der bisherige § 14b erhält die Absatzbezeichnung "(1)" und es wird folgender Abs. 2 angefügt:')
    expect(ops.at(-1)).toMatchObject({ kind: 'insertAfter', anchor: { para: '§ 16', abs: '1' } })
  })

  it('refuses what is not one § named alone: a unit below it, a second sentence, a § of two versions, a count that does not match', () => {
    for (const line of [
      // Read as one sentence it renamed § 74 to itself and lost the deletion.
      '§ 74 samt Überschrift entfällt. § 74a erhält die Bezeichnung § 74 .',
      '§ 622 in der Fassung des Bundesgesetzes BGBl. I Nr. 45/2005 erhält die Bezeichnung § 623 .',
      'Die bisherigen §§ 4 und 5 erhalten die Bezeichnungen §§ 12 bis 14.',
    ]) expect(parseInstruction(line).ops, line).toEqual([])
    // An Absatz that becomes the § is no § renamed: the line is refused whole.
    expect(parseInstruction('§ 81 Abs. 2 entfällt und Abs. 1 wird zu § 81.').reason).toMatch(/Ziel nicht eindeutig/)
    // Two clauses, each its own renumbering — carried out at once.
    expect(parseInstruction('§ 59 wird zu § 61 und § 60 wird zu § 62.').ops.map((o) => (o.kind === 'renumber' ? `${o.target.para} → ${o.to}` : o.kind))).toEqual(['§ 59 → § 61', '§ 60 → § 62'])
    // An Absatz that becomes the § is no § renamed; the line is refused whole.
    expect(parseInstruction('§ 129 Abs. 2 entfällt, der bisherige Abs. 1 erhält die Bezeichnung § 129.').reason).toMatch(/Ziel nicht eindeutig/)
  })
})

describe('a designation written out (26.10.2026)', () => {
  /** Each operation as „kind level: § Abs./Z/lit +siblings → to". */
  const read = (line: string) => parseInstruction(line).ops.map((o) => {
    const a = opAddress(o)!
    return `${o.kind} ${a.level}: ${a.para}${a.abs !== null ? ` Abs. ${a.abs}` : ''}${a.z !== null ? ` Z ${a.z}` : ''}${a.lit !== null ? ` lit. ${a.lit}` : ''}${a.siblings.length ? ` +${a.siblings.join(',')}` : ''}${o.kind === 'renumber' ? ` → ${o.to}` : ''}`
  })

  it('reads „Absatz 2" as „Abs. 2", where it inherited the Absatz of the clause before (90C297D5)', () => {
    expect(read('Im § 20 wird nach dem Abs.1 folgender neuer Abs. 2 eingefügt; der bisherige Absatz 2 erhält die Bezeichnung "(3)" .')).toEqual(['insertAfter abs: § 20 Abs. 1', 'renumber abs: § 20 Abs. 2 → (3)'])
    expect(read('Im § 20 erhält der bisherige Absatz 2 die Bezeichnung "(3)".')).toEqual(['renumber abs: § 20 Abs. 2 → (3)'])
  })

  it('confines a phrase to the Absatz the words name, not the whole § (0F9A8F06)', () => {
    expect(read('In § 5 wird im neuen Absatz 3 der Ausdruck "Verordnung" durch "Verordnungen" ersetzt.')).toEqual(['replacePhrase abs: § 5 Abs. 3'])
  })

  it('repeals the Absätze, not the § (harvested corpus, 45BB5DFC and E5EFB286)', () => {
    expect(read('In § 3 entfallen die Absätze 2 bis 4.')).toEqual(['delete abs: § 3 Abs. 2 +3,4'])
    expect(read('§ 1 Absätze 3 bis 5 entfallen. Die nachfolgenden Absätze 6 bis 8 erhalten die Bezeichnung "3" , "4" und "5" .')).toEqual(['delete abs: § 1 Abs. 3 +4,5', 'renumber abs: § 1 Abs. 6 → 3', 'renumber abs: § 1 Abs. 7 → 4', 'renumber abs: § 1 Abs. 8 → 5'])
  })

  it('reads „litera b" as lit. b, and an Absatzbezeichnung as no Absatz', () => {
    expect(read('In § 2 Z 4 litera b wird das Wort "alt" durch das Wort "neu" ersetzt.')).toEqual(['replacePhrase lit: § 2 Z 4 lit. b'])
    expect(read('In § 3 Abs. 1 entfällt die Absatzbezeichnung "(1)".')).toEqual(['renumber abs: § 3 Abs. 1 → '])
  })
})

describe('„gestrichen" ends a clause like „entfällt" (27.10.2026)', () => {
  const read = (line: string) => {
    const { ops, reason } = parseInstruction(line)
    return [...ops.map((o) => {
      const a = opAddress(o)!
      return `${o.kind} ${a.level}: ${a.para}${a.abs !== null ? ` Abs. ${a.abs}` : ''}${a.z !== null ? ` Z ${a.z}` : ''}${o.kind === 'replacePhrase' ? ` „${o.from}" → „${o.to}"` : o.kind === 'deletePhrase' ? ` „${o.text}"` : ''}`
    }), ...(reason ? [`! ${reason}`] : [])]
  }

  it('reads the replacement and the deletion of one clause apart (32/ME XXVIII, E-ControlG § 23)', () => {
    expect(read('In § 23 erhält der bisherige Abs. 2 die Absatzbezeichnung "(4)" ; in Abs. 4 (neu) werden im Einleitungsteil der Ausdruck "E-Control" durch den Ausdruck "Regulierungsbehörde" ersetzt und das Wort "dabei" gestrichen.')).toEqual([
      'renumber abs: § 23 Abs. 2',
      'replacePhrase satz: § 23 Abs. 4 „E-Control" → „Regulierungsbehörde"',
      'deletePhrase abs: § 23 Abs. 4 „dabei"',
    ])
    expect(read('In § 20 Abs. 3 Z 2 wird die Wortfolge "für Landwirtschaft" gestrichen und die Wortfolge "Soziales" durch die Wortfolge "Arbeit, Soziales" ersetzt.')).toEqual([
      'deletePhrase z: § 20 Abs. 3 Z 2 „für Landwirtschaft"',
      'replacePhrase z: § 20 Abs. 3 Z 2 „Soziales" → „Arbeit, Soziales"',
    ])
  })

  it('no longer runs a deletion into the next clause (AC796DAE: Z 3 went in behind Z 1)', () => {
    expect(read('In § 24 Z 1 wird am Ende das Wort "sowie" gestrichen; in § 24 Z 2 wird der Punkt am Ende durch das Wort "sowie" ersetzt.')).toEqual([
      'deletePhrase z: § 24 Z 1 „sowie"',
      'replacePhrase z: § 24 Z 2 „." → „sowie"',
    ])
  })

  it('keeps „gestrichen und durch … ersetzt" one replacement (217ED740)', () => {
    expect(read('In § 3 Z 3 lit. a wird nach der Wortfolge "Fruchtsaft aus Konzentrat" das Wort "oder" gestrichen und durch einen Beistrich ersetzt.')).toEqual(['replacePhrase lit: § 3 Z 3 „oder" → „,"'])
  })
})

describe('a deletion that names a part of the unit (19.11.2026)', () => {
  const refusal = (line: string) => parseInstruction(line).reason ?? ''

  // Each of these used to be read as the deletion of the whole addressed
  // unit — a § or an Anlage the consolidation then reported as repealed.
  it('refuses a struck part the address does not read, whatever the noun', () => {
    expect(refusal('In der Anlage 2 entfallen die Zeilen betreffend den Lehrberuf Karosseriebautechnik.')).toMatch(/^Teilstreichung \(„Zeilen"\)/)
    // A time phrase says when, not what (19.11.2026): the whole unit goes, and
    // the struck part behind the phrase is still what the refusal names.
    for (const line of ['§ 8 Abs. 2 entfällt mit Ablauf des 31. Dezember 2026.', '§ 8 Abs. 2 wird mit Ablauf des 31. Dezember 2026 aufgehoben.']) {
      expect(refusal(line)).toBe('')
      expect(parseInstruction(line).ops.map((o) => o.kind)).toEqual(['delete'])
    }
    expect(refusal('Im § 1 entfällt mit Wirksamkeit ab dem 1. Jänner 2024 die Gemeinde Goldegg.')).toMatch(/^Teilstreichung \(„Gemeinde"\)/)
    expect(refusal('In Anlage 1 werden folgende Aufzählungen gestrichen: "73-07 – Sonstiges"')).toMatch(/„Aufzählungen"/)
    expect(refusal('In § 5 entfällt die Überschrift.')).toMatch(/„Überschrift"/)
    expect(refusal('Vor § 16 entfällt die Abschnittsüberschrift.')).toMatch(/„Abschnittsüberschrift"/)
    expect(refusal('In § 9 Abs. 2b entfällt das Anführungszeichen am Anfang.')).toMatch(/„Anführungszeichen"/)
    expect(refusal('In der Tabelle des Anhangs B entfallen die Zeilen der Positionen 39 und 40.')).toMatch(/„Zeilen"/)
    expect(refusal('In den §§ 23 und 24 entfallen die Paragraphenbezeichnungen.')).toMatch(/„Paragraphenbezeichnungen"/)
    expect(refusal('In § 46 Abs. 5 entfällt der zweite Unterabsatz.')).toMatch(/„Unterabsatz"/)
    expect(refusal('In § 365v entfällt der dritte Absatz.')).toMatch(/„Absatz"/)
  })

  // A designation the address did not take is a part too: the Absatz stayed
  // the target, and its Ziffern 11 to 20 would have taken it with them.
  it('refuses a unit named after the verb that the address did not read', () => {
    expect(refusal('In § 4 Abs. 2 entfallen die Ziffern 11 bis 20.')).toMatch(/„Ziffern"/)
    expect(refusal('In § 18 wird folgender Abs. 5 gestrichen:')).toMatch(/„Abs"/)
  })

  // The subject in front of the verb is the address — or a part of it the
  // address did not read (19.11.2026). Each line is from the corpus, and each
  // was carried out as the deletion of the unit in brackets.
  it('refuses a struck part named in front of the verb, with no auxiliary', () => {
    const cases: [string, string][] = [
      ['Anhang III Teil B Tabelle 2 entfällt.', 'Teil'], // Anhang III
      ['§ 144 Abs. 2 Posten F. III. entfällt und der unmittelbar nachfolgende Posten IV. erhält die Bezeichnung "III." .', 'Posten'], // Abs. 2
      ['Das und am Ende von § 62 Abs.2 Z 2 entfällt.', 'und'], // Z 2
      ['Der 3. Abschnitt der Anlage (Masterstudien für das Lehramt Sekundarstufe [Allgemeinbildung] in nur einem Unterrichtsfach) entfällt.', 'Abschnitt'], // the Anlage
      ['In der Inhaltsübersicht entfällt § 19: Sanierung und § 30: Geldbeträge .', 'Inhaltsübersicht'], // § 19
      ['§ 33 Tarifpost 8 entfällt.', 'Tarifpost'], // § 33
      ['Die Überschrift vor § 25 entfällt.', 'Überschrift'], // § 25
      ['Die Überschrift des 1. Abschnitts sowie § 6 entfallen.', 'Abschnitts'], // only the heading of § 6
      ['Der VII. Teil samt Überschrift sowie § 119 entfallen.', 'VII'], // only § 119
      ['In Abschnitt D des Teiles 2 der Anlage zu § 2 entfallen die Z 4 bis 30.', 'Abschnitt'], // Z 4 to 30 of the Anlage, whichever Abschnitt
    ]
    for (const [line, word] of cases) expect(refusal(line), line).toBe(`Teilstreichung („${word}") — keine ganze Einheit`)
    // Read as § 43 before; since 14.12.2026 the part behind the schedule's owner refuses it first.
    expect(refusal('Z 14 der Anlage 2 zu Artikel I § 43, Teil 1 Passiva entfällt.')).toBe('Bezug einer Anlage nicht gelesen: Anlage 2 zu Artikel I § 43, Teil')
  })

  // „jeweils" in front of the sentence: each address takes it (19.11.2026).
  it('gives „jeweils … der letzte Satz" to every address of the list', () => {
    const places = (line: string) => parseInstruction(line).ops.map((o) => `${o.kind} ${'target' in o ? `${o.target.para} Abs. ${o.target.abs} ${o.target.satz}` : ''}`)
    // Strafrechtliches EU-Anpassungsgesetz (EU-JZG)
    expect(places('In § 14 Abs. 2, § 36 Abs. 1, § 52k Abs. 2, § 53k Abs. 2, § 95 Abs. 4, § 115 Abs. 3 und § 135 Abs. 1 entfällt jeweils der letzte Satz.')).toEqual(
      ['§ 14 Abs. 2', '§ 36 Abs. 1', '§ 52k Abs. 2', '§ 53k Abs. 2', '§ 95 Abs. 4', '§ 115 Abs. 3', '§ 135 Abs. 1'].map((p) => `delete ${p} letzter`),
    )
    expect(places('In § 15 Abs. 5 und § 16 Abs. 6 lautet jeweils der zweite Satz: "Neu."')).toEqual(['replace § 15 Abs. 5 zweiter', 'replace § 16 Abs. 6 zweiter'])
    // Without „jeweils", and where „jeweils" governs a word, nothing is spread.
    expect(refusal('In § 5 Abs. 1 und § 7 Abs. 2 entfällt der letzte Satz.')).toMatch(/^Teilstreichung/)
    expect(places('In § 5 Abs. 1 und § 7 Abs. 2 erster Satz wird jeweils das Wort "a" durch das Wort "b" ersetzt.').map((p) => p.split(' ').at(-1))).toEqual(['null', 'erster'])
  })

  it('still reads a subject that is all address', () => {
    expect(op('§ 4 Abs. 2 Z 2 zweiter Satz entfällt.')).toMatchObject({ kind: 'delete', target: { abs: '2', z: '2', satz: 'zweiter' } })
    expect(op('Die Überschriften zu den §§ 20 bis 43 entfallen.')).toMatchObject({ kind: 'delete', target: { para: '§ 20', heading: true } })
    expect(op('(Grundsatzbestimmung) § 73 Abs. 3 entfällt.')).toMatchObject({ kind: 'delete', target: { abs: '3' } })
    expect(op('§ 18 Abs. 9 in der Fassung des Bundesgesetzes BGBl. I Nr. 98/2018 entfällt.')).toMatchObject({ kind: 'delete', target: { abs: '9' } })
    expect(op('Anlage D/M (Lehrplan des Realgymnasiums für Berufstätige an der Theresianischen Militärakademie in Wr. Neustadt) entfällt.')).toMatchObject({ kind: 'delete' })
    expect(op('Z 1 lit. d des Anhangs entfällt.')).toMatchObject({ kind: 'delete', target: { z: '1', lit: 'd' } })
    expect(op('Der 4. Abschnitt entfällt.')).toMatchObject({ kind: 'delete', target: { level: 'abschnitt' } })
    // A division named with its §§: the §§ go, as the line says.
    expect(op('Das II. Hauptstück (§§ 53 bis 60) samt Überschrift entfällt.')).toMatchObject({ kind: 'delete', target: { para: '§ 53' } })
    expect(op('Der 2. Abschnitt mit den §§ 5, 6 und 7 entfällt.')).toMatchObject({ kind: 'delete', target: { para: '§ 5' } })
    // „Am Ende" is a place; the refusal names what stands behind the verb.
    expect(refusal('Am Ende des § 6 Abs. 5 entfällt das Anführungszeichen.')).toMatch(/„Anführungszeichen"/)
  })

  it('still reads the deletion of a unit, a sentence, a Schlussteil and a heading', () => {
    expect(op('§ 39 Abs. 3 entfällt.')).toMatchObject({ kind: 'delete', target: { abs: '3' } })
    expect(op('In § 5 entfällt Abs. 2.')).toMatchObject({ kind: 'delete', target: { abs: '2' } })
    expect(op('In § 40 Abs. 6 entfällt der dritte Satz.')).toMatchObject({ kind: 'delete', target: { satz: 'dritter' } })
    expect(op('In § 22 Abs. 4 entfällt der gesamte Schlussteil nach der Tabelle.')).toMatchObject({ kind: 'delete', target: { satz: 'schluss' } })
    expect(op('§ 84g entfällt samt Überschrift.')).toMatchObject({ kind: 'delete', withHeading: true })
    expect(op('§ 6 entfällt einschließlich der Überschrift Beimischung von biogenen Stoffen.')).toMatchObject({ kind: 'delete', target: { para: '§ 6' } })
    expect(op('Es entfällt die Überschrift des § 19.')).toMatchObject({ kind: 'delete', target: { para: '§ 19', heading: true } })
    expect(op('In § 7 wird Abs. 3 aufgehoben.')).toMatchObject({ kind: 'delete', target: { abs: '3' } })
  })
})

describe('the sentence a „folgender Satz wird angefügt" inherits (19.11.2026)', () => {
  const ops = (line: string) => parseInstruction(line).ops
  it('appends at the unit end after the named sentence was deleted', () => {
    const [, append] = ops('In § 35 Abs. 1 entfällt der dritte Satz; folgender Satz wird angefügt:')
    expect(append).toMatchObject({ kind: 'append', child: 'satz', target: { abs: '1', satz: null, level: 'abs' } })
  })
  it('keeps the place behind a replaced end mark', () => {
    expect(ops('In § 57 Abs. 2 erster Satz wird am Ende der Punkt durch einen Beistrich ersetzt und folgender Halbsatz angefügt:')).toEqual([
      expect.objectContaining({ kind: 'append', child: 'halbsatz', target: expect.objectContaining({ satz: 'erster' }), endMark: { from: '.', to: ',' } }),
    ])
  })
  it('refuses where the sentence may have been only the locator of a change', () => {
    expect(parseInstruction('In § 14 Abs. 2 wird im zweiten Satz das Zitat "§ 11" durch das Zitat "§ 11 Abs. 1" ersetzt und folgender letzter Satz angefügt:').reason).toMatch(/Anfügung eines Satzes nach einer Änderung im zweiter Satz/)
    expect(parseInstruction('In § 33 Abs. 1 wird im zweiten Satz die Wortfolge "a" durch die Wortfolge "b" ersetzt und folgende Sätze nach dem dritten Satz angefügt:').reason).toMatch(/Stelle nicht eindeutig/)
    // Behind the last sentence both readings are the end.
    expect(parseInstruction('In § 24g Abs. 1 letzter Satz entfällt das Wort "zu" und folgender Satz wird angefügt:').reason).toBeNull()
  })
  it('refuses an append „an Stelle" of a sentence', () => {
    expect(parseInstruction('In § 8 Abs. 1 werden an Stelle des dritten Satzes folgende Sätze angefügt:').reason).toMatch(/^„An Stelle"/)
    expect(parseInstruction('In § 16 Abs. 2 werden anstelle des letzten Satzes folgende Sätze angefügt:').reason).toMatch(/^„An Stelle"/)
  })
})

describe('„nach der Z 3 folgender Satz angefügt" (19.11.2026)', () => {
  it('appends to the unit above, behind the Ziffer named', () => {
    const op = parseInstruction('In § 18 Abs. 2 wird nach der Z 3 folgender Satz angefügt:').ops[0] as Extract<NovaoOp, { kind: 'append' }>
    expect(op.kind).toBe('append')
    expect([op.target.abs, op.target.z, op.target.level, op.child, op.behind]).toEqual(['2', null, 'abs', 'satz', { level: 'z', id: '3' }])
    const lit = parseInstruction('In § 1 Abs. 8 wird nach der lit. k. folgender Satz angefügt:').ops[0] as Extract<NovaoOp, { kind: 'append' }>
    expect([lit.target.abs, lit.target.lit, lit.target.level, lit.behind]).toEqual(['8', null, 'abs', { level: 'lit', id: 'k' }])
  })

  it('leaves an append to the unit itself and a sentence place alone', () => {
    const own = parseInstruction('Dem § 18 Abs. 2 Z 3 wird folgender Satz angefügt:').ops[0] as Extract<NovaoOp, { kind: 'append' }>
    expect([own.target.z, own.behind]).toEqual(['3', undefined])
    const satz = parseInstruction('In § 1 Abs. 5 wird nach dem zweiten Satz folgender Satz angefügt:').ops[0] as Extract<NovaoOp, { kind: 'append' }>
    expect([satz.target.satz, satz.behind]).toEqual(['zweiter', undefined])
  })
})

describe('Roman schedules in an enumeration (19.11.2026)', () => {
  // 58/ME XXVIII: Anhang IX was named by no reading, and its annex block said
  // the instruction was not found; 150/ME counted Anlagen II and IV, not III.
  it('reads a Roman sibling, an announced plural and a Roman run', () => {
    const both = parseInstruction('Anhang VIII und IX lauten:').ops[0] as Extract<NovaoOp, { kind: 'replace' }>
    expect([both.target.para, both.target.siblings]).toEqual(['Anhang VIII', ['IX']])
    expect(createdUnits('Anhang VIII wird durch folgende Anhänge VIII und IX ersetzt:')).toEqual(['Anhang VIII', 'Anhang IX'])
    expect(createdUnits('Nach Anlage I zu Art. II werden folgende Anlagen II bis IV zu Art. II angefügt:')).toEqual(['Anlage II', 'Anlage III', 'Anlage IV'])
    expect(mentionedUnits('Nach Anlage I zu Art. II werden folgende Anlagen II bis IV zu Art. II angefügt:')).toContain('Anlage III')
  })

  it('keeps Arabic schedules and Literae as they were', () => {
    const arabic = parseInstruction('Anlage 2 und 3 lauten:').ops[0] as Extract<NovaoOp, { kind: 'replace' }>
    expect(arabic.target.siblings).toEqual(['3'])
    const lit = parseInstruction('In § 21c Z 1 lit. i und v entfällt das Wort „und".').ops[0] as Extract<NovaoOp, { kind: 'deletePhrase' }>
    expect([lit.target.lit, lit.target.siblings]).toEqual(['i', ['v']])
  })
})

// „… entfallen die Paragraphenbezeichnungen; die Abs. … werden nach § 17a …
// eingereiht" (116/ME XXVIII, IESG and IEF-Service-GmbH-G): refused as a
// Teilstreichung, the line still names its §§ (19.11.2026).
describe('addressedUnits — a refused line with an „eingereiht" clause', () => {
  it('names the §§ of both clauses', () => {
    const units = addressedUnits('In den §§ 30 bis 33 entfallen die Paragraphenbezeichnungen; die Abs. 3 bis 6 werden nach § 27 Abs. 2 (neu) eingereiht.')
    expect(units.paras).toEqual(['§ 30', '§ 31', '§ 32', '§ 33', '§ 27'])
    expect(units.reason).toBeNull()
    // The engine still refuses the line.
    expect(parseInstruction('In den §§ 30 bis 33 entfallen die Paragraphenbezeichnungen; die Abs. 3 bis 6 werden nach § 27 Abs. 2 (neu) eingereiht.').ops).toEqual([])
  })
})

describe('the siblings of a Roman Artikel (19.11.2026)', () => {
  it('takes the Arabic form its first one takes', () => {
    const [a] = parseAddressList('Art. I und II entfallen.')!
    expect(a).toMatchObject({ para: 'Art. 1', siblings: ['2'] })
    expect(namedParagraphs(parseAddressList('Die Art. II und III samt Bezeichnung entfallen.')![0]!)).toEqual(['Art. 2', 'Art. 3'])
    // A schedule keeps its numbering as written.
    expect(namedParagraphs(parseAddressList('Anhang VIII und IX lauten:')![0]!)).toEqual(['Anhang VIII', 'Anhang IX'])
  })
})

describe('the heading of a division named by the § above it (19.11.2026)', () => {
  // 22e95d18: read as § 11, the heading replaced the §'s text.
  it('refuses „Die Abschnittsüberschrift nach § 11 lautet:" instead of replacing § 11', () => {
    for (const line of ['Die Abschnittsüberschrift nach § 11 lautet:', 'Die Abschnittsüberschrift nach § 11 „5. Abschnitt Durchführung“ lautet:']) {
      const r = parseInstruction(line)
      expect(r.ops).toEqual([])
      expect(r.reason).toMatch(/Gliederungseinheit/)
    }
  })
})

describe('a colon inside a quotation (19.11.2026)', () => {
  // BVergG 2018 Anhang VIII Z 3, BGBl. I Nr. 8/2026: cut at „http:", the
  // head held no verb and the line was refused.
  it('reads the verb behind a quoted URL', () => {
    const r = parseInstruction('In Anhang VIII Z 3 wird der Ausdruck „http://simap.europa.eu“ durch den Ausdruck „https://ted.europa.eu“ ersetzt.')
    expect(r.reason).toBeNull()
    expect(r.ops).toMatchObject([{ kind: 'replacePhrase', target: { para: 'Anhang VIII', z: '3' }, from: 'http://simap.europa.eu', to: 'https://ted.europa.eu' }])
  })

  // 22e95d18: past the quoted colon, the guard for a division's heading speaks.
  it('refuses the heading of a division even with a colon in its quote', () => {
    expect(parseInstruction('Die Abschnittsüberschrift nach § 11 „5. Abschnitt: Durchführung genehmigungsfreier Bauvorhaben“ lautet:').reason).toMatch(/Gliederungseinheit/)
  })

  it('still cuts at the colon that opens the new text', () => {
    const r = parseInstruction('In § 3 wird nach Abs. 2 folgender Abs. 2a eingefügt: „(2a) Gilt: „x“.“')
    expect(r.reason).toBeNull()
    expect(r.ops[0]).toMatchObject({ kind: 'insertAfter', anchor: { para: '§ 3', abs: '2' } })
  })
})

describe('a mark „gesetzt" in front of a second insertion (13.12.2026)', () => {
  // Kärntner Jagdgesetz, draft 38532/2024, § 81 Abs. 1 lit. i; the same shape
  // stands in Bund drafts („… nach der Wortfolge ‚benötigt werden' ein
  // Beistrich gesetzt und die Wortfolge ‚…' eingefügt", Waffengesetz § 55).
  // Only „gesetzt und danach" was read, and the comma was dropped.
  it('carries the comma into the text that follows it without an anchor of its own', () => {
    expect(op('In § 81 Abs. 1 lit. i wird nach der Wortfolge "Personen- und Sachschäden" ein Beistrich gesetzt und die Wortfolge "sowie eine Unfallversicherung," eingefügt.')).toMatchObject({
      kind: 'insertPhrase',
      target: { para: '§ 81', abs: '1', lit: 'i' },
      anchor: 'Personen- und Sachschäden',
      where: 'after',
      text: ', sowie eine Unfallversicherung,',
    })
    expect(op('In § 39b Abs. 6 wird nach dem Wort "Fachhochschulen" ein Beistrich gesetzt sowie das Wort "Privathochschulen" eingefügt.')).toMatchObject({ anchor: 'Fachhochschulen', text: ', Privathochschulen' })
  })

  // Kärntner Jagdgesetz, draft 38532/2024, § 68 Abs. 1 Z 8a: two insertions,
  // each with its own anchor. Read as one, the comma was dropped and the
  // Wortfolge went in front of the comma's anchor word.
  it('reads a second insertion with an anchor of its own as a clause of its own', () => {
    const parsed = parseInstruction('In § 68 Abs. 1 Z 8a wird nach dem Wort "können" ein Beistrich gesetzt und vor dem Strichpunkt die Wortfolge "soweit nicht anderes vorgesehen ist" eingefügt.')
    expect(parsed.reason).toBeNull()
    expect(parsed.ops).toMatchObject([
      { kind: 'insertPhrase', target: { para: '§ 68', abs: '1', z: '8a' }, anchor: 'können', where: 'after', text: ',' },
      { kind: 'insertPhrase', target: { para: '§ 68', abs: '1', z: '8a' }, anchor: ';', where: 'before', text: 'soweit nicht anderes vorgesehen ist' },
    ])
  })

  // Kärntner Jagdgesetz § 89 Abs. 6: „vor dem Punkt" without „am Ende" is
  // no place the grammar reads (an abbreviation carries a Punkt too), so the
  // whole line is refused, never carried out without its comma.
  it('refuses the whole line where the second clause is not read', () => {
    const parsed = parseInstruction('In § 89 Abs. 6 wird nach dem Wort "teilzunehmen" ein Beistrich gesetzt und vor dem Punkt die Wortfolge "im Fall der Verhinderung" eingefügt.')
    expect(parsed.reason).not.toBeNull()
  })

  // A mark the line sets and no operation carries is a mark dropped: „ein
  // Beistrich gesetzt sowie die Wortfolge ‚A' durch die Wortfolge ‚B'
  // ersetzt" (Luftfahrtgesetz § 103), „ein Punkt gesetzt. Das nachfolgende
  // Wort ‚oder' entfällt." (read as inserting „oder").
  it('refuses a line whose set mark no operation carries', () => {
    for (const line of [
      'In § 103 Abs. 1 wird nach dem Wort "dürfen" ein Beistrich gesetzt sowie die Wortfolge "unbeschadet anderer Vorschriften" durch die Wortfolge "soweit nicht anderes gilt," ersetzt.',
      'In § 8 Abs. 4 Z 3 wird nach dem Wort "gewährleistet" ein Punkt gesetzt. Das nachfolgende Wort "oder" entfällt.',
      'In § 1 Z 3 lit. b wird nach dem Wort "unterlag" ein Beistrich gesetzt, das darauffolgende Wort "oder" gestrichen und nach der Wortfolge "befreit war" die Wortfolge "oder sonst" eingefügt.',
    ]) expect(parseInstruction(line).reason, line).not.toBeNull()
  })

  it('still reads the comma alone and the „danach" form', () => {
    expect(op('In § 24c Abs. 4 wird nach dem Wort "bedarf" ein Beistrich gesetzt.')).toMatchObject({ anchor: 'bedarf', where: 'after', text: ',' })
    expect(op('In § 91a Abs. 1 wird nach dem Wort "Errichtung" ein Beistrich gesetzt und danach das Wort "Abänderung" eingefügt.')).toMatchObject({ anchor: 'Errichtung', text: ', Abänderung' })
  })
})

describe('a Litera with a number keeps its level (13.12.2026)', () => {
  // Kärntner Bauproduktegesetz, draft 1248/2020: „§ 18 Abs. 2 lit. 7 lautet:"
  // was read as „§ 18 Abs. 2 lautet:", and the whole Absatz was replaced by
  // the one new item. The Litera is kept as named; where the law has no such
  // Litera, the engine refuses.
  it('reads „lit. 7" as the Litera 7, not as the Absatz', () => {
    expect(parseAddress('§ 18 Abs. 2 lit. 7')).toMatchObject({ para: '§ 18', abs: '2', lit: '7', level: 'lit' })
    expect(op('§ 18 Abs. 2 lit. 7 lautet:')).toMatchObject({ kind: 'replace', target: { abs: '2', lit: '7', level: 'lit' } })
    expect(parseAddress('§ 25 lit.1')).toMatchObject({ para: '§ 25', lit: '1', level: 'lit' })
  })
})

/** Every place the operations of a line carry, as `addressKey` writes it. */
const readPlaces = (line: string): string[] => {
  const parsed = parseInstruction(line)
  expect(parsed.reason, `refused: ${parsed.reason}`).toBeNull()
  return parsed.ops.map((o) => addressKey(opAddress(o)!))
}

describe('a list of §§ written without the designators\' dots (13.12.2026)', () => {
  // Sbg. LGBl. Nr. 85/2024, Z 7a. Read as § 35 Abs. 1 lit. e alone: the
  // splitter and every refusal knew „Abs." and „lit." only with their dots.
  it('reads every § of the list, each with the levels named for it', () => {
    expect(readPlaces('7a. In den §§ 35 Abs 1 lit e, 37 Abs 2 lit o, 44 Abs 1 und 46 Abs 1 wird jeweils der Ausdruck "3a Abs 4" durch den Ausdruck "50a Abs 3" ersetzt.')).toEqual([
      '§ 35 Abs. 1 lit. e',
      '§ 37 Abs. 2 lit. o',
      '§ 44 Abs. 1',
      '§ 46 Abs. 1',
    ])
  })

  it('reads the dotless list exactly as the dotted one', () => {
    const dotted = readPlaces('In den §§ 35 Abs. 1 lit. e, 37 Abs. 2 lit. o, 44 Abs. 1 und 46 Abs. 1 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')
    expect(readPlaces('In den §§ 35 Abs 1 lit e, 37 Abs 2 lit o, 44 Abs 1 und 46 Abs 1 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')).toEqual(dotted)
  })

  // Sbg. LGBl. Nr. 44/2015 and 93/2026: „21d" and „17" were read as siblings
  // of the Absatz in front of them.
  it('reads a bare number behind an Absatz as the next § where a component of its own follows', () => {
    expect(readPlaces('4. In den §§ 21b Abs 1 und 21d Abs 1 wird jeweils im ersten Satz das Datum "31. Juli" durch das Datum "31. Oktober" ersetzt.')).toEqual(['§ 21b Abs. 1 erster Satz', '§ 21d Abs. 1 erster Satz'])
    expect(readPlaces('3. In den §§ 10 Abs 2, 17 Abs 1, 24 und 30 Abs 2 wird jeweils das Wort "Ausschuß" durch das Wort "Ausschuss" ersetzt.')).toEqual(['§ 10 Abs. 2', '§ 17 Abs. 1', '§ 24', '§ 30 Abs. 2'])
  })

  // Energie-Control-Gesetz, BGBl. I Nr. 91/2025: § 40 dropped behind „§ 38und".
  it('reads a join glued to the § number in front of it', () => {
    expect(readPlaces('In § 37, der Überschrift des § 38, § 38und in § 40 wird der Ausdruck "E-Control" jeweils durch den Ausdruck "Regulierungsbehörde" ersetzt.')).toEqual(['§ 37', '§ 38', '§ 38', '§ 40'])
    expect(parseInstruction('In § 37, der Überschrift des § 38, § 38und in § 40 wird der Ausdruck "E-Control" jeweils durch den Ausdruck "Regulierungsbehörde" ersetzt.').ops.map((o) => opAddress(o)!.heading)).toEqual([false, true, false, false])
  })

  it('reads a join glued to a § number with a letter', () => {
    expect(readPlaces('In § 37, § 38aund in § 40 wird der Ausdruck "E-Control" jeweils durch den Ausdruck "Regulierungsbehörde" ersetzt.')).toEqual(['§ 37', '§ 38a', '§ 40'])
  })

  it('leaves the dotless spelling inside a quotation as written', () => {
    expect(op('In § 35 Abs 1 lit e wird der Ausdruck "3a Abs 4 lit e" durch den Ausdruck "50a Abs 3 lit f" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: '3a Abs 4 lit e', to: '50a Abs 3 lit f' })
  })
})

describe('an address list read only in part is refused (13.12.2026)', () => {
  // The general rule behind the case above: a § the address names that no
  // operation carries refuses the clause, whatever spelling hid it.
  // Sbg. LGBl. Nr. 68/2026, Z 2: „(§§) 42 bis 46a" — read, the line deleted
  // § 1 Abs. 1 and nothing else.
  it('refuses a list whose §§ the operations do not all carry', () => {
    const parsed = parseInstruction('2. Die §§ 1 bis 41 Abs 1, (§§) 42 bis 46a und 47 Abs 2 und 3 sowie die Anlagen 1 und 2 entfallen mitsamt den Überschriften des 1. bis 6. Abschnittes und der Anlagen.')
    expect(parsed.ops).toEqual([])
    expect(parsed.reason).toMatch(/Adresse nur zum Teil gelesen/)
  })

  it('counts a bare number behind a Litera numbered with a figure as a §, and refuses a list read as Literae', () => {
    const parsed = parseInstruction('In den §§ 25 lit. 1, 26 und 27 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')
    expect(parsed).toMatchObject({ ops: [], reason: 'Adresse nur zum Teil gelesen: § 26, § 27 ohne Operation' })
    // Behind a single §, the figures are the Literae they read as.
    expect(parseInstruction('In § 18 Abs. 2 lit. 7 und 8 wird jeweils das Wort "A" durch das Wort "B" ersetzt.').ops.map((o) => [opAddress(o)!.lit, opAddress(o)!.siblings])).toEqual([['7', ['8']]])
  })

  // Bund lines of the harness cache that ran on part of what they name.
  it('refuses the shapes the address readers passed over', () => {
    const refused = (line: string) => expect(parseInstruction(line).reason).toMatch(/Adresse nur zum Teil gelesen/)
    // § 177 has no Absatz in front of its sentence, and dropped out.
    refused('7. In den §§ 11 zweiter Satz, 19 Abs. 1 erster Satz, 141 Abs. 2 erster Satz, 145 Abs. 1 erster Satz, 177 zweiter Satz, 178 Abs. 1 zweiter Satz, 187 Abs. 1 erster Satz und 280 Abs. 2 erster Satz wird das Wort "gemeinschaftsrechtlichen" durch das Wort "unionsrechtlichen" ersetzt.')
    // Ran on § 9 alone.
    refused('2. Am Ende des § 9 Abs. 6 letzter Satz, des § 10 Abs. 7 letzter Satz und des § 11 Abs. 6 letzter Satz werden jeweils der Punkt durch einen Beistrich ersetzt und jeweils folgender Halbsatz angefügt:')
    // Ran on § 27 alone.
    refused('3. Im § 27 und im § 27a wird nach Abs. 2 jeweils folgender Abs. 2a eingefügt:')
    // A bracket in front of the address: read as § 12 Abs. 2a.
    refused('3. (Grundsatzbestimmung betreffend § 12) In § 2 Abs. 2a und § 12 wird die Wendung "der Landesschulrat" jeweils durch die Wendung "die Bildungsdirektion" ersetzt.')
  })

  it('does not count what is no place of the line', () => {
    // The owner of a schedule.
    expect(op('16. In Z 6 der Anlage zu § 21 entfällt die Wortfolge "allgemeinen Grundsätze der" .')).toMatchObject({ kind: 'deletePhrase', target: { para: 'Anlage', z: '6' } })
    // An entry of the table of contents.
    expect(op('3. Der Eintrag zu § 9 im Inhaltsverzeichnis lautet:')).toMatchObject({ kind: 'toc' })
    // The new number in brackets.
    expect(op('10. Im bisherigen § 11 (§ 22 neu) wird der Ausdruck "§ 9" durch den Ausdruck "§ 10" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: '§ 11' } })
    // „1. Satz" is a sentence, not § 1.
    expect(op('1. In § 2 1. Satz wird die Wortfolge "gemäß § 55 Abs. 2" durch die Wortfolge "gemäß § 55 Abs. 1" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: '§ 2', satz: 'erster' } })
  })

  it('keeps reading an address whose §§ the operations carry', () => {
    expect(readPlaces('In § 3 Abs. 1 und § 5 Abs. 2 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')).toEqual(['§ 3 Abs. 1', '§ 5 Abs. 2'])
    expect(op('Nach § 5 wird folgender § 5a samt Überschrift eingefügt:')).toMatchObject({ kind: 'insertAfter' })
  })
})

describe('a range of sentences (13.12.2026)', () => {
  // Klagenfurter and Villacher Stadtrecht, Kärnten 1739/2019: read as the
  // fifth sentence alone, and the third and fourth stayed.
  it('reads „dritter bis fünfter Satz" as the run it names', () => {
    expect(op('§ 28 Abs. 1 dritter bis fünfter Satz entfallen.')).toMatchObject({ kind: 'delete', target: { para: '§ 28', abs: '1', satz: 'dritter', satzCount: 3 } })
    expect(op('12. § 25 Abs. 3 erster bis vierter Satz lauten:')).toMatchObject({ kind: 'replace', target: { satz: 'erster', satzCount: 4 } })
    expect(op('93. In § 63 Abs. 7 lauten der dritte bis fünfte Satz:')).toMatchObject({ kind: 'replace', target: { satz: 'dritter', satzCount: 3 } })
    expect(op('In § 20 Abs. 2 entfallen der 3. bis 5. Satz.')).toMatchObject({ kind: 'delete', target: { satz: 'dritter', satzCount: 3 } })
  })

  it('reads the noun behind the first ordinal and a range of the last sentences', () => {
    expect(op('In § 7 Abs. 2 wird der zweite Satz bis vierte Satz durch folgende Sätze ersetzt:')).toMatchObject({ kind: 'replace', target: { satz: 'zweiter', satzCount: 3 } })
    // As „die letzten drei Sätze" (`GROUP_SATZ`).
    expect(op('1. In § 6 Abs. 2c entfallen der drittletzte bis letzte Satz.')).toMatchObject({ kind: 'delete', target: { satz: 'letzter', satzCount: 3 } })
  })

  // „zweiter bis letzter": how many sentences that is, the words do not say.
  it('refuses a range that runs to the last sentence, never reads the last alone', () => {
    expect(parseInstruction('3. In § 53 Abs. 3c entfallen der vierte bis letzte Satz.').ops).toEqual([])
    expect(parseInstruction('14. § 41a Abs. 5 zweiter bis letzter Satz lauten:').ops).toEqual([])
    // Part of a sentence: read as the first two, the third's part dropped.
    expect(parseInstruction('19. In § 24 Abs. 1 werden die ersten beiden Sätze und der dritte Satz bis zum Doppelpunkt durch folgende sieben Sätze ersetzt:').ops).toEqual([])
  })
})

describe('a clause behind the verb with a § of its own (13.12.2026)', () => {
  /** Each operation as „place: from → to". */
  const pairs = (line: string): string[] => {
    const parsed = parseInstruction(line)
    expect(parsed.reason, `refused: ${parsed.reason}`).toBeNull()
    return parsed.ops.map((o) => `${addressKey(opAddress(o)!)}${opAddress(o)!.siblings.length ? ` +${opAddress(o)!.siblings.join(',')}` : ''}: ${o.kind === 'replacePhrase' ? `${o.from} → ${o.to}` : o.kind === 'deletePhrase' ? `− ${o.text}` : o.kind}`)
  }

  // Every replacement went to every place: „Informations- und
  // Kommunikationstechnologie" into §§ 55a and 68a as well.
  it('gives each replacement only its own places', () => {
    expect(pairs('16. In § 39 Abs. 1, § 55a Abs. 1 und § 68a Abs. 1 wird jeweils das Wort "Geographie " durch das Wort "Geografie " und in § 39 Abs. 1 die Wendung "Informations- und Kommunikationstechnologie " durch die Wendung "Medien und Informatik " ersetzt.')).toEqual([
      '§ 39 Abs. 1: Geographie → Geografie',
      '§ 55a Abs. 1: Geographie → Geografie',
      '§ 68a Abs. 1: Geographie → Geografie',
      '§ 39 Abs. 1: Informations- und Kommunikationstechnologie → Medien und Informatik',
    ])
  })

  // Salzburg, Sbg. LGBl.: four clauses, three of them behind a comma.
  it('cuts every clause of a longer line', () => {
    expect(pairs('11. Im § 41 Abs 1 und Abs 4 werden jeweils die Worte "einer anderen Dienststelle" durch die Worte "einer anderen Abteilung" , im § 41 Abs 2 Z 2 lit d die Worte "in der Dienststelle" durch die Worte "in der Abteilung" , im § 41 Abs 2 Z 4 das Wort "Dienststelle" durch das Wort "Abteilung" und im § 42 Abs 1 die Worte "dieser anderen Dienststelle" durch die Worte "dieser anderen Abteilung" ersetzt.')).toEqual([
      '§ 41 Abs. 1 +4: einer anderen Dienststelle → einer anderen Abteilung',
      '§ 41 Abs. 2 Z 2 lit. d: in der Dienststelle → in der Abteilung',
      '§ 41 Abs. 2 Z 4: Dienststelle → Abteilung',
      '§ 42 Abs. 1: dieser anderen Dienststelle → dieser anderen Abteilung',
    ])
  })

  it('reads a clause with a verb of its own the same way', () => {
    expect(pairs('2. In den §§ 9 Abs. 4, 16 Abs. 4 wird das Wort "Homepage" durch das Wort "Webseite" und in § 51 Abs. 3 wird das Wort "Homepages" durch "Webseiten" ersetzt.')).toEqual([
      '§ 9 Abs. 4: Homepage → Webseite',
      '§ 16 Abs. 4: Homepage → Webseite',
      '§ 51 Abs. 3: Homepages → Webseiten',
    ])
    expect(pairs('In § 18 Abs. 1 entfällt der Begriff "Rigorosen," , in § 19 Abs. 6 entfällt die Wendung "oder das Rigorosum" .')).toEqual(['§ 18 Abs. 1: − Rigorosen,', '§ 19 Abs. 6: − oder das Rigorosum'])
  })

  // One „durch" for two places: which goes where is not in the words.
  it('refuses a line whose pieces share an operand', () => {
    const parsed = parseInstruction('1. In § 6 Abs. 2 wird das Wort "Finanzamt" und in § 6 Abs. 4 dritter Satz wird die Wortfolge "Finanzamt für Gebühren" jeweils durch die Wortfolge "Finanzamt Österreich" ersetzt.')
    expect(parsed.ops).toEqual([])
  })

  it('refuses a line whose later piece carries only the new text', () => {
    // „im § 29 Abs. 5 … jeweils durch den Ausdruck ‚Dachverband'" replaces the Ausdruck named in front of § 21.
    const parsed = parseInstruction('6. Der Ausdruck "Hauptverband der österreichischen Sozialversicherungsträger" wird im § 21 Abs. 1 durch den Ausdruck "Dachverband der Sozialversicherungsträger (Dachverband)" sowie im § 29 Abs. 5, im § 32 Abs. 5 und im § 69 Abs. 1 zweiter Satz jeweils durch den Ausdruck "Dachverband" ersetzt.')
    expect(parsed).toMatchObject({ ops: [], reason: expect.stringMatching(/^Klausel mit eigenem §/) })
  })
})

describe('a mark and a word as one replacement (13.12.2026)', () => {
  // „, oder" was read as „," and the word dropped.
  it('replaces with the mark and the word', () => {
    expect(op('7. In § 64 Abs. 3 wird am Ende der Z 5 der Punkt durch einen Beistrich und das Wort "oder" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: '.', to: ', oder' })
  })

  // The comma was dropped and „Gemeindecode" went in without it.
  it('keeps the mark in front of a quoted word', () => {
    expect(op('23. In § 6 Abs. 4 Z 1 lit. d wird die Wortfolge "bzw. Gemeindekennziffer" durch einen Beistrich und das Wort "Gemeindecode" ersetzt.')).toMatchObject({ kind: 'replacePhrase', from: 'bzw. Gemeindekennziffer', to: ', Gemeindecode' })
  })

  // Read as „;" → „." alone, the second replacement was dropped. Two marks
  // named in words and two quotations under two „durch" never reach the
  // check of the quotations: the pairing refuses them first. The quotation
  // check itself is held by the § 4e line below.
  it('refuses a mark swap beside a quoted replacement under two „durch"', () => {
    const parsed = parseInstruction('28. In § 13 Abs. 2 wird der Strichpunkt durch einen Punkt und die Wortfolge "sie hat" durch die Wortfolge "Jene Behörde hat" ersetzt.')
    expect(parsed).toMatchObject({ ops: [], reason: '2 Operanden unter zwei „durch" — Paarbildung unklar' })
  })

  it('holds an operand against the texts the operations carry, not against their addresses and field names', () => {
    // The „und" was found in `wordBound`; read as one replacement of the Punkt at the end of Z 3, the line reported success.
    const parsed = parseInstruction('9. In § 4e Abs. 1 werden das Wort "und" am Ende der Z 3 und der Punkt am Ende der Z 4 jeweils durch einen Strichpunkt ersetzt; folgende Z 5 bis 7 werden angefügt:')
    expect(parsed).toMatchObject({ ops: [], reason: 'Operand ohne Operation: „und"' })
    expect(parseInstruction('22. Am Ende des § 96 Z 1 wird der Beistrich durch ein "und" und am Ende des § 96 Z 2 wird der Beistrich durch einen Punkt ersetzt.').ops).toEqual([])
  })
})

describe('a word glued to a number, „Art" without its dot (13.12.2026)', () => {
  // Read as an Absatz „1wird" or an Anlage „1wird", a unit no law has.
  it('reads a verb glued to the number in front of it as two words', () => {
    expect(op('25. In § 116b Abs. 1wird der Ausdruck "31. Dezember 2018" durch den Ausdruck "30. Juni 2019" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: '§ 116b', abs: '1' } })
    expect(op('2. § 2 Z 2lautet:')).toMatchObject({ kind: 'replace', target: { para: '§ 2', z: '2' } })
    expect(op('1. In § 1 Z 3entfällt das Zitat "§ 23 Abs. 2 und" .')).toMatchObject({ kind: 'deletePhrase', target: { para: '§ 1', z: '3' } })
  })

  // Read apart, both places came out as the end of Anlage 1: „Punkt 1" is a
  // unit this model has no level for, and is refused, never widened.
  it('refuses a Punkt of a schedule, never widens it to the schedule', () => {
    expect(parseInstruction('9. Am Ende des Punktes 1 der Anlage 1und am Ende des Punktes 2 der Anlage 1wird jeweils die Zeile "* Verschreibung nur auf Suchtgiftrezept (§ 10 Abs. 3)" angefügt.').ops).toEqual([])
  })

  // Read as Art. 1 once „Art 1" became an address: the whole Artikel replaced
  // by three of its Abschnitte.
  it('refuses an Abschnitt named in front of its Artikel or §', () => {
    expect(parseInstruction('19. Der III., IV. und V. Abschnitt samt Überschriften in Art 1 werden durch folgenden III., IV., V. und VI. Abschnitt samt Überschriften ersetzt:').ops).toEqual([])
  })

  it('leaves a glued word inside a quotation as written', () => {
    expect(op('In § 5 Abs. 1 wird das Wort "1wird" durch das Wort "1 wird" ersetzt.')).toMatchObject({ from: '1wird', to: '1 wird' })
  })

  // Länder write „Art 44" as they write „Abs 4": refused as no address.
  it('reads „Art 44" as „Art. 44"', () => {
    expect(op('1. Art 44 Abs 4 lautet:')).toMatchObject({ kind: 'replace', target: { para: 'Art. 44', abs: '4' } })
    expect(op('3. Art 48 Abs 1 lautet:')).toMatchObject({ target: { para: 'Art. 48', abs: '1' } })
  })
})

describe('a numbered Punkt of a schedule with a unit below it (14.12.2026)', () => {
  // Read without the Punkt, „Anlage 1 Punkt 3.1. Abs. 2" was Anlage 1 Abs. 2:
  // the change landed in an Absatz of the whole Anlage, not in the Punkt's.
  it('refuses an Absatz, Ziffer or Litera behind a numbered Punkt, and names the Punkt', () => {
    const refused = (line: string) => {
      const parsed = parseInstruction(line)
      expect(parsed.ops).toEqual([])
      return parsed.reason
    }
    expect(refused('3. In Anlage 1 Punkt 3.1. Abs. 2 wird das Wort "ihrere" durch das Wort "ihrer" ersetzt.')).toBe('Untergliederung ohne eigene Ebene: Punkt')
    expect(refused('1. In Anlage 1 Punkt 1.2. Abs. 3 Z 2 wird die Wortfolge "warm halten" durch das Wort "warmhalten" ersetzt.')).toBe('Untergliederung ohne eigene Ebene: Punkt')
    expect(refused('15. In Punkt 1.1. Abs. 2 der Anlage 3 wird das Wort "wesendlich" durch das Wort "wesentlich" ersetzt.')).toBe('Untergliederung ohne eigene Ebene: Punkt')
    expect(refused('22. In Anhang 3 Punkt 7 lit. a wird die Wortfolge "VIS" durch die Wortfolge "Veterinärregister" ersetzt.')).toBe('Untergliederung ohne eigene Ebene: Punkt')
    expect(refused('21. In Anhang 1 Punkt 9 lit. d und in Anhang 2 Punkt 13 lit. d werden jeweils das Wort "TAKG" durch das Wort "TAMG" ersetzt.')).toBe('Untergliederung ohne eigene Ebene: Punkt')
  })

  // „Anhang fünfter Satz": the fifth sentence of the whole Anhang.
  it('refuses a sentence behind a numbered Punkt', () => {
    expect(parseInstruction('11. In Punkt 5.1.1. des Anhangs wird im fünften Satz das Zitat "§ 15 Z 9 MEG" durch das Zitat "§ 15 Z 10 MEG" ersetzt.').reason).toBe('Untergliederung ohne eigene Ebene: Punkt')
  })

  // The punctuation mark is an operand, not a unit, inside a schedule too.
  it('still reads the punctuation mark „Punkt" in a schedule', () => {
    expect(parseInstruction('77. In Anhang 1 Z 1 (Spalte 1) wird am Ende der lit. c der Punkt durch einen Strichpunkt ersetzt und folgende lit. d angefügt:').ops[0]).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anhang 1', z: '1', lit: 'c' } })
    expect(parseInstruction('104. In Anhang 1 Z 18 lit. c (Spalte 3) wird der Ausdruck "25 ha" durch den Ausdruck "10 ha" ersetzt und der Punkt durch einen Strichpunkt ersetzt.').ops).toMatchObject([{ kind: 'replacePhrase', target: { para: 'Anhang 1', z: '18', lit: 'c' } }, { kind: 'replacePhrase', target: { para: 'Anhang 1', z: '18', lit: 'c' } }])
    expect(op('6. In § 7 Abs. 3 wird der Punkt nach Z 2 durch einen Beistrich ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: '§ 7', abs: '3', z: '2' } })
  })

  // No unit below it: the operation acts on the whole schedule, where a
  // phrase must be found exactly once.
  it('leaves a numbered Punkt without a unit below it as it was read', () => {
    expect(op('14. In Punkt 11.2.1. der Anlage 2 wird das Wort "Verabreiochung" durch das Wort "Verabreichung" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anlage 2', level: 'para' } })
  })
})

describe('„jeweils" over numbered Punkte of a schedule (14.12.2026)', () => {
  // The model has no level for a Punkt, so the address is the whole
  // schedule, and „jeweils" there means every occurrence in it: the word was
  // replaced outside the two Punkte as well.
  it('refuses a „jeweils" phrase operation on numbered Punkte, and names them', () => {
    expect(parseInstruction('8. In Anlage 4 wird in den Punkten IV.2.1. und V.2.1 jeweils das Wort "persönliche" durch das Wort "Persönliche" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Punkten mit „jeweils"' })
    expect(parseInstruction('12. Im Anhang 5 Kapitel 6 Punkt 6.5. und 6.6. wird jeweils die Wortfolge "des der Berechnung folgenden Kalenderjahres" durch die Wortfolge "des laufenden Kalenderjahres" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Kapitel mit „jeweils"' })
    expect(parseInstruction('3. In Anlage 3 wird in Punkt 5.2.4., Punkt 5.2.5., Punkt 5.2.6. und Punkt 5.2.7. die Bezeichnung "Tiefe/cm" jeweils durch die Bezeichnung "Tiefe/m" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Punkt mit „jeweils"' })
    // A deletion: once in each unit, and the one unit is the schedule.
    expect(parseInstruction('5. In den § 17 Abs. 3, § 20 Abs. 1,2,3 und 5 und im Anhang 5 Punkt 5 entfällt jeweils die Wortfolge "im Wege des Registers" .')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Punkt mit „jeweils"' })
  })

  // The same for every other place inside a schedule the model has no level
  // for: an Abschnitt, a Tabelle and its Zeilen, Fußnoten, a Kapitel.
  it('refuses a „jeweils" phrase operation on any named place of a schedule without a level', () => {
    expect(parseInstruction('In Anlage 1 Abschnitt 2 wird jeweils das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Abschnitt mit „jeweils"' })
    expect(parseInstruction('7. In der Anlage A4 (neu) wird im IV. Abschnitt (Stundentafel) im die Stundentafel der Deutschförderklasse betreffenden Unterabschnitt in den Fußnoten 1, 3 und 4 die Wendung "Aufbaulehrganges an Handelsakademien" jeweils durch die Wendung "Aufbaulehrganges der Handelsakademie" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Abschnitt mit „jeweils"' })
    expect(parseInstruction('2. In der Anlage 1 wird in der Tabelle in den Zeilen betreffend die Lehrberufe Berufsfotografie und Reprografie jeweils die Bezeichnung "Medienfachmann" durch die Bezeichnung "Medienfachkraft" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Tabelle mit „jeweils"' })
    expect(parseInstruction('29. In Anlage 2 Kapitel 3.1 und 3.2 wird jeweils die Wortfolge "6%" durch die Wortfolge "3%" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Kapitel mit „jeweils"' })
  })

  // „in der jeweils geltenden Fassung" inside the quotation distributes
  // nothing: the Abschnitt alone does not refuse a line without „jeweils".
  it('leaves a „jeweils" inside a quotation, and a place without „jeweils", as they were read', () => {
    expect(op('27. In Anhang 6 Abschnitt II wird die Wortfolge "Akkreditierungsgesetz, in der jeweils geltenden Fassung" durch die Wortfolge "Akkreditierungsgesetz 2012" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anhang 6' } })
    expect(op('In Anlage 1 Abschnitt 2 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anlage 1' }, everywhere: false, eachUnit: false })
  })

  it('leaves „jeweils" on a whole schedule, and a Punkt without it, as they were read', () => {
    expect(op('In Anlage 1 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anlage 1', level: 'para' }, everywhere: true })
    expect(op('14. In Punkt 11.2.1. der Anlage 2 wird das Wort "Verabreiochung" durch das Wort "Verabreichung" ersetzt.')).toMatchObject({ kind: 'replacePhrase', target: { para: 'Anlage 2' }, everywhere: false, eachUnit: false })
  })
})

describe('a Ziffer with a dotted number (14.12.2026)', () => {
  // Read up to its first dot, „Z 1.4.12" was Z 1, and „Anlage 1 Z 1.10.6
  // lautet:" would have replaced the whole Ziffer 1. The standing text keeps
  // such a number as the start of an Absatz's text, not as a unit.
  it('refuses a dotted Ziffer in a schedule, and names it', () => {
    expect(parseInstruction('21. In der Anlage 1 Z 1.4.12 wird der Punkt durch einen Beistrich ersetzt und folgende Z 1.4.13 angefügt:')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 1.4.12' })
    expect(parseInstruction('14. Anlage 1 Z 1.10.6 lautet:')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 1.10.6' })
    expect(parseInstruction('6. In Anlage 4 Ziffer 3.8. wird das Wort "beide" durch das Wort "jeweils" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 3.8' })
    // The anchor of a mark and the new unit's place are dotted as well.
    expect(parseInstruction('51. In Anlage 1 wird der Punkt am Ende der Z 3.5.9 durch einen Beistrich ersetzt und werden folgende Z 3.5.10 und 3.5.11 angefügt:')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 3.5.9' })
    expect(parseAddress('Anlage 1 Z 1.2.4 lit. b')).toBeNull()
  })

  it('refuses a dotted Ziffer of a § as well', () => {
    expect(parseInstruction('7. In § 7 Abs. 2 Z 3.2. und Z 3.3 wird jeweils das Wort "Unterklasse" durch das Wort "Klasse" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 3.2' })
    expect(parseInstruction('36. § 64a Abs. 3 wird nach Z 2.3 folgende Z 2.4 angefügt:')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 2.3' })
    expect(parseInstruction('1. § 7a Abs. 2 Z 5.1 lit. c lautet:')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 5.1' })
  })

  // A dotted number behind a plain one in a list was not looked at: read as
  // Z 1 with a sibling 1, or Z 1, 2 and 3.
  it('refuses a dotted Ziffer among siblings, and the spellings „Ziff." and „Ziffern"', () => {
    expect(parseInstruction('In Anlage 1 Z 1 und 1.3 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 1.3' })
    expect(parseInstruction('In § 5 Abs. 1 Z 1, 2.1 und 3 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 2.1' })
    expect(parseInstruction('9. In Anlage 4 entfällt am Ende der Ziffern 3.16. und 3.17. jeweils der Punkt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 3.16' })
    expect(parseInstruction('In Anlage 1 Ziff. 2.1 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ ops: [], reason: 'Untergliederung ohne eigene Ebene: Z 2.1' })
    expect(op('In § 5 Abs. 1 Z 1, 2 und 3 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { z: '1', siblings: ['2', '3'] } })
  })

  it('reads a Ziffer whose number ends the sentence, and a dotted number inside a quotation', () => {
    expect(op('In § 5 Abs. 1 Z 2. wird das Wort "A" durch das Wort "B" ersetzt.')).toMatchObject({ target: { para: '§ 5', abs: '1', z: '2' } })
    expect(op('In § 5 Abs. 1 Z 2 wird das Zitat "Z 1.2" durch das Zitat "Z 1.3" ersetzt.')).toMatchObject({ target: { para: '§ 5', z: '2' }, from: 'Z 1.2' })
  })

  // A correction notice names the amending law's Ziffer and the § it changed.
  it('reads the § in brackets behind a dotted Ziffer of the amending law', () => {
    expect(parseInstruction('1.1. Im Art II Z 12.2 (§ 34 Abs 2) hat es anstelle "von dem Monatsbezug" richtig "von dem Monatsbezug auszugehen" zu lauten.').ops[0]).toMatchObject({ target: { para: '§ 34', abs: '2' } })
  })
})

describe('a schedule\'s designation read whole (14.12.2026)', () => {
  // „Anlage E lautet:" was read as „Anlage", and a law with one schedule
  // would have had it replaced; „Anlage 1.7" was Anlage 1.
  it('reads a letter, a letter with a number and a dotted number as the schedule\'s designation', () => {
    expect(op('14. Anlage E lautet:')).toMatchObject({ kind: 'replace', target: { para: 'Anlage E', level: 'para' } })
    expect(op('In Anhang B wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anhang B' } })
    expect(op('In der Anlage A6 (neu) wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage A6' } })
    expect(op('In Anlage A/m1 Z 3 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage A/m1', z: '3' } })
    expect(op('In Anlage B.2 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage B.2' } })
    expect(op('15. Anlage 1.7 V. Teil wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage 1.7' } })
    expect(op('In Anhang VIIIc wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anhang VIIIc' } })
    expect(op('In Anhang IV.2. wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anhang IV.2' } })
  })

  it('reads lettered siblings, and refuses a run of letters', () => {
    const both = parseInstruction('Anlage A und B lauten:').ops[0] as Extract<NovaoOp, { kind: 'replace' }>
    expect([both.target.para, both.target.siblings]).toEqual(['Anlage A', ['B']])
    expect(parseInstruction('Anlage A bis C lauten:').ops).toEqual([])
  })

  // „Anlage C 1": a letter and a number with a space between, which no
  // reading here can join with certainty.
  it('refuses a letter with a number apart from it', () => {
    expect(parseInstruction('10. Anlage L 2 lautet:').ops).toEqual([])
    expect(parseAddress('Anlage 2.3.1')).toBeNull()
    expect(parseInstruction('4. In Anlage C 4 (Lehrplan) Erster Teil wird das Wort "Bezirksschulrat" durch das Wort "Landesschulrat" ersetzt.').ops).toEqual([])
  })

  // The guard against words: „zu", „Bezug", „Art.", a Ziffer.
  it('reads no word and no Ziffer as a designation', () => {
    expect(parseAddress('Anlage zu § 3')).toMatchObject({ para: 'Anlage' })
    expect(parseAddress('Anlage Bezug')).toMatchObject({ para: 'Anlage' })
    expect(op('In der Anlage Z 1 wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage', z: '1' } })
    expect(op('In der Anlage Abschnitt VII wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ target: { para: 'Anlage' } })
    // „GRUPPE" is no designation; the word itself stays unplaced, as on main
    // (Z 6 of the bare Anhang), which this rule does not change.
    expect(op('22. Im Anhang GRUPPE A lautet die Z 6:')).toMatchObject({ kind: 'replace', target: { para: 'Anhang', z: '6', level: 'z' } })
  })

  it('names a lettered schedule in the units a line mentions and creates', () => {
    expect(mentionedUnits('14. Anlage E lautet:')).toEqual(['Anlage E'])
    expect(createdUnits('Nach Anlage A wird folgende Anlage B angefügt:')).toEqual(['Anlage B'])
    expect(mentionedUnits('Anlage A/m1 und A/m2 entfallen.')).toEqual(['Anlage A/m1', 'Anlage A/m2'])
    // A run of letters names its ends, and what follows it in the list.
    expect(mentionedUnits('17. Die Anlagen A bis D und G entfallen samt Überschriften.')).toEqual(['Anlage A', 'Anlage D', 'Anlage G'])
    // A letter with a number apart is no designation the reading can be sure
    // of: the gate locks the bare schedule word, never „Anlage C".
    expect(mentionedUnits('4. In Anlage C 4 wird das Wort "a" durch das Wort "b" ersetzt.')).toEqual(['Anlage'])
    expect(mentionedUnits('2. Die einen Bestandteil dieser Verordnung bildende Anlage C 1 tritt an die Stelle der Anlage C 1.')).toEqual(['Anlage'])
  })
})

describe('a schedule numbered with a slash (14.12.2026)', () => {
  // Cut at the slash, „Anlage 1/PTS" was Anlage 1, and RIS files every part
  // of such a schedule as „Anl. 1/x" under the one number: the first of them
  // took the change.
  it('refuses a schedule number with a slash, and names it', () => {
    expect(parseInstruction('4. In Anlage 1/PTS, Abschnitt IV, wird der Z 3 folgender Schlussteil angefügt:')).toMatchObject({ ops: [], reason: 'Anlage mit Schrägstrich in der Nummer: Anlage 1/PTS' })
    expect(parseInstruction('11. In Anhang I/2018 wird die bisherige Zeile "Quarz" durch folgende Zeile ersetzt:')).toMatchObject({ ops: [], reason: 'Anlage mit Schrägstrich in der Nummer: Anhang I/2018' })
    expect(parseInstruction('6. In Anhang III/2020 Abschnitt C lautet die Z 7:')).toMatchObject({ ops: [], reason: 'Anlage mit Schrägstrich in der Nummer: Anhang III/2020' })
    expect(parseAddress('Anlage 1/PTS Z 3')).toBeNull()
  })
})

describe('a place between two quoted lines (14.12.2026)', () => {
  // Read as four deletions: the Punkt's title, both lines around the place,
  // and the line meant. Or as a new Absatz behind the whole Anhang.
  it('refuses „zwischen den Zeilen" with two quoted lines, which no reading takes as a place', () => {
    expect(parseInstruction('In der Anlage 1 unter Punkt 2. "Stoffe und Zubereitungen des Anhanges IV" entfällt zwischen den Zeilen "Flurazepam" und "Halazepam" die Zeile "GHB" .')).toMatchObject({ ops: [], reason: 'Stelle „zwischen den Zeilen …" nicht gelesen' })
    expect(parseInstruction('2. Im Anhang IV.2. wird zwischen den Zeilen "Stoffe und Zubereitungen" und "Buprenorphin" die Zeile "4-Brommethcathinon, 4-BMC" sowie zwischen den Zeilen "Buprenorphin" und "Pentazocin" die Zeile "2-Methylmethcathinon, 2-MMC" eingefügt.')).toMatchObject({ ops: [], reason: 'Stelle „zwischen den Zeilen …" nicht gelesen' })
  })
})

describe('one check of what the reading used (14.12.2026)', () => {
  // The three guards of 13.12.2026 are one check now: a mark set and a
  // quotation are held against what the branch that built the operations
  // recorded it took, a § of the address against the operations' places.
  it('still refuses a set mark no operation carries', () => {
    expect(parseInstruction('In § 103 Abs. 1 wird nach dem Wort "dürfen" ein Beistrich gesetzt sowie die Wortfolge "unbeschadet anderer Vorschriften" durch die Wortfolge "soweit nicht anderes gilt," ersetzt.')).toMatchObject({ ops: [], reason: '„Beistrich gesetzt" von keiner Operation getragen' })
  })

  it('still refuses a § of the address no operation carries', () => {
    expect(parseInstruction('In den §§ 25 lit. 1, 26 und 27 wird jeweils das Wort "A" durch das Wort "B" ersetzt.')).toMatchObject({ ops: [], reason: 'Adresse nur zum Teil gelesen: § 26, § 27 ohne Operation' })
  })

  it('still refuses a quotation no operation uses', () => {
    // Read as the Punkt at the end of Z 3 alone, the „und" had dropped.
    expect(parseInstruction('9. In § 4e Abs. 1 werden das Wort "und" am Ende der Z 3 und der Punkt am Ende der Z 4 jeweils durch einen Strichpunkt ersetzt; folgende Z 5 bis 7 werden angefügt:')).toMatchObject({ ops: [], reason: 'Operand ohne Operation: „und"' })
  })

  // Held against the texts the operations carry, a mark was carried by any
  // operation whose text opened with it: the second comma passed on the
  // first one's insertion.
  it('refuses a second set mark beside one that is carried', () => {
    expect(parseInstruction('In § 6 wird nach dem Wort "Gemeinde" ein Beistrich gesetzt und ein Beistrich gesetzt.')).toMatchObject({ ops: [], reason: '„Beistrich gesetzt" von keiner Operation getragen' })
  })

  // Held against the texts the operations carry, a quotation passed where its
  // text stood inside one of them: „;" inside the Strichpunkt replaced.
  it('refuses a quotation whose text an operation carries but which no operation was built from', () => {
    expect(parseInstruction('In § 3 wird der Strichpunkt durch einen Punkt ersetzt, ebenso die Zeichenfolge ";".')).toMatchObject({ ops: [], reason: 'Operand ohne Operation: „;"' })
    expect(parseInstruction('In § 3 wird in der Zeichenfolge ";" der Strichpunkt durch einen Punkt ersetzt.')).toMatchObject({ ops: [], reason: 'Operand ohne Operation: „;"' })
  })

  it('counts an anchor as used, and every quotation of a unit operation', () => {
    expect(parseInstruction('In § 5 entfällt nach dem Zitat "49 Abs. 1" das Zitat ", 2".')).toMatchObject({ reason: null, ops: [{ kind: 'deletePhrase', text: ', 2' }] })
    expect(parseInstruction('In § 12 Abs. 3 wird nach dem zweiten Satz der Satz "Neu." eingefügt.')).toMatchObject({ reason: null, ops: [{ kind: 'insertAfter' }] })
  })

  it('takes the mark and the quotations of the forms that set one', () => {
    expect(op('In § 91a Abs. 1 wird nach dem Wort "Errichtung" ein Beistrich gesetzt und danach das Wort "Abänderung" eingefügt.')).toMatchObject({ anchor: 'Errichtung', text: ', Abänderung' })
    expect(op('In § 24c Abs. 4 wird nach dem Wort "bedarf" ein Beistrich gesetzt.')).toMatchObject({ anchor: 'bedarf', text: ',' })
  })
})

describe('a § inside a schedule (14.12.2026)', () => {
  // The Sparkassengesetz's „Anlage zu § 24" has §§ 1 to 11 of its own. The
  // address lost „der Anlage zu § 24", and the line was read on the law's
  // own § 1, § 2 or § 3, which RIS files apart from the Anlage.
  it('refuses a § named as part of a schedule, and names the schedule', () => {
    expect(parseInstruction('12. In § 1 Abs. 2 der Anlage zu § 24 wird das Wort "Abschlussprüfungen" durch das Wort "Prüfungen" ersetzt.')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: § 1 Abs. 2 der Anlage zu § 24' })
    expect(parseInstruction('17. § 3 Abs. 1 der Anlage zu § 24 lautet:')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: § 3 Abs. 1 der Anlage zu § 24' })
    expect(parseInstruction('19. Dem § 9 der Anlage zu § 24 wird folgender Abs. 5 angefügt:')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: § 9 der Anlage zu § 24' })
    expect(parseInstruction('9. § 4 Abs. 1 und 2 der Anlage zu § 24 lautet:')).toMatchObject({ ops: [] })
    expect(parseInstruction('15. Nach § 2 Abs. 2 der Anlage zu § 24 (Prüfungsordnung für Sparkassen) wird folgender Abs. 2a eingefügt:')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: § 2 Abs. 2 der Anlage zu § 24' })
    expect(parseInstruction('53. Im § 4 Abs 2 der Anlage wird die Wortfolge "Dienst der Pflegehilfe" durch die Wortfolge "Pflegeassistenz" ersetzt.')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: § 4 Abs. 2 der Anlage' })
    expect(parseInstruction('3. Im § 7 Abs 3 der Anlage lautet die Z 3:')).toMatchObject({ ops: [] })
  })
  it('refuses a § named behind the schedule it stands in', () => {
    expect(parseInstruction('8. In der Anlage zu § 24 wird in § 9 Abs. 1, 2 und 3 der Begriff "HGB" jeweils durch den Begriff "UGB" ersetzt.')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: Anlage zu § 24 … § 9' })
    expect(parseInstruction('22. In Anlage 1 wird in § 68-Ü Abs. 1 Z 1 das Wort "Polititsche" durch das Wort "Politische" ersetzt.')).toMatchObject({ ops: [], reason: 'Paragraph einer Anlage nicht gelesen: Anlage 1 … § 68' })
  })
  it('keeps the schedule owner, a § beside a schedule and a § quoted as operand read', () => {
    expect(parseInstruction('18. Z 14 der Anlage zu § 21 lautet:').ops[0]).toMatchObject({ target: { para: 'Anlage', z: '14' } })
    expect(parseInstruction('2. In § 1, § 26 Abs. 6 Z 2 und in der Anlage zu § 8 Z 4 entfällt jeweils das Wort "Neuen" .').ops.length).toBeGreaterThan(0)
    expect(parseInstruction('1. In § 1 Abs. 1 sowie der Überschrift zum 2. Teil der Anlage wird nach dem Begriff "Hauptschule" jeweils ein Beistrich gesetzt.').reason ?? '').not.toMatch(/Paragraph einer Anlage/)
    expect(parseInstruction('In der Anlage 3 zu § 40a wird das Zitat "§ 54 Abs. 1 lit. b SchUG" durch das Zitat "§ 54a Abs. 1 lit. b SchUG" ersetzt.').ops.length).toBe(1)
    expect(parseInstruction('7. In Anlage 1 Teil III: Sonstige besondere Untersuchungen (§ 5) wird nach der Ziffer 6 folgende Zeile angefügt:').reason ?? '').not.toMatch(/Paragraph einer Anlage/)
  })
})

describe('a § beside a schedule, and the shapes of a § inside one (14.12.2026, review)', () => {
  const places = (line: string) => {
    const r = parseInstruction(line)
    return { reason: r.reason, at: r.ops.map((o) => { const t = (o as { target: NovaoAddress }).target; return [t.para, t.abs, t.z, t.lit].filter(Boolean).join(' ') }) }
  }
  // A § and a schedule coordinated by „und", „sowie", a comma or a second
  // „in" are two places; the first reading of the rule refused them all.
  it('reads a § and a schedule named side by side as two places, as before', () => {
    expect(places('In § 3 Abs. 2 und der Anlage 1 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['§ 3 2', 'Anlage 1'] })
    expect(places('In § 4 sowie der Anlage wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['§ 4', 'Anlage'] })
    expect(places('In § 1 Z 3 und der Anlage entfällt jeweils das Wort "x".')).toEqual({ reason: null, at: ['§ 1 3', 'Anlage'] })
    expect(places('In § 3 Abs. 2, § 4 und der Anlage wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['§ 3 2', '§ 4', 'Anlage'] })
    expect(places('In § 8 und der Anlage zu § 8 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['§ 8', 'Anlage'] })
    expect(places('In der Anlage 2 und in § 5 Abs. 3 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['Anlage 2', '§ 5 3'] })
    expect(places('In Anlage 1 Z 3 sowie in § 7 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['Anlage 1 3', '§ 7'] })
    expect(places('In der Anlage 1 und im § 3 Abs. 2 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual({ reason: null, at: ['Anlage 1', '§ 3 2'] })
  })
  it('refuses a § of a schedule below a Litera, a numbered sentence, an Einleitungsteil, in a Beilage, and a run of Absätze', () => {
    expect(places('In § 4 Abs. 2 lit. a der Anlage 3 wird das Wort "x" durch das Wort "y" ersetzt.').reason).toBe('Paragraph einer Anlage nicht gelesen: § 4 Abs. 2 lit. a der Anlage 3')
    expect(places('In § 5 Abs. 2 Satz 2 der Anlage wird das Wort "x" durch das Wort "y" ersetzt.').reason).toBe('Paragraph einer Anlage nicht gelesen: § 5 Abs. 2 Satz 2 der Anlage')
    expect(places('In § 7 Abs. 1 Einleitungsteil der Anlage wird das Wort "x" durch das Wort "y" ersetzt.').reason).toBe('Paragraph einer Anlage nicht gelesen: § 7 Abs. 1 Einleitungsteil der Anlage')
    expect(places('§ 5 Abs. 1 der Beilage lautet:').reason).toBe('Paragraph einer Anlage nicht gelesen: § 5 Abs. 1 der Beilage')
    expect(places('In § 5 Abs. 1 bis 3 des Anhangs wird das Wort "x" durch das Wort "y" ersetzt.').reason).toBe('Paragraph einer Anlage nicht gelesen: § 5 Abs. 1 bis 3 des Anhangs')
    expect(places('In § 2 Abs. 1 und 2 der Anlage A wird das Wort "x" durch das Wort "y" ersetzt.').reason).toBe('Paragraph einer Anlage nicht gelesen: § 2 Abs. 1 und 2 der Anlage A')
  })
})

describe('the § a schedule belongs to (14.12.2026)', () => {
  const target = (line: string) => parseInstruction(line).ops.map((o) => ('target' in o ? { kind: o.kind, para: o.target.para, abs: o.target.abs, z: o.target.z, lit: o.target.lit, siblings: o.target.siblings, level: o.target.level } : { kind: o.kind }))
  const whole = (para: string) => ({ para, abs: null, z: null, lit: null, siblings: [], level: 'para' })

  // Hochschul-Qualitätssicherungsgesetz: „Die Anlage zu § 30 Abs. 1 Z 4
  // entfällt". Read as the Anlage's own Absatz and Ziffer, the line deleted
  // Z 4 of it.
  it('reads the units behind „zu § M Abs. N" as the owner\'s, and the address as the whole schedule', () => {
    expect(target('4. Die Anlage zu § 30 Abs. 1 Z 4 entfällt.')).toEqual([{ kind: 'delete', ...whole('Anlage') }])
    expect(target('5. Die Anlage zu § 30a Abs. 1 Z 4 lautet:')).toEqual([{ kind: 'replace', ...whole('Anlage') }])
    expect(target('6. Anlage 1 zu § 7 Abs. 1 lautet:')).toEqual([{ kind: 'replace', ...whole('Anlage 1') }])
    expect(target('9. In der Anlage zu § 74a Abs. 1 Z 4 wird jeweils die Wendung "Unterricht, Kunst und Kultur" jeweils durch das Wort "Bildung" ersetzt.')).toMatchObject([{ kind: 'replacePhrase', ...whole('Anlage') }])
    expect(parseInstruction('10. In der Anlage zu § 5 Abs. 1 wird folgende Z 10 angefügt:').ops).toMatchObject([{ kind: 'append', child: 'z', target: whole('Anlage') }])
  })

  it('keeps the units in front of „der Anlage zu …" as the schedule\'s', () => {
    expect(target('9. Die Z 8 und 9 der Anlage zu § 5 Abs. 1 lauten:')).toEqual([{ kind: 'replace', para: 'Anlage', abs: null, z: '8', lit: null, siblings: ['9'], level: 'z' }])
  })

  // WFA-Grundsatz-Verordnung: a new Anlage 3, owned by § 10d Abs. 2, behind
  // Anlage 2. Both owners' Absätze were read: as the anchor's Absatz 2, and
  // as the new unit, an Absatz 2.
  it('reads neither owner\'s units where a schedule is placed behind another', () => {
    expect(parseInstruction('19. Der Anlage 2 zu § 8 Abs. 2 wird folgende Anlage 3 zu § 10d Abs. 2 angefügt:').ops).toMatchObject([{ kind: 'insertAfter', anchor: whole('Anlage 2'), child: 'para', childIds: ['3'], where: 'after' }])
  })

  it('reads the owner\'s units behind a list of schedules too', () => {
    expect(target('Die Anlage 1 und 2 zu § 7 Abs. 1 entfällt.')).toEqual([{ kind: 'delete', ...whole('Anlage 1'), siblings: ['2'] }])
  })

  // Bankwesengesetz, „Anlage zu § 39b Z 6 lautet:" with „6. …" behind it;
  // Sanierungs- und Abwicklungsgesetz, „Anlage zu § 21 Z 14 lautet:".
  it('leaves a Ziffer right behind „zu § M" the schedule\'s, as before', () => {
    expect(target('166. Anlage zu § 39b Z 6 lautet:')).toEqual([{ kind: 'replace', para: 'Anlage', abs: null, z: '6', lit: null, siblings: [], level: 'z' }])
    expect(target('168. In der Anlage zu § 39b Z 13 lit. a entfällt die Wortfolge "gemäß Art. 4" .')).toMatchObject([{ para: 'Anlage', z: '13', lit: 'a', level: 'lit' }])
  })

  // Einkommensteuergesetz 1988: the brackets close the owner, so every unit
  // inside is its own — a Ziffer too, which unbracketed stays the schedule's.
  it('reads every unit of a bracketed owner as the owner\'s', () => {
    expect(target('12. Die Anlage 2 (zu § 94 Z 2) wird wie folgt geändert:')).toEqual([{ kind: 'container', ...whole('Anlage 2') }])
    expect(target('19. Die Anlage 2 (zu § 94a Abs. 1 Z 3 EStG 1988) lautet samt Überschrift:')).toEqual([{ kind: 'replace', ...whole('Anlage 2') }])
    expect(target('In Z 13 lit. e der Anlage 1 (zu § 10 Abs. 3 und § 24 UStG) wird das Wort "a" durch das Wort "b" ersetzt.')).toEqual([{ kind: 'replacePhrase', para: 'Anlage 1', abs: null, z: '13', lit: 'e', siblings: [], level: 'lit' }])
  })

  it('refuses where the owner goes on in a way that leaves unclear whose units follow', () => {
    expect(parseInstruction('Die Anlage zu § 30 Abs. 1 und 2 entfällt.')).toMatchObject({ ops: [], reason: 'Bezug einer Anlage nicht gelesen: Anlage zu § 30 Abs. 1 und 2' })
    expect(parseInstruction('In der Anlage zu § 5 Abs. 1 zweiter Satz wird das Wort "a" durch das Wort "b" ersetzt.')).toMatchObject({ ops: [], reason: 'Bezug einer Anlage nicht gelesen: Anlage zu § 5 Abs. 1 zweiter Satz' })
    // Börsegesetz 1989: Ziffern of one part of the Anlage, named behind a comma.
    expect(parseInstruction('22. In der Anlage zu § 88 Abs. 2, Zwischenberichtsschema für Kreditinstitute Passiva werden Z 6 und 7 durch folgende Z 6 bis 7 ersetzt:')).toMatchObject({ ops: [], reason: 'Bezug einer Anlage nicht gelesen: Anlage zu § 88 Abs. 2, Zwischenberichtsschema' })
  })

  it('leaves a § and a schedule named side by side two places', () => {
    expect(target('In § 30 Abs. 1 Z 4 und der Anlage wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([
      { kind: 'replacePhrase', para: '§ 30', abs: '1', z: '4', lit: null, siblings: [], level: 'z' },
      { kind: 'replacePhrase', ...whole('Anlage') },
    ])
  })
})

describe('schedules and their owners, second round (14.12.2026)', () => {
  const places = (line: string) => parseInstruction(line).ops.map((o) => ('target' in o ? o.target : 'anchor' in o ? o.anchor : null)!).map((a) => ({ para: a.para, abs: a.abs, z: a.z, lit: a.lit, siblings: a.siblings, level: a.level }))
  const whole = (para: string, siblings: string[] = []) => ({ para, abs: null, z: null, lit: null, siblings, level: 'para' })
  const refusedFor = (line: string, reason: RegExp) => expect(parseInstruction(line)).toMatchObject({ ops: [], reason: expect.stringMatching(reason) })

  // A schedule made of §§ is found under its own designation, so a § named
  // in a clause on it — behind the verb, as the anchor, as the new unit —
  // would land on the schedule as a whole, or behind it as a § of the law.
  it('refuses a § named inside a clause on a schedule', () => {
    refusedFor('In der Anlage zu § 24 wird nach § 4 folgender § 5 eingefügt:', /^Paragraph einer Anlage nicht gelesen: Anlage … § 4$/)
    refusedFor('In der Anlage zu § 24 wird folgender § 12 angefügt:', /^Paragraph einer Anlage nicht gelesen: Anlage … § 12$/)
    refusedFor('Der Anlage zu § 24 wird folgender § 12 angefügt:', /^Paragraph einer Anlage nicht gelesen: /)
    refusedFor('In der Anlage 1 entfällt § 5.', /^Paragraph einer Anlage nicht gelesen: Anlage 1 … § 5$/)
    refusedFor('13. In der Anlage 1 lautet § 5 Abs 1:', /^Paragraph einer Anlage nicht gelesen: Anlage 1 … § 5$/)
    refusedFor('In der Anlage 1 wird nach § 11 folgender § 12 eingefügt:', /^Paragraph einer Anlage nicht gelesen: /)
  })

  it('leaves a § named beside the schedule, and a quoted §, as they were', () => {
    expect(places('In der Anlage 2 und in § 5 Abs. 3 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage 2'), { para: '§ 5', abs: '3', z: null, lit: null, siblings: [], level: 'abs' }])
    expect(places('In der Anlage 1 wird der Ausdruck "§ 5" durch den Ausdruck "§ 6" ersetzt.')).toEqual([whole('Anlage 1')])
    expect(places('In der Anlage 1 wird nach dem Wort "gemäß § 5" das Wort "x" eingefügt.')).toEqual([whole('Anlage 1')])
  })

  // The bracket closes the owner, whatever stands in front of it.
  it('drops a bracketed owner whole, behind one schedule or a list of them', () => {
    expect(places('Die Anlage 1 und 2 (zu § 5 Abs. 1) entfällt.')).toEqual([whole('Anlage 1', ['2'])])
    for (const line of ['Die Anlagen 1 und 2 (zu § 5 Abs. 1) entfallen.', 'Die Anlagen 1 und 2 (zu § 5) entfallen.', 'In den Anlagen 1 und 2 (zu § 5 Abs. 1) wird jeweils das Wort "x" durch das Wort "y" ersetzt.']) {
      expect(places(line).some((p) => p.para === '§ 5'), line).toBe(false)
    }
    expect(places('In der Anlage 1 (Prüfungsordnung, zu § 5 Abs. 1) Z 3 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([{ para: 'Anlage 1', abs: null, z: '3', lit: null, siblings: [], level: 'z' }])
    expect(places('Die Anlage 2 (zu § 94 Z 2) wird wie folgt geändert:')).toEqual([whole('Anlage 2')])
    expect(places('In Z 13 lit. e der Anlage 1 (zu § 10 Abs. 3 und § 24 UStG) wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([{ para: 'Anlage 1', abs: null, z: '13', lit: 'e', siblings: [], level: 'lit' }])
  })

  it('refuses an owner that goes on past its units', () => {
    refusedFor('Die Anlage zu § 5 Abs. 1 Z 3 lit. a und b entfällt.', /^Bezug einer Anlage nicht gelesen: Anlage zu § 5 Abs. 1 Z 3 lit. a und b$/)
    refusedFor('Die Anlage zu Art. 3 Abs. 2 und Art. 5 entfällt.', /^Bezug einer Anlage nicht gelesen: Anlage zu Art. 3 Abs. 2 und Art/)
    refusedFor('Die Anlage zu §§ 3 und 4 Abs. 2 entfällt.', /^Bezug einer Anlage nicht gelesen: Anlage zu §§ 3/)
    expect(places('Die Anlage zu § 5 Absatz 1 Z 3 entfällt.')).toEqual([whole('Anlage')])
    // A Litera named behind an owner that ends in a Ziffer: whose Ziffer it was is unclear.
    refusedFor('In der Anlage zu § 8 Abs. 2 Z 3 wird folgende lit. c angefügt:', /^Bezug einer Anlage nicht gelesen: Anlage zu § 8 Abs. 2 Z 3 … lit\. c$/)
    refusedFor('In der Anlage zu § 8 Abs. 2 Z 3 wird nach lit. b folgende lit. c eingefügt:', /^Bezug einer Anlage nicht gelesen: Anlage zu § 8 Abs. 2 Z 3 … lit\. b$/)
  })

  // `parseAddress` reads no „Beilage", so the owner behind it was the place.
  it('reads no owner as the place where the schedule is one the grammar does not read', () => {
    refusedFor('In der Beilage zu § 4 Abs. 2 Z 1 wird das Wort "x" durch das Wort "y" ersetzt.', /^Bezug einer Anlage nicht gelesen: Beilage zu § 4/)
  })

  // ElWOG 2010 heads a schedule „(zu § 4 Z 3 und § 71 Abs. 1)": a Ziffer right
  // behind an unbracketed „zu § M" may be the owner's. The line cannot tell;
  // the address carries the owner, and the standing text decides (`lawApply`).
  it('marks a Ziffer right behind an unbracketed owner as open', () => {
    expect(parseInstruction('166. Anlage zu § 39b Z 6 lautet:').ops[0]).toMatchObject({ target: { para: 'Anlage', z: '6', level: 'z', ownerZ: '§ 39b' } })
    expect(parseInstruction('Anlage 2 zu § 4 Z 3 lautet:').ops[0]).toMatchObject({ target: { para: 'Anlage 2', z: '3', ownerZ: '§ 4' } })
    expect(parseInstruction('In Z 3 der Anlage zu § 4 wird das Wort "x" durch das Wort "y" ersetzt.').ops[0]!).not.toHaveProperty('target.ownerZ')
    expect(parseInstruction('Die Anlage 2 (zu § 94 Z 2) wird wie folgt geändert:').ops[0]!).not.toHaveProperty('target.ownerZ')
  })
})

describe('schedules and their owners, third round (14.12.2026)', () => {
  const places = (line: string) => parseInstruction(line).ops.map((o) => ('target' in o ? o.target : 'anchor' in o ? o.anchor : null)!).map((a) => ({ para: a.para, artikel: a.artikel, abs: a.abs, z: a.z, lit: a.lit, siblings: a.siblings, level: a.level }))
  const whole = (para: string) => ({ para, artikel: null, abs: null, z: null, lit: null, siblings: [], level: 'para' })
  const refused = (line: string, reason: RegExp) => expect(parseInstruction(line), line).toMatchObject({ ops: [], reason: expect.stringMatching(reason) })

  // The named unit fell away, and the open Ziffer, decided as the owner's,
  // made the line one on the whole schedule.
  it('refuses an open Ziffer behind which the clause names a unit of its own', () => {
    for (const line of [
      'In der Anlage II zu § 4 Z 3 entfällt die Z 2.',
      'In der Anlage II zu § 4 Z 3 lautet die Z 2:',
      'In der Anlage II zu § 4 Z 3 wird die Z 2 durch folgende Z 2 ersetzt:',
      'In der Anlage II zu § 4 Z 3 wird folgende lit. c angefügt:',
      'In der Anlage II zu § 4 Z 3 wird die Überschrift durch folgende Überschrift ersetzt:',
      'In der Anlage II zu § 4 Z 3 entfallen die Z 1 und 2.',
      'In der Anlage II zu § 4 Z 3 erhält die Z 2 die Bezeichnung "Z 5".',
      'In der Anlage zu § 4 Z 3 entfällt die Z 5.',
      'In der Anlage II zu § 4 Z 3 entfällt der Abs. 2.',
      '167. In Anlage 1 zu § 22 Z 1 lit. j wird der Punkt am Ende durch einen Strichpunkt ersetzt und folgende lit. k und l angefügt:',
    ]) refused(line, /^Bezug einer Anlage nicht gelesen: /)
    expect(parseInstruction('166. Anlage zu § 39b Z 6 lautet:').ops[0]).toMatchObject({ target: { z: '6', ownerZ: '§ 39b' } })
    expect(parseInstruction('165. In der Anlage zu § 39b Z 5 wird die Wortfolge "a" durch die Wortfolge "b" ersetzt.').ops[0]).toMatchObject({ target: { z: '5', ownerZ: '§ 39b' } })
    expect(parseInstruction('In der Anlage zu § 39b Z 6 und 7 wird das Wort "x" durch das Wort "y" ersetzt.').ops[0]).toMatchObject({ target: { z: '6', siblings: ['7'], ownerZ: '§ 39b' } })
  })

  it('refuses an open Ziffer behind a list of schedules', () => {
    refused('In der Anlage 1 und 2 zu § 4 Z 3 wird das Wort "x" durch das Wort "y" ersetzt.', /^Bezug einer Anlage nicht gelesen: /)
  })

  it('reads an open Ziffer in the other spellings', () => {
    expect(parseInstruction('Anlage zu § 4 Z. 3 lautet:').ops[0]).toMatchObject({ target: { z: '3', ownerZ: '§ 4' } })
    expect(parseInstruction('Anlage zu Art. 3 Z 2 lautet:').ops[0]).toMatchObject({ target: { z: '2', ownerZ: 'Art. 3' } })
  })

  it('reads every preposition and article of the owner alike', () => {
    for (const line of ['Die Anlage gemäß §§ 3 und 4 Abs. 2 entfällt.', 'Die Anlage nach §§ 3 und 4 Abs. 2 entfällt.', 'Die Anlage zu den §§ 3 und 4 Abs. 2 entfällt.']) refused(line, /^Bezug einer Anlage nicht gelesen: /)
    expect(places('Die Anlage zu den §§ 4 und 5 entfällt.')).toEqual([whole('Anlage')])
    expect(places('In der Anlage zu den §§ 4 und 5 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage')])
    expect(places('In der Anlage zu dem § 4 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage')])
  })

  it('reads no owner behind a plural as a place', () => {
    for (const line of ['In den Anhängen zu § 5 wird jeweils das Wort "x" durch das Wort "y" ersetzt.', 'In den Anlagen zu § 5 wird jeweils das Wort "x" durch das Wort "y" ersetzt.', 'In den Beilagen zu § 5 wird jeweils das Wort "x" durch das Wort "y" ersetzt.', 'Die Anhänge zu § 5 entfallen.']) {
      expect(places(line).some((p) => p.para === '§ 5'), line).toBe(false)
    }
    expect(places('In Z 3 des Anhanges zu § 5 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([{ ...whole('Anhang'), z: '3', level: 'z' }])
  })

  it('refuses an owner that goes on with a further §, and keeps a § beside the schedule', () => {
    refused('Die Anlage zu § 4 Z 3 und § 71 Abs. 1 entfällt.', /^Bezug einer Anlage nicht gelesen: /)
    refused('Die Anlage zu § 4 und § 5 entfällt.', /^Bezug einer Anlage nicht gelesen: Anlage zu § 4 und § 5$/)
    expect(places('In der Anlage zu § 4 und in § 5 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage'), whole('§ 5')])
    expect(places('In der Anlage zu § 4 sowie § 5 wird jeweils das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage'), whole('§ 5')])
  })

  // „Anlage 2 zu Artikel I § 43" was read as § 43 of Artikel I (Bankwesengesetz drafts).
  it('reads an Artikel and its § behind a schedule as the owner', () => {
    expect(places('In der Anlage 2 zu Artikel I § 43 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage 2')])
    expect(places('Z 3 der Anlage 2 zu Artikel I § 43 lautet:')).toEqual([{ ...whole('Anlage 2'), z: '3', level: 'z' }])
    expect(places('In der Anlage 2 zu Art. I § 43 Abs. 1 wird das Wort "x" durch das Wort "y" ersetzt.')).toEqual([whole('Anlage 2')])
    expect(places('82. Die Anlage 1 und 2 zu Artikel I, § 30 entfällt.')).toEqual([{ ...whole('Anlage 1'), siblings: ['2'] }])
    // A part named behind the owner: its Ziffern stand twice in the schedule.
    refused('225. Z 7, 8 und 12 der Anlage 2 zu Artikel I § 43, Teil 1 Passiva lauten:', /^Bezug einer Anlage nicht gelesen: Anlage 2 zu Artikel I § 43, Teil$/)
    refused('53. Die Anlage 2 zu Artikel I, § 30 Formblatt A Vermögensaufstellung einer Veranlagungs- und Risikogemeinschaft, Aktiva, lautet:', /^Bezug einer Anlage nicht gelesen: Anlage 2 zu Artikel I, § 30 Formblatt$/)
  })
})
