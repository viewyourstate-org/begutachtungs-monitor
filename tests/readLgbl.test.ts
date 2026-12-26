/**
 * A Landesgesetzblatt as a comparison reads it (`readLgbl` in
 * `texts/read.ts`): its units, and what of it was not read, which the page
 * says over the comparison. RIS is mocked with a recorded law.
 */
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'

const LAW = readFileSync('tests/fixtures/laender/lgbl-bgld-4-2025.xml', 'utf8')
/** The same with its § 2 in an element the parser does not know. */
const LOST = LAW.replace(/<absatz typ="abs"/g, '<neu').replace(/(<neu[^>]*>[^<]*)<\/absatz>/g, '$1</neu>')

vi.mock('../server/utils/upstream/fetch', async (original) => ({
  ...(await original<typeof import('../server/utils/upstream/fetch')>()),
  upstreamText: async (url: string) => (url === 'lost.xml' ? LOST : LAW),
}))
const { readLgbl } = await import('../server/utils/laender/texts/read')

it('says nothing of an unread part where every § was read', async () => {
  const read = await readLgbl('law.xml')
  expect(read.units?.map((u) => u.id)).toEqual(['§1', '§2'])
  expect(read).not.toHaveProperty('unread')
})

it('names the § that was not', async () => {
  expect((await readLgbl('lost.xml')).unread).toEqual([{ article: null, id: '§2' }])
})
