<!--
  How `/zahlen#wege` was counted (07.12.2026): what one row counts, why a
  column is a count per year, where a source starts later than a period,
  and what the section leaves out by design (here, not as gap lines under
  the chart: `wegeNutzungUnreadableDe`). The definitions are the script's (`scripts/corpus/wegeNutzung.ts`).

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). No number in it; the Volksbegehren's first period is the
  list's (`VOLKSBEGEHREN_FIRST_GP`), which the section's own first period
  (`WEGE_NUTZUNG_FIRST_GP`) does not follow since 12.12.2026.
-->
<script setup lang="ts">
import { VOLKSBEGEHREN_FIRST_GP } from '#shared/utils/anliegen'
</script>

<template>
  <dl>
    <div>
      <dt>Jedes Stück zählt in seiner Zeile einmal, in der Periode, in der es eingebracht wurde</dt>
      <dd>
        Gezählt sind die Listen des Parlaments je Gesetzgebungsperiode, für
        jede Art die eigene. Ein Entwurf, den mehrere Ministerien gemeinsam
        vorlegen, zählt einmal. Die Zeilen sind nicht miteinander verknüpft:
        Wird aus einem Ministerialentwurf eine Regierungsvorlage oder ein
        Antrag, zählt er auch in deren Zeile. Bürgerinitiativen und
        Volksbegehren, die bis zum Ende einer Periode nicht erledigt sind,
        weist der Nationalrat der nächsten neu zu; sie zählen nur in der
        Periode, in der sie eingebracht wurden. Was danach mit einem Stück
        geschah, ob es Gesetz wurde oder wie der Ausschuss es erledigte, ist
        nicht gezählt.
      </dd>
    </div>
    <div>
      <dt>Die Höhe einer Säule ist die Zahl je Jahr</dt>
      <dd>
        Die Zahl der Periode, geteilt durch ihre Länge in Jahren. Die
        laufende Periode zählt bis zum Tag der Zählung. Jede Zeile hat ihre
        eigene Skala: Ihre höchste Säule reicht bis oben.
      </dd>
    </div>
    <div>
      <dt>Verordnungsentwürfe stammen aus dem RIS, nach dem Beginn ihrer Begutachtung</dt>
      <dd>
        Das Parlament führt Verordnungsentwürfe nicht. Ob ein Entwurf im RIS
        eine Verordnung ist, liest der Monitor aus seinem Titel, wie an jeder
        anderen Stelle. Wo das RIS erst innerhalb einer Periode beginnt, ist
        sie ab diesem Tag gezählt, und ihre Säule ist gestrichelt.
      </dd>
    </div>
    <div>
      <dt>Petitionen an den Bundesrat nach dem Tag, an dem sie einlangten</dt>
      <dd>
        Der Bundesrat hat keine Gesetzgebungsperioden. Eine Petition an ihn
        zählt zu der Periode des Nationalrats, in die ihr Einlangen fällt.
      </dd>
    </div>
    <div>
      <dt>Volksbegehren ab der {{ VOLKSBEGEHREN_FIRST_GP }}. Gesetzgebungsperiode</dt>
      <dd>
        Wie in der Liste der Anliegen: Ältere Einträge des Parlaments sind
        zu dünn für eine verlässliche Seite. Ein Volksbegehren zählt in der
        Periode, in der es im Nationalrat einlangte, nicht in der, in der es
        unterschrieben wurde.
      </dd>
    </div>
    <div>
      <dt>Was nicht gezählt ist</dt>
      <dd>
        Die Länder sind nicht gezählt: Ihre Landtage haben eigene Perioden,
        die sich mit denen des Nationalrats nicht decken. Gesetzesentwürfe,
        die nur im RIS stehen, fehlen, weil die Zeile der
        Ministerialentwürfe die zählt, die das Parlament führt. Verordnungen
        ohne Begutachtung und andere Wege, denen der Monitor nicht folgt,
        haben keine Zeile.
      </dd>
    </div>
  </dl>
</template>
