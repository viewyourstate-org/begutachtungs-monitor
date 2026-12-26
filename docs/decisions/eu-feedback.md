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
  `namedOrganisationOf`, whose comment holds every test). In doubt a sender
  is a person: any missing or odd field is counted, and citizens, „Sonstige"
  and unknown kinds are never named. An organisation is named only with two
  witnesses, since sole traders carry their own name as the business name: its
  size (SMALL or above) or its Transparency Register number, and no word of
  the sender's own name in the organisation's. A name field that holds a long
  number, an e-mail address or a description is counted, and of any other only
  the head is shown: a person can be named after it.
- **Any change to `namedOrganisationOf` is followed by a reading by hand of
  every name the rule newly shows,** through the built reader over whole
  windows, and bumps `FEEDBACK_READER_VERSION`.
- **`WITHINFO` and `ANONYMOUS` rows are named alike.** For an organisation
  the portal's own form publishes the organisation's details, its name
  included, either way; „anonymous" withholds the contact person's name.
  That person's name is read only for the name witness, inside the one
  function, and never copied into a result, a log, an error or a cache.
- **A contribution's text is dropped at the parser** (maintainer), with its
  attachments, the login and the names: the parsed row has a fixed list of
  fields. The page links each contribution on the portal instead
  (`contributionPageUrl`).
- **A counted row keeps no date, no number and no link** (maintainer;
  `FeedbackRow`), only its kind, whether it is published and its country:
  with one of them a person could be singled out.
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
  `/datenschutz` states it), never with the page or ahead of a reader. A
  higher automatic limit was rejected: requests grow with the window at 2.5 s
  a page, and the largest windows are campaigns of persons, who are only
  counted.

The steps, and what happens when the list moves between two reads:
`portalFeedback.ts`, `portalService.ts`.

## What the list shows

- **One row per contribution, never merged by organisation** (maintainer):
  the reader wants to open contributions one by one. No order by a count,
  nothing „most active", and no figure stands for what a contribution
  achieved.

When the list counts and filters, and how the counted rows close it:
`app/utils/euFeedback.ts`.
