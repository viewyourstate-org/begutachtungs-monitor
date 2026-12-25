<script setup lang="ts">
/**
 * A primary button that copies one string — the e-mail address a Land
 * takes Stellungnahmen at (22.10.2026). The act on those pages: where
 * Oberösterreich offers a form, Salzburg and Wien offer an address, and
 * „Stellungnahme einbringen" there means „take the address with you".
 * Beside the address's own `mailto:` link, not instead of it: the link
 * opens whatever program the browser thinks is the mail client, which for
 * many readers at a desk is none or the wrong one; the address in the
 * clipboard goes wherever they write.
 *
 * Same mechanics as „Zitieren" (`useClipboardCopy`); blue because it is
 * the page's action (one hue, one meaning), at the height of `DoorButton`
 * beside the calendar button.
 *
 * `quiet` beside an address for writing to the monitor (24.12.2026,
 * `VisionMitmachen`): a solid blue button is a door into lawmaking, and a note
 * to us is none (`SiteFeedbackButton`). It takes the look of „Zitieren"
 * (`CiteButton`), its overhang out of the flow included, and since its word
 * is „Kopieren" alone, its name says what is copied. Where several stand on
 * one page, `name` says which one it is.
 *
 * A text of several lines is no tooltip (`repeatable`): the pointer resting on
 * the button would cover the page with it, and it would stand in the page's
 * code once more.
 */
import { repeatable } from '~/utils/copyText'

const props = defineProps<{
  text: string
  /** What is copied, for the status region: „E-Mail-Adresse". */
  what: string
  /** The look of „Zitieren" instead of the blue button. */
  quiet?: boolean
  /** The button's own name, where its words alone would be the same as another's. Begins with them. */
  name?: string
}>()

const { copied, announcement, copy } = useClipboardCopy(() => props.text, {
  prompt: `${props.what} zum Kopieren:`,
  done: `${props.what} kopiert`,
})
</script>

<template>
  <span class="inline-flex" :class="quiet && '-my-1'">
    <UButton
      :size="quiet ? 'xs' : 'md'"
      :color="quiet ? 'neutral' : 'primary'"
      :variant="quiet ? 'ghost' : 'solid'"
      :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
      :class="!quiet && 'min-h-target'"
      :aria-label="name ?? (quiet ? `${what} kopieren` : undefined)"
      :title="repeatable(text)"
      @click="copy"
    >
      <!-- Both words in one place, so the button keeps its width and what stands beside it stays put. -->
      <span class="inline-grid justify-items-start *:[grid-area:1/1]">
        <span :class="copied && 'invisible'"><slot /></span>
        <span v-if="copied">Kopiert</span>
      </span>
    </UButton>
    <span class="sr-only" role="status">{{ announcement }}</span>
  </span>
</template>
