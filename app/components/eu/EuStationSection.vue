<script setup lang="ts">
/**
 * The section of one station of an EU act's rail (15.11.2026), in the
 * grammar of a draft page's station sections (`LandStationSections`,
 * `ParliamentStationSection`), so the two kinds of page read as one site:
 *
 *   1. the heading, word for word the station's name in the rail;
 *   2. a frame of facts to consult (`FactList`): a name, the fact under
 *      it, the way to the record at its source inside the fact, „Zitieren"
 *      beside a citation;
 *   3. what limits the reading, as short paragraphs under the frame;
 *   4. the credit line under the frame;
 *   5. „Wer Rückmeldung gegeben hat": an open block per feedback window
 *      the frame shows (`EuFeedbackBlock`, step 4), read when it nears
 *      the viewport; then the default slot: what the section holds
 *      beyond its facts — the drafts of „Umsetzung";
 *   6. the dated record, folded (`DatedRecord`, the frame „Alle Schritte im
 *      Landtag" stands in too): the steps of the procedure, or under
 *      „Umsetzung" the measures the Member State notified;
 *   7. the page's doors once more, the short door cards of the windows
 *      this section holds — drawn by the shell (`DetailSection`) from the
 *      page's `PageDoor`s, under who has given feedback, where the decision
 *      to act is made, as a draft's second door stands under its
 *      Stellungnahmen.
 *
 * ONE BLOCK PER PROPOSAL (maintainer, 06.12.2026). Where the Commission's
 * station of an initiative holds two or more proposals, 2.–5. stand once
 * per proposal, each a sub-section named by its COM number
 * (`EuRailSection.groups`, `sectionPartsOf`), and each proposal's short
 * door card right under its own list (`doorsInline`, `<SectionDoors
 * door-id>`): two lists under one heading could not be told apart. Which
 * card goes under which list is the view's (`EuSectionGroup.doorIds`).
 *
 * The shell — the `<section>` with its id, the h2 with its `#` link, the
 * body's rhythm — is every detail page's chapter (`DetailSection`).
 *
 * Every word comes from the page's view (`euRailView` and its siblings);
 * this component holds none. A later step of the EU cycle fills these
 * places and adds no layout of its own.
 */
import { sectionPartsOf, type EuRailSection } from '~/utils/euRail'
// Imported, not auto-imported: a helper used only in the template is not in scope at runtime (CLAUDE.md, „Gotchas").
import { feedbackBlocksOf } from '~/utils/euFeedback'
// A block with a heading is a sub-section; the section's own block is a plain wrapper (`<component :is>`).
import PageSubsection from '~/components/ui/PageSubsection.vue'

const props = defineProps<{
  section: EuRailSection
  /** What „Zitieren" copies beside the act's citation. */
  citation?: string
}>()

const parts = computed(() => sectionPartsOf(props.section))
</script>

<template>
  <DetailSection :id="section.elementId" :heading="section.heading" :doors-inline="!!section.groups?.length">
    <!-- One block, or one per proposal under its own h3; each spaces its children as the section's body does. -->
    <component :is="part.heading ? PageSubsection : 'div'" v-for="part in parts" :key="part.key" v-bind="part.heading ? { heading: part.heading } : {}">
      <div class="space-y-8">
        <div v-if="part.facts.length">
          <FactList :facts="part.facts.map((f) => ({ key: f.key, title: f.title ?? undefined }))">
            <template v-for="f in part.facts" :key="f.key" #[`value-${f.key}`]>
              <!-- Flex row like every line with „Zitieren" (`CiteButton`). -->
              <!-- A gap row: the sentence under the title of what is missing, its lead word set apart (`GapNote`, 12.12.2026). -->
              <GapNote v-if="f.gap" :text="f.parts.filter((x) => typeof x === 'string').join(' ')" />
              <p v-else class="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  <template v-for="(item, i) in f.parts" :key="i">
                    <template v-if="i > 0">, </template>
                    <template v-if="typeof item === 'string'">{{ item }}</template>
                    <!-- A page of this site: the proposal's page, an act's page. -->
                    <NuxtLink v-else-if="item.internal" :to="item.href" class="link-inline">{{ item.label }}</NuxtLink>
                    <ExternalLink v-else :href="item.href" class="link-inline">{{ item.label }}</ExternalLink>
                  </template>
                </span>
                <CiteButton v-if="f.cite && citation" :text="citation" subject="Den Rechtsakt" />
              </p>
            </template>
            <!-- What qualifies a row, under it (12.12.2026: paragraphs under the frame until then). -->
            <template v-for="f in part.facts.filter((x) => x.notes?.length)" :key="`notes-${f.key}`" #[`after-${f.key}`]>
              <GapNote v-for="note in f.notes" :key="note" :text="note" class="mt-1 text-ink-secondary" />
            </template>
          </FactList>
          <SectionCredits v-if="part.credits.length" :sources="[]" :marked="false">
            <span v-for="item in part.credits" :key="item">{{ item }}</span>
          </SectionCredits>
        </div>
        <!-- One block per window, each a sub-section of the section's body; below a proposal's h3, a label. -->
        <EuFeedbackBlock v-for="block in feedbackBlocksOf(part.facts)" :key="block.key" :block="block" :nested="!!part.heading" />
        <!-- The short card of the window this block's list reads, right under it (inline doors only). -->
        <SectionDoors v-for="id in part.doorIds" :key="id" :door-id="id" />
      </div>
    </component>
    <slot />
    <DatedRecord
      v-if="section.record"
      :heading="section.record.heading"
      :rows="section.record.rows"
      :iso-of="(row) => row.iso"
      :date-of="(row) => row.date"
      :key-of="(row, i) => `${i}|${row.iso}|${row.label}`"
      :note="section.record.note"
    >
      <template #row="{ row }">
        <ExternalLink v-if="row.href" :href="row.href" class="link-inline">{{ row.label }}</ExternalLink>
        <template v-else>{{ row.label }}</template>
        <span v-if="row.detail" class="mt-0.5 block text-ink-muted">{{ row.detail }}</span>
      </template>
    </DatedRecord>
  </DetailSection>
</template>
