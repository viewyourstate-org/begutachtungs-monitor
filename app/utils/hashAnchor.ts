/**
 * The element a hash lands on, for the first load (`hash-anchor.client.ts`)
 * and for a client-side navigation (`router.options.ts`) alike: the element
 * with that id, the hash decoded, and none for a malformed one.
 *
 * `byId` is the document's lookup (`document.getElementById`), passed in so
 * the module stays pure and a test can pass its own.
 */
export function hashAnchor<T>(hash: string, byId: (id: string) => T | null): T | null {
  try {
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    return id ? byId(id) : null
  } catch {
    // A malformed escape names no element.
    return null
  }
}
