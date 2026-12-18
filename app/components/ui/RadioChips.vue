<script setup lang="ts" generic="T extends string">
/**
 * Exactly one of a few values, drawn as chips (18.12.2026, the kind of
 * „Ministerien" or „Klubs" on the Bund's list, `ByKindChoice`). The
 * grammar of the Land choice's chips (`ChipLinks`): an outline, and the
 * chosen value the ink ring on the tinted ground, without a box, as one
 * value is chosen and not several. Ink, not blue: selection is ink.
 *
 * A real single choice: a `radiogroup` with its name (not shown), each chip
 * a `radio` with `aria-checked`, one tab stop (the chosen chip), and the
 * arrow keys move the choice, as native radios do.
 */
const props = defineProps<{
  /** The group's name for a screen reader; not shown. */
  label: string
  options: readonly { value: T; label: string }[]
  modelValue: T
}>()

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

const chips = ref<{ $el: HTMLElement }[]>([])

function choose(value: T): void {
  if (value !== props.modelValue) emit('update:modelValue', value)
}

/* Arrow keys move the choice and the focus, wrapping, as native radios do. */
function onKey(e: KeyboardEvent, i: number): void {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const next = (i + step + props.options.length) % props.options.length
  choose(props.options[next]!.value)
  nextTick(() => chips.value[next]?.$el?.focus())
}
</script>

<template>
  <div role="radiogroup" :aria-label="label" class="flex flex-wrap gap-2">
    <UButton
      v-for="(o, i) in options"
      :key="o.value"
      ref="chips"
      role="radio"
      color="neutral"
      :variant="o.value === modelValue ? 'subtle' : 'outline'"
      :aria-checked="o.value === modelValue"
      :tabindex="o.value === modelValue ? 0 : -1"
      class="min-h-target shrink-0"
      :class="o.value === modelValue && 'ring-ink'"
      @click="choose(o.value)"
      @keydown="onKey($event, i)"
    >
      {{ o.label }}
    </UButton>
  </div>
</template>
