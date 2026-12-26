<!--
  What a draft's Frist is held against — the „Methode" under „Wie lang war
  die Begutachtungsfrist?" in „Die Begutachtung" (`DraftFristChart`; 14.11.2026 under the
  single bar, until then the Begutachtung station of
  /so-funktionierts#stationen).

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full sentences"),
  in the order of what the bar draws: the Regelfall's tick, the median's
  rule. The three levels of the Frist (`fristClassOf`, 29.11.2026) are
  defined here because the rail and the list print them (`fristLevelDe`);
  where a tag does (`frist-voll`, `frist-unter-regelfall`, `frist-kurz` in
  `app/utils/terms.ts`), it opens its own definition. How the Fristen of a
  period fall is not explained again: the entry links `/zahlen#frist`.

  Where the Frist is counted from varies with the draft (28.11.2026,
  `shared/utils/fristStart.ts`): RIS's start where the server attached it,
  else Parliament's Einlangen. So the entry says which of the two THIS
  draft's bar and range use, never both („a sentence true on one page and
  false on another", docs/decisions/ui.md). A RIS record's page has no
  Parliament in it: both its dates are the record's (`ris-record`); a
  Verordnung's bar draws the Verordnungen's median (`median`).
-->
<template>
  <dl>
    <div>
      <dt>Die Frist setzt das Ministerium, der Maßstab ist der Regelfall</dt>
      <dd>
        Im Regelfall sollen es mindestens sechs Wochen sein
        (<ExternalLink :href="BEDINGUNGEN_MASSSTAB.frist.href" class="link-inline">{{ BEDINGUNGEN_MASSSTAB.frist.source }}</ExternalLink>);
        die schwarze Marke im Balken steht bei sechs Wochen. Der Balken ist
        grau, wo die Frist kürzer ist, und schwarz ab sechs Wochen, wie auf
        <NuxtLink to="/zahlen#frist" class="link-inline">Begutachtung im Bund in Zahlen</NuxtLink>.
      </dd>
    </div>
    <div v-if="startSource === 'ris'">
      <dt>Die Frist zählt vom Beginn im RIS</dt>
      <dd>
        Das Ministerium gibt dort an, wann die Begutachtung beginnt; das Ende
        nennt das Parlament.
      </dd>
    </div>
    <div v-else-if="startSource === 'ris-record'">
      <dt>Beginn und Ende stehen im RIS</dt>
      <dd>
        Das Ministerium gibt dort an, wann die Begutachtung beginnt und wann
        sie endet.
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
      <dt>Drei Stufen, gemessen am Regelfall</dt>
      <dd>
        „Volle Frist“ heißt: Die Frist erreicht den Regelfall von sechs
        Wochen. Eine kürzere Frist liegt unter dem Regelfall von sechs
        Wochen und steht mit ihrer Länge da, unter drei Wochen als „Kurze
        Frist“. Die Grenze von drei Wochen zieht der Monitor.
      </dd>
    </div>
    <div v-if="median === 'entwurf'">
      <dt>Der Vergleichswert ist der Median der Periode</dt>
      <dd>
        Die gestrichelte Linie ist der Median der Gesetzgebungsperiode, in
        der die Frist begann. Wie sich die Fristen verteilen, auch je
        Ministerium, zeigt
        <NuxtLink to="/zahlen#frist" class="link-inline">Begutachtung im Bund in Zahlen</NuxtLink>.
      </dd>
    </div>
    <div v-else-if="median === 'verordnung'">
      <dt>Der Vergleichswert ist der Median der Verordnungen</dt>
      <dd>
        Die gestrichelte Linie ist der Median der Verordnungsentwürfe im RIS
        aus der Gesetzgebungsperiode, in der die Frist begann.
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { BEDINGUNGEN_MASSSTAB } from '#shared/utils/massstab'
import type { FristKind } from '~/utils/deadlines'

defineProps<{
  /**
   * Where this draft's Frist is counted from: RIS's start (`fristStart`
   * present) or Einlangen, with Parliament's end; or a RIS record without a
   * Gegenstand at Parliament, whose start and end are both the record's
   * (`/bund/entwuerfe/:id`, 05.12.2026).
   */
  startSource: 'ris' | 'parlament' | 'ris-record'
  /**
   * Whose median the bar draws (`DraftFristChart` `kind`), or null where it
   * draws none (a Frist before GP XXV): the entry says what the line is and
   * stands only where there is one (05.12.2026). `/zahlen` counts the
   * Ministerialentwürfe, so only their median links it.
   */
  median: FristKind | null
}>()
</script>
