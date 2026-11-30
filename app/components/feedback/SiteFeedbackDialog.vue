<script setup lang="ts">
/**
 * The dialog „Feedback zum Monitor" opens in (30.11.2026), from the button
 * at the foot of every page or from „Fehler melden" in a credit line.
 *
 * THE BROWSER'S OWN <dialog>, with `showModal()`: it makes the page behind
 * inert, keeps the focus inside, closes on Esc and puts the focus back.
 * No focus-trap library and no Nuxt UI modal, which would bring a second
 * way to do what the element does. The focus is also put back by hand on
 * close: Safari does not focus a button on click, so the browser's own
 * return would land on the page, not on „Fehler melden".
 *
 * THE FOCUS GOES TO THE HEADING, not to the field: the notice under it has
 * to be read first, and on a phone a focused field brings up the keyboard
 * over it.
 *
 * Below `sm` a sheet across the bottom of the screen, from `sm` a centred
 * box; never taller than the screen, its content scrolls inside. A click on
 * the backdrop closes it, which is harmless: the text stays (`draft`).
 * No animation.
 */
import { SITE_FEEDBACK_DE } from '~/utils/siteFeedback'

const feedback = useSiteFeedback()
const COPY = SITE_FEEDBACK_DE
const headingId = useId()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const heading = useTemplateRef<HTMLElement>('heading')
let opener: HTMLElement | null = null

watch(() => feedback?.isOpen.value, (open) => {
  const el = dialog.value
  if (!el) return
  if (open && !el.open) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    el.showModal()
    // The form mounts with the open state; the heading is there already.
    heading.value?.focus()
  } else if (!open && el.open) {
    el.close()
  }
})

/** Esc, „Schließen" and the backdrop all end here. */
function onClose() {
  feedback?.close()
  if (opener?.isConnected) opener.focus()
  opener = null
}

/* The backdrop is the <dialog> element itself, outside its inner box.
   Pressed AND released there: a text selection dragged out of the field
   must not close it. */
let pressedOnBackdrop = false
function onPointerDown(event: PointerEvent) {
  pressedOnBackdrop = event.target === dialog.value
}
function onClick(event: MouseEvent) {
  if (pressedOnBackdrop && event.target === dialog.value) dialog.value?.close()
  pressedOnBackdrop = false
}
</script>

<template>
  <!-- Rendered closed on the server: a closed <dialog> shows nothing. -->
  <dialog
    v-if="feedback?.enabled"
    ref="dialog"
    :aria-labelledby="headingId"
    class="m-0 mt-auto max-h-dvh w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl border border-b-0 border-hairline bg-surface p-0 text-ink backdrop:bg-ink/40 sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:max-w-lg sm:rounded-xl sm:border-b print:hidden"
    @close="onClose"
    @pointerdown="onPointerDown"
    @click="onClick"
  >
    <div class="px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 :id="headingId" ref="heading" tabindex="-1" class="card-heading mt-1.5 rounded text-lg">
          {{ COPY.name }}
        </h2>
        <UButton color="neutral" variant="ghost" class="-mr-2 shrink-0" @click="dialog?.close()">
          {{ COPY.close }}
        </UButton>
      </div>
      <SiteFeedbackForm
        v-if="feedback.isOpen.value"
        v-model="feedback.draft.value"
        class="mt-3"
        :claim="feedback.claim.value"
        closable
        @close="dialog?.close()"
      />
    </div>
  </dialog>
</template>
