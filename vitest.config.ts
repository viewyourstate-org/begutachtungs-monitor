import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // The three Nitro auto-imports `server/utils/http/params.ts` is made of
    // (`tests/helpers/nitroGlobals.ts`). Everything else under test is a
    // pure module and ignores them.
    setupFiles: ['tests/helpers/nitroGlobals.ts', 'tests/helpers/noNetwork.ts'],
  },
  resolve: {
    // Nuxt's aliases, so a module under test imports as it does in the
    // app. `#shared`: many server modules import `#shared/…` as Nitro
    // resolves it (`params.ts`, the list feed's route and its counters in
    // `server/utils/lists/` and `server/utils/zaehlung/`, the Länder's
    // readers), and the suite runs them as they are. `~` (the app
    // directory, as in Nuxt 4): the draft list's oracle
    // (`tests/draftListOracle.test.ts`) runs the app's composables
    // themselves, which import `~/utils/…` and `~/composables/…`, with the
    // Nuxt auto-imports stubbed. A module marked PURE keeps its relative
    // imports, so it runs outside both.
    alias: {
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '~': fileURLToPath(new URL('./app', import.meta.url)),
    },
  },
})
