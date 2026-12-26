<script setup lang="ts">
/**
 * The next feedback workshop, in one line under the header of every page
 * (23.12.2026). It shows, changes its words and goes by itself, by the days
 * in `shared/utils/workshop.ts`.
 *
 * No button to close it: remembering that a reader closed it would mean
 * storing something in their browser, and the site keeps nothing there but
 * the „Gelesen" marks (`app/utils/readMarks.ts`). So it stays one quiet line:
 * the page's own surface, and blue only on the link.
 */
import { isAtOrBelow } from '#shared/utils/levelPaths'
import { WORKSHOP, WORKSHOP_PATH, workshopBannerDe, workshopStage } from '#shared/utils/workshop'

const route = useRoute()
const now = useWorkshopNow()
const banner = computed(() => {
  // Not on the workshop's own page, which says all of it.
  const stage = isAtOrBelow(route.path, WORKSHOP_PATH) ? null : workshopStage(now.value)
  return stage && WORKSHOP ? workshopBannerDe(stage, WORKSHOP) : null
})
</script>

<template>
  <aside v-if="banner" aria-label="Ankündigung" class="border-b border-hairline bg-surface">
    <p class="page-frame flex flex-wrap items-center gap-x-3 text-sm text-ink">
      <!-- The lead is English, so a German screen reader reads it as such (WCAG 3.1.2). -->
      <span class="pt-2 sm:py-2"><template v-if="banner.leadEn"><span lang="en">{{ banner.leadEn }}</span>{{ ' ' }}</template>{{ banner.text }}</span>
      <NuxtLink :to="WORKSHOP_PATH" class="inline-flex min-h-target items-center link-nav">{{ banner.link }}</NuxtLink>
    </p>
  </aside>
</template>
