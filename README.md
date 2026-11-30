# The Founding Co — People of TFC

Private, password-protected directory of everyone around TFC: one deduped record per person,
multiple categories, person pages with every source/event and notes, and a people ↔ events ↔ orgs graph.

Cloudflare Worker + D1 (Every AI account). No runtime dependencies; d3 from cdnjs for the graph.

## Data
Raw CSV exports contain PII and are **never committed** (`data/` and `*.csv` are gitignored).
Put the six source CSVs in `data/` and run:

```sh
npm run import    # writes data/seed.sql, prints counts per category
npm run migrate   # first time only
npm run seed      # replaces all people/categories/appearances (notes are reset!)
```

Dedupe: email, then last-10-digit phone, then full name (or first name + same org).

## Deploy
```sh
npx wrangler secret put APP_PASSWORD
npm run deploy
```
