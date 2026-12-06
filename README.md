# The Founding Co — People of TFC

Private, password-protected directory of everyone around TFC: one deduped record per person,
multiple categories, person pages with every source/event and notes, and a people ↔ events ↔ orgs graph.

Cloudflare Worker + D1 (Every AI account). No runtime dependencies; d3 from cdnjs for the graph.

## Data
Raw CSV exports contain PII and are **never committed** (`data/` and `*.csv` are gitignored).
Put the six source CSVs in `data/` and run:

```sh
npm run import    # writes data/seed.sql, prints counts per category
npm run migrate   # applies new migrations
npm run seed      # re-imports sheet rows; keeps everything edited in the app
```

Dedupe: email, then last-10-digit phone, then full name (or first name + same org).

Re-imports keep, per person (matched by email/phone/name): notes, tags, custom column values, LinkedIn candidate,
roles added in the app, and edited core fields (name, email, phone, organisation, LinkedIn, location). People added
in the app (`manual=1`, ids ≥ 1000000) are never touched. Renamed roles follow via `role_alias`.

## In the app
- Every cell is inline-editable; tags, roles and select columns are Notion-style multi-selects (type to create,
  ⋯ to rename / recolour / delete everywhere).
- `+` at the end of the header adds a column (text, number, select, multi-select, URL, date, checkbox); click a
  header to sort, filter, hide, rename, change type or delete.
- Filters: per column (header → Filter) or ⚲ Filter for the builder. Operators: is / is not / any of / none of
  (plus contains / empty for text); all filters combine with AND.
- Organisation is the person's own company only; titles and labels live in tags (migration 0003 moved them).
- Find LinkedIn (person page, or hover an empty LinkedIn cell): one TinyFish run on name + org + city; shows the
  candidate with a confidence and saves only when you press Confirm. Key: Secrets Store `tfc_tinyfish_api_key`.

## Deploy
```sh
npx wrangler secret put APP_PASSWORD
npm run deploy
```

## The Founding Co Toolkit codes
Each person page has a **The Founding Co Toolkit** section. Use it to issue a member's personal access code for the
members-only MCP server (everyai-com/tfc-toolkit), show whether they have one and when they last used it, and revoke it.
The code is shown once with a copyable onboarding message. It is never stored here; the toolkit keeps only a hash.
One live code per person (`directory_id = tfc-person-<id>`).

Setup, only once the owner approves giving codes to members:
```sh
# wrangler.toml [vars]: TOOLKIT_URL = "https://tfc-toolkit.everyai-com.workers.dev"
npx wrangler secret put TOOLKIT_ADMIN_KEY   # the toolkit's ADMIN_KEY
```
Without these, the section reads "isn't connected yet", and nothing is called.
