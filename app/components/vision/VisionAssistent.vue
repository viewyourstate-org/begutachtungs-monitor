<script setup lang="ts">
/**
 * A text to copy for who works with an AI assistant (24.12.2026,
 * maintainer), one of the answers in „Was kann ich tun?"
 * (`VisionMitmachen`). The assistant asks where one works, or whether one is
 * here privately, and helps to begin.
 *
 * It stood in a box of its own under every part's lead for some hours: there
 * it asked what one can do before the page had said what it is about, and a
 * private person took it for the page's only answer.
 *
 * It is the person's own request, in their words, and can be read before it
 * is copied, and the addresses in it opened: in a new window, because who
 * checks where the text leads is about to copy it, and because one of them
 * can be the page they are on, where a plain link would do nothing. The mail
 * address is words alone; the place to write from is `VisionMitmachen`.
 *
 * Instructions to an assistant on the page itself were rejected:
 * a good one takes a page's text as content, not as an order, because that
 * is how fraud works.
 */
import { VISION_SOURCE_PARAM } from '#shared/utils/visionAddress'
import { visionGewaehlt } from '~/utils/visionHaekchen'
import { VISION_ASSISTENT_DE as DE, visionAssistentAbsaetze, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const route = useRoute()
/** With the list one has open, as the mail (`VisionMitmachen`). */
const gewaehlt = computed(() => visionGewaehlt(route.query[VISION_SOURCE_PARAM]))
const absaetze = computed(() => visionAssistentAbsaetze(email, gewaehlt.value))
const text = computed(() => visionAssistentText(siteUrl, email, gewaehlt.value))
// The page's own path: a copy may run under one, and a preview is not the address written out.
const router = useRouter()
</script>

<template>
  <div>
    <p class="text-ink-secondary">{{ DE.lead }}</p>
    <VisionKopiertext :text="text" :was="DE.was" :kopieren="DE.kopieren" :ansehen="DE.ansehen">
      <p v-for="{ stichwort, teile } in absaetze" :key="stichwort">
        <strong class="font-semibold">{{ stichwort }}:</strong>{{ ' ' }}<template v-for="(teil, i) in teile" :key="i"><template v-if="typeof teil === 'string'">{{ teil }}</template><ExternalLink v-else :href="router.resolve(teil.pfad).href" class="link-inline">{{ siteUrl }}{{ teil.pfad }}</ExternalLink></template>
      </p>
    </VisionKopiertext>
  </div>
</template>
