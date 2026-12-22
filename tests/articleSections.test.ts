import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CorrespondenceArticle, ParliamentStep } from '../shared/types'
import { articlePageOf, newestOfEachStep, sectionHeadingsOf, sectionToShow, withSections } from '../server/utils/parliament/articleSections'

/**
 * PK 790/2024 (04.07.2024) as Parliament serves it, cut to the article and
 * the page's escaped copy of itself (`tests/fixtures/README.md`): the
 * Nationalrat's article that covers the Tierschutz amendment (4117/A
 * XXVII) first and the MTD law (4095/A) after it.
 */
const PK0790 = readFileSync(new URL('./fixtures/pk/pk0790-2024.html', import.meta.url), 'utf8')

const BASE = 'https://www.parlament.gv.at/aktuelles/pk/jahr_2024/pk0790'

function article(url: string, title: string, step: ParliamentStep | null = 'plenum-nr', date = '2024-07-04'): CorrespondenceArticle {
  return { date, title, url, step, placedBy: 'parlament' }
}

describe('sectionHeadingsOf', () => {
  it('reads the heading right after each item anchor of the recorded page, entities decoded', () => {
    expect(sectionHeadingsOf(PK0790)).toEqual({
      // The anchor stands once more further down, before a sub-heading of its section.
      XXVII_A_04117: 'Weitere Eckpunkte des Gesetzes: Kommission, Tierquälerei und Hundeausbildung',
      XXVII_A_04095: 'Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe',
    })
  })

  it('takes no heading for an anchor followed by running text, nor from the escaped copy', () => {
    expect(PK0790).toContain('\\u003Ca id=\\"XXVII_A_04095\\">')
    const headings = sectionHeadingsOf(PK0790)
    expect(headings.XXVII_A_04118).toBeUndefined()
    expect(headings.XXVII_NRSITZ_00272).toBeUndefined()
  })

  it('takes a heading with attributes and inline tags, and the first of two anchors', () => {
    const html = '<a id="XXVII_A_00002"></a>\n<h3 class="x">Neue Aufgaben für das <em>Bundesamt</em></h3><a id="XXVII_A_00002"></a><h2>Später</h2>'
    expect(sectionHeadingsOf(html)).toEqual({ XXVII_A_00002: 'Neue Aufgaben für das Bundesamt' })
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

describe('newestOfEachStep', () => {
  it('keeps the newest three of each step, and the articles at no step apart', () => {
    const days = ['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04']
    const committee = days.map((d) => article(`${BASE}#a${d}`, d, 'ausschuss-nr', d))
    const plenary = [article(`${BASE}#p`, 'p', 'plenum-nr')]
    const unplaced = [article(`${BASE}#u`, 'u', null)]
    const kept = newestOfEachStep([...committee, ...plenary, ...unplaced])
    expect([...kept].map((a) => a.title)).toEqual(['2024-01-02', '2024-01-03', '2024-01-04', 'p', 'u'])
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
      undefined,
      'Weitere Eckpunkte des Gesetzes: Kommission, Tierquälerei und Hundeausbildung',
    ])
  })

  it('reads only the articles it is given to read, and leaves the others as they are', async () => {
    const reads: string[] = []
    const read = async (page: string) => {
      reads.push(page)
      return sectionHeadingsOf(PK0790)
    }
    const shown = article(`${BASE}#XXVII_A_04095`, title)
    const other = article('https://www.parlament.gv.at/aktuelles/pk/jahr_2024/pk0001#XXVII_A_04095', title)
    const out = await withSections([shown, other], read, 1_000, new Set([shown]))
    expect(reads).toEqual([BASE])
    expect(out[0]!.section).toBe('Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe')
    expect(out[1]).toBe(other)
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
