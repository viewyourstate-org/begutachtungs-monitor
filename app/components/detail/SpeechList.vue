<script setup lang="ts">
/**
 * The speeches of one debate as a table (08.12.2026, maintainer: the first
 * form, one wrapping line per speech, was hard to scan): a row per speech
 * in Parliament's order, the speaker's name linked to their page at
 * Parliament, then Klub (and Land in the Bundesrat), the Wortmeldungsart in
 * Parliament's word, the page of the Stenographisches Protokoll and the
 * video, each in a column of its own, so a reader runs down one column to
 * find who spoke for or against, or where a speech stands in the minutes.
 *
 * A white sheet as every table (`TableFrame`), its head sticking as every
 * table's does (`~/utils/table`). Below a sheet of 36rem the rows stack: the
 * name on its own line, Klub and Wortmeldungsart under it, the links last;
 * the head goes, and the protocol link says „Protokoll" itself. Drawn by
 * `DebateList`, once per debate.
 */
import type { DebateSpeech } from '#shared/types'
import { PARLIAMENT_RECORD_DE, protocolPageDe, speakerAffiliationDe, speakerNameCellDe } from '~/utils/parliamentRecord'
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL } from '~/utils/table'

const props = defineProps<{
  speeches: readonly DebateSpeech[]
}>()

/* „Klub" in the Nationalrat, „Klub, Land" where a speaker of the Bundesrat names one. */
const affiliationHead = computed(() =>
  props.speeches.some((s) => s.land) ? PARLIAMENT_RECORD_DE.headAffiliationLand : PARLIAMENT_RECORD_DE.headAffiliation,
)

const CELL = 'block px-3 @[36rem]:table-cell @[36rem]:py-2 @[36rem]:align-baseline'
</script>

<template>
  <TableFrame class="@container">
    <table :class="TABLE">
      <thead :class="TABLE_HEAD" class="hidden text-left @[36rem]:table-header-group">
        <tr>
          <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium">{{ PARLIAMENT_RECORD_DE.headSpeaker }}</th>
          <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium">{{ affiliationHead }}</th>
          <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium">{{ PARLIAMENT_RECORD_DE.headKind }}</th>
          <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium">{{ PARLIAMENT_RECORD_DE.headProtocol }}</th>
          <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium"><span class="sr-only">{{ PARLIAMENT_RECORD_DE.video }}</span></th>
        </tr>
      </thead>
      <tbody class="text-ink [&>tr+tr>*:first-child]:border-t [&>tr+tr>*:first-child]:border-hairline @[36rem]:[&>tr+tr>*]:border-t @[36rem]:[&>tr+tr>*]:border-hairline">
        <tr v-for="(speech, j) in speeches" :key="j" class="block py-2 @[36rem]:table-row @[36rem]:py-0">
          <th scope="row" :class="CELL" class="pt-0 text-left font-normal @[36rem]:pt-2">
            <ExternalLink v-if="speakerNameCellDe(speech).href" :href="speakerNameCellDe(speech).href!" class="link-quiet">{{ speakerNameCellDe(speech).text }}</ExternalLink>
            <!-- The cell failed the member-page check: said, muted, never a blank row. -->
            <span v-else class="text-ink-muted">{{ speakerNameCellDe(speech).text }}</span>
          </th>
          <td :class="CELL" class="inline-block pr-0 text-ink-secondary @[36rem]:pr-3 @[36rem]:text-ink">{{ speakerAffiliationDe(speech) ?? '' }}</td>
          <td :class="CELL" class="inline-block pl-1 text-ink-secondary @[36rem]:pl-3"><span v-if="speakerAffiliationDe(speech) && speech.kind" aria-hidden="true" class="@[36rem]:hidden">·&nbsp;</span>{{ speech.kind ?? '' }}</td>
          <!-- Stacked, the links make the row's third line: the video stands in
               this cell after the pages, and its own column is drawn from
               36rem only (one of the two is `display: none`, so a screen
               reader meets the link once). -->
          <td :class="CELL" class="whitespace-nowrap">
            <ExternalLink
              v-for="(page, k) in speech.protocol"
              :key="k"
              :href="page.url"
              class="link-quiet tap-target mr-4 @[36rem]:mr-3 @[36rem]:last:mr-0"
            ><span v-if="k === 0 && page.page" class="@[36rem]:hidden">{{ `${PARLIAMENT_RECORD_DE.headProtocol},\u00a0` }}</span>{{ protocolPageDe(page) }}</ExternalLink>
            <ExternalLink v-if="speech.videoUrl" :href="speech.videoUrl" class="link-quiet tap-target @[36rem]:hidden">{{ PARLIAMENT_RECORD_DE.video }}</ExternalLink>
          </td>
          <td :class="CELL" class="hidden @[36rem]:table-cell">
            <ExternalLink v-if="speech.videoUrl" :href="speech.videoUrl" class="link-quiet tap-target">{{ PARLIAMENT_RECORD_DE.video }}</ExternalLink>
          </td>
        </tr>
      </tbody>
    </table>
  </TableFrame>
</template>
