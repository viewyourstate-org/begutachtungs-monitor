<script setup lang="ts">
/**
 * What a reader has to know before sending (01.12.2026): that no answer
 * comes here, then what happens to the text. The answer first and in ink:
 * it decides whether this is the form to use. Under the form on `/feedback`
 * and in the dialog's foot, one text for both.
 *
 * IN VIEW AND SHORT, NO FOLD. A fold „Was mit Ihrem Feedback geschieht"
 * held three paragraphs here until the maintainer asked for only what is
 * necessary (01.12.2026). What is: the text is read and deleted, only a
 * rewrite becomes public, no answer comes. How the rewrites are ordered
 * into concerns, and the AI service that does it, stand on `/datenschutz`,
 * which this links: on this site each fact stands on one page. What is
 * left is too short to need a fold.
 */
import { SITE_FEEDBACK_DE } from '~/utils/siteFeedback'

const contact = useContact()
const COPY = SITE_FEEDBACK_DE
</script>

<template>
  <div class="space-y-2 text-sm leading-relaxed text-ink-secondary">
    <p>
      <strong class="font-medium text-ink">{{ COPY.noAnswer }}</strong>
      {{ COPY.answerLead }}
      <a :href="contact.mailto" class="link-inline wrap-anywhere">{{ contact.email }}</a>.
    </p>
    <p>
      {{ COPY.handling }}
      <NuxtLink to="/datenschutz#feedback" class="link-inline">{{ COPY.privacy }}</NuxtLink>
    </p>
  </div>
</template>
