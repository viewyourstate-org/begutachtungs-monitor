/** „A", „A und B", „A, B und C" — a German enumeration, or a choice with „oder". */
export function listDe(items: readonly string[], word: 'und' | 'oder' = 'und'): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`
}
