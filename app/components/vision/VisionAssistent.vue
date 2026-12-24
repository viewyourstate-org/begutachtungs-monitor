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
 * COPYING AND READING IT STAND IN A ROW, as the buttons of a door do
 * (maintainer, 24.12.2026): two ways to the same thing. The button floats, so
 * what the toggle opens can stand under both while the toggle stays a plain
 * `details`; where the two do not fit side by side, the toggle takes the next
 * line.
 *
 * Instructions to an assistant on the page itself were rejected:
 * a good one takes a page's text as content, not as an order, because that
 * is how fraud works.
 */
import { VISION_ASSISTENT_DE as DE, visionAssistentAbsaetze, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const absaetze = visionAssistentAbsaetze(email)
const text = visionAssistentText(siteUrl, email)
// The page's own path: a copy may run under one, and a preview is not the address written out.
const router = useRouter()
</script>

<template>
  <div>
    <p class="text-ink-secondary">{{ DE.lead }}</p>
    <div class="mt-3 flow-root">
      <!-- As wide as its first label: „Kopiert" is shorter, and the toggle would jump. -->
      <CopyButton :text="text" :what="DE.was" class="float-left mr-3 min-w-39">{{ DE.kopieren }}</CopyButton>
      <Disclosure tone="secondary">
        <template #summary><span class="whitespace-nowrap">{{ DE.ansehen }}</span></template>
        <!-- The rule of a help text (`TermNote`): what opened, set off from the box's own words. -->
        <div class="clear-left pt-3 pb-1">
          <div class="max-w-3xl space-y-2 border-l-4 border-baseline pl-4 text-sm leading-relaxed text-ink wrap-anywhere">
            <p v-for="{ stichwort, teile } in absaetze" :key="stichwort">
              <strong class="font-semibold">{{ stichwort }}:</strong>{{ ' ' }}<template v-for="(teil, i) in teile" :key="i"><template v-if="typeof teil === 'string'">{{ teil }}</template><ExternalLink v-else :href="router.resolve(teil.pfad).href" class="link-inline">{{ siteUrl }}{{ teil.pfad }}</ExternalLink></template>
            </p>
          </div>
        </div>
      </Disclosure>
    </div>
  </div>
</template>
