# Umsetzungsplan: Initiativanträge in den Landtagen

**Stand 18.12.2026.** Plan zu `landtag-initiativantraege.md`, nach den
Entscheidungen des Maintainers vom 18.12.2026: **1A** (gebaut), **2A** (alle
lesbaren Register), **3A** (Anträge wie die Dokumente des Parlaments als
freie Werke; gezeigt werden Titel, Nummer, Datum, Stand und Klubs, der Text
nur gelesen, um zu messen), **4A** (die Messung, wie viel Text ein Antrag
nach der Einbringung gewinnt, in jedem Land mit Leser).

## Stand des Baus

| Schritt | Stand |
|---|---|
| 1A „Eingebracht von" auf allen Listen der Länder | gebaut, `6e8c400f` |
| 0 Gemeinsamer Teil (Typ, Zeile, Liste, Quellenseite) | offen |
| Steiermark | offen |
| Burgenland | offen |
| Vorarlberg | offen |
| Niederösterreich | offen |
| Salzburg | offen |
| Oberösterreich | offen |
| Wien | offen |
| Kärnten | gelesen 18.12.2026, kein Leser: ohne vorherige Anfrage erlaubt (Maintainer, `foundations.md`), aber das PDF der 42. Sitzung führt 14 Anträge „betreffend …", keinen mit einem Gesetzesentwurf, ohne Nummer und ohne Weg; ältere Listen verlinkt weder die Seite der Sitzungen noch die der Protokolle. Ein „Nicht im Monitor"-Satz statt Zeilen |
| Tirol | nicht gebaut: der Landtag erlaubt keinen automatisierten Zugriff (15.12.2026) |
| 4A Messung | offen, je Land nach seinem Leser |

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
