<script setup lang="ts">
import { doorsIn, doorStationsShown } from '~/utils/pageDoors'
import { DETAIL_DOORS } from '~/utils/detailPage'

/**
 * One chapter of a detail page: a station of its rail, or a step of an
 * Anliegen's (05.12.2026). Every chapter of every detail page is this
 * component, so they share one shell: the `<section>` with its id and the
 * scroll margin a jump needs, the h2 with its `#` link (`SectionHeading`),
 * and the body's rhythm (`space-y-8`, 32 px between blocks). Until then
 * each page and each station component wrote the shell by hand, and the
 * bodies drifted between `mt-4`, `mt-4 space-y-8` and loose margins.
 *
 * Every chapter opens with its facts (`docs/decisions/ui.md`, „One order,
 * top to bottom"); that is the page's to write in the slot.
 *
 * THE DOOR ONCE MORE. At the end of the body stand the short cards of the
 * page's doors that belong to this chapter (`PageDoor.section`, `DoorCard`
 * `compact`), stacked as the cards at the top are: the end of the section
 * where the decision to take part is made. The page cannot forget them;
 * it names the section in the door's data, and the card follows.
 */
const props = defineProps<{
  /** The section's id, the rail's anchor and the `#` link's target. */
  id: string
  heading: string
}>()

/* The section's element, for a chapter that reads its data once a reader
   nears it (`BgblStationSection`, `useNearViewportSection`). */
const el = useTemplateRef<HTMLElement>('el')
defineExpose({ el })

const doors = inject(DETAIL_DOORS, null)
const here = computed(() => (doors ? doorsIn(doors.value, props.id) : []))
const showStation = computed(() => (doors ? doorStationsShown(doors.value) : false))
</script>

<template>
  <section :id="id" ref="el" class="page-section scroll-mt-6" :aria-labelledby="`${id}-heading`">
    <SectionHeading :id="`${id}-heading`" :anchor="id">{{ heading }}</SectionHeading>
    <div class="mt-4 space-y-8">
      <slot />
      <!-- One block, so the body's rhythm sets the first card off the
           credit line above, which belongs to the list, and the stack
           keeps its own closer spacing. -->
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
    </div>
  </section>
</template>
