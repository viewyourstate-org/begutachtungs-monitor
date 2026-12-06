<script setup lang="ts">
import { doorsIn, doorStationsShown } from '~/utils/pageDoors'
import { DETAIL_DOORS, DETAIL_SECTION } from '~/utils/detailPage'

/**
 * The short cards of the chapter it stands in (`DoorCard` `compact`),
 * stacked as the cards at the top are: the doors of the page whose
 * `section` is this chapter, each with the buttons that belong here.
 *
 * `DetailSection` draws it at its end. A chapter whose list stands before
 * further blocks places it right under the list instead (`doorsInline`, the
 * marker in its body; 06.12.2026, maintainer): „Im Parlament" on a motion's
 * page, where the motion's Stellungnahmen stand at the top and the text
 * comparison and the documents follow. There the decision to file is made
 * under the list, not after the documents. Outside an inline chapter the
 * marker draws nothing, so a block used in both kinds of chapter
 * (`ItemOwnBlocks`) can carry it.
 */
const props = defineProps<{
  /** Drawn by the chapter itself, at its end; a marker in the body leaves this out. */
  atEnd?: boolean
  /**
   * Only this door's short card: a chapter with one list per window places
   * each card under its own list (an EU initiative with two proposals,
   * 06.12.2026, maintainer). Every door of the chapter needs its marker then.
   */
  doorId?: string
}>()

const doors = inject(DETAIL_DOORS, null)
const section = inject(DETAIL_SECTION, null)
const shown = computed(() => Boolean(section && (props.atEnd ? !section.inline : section.inline)))
const here = computed(() =>
  doors && section && shown.value
    ? doorsIn(doors.value, section.id).filter((d) => !props.doorId || d.door.id === props.doorId)
    : [])
const showStation = computed(() => (doors ? doorStationsShown(doors.value) : false))
</script>

<template>
  <!-- One block, so the body's rhythm sets the first card off the credit
       line above, which belongs to the list, and the stack keeps its own
       closer spacing. -->
  <div v-if="here.length" data-door-repeat>
    <DoorCard
      v-for="(d, n) in here"
      :key="d.door.id"
      :door="d.door"
      :actions="d.actions"
      compact
      :stacked="n > 0"
      :show-station="showStation"
    />
  </div>
</template>
