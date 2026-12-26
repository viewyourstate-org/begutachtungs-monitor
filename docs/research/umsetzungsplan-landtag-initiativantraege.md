# Umsetzungsplan: Initiativanträge in den Landtagen

**Stand 19.12.2026.** Plan zu `landtag-initiativantraege.md`, nach den
Entscheidungen des Maintainers vom 18.12.2026: **1A** (gebaut), **2A** (alle
lesbaren Register), **3A** (Anträge wie die Dokumente des Parlaments als
freie Werke; gezeigt werden Titel, Nummer, Datum, Stand und Klubs, der Text
nur gelesen, um zu messen), **4A** (die Messung, wie viel Text ein Antrag
nach der Einbringung gewinnt, in jedem Land mit Leser).

Nutzungsbedingungen (Entscheidung des Maintainers, 19.12.2026): Die
Bedingungen Niederösterreichs und Wiens verlangen für die Weiterverwendung
eine Zustimmung, Salzburg und das Land Steiermark behalten sich Rechte vor.
Die Leser gehen nach 3A ohne vorherige Anfrage in Betrieb; die Landtage
Niederösterreichs, Wiens, Salzburgs und der Steiermark werden danach um
ihre Zustimmung gebeten. `/quellen` nennt die Anfrage nicht.

**24.12.2026:** Gelesen werden nur noch die Register der Steiermark und Vorarlbergs; die übrigen fünf erst, wenn ihr Landtag gefragt ist (so die Regel bis 26.12.2026).

**26.12.2026:** Gelesen werden auch wieder die Register des Burgenlands und Oberösterreichs. Gefragt wird, wo die Bedingungen eine Zustimmung verlangen (`docs/decisions/foundations.md`, „A publisher is asked where …").

## Stand des Baus

| Schritt | Stand |
|---|---|
| 1A „Eingebracht von" auf allen Listen der Länder | gebaut, `6e8c400f` |
| 0 Gemeinsamer Teil (Typ, Zeile, Liste, Quellenseite) | gebaut: Vertrag, Dienst mit Zuordnung, `/api/laender/antraege`, Zeilen auf den Listen der Länder, eine Seite je Antrag (`/entwuerfe/<land>/antrag/<id>`), Leser eingetragen (`d66f0e10`); live geprüft 19.12.2026: Salzburg 23 Anträge, 18 zugeordnet, Wien 32 und 30. `/quellen`, `/datenschutz`, `/ueber` als Vorschlag beim Maintainer |
| Steiermark | gebaut (`0cc1fba0`): XIX. GP 15 bis 39 Anträge mit Gesetzesentwurf (nicht alle Kandidaten gelesen); abgeschlossene Anträge mit dem Wort des Registers („Abgeschlossen“); 61 von 62 Wegen im RIS zugeordnet |
| Burgenland | gebaut (`27aaae7a` mit Anpassung): XXIII. GP 13 Anträge mit Gesetzesentwurf; Zuordnung über die Nummer des Ausschussberichts, 7 von 9 |
| Vorarlberg | gebaut (`c24bbc1e`): 32. Periode 13, 31. Periode 50; 54 von 55 Wegen zugeordnet; Antragstexte auf `agi-imc.de`, nicht auf der Liste der Hosts |
| Niederösterreich | gebaut (`c86b3a79`): XX. GP 70 von 258 mit Gesetzesentwurf (Merkmal des Registers); keine Klubs im Register; Zuordnung über die LGBl-Nummer |
| Salzburg | gebaut (`0da34ed0`): 17. GP 42, 16. GP 58; 93 von 96 Wegen zugeordnet; Stand nur bis zum Ausschussbericht |
| Oberösterreich | gebaut (`0f553205`): XXIX. GP 46 nach Titel; alle 43 Wege zugeordnet; keine Klubs im Register; Sitzung je Lesung |
| Wien | gebaut (`98403c8f`): 22. Wahlperiode 23, alle mit Gesetzesentwurf; Ausgang über den zweiten Datensatz unter derselben Aktenzahl |
| Kärnten | gelesen 18.12.2026, kein Leser: ohne vorherige Anfrage erlaubt (Maintainer, `foundations.md`), aber das PDF der 42. Sitzung führt 14 Anträge „betreffend …", keinen mit einem Gesetzesentwurf, ohne Nummer und ohne Weg; ältere Listen verlinkt weder die Seite der Sitzungen noch die der Protokolle. Ein „Nicht im Monitor"-Satz statt Zeilen |
| Tirol | nicht gebaut: der Landtag erlaubt keinen automatisierten Zugriff (15.12.2026) |
| 4A Messung | gebaut (`61246a9b`, `pnpm corpus:land-antrag-fuellung`), gelaufen für den Zeitraum ab 24.10.2024: Niederösterreich, Oberösterreich, Salzburg, Wien verglichen (70 Paare); keine Einfügung, die eine Regel wäre, jede gelesene war ein Lesefehler; Niederösterreich eingebracht → beschlossen 0 von 19. Burgenland und Steiermark gemessen am 19.12.2026, nach drei Leserkorrekturen, die die Messung fand (`e41df9f0` leerer Schritt einer Zeitleiste, `27cb38c2` Lesen endet am Zeitraum, alte Seitenform als „Nicht lesbar“; `39e882a9` der Text eines steirischen Antrags über seinen Dateinamen). Burgenland: 16 Anträge, 10 mit Gesetz verbunden, 8 verglichen; keiner mit 5 oder mehr eingefügten Einheiten, die drei kleineren von Hand gelesen: Nummerierung, ein aktualisiertes Zitat, ein Zuordnungsfehler; eingebracht → beschlossen 0 Einfügungen in 7. Steiermark (mit dem Word-Leser aus `main`): 18 Anträge, 12 verbunden, 9 verglichen; **zwei Anträge gewannen echte Regeln**, am eingebrachten Text von Hand geprüft: EZ 814/1 → LGBl. Nr. 99/2025 (18 Einheiten eingebracht, 14 eingefügt, ein viertes Gesetz neu: Korridorpension § 143a, Gehaltsobergrenze § 183 Abs. 2a, keine Erhöhung der Ruhebezüge im ersten Halbjahr 2026, Distriktsärzte), EZ 535/1 → LGBl. Nr. 70/2025 (Geschäftsordnung: 12 eingebracht, 5 eingefügt, darunter Redezeit je Klub bei der Budgetrede und § 57 Abs. 7). Wo eingefügt wurde, Ausschuss oder Plenum, sagt die Messung nicht: der Bericht des Ausschusses wird nicht gelesen. Vorarlberg gemessen am 19.12.2026, die Texte auf `agi-imc.de` nur durch das Messskript (`26a076bc`, Entscheidung des Maintainers: nur https, nur `/VLR/`, nur der Link einer im selben Lauf gelesenen Seite; die Liste der Hosts des Servers bleibt): 63 Anträge gelesen, 13 im Zeitraum, 7 verbunden, 7 verglichen; 6 ohne Einfügung, eine **echte Regel** in Beilage 153/2025 → LGBl. Nr. 11/2026 (Parteienförderungsgesetz): eingebracht nur die Aktualisierung des Zitats in § 13, kundgemacht dazu § 14 Abs. 5, der die erweiterten Ausnahmen vom Spendenbegriff auf Sachverhalte vor der Novelle erstreckt; am eingebrachten Text von Hand geprüft. Die 50 Anträge vor dem Zeitraum liest der Leser mit, weil er ganze Perioden liest (kein Fehler, nur Anfragen) |

## 0. Gemeinsamer Teil

- **Typ** `LandAntrag` in `shared/types/laender.ts`: Land, Periode, Nummer
  (wie der Landtag sie schreibt), Titel, Datum der Einbringung, Klubs (wie
  das Register sie nennt, nie Abgeordnete: `legal.md`, „A holder of public
  office is named …" erlaubt Namen nur für die eigene Handlung; die Zeile
  nennt Klubs wie im Bund), Stand (`open`, `committee`, `decided`,
  `rejected`, `withdrawn`, `promulgated`, `unknown`), Link, die
  LGBl-Nummer, wo das Register sie nennt.
- **Nur Gesetzesanträge.** Ein Antrag ist eine Zeile nur, wo er einen
  Gesetzesentwurf trägt; das Register oder der Titel muss es sagen
  („Gesetz, mit dem …", der Typ, das Kästchen „nur Gesetze"). Wo es nicht
  zu sagen ist, keine Zeile und ein Satz.
- **Eine Zeile je Gegenstand**, wie im Bund (`joinAntragLaws`): ein Antrag,
  der Gesetz wurde, ist die Zeile seines Gesetzes; verbunden über die
  Nummer, die das RIS im Feld „Antrag" nennt (`routeOf`), sonst über die
  LGBl-Nummer, die das Register nennt. Ohne beides stehen beide Zeilen,
  und nichts wird geraten.
- **Die Liste:** `/api/laender/antraege?land=…&gp=|landtag=`, je Land ein
  Leser in `server/utils/laender/antraege/<land>.ts`, mit Gate (Zahl, die
  das Register nennt, oder Kopf der Liste), über die Session und das Tempo
  des Landes (`laender/session.ts`, `SitePacer`). Zeilen unter
  „Eingebracht von: Klubs", unter „Entwurf: ohne" und „mit und ohne",
  Station „Landtag" bis zum Beschluss.
- **Eine Seite je Antrag** (`lists.md`: „Every law gets a page; no row
  links out"): die kleinste Detailseite im Gerüst aller Seiten
  (`DetailPage`, Skill `detail-pages`), Kopf mit Art und Nummer, die
  Zustandskarte, ein Rahmen mit Eingebracht, Klubs, Zuweisung, Stand und
  dem Link zum Landtag; ein Antrag, der Gesetz wurde, leitet auf die Seite
  seines Gesetzes (301).
- **Was fehlt, wird gesagt:** ein Land ohne Leser, ein Register, das nicht
  antwortet, ein Antrag ohne lesbaren Stand (`shared/utils/gaps.ts`).
- **Je Land mit Leser:** eine Fixture der Antwort (einmal über
  `scripts/lib/http.ts` geholt, gespeichert), Tests, eine Zeile in
  `docs/decisions/watch.md`, die Zelle in `/datenlage`, ein Abschnitt auf
  `/quellen`. Der Wortlaut auf `/quellen` geht vor dem Commit mit altem und
  neuem Text an den Maintainer.

## Reihenfolge und was je Land zu lesen ist

1. **Steiermark:** PALLASTs REST-Suche mit `type` für den selbständigen
   Antrag, wie die Suche nach Begutachtungen (`STMK_SEARCH_BODY`); der
   Beschluss unter derselben EZ ist schon lesbar (`stmkLandtag.ts`). Tempo:
   eine Anfrage je zehn Sekunden, zwei Stunden Pause nach einer 403.
2. **Burgenland:** die Domino-Ansicht „Vorlagen — nach Zahl", Vorlagenart
   „Klubvorlagen"; die Zeitleiste eines Gegenstands nennt Ausschuss,
   Beschluss, Abstimmung und den beschlossenen Text.
3. **Vorarlberg:** LIS, Typ „Selbstständiger Antrag"; Status und LGBl-Nummer
   am Eintrag.
4. **Niederösterreich:** `?q=typ:IA` mit Periode, die Trefferliste sagt, ob
   ein Gesetzesentwurf; die Historie am Gegenstand. `robots.txt` sperrt
   `/*tx_parliament*`: nur die Suchzeile (GET), nicht das Formular.
5. **Salzburg:** LPI, `artId=10`; der Ausgang nur über den
   Ausschussbericht, der die Beilagennummer nennt. `robots.txt` vorher
   lesen (antwortete im Dezember 503).
6. **Oberösterreich:** Typ IA; die Seite eines Antrags ist nicht erreicht
   (`landtagsregister.md`); zuerst klären, ob der Stand aus der Liste
   (Filter „Art des Beschlusses") zu lesen ist.
7. **Wien:** Infodat, Typ „Initiativantrag", Landtag; „Erledigung" am
   Vorgang.
8. **Kärnten:** kein Leser (Stand des Baus).

## 4A. Die Messung

Wie `scripts/corpus/antragFuellung.ts`: die Einheiten des Antrags wie
eingebracht gegen den beschlossenen Text, durch die Leser und den
Vergleich der Länder (`landLawDiffService`), je Land ein Skript-Lauf,
Ausgabe in `.cache/`, nicht im Produkt. Texte: Burgenland Antrag und
Beschluss als PDF am Gegenstand; Steiermark Antrag (Beilage) und Beschluss
(Word, `text/docxText.ts`); die anderen gegen die Kundmachung im RIS. Was
die Zahl nicht sagen kann, wie im Bund: ob eine Einfügung eine neue Regel
ist (Memo 5.8). Gelesene Proben je Land.

## Was dieser Plan nicht tut

- Keine Abgeordneten mit Namen, keine Begründungstexte auf der Seite.
- Keine Stellungnahmen zu Anträgen der Landtage.
- Keine Anfrage an Tirols Landtagsevidenz.
