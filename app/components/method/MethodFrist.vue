<!--
  What a draft's Frist is held against — the „Methode" under the Frist and
  its bar (`FristBar`) in „Die Begutachtung" (14.11.2026; until then the
  Begutachtung station of /so-funktionierts#stationen).

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions.md, „A method text is the credit line in full sentences").
  „voll" and „kurz" are said here because the bar prints them at the edges
  (`fristClassLineDe`) and this is where they are defined; where a tag does
  (`frist-voll`, `frist-kurz` in `app/utils/terms.ts`), it opens its own
  definition.

  Where the Frist is counted from varies with the draft (28.11.2026,
  `shared/utils/fristStart.ts`): from the start the ministry recorded in RIS
  where the server attached it, else from Parliament's Einlangen. So the
  entry says which of the two THIS draft's bar and range use, never both
  („a sentence true on one page and false on another", docs/decisions/ui.md).
-->
<template>
  <dl>
    <div>
      <dt>Die Frist setzt das Ministerium</dt>
      <dd>
        Im Regelfall vorgesehen sind sechs Wochen (§&nbsp;9 Abs.&nbsp;3
        WFA-Grundsatz-Verordnung).
      </dd>
    </div>
    <div v-if="startSource === 'ris'">
      <dt>Die Frist zählt vom Beginn im RIS</dt>
      <dd>
        Das Ministerium gibt dort an, wann die Begutachtung beginnt; das Ende
        nennt das Parlament.
      </dd>
    </div>
    <div v-else>
      <dt>Die Frist zählt vom Einlangen im Parlament</dt>
      <dd>
        Zu diesem Entwurf liegt dem Monitor kein Beginn aus dem RIS vor;
        gezählt ist der Tag, an dem der Entwurf im Parlament eingelangt ist.
      </dd>
    </div>
    <div>
      <dt>„Voll“ und „kurz“ sind unsere Wörter</dt>
      <dd>
        Der Monitor nennt eine Frist ab sechs Wochen „voll“ und unter drei
        Wochen „kurz“.
      </dd>
    </div>
    <div>
      <dt>Der Vergleichswert ist der Median der Periode</dt>
      <dd>
        Der Balken zeigt den Median der Gesetzgebungsperiode, in der die Frist
        begann – seit 2013 in jeder Periode rund vier Wochen. Gemessen wird
        ein Entwurf so an der Praxis seiner eigenen Periode.
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
defineProps<{
  /** Where this draft's Frist is counted from: RIS's start (`fristStart` present) or Einlangen. */
  startSource: 'ris' | 'parlament'
}>()
</script>
