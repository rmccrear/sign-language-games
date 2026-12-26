# Security

What the app protects, how, and what was left as it is. Written after the
audit of December 24, 2026.

## What there is to protect

The app has no accounts, cookies or payments. What can be harmed:

- **The Fireworks key and quota.** `POST /story/generate` spends it on every call.
- **The D1 database.** Anyone can add a signer sample or a feedback message.
- **The player's browser.** The site asks for the camera.

## Protections in place

| Risk | Protection | Where |
| --- | --- | --- |
| Another website makes its visitors' browsers post to the API | A browser request must come from an allowed origin (403), and every POST must be `application/json` (415), which forces a CORS preflight | `guardPosts` in `apps/api/src/index.ts` |
| Huge request bodies | Bodies are counted as they stream in and refused past a cap: 32 KB story, 10 KB feedback, 300 KB sample | `readBodyText` in `apps/api/src/http.ts` |
| Flooding | Per-IP rate limits: story 10/min, samples 30/min, feedback 5/min (Cloudflare enforces these loosely, see `deploy.md`) | `apps/api/wrangler.jsonc` |
| A slow or stuck model call | 25 s timeout per call, at most 3 calls per request | `callFireworks` in `apps/api/src/fireworks.ts` |
| Player text steering the model (prompt injection) | Input is clipped and quoted; the reply must pass `validateScene`, and every field is cut to a fixed length | `parseStorySoFar`, `normalizeScene` |
| SQL injection | Every query uses bound parameters | `apps/api/src/index.ts` |
| Terminal escape codes in stored text, which is read with `wrangler d1 execute` | Control characters are stripped from feedback and refused in sample notes; the feedback page must look like a path | `packages/shared/src/feedback.ts`, `sample-validate.ts` |
| Leaking upstream details | Model and upstream errors are logged, not returned | `apps/api/src/index.ts` |
| Script injection in the web app | Content-Security-Policy without `unsafe-eval` or inline scripts; React escapes all text | `apps/web/public/_headers` |
| Clickjacking, MIME sniffing, feature abuse | `frame-ancestors 'none'`, `nosniff`, a Permissions-Policy that allows only the camera, HSTS | `apps/web/public/_headers`, `secureHeaders` in the API |
| MediaPipe's built-in usage logging, which posts to `odml.pa.googleapis.com` from each visitor's browser | Blocked by `connect-src` in the Content-Security-Policy; hand tracking works without it | `apps/web/public/_headers` |
| A tampered hand-tracking model | The download must match a pinned SHA-256 | `scripts/fetch-mediapipe.ts` |
| Model-written files that run by themselves | `fw-apply` refuses `.git`, `.github`, `.husky`, `.claude` and `node_modules` | `scripts/fw-apply.ts` |
| Outdated dependencies | Dependabot opens weekly update pull requests | `.github/dependabot.yml` |

Checked and found sound: no secrets in the repository or its history, secrets
kept out of git by `.gitignore`, the Fireworks key held as a Worker secret,
landmark-only uploads (no video or images), no IP addresses stored.

## Known limits

- **The API is public by design.** A script that sends no `Origin` header can
  still call it; only the rate limits stand in its way. A hard budget needs a
  Durable Object counter or Cloudflare Turnstile.
- **Rate limits are loose.** About 3 times the configured number gets through
  (measured, see `deploy.md`).
- **The database can be filled slowly.** One IP may store about 9 MB of
  samples a minute. Watch the D1 size; delete by `signer_id` if it is abused.
- **`minimatch` advisories** (2 moderate, through `expo` > `@expo/fingerprint`)
  cannot be fixed until Expo widens its range. It runs at build time only.
- **`style-src 'unsafe-inline'`** stays because react-native-web writes its
  styles into a `<style>` tag.

## When something changes

- New API origin: update `connect-src` in `apps/web/public/_headers`.
- New web origin: add it to `ALLOWED_ORIGINS` in `apps/api/wrangler.jsonc`.
- New MediaPipe model: update `MODEL_URL` and `MODEL_SHA256` together.
- Check dependencies: `bun audit`.
