/**
 * Builds the reading app's window (`ui/`) into a folder of its own, at
 * every start (03.12.2026). A build takes a few seconds; one kept in the
 * repository could fall behind the code that serves it, and one kept in an
 * ignored folder would be one more thing that can be stale. Vue and
 * Tailwind as on the site, the site's colours and fonts from
 * `app/assets/css/theme.css`.
 */
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

export const UI_DIR = fileURLToPath(new URL('./ui', import.meta.url))

export async function buildApp(outDir: string): Promise<void> {
  await build({
    configFile: false,
    root: UI_DIR,
    base: '/',
    // Errors only: the one warning a build gives is that the heading
    // face's `/fonts/…` is not in the build, and that is by design (next).
    logLevel: 'error',
    // The site's `public/` is not the window's: the one font it uses is
    // served from there by the server (`server.ts`).
    publicDir: false,
    plugins: [vue(), tailwindcss()],
    build: {
      outDir,
      emptyOutDir: true,
      sourcemap: false,
      // Every asset a file of its own: the content policy allows no
      // inlined script or style.
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
    },
  })
}
