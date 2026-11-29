<script setup lang="ts">
/**
 * „Daten" (29.11.2026): one page from which each page about the monitor's
 * data is one click away, behind the header's label of the same name. Why
 * a page and not a menu, and which pages belong: `shared/utils/daten.ts`.
 *
 * Four groups under chapter headings (maintainer, 29.11.2026; why:
 * `DATEN_GROUPS`), each a plain list in bare text, each title the link and
 * the question it answers under it: text to read, not an instrument, so no card and no
 * sheet (`docs/decisions/ui.md`, „A box says what one does with it"). The
 * project page closes the page, because „Über" left the header for this
 * label and is no data page.
 */
import { DATEN_DE, DATEN_GROUPS } from '#shared/utils/daten'

usePageSeo({
  title: DATEN_DE.title,
  description: DATEN_DE.lede,
})
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ DATEN_DE.title }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      {{ DATEN_DE.lede }}
    </p>

    <ProseSection v-for="(group, gi) in DATEN_GROUPS" :id="group.id" :key="group.id" :heading="group.heading" :first="gi === 0">
      <ul class="list-none divide-y divide-hairline border-y border-hairline pl-0">
        <li v-for="page in group.pages" :key="page.path" class="py-4">
          <NuxtLink :to="page.path" class="link-inline text-lg font-semibold">{{ page.title }}</NuxtLink>
          <p class="mt-1 leading-relaxed text-ink-secondary">{{ page.answers }}</p>
        </li>
      </ul>
    </ProseSection>

    <p class="page-section leading-relaxed text-ink-secondary">
      {{ DATEN_DE.about.lead }}
      <NuxtLink :to="DATEN_DE.about.path" class="link-inline">{{ DATEN_DE.about.label }}</NuxtLink>.
    </p>
  </div>
</template>
