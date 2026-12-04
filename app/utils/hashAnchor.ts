/**
 * The element a hash lands on, for the first load (`hash-anchor.client.ts`)
 * and for a client-side navigation (`router.options.ts`) alike: the element
 * with that id, or the element it names as its stand-in
 * (`data-anchor-target`) where that exists. An anchor inside a sticky head
 * names one, since once the head sticks, scrolling to the anchor itself
 * lands short or long (an opened step of `/datenlage` names its panel).
 *
 * Looked up when the position is computed, after the page has rendered: an
 * opened step names its panel only while it is open. `byId` is the
 * document's lookup (`document.getElementById`), passed in so the module
 * stays pure and a test can pass its own.
 */
export function hashAnchor<T extends { readonly dataset: Readonly<Record<string, string | undefined>> }>(
  hash: string,
  byId: (id: string) => T | null,
): T | null {
  let id: string
  try {
    id = decodeURIComponent(hash.replace(/^#/, ''))
  } catch {
    // A malformed escape names no element.
    return null
  }
  if (!id) return null
  const el = byId(id)
  const target = el?.dataset.anchorTarget
  return (target && byId(target)) || el
}
