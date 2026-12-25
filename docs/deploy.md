# Deploy & local infra

This app owns its deploy setup. It does **not** use the shared
`deploy-manage-infra` repo, its scripts, or its port registry.

## Live (Cloudflare, account subdomain `fooyinfighter`)

| Piece | URL | Config |
| --- | --- | --- |
| Web (Expo web, SPA) | https://sign-language-games-web.fooyinfighter.workers.dev | `apps/web/wrangler.jsonc` (Workers static assets) |
| Web, for sign.robertm.cc | https://sign-language-games.pages.dev | Cloudflare Pages project `sign-language-games` (direct upload) |
| API (Hono Worker) | https://sign-language-games-api.fooyinfighter.workers.dev | `apps/api/wrangler.jsonc` |

Cloudflare Pages is now part of Workers: `wrangler pages project create`
hands off to Workers (unless run with `--force`). So the main web app ships as a Worker with
`assets.directory = ./dist` and `not_found_handling = single-page-application`.
Expo web `output` is `"single"`. With `"static"`, the SPA fallback served the
home page's HTML for deep links, which caused a React #418 hydration error.

## Deploy

```bash
bun run deploy:api   # the Worker
bun run deploy:web   # export with the production API URL, then both web targets
```

`deploy:web` runs the three steps below. By hand:

```bash
# API
cd apps/api && bunx wrangler deploy

# Web (bake the API URL into the bundle)
cd apps/web && rm -rf dist && \
  EXPO_PUBLIC_API_URL=https://sign-language-games-api.fooyinfighter.workers.dev bunx expo export --platform web && \
  bunx wrangler deploy

# Same build to Pages, which serves sign.robertm.cc
cd apps/web && bunx wrangler pages deploy dist --project-name sign-language-games --branch main
```

Deploy the web build to **both** places, or the two addresses drift apart.

### sign.robertm.cc

The DNS for `robertm.cc` is on AWS Route 53. A Worker's custom domain needs its
zone on Cloudflare, but a classic Pages project accepts a subdomain through an
external CNAME, so this address has its own Pages project. It was created once
with `wrangler pages project create sign-language-games --production-branch main --force`.

One-time setup, in this order (a CNAME added first gives a 522 error):

1. Cloudflare dashboard → Workers & Pages → `sign-language-games` → Custom
   domains → Set up a custom domain → `sign.robertm.cc`.
2. Route 53 → `robertm.cc` zone → record `sign`, type `CNAME`, value
   `sign-language-games.pages.dev`.

Its origin must also be in `ALLOWED_ORIGINS` in `apps/api/wrangler.jsonc`.

One-time secret. This pipes the key from the Keychain and never displays it:

```bash
cd apps/api && security find-generic-password -s FireworksAI -a fireworks-api-key -w | bunx wrangler secret put FIREWORKS_API_KEY
```

## Signer samples (D1)

The "Contribute signs" mode (`/contribute`) posts landmark-only takes to
`POST /samples`, which writes to the D1 database `sign-language-games-samples`
(binding `DB`) and is rate-limited by `SAMPLE_LIMITER` (30/60s per IP). Bodies
are capped at 300 KB and validated by `validateSampleTake`. No IPs are
stored. `GET /samples/stats` returns counts per letter and label.

The database exists and its id is in `apps/api/wrangler.jsonc`. After adding
a migration, apply it before deploying the API:

```bash
cd apps/api && bunx wrangler d1 migrations apply sign-language-games-samples --remote
```

To start over in another Cloudflare account, create the database with
`bunx wrangler d1 create sign-language-games-samples` and put the printed
`database_id` in `apps/api/wrangler.jsonc`.

Local:

```bash
cd apps/api && bunx wrangler d1 migrations apply sign-language-games-samples --local
```

Data workflow:

```bash
bun scripts/export-samples.ts --remote          # -> samples/export-YYYY-MM-DD.jsonl (gitignored)
bun scripts/analyze-samples.ts samples/*.jsonl --camera-only
```

`analyze-samples.ts` also reads the browser's "Download my takes" JSON files.

To use the main real-hand evaluator (`scripts/eval-classifier.ts`), convert
the takes to its one-frame-per-line JSONL. Good takes only, every 5th frame,
`source` = anonymous signer id (`:sim` suffix for simulated takes):

```bash
bun scripts/export-samples.ts --remote --eval-out samples/contrib.eval.jsonl
bun scripts/analyze-samples.ts sign-samples-*.json --camera-only --eval-out samples/contrib.eval.jsonl
bun scripts/eval-classifier.ts samples/contrib.eval.jsonl
```
It re-scores the landmarks with the *current* classifier, so rerun it after
tuning thresholds in `classify.ts`.

## Feedback (D1)

The "Feedback" button on every screen posts to `POST /feedback`, which writes the
message, the screen's path and the time to the `feedback` table in the same D1
database. It is rate-limited by `FEEDBACK_LIMITER` (5/60s per IP), and no IPs are
stored. Apply the migrations (command above) before deploying the API.

Read the latest messages:

```bash
cd apps/api && bunx wrangler d1 execute sign-language-games-samples --remote --command "SELECT created_at, page, message FROM feedback ORDER BY created_at DESC LIMIT 50"
```

## Protection

- `/story/generate` is rate-limited per IP to **10 requests per 60s**
  (`STORY_LIMITER` binding) to protect the Nexus quota. The limiter runs
  before body validation, so rejected requests still count.
  - **Tested live (Dec 15):** it enforces, but loosely, as Cloudflare
    documents (per-location counters, synced asynchronously). From one IP,
    about 33 requests got through in the first 60s before the first 429.
    After that, responses mixed 400 and 429, and a 30-request parallel burst
    was mostly 429. It resets after the window.
  - Treat the real ceiling as **roughly 3× the configured limit**. For a
    hard cap (for example a daily per-IP budget), use a Durable Object
    counter.
- CORS allows only `ALLOWED_ORIGINS` (localhost, the live web origins) and
  `*.sign-language-games.pages.dev`.
- A browser request from any other origin is refused (403), and every POST
  must be `application/json` (415). Request bodies are capped.
- The web build ships security headers, including a Content-Security-Policy,
  from `apps/web/public/_headers`. Its `connect-src` names the API origin:
  **if the API moves, change it there too**, or the browser blocks every call.
- The full list is in [`security.md`](security.md).

## Local

| Service | Port | Command |
| --- | --- | --- |
| Worker API | `18090` | `bun run dev:api` (key in `apps/api/.dev.vars`, see README) |
| Expo web | `24680` | `bun run dev:web` |

## Not done yet

- A staging environment (it needs its own rate limiters and D1 database; see the note in `apps/api/wrangler.jsonc`)
- CI deploy on push to `main`
- A database for progress (still in localStorage; D1 holds only signer samples and feedback)
