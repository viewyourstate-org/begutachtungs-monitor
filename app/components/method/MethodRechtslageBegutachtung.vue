<!--
  What the table „Begutachtung" on /rechtslage rests on and what it leaves
  out: the „Methode" under its credit line (04.12.2026). The sentences stood
  in „Was diese Seite nicht sagt" at the foot of the page until the same
  day, far from the table whose „nicht geregelt" and „Praxis" they qualify
  (maintainer). A claim about absence keeps its proof here: why „Praxis"
  may be said of the Bund.

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences").
-->
<template>
  <dl>
    <div>
      <dt>Beim Bund: die Bundesverfassung, eine Volltextsuche und das Fachdossier des Parlaments</dt>
      <dd>
        Dass eine allgemeine Pflicht im Bundesrecht nicht steht, stützt sich
        auf das Bundes-Verfassungsgesetz, in dem das Wort „Begutachtung“ nicht
        vorkommt, auf eine Volltextsuche im Bundesrecht und auf das
        Fachdossier des Parlaments. Weitere Gesetze, die eine Begutachtung
        durch bestimmte Stellen verlangen, sind damit nicht ausgeschlossen.
      </dd>
    </div>
    <div>
      <dt>Bei den Ländern: die Landesverfassung und das Gesetz, das sie ausführt</dt>
      <dd>
        Bei den Ländern ist die Landesverfassung gelesen und, wo sie darauf
        verweist, das Landesgesetz, das sie ausführt. Das übrige Landesrecht
        ist nur nach „Begutachtungsverfahren“ durchsucht. Mehrere Länder haben
        eigene Regeln für Entwürfe, die den Zugang zu einem Beruf
        beschränken; sie stehen hier nur bei Salzburg und Wien, deren
        Verfassung die Begutachtung nicht regelt. Richtlinien der
        Landesregierungen sind nicht gelesen.
      </dd>
    </div>
    <div>
      <dt>Nicht erhoben</dt>
      <dd>
        <ul>
          <li>
            ob das Recht der EU eine Konsultation vorschreibt; was der Monitor
            von der Gesetzgebung der EU liest, steht unter
            <NuxtLink :to="EU_COUNTRY_PATH" class="link-inline">{{ EU_PAGE_TITLE_DE }}</NuxtLink>,
          </li>
          <li>Verordnungen der Bezirkshauptmannschaften und Gemeinden.</li>
        </ul>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
// Used only in the template: imported explicitly (a template-only helper is not auto-imported at runtime).
import { EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { EU_COUNTRY_PATH } from '#shared/utils/levelPaths'
</script>
