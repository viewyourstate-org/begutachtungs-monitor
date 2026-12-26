/**
 * Whether a Land's minutes-long read is still coming or has failed
 * (`server/utils/laender/coldReads.ts`): the uptime probe passes the first
 * over and raises an alarm on the second.
 */
import { describe, expect, it } from 'vitest'
import { coldReads } from '../server/utils/laender/coldReads'
import { LandReadingError } from '../server/utils/laender/gate'
import { LandSiteBlockedError, LandSiteBusyError } from '../server/utils/laender/session'

const never = new Promise<never>(() => {})

describe('coldReads', () => {
  it('says of a read that is not in that it is being read, until it fails', async () => {
    const reads = coldReads('stmk', 1)
    expect(await reads.within('XVIII', never)).toBeNull()
    expect(reads.notIn()).toBeInstanceOf(LandReadingError)
    expect(await reads.within('XVII', Promise.reject(new LandSiteBlockedError(0)))).toBeNull()
    expect(reads.notIn()).not.toBeInstanceOf(LandReadingError)
    expect(reads.notIn().message).toBe('stmk: nicht lesbar oder gesperrt: XVII')
  })

  it('keeps a failed read failed while it is tried again, and forgets it once it comes through', async () => {
    const reads = coldReads('stmk', 1)
    await reads.within('XVIII', Promise.reject(new Error('403')))
    expect(await reads.within('XVIII', never)).toBeNull()
    expect(reads.notIn()).not.toBeInstanceOf(LandReadingError)
    expect(await reads.within('XVIII', Promise.resolve(['draft']))).toEqual(['draft'])
    expect(reads.notIn()).toBeInstanceOf(LandReadingError)
  })

  it('counts a read that fails after the answer went out', async () => {
    const reads = coldReads('stmk', 1)
    expect(await reads.within('XVIII', new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10)))).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(reads.notIn()).not.toBeInstanceOf(LandReadingError)
  })

  it('hands a failure on with its own error, and one read more time than the others', async () => {
    const reads = coldReads('vbg', 1)
    const error = new LandSiteBlockedError(0)
    expect(await reads.settled('Liste', Promise.reject(error))).toEqual({ state: 'failed', error })
    const late = () => new Promise<string>((resolve) => setTimeout(() => resolve('there'), 20))
    expect(await reads.settled('Liste', late())).toEqual({ state: 'pending' })
    expect(await reads.settled('Liste', late(), 1_000)).toEqual({ state: 'answered', value: 'there' })
    expect(await reads.settled('Liste', Promise.reject(new LandSiteBusyError()))).toEqual({ state: 'pending' })
    expect(reads.notIn()).toBeInstanceOf(LandReadingError)
  })

  it('takes a refusal by our own queue for no failure of the source', async () => {
    const reads = coldReads('stmk', 1)
    expect(await reads.within('XVIII', Promise.reject(new LandSiteBusyError()))).toBeNull()
    expect(reads.notIn()).toBeInstanceOf(LandReadingError)
  })
})
