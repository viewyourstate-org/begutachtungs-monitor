<!--
  How `/zahlen#entwuerfe` was counted (17.12.2026): why „Bisher keine
  Regierungsvorlage" means none found, and that the count is of one day
  while the lists its labels link run on (maintainer, 17.12.2026; „Die
  Seiten der Entwürfe zeigen den laufenden Stand" until then).
  The definitions are the script's (`scripts/corpus/bedingungenStationen.ts`,
  `stationenRecordOf`).

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). No number in it.
-->
<template>
  <dl>
    <div>
      <dt>Ein Entwurf, der als Antrag ins Parlament kam, ist nur erkannt, wenn der Antrag seinen Gesetzestext trägt</dt>
      <dd>„Bisher keine Regierungsvorlage“ heißt deshalb: keine gefunden.</dd>
    </div>
    <div>
      <dt>Gezählt ist der Stand eines Tages</dt>
      <dd>Die verlinkten Listen zeigen den Stand von heute.</dd>
    </div>
  </dl>
</template>
