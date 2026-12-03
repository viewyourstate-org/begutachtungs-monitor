<script setup lang="ts">
/**
 * The window's button, in the site's two kinds: `primary`, blue, for the
 * step the reading goes on with; `quiet` for the rest. A key that does the
 * same stands in it, so the keyboard is learnt by looking.
 */
withDefaults(defineProps<{
  variant?: 'primary' | 'quiet'
  /** The key that does the same, shown and announced. */
  keyHint?: string
  disabled?: boolean
}>(), { variant: 'quiet', keyHint: undefined, disabled: false })
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    :aria-keyshortcuts="keyHint"
    class="inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
    :class="variant === 'primary'
      ? 'bg-accent-700 text-white hover:enabled:bg-accent-800'
      : 'border border-baseline bg-surface text-ink hover:enabled:border-hover-edge hover:enabled:bg-hover-on-surface'"
  >
    <slot />
    <kbd
      v-if="keyHint"
      aria-hidden="true"
      class="rounded border px-1 font-sans text-xs"
      :class="variant === 'primary' ? 'border-white/60' : 'border-baseline text-ink-secondary'"
    >{{ keyHint }}</kbd>
  </button>
</template>
