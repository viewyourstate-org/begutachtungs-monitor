<script setup lang="ts">
/**
 * A door on the vision's pages (24.12.2026): to its next part and the one
 * before (`zurueck`, the arrow on the other side), to the open
 * Begutachtungen. The whole sheet is the link, in the look of the homepage's
 * doors, so the three ends of the three parts look alike.
 */
defineProps<{ to: string; label: string; text?: string; zurueck?: boolean }>()
</script>

<template>
  <div class="group relative flex h-full items-center gap-5 rounded-2xl border border-hairline bg-surface p-5 hover:border-hover-edge hover:bg-hover-on-surface has-[a:focus-visible]:border-hover-edge">
    <UIcon v-if="zurueck" name="i-lucide-arrow-left" class="size-5 shrink-0 text-link" aria-hidden="true" />
    <div class="grow self-start">
      <p class="text-lg font-semibold">
        <NuxtLink :to="to" class="link-quiet after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-2">{{ label }}</NuxtLink>
      </p>
      <p v-if="text" class="mt-1 leading-relaxed text-ink-secondary">{{ text }}</p>
    </div>
    <UIcon v-if="!zurueck" name="i-lucide-arrow-right" class="size-5 shrink-0 text-link" aria-hidden="true" />
  </div>
</template>
