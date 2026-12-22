<script setup lang="ts">
/**
 * The Parlamentskorrespondenz's articles at one step (08.12.2026): in „Im
 * Parlament" under the label „Parlamentskorrespondenz" in the sub-section of
 * the step they report on, on an Anliegen in the step's row of that name. Few per step
 * (one to three on 92 % of the steps that have any, 08.12.2026), so the list
 * stands open: each article a row, its day in a column of its own as in a
 * dated record (`DatedRecord`), its title beside it as a quotation in „…",
 * linked to the article's section about this item. The title is
 * Parliament's, and can be about another item the same article covers; the
 * heading of the section about this one stands under it where it was read
 * (22.12.2026, „Abschnitt: „…“"), and the section's „Methode" says so. More than `ARTICLES_SHOWN`: the newest, and
 * a link to the item's page at Parliament for the rest.
 *
 * The label is the caller's: an h4 in „Im Parlament", a row's title on an
 * Anliegen (a prop `labelled` drew it here until the section got its
 * sub-sections, 08.12.2026).
 */
import type { CorrespondenceArticle } from '#shared/types'
import { formatDateDe } from '#shared/utils/format'
import { PARLIAMENT_RECORD_DE, articlesViewOf } from '~/utils/parliamentRecord'

const props = defineProps<{
  articles: readonly CorrespondenceArticle[]
  /** The item's page at Parliament, which lists every article. */
  moreHref: string
}>()

const view = computed(() => articlesViewOf(props.articles))
</script>

<!-- No explanation of what the Parlamentskorrespondenz is here (maintainer,
     08.12.2026: a global solution follows); the
     articles stand on the sheet of a dated record (`DatedRows`, 08.12.2026,
     maintainer: explained under the label, in the frame of the Länder's
     steps). -->
<template>
  <div class="space-y-3 text-sm">
    <DatedRows
      :rows="view.shown"
      :iso-of="(a) => a.date ?? null"
      :date-of="(a) => (a.date ? formatDateDe(a.date) : '–')"
      :key-of="(a, i) => `${a.url}-${i}`"
    >
      <template #row="{ row }">
        <ExternalLink :href="row.url" class="link-quiet">„{{ row.title }}“</ExternalLink>
        <span v-if="row.section" class="block text-ink-muted">{{ PARLIAMENT_RECORD_DE.sectionLead }} „{{ row.section }}“</span>
      </template>
    </DatedRows>
    <ExternalLink v-if="view.more" :href="moreHref" class="link-nav tap-target">{{ PARLIAMENT_RECORD_DE.articlesMore(view.more) }}</ExternalLink>
  </div>
</template>
