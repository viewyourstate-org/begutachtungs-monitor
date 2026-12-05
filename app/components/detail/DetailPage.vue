<script setup lang="ts" generic="T">
import type { AsyncDataRequestStatus } from '#app'
import type { PageDoor } from '~/utils/pageDoors'
import { doorSections, doorStationsShown } from '~/utils/pageDoors'
import { DETAIL_DOORS } from '~/utils/detailPage'

/**
 * The skeleton of every detail page (05.12.2026): the page of one draft of
 * the Bund, a Land or the EU, a Vorlage, a motion, a law, an Anliegen. It
 * holds the order `docs/decisions/ui.md` gives them („One order, top to
 * bottom"), so a page fills places and cannot reorder or skip them:
 *
 *   the frame (`max-w-3xl`, the loading state, the `<article>`), the back
 *   link, the header (`#header`), the state card (`#state`), the door
 *   cards of the open windows (`doors`), notes on a window that is closed
 *   (`#notes`), then the chapters (default slot), each a `DetailSection`.
 *
 * Until then every page kind wrote this frame itself, and they drifted:
 * two widths, an `<article>` on some, the second door on some, three
 * shapes of it. The maintainer asked that every draft page be treated the
 * same (05.12.2026), after a Land's draft turned out never to have had the
 * door at the end of its Begutachtung.
 *
 * THE DOORS. One card per open window under the state card, the one
 * deliberate break with the stations' order: the page's action must not
 * sink below a long comparison. Each door names the section at whose end
 * it stands once more (`PageDoor.section`); the sections draw that short
 * card themselves. A door's body beyond its data — a Land's address in a
 * sentence, the RIS's divergent Frist — is the slot `door-<id>`.
 *
 * WIDTH. Every detail page is `max-w-3xl`, the reading column (maintainer,
 * 05.12.2026): the EU pages and the Bundesrecht page were `max-w-4xl`
 * until then. The list and overview pages keep their own width.
 *
 * `ready` false: the data arrived but holds no page to draw (an EU record
 * the monitor could not read, an Anliegen whose view is not built); the
 * `#fallback` slot stands under the back link instead. `replaced`: the
 * address names nothing (an unknown EU act); `#replacement` stands in the
 * frame instead of the loading gate.
 */
/* `ready` defaults to true: Vue casts an absent boolean prop to false. */
const props = withDefaults(defineProps<{
  status: AsyncDataRequestStatus
  error: unknown
  data: T | null | undefined
  loadingLabel?: string
  back: { to: string; label: string }
  /** The open windows, in the order of their cards. Only open ones. */
  doors?: PageDoor[] | null
  ready?: boolean
  replaced?: boolean
}>(), { loadingLabel: undefined, doors: null, ready: true, replaced: false })

defineEmits<{ retry: [] }>()

defineSlots<{
  loading?(props: { label?: string }): unknown
  replacement?(): unknown
  fallback?(props: { data: T }): unknown
  header(props: { data: T }): unknown
  /** The state card (`ProcedureCard`); every detail page but a Grundsatzgesetz's has one. */
  state?(props: { data: T }): unknown
  notes?(props: { data: T }): unknown
  default(props: { data: T }): unknown
  [door: `door-${string}`]: (props: { data: T; door: PageDoor }) => unknown
}>()

const doors = computed(() => props.doors ?? [])
provide(DETAIL_DOORS, doors)
const showStation = computed(() => doorStationsShown(doors.value))

/* A door whose section does not render would lose its second card without
   a word; in development the page says so in the console. */
if (import.meta.dev && import.meta.client) {
  onMounted(() => {
    watch(doors, (list) => {
      nextTick(() => {
        for (const id of doorSections(list)) {
          if (!document.getElementById(id)) console.warn(`[DetailPage] door section #${id} does not render: the door's short card is missing`)
        }
      })
    }, { immediate: true })
  })
}
</script>

<template>
  <div class="mx-auto w-full max-w-3xl">
    <slot v-if="replaced" name="replacement" />
    <FetchGate
      v-else
      :status="status"
      :error="error"
      :data="data"
      :loading-label="loadingLabel"
      @retry="$emit('retry')"
    >
      <template v-if="$slots.loading" #loading="{ label }">
        <slot name="loading" :label="label" />
      </template>
      <template #default="{ data: d }">
        <article>
          <BackLink :to="back.to" :label="back.label" />
          <slot v-if="ready === false" name="fallback" :data="d" />
          <template v-else>
            <slot name="header" :data="d" />
            <slot name="state" :data="d" />
            <DoorCard
              v-for="(door, n) in doors"
              :key="door.id"
              :door="door"
              :stacked="n > 0"
              :show-station="showStation"
            >
              <slot :name="`door-${door.id}`" :data="d" :door="door" />
            </DoorCard>
            <slot name="notes" :data="d" />
            <slot :data="d" />
          </template>
        </article>
      </template>
    </FetchGate>
  </div>
</template>
