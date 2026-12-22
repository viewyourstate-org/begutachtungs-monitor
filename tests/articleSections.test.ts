import { describe, expect, it } from 'vitest'
import type { CorrespondenceArticle } from '../shared/types'
import { articlePageOf, sectionHeadingsOf, sectionToShow, withSections } from '../server/utils/parliament/articleSections'

/**
 * The shape of PK 790/2024 (04.07.2024), the Nationalrat's article that
 * covers the Tierschutz amendment first and the MTD law (4095/A XXVII)
 * after it: each item's anchor an empty `<a id>`, its heading right after;
 * the page carries itself once more as escaped JSON.
 */
const PK0790 = `
<h1>Nationalrat: Verschärfung des Qualzuchtverbots bei Heimtieren und Sachkundenachweise für die Haltung von Hunden und exotischen Tieren</h1>
<a id="XXVII_NRSITZ_00272"></a><p>Wien (PK) – …</p>
<a id="XXVII_A_04117"></a><p>Mit einer Novelle zum Tierschutzgesetz …</p>
<p>… Würfe Katzenwelpen abgegeben werden.</p><a id="XXVII_A_04095"></a><h2>Nach 32 Jahren: Neue rechtliche Grundlagen f&uuml;r MTD-Berufe </h2><p>Mit dem vorliegenden <a href="/gegenstand/XXVII/A/4095">Gesetzesentwurf</a> …</p>
<a id="XXVII_A_04118"></a>
<h2 class="x">Neue Aufgaben für das <em>Bundesamt</em> für Verbrauchergesundheit</h2>
<script>window.__DATA__ = "\\u003Ca id=\\"XXVII_A_04117\\">\\u003C/a>\\u003Ch2>Escaped copy\\u003C/h2>"</script>
`

const BASE = 'https://www.parlament.gv.at/aktuelles/pk/jahr_2024/pk0790'

function article(url: string, title: string): CorrespondenceArticle {
  return { date: '2024-07-04', title, url, step: 'plenum-nr', placedBy: 'parlament' }
}

describe('sectionHeadingsOf', () => {
  it('reads the heading right after each item anchor, entities decoded, tags stripped', () => {
    expect(sectionHeadingsOf(PK0790)).toEqual({
      XXVII_A_04095: 'Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe',
      XXVII_A_04118: 'Neue Aufgaben für das Bundesamt für Verbrauchergesundheit',
    })
  })

  it('takes no heading for an anchor followed by running text, nor from the escaped copy', () => {
    const headings = sectionHeadingsOf(PK0790)
    expect(headings.XXVII_A_04117).toBeUndefined()
    expect(headings.XXVII_NRSITZ_00272).toBeUndefined()
  })

  it('refuses a "heading" too long to be one', () => {
    expect(sectionHeadingsOf(`<a id="XXVII_A_00001"></a><h2>${'x'.repeat(201)}</h2>`)).toEqual({})
  })
})

describe('articlePageOf', () => {
  it('splits the page from the anchor', () => {
    expect(articlePageOf(`${BASE}#XXVII_A_04095`)).toEqual({ page: BASE, anchor: 'XXVII_A_04095' })
    expect(articlePageOf(BASE)).toEqual({ page: BASE, anchor: null })
  })
})

describe('sectionToShow', () => {
  it('shows a heading the title does not contain', () => {
    expect(sectionToShow('Nationalrat: Verschärfung des Qualzuchtverbots', 'Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe'))
      .toBe('Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe')
  })

  it('leaves out a heading the title already says, case and punctuation aside', () => {
    expect(sectionToShow('Gesellschaftliches Digitalisierungsgesetz 2022: Änderungen bei Online-Gründungen', 'Gesellschaftliches Digitalisierungsgesetz 2022')).toBeNull()
    expect(sectionToShow('Neue Förderschiene für Qualitätsjournalismus', 'neue Förderschiene für Qualitätsjournalismus!')).toBeNull()
    expect(sectionToShow('Titel', null)).toBeNull()
  })

  it('leaves out a heading that repeats the title with one word written apart', () => {
    expect(sectionToShow(
      'Neu rechtliche Grundlagen für MTD-Berufe und Trainingstherapeut:innen passieren Gesundheitsausschuss',
      'Neue rechtliche Grundlagen für MTD-Berufe und Trainingstherapeut:innen',
    )).toBeNull()
    expect(sectionToShow('Budgetausschuss gibt grünes Licht für Budget 2024', 'Budgetbegleitende Gesetze')).toBe('Budgetbegleitende Gesetze')
  })
})

describe('withSections', () => {
  const title = 'Nationalrat: Verschärfung des Qualzuchtverbots bei Heimtieren und Sachkundenachweise für die Haltung von Hunden und exotischen Tieren'

  it('gives each article its section heading, reading a page once', async () => {
    const reads: string[] = []
    const read = async (page: string) => {
      reads.push(page)
      return sectionHeadingsOf(PK0790)
    }
    const out = await withSections(
      [article(`${BASE}#XXVII_A_04095`, title), article(`${BASE}#XXVII_A_04118`, title), article(`${BASE}#XXVII_A_04117`, title)],
      read,
      1_000,
    )
    expect(reads).toEqual([BASE])
    expect(out.map((a) => a.section)).toEqual([
      'Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe',
      'Neue Aufgaben für das Bundesamt für Verbrauchergesundheit',
      undefined,
    ])
  })

  it('keeps the title alone where the read fails or is late', async () => {
    const failing = await withSections([article(`${BASE}#XXVII_A_04095`, title)], () => Promise.reject(new Error('502')), 1_000)
    expect(failing[0]).toEqual(article(`${BASE}#XXVII_A_04095`, title))
    const late = await withSections([article(`${BASE}#XXVII_A_04095`, title)], () => new Promise(() => {}), 10)
    expect(late[0]!.section).toBeUndefined()
  })

  it('reads nothing for an article without an anchor, nor for no articles', async () => {
    let reads = 0
    const read = async () => {
      reads++
      return {}
    }
    expect(await withSections([], read, 1_000)).toEqual([])
    await withSections([article(BASE, title)], read, 1_000)
    expect(reads).toBe(0)
  })
})
