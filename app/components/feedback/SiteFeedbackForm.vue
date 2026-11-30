<script setup lang="ts">
/**
 * The form of „Feedback zum Monitor" (30.11.2026): in the dialog every page
 * opens, and on its own on the page `/feedback`.
 *
 * TOP TO BOTTOM, AND WHY. The notice that nobody answers, then where to
 * write for an answer, then the field: a reader learns that this is no
 * contact form before typing, not after sending. Under the field what is
 * sent along, and that this is no Stellungnahme. The last is plain text:
 * a link to where a draft's Stellungnahme is filed would have to know
 * whether that draft's door is open, and a sentence that is right on one
 * draft and wrong on the next is the fault the method texts avoid.
 *
 * TWO USES, ONE SET OF PROPS. In the dialog the text is the layout's
 * `draft` (`v-model`), so it survives closing the dialog, and `claim` comes
 * from „Fehler melden". On `/feedback` the form keeps its own text.
 * `closable` adds „Schließen" beside „Noch etwas schreiben" after a send,
 * for the dialog. `plain` leaves out the notice and the address for an
 * answer: on `/feedback` the section right above the form says both, and
 * said twice within one screen they read as a warning, with a link to the
 * page the reader is on.
 *
 * NEVER „ANGEKOMMEN" WITHOUT 204. Only a 204 from the endpoint is a stored
 * entry; any other answer, or none, is a failure, and the text stays in
 * the field.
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
  SITE_FEEDBACK_DE,
  SITE_FEEDBACK_FAILURES_DE,
  SITE_FEEDBACK_PATH,
  siteFeedbackRequestOf,
  type SiteFeedbackFailure,
} from '~/utils/siteFeedback'

const props = defineProps<{
  /** What the section's credit line called ours; only from „Fehler melden". */
  claim?: string
  /** Offer „Schließen" after a send (the dialog). */
  closable?: boolean
  /** Without the notice and the address for an answer (`/feedback`, which says both above the form). */
  plain?: boolean
}>()

const emit = defineEmits<{ close: [] }>()

/** The text; bound to the layout's draft in the dialog, local on `/feedback`. */
const text = defineModel<string>({ default: '' })

const route = useRoute()
const contact = useContact()
const COPY = SITE_FEEDBACK_DE

const ids = {
  field: useId(),
  website: useId(),
  hint: useId(),
  left: useId(),
}

type State = 'idle' | 'sending' | 'sent' | 'failed'
const state = ref<State>('idle')
const failure = ref<SiteFeedbackFailure>('other')
const failureCopy = computed(() => SITE_FEEDBACK_FAILURES_DE[failure.value])

/** The hidden field: a person never sees or reaches it. */
const website = ref('')

/* From the first time the form is shown, not from the page's load: in the
   dialog it mounts when the dialog opens. Unset until mounted, so the
   server-rendered form cannot be sent before the script has taken over;
   sent without script, the text would go to the page's own address. */
const shownAt = ref<number>()
onMounted(() => {
  shownAt.value = performance.now()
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

const field = useTemplateRef<HTMLTextAreaElement>('field')
const thanks = useTemplateRef<HTMLElement>('thanks')

async function submit() {
  if (state.value === 'sending' || shownAt.value === undefined) return
  if (!text.value.trim()) {
    failure.value = 'empty'
    state.value = 'failed'
    field.value?.focus()
    return
  }
  state.value = 'sending'
  const body = siteFeedbackRequestOf({
    text: text.value,
    path: route.path,
    claim: props.claim,
    elapsedMs: performance.now() - shownAt.value,
    website: website.value,
  })
  try {
    const response = await $fetch.raw(SITE_FEEDBACK_API, { method: 'POST', body })
    if (response.status !== 204) throw Object.assign(new Error('unexpected status'), { status: response.status })
    text.value = ''
    state.value = 'sent'
    await nextTick()
    thanks.value?.focus()
  } catch (error) {
    const e = error as { status?: number; statusCode?: number; data?: unknown }
    failure.value = failureOf(e.status ?? e.statusCode, e.data)
    state.value = 'failed'
  }
}

async function writeAnother() {
  state.value = 'idle'
  shownAt.value = performance.now()
  await nextTick()
  field.value?.focus()
}
</script>

<template>
  <div>
    <!-- Sent: the form gives way to the thanks. Focus moves here, because
         the button that was pressed is gone. -->
    <div v-if="state === 'sent'" ref="thanks" role="status" tabindex="-1" class="rounded">
      <p class="leading-relaxed text-ink">
        {{ COPY.thanksBefore }}<NuxtLink :to="SITE_FEEDBACK_PATH" class="link-inline">{{ COPY.pageName }}</NuxtLink>{{ COPY.thanksAfter }}
      </p>
      <div class="mt-4 flex flex-wrap gap-2">
        <UButton color="neutral" variant="outline" @click="writeAnother">{{ COPY.another }}</UButton>
        <UButton v-if="closable" color="neutral" variant="ghost" @click="emit('close')">{{ COPY.close }}</UButton>
      </div>
    </div>

    <form v-else class="text-ink-secondary" @submit.prevent="submit">
      <template v-if="!plain">
        <p class="leading-relaxed">
          {{ COPY.noticeBefore }}<NuxtLink :to="SITE_FEEDBACK_PATH" class="link-inline">{{ COPY.pageName }}</NuxtLink>{{ COPY.noticeAfter }}
        </p>
        <p class="mt-3 leading-relaxed">
          {{ COPY.answerLead }}
          <a :href="contact.mailto" class="link-inline whitespace-nowrap">{{ contact.email }}</a>.
        </p>
      </template>

      <label :for="ids.field" class="block font-medium text-ink" :class="plain ? '' : 'mt-5'">{{ COPY.label }}</label>
      <!-- `field-sizing` is left alone: a field that grows with its text
           would push „Senden" out of the dialog's view on a phone. -->
      <textarea
        :id="ids.field"
        ref="field"
        v-model="text"
        name="text"
        rows="5"
        required
        :maxlength="SITE_FEEDBACK_MAX_CHARS"
        :aria-describedby="`${ids.hint} ${ids.left}`"
        class="mt-2 block w-full resize-y rounded-md border-0 bg-surface px-3 py-2 text-base text-ink ring ring-inset ring-baseline hover:ring-hover-edge"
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

      <p :id="ids.hint" class="mt-3 text-sm leading-relaxed">
        <template v-if="claim">
          {{ COPY.sentBeforeWithClaim }} <span class="font-medium text-ink wrap-anywhere">{{ route.path }}</span>{{ COPY.sentClaimLead }} <span class="font-medium text-ink">{{ claim }}</span>{{ COPY.sentAfter }}
        </template>
        <template v-else>
          {{ COPY.sentBefore }} <span class="font-medium text-ink wrap-anywhere">{{ route.path }}</span>{{ COPY.sentAfter }}
        </template>
      </p>
      <p class="mt-3 text-sm leading-relaxed">{{ COPY.notAStatement }}</p>

      <div class="mt-5">
        <!-- Neutral outline, the search form's „Suchen": the primary action
             of a form on this site that is no door into lawmaking. Blue
             solid is the door (`DoorButton`). `aria-disabled`, not
             `disabled`, while sending: a disabled button drops the focus. -->
        <UButton
          type="submit"
          color="neutral"
          variant="outline"
          :aria-disabled="state === 'sending' || shownAt === undefined ? 'true' : undefined"
        >
          {{ state === 'sending' ? COPY.sending : COPY.send }}
        </UButton>
      </div>

      <!-- Always in the page, filled on failure: a region that appears
           together with its text is not read by every screen reader. -->
      <div role="alert" class="mt-3 text-sm leading-relaxed text-ink">
        <p v-if="state === 'failed'">
          <strong class="font-semibold">{{ COPY.failedLead }}</strong>
          {{ failureCopy.text }}
          <template v-if="failureCopy.mailLead">
            {{ failureCopy.mailLead }}
            <a :href="contact.mailto" class="link-inline whitespace-nowrap">{{ contact.email }}</a>.
          </template>
        </p>
      </div>
    </form>
  </div>
</template>
