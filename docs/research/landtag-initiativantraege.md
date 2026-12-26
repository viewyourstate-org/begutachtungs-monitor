# Initiativanträge in den Landtagen: kann der Monitor ihnen folgen?

**Stand 26.12.2026: gebaut.** Leser gibt es für sieben Landtage, gelesen
werden vier (Burgenland, Oberösterreich, Steiermark, Vorarlberg); warum die
anderen nicht, steht in Abschnitt 4. Offen sind die Rechtsfragen in
Abschnitt 7.

Was jeder Landtag veröffentlicht, mit Register, Typen, Nutzungsbedingungen
und `robots.txt`, steht in `landtagsregister.md`. Hier steht, welche
Initiativanträge es gibt, was entschieden wurde und was die Messung ergab.

## 1. Frage

Kann der Monitor die Initiativanträge (selbständigen Anträge von
Abgeordneten) in den neun Landtagen so verfolgen, dass sie auf den Listen der
Länder als Zeilen stehen, offen, abgelehnt oder kundgemacht, mit
„Eingebracht von: Klubs", und lässt sich messen, wie viel Text ein Antrag
nach seiner Einbringung gewinnt („Trägerraketen",
`scripts/corpus/antragFuellung.ts` für den Bund)?

## 2. Entscheidungen des Maintainers (18.12.2026)

- **1A:** „Eingebracht von" steht auf den Listen der Länder für jedes Gesetz,
  dessen Weg das RIS nennt.
- **2A:** Leser für alle lesbaren Register, nicht nur ein Pilot mit zweien.
- **3A:** Anträge werden wie die Dokumente des Parlaments als freie Werke
  behandelt. Gezeigt werden Titel, Nummer, Datum, Stand und Klubs; der Text
  wird nur gelesen, um zu messen.
- **4A:** Die Messung läuft in jedem Land mit Leser.

Welches Register gelesen wird, richtet sich seit 26.12.2026 danach, ob die
Bedingungen eine Zustimmung verlangen (`docs/decisions/foundations.md`, „A
publisher is asked where …"). Die Liste der nicht gelesenen Quellen steht in
`shared/utils/closedSources.ts`, die Regel für die Anträge in
`docs/decisions/legal.md`.

## 3. Lizenz

| Quelle | Was gezeigt wird | Grundlage |
|---|---|---|
| RIS, Landesgesetzblätter | ob ein Gesetz aus Vorlage oder Antrag kam, die Nummer des Antrags, der Link | CC BY 4.0 |
| Register der Landtage | Titel, Nummer, Datum, Stand, Klubs eines Antrags, Link | je Register verschieden; was die Bedingungen sagen, steht in `docs/decisions/legal.md` (Tabelle der Register), der Wortlaut in `landtagsregister.md` |
| Text eines Antrags (nur für die Messung) | Zahl der Einheiten, die er nach der Einbringung gewinnt | § 7 Abs. 1 UrhG, falls ein amtliches Werk: **nicht belegt** |

**Ob ein Antrag von Abgeordneten ein amtliches Werk ist,** ist nicht belegt.
Walters Fußnote (`amtliche-werke-landesdokumente.md`) nennt
„Gesetzesmaterialien (Regierungsvorlagen, Ausschussberichte, Stenografische
Protokolle …)", nicht ausdrücklich Anträge. Ein Antrag von Abgeordneten ist
kein Werk einer Behörde im engeren Sinn; im Bund behandelt der Monitor
die Dokumente des Parlaments, Anträge eingeschlossen, als freie Werke. Ob das für
einen Antrag im Landtag ebenso trägt, ist ein Schluss, keine Fundstelle.
Trägt er nicht, deckt die Messung allein die Ausnahme für Text und Data
Mining (§ 42h UrhG).

Titel, Nummern, Daten und Klubs sind keine Werke; für sie stellt sich nur die
Frage des Datenbankrechts (§ 76c ff. UrhG). Davon ist offen, ob ein Landtag
„das Land" im Sinn der Landesgesetze zur Weiterverwendung ist
(`docs/decisions/legal.md`, „Open questions").

## 4. Was je Landtag gelesen wird

Stand der Leser vom 19.12.2026. „Wege" sind die Gesetze, bei denen das RIS
einen Antrag nennt; „zugeordnet" heißt, dass der Antrag im Register gefunden
wurde.

| Land | Gelesen | Anträge mit Gesetzesentwurf | Mit dem Gesetz verbunden | Eigenheit des Registers |
|---|---|---|---|---|
| Burgenland | ja | XXIII. GP: 13 | über die Nummer des Ausschussberichts, 7 von 9 Wegen | Zeitleiste bis zum Beschluss, beschlossener Text als PDF |
| Oberösterreich | ja | XXIX. GP: 46, nach dem Titel | alle 43 Wege | nennt keine Klubs; Sitzung je Lesung |
| Steiermark | ja | XIX. GP: 15 bis 39, nicht alle Kandidaten gelesen | 61 von 62 Wegen | abgeschlossene Anträge nur mit dem Wort „Abgeschlossen" |
| Vorarlberg | ja | 32. Periode: 13, 31. Periode: 50 | 54 von 55 Wegen | Antragstexte liegen auf `agi-imc.de`, den der Server nicht abfragt |
| Niederösterreich | nein | XX. GP: 70 von 258, nach dem Merkmal des Registers | über die LGBl-Nummer | nennt keine Klubs |
| Salzburg | nein | 17. GP: 42, 16. GP: 58 | 93 von 96 Wegen | zeigt den Stand nur bis zum Ausschussbericht |
| Wien | nein | 22. Wahlperiode: 23 | – | Ausgang nur über den zweiten Datensatz unter derselben Aktenzahl |
| Kärnten | kein Leser | – | – | unten |
| Tirol | kein Leser | – | – | unten |

Warum fünf Register nicht gelesen werden:

- **Niederösterreich:** Das Impressum des Landtags verlangt für jede
  Weiterverwendung eine schriftliche Genehmigung.
- **Wien:** Das Impressum der Stadt verlangt eine Zustimmung und nimmt die
  „offiziellen, kostenlosen Informationen" aus; ob die Infodat dazugehört,
  ist offen.
- **Salzburg:** Die Bedingungen verlangen keine Zustimmung. Das Register
  bleibt zu, bis der Maintainer entscheidet.
- **Kärnten:** Der Host schließt Programme aus. Es gibt auch kein Register,
  nur ein PDF je Sitzung. Das der 42. Sitzung (gelesen am 18.12.2026) führt
  14 Anträge „betreffend …", keinen mit einem Gesetzesentwurf, ohne Nummer
  und ohne Weg; ältere Listen sind nicht verlinkt.
- **Tirol:** Der Landtag erlaubt keinen automatisierten Zugriff (Antwort vom
  15.12.2026).

## 5. Wie viele Landesgesetze aus einem Antrag kamen

Gezählt durch `/api/laender/gesetze?gp=…` am 18.12.2026: die Gesetze, die der
Monitor keinem Entwurf zuordnet, nach dem Weg, den das RIS nennt (`routeOf`).
Die einem Entwurf zugeordneten Gesetze sind nicht nach Weg gezählt; die
Zahlen sind daher Untergrenzen. In der XXVII. GP des Bundes (24.10.2019 bis
23.10.2024) sind es mindestens 310 Landesgesetze aus einem Antrag.

| Land | Gesetze XXVII (2019–2024) | davon ohne zugeordneten Entwurf | aus Antrag | aus Vorlage | ohne Weg im RIS |
|---|---|---|---|---|---|
| Burgenland | 180 | 62 | 42 | 20 | 0 |
| Kärnten | 153 | 96 | 0 | 3 | 93 |
| Niederösterreich | 182 | 182 | 0 | 0 | 182 |
| Oberösterreich | 134 | 82 | 29 | 43 | 10 |
| Salzburg | 194 | 85 | 69 | 16 | 0 |
| Steiermark | 179 | 95 | 45 | 43 | 7 |
| Tirol | 222 | 222 | 0 | 0 | 222 |
| Vorarlberg | 115 | 115 | 48 | 65 | 2 |
| Wien | 136 | 136 | 77 | 0 | 59 |

Seit 24.10.2024 (XXVIII): Burgenland 15, Salzburg 19, Steiermark 17,
Vorarlberg 7, Wien 30 aus einem Antrag; Oberösterreich nennt keinen Weg mehr
(alle 10 ohne). Wien nennt nur Anträge; ein Wiener Gesetz ohne die Angabe ist
kein Beleg für eine Vorlage.

In Salzburg, dem einzigen Land, für das der Monitor „ohne Begutachtung"
belegt, sind 7 der 19 Antragsgesetze seit 2024 belegt ohne Begutachtung, 12
bleiben „nicht feststellbar".

## 6. Wie viel Text ein Antrag nach der Einbringung gewinnt

`pnpm corpus:land-antrag-fuellung`, Zeitraum ab 24.10.2024, gelaufen am
19.12.2026. Verglichen wird der Antrag, wie er eingebracht wurde, mit dem
Landesgesetzblatt und, wo das Register den beschlossenen Text verlinkt, auch
mit diesem.

| Land | Anträge | verbunden | verglichen | Ergebnis |
|---|---|---|---|---|
| Niederösterreich, Oberösterreich, Salzburg, Wien | – | – | 70 Paare | keine Einfügung, die eine Regel wäre; jede gelesene war ein Lesefehler. Niederösterreich, eingebracht → beschlossen: 0 von 19 |
| Burgenland | 16 | 10 | 8 | keiner mit 5 oder mehr eingefügten Einheiten; die drei kleineren von Hand gelesen: Nummerierung, ein aktualisiertes Zitat, ein Zuordnungsfehler. Eingebracht → beschlossen: 0 Einfügungen in 7 |
| Steiermark | 18 | 12 | 9 | zwei Anträge gewannen echte Regeln |
| Vorarlberg | 13 | 7 | 7 | ein Antrag gewann eine echte Regel |

Die drei Fälle, am eingebrachten Text von Hand geprüft:

- **Steiermark, EZ 814/1 → LGBl. Nr. 99/2025:** 18 Einheiten eingebracht, 14
  eingefügt, darunter ein viertes Gesetz (Korridorpension § 143a,
  Gehaltsobergrenze § 183 Abs. 2a, keine Erhöhung der Ruhebezüge im ersten
  Halbjahr 2026, Distriktsärzte).
- **Steiermark, EZ 535/1 → LGBl. Nr. 70/2025** (Geschäftsordnung): 12
  eingebracht, 5 eingefügt, darunter die Redezeit je Klub bei der Budgetrede
  und § 57 Abs. 7.
- **Vorarlberg, Beilage 153/2025 → LGBl. Nr. 11/2026**
  (Parteienförderungsgesetz): eingebracht nur die Aktualisierung des Zitats
  in § 13; kundgemacht dazu § 14 Abs. 5, der die erweiterten Ausnahmen vom
  Spendenbegriff auf Sachverhalte vor der Novelle erstreckt.

Was die Messung nicht sagt: ob im Ausschuss oder im Plenum eingefügt wurde
(der Ausschussbericht wird nicht gelesen), und ob eine Einfügung eine neue
Regel ist; das sagt erst das Lesen, wie im Bund
(`abaenderungsantraege-ohne-begutachtung.md`, 5.8).

Vorarlbergs Antragstexte holt nur das Messskript, unter Bedingungen des
Maintainers: nur https, nur der Pfad `/VLR/`, nur der Link einer im selben
Lauf gelesenen Seite.

## 7. Offene Fragen

- Ist ein Antrag von Abgeordneten im Landtag ein amtliches Werk nach § 7
  UrhG? (Abschnitt 3)
- Meint das RIS-Feld „Antrag" bei allen Ländern einen Initiativantrag von
  Abgeordneten, oder auch Anträge von Ausschüssen? Nicht belegt.
- Tragen die gezählten Antragsgesetze den Entwurf eines anderen Weges, wie im
  Bund ein Ministerialentwurf, der als Antrag kam? Nicht gezählt.
