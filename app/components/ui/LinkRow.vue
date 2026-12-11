<script setup lang="ts">
/**
 * One line of quiet links set apart by a gap: the ways on at the foot of a
 * box that serves another part of the page, an opened row of a Datenlage
 * sheet or of a table on /rechtslage (11.12.2026). Named once: the markup
 * stood three times by hand, and the copies had begun to differ (only some
 * kept their list semantics under `list-none`).
 *
 * Regular `link-quiet`, never `link-nav`: inside such a box the box's own
 * content leads (`docs/decisions/ui.md`, „The weight is for the page's
 * level"; `pnpm check:rules`, `link-nav-apparatus`). A gap, not a dot,
 * between the links (ui.md, „Never between links"). Each link is a target
 * of its own (`min-h-target`), and the line wraps on a phone.
 * The kinds of item: `LinkRowItem` (`app/utils/linkRow.ts`).
 */
import type { LinkRowItem } from '~/utils/linkRow'

defineProps<{ links: readonly LinkRowItem[] }>()

const LINK = 'inline-flex min-h-target items-center link-quiet'

const keyOf = (item: LinkRowItem): string => ('href' in item ? item.href : item.label)
</script>

<template>
  <ul role="list" class="flex list-none flex-wrap gap-x-4 pl-0">
    <li v-for="item in links" :key="keyOf(item)">
      <NuxtLink v-if="'to' in item" :to="item.to" :class="LINK">{{ item.label }}</NuxtLink>
      <ExternalLink v-else-if="'external' in item" :href="item.href" :class="LINK">{{ item.label }}</ExternalLink>
      <a v-else :href="item.href" :class="LINK">{{ item.label }}</a>
    </li>
  </ul>
</template>
