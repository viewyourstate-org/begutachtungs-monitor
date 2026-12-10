<script setup lang="ts">
/**
 * The link rows under a level page's header (10.12.2026): what else
 * belongs to the level, and „EU-Recht in Österreich", one row each, drawn
 * as the homepage's doors (`DoorRow`) with what stands behind each. The
 * rows and their words are data (`LEVEL_DOORS`, `LEVEL_DOORS_OF` in
 * `~/utils/levelDoors`); each row's status is asked of its list's endpoint
 * (`useDoorAnswer`) and read by the doors' rules (`doorStatus`).
 *
 * Under the header (H1, lede, feeds) and before the list, so the page
 * still opens with its own title. The label is a `p`, not a heading: the
 * page's outline stays its lists'. The first row has the hairline above,
 * as on the homepage; every row the one below.
 *
 * `doors`: which rows, in order. The set is read once, when the component
 * is set up: a page shows the same rows for its life.
 */
import { doorStatus } from '~/utils/doors'
import { LEVEL_DOORS, type LevelDoorId } from '~/utils/levelDoors'

const props = defineProps<{ doors: readonly LevelDoorId[] }>()

const rows = props.doors.map((id) => {
  const door = LEVEL_DOORS[id]
  const { state, answer } = useDoorAnswer(door.source)
  return { door, status: computed(() => doorStatus(door, state.value, answer.value)) }
})
</script>

<template>
  <ul role="list" class="mt-6">
    <DoorRow
      v-for="(row, i) in rows"
      :id="row.door.anchor ?? undefined"
      :key="row.door.id"
      :label="row.door.label"
      :href="row.door.href"
      :status="row.status.value"
      label-tag="p"
      :class="[i === 0 && 'border-t', row.door.anchor && 'scroll-mt-6']"
    />
  </ul>
</template>
