/**
 * Whether a list asked sources and none of them could be read.
 *
 * Then it has no rows and no finding either: „Keine Entwürfe gefunden",
 * „0 Entwürfe" and „Derzeit ist keine Begutachtung offen" would each be a
 * claim about Länder nobody could ask (CLAUDE.md, "Say what cannot be
 * shown"). The Bund counts as readable here; its own failure has its state.
 */
export function noSourceReadable(bund: boolean, chosen: readonly unknown[], unreadable: readonly unknown[]): boolean {
  return !bund && chosen.length > 0 && unreadable.length === chosen.length
}
