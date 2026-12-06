<script setup lang="ts">
/**
 * The door's button: the one that leaves for a form or a document in a new
 * window — Parliament's Stellungnahme form, a Begleitschreiben — with the ↗
 * and the screen reader's warning that a window opens. `FilingButton` until
 * 04.10.2026; the RIS page's door opens a document, not a filing.
 *
 * Drawn only by a door (`DoorActions` in `DoorCard`), never placed by a
 * page: the card under the state card and its short card at the end of the
 * section where the decision is made (`DetailSection`) carry the same
 * buttons, so the door and its repetition cannot drift apart
 * (`docs/decisions/ui.md`, „The door stands twice"). Until 05.12.2026 a
 * page placed the second door itself, as bare buttons, and one page kind
 * forgot it.
 *
 * Solid, always (03.10.2026; outline for its first hours, and a second
 * window's buttons as outlines in the first window's row until 20.11.2026):
 * weight is judged per screen, not per page, and each open window has its
 * own card (`DoorCard`, „One door card per open window").
 *
 * An `href` that `isSafeLinkHref` refuses renders no button at all — the
 * same as a missing one, which every caller already hides behind a `v-if`.
 * `UButton` is no guard of its own here: with `target="_blank"` Nuxt UI's
 * `ULink` skips `NuxtLink` and binds `to` raw onto the `<a>`, so Nuxt's
 * own `javascript:` filter never sees it.
 */
import { isSafeLinkHref } from '#shared/utils/safeExternalUrl'

const props = defineProps<{ href: string }>()

const safe = computed(() => isSafeLinkHref(props.href))
</script>

<template>
  <UButton
    v-if="safe"
    :to="href"
    target="_blank"
    rel="noopener"
    color="primary"
    variant="solid"
    class="min-h-target"
  >
    <slot /><span aria-hidden="true">&nbsp;↗</span><span class="sr-only"> (neues Fenster)</span>
  </UButton>
</template>
