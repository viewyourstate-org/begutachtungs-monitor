<script setup lang="ts">
/**
 * „Entwürfe | Anliegen" above the title of the EU's and the Bund's list
 * pages (10.12.2026). Two real pages, not a menu and not a swap in place:
 * a header label that opens a menu is a button among links, needs
 * JavaScript and an overlay on a phone; and the two lists have different
 * columns, filters and feeds, so each half has its own address, title and
 * server-rendered page. The pair stands side by side, where a lay reader
 * mixed the two words up, so each says what the other is not. The Länder
 * have no Anliegen list, so no switch.
 *
 * The header's grammar, one step larger as page content: the current half
 * in ink with a 2 px ink line, the other in secondary ink with the hover
 * line. Ink, not blue: the current half is the one you cannot act on
 * (`docs/decisions/ui.md`, „Two hues, one meaning each"). Not heavier, so
 * nothing moves when the page changes.
 */
// Used only in the template: imported explicitly (a template-only helper is not auto-imported at runtime).
import { LEVEL_PART_LABEL_DE, SITE_LEVEL_LABEL_DE, levelPartPath, type LevelPart } from '#shared/utils/levelPaths'

const props = defineProps<{
  level: 'eu' | 'bund'
  current: LevelPart
}>()

const PARTS: readonly LevelPart[] = ['entwuerfe', 'anliegen']

const navLabel = computed(
  () => `${SITE_LEVEL_LABEL_DE[props.level]}: ${LEVEL_PART_LABEL_DE.entwuerfe} oder ${LEVEL_PART_LABEL_DE.anliegen}`,
)
</script>

<template>
  <nav :aria-label="navLabel">
    <ul class="flex flex-wrap gap-x-6 border-b border-hairline">
      <li v-for="part in PARTS" :key="part">
        <NuxtLink
          :to="levelPartPath(level, part)"
          :aria-current="part === current ? 'page' : undefined"
          class="inline-flex min-h-target items-end rounded-t-sm pb-2.5 text-base transition-colors"
          :class="
            part === current
              ? 'text-ink shadow-[inset_0_-2px_0_var(--color-ink)]'
              : 'text-ink-secondary hover:text-ink hover:shadow-[inset_0_-2px_0_var(--color-ink-secondary)]'
          "
        >
          {{ LEVEL_PART_LABEL_DE[part] }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
