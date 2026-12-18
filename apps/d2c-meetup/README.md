# TFC D2C Founders Meetup form (Worker `tfc-d2c-meetup`)

Live: https://tfc-d2c-meetup.everyai-com.workers.dev · `/qr` printable QR · `/?host=Name` host-assisted · `/admin` (Basic auth, any username; password `TFC_D2C_ADMIN_PASSWORD` in `~/.tfc-keys` on the Mac).

Questions live in `src/questions.js`. Exports: `/admin/export.csv`, `/admin/export.json`, `/admin/people.csv` (People of TFC shape: source "D2C Founders Meetup · 19 Dec 2026", category as tag).

Deploy: `npm i && npx wrangler d1 migrations apply tfc-d2c-meetup --remote && npx wrangler deploy` with an Every AI account token.
