<script setup lang="ts">
/**
 * The items of a credit line (`SectionCredits`' slot) with each name linked
 * to where the publisher shows it, where the source names a place
 * (`SourceEntry.href`, 29.11.2026). Same words as `sourceItemsDe`
 * („Ministerialentwürfe und Gesetzesvorschläge (Parlament)"); only the
 * names become links, never the publisher's tag, which names who and not
 * where. Muted, as every link in the line: blue is for taking part.
 */
import { sourceItemPartsDe, type SourceEntry } from '#shared/utils/provenance'

const props = defineProps<{ sources: readonly SourceEntry[] }>()

const items = computed(() => sourceItemPartsDe(props.sources))
</script>

<template>
  <!-- One line per item, so Vue keeps the spaces around „und" and before the tag. -->
  <span v-for="(item, i) in items" :key="i"><template v-for="(n, j) in item.names" :key="n.what"><template v-if="j > 0"> und </template><ExternalLink v-if="n.href" :href="n.href" class="link-muted">{{ n.what }}</ExternalLink><template v-else>{{ n.what }}</template></template>{{ item.tag }}</span>
</template>
