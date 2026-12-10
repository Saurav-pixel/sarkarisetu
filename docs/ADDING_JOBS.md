# Adding or updating a job

1. Copy `docs/job-template.json` to `data/jobs/<short-name-with-dashes>.json`. The file name should match `slug`.
2. Fill it in **only from the official notification**. Leave a field empty rather than guessing.
3. Commit. The site rebuilds and publishes within about 2 minutes.

Field notes
- `state`: a key from `data/taxonomy.json` → `states` (`all-india` for central jobs).
- `qualifications`, `branches`: keys from `data/taxonomy.json`. These create the "jobs by qualification / branch" pages.
- `startDate`, `lastDate`: `YYYY-MM-DD`. Status (open / closing soon / closed) is worked out automatically.
- `age.relaxation`: years added to the maximum age per category (`obc`, `sc`, `st`, `pwbd`, `ews`, `bc`, `exsm`, `women`).
- `fee`: one row per category; `amount` is free text such as `₹100` or `Nil`.
- `ad.en`, `ad.hi`: the advertisement text. `ad.regional`: `{ "lang": "te", "text": "…" }` for the state's language (codes in `taxonomy.json` → `languages`).
- `links.notification`: direct link to the official PDF if you have it; otherwise the page points readers to `links.official`.
- `verifyNote`: anything uncertain or disputed. Shown in a yellow box.

Admit cards and results are added automatically. To add one by hand, add an entry at the top of `data/admit-cards.json` or `data/results.json`.
New recruitment notices found by the updater are collected in `data/leads.json` to be written up.
