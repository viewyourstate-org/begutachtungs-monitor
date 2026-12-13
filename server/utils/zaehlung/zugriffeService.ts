/**
 * The cached read behind `/api/zugriffe`. Ten minutes, because the day
 * files are written every five: the page is at most one write behind
 * twice over, and a reload loop costs one directory read per ten minutes.
 * Derived, so it lives in memory and dies with the process.
 */
import type { ZugriffePayload } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { loadSubscribeMinistries } from '../feedMinistries'
import { ladeAlleTage, zaehlVerzeichnis } from './speicher'
import { fasseZusammen } from './zugriffe'

/** The ministries' names for the subscription rows; null when the lists cannot be read, so the counts still show. */
async function ministerien(): Promise<Map<string, string> | null> {
  try {
    return new Map((await loadSubscribeMinistries()).map((m) => [m.code.toUpperCase(), m.name]))
  } catch (err) {
    // The page shows the gap; the journal says why.
    console.warn('[zaehlung] the ministries for /zugriffe could not be read:', err)
    return null
  }
}

export const getZugriffe = defineCachedFunction(
  async (): Promise<ZugriffePayload> => {
    const [days, names] = await Promise.all([ladeAlleTage(zaehlVerzeichnis()), ministerien()])
    return fasseZusammen(days, new Date(), names)
  },
  {
    name: 'zaehlung-zugriffe',
    base: DERIVED_CACHE,
    getKey: () => 'alle',
    maxAge: 60 * 10,
    swr: false,
  },
)
