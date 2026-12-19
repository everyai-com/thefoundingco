# TFC D2C Founders Meetup form (Worker `tfc-d2c-meetup`)

Live: https://tfc-d2c-meetup.everyai-com.workers.dev · `/qr` printable QR · `/?host=Name` host-assisted · `/admin` (Basic auth, any username; password `TFC_D2C_ADMIN_PASSWORD` in `~/.tfc-keys` on the Mac).

Questions live in `src/questions.js`. Exports: `/admin/export.csv`, `/admin/export.json`, `/admin/people.csv` (People of TFC shape: source "D2C Founders Meetup · 19 Dec 2026", category as tag).

Deploy: `npm i && npx wrangler d1 migrations apply tfc-d2c-meetup --remote && npx wrangler deploy` with an Every AI account token.

### Private results

The separate results Worker (wrangler.viewer.toml) opens directly at https://tfc-d2c-results.everyai-com.workers.dev/ after Cloudflare Access sign-in. The public meetup Worker retains Basic auth for the owner. Both use the same responses table.

Activation requires approval. Protect the entire results hostname with a dedicated self-hosted Access application using only One-time PIN and one Allow policy for abhi@thefounding.co and phanindra@thefounding.co. Remove any default broader policy. Set ACCESS_TEAM (team subdomain label) and ACCESS_AUD (this application's audience) as Worker secrets on tfc-d2c-results only. No owner password is needed there. Missing configuration denies access. Verify the approved hostname and denial on alternate origins before sharing.

Run `node --test viewer.test.js` locally. Build with `npx wrangler deploy --dry-run -c wrangler.viewer.toml`.
