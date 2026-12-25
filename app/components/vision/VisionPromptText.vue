<script setup lang="ts">
/**
 * A prompt as one reads it before copying it: the request in „Was kann ich
 * tun?" (`VisionAssistent`) and the one at a box of the checklist
 * (`VisionListenDetail`). Each paragraph after its keyword, line breaks as
 * they are copied.
 *
 * The addresses are links in a new window: who checks where the text leads
 * is about to copy it, and one of them can be the page they are on, where a
 * plain link would do nothing. Our own keep the path this copy runs under,
 * since a preview is not the address written out. A mail address is words
 * alone; the place to write from is `VisionMitmachen`.
 */
import { promptParagraphs, type PromptPart } from '~/utils/promptText'

const props = defineProps<{ text: string }>()
const { siteUrl } = useRuntimeConfig().public
const router = useRouter()
const ziel = (href: string) => (href.startsWith(siteUrl) ? router.resolve(href.slice(siteUrl.length) || '/').href : href)
const absaetze = computed(() => promptParagraphs(props.text))
/** An item's second line stands under its words, not under the dash. */
const istPunkt = ([erstes]: PromptPart[]) => typeof erstes === 'string' && erstes.startsWith('- ')
</script>

<template>
  <p v-for="{ label, lines } in absaetze" :key="label">
    <strong class="font-semibold">{{ label }}:</strong><span v-for="(zeile, n) in lines" :key="n" :class="[n && 'block', istPunkt(zeile) && 'pl-3 -indent-3']"><template v-for="(teil, i) in zeile" :key="i"><template v-if="typeof teil === 'string'">{{ teil }}</template><ExternalLink v-else :href="ziel(teil.href)" class="link-inline">{{ teil.href }}</ExternalLink></template></span>
  </p>
</template>
