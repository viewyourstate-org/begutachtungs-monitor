<script setup lang="ts">
/**
 * An opened step of a `/datenlage` sheet (`?schritt=<id>`): a row of the
 * sheet under its head, above the first bar, rendered for every step and
 * hidden but for the open one, so the head's `aria-controls` always names
 * it. It says what the step asks, every source's words for it grouped by
 * mark, each with its counted figure (`DatenlageFigureNote`), a figure of
 * several rows together as a line of its own, whether the monitor keeps
 * what a source takes offline here (`keptByMonitor`), what the monitor
 * would need (`needed`), the chapters of `/genauigkeit` that measure it,
 * and folded last what the text comparison would need (`needs`).
 * `docs/decisions/ui.md`, „A grid of states is a matrix of marks".
 */
import { DATENLAGE_BEDARF_DE, DATENLAGE_MATRIX_DE } from '#shared/utils/datenlage'
import { DATENLAGE_STEP_PARAM } from '#shared/utils/datenlageAddress'
import { datenlageCellRest } from '#shared/utils/datenlageCell'
import { datenlageBedarfIntro } from '#shared/utils/datenlageFigures'
import { datenlageTextParts } from '#shared/utils/datenlageLinks'
import {
  datenlageMeasuredId,
  datenlagePanelId,
  datenlageSheetByMark,
  datenlageSheetJointFiguresAt,
  datenlageSheetRowFiguresAt,
  type DatenlageSheet,
  type DatenlageSheetFigure,
  type DatenlageSheetStep,
} from '#shared/utils/datenlageSheet'
import { DATENLAGE_FOCUS_SCROLL, DATENLAGE_ROW_SCROLL, datenlageToggleTo } from '~/utils/datenlageMatrix'

const props = defineProps<{
  sheet: DatenlageSheet
  step: DatenlageSheetStep
  /** Whether `?schritt=` names this step. */
  open: boolean
  /** The sheet's columns and the names' column: the panel's cell spans them all. */
  span: number
}>()

const route = useRoute()

/** The step's joint figures, one line per name. */
const jointLines = computed(() => {
  const lines = new Map<string, DatenlageSheetFigure[]>()
  for (const f of datenlageSheetJointFiguresAt(props.sheet, props.step.key)) lines.set(f.joint!, [...(lines.get(f.joint!) ?? []), f])
  return [...lines].map(([name, figures]) => ({ name, figures }))
})

/**
 * Whether the monitor keeps what disappears, cut around its link where it
 * has one (05.12.2026, „Archiv" links `/datenschutz#hosting`); a plain
 * sentence is all `before`.
 */
const keptByMonitor = computed(() => (props.step.keptByMonitor ? datenlageTextParts(props.step.keptByMonitor) : null))

/** The intro of „Was der Textvergleich bräuchte", the same in every step that has a need. */
const bedarfIntro = datenlageBedarfIntro()
</script>

<template>
  <tr
    :id="datenlagePanelId(step.id)"
    :hidden="!open"
    :data-deep-link="open || undefined"
    :class="[DATENLAGE_ROW_SCROLL, 'block @[44rem]:table-row']"
  >
    <td :colspan="span" :class="[DATENLAGE_FOCUS_SCROLL, 'block border-b border-hairline px-4 pt-2 pb-4 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell @[44rem]:pt-3']">
      <template v-if="open">
        <!-- Below 44rem the strip has no step head: the step's name
             stands here, and closes it as the head does. -->
        <NuxtLink
          :to="datenlageToggleTo(route.query, DATENLAGE_STEP_PARAM, step.id, true)"
          replace
          aria-expanded="true"
          :aria-controls="datenlagePanelId(step.id)"
          class="-mx-2 mb-1 flex min-h-target w-fit items-center gap-2 rounded px-2 font-semibold text-ink hover:bg-hover @[44rem]:hidden"
        >
          <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 rotate-180 text-ink-muted" aria-hidden="true" />
          <span>{{ step.label }}</span>
        </NuxtLink>
        <p>{{ step.question }}</p>
        <dl class="mt-3 space-y-3">
          <div v-for="group in datenlageSheetByMark(sheet, step.key)" :key="group.mark">
            <dt class="flex items-start gap-1.5 font-medium text-ink">
              <DatenlageMark :mark="group.mark" />
              <span>{{ group.label }}</span>
            </dt>
            <dd>
              <ul class="mt-1 list-none space-y-1 pl-0">
                <li v-for="entry in group.entries" :key="entry.row.key">
                  <span class="text-ink">{{ entry.row.name }}</span>{{ datenlageCellRest(entry.cell) }}
                  <DatenlageFigureNote :figures="datenlageSheetRowFiguresAt(sheet, entry.row.key, step.key)" />
                </li>
              </ul>
            </dd>
          </div>
        </dl>
        <!-- A figure of several rows together (the Länder's): no
             row's entry, a line of its own under the groups. -->
        <div v-for="line in jointLines" :key="line.name" class="mt-3">
          <span class="text-ink">{{ line.name }}</span>
          <DatenlageFigureNote :figures="line.figures" />
        </div>
        <p v-if="keptByMonitor" class="mt-3">
          {{ keptByMonitor.before }}<NuxtLink v-if="keptByMonitor.link" :to="keptByMonitor.link.href" class="link-inline">{{ keptByMonitor.link.label }}</NuxtLink>{{ keptByMonitor.after }}
        </p>
        <p v-if="step.needed" class="mt-3">
          <span class="font-medium text-ink">{{ DATENLAGE_MATRIX_DE.needed }}:</span> {{ step.needed }}
        </p>
        <!-- The chapters of `/genauigkeit` that measure the monitor's own
             reading of this step, as a list under the page's title, each a
             quiet link like the links at the end of an opened source. -->
        <div v-if="step.measured" class="mt-3">
          <p :id="datenlageMeasuredId(step.id)" class="font-medium text-ink">{{ step.measured.title }}</p>
          <ul :aria-labelledby="datenlageMeasuredId(step.id)" class="list-none pl-0">
            <li v-for="link in step.measured.chapters" :key="link.href">
              <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </div>
        <!-- What the text comparison would need for this step. Folded under
             its heading: open, it made the step's panel a third longer and
             pushed the rows a screen and a half down. It is content, not
             help, so it stands behind no help rule. -->
        <Disclosure v-if="step.needs?.length" class="mt-2">
          <template #summary>{{ DATENLAGE_BEDARF_DE.heading }}</template>
          <p class="mt-1">
            {{ bedarfIntro.before }}<NuxtLink :to="bedarfIntro.link.href" class="link-inline">{{ bedarfIntro.link.label }}</NuxtLink>{{ bedarfIntro.after }}
          </p>
          <dl class="mt-2 space-y-3">
            <div v-for="group in step.needs" :key="group.from">
              <dt class="font-medium text-ink">{{ group.from }}</dt>
              <dd>
                <ul class="mt-1 list-none space-y-2 pl-0">
                  <li v-for="need in group.needs" :key="need.what">
                    <span class="block text-ink">{{ need.what }}</span>
                    <span class="block">{{ need.today }}</span>
                  </li>
                </ul>
              </dd>
            </div>
          </dl>
        </Disclosure>
      </template>
    </td>
  </tr>
</template>
