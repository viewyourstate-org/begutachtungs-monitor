<script setup lang="ts">
/**
 * The white sheet a table stands on (29.11.2026, out of `/zahlen` and
 * `GenauigkeitFehler`). Every table, whether its rows lead on or only hold
 * figures (maintainer, 29.11.2026; the same day a table of figures still
 * stood in the grey frame). On the grey frame the row lines fell to 1.14:1
 * and nearly vanished, the muted head text to 7.55:1, and the light grey of
 * the charts to 2.94:1, under the 3:1 of WCAG 1.4.11, so a grey table could
 * not hold a bar; on white they are 1.36, 9.0 and 3.51:1, computed. The
 * grey frame stays for a box of a few facts (`FactList`, `YardstickFrame`,
 * `StatTiles`). A row that leads on says so by its hover ground and its
 * underlined name, not by the ground of the table.
 *
 * STICKY HEADS (28.11.2026, the pattern of `WegMatrix` and `ListBox`): the
 * frame clips its corners with `overflow-clip`, never `hidden` or `auto`:
 * those make it a scroll container, and a head would stick to the frame
 * instead of the window. So a table in it fits its column; one that cannot
 * shows a stacked form below its breakpoint. The table classes that go
 * with it (`border-separate`, cells with their own hairline, the white
 * head) stand in `app/utils/table.ts`.
 */
</script>

<template>
  <div class="overflow-clip rounded-xl border border-hairline bg-surface">
    <slot />
  </div>
</template>
