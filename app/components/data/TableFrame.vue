<script setup lang="ts">
/**
 * The box a table of figures stands in (29.11.2026, out of `/zahlen` and
 * `GenauigkeitFehler`). It picks its ground by the box grammar
 * (`docs/decisions/ui.md`, „A box says what one does with it"), so a table
 * cannot pick the wrong one: rows that lead on (each a link to drafts) are
 * something to operate, white; a table of `facts` to consult is the grey
 * frame.
 *
 * STICKY HEADS (28.11.2026, the pattern of `WegMatrix` and `ListBox`): the
 * frame clips its corners with `overflow-clip`, never `hidden` or `auto`:
 * those make it a scroll container, and a head would stick to the frame
 * instead of the window. So a table in it fits its column; one that cannot
 * shows a stacked form below its breakpoint. The table classes that go
 * with it (`border-separate`, cells with their own hairline) stand in
 * `app/utils/table.ts`.
 */
withDefaults(defineProps<{
  facts?: boolean
}>(), { facts: false })
</script>

<template>
  <div class="overflow-clip rounded-xl border border-hairline" :class="facts ? 'bg-frame' : 'bg-surface'">
    <slot />
  </div>
</template>
