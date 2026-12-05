<!--
  How the time in Parliament of `/zahlen#parlament` was counted (06.12.2026):
  where it starts (for a committee's own motion, at its report), where it
  ends and why RIS's day of the Beschluss stands for both sources, with
  Parliament's where RIS names none, and the unit.

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). Every number comes in from `shared/utils/bedingungen.ts`;
  nothing is typed here.
-->
<script setup lang="ts">
defineProps<{
  /** `parliamentDecisionComparedDe()`: how far RIS and Parliament agree on the Beschluss. */
  decision: string
  /** `parliamentDecisionFallbackDe()`: how many lengths end on Parliament's day; null where none does. */
  fallback: string | null
}>()
</script>

<template>
  <dl>
    <div>
      <dt>Die Zeit beginnt mit dem Einlangen im Parlament</dt>
      <dd>
        Gezählt ist der Tag, an dem die Regierungsvorlage oder der Antrag, aus
        dem das Gesetz wurde, laut der Liste der Gesetzesvorschläge des
        Parlaments eingelangt ist. Beim Antrag eines Ausschusses ist es der Tag
        seines Berichts in dieser Liste.
      </dd>
    </div>
    <div>
      <dt>Sie endet mit dem Beschluss im Nationalrat, wie ihn das RIS nennt</dt>
      <dd>
        Das RIS nennt den Tag beim Gesetz im Bundesgesetzblatt, das Parlament
        im Verlauf des Gegenstands. {{ decision }} Nennt das RIS keinen Tag,
        zählt der des Parlaments.<template v-if="fallback"> {{ fallback }}</template>
        Nennen die beiden verschiedene Tage, ist das Gesetz nicht gezählt, und
        unter der Grafik steht, warum.
      </dd>
    </div>
    <div>
      <dt>Gezählt in Kalendertagen, gezeigt in ganzen Wochen</dt>
      <dd>
        Wochenenden und Feiertage zählen mit. Eine Spalte fasst die Gesetze
        zusammen, die gleich viele volle Wochen im Parlament waren.
      </dd>
    </div>
  </dl>
</template>
