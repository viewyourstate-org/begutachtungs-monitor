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
    // Nuxt's aliases, for the two places that are worth importing across
    // them. `#shared`: request parsing is the Nitro boundary, so `params.ts`
    // cannot be cut pure the way the rest of `server/utils` is. `~` (the
    // app directory, as in Nuxt 4): the draft list's oracle
    // (`tests/draftListOracle.test.ts`) runs the app's composables
    // themselves, which import `~/utils/…` and `~/composables/…`, with the
    // Nuxt auto-imports stubbed. Nothing else in the suite uses either — a
    // new pure module still gets relative imports.
    alias: {
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '~': fileURLToPath(new URL('./app', import.meta.url)),
    },
  },
})
