<script setup lang="ts">
import { doorsIn } from '~/utils/pageDoors'
import { DETAIL_DOORS, DETAIL_SECTION } from '~/utils/detailPage'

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
 * it names the section in the door's data, and the card follows
 * (`SectionDoors`). A chapter whose list stands before further blocks puts
 * them right under the list instead (`doorsInline`, with `<SectionDoors />`
 * there): „Im Parlament" on a motion's page (06.12.2026, maintainer).
 */
const props = defineProps<{
  /** The section's id, the rail's anchor and the `#` link's target. */
  id: string
  heading: string
  /** The short cards stand where the body places `<SectionDoors />`, not at its end. */
  doorsInline?: boolean
}>()

/* The section's element, for a chapter that reads its data once a reader
   nears it (`BgblStationSection`, `useNearViewportSection`). */
const el = useTemplateRef<HTMLElement>('el')
defineExpose({ el })

/* Getters, so a chapter whose id or placement follows its data (an EU
   section that gains a second proposal on a refresh) is read anew. */
provide(DETAIL_SECTION, {
  get id() { return props.id },
  get inline() { return props.doorsInline },
})

/* An inline chapter whose body forgot the marker would lose its short card
   without a word; in development it says so in the console. */
if (import.meta.dev && import.meta.client && props.doorsInline) {
  const doors = inject(DETAIL_DOORS, null)
  onMounted(() => nextTick(() => {
    // Each door with a short card here needs its card in the body.
    const drawn = el.value?.querySelectorAll('[data-door-repeat] [data-door]').length ?? 0
    const owed = doors ? doorsIn(doors.value, props.id).length : 0
    if (drawn < owed) console.warn(`[DetailSection] #${props.id} places its doors inline, but its body draws ${drawn} of ${owed} short cards (<SectionDoors />)`)
  }))
}
</script>

<template>
  <section :id="id" ref="el" class="page-section scroll-mt-6" :aria-labelledby="`${id}-heading`">
    <SectionHeading :id="`${id}-heading`" :anchor="id">{{ heading }}</SectionHeading>
    <div class="mt-4 space-y-8">
      <slot />
      <SectionDoors at-end />
    </div>
  </section>
</template>
