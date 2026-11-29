<!--
  How the Erläuterungen of `/zahlen#uebernommen` were read (28.11.2026;
  until then in the page's closing chapter „So wurde gezählt"): what was
  searched, what counts, and which Vorlagen the count covers.

  Who read stays OUTSIDE this text, visible under the section's rows: `/ueber`
  points readers to `/zahlen#uebernommen` for exactly that sentence.

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). Every number comes in from `shared/utils/bedingungen.ts`.
-->
<script setup lang="ts">
defineProps<{
  /** `readingDe()`. */
  reading: string
  /** `accountScopeDe()`. */
  scope: string
}>()
</script>

<template>
  <dl>
    <div>
      <dt>Was eine Vorlage übernommen hat, wurde gelesen</dt>
      <dd>{{ reading }}</dd>
    </div>
    <div>
      <dt>Gezählt sind Vorlagen mit einem Ministerialentwurf</dt>
      <dd>{{ scope }}</dd>
    </div>
  </dl>
</template>
