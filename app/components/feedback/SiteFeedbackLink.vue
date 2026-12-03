<script setup lang="ts">
/**
 * „Feedback zum Monitor" named in a sentence as the way to write
 * (01.12.2026): `/ueber` and `/datenschutz`. Hydrated it opens the dialog,
 * as „Fehler melden" does; without script, or where no layout provides the
 * dialog, it leads to `/feedback`. A sentence that means the page itself
 * links it plainly.
 */
import { SITE_FEEDBACK_DE, SITE_FEEDBACK_PATH } from '~/utils/siteFeedback'

const feedback = useSiteFeedback()

function openDialog(event: MouseEvent) {
  if (!feedback?.enabled) return
  event.preventDefault()
  feedback.open()
}
</script>

<template>
  <NuxtLink v-slot="{ href }" :to="SITE_FEEDBACK_PATH" custom>
    <a :href="href ?? undefined" class="link-inline" @click="openDialog">„{{ SITE_FEEDBACK_DE.name }}“</a>
  </NuxtLink>
</template>
