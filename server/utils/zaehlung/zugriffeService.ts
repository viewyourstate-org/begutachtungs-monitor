/**
 * The cached read behind `/api/zugriffe`. Ten minutes, because the day
 * files are written every five: the page is at most one write behind
 * twice over, and a reload loop costs one directory read per ten minutes.
 * Derived, so it lives in memory and dies with the process.
 */
import type { ZugriffePayload } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { ladeAlleTage, zaehlVerzeichnis } from './speicher'
import { fasseZusammen } from './zugriffe'

export const getZugriffe = defineCachedFunction(
  async (): Promise<ZugriffePayload> => fasseZusammen(await ladeAlleTage(zaehlVerzeichnis()), new Date()),
  {
    name: 'zaehlung-zugriffe',
    base: DERIVED_CACHE,
    getKey: () => 'alle',
    maxAge: 60 * 10,
    swr: false,
  },
)
