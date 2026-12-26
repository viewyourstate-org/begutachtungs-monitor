/**
 * The list of sources that are not read without some of its entries, for a
 * test that needs a source read: what the module would export with the
 * entries removed (`closedSources.ts`, „SWITCHING ONE ON is removing its
 * entry"). For the factory of a `vi.mock` or `vi.doMock`, which every module
 * loaded afterwards then sees.
 */
import type * as ClosedSources from '../../shared/utils/closedSources'

export function withoutClosed(real: typeof ClosedSources, ...keys: readonly ClosedSources.ClosedSourceKey[]): typeof ClosedSources {
  const left = real.CLOSED_SOURCES.filter((s) => !keys.includes(s.key))
  return {
    ...real,
    CLOSED_SOURCES: left,
    isClosedUrl: (url: string) => real.isClosedUrl(url, left),
    isClosedSource: (key: ClosedSources.ClosedSourceKey) => real.isClosedSource(key, left),
  }
}
