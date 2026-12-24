<script setup lang="ts">
/**
 * „Was kann ich tun?" (24.12.2026, maintainer): a text to copy for who works
 * with an AI assistant, over the vision's three parts. The assistant asks
 * where one works, or whether one is here privately, and helps to begin.
 *
 * AS EARLY AS THE LEAD ALLOWS: right after it, when a reader knows the idea
 * and not yet the thirty boxes. In the frame, so on all three parts at the
 * same place; whoever is sent the third gets it too. It stood under the
 * checklist first, for the publisher chosen there; now the assistant asks.
 * Without an assistant the way on is the row of parts below.
 *
 * BLUE, as the door on a draft's page is (maintainer, 24.12.2026): it is one
 * of the vision's two places to act, and as a white sheet it looked like the
 * content around it. Its buttons stand where that door has them, in a row
 * under the words (maintainer, the same day): copying the text and reading it
 * first are two ways to the same thing, and the button stood alone at the far
 * right. The button floats, so what the toggle opens can stand under both
 * while the toggle stays a plain `details`; where the two do not fit side by
 * side, the toggle takes the next line.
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
import { ACT_CARD_CLASS } from '~/utils/deadlines'
import { VISION_ASSISTENT_DE as DE, visionAssistentAbsaetze, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const absaetze = visionAssistentAbsaetze(email)
const text = visionAssistentText(siteUrl, email)
// The page's own path: a copy may run under one, and a preview is not the address written out.
const router = useRouter()
</script>

<template>
  <section aria-labelledby="assistent-heading" class="rounded-xl border px-5 py-4" :class="ACT_CARD_CLASS">
    <h2 id="assistent-heading" class="card-heading">{{ DE.heading }}</h2>
    <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ DE.lead }}</p>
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
  </section>
</template>
