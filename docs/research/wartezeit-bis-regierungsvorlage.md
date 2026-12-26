# Wie lange es bis zur Regierungsvorlage dauert

**Stand 26.12.2026: offen, aufgehoben für den Jahresbericht 2027.** Die
Verteilung stand bis 14.11.2026 auf der Seite; sie beschreibt alle Entwürfe
und nicht einen einzelnen, deshalb steht bei einem Entwurf nur noch der
Balken (`RvWaitBar`).

Maßgeblich ist der Code: die Zahlen in `app/utils/outcomes.ts`
(`rvBaseRateFor`), die Marke von 180 Tagen in `shared/utils/rvLatency.ts`.

## Der Maßstab

Gemessen an abgeschlossenen Gesetzgebungsperioden und ab dem Ende der
Begutachtungsfrist, nicht ab der Übermittlung der Stellungnahmen an das
Ministerium.

| GP | Entwürfe | davon mit Regierungsvorlage | Median bis zur Vorlage | binnen 180 Tagen | 90. Perzentil | Vorlage erst in einer späteren Periode |
|---|---|---|---|---|---|---|
| XXVII | 353 | 296 | 40 Tage | 89,5 % | 189 Tage | 4 von 61 noch offenen Entwürfen |
| XXVI | 163 | 114 | 28 Tage | 91,2 % | 148 Tage | 14 von 63 noch offenen Entwürfen |

Ein Urteil ist die Marke nicht: Auch nach 6 Monaten kommt noch etwa jede
zehnte Vorlage.

## Für den Jahresbericht

- Die Verteilung je Gesetzgebungsperiode zeigen, nicht nur Median und 180
  Tage.
- Vorher prüfen, ob die Tabelle Entwürfe, die ein Ministerium in die Vorlage
  eines anderen überführt hat („genannt"), als Entwürfe ohne Vorlage zählt.
