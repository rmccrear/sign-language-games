# Deploy & local infra

This app owns its deploy setup. It does **not** use the shared
`deploy-manage-infra` repo, its scripts, or its port registry. Everything
needed to run and ship the app lives in this repo.

## Shape

| Piece | Where it runs | Name (planned) |
| --- | --- | --- |
| Web client (Expo web export) | Cloudflare Pages | `sign-language-games` |
| API (Hono) | Cloudflare Worker | `sign-language-games-api` (+ `-staging`) |
| Database | Neon Postgres via Hyperdrive | Neon project `sign-language-games`: branches `main` (prod), `dev` (local/staging) |
| AI story generation | Fireworks API, called from the Worker | secret `FIREWORKS_API_KEY` |

Hand tracking (MediaPipe) runs entirely in the browser, so no server inference
is needed.

## Local ports

These ports are chosen to avoid the sibling apps' ports:

| Service | Port | Command |
| --- | --- | --- |
| Worker API | `18090` | `bunx wrangler dev --port 18090` |
| Expo web | `24680` | `bunx expo start --web --port 24680` |

The web client reads `EXPO_PUBLIC_API_URL` (default `http://localhost:18090`).

## Environments

| Env | Worker | DB branch | Client |
| --- | --- | --- | --- |
| local | `wrangler dev` | Neon `dev` (or local Postgres) | Expo dev server |
| staging | `wrangler deploy --env staging` | Neon `dev` | Pages preview branch |
| production | `wrangler deploy` | Neon `main` | Pages `main` |

## Secrets

- **Local:** `.env.local` for the client and scripts, and `.dev.vars` for
  `wrangler dev`. Both are gitignored. Only `.env.example` is committed.
- **Deployed:** use `bunx wrangler secret put <NAME> [--env staging]` for
  `FIREWORKS_API_KEY`. The database connection goes through a Hyperdrive
  binding in `wrangler.jsonc`, not a secret.
- Never put a secret in an `EXPO_PUBLIC_*` variable, because those ship to the
  browser.

## Deploy flow

Planned, using GitHub Actions in this repo:

1. Push to `main` runs CI: `bun install --frozen-lockfile`, typecheck,
   `bun test`.
2. If CI passes:
   - API: `bunx wrangler deploy`
   - Web: `bunx expo export --platform web`, then
     `bunx wrangler pages deploy dist --project-name sign-language-games`
3. DB migrations run as an explicit step (`bun run db:migrate`) against the
   target Neon branch, never automatically on deploy.

## First-time setup checklist

- [ ] `git init` and create the GitHub repo
- [ ] Scaffold the Bun workspace (Expo client + Worker API)
- [ ] `bunx wrangler login`
- [ ] Create the Neon project and the `dev` branch, then create a Hyperdrive
      config for each environment
- [ ] Create the Pages project
- [ ] Add the GitHub secret `CLOUDFLARE_API_TOKEN` (you do this) and the Worker
      secret `FIREWORKS_API_KEY`
