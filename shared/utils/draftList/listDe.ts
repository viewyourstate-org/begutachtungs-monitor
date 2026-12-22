/** „A", „A und B", „A, B und C" — a German enumeration. */
export function listDe(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`
}
