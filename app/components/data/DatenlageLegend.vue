<script setup lang="ts">
/**
 * The legend over a sheet of `/datenlage` (`DatenlageMatrix`): the fills
 * and frames this sheet draws (`datenlageSheetLegend`), and under them two
 * folds, what each mark means (`datenlageSheetKey`) and what each step asks.
 * The second fold is also a phone's way to a step: the narrow strip has no
 * step links.
 *
 * The folds' toggles stand side by side, one open at a time, the opened
 * one's text under both at the legend's full width (maintainer,
 * 04.12.2026). Two native `<details>` cannot do that, since a fold's text
 * stands inside its `<details>`; so buttons in the disclosure pattern
 * (`aria-expanded`), in `Disclosure`'s look, and panels shown by state. The
 * price, the one exception to the help rule (`docs/decisions/ui.md`):
 * without JavaScript a fold does not open, and find-in-page does not open
 * a closed one (`hidden="until-found"` would, but Vue renders `hidden` on
 * the server as a plain switch). A link to a fold's anchor (`#angaben`)
 * opens it.
 */
import { DATENLAGE_MATRIX_DE, DATENLAGE_NAMES_DE } from '#shared/utils/datenlage'
import { datenlageSheetKey, datenlageSheetLegend, type DatenlageSheet, type DatenlageSheetStep } from '#shared/utils/datenlageSheet'
import { DATENLAGE_HEAD_SCROLL, datenlageStepLink } from '~/utils/datenlageMatrix'

const props = defineProps<{
  /** The sheet whose marks and steps the legend explains. */
  sheet: DatenlageSheet
}>()

const route = useRoute()
const phases = computed(() => props.sheet.phases)
const stepsByKey = computed(() => new Map(props.sheet.steps.map((s) => [s.key, s])))
const stepOf = (key: string): DatenlageSheetStep => stepsByKey.value.get(key)!

const legend = computed(() => datenlageSheetLegend(props.sheet))
const keyGroups = computed(() => datenlageSheetKey(props.sheet))

type Fold = 'meanings' | 'steps'
const FOLDS: readonly Fold[] = ['meanings', 'steps']
const openFold = ref<Fold | null>(null)
const toggleFold = (fold: Fold) => {
  openFold.value = openFold.value === fold ? null : fold
}
const foldLabel = (fold: Fold) => (fold === 'meanings' ? DATENLAGE_MATRIX_DE.meanings : DATENLAGE_NAMES_DE.stepsFold)
const foldPanelId = (fold: Fold) => `${props.sheet.folds[fold]}-text`
onMounted(() => {
  const fold = FOLDS.find((f) => route.hash === `#${props.sheet.folds[f]}`)
  if (fold) openFold.value = fold
})
</script>

<template>
  <div class="border-b border-hairline px-4 pt-3 pb-0.5">
    <!-- Open, the folds are help text, so they stand behind the help rule (`TermNote`). -->
    <!-- A line for the fill and a line for the frame, each under its lead,
         and the dot alone. From 32rem the leads stand in a column of their
         own and every line's marks start at the same indent, a wrapped
         entry under the first one (maintainer, 04.12.2026: flowing on after
         the lead, a wrapped fill started under „Füllung" and read as a line
         of its own). Below 32rem a lead stands over its marks, and the
         dot's line keeps the air of a new lead, so it does not read as a
         frame. -->
    <div class="grid gap-y-1 text-sm text-ink-secondary @[32rem]:grid-cols-[auto_1fr] @[32rem]:gap-x-4">
      <div v-for="line in legend" :key="line.key" class="contents">
        <span v-if="line.lead" class="font-medium text-ink not-first:mt-1 @[32rem]:col-start-1 @[32rem]:not-first:mt-0">{{ line.lead }}</span>
        <ul role="list" :aria-label="line.lead ?? undefined" :class="[!line.lead && 'mt-1 @[32rem]:mt-0', 'flex list-none flex-wrap items-start gap-x-4 gap-y-1 pl-0 @[32rem]:col-start-2']">
          <li v-for="entry in line.entries" :key="entry.key" class="flex items-start gap-1.5">
            <DatenlageMark :mark="entry.mark" />
            <span>{{ entry.label }}</span>
          </li>
        </ul>
      </div>
    </div>
    <div class="mt-0.5 flex flex-wrap gap-x-6">
      <button
        v-for="fold in FOLDS"
        :id="sheet.folds[fold]"
        :key="fold"
        type="button"
        :aria-expanded="openFold === fold"
        :aria-controls="foldPanelId(fold)"
        :class="[DATENLAGE_HEAD_SCROLL, '-mx-2 flex min-h-target cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm font-medium text-ink-secondary hover:bg-hover']"
        @click="toggleFold(fold)"
      >
        <UIcon
          name="i-lucide-chevron-down"
          class="size-4 shrink-0 text-ink-muted transition-transform"
          :class="openFold === fold && 'rotate-180'"
          aria-hidden="true"
        />
        {{ foldLabel(fold) }}
      </button>
    </div>
    <div
      v-show="openFold === 'meanings'"
      :id="foldPanelId('meanings')"
    >
      <div class="mt-1 mb-3 border-l-4 border-baseline pl-4">
        <!-- Three short lists, not one: the fill and the frame are the
             two answers the page exists for. Each entry with the mark
             the table draws for it; a frame drawn around the dark fill. -->
        <div class="grid gap-x-8 gap-y-5 text-sm @[32rem]:grid-cols-2">
          <div v-for="group in keyGroups" :key="group.key">
            <h3 class="font-semibold text-ink">{{ group.heading }}</h3>
            <dl class="mt-1 space-y-2">
              <div v-for="entry in group.entries" :key="entry.key" class="grid grid-cols-[1.5rem_1fr] gap-x-1.5">
                <dt class="col-span-2 flex gap-1.5 font-medium text-ink">
                  <DatenlageMark :mark="entry.mark" />
                  <span>{{ entry.label }}</span>
                </dt>
                <dd class="col-start-2 text-ink-secondary">{{ entry.meaning }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
    <!-- What each step asks: the short heads in full, and on a phone the
         way to a step. Each name opens its step and brings its column into
         view. -->
    <div
      v-show="openFold === 'steps'"
      :id="foldPanelId('steps')"
    >
      <div class="mt-1 mb-3 grid gap-x-6 gap-y-4 border-l-4 border-baseline pl-4 text-sm @[44rem]:grid-cols-3">
        <div v-for="phase in phases" :key="phase.id">
          <h3 class="font-semibold text-ink">{{ phase.label }}</h3>
          <ul class="mt-0.5 list-none space-y-1 pl-0">
            <li v-for="key in phase.steps" :key="key">
              <NuxtLink
                :to="datenlageStepLink(route.query, stepOf(key).id)"
                replace
                class="-mx-2 flex min-h-target items-center rounded px-2 font-medium text-ink hover:bg-hover"
              >
                {{ stepOf(key).label }}
              </NuxtLink>
              <p class="text-ink-secondary">{{ stepOf(key).question }}</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>
