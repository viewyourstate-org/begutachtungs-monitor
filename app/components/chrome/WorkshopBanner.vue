<script setup lang="ts">
/**
 * The next feedback workshop, in one line under the header of every page
 * (23.12.2026). It shows, changes its words and goes by itself, by the days
 * in `shared/utils/workshop.ts`.
 *
 * No button to close it: remembering that a reader closed it would mean
 * storing something in their browser, and the site keeps nothing there but
 * the „Gelesen" marks (`docs/decisions/ui.md`). So it stays one quiet line:
 * the page's own surface, and blue only on the link.
 *
 * The stage is decided on the server and carried in the payload, or a page
 * rendered just before midnight would hydrate with other words.
 */
import { WORKSHOP, WORKSHOP_PATH, workshopBannerDe, workshopStage } from '#shared/utils/workshop'

const route = useRoute()
const stage = useState('workshop-stage', () => workshopStage())
const banner = computed(() => (stage.value && WORKSHOP ? workshopBannerDe(stage.value, WORKSHOP) : null))
</script>

<template>
  <!-- Not on the workshop's own page, which says all of it. -->
  <aside
    v-if="banner && route.path !== WORKSHOP_PATH"
    aria-label="Ankündigung"
    class="border-b border-hairline bg-surface"
  >
    <p class="page-frame flex flex-wrap items-center gap-x-3 text-sm text-ink">
      <span class="pt-2 sm:py-2">{{ banner.text }}</span>
      <NuxtLink :to="WORKSHOP_PATH" class="inline-flex min-h-target items-center link-nav">{{ banner.link }}</NuxtLink>
    </p>
  </aside>
</template>
