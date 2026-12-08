# Volksbegehren fixtures

Recordings of the HTML version of a Volksbegehren's Beilage, fetched
2026-12-08 through each record's own document link
(`https://www.parlament.gv.at/dokument/{GP}/I/{nr}/fnameorig_….html`), for
`server/utils/parliament/volksbegehrenWortlaut.ts`.

Each file is cut where the Beilage starts to name the Bevollmächtigte
(section „2.", „Namhaft gemachte Bevollmächtigte" since the
Volksbegehrengesetz 2018, „Als Bevollmächtigte wurden … namhaft gemacht"
before): everything from there on — the names, professions and addresses
of private persons, and section „3." — is replaced by one paragraph that
reads „Name Platzhalter", so a test can hold it against every answer. The
`<style>` blocks are dropped. Nothing else is changed.

- `XXVIII-I-2.html` — „Essen nicht wegwerfen!" (2 d.B. XXVIII): the form
  since 2018, the demand in one paragraph, then „Begründung:".
- `XXVII-I-1796.html` — Kinderrechte-Volksbegehren (1796 d.B. XXVII): the
  demand is a numbered list with a „2." of its own.
- `XXV-I-781.html` — EU-Austritts-Volksbegehren (781 d.B. XXV): the form
  under the Volksbegehrengesetz 1973, the name repeated in capitals.

The `*-ergebnis.html` files (same recordings, 2026-12-08) hold the
Bundeswahlbehörde's result alone, for `volksbegehrenResult`: the paragraphs
from „… folgendes Ergebnis der Eintragungen …" to „Da somit mehr als
100 000 gültige Eintragungen …", nothing before (the Wortlaut, the
Bevollmächtigte) and nothing after (the official who signs, section „4.").
Each is a way the Beilagen set the row „Österreich":

- `XXVIII-I-2-ergebnis.html` — thousands with dots (2024).
- `XXII-I-550-ergebnis.html` — thousands with spaces (2004).
- `XXV-I-781-ergebnis.html` — a stray comma, „6,335.137" (2015).
- `XXVII-I-345-ergebnis.html` — „Eintra-gungen" broken across a line (2020).
