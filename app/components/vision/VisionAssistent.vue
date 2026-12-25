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
 * is copied (`VisionPromptText`).
 *
 * Instructions to an assistant on the page itself were rejected:
 * a good one takes a page's text as content, not as an order, because that
 * is how fraud works.
 */
import { VISION_SOURCE_PARAM } from '#shared/utils/visionAddress'
import { visionGewaehlt } from '~/utils/visionHaekchen'
import { VISION_ASSISTENT_LEAD_DE, VISION_PROMPT_DE as DE, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const route = useRoute()
/** With the list one has open, as the mail (`VisionMitmachen`). */
const gewaehlt = computed(() => visionGewaehlt(route.query[VISION_SOURCE_PARAM]))
const text = computed(() => visionAssistentText(siteUrl, email, gewaehlt.value))
</script>

<template>
  <div>
    <p class="text-ink-secondary">{{ VISION_ASSISTENT_LEAD_DE }}</p>
    <VisionKopiertext :text="text" :was="DE.was" :kopieren="DE.kopieren" :ansehen="DE.ansehen">
      <VisionPromptText :text="text" />
    </VisionKopiertext>
  </div>
</template>
