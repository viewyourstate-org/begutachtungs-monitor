/** „A", „A und B", „A, B und C" — a German enumeration, a choice with „oder", or „sowie" where the items hold an „und" of their own. */
export function listDe(items: readonly string[], word: 'und' | 'oder' | 'sowie' = 'und'): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`
}
