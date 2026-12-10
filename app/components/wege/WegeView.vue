<script setup lang="ts">
/**
 * „Wege der Gesetzgebung" (`/wege`): every kind of path a text can take in
 * the EU, the Bund and the Länder, and where a reader can take part, drawn
 * from one object (`WEGE_PAGE`, `app/utils/wege.ts`).
 *
 * ONE PAGE, THE HEADER'S ORDER (10.12.2026). Three groups, EU, Bund,
 * Länder, as the header has them, each a part of the card with an id
 * (`eu`, `bund`, `laender`) that the jump links under the lede lead to.
 * From 16.11.2026 the EU's ways were a page of their own, so that a second
 * country would get one too; no second country is planned, and on one page
 * a directive's „Umsetzung durch Bund oder Land" leads down to the Bund's
 * group instead of away. Each procedure keeps a table of its own with its
 * own stations (`WegMatrix`): the levels cannot share columns.
 *
 * SEVERAL MATRICES, ONE CARD (16.11.2026). They stand in the lists' white
 * card (`ListBox`): a tool the reader operates, with the page's one legend
 * in its head, above the first matrix, and each matrix's group as a bar
 * inside it. A level's word is the bar of its first matrix („EU", „Bund",
 * „Länder"); the list „Nicht im Monitor" is a bar at the same rank (h2
 * where the card shows rails).
 *
 * THE JUMP LINKS are plain anchors, not router links: the browser keeps
 * `?weg=` and lands the group with its scroll margin.
 *
 * „Nicht im Monitor": the instruments the monitor does not follow, without
 * stations, in the groups' order — name, level, what one can do, the duty
 * to respond where the law states one, the official page where a memo
 * names one, and why the monitor does not follow it, in the words the
 * national matrix uses for its rows.
 *
 * `?weg=<id>` marks one row in ink (selection is ink) with `aria-current`,
 * for the object pages that link here with their path. An unknown id marks
 * nothing (`wegSelected`).
 *
 * All copy is in `app/utils/wege.ts`.
 */
import { WEG_INSTRUMENT_LEVEL_LABEL, WEGE_COPY, WEGE_PAGE, type WegCell, wegLegend, wegSelected } from '~/utils/wege'
import { WEG_MARK_CLASS, WEG_MARK_GLYPH, WEG_SECTION_BAR } from '~/utils/wegeMarks'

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
      <!-- The second line of a page's head, as on /eu-recht: a short lead-in
           and the link, at the lede's size and colour. -->
      <p v-if="page.explainer" class="mt-2 text-ink-secondary">
        {{ page.explainer.lead }}
        <ExternalLink :href="page.explainer.href" class="link-inline">{{ page.explainer.label }}</ExternalLink>
        {{ page.explainer.detail }}
        <ExternalLink :href="page.explainer.signLanguage.href" class="link-inline">{{ page.explainer.signLanguage.label }}</ExternalLink>.
        {{ page.explainer.note }}
      </p>
      <!-- The three groups, in the header's words and order (10.12.2026):
           the page is some 7,300 px tall on a phone. Plain anchors, so the
           browser keeps `?weg=`. -->
      <nav :aria-label="WEGE_COPY.levelsNav" class="mt-4">
        <ul role="list" class="flex flex-wrap gap-x-6 gap-y-1">
          <li v-for="group in page.groups" :key="group.id">
            <a :href="`#${group.id}`" class="link-inline tap-target">{{ group.label }}</a>
          </li>
        </ul>
      </nav>
    </header>

    <!-- One sheet at every width (`ListBox`, the lists' card): the legend in
         its head, then each group's matrices — a table while the card is wide enough, rails below that —
         and last the list of what the monitor does not follow. -->
    <ListBox class="mt-8">
      <!-- The legend in the card's head, above the first column header: it
           scrolls away with the page, the station names stay. One for the
           whole page, naming the marks it draws (`wegLegend`).
           PAIRS OVER THE TABLE, ONE ENTRY PER LINE OVER THE RAILS
           (07.12.2026, maintainer; one line from 16.11.2026 until five
           entries no longer fitted): the legend switches with the matrices,
           at the same card width — 48rem here is the card's 50rem less the
           row's padding. Over the table each sure mark stands in the first
           column and its „in manchen Fällen" beside it in the second, placed
           by column, so a page without one of a pair shifts nothing. A free
           flex-wrap broke wherever the text ran out, with the second line
           at a different x. -->
      <template #header>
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

      <!-- A group per level, in the header's order (10.12.2026): its
           matrices in a row, the first headed by the level's word. The id
           is the jump links' target, with the page's scroll margin. -->
      <section
        v-for="(group, gi) in page.groups"
        :id="group.id"
        :key="group.id"
        :aria-label="group.label"
        class="scroll-mt-6"
        :class="gi > 0 && 'border-t border-hairline'"
      >
        <WegMatrix
          v-for="(matrix, mi) in group.matrices"
          :key="matrix.id"
          :matrix="matrix"
          :selected="selected"
          :class="mi > 0 && 'border-t border-hairline'"
        />
      </section>

      <!-- Not in the monitor: instruments without stations, a group of the
           card like the matrices' groups, EU first as the groups above. -->
      <section v-if="page.instruments.length" aria-labelledby="wege-nicht-im-monitor" class="border-t border-hairline">
        <h2 id="wege-nicht-im-monitor" :class="WEG_SECTION_BAR">
          {{ WEGE_COPY.instrumentsHeading }}<span class="font-normal text-ink-secondary">: {{ WEGE_COPY.instrumentsLede }}</span>
        </h2>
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
      </section>
    </ListBox>
  </div>
</template>
