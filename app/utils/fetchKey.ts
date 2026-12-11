/**
 * The key of a fetch that can be switched off (10.12.2026).
 *
 * WHY. Nuxt keeps one entry per key (`nuxt/dist/app/composables/asyncData.js`,
 * 4.6.4): a second registration under a key whose entry is alive joins it
 * and gets the FIRST registration's options, `enabled` included — every
 * later `execute()` asks the entry's own `options.enabled`. An entry is only
 * released when its last registration is disposed. On an in-app page change
 * the new page registers while the old one is still mounted, so `/laender`
 * joined the Länder request `/bund` had registered switched off, and its
 * request was never made; the site search, which mounts the list twice, the
 * same on one page. CLAUDE.md: never register a shared key with
 * `enabled: false`.
 *
 * THE RULE: a registration that is switched off never shares a key with one
 * that is switched on. The on/off state is part of the key, so a switched-off
 * block has an entry of its own; two instances with the same state, URL and
 * query still share one entry and one request.
 *
 * A flip of the state is then a key change. Nuxt's key watcher (sync) moves
 * the registration to the other entry and executes it once; its
 * `watch` sources are skipped while the key changes (`keyChanging`), so a
 * caller does not also watch the state. Switched off, the new entry's
 * `execute()` is refused by `enabled` and stays `idle`; the old entry's
 * request is aborted once nobody holds it.
 *
 * `namespace` names the call: two calls to one URL with different options
 * (`/api/dashboard` on `/bund` and on the homepage, each with its own
 * budget and its own cut) never share an entry. The query is written with its keys
 * sorted and `undefined` dropped, as the request sends it.
 *
 * Pure module: `tests/fetchKey.test.ts`.
 */
export function fetchKey(
  namespace: string,
  on: boolean,
  url: string,
  query: Readonly<Record<string, unknown>> | null | undefined = undefined,
): string {
  const entries = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return `${namespace}:${on ? 'on' : 'off'}:${url}:${JSON.stringify(Object.fromEntries(entries))}`
}
