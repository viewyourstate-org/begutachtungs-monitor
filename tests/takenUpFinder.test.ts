import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  besondererTeilStart,
  erlParagraphsOfHtml,
  erlSentencesOfPdfText,
  takenUpHits,
  TAKEN_UP_NOUN,
  TAKEN_UP_VERB,
} from '../server/utils/parliament/takenUpFinder'
import { TAKEN_UP_WORDS, takenUpWordsDe } from '../shared/utils/takenUpSearch'

/*
 * The finder of condition 1, moved out of `scripts/corpus/bedingungen.ts`
 * into the server on 29.11.2026 so the count and the draft's page run one
 * implementation. On the day of the move the script was rerun over the
 * count's cache before and after: `drafts.csv`, `vorlagen.csv`, both JSON
 * files and `candidates.md` came out byte for byte the same. These tests
 * keep what that rerun showed.
 */
describe('the finder of condition 1', () => {
  it('searches the words of the count, in its order', () => {
    // `candidates.md` prints this pattern in its head: the same string as before the move.
    expect(TAKEN_UP_NOUN.source).toBe('begutacht|stellungnahm|anregung|einwendung|rückmeldung|ministerialentwurf')
    expect(TAKEN_UP_NOUN.flags).toBe('i')
    expect(TAKEN_UP_VERB.source).toBe('(aufgegriffen|aufgreifend|berücksichtigt|eingearbeitet|übernommen|Rechnung getragen|gefolgt|(?<![A-Za-zÄÖÜäöüß])folgend(?![a-zäöüß]))')
  })

  it('is the one the script runs: no pattern or splitter of its own', () => {
    const script = readFileSync(join(process.cwd(), 'scripts/corpus/bedingungen.ts'), 'utf8')
    expect(script).toContain("from '../../server/utils/parliament/takenUpFinder'")
    for (const own of ['const NOUN', 'const VERB_NEAR', 'const splitParagraphs', 'Besonderer\\s+Teil']) expect(script).not.toContain(own)
    for (const used of ['erlParagraphsOfHtml(', 'besondererTeilStart(', 'erlSentencesOfPdfText(', 'takenUpHits(']) expect(script).toContain(used)
  })

  it('names in a sentence the words it searches', () => {
    expect(TAKEN_UP_WORDS.map((w) => w.stem).join('|')).toBe(TAKEN_UP_NOUN.source)
    for (const w of TAKEN_UP_WORDS) expect(TAKEN_UP_NOUN.test(w.word), w.word).toBe(true)
    expect(takenUpWordsDe()).toBe('„Begutachtung“, „Stellungnahme“, „Anregung“, „Einwendung“, „Rückmeldung“ oder „Ministerialentwurf“')
  })

  it('splits the HTML into paragraphs at block ends and breaks', () => {
    const html = '<html><head><style>p{}</style></head><body><p class="x">Erläuterungen</p><div>Allgemeiner&nbsp;Teil</div><p>Eins<br>Zwei</p><p>   </p><script>var a</script></body></html>'
    expect(erlParagraphsOfHtml(html)).toEqual(['Erläuterungen', 'Allgemeiner Teil', 'Eins', 'Zwei'])
  })

  it('finds the heading of the Besonderer Teil in the forms of the period', () => {
    for (const heading of ['Besonderer Teil', 'II. Besonderer Teil', 'B. Besonderer Teil', 'Besonderer Teil:', 'Besonderer\u00a0Teil']) {
      expect(besondererTeilStart(['Allgemeiner Teil', 'Text', heading, 'Zu § 1:']), heading).toBe(2)
    }
    expect(besondererTeilStart(['Allgemeiner Teil', 'Zum Besonderen Teil siehe unten'])).toBe(-1)
  })

  it('finds 135 d.B. and tags each hit with its part', () => {
    const paragraphs = [
      'Allgemeiner Teil',
      'Die Stellungnahmen im Begutachtungsverfahren wurden ausgewertet.',
      'Besonderer Teil',
      'Zu Z 3 (§ 120a StGB):',
      'Da anders als bei § 120a StGB und § 207a StGB nicht klar aus dem Kontext ersichtlich, soll – Stellungnahmen im Begutachtungsverfahren 11/ME, 28. GP aufgreifend – ausdrücklich darauf abgestellt werden, dass es sich um Bildaufnahmen menschlicher Genitalien handeln muss.',
      'Diese Änderung folgt der Systematik des Gesetzes.',
    ]
    const hits = takenUpHits(paragraphs, besondererTeilStart(paragraphs))
    expect(hits.map((h) => [h.idx, h.part, h.verb])).toEqual([
      [1, 'AT', false],
      [4, 'BT', true],
    ])
    expect(takenUpHits(paragraphs, -1).map((h) => h.part)).toEqual(['?', '?'])
  })

  it('reads a PDF as sentences, a page per line', () => {
    expect(erlSentencesOfPdfText('Erster Satz. Zweiter Satz: „Zitat“\nNeue Seite')).toEqual(['Erster Satz.', 'Zweiter Satz:', '„Zitat“', 'Neue Seite'])
  })
})
