<script setup lang="ts">
/**
 * „Wege der Gesetzgebung" (`/wege`): every kind of path a text can take in
 * the EU, the Bund and the Länder, and where a reader can take part, drawn
 * from one object (`WEGE_PAGE`, `app/utils/wege.ts`).
 *
 * ONE PAGE, THE HEADER'S ORDER (10.12.2026). Three sections, EU, Bund,
 * Länder, as the header has them, each with an id (`eu`, `bund`,
 * `laender`) that other pages link to (`wegeGroupHref`). From 16.11.2026
 * the EU's ways were a page of their own, so that a second country would
 * get one too; no second country is planned, and on one page a directive's
 * „Umsetzung durch Bund oder Land" leads down to the Bund's section
 * instead of away. Each procedure keeps a table of its own with its own
 * stations (`WegMatrix`): the levels cannot share columns.
 *
 * A HEADING PER LEVEL, A BOX PER TABLE (11.12.2026). Each level is a
 * section under its word as an h2 („EU", „Bund", „Länder"), and each table
 * stands in a box of its own (`ListBox`). Where a level holds several
 * tables, each is named by an h3 above its box, in the words of the level's
 * pages („Vorhaben der EU", „Anliegen an das Parlament";
 * `wegeTitlesShown`). Until then one card held all five tables, each
 * opened by a grey bar inside it, a level's word being the bar of its first
 * table: the page was 4,575 px tall at 1,280 px and 8,315 px on a 390 px
 * phone, and a level's word was a bar inside a table. With a heading per
 * level and a box per table the page is scanned by its headings, as the
 * level pages are. The page has no jump links and no contents list of its
 * own: the three levels are the header's words, and the headings carry the
 * page.
 *
 * THE LEGEND heads each level's first box, so it is at hand wherever a
 * reader lands from a link to a level (`/wege#bund`).
 *
 * THE EXPLAINER („So entsteht ein Bundesgesetz: …") is the Bund's table's
 * own (`WegMatrix.explainer`) and stands under its title, above its box, as
 * a block's sentence on the level pages.
 *
 * „Nicht im Monitor": a section after the levels, the instruments the
 * monitor does not follow, without stations, in the levels' order — name,
 * level, what one can do, the duty to respond where the law states one,
 * the official page where a memo names one, and why the monitor does not
 * follow it, in the words the national matrix uses for its rows.
 *
 * `?weg=<id>` marks one row in ink (selection is ink) with `aria-current`,
 * for the object pages that link here with their path. An unknown id marks
 * nothing (`wegSelected`).
 *
 * All copy is in `app/utils/wege.ts`.
 */
import { WEG_INSTRUMENT_LEVEL_LABEL, WEGE_COPY, WEGE_PAGE, type WegCell, wegBlockHeadingLevel, wegeTitlesShown, wegLegend, wegSelected } from '~/utils/wege'
import { WEG_MARK_CLASS, WEG_MARK_GLYPH } from '~/utils/wegeMarks'

const page = WEGE_PAGE
const legend = wegLegend(page)
/* The marks that stand in the legend's second column, beside their sure mark. */
const SOMETIMES = new Set<WegCell>(['teils', 'stellungnahme-teils'])

// The search title is the page's question, the H1 its name (`WegePage.searchTitle`).
usePageSeo({ title: page.searchTitle, description: page.description })

const route = useRoute()
const selected = computed(() => wegSelected(page, route.query.weg))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">
        {{ page.title }}
      </h1>
      <p class="mt-2 text-ink-secondary">
        {{ page.lede }}
      </p>
    </header>

    <!-- A section per level, in the header's order. The id is the address
         other pages link to (`/wege#bund`); the scroll margin lands the
         level's heading, not the window's edge. -->
    <section
      v-for="group in page.groups"
      :id="group.id"
      :key="group.id"
      :aria-labelledby="`wege-${group.id}-heading`"
      class="mt-12 scroll-mt-6"
    >
      <h2 :id="`wege-${group.id}-heading`" class="section-heading">
        {{ group.label }}
      </h2>
      <template v-for="(matrix, mi) in group.matrices" :key="matrix.id">
        <!-- The table's title where the level holds several: the face of a
             sub-section's h3 (`PageSubsection`). -->
        <h3 v-if="wegeTitlesShown(group)" :class="mi === 0 ? 'mt-4' : 'mt-10'" class="text-lg font-semibold text-ink">
          {{ matrix.title }}
        </h3>
        <!-- An official explainer of the table's process, set as a block's
             sentence on the level pages. -->
        <p v-if="matrix.explainer" class="mt-1 text-sm text-ink-secondary">
          {{ matrix.explainer.lead }}
          <ExternalLink :href="matrix.explainer.href" class="link-inline">{{ matrix.explainer.label }}</ExternalLink>
          {{ matrix.explainer.detail }}
          <ExternalLink :href="matrix.explainer.signLanguage.href" class="link-inline">{{ matrix.explainer.signLanguage.label }}</ExternalLink>.
          {{ matrix.explainer.note }}
        </p>
        <ListBox :class="wegeTitlesShown(group) ? 'mt-3' : 'mt-4'">
          <!-- The legend in the head of each level's first box, above the
               first column header: it scrolls away with the page, the
               station names stay. It names the marks the whole page draws
               (`wegLegend`).
               PAIRS OVER THE TABLE, ONE ENTRY PER LINE OVER THE RAILS
               (07.12.2026, maintainer; one line from 16.11.2026 until five
               entries no longer fitted): the legend switches with the
               matrices, at the same box width — 48rem here is the box's
               50rem less the row's padding. Over the table each sure mark
               stands in the first column and its „in manchen Fällen" beside
               it in the second, placed by column, so a page without one of
               a pair shifts nothing. A free flex-wrap broke wherever the
               text ran out, with the second line at a different x. -->
          <template v-if="mi === 0" #header>
            <div class="@container">
              <ul class="grid grid-cols-1 gap-y-2 text-sm text-ink-secondary @[48rem]:grid-cols-[auto_auto] @[48rem]:justify-start @[48rem]:gap-x-10">
                <li v-for="item in legend" :key="item.cell" class="inline-flex items-center gap-2" :class="SOMETIMES.has(item.cell) ? '@[48rem]:col-start-2' : '@[48rem]:col-start-1'">
                  <span class="inline-flex w-4 justify-center" aria-hidden="true">
                    <span :class="WEG_MARK_CLASS[item.cell]">{{ WEG_MARK_GLYPH[item.cell] }}</span>
                  </span>
                  {{ item.label }}
                </li>
              </ul>
            </div>
          </template>
          <WegMatrix :matrix="matrix" :selected="selected" :block-heading="wegBlockHeadingLevel(group)" />
        </ListBox>
      </template>
    </section>

    <!-- Not in the monitor: instruments without stations, a section after
         the levels, EU first as the levels above. -->
    <section v-if="page.instruments.length" aria-labelledby="wege-nicht-im-monitor" class="mt-12">
      <h2 id="wege-nicht-im-monitor" class="section-heading">
        {{ WEGE_COPY.instrumentsHeading }}
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ WEGE_COPY.instrumentsLede }}
      </p>
      <ListBox class="mt-4">
        <ul role="list" class="divide-y divide-hairline text-sm">
          <li v-for="item in page.instruments" :key="item.id" class="px-4 py-3">
            <p class="text-ink">
              <span class="font-medium">{{ item.name }}</span>
              <span class="text-ink-secondary"> ·&nbsp;{{ WEG_INSTRUMENT_LEVEL_LABEL[item.level] }}</span>
            </p>
            <p class="mt-0.5 text-ink-secondary">
              {{ item.act }}<template v-if="item.duty">
                ·&nbsp;{{ item.duty }}
              </template><template v-if="item.source">,
                <ExternalLink :href="item.source.href" class="link-inline">{{ item.source.label }}</ExternalLink>
              </template>
            </p>
            <p class="mt-0.5 text-ink-secondary">
              <span class="font-medium text-ink">{{ WEGE_COPY.notFollowedPrefix }}:</span> {{ item.notFollowed }}
            </p>
          </li>
        </ul>
      </ListBox>
    </section>
  </div>
</template>
