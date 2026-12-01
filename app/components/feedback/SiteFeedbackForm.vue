<script setup lang="ts">
/**
 * The form of „Feedback zum Monitor" (30.11.2026): in the dialog every page
 * opens, and on its own on the page `/feedback`.
 *
 * TOP TO BOTTOM, AND WHY (01.12.2026). From „Fehler melden" first a line
 * „Betrifft: …", so the reader sees that the section goes along. Then the
 * question and the field; at the field the hint on what to type
 * (the place it is about, nothing that identifies a person); then „Senden" and the failure line
 * under it. What happens to the text and that nobody answers is no part of
 * the form: it stands under it, placed by `SiteFeedbackPanel`
 * (`SiteFeedbackNote`), by the site's rule that what a control changes sits
 * at it or below it, never above. Where what becomes of an entry is shown
 * stands in the thanks after a send. Until 01.12.2026 a notice with all of
 * that stood above the field, and a line under it said what is sent along;
 * the maintainer asked for this order, and what is transmitted stands on
 * `/datenschutz`. A second hint, that this is no Stellungnahme on a draft,
 * went the same day and comes back if readers file one here
 * (`app/utils/siteFeedback.ts`, at `hint`).
 *
 * ONE SIZE, `text-sm`, for question, hint and note, as in a frame's facts
 * (`FactList`: label in medium weight): at body size the question competed
 * with the dialog's heading.
 *
 * TWO USES, ONE SET OF PROPS. In the dialog the text is the layout's
 * `draft` (`v-model`), so it survives a navigation within the site, and
 * `claim` comes from „Fehler melden". On `/feedback` the form keeps its own
 * text. „Schließen" is the dialog's alone, in its head band: a second one
 * beside „Noch etwas schreiben" went on 01.12.2026.
 *
 * `active`: whether the reader can see the form (01.12.2026). The dialog
 * keeps the form mounted once it was first opened and says here whether it
 * is open. Unmounted on close, a send that finished after the reader closed
 * the dialog landed in a dead component: the sent text stayed in the field,
 * no thanks showed, and the reader sent it twice. Now the answer still
 * clears the draft and sets the state, and the reader sees it on reopening.
 * Closing ends a finished send's thanks or failure, so the next opening
 * starts fresh; a send still under way is left alone.
 *
 * NEVER „ANGEKOMMEN" WITHOUT 204. Only a 204 from the endpoint is a stored
 * entry; any other answer, or none within `SITE_FEEDBACK_TIMEOUT_MS`, is a
 * failure, and the text stays in the field.
 *
 * NEVER REFUSED FOR A REASON THE READER CANNOT HELP (01.12.2026). Pressed
 * sooner than the endpoint's minimum after the form was shown, the form
 * waits out the rest before it sends; a text that NFC makes longer than
 * the limit is stopped here, with its own sentence, not on the server with
 * „try again", which would never help.
 *
 * THE ADDRESS ONLY. The request goes with `referrerPolicy: 'origin'`:
 * `/datenschutz` says the page's address goes along and nothing else (the
 * form said it too until 01.12.2026), and under the
 * site's own policy the browser would add the full address with its query
 * string in `Referer`. Not `no-referrer`: on a POST that makes the browser
 * send `Origin: null`, which the endpoint refuses as cross-site.
 *
 * The characters-left line is read to a screen reader only once typing
 * pauses: the visible line changes with every key, and a live region that
 * did too would talk over the reader's own typing (the GOV.UK character
 * count's pattern).
 */
import { SITE_FEEDBACK_API, SITE_FEEDBACK_MAX_CHARS } from '#shared/utils/siteFeedback'
import {
  charsLeftDe,
  failureOf,
  isSiteFeedbackTooLong,
  SITE_FEEDBACK_DE,
  SITE_FEEDBACK_FAILURES_DE,
  SITE_FEEDBACK_PATH,
  SITE_FEEDBACK_TIMEOUT_MS,
  siteFeedbackRequestOf,
  siteFeedbackWaitMs,
  type SiteFeedbackFailure,
} from '~/utils/siteFeedback'

const props = withDefaults(defineProps<{
  /** What the section's credit line called ours; only from „Fehler melden". */
  claim?: string
  /** Whether the reader can see the form: the dialog is open. Always on `/feedback`. */
  active?: boolean
}>(), { active: true })

/** Whether the thanks stand in place of the form; written here, read by the parent. */
const sent = defineModel<boolean>('sent', { default: false })

/** The text; bound to the layout's draft in the dialog, local on `/feedback`. */
const text = defineModel<string>({ default: '' })

const route = useRoute()
const contact = useContact()
const COPY = SITE_FEEDBACK_DE

/**
 * The thanks link to earlier feedback once there is any, and not on
 * `/feedback`, where it stands right below.
 */
const { siteFeedbackShows } = useRuntimeConfig().public
const linksEarlier = computed(() => siteFeedbackShows && route.path.replace(/\/$/, '') !== SITE_FEEDBACK_PATH)

const ids = {
  field: useId(),
  website: useId(),
  hint: useId(),
  left: useId(),
}

type State = 'idle' | 'sending' | 'sent' | 'failed'
const state = ref<State>('idle')
/* The thanks replace the form, and with it the note the page or the dialog
   puts under it: that is for before sending. */
watch(state, (now) => { sent.value = now === 'sent' })
const failure = ref<SiteFeedbackFailure>('other')
const failureCopy = computed(() => SITE_FEEDBACK_FAILURES_DE[failure.value])

/** The hidden field: a person never sees or reaches it. */
const website = ref('')

/* From the first time the form is shown, not from the page's load: in the
   dialog it mounts when the dialog first opens, and stays. Restarted when a
   fresh form follows a send. Unset until mounted, so the server-rendered
   form cannot be sent before the script has taken over; sent without
   script, the text would go to the page's own address. */
const shownAt = ref<number>()
onMounted(() => {
  shownAt.value = performance.now()
})

/** A fresh form after a send: the field is empty, and its time starts again. */
function startOver() {
  state.value = 'idle'
  shownAt.value = performance.now()
}

/* Closed after a send had finished: the next opening starts fresh. A failed
   send keeps its text and its time; one still sending is left alone, and its
   result is what the reader sees on reopening. */
watch(() => props.active, (active) => {
  if (active) return
  if (state.value === 'sent') startOver()
  else if (state.value === 'failed') state.value = 'idle'
})

const charsLeft = computed(() => charsLeftDe(text.value))
/* The live copy of that line, updated a second after the last key. */
const charsLeftSaid = ref('')
let sayTimer: ReturnType<typeof setTimeout> | undefined
watch(charsLeft, (line) => {
  clearTimeout(sayTimer)
  sayTimer = setTimeout(() => { charsLeftSaid.value = line ?? '' }, 1000)
})
onBeforeUnmount(() => clearTimeout(sayTimer))

/* `UTextarea` exposes its element as `textareaRef`. */
const field = useTemplateRef<{ textareaRef: HTMLTextAreaElement | null }>('field')
const thanks = useTemplateRef<HTMLElement>('thanks')

/** A failure the form finds itself, before anything is sent. */
function refuse(why: SiteFeedbackFailure) {
  failure.value = why
  state.value = 'failed'
  field.value?.textareaRef?.focus()
}

async function submit() {
  if (state.value === 'sending' || shownAt.value === undefined) return
  if (!text.value.trim()) return refuse('empty')
  if (isSiteFeedbackTooLong(text.value)) return refuse('too-long')
  state.value = 'sending'
  // What the reader saw when pressing goes, even if the dialog is closed
  // and opened for another claim while the form waits.
  const press = { text: text.value, path: route.path, claim: props.claim, website: website.value }
  const wait = siteFeedbackWaitMs(performance.now() - shownAt.value)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  const body = siteFeedbackRequestOf({ ...press, elapsedMs: performance.now() - shownAt.value })
  try {
    const response = await $fetch.raw(SITE_FEEDBACK_API, {
      method: 'POST',
      body,
      timeout: SITE_FEEDBACK_TIMEOUT_MS,
      // A POST that timed out may have been stored; sent again it would be twice.
      retry: 0,
      referrerPolicy: 'origin',
    })
    if (response.status !== 204) throw Object.assign(new Error('unexpected status'), { status: response.status })
    text.value = ''
    state.value = 'sent'
    // Only where the reader can see it: a closed dialog shows the thanks on reopening, with the focus on its heading.
    if (!props.active) return
    await nextTick()
    thanks.value?.focus()
  } catch (error) {
    const e = error as { status?: number; statusCode?: number; data?: unknown }
    failure.value = failureOf(e.status ?? e.statusCode, e.data)
    state.value = 'failed'
  }
}

async function writeAnother() {
  startOver()
  await nextTick()
  field.value?.textareaRef?.focus()
}
</script>

<template>
  <div>
    <!-- Sent: the form gives way to the thanks. Focus moves here, because
         the button that was pressed is gone. -->
    <div v-if="state === 'sent'" ref="thanks" role="status" tabindex="-1" class="rounded">
      <p class="card-heading flex items-start gap-2">
        <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0" aria-hidden="true" />
        {{ COPY.thanks }}
      </p>
      <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ COPY.thanksNext }}</p>
      <div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
        <NuxtLink v-if="linksEarlier" :to="`${SITE_FEEDBACK_PATH}#anliegen`" class="tap-target text-sm font-medium link-quiet">{{ COPY.thanksLink }} →</NuxtLink>
        <UButton color="neutral" variant="ghost" class="-mx-2.5 min-h-target" @click="writeAnother">{{ COPY.another }}</UButton>
      </div>
    </div>

    <form v-else @submit.prevent="submit">
      <p v-if="claim" class="mb-3 text-sm text-ink-muted">
        {{ COPY.claimLead }} <span class="font-medium text-ink">{{ claim }}</span> {{ COPY.claimAfter }}
      </p>

      <label :for="ids.field" class="block text-sm font-medium text-ink">{{ COPY.label }}</label>
      <!-- Nuxt UI's shared control, as every `UInput` here. No `autoresize`
           and no `field-sizing`: a field that grew with its text would push
           „Senden" out of the dialog's view on a phone; the reader can
           still drag it taller (`resize-y`). The type size is the
           control's own, as in the search field: 16 px on a phone, where
           iOS zooms the page for anything smaller, 14 px from `md`. -->
      <UTextarea
        :id="ids.field"
        ref="field"
        v-model="text"
        name="text"
        :rows="5"
        required
        :maxlength="SITE_FEEDBACK_MAX_CHARS"
        :aria-describedby="`${ids.hint} ${ids.left}`"
        class="mt-2 w-full"
        :ui="{ base: 'resize-y' }"
      />
      <p v-if="charsLeft" class="mt-1 text-sm text-ink-secondary" aria-hidden="true">{{ charsLeft }}</p>
      <p :id="ids.left" class="sr-only" aria-live="polite">{{ charsLeftSaid }}</p>

      <!-- No person sees or reaches it; the endpoint refuses an entry that
           fills it. Off-screen rather than `display: none`, which some
           programs skip. -->
      <div class="sr-only" aria-hidden="true">
        <label :for="ids.website">Website</label>
        <input :id="ids.website" v-model="website" type="text" name="website" tabindex="-1" autocomplete="off">
      </div>

      <!-- The hint on what to type, at the field (`/suche`'s hint line). -->
      <p :id="ids.hint" class="mt-2 text-sm leading-relaxed text-ink-muted">{{ COPY.hint }}</p>

      <!-- Close under the hint (`mt-3`): the button belongs to the field
           and its hint, not to the text below it. -->
      <div class="mt-3">
        <!-- Neutral outline, the search form's „Suchen": the primary action
             of a form on this site that is no door into lawmaking. Blue
             solid is the door (`DoorButton`). `aria-disabled`, not
             `disabled`, while sending: a disabled button drops the focus. -->
        <UButton
          type="submit"
          color="neutral"
          variant="outline"
          class="min-h-target"
          :aria-disabled="state === 'sending' || shownAt === undefined ? 'true' : undefined"
        >
          {{ state === 'sending' ? COPY.sending : COPY.send }}
        </UButton>
      </div>

      <!-- Always in the page, filled on failure: a region that appears
           together with its text is not read by every screen reader. -->
      <div role="alert" class="text-sm leading-relaxed text-ink">
        <p v-if="state === 'failed'" class="mt-3">
          <strong class="font-semibold">{{ COPY.failedLead }}</strong>
          {{ failureCopy.text }}
          <template v-if="failureCopy.mailLead">
            {{ failureCopy.mailLead }}
            <a :href="contact.mailto" class="link-inline wrap-anywhere">{{ contact.email }}</a>.
          </template>
        </p>
      </div>
    </form>
  </div>
</template>
