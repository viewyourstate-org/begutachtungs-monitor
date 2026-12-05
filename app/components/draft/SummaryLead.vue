<script setup lang="ts">
/**
 * The lead under a draft page's title: the first lines of the source's own
 * summary (`summaryLead`, cut there at whole items), and in the same line a
 * link „mehr" to the whole of it further down (05.12.2026). For a reader
 * who decides from a few lines whether to read on, on the first screen.
 *
 * The source's words and its heading as the label („Ziele:"), never a
 * sentence of ours: the page says nothing about a draft in its own voice.
 * Where the source has no summary, nothing stands here, as nothing stands
 * under „Worum geht es?".
 *
 * Text under the title, not a frame: the state card follows it and must
 * stay the first thing to scan. Tried and rejected the same day (maintainer):
 * the facts frame (`EntwurfFrame`) above the state card, which took that
 * place; its „Ziele" as the frame's first row in „Der Entwurf", where it
 * stood a few lines above the same text under „Worum geht es?" and below
 * the first screen; and the byline, the topics and this lead as one grey
 * frame, which pushed the state card down about 140 px on a phone. A CSS
 * cut at three lines went too: its ellipsis hid a link at the text's end.
 *
 * „mehr" also where the section was shown whole: „Inhalt" stands only
 * further down. Its accessible name says where it leads (WCAG 2.4.4) and
 * starts with the visible word (2.5.3). On a RIS record's page it opens
 * the Vorblatt the goals were read from and reads „mehr im Vorblatt"
 * (05.12.2026, maintainer): the page has no summary section, so the link is
 * where the text names its source, as `/quellen` promises („Bei jedem Text
 * auf einer Entwurfsseite steht, woher er stammt"). On the other pages
 * „mehr" leads to the whole text, which carries its credit.
 */
import type { SummaryLead } from '~/utils/summaryLead'

withDefaults(defineProps<{
  lead: SummaryLead
  /** Where the whole text stands: a section's anchor, or the source document. */
  href: string
  /** The link's visible words: „mehr", or where the link leaves the page the source it opens („mehr im Vorblatt"). */
  linkText?: string
  /** The link's accessible name, opening with the visible words (WCAG 2.5.3). */
  linkName: string
  /** The source document outside the site (a RIS record's Vorblatt): `ExternalLink`, with its ↗. */
  external?: boolean
}>(), { linkText: 'mehr' })
</script>

<template>
  <p class="mt-4 text-base text-ink">
    <!-- Non-breaking spaces: the „…" stays with the last word and „mehr"
         with the „…", so neither stands alone on a line. -->
    <span v-if="lead.label" class="font-semibold">{{ lead.label }}: </span>{{ lead.text }}{{ lead.cut ? '\u00a0…\u00a0' : '\u00a0' }}<ExternalLink v-if="external" :href="href" :aria-label="linkName" class="link-inline whitespace-nowrap">{{ linkText }}</ExternalLink><a v-else :href="href" :aria-label="linkName" class="link-inline whitespace-nowrap">{{ linkText }}</a>
  </p>
</template>
