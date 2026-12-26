---
paths:
  - "server/utils/eu/{portalFeedback,portalService,haveYourSay}.ts"
  - "server/api/eu-recht/rueckmeldungen/**"
  - "app/components/eu/EuFeedback*.vue"
  - "app/utils/euFeedback*.ts"
  - "app/components/method/MethodEuRueckmeldungen.vue"
---

# Feedback on the Commission's portal

The list „Wer Rückmeldung gegeben hat": who is named, what is read and what
it shows. The portal's other rules: `docs/decisions/eu.md`. What an entry
holds, and the other areas: `docs/decisions.md`.

## Who is named, and what is never kept

- **Organisations are named, persons are counted** (maintainer;
  `namedOrganisationOf`). In doubt a sender is a person: any missing or odd
  field is counted. A row names an organisation only if all of this holds:
  - it is `PUBLISHED`, and its kind is one of the eight organisation kinds.
    `EU_CITIZEN`, `NON_EU_CITIZEN`, `OTHER` and any unknown kind are
    counted, never named;
  - it carries an organisation name;
  - a structural witness: the size is SMALL, MEDIUM or LARGE, or the row
    carries a Transparency Register number;
  - a name witness: no word of three letters or more of the sender's first
    name or surname (case and accents ignored) is a word of the
    organisation's name.

  Two witnesses, because sole traders carry their own name as the business
  name; every such case found by hand was MICRO.
- **The name must be a name, and only its head is shown.** A field with a
  number of five or more digits or an e-mail address is counted; the name is
  cut at the first „;", at a web address and at „Contact:" and its like; a
  head of more than 120 characters is a description, counted. Fields were
  found that held an identity number, or named a person in a sentence after
  the name. What remains possible is a person named inside the head in a
  form no test knows.
- **Any change to `namedOrganisationOf` is followed by a reading by hand of
  every name the rule newly shows,** through the built reader over whole
  windows, and bumps `FEEDBACK_READER_VERSION`.
- **`WITHINFO` and `ANONYMOUS` rows are named alike.** For an organisation
  the portal's own form publishes the organisation's details, its name
  included, either way; „anonymous" withholds the contact person's name.
  That person's name is read only for the name witness, inside the one
  function, and never copied into a result, a log, an error or a cache.
- **A contribution's text is dropped at the parser,** with its attachments,
  the login and the names: the parsed row has a fixed list of fields, and a
  test feeds all of them and finds none in the output. The page links each
  contribution on the portal instead (`contributionPageUrl`). „Statement
  texts are linked, never fetched or parsed" (`docs/decisions/legal.md`)
  stays as it is for Parliament.
- **A counted row keeps no date, no number and no link,** only its kind,
  whether it is published and its country. The two shapes are two types, so
  a counted row cannot carry them by mistake.
- **Names stay in memory, for six hours at most from the first page's read**
  (`FEEDBACK_NAMES_TTL_S`), and the API answers `Cache-Control: no-store`.
  Consent to publication can be withdrawn after a window has closed, so no
  name may outlive a restart or reach the disk or the fact store, closed
  windows included. `/datenschutz` states the six hours.
- **Rejected:** naming every row of an organisation kind (sole traders); the
  Parliament classifier `privacy.ts` as the witness. Built for Austrian
  submitter lines, it called most of these international names a person and
  missed real cases.

## How the list is read

- **The newest 1,000 are read when the block nears the viewport, more only on
  request, up to 5,000** (`EU_FEEDBACK_AUTO_PAGES`, `EU_FEEDBACK_MAX_PAGES`;
  `/datenschutz` states it). Requests grow with the window at 2.5 s a page,
  and the largest windows are campaigns of persons, who are only counted. So
  a higher automatic limit was rejected, and the portal is never asked with
  the page or ahead of a reader.
- **The endpoint is no proxy:** it answers only for a publication that is a
  window of the initiative named, and only in steps of five pages up to 50.
- **A step asks for at most five pages and starts from the step before**
  (`readFeedbackStep`), so it fits the endpoint's 30 s at the portal's pace.
  Where the step before is gone it begins again at page one and holds what
  five requests reach; catching up in one request was rejected for that
  limit.
- **When the portal's count moves between two reads, the repeated rows are
  skipped only after they were compared one by one** (`readOlder`,
  `readNewer`). `totalElements` is the only sign that the list moved, since
  a counted row keeps no number, and must not. What does not fit is read
  again from page one, once; a second misfit is „Gerade nicht abrufbar".
  Known blind spot: a withdrawal below the last row read, while another row
  arrives, counts a counted row at the seam twice.

## What the list shows

- **Until the automatic reading is complete, nothing counts, filters or
  orders** (`feedbackStageOf`): the named rows so far and the pager, no more.
  Over a part of the reading every figure would be wrong and change under
  the reader's eyes. Where the portal counts more than was read, the list
  says how many of how many.
- **One row per contribution, never merged by organisation** (maintainer):
  the reader wants to open contributions one by one. No order by a count,
  nothing „most active", and no figure stands for what a contribution
  achieved.
- **What is counted without a name closes the list as muted rows** without
  link or day, so that the tabs add up to the rows read.
  „Methode" says who is counted without a name.
- **The data knows no country, the view takes one** (`EU_MEMBER_STATE`): no
  member state in the reading, the endpoint or a cache key. Without one there
  is no chip „Aus <Land>", and nothing is said to be missing.
