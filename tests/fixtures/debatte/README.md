# Debate and Parlamentskorrespondenz fixtures

Recordings of Parliament's detail JSON, nothing invented, cut on 2026-12-08
from the measuring tools' caches (`.cache/rv-latency`, `.cache/anhoerungen`,
`.cache/antraege`, `.cache/anliegen`, fetched there by their scripts).
Source pattern: `https://www.parlament.gv.at/gegenstand/{GP}/{ITYP}/{nr}?json=True`.

Each file keeps `content.gp_code`, `ityp`, `inr`, `correspondence` and
`phase`, each phase with its `name`, its own `correspondence` where it has
one, and its stages cut to `date`, `text`, `reden` and `fsth`. The speakers
are members of the Nationalrat, the Bundesrat and the government, named by
Parliament for their own speeches under CC BY 4.0 (history pages); they are
named on the site too (`docs/decisions/legal.md`, „A holder of public office
is named …"). No private person is in these files.

- `XXVII-I-1042.json` — 1042 d.B. XXVII (Elementarpädagogik): a debate in
  each chamber, four articles, the Bundesrat's one titled after another law.
- `XXVIII-I-526.json` — 526 d.B. XXVIII: a minister on the Regierungsbank
  („BM …"), names with `<sup>`, the arrival placed by its title.
- `XXVII-I-630.json` — 630 d.B. XXVII: the Bundesrat's debate with protocol
  pages and no speakers' table.
- `XXVIII-I-530.json` — 530 d.B. XXVIII: an article after the procedure („Ab
  Oktober in Kraft"), placed at no step.
- `XXVIII-A-149.json` — 149/A XXVIII: an erste Lesung with its Antragsteller.
- `XXVIII-I-98.json` and `XXVIII-BI-5.json` — the anonymised Anliegen
  fixtures of the same names (`tests/fixtures/anliegen/README.md`), with the
  speakers' tables, the debate stages' `fsth` and the articles of the real
  records added stage by stage; every other placeholder kept.

Licence: the history pages of Regierungsvorlagen, Anträge, Petitionen,
Bürgerinitiativen (CC BY 4.0); Volksbegehren: item data of a Beilage; the
Parlamentskorrespondenz's titles CC BY 4.0. No Stellungnahmen data.
