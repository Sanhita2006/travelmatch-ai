# TravelMatch AI (Virtual Travel Agent)

**Status: complete prototype. Works with local demo data by default; accounts and live flights switch on when you add keys.**

| Part | State |
|---|---|
| Database schema + Row Level Security (`supabase/schema.sql`) | Done. Applied twice and security-tested on a real PostgreSQL 16 (`supabase/rls_test.sql`, 8 checks pass). Supabase's own auth tables were stubbed locally, so run `rls_test.sql` once in your Supabase project too. |
| Optimization engine, 6 strategies, Travel DNA weights, explanations (`src/engine/`) | Done. Unit-tested (15 tests, `npm test`). |
| Smart Alternatives, Group Optimizer, Price Watch maths (`src/engine/`) | Done. Unit-tested. |
| Amadeus flight search on the server (`api/flights.js`) | Written and tested against a sample response shaped like Amadeus documentation. **Never run against the real Amadeus API** (no keys or internet in my sandbox). |
| Database access layer (`src/lib/db.js`), search + cache (`src/lib/search.js`) | Written. **Not run against a real Supabase project.** |
| Website screens (planner, 6 strategies, results tabs, Travel DNA, My Trips, Price Watch, Group, Destination, Account) | Built. Bundled and tested in a real browser in demo mode (45 checks). **Not run through `npm install` / `vite` here (no network)**, and not tested against a real Supabase or Amadeus. |
| Local demo mode | Without Supabase keys (or when signed out), trips, bookings, price alerts, groups, history and Travel DNA are saved in **this browser's localStorage**, with switchable demo profiles on the Account page. Not shared, not backed up. When you sign in to Supabase, saving switches to your account (demo data is not copied across). |
| `legacy-demo/index.html` | The earlier working demo website (demo data only, no accounts). Open it in a browser to see the full UI. |

Nothing here is deployed. I could not run `npm install` or `npm run build` (no network in my sandbox).

## Quick start (no keys needed)
1. Install Node.js 20+, then in this folder: `npm install`
2. `npm run dev` and open the address it prints. Without `.env` the app runs in local demo mode: everything works and trips are saved in your browser.

## Full setup
1. `npm install` (done above)
2. Supabase (free): create a project at supabase.com. SQL Editor > paste `supabase/schema.sql` > Run. Then paste `supabase/rls_test.sql` > Run: you should see PASS lines and no ERROR.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings > API).
4. Amadeus (free test tier): register at developers.amadeus.com, create an app, put the key and secret in `.env` as `AMADEUS_CLIENT_ID` / `AMADEUS_CLIENT_SECRET`. Keep `AMADEUS_ENV=test`.
5. Run the engine tests: `npm test`
6. Deploy on Vercel (free): push to a private GitHub repo (`.env` is git-ignored), import it in Vercel, add the same variables in Project Settings > Environment Variables.

## Honest limits
* Hotels, transport and activities are always **Demo data**. Only flights can be live, and only if Amadeus keys are set.
* Live flights have no star rating and no refund rules (the search API does not provide them), so they are scored without those factors.
* Price Watch cannot run in the background on free hosting. The plan is a "Check price now" button; no emails or notifications are sent.
