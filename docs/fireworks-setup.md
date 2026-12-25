# Fireworks Ultra-Fast Buildathon setup

Event: Dec 14–20, 2026, online. **Submissions are due Sun Dec 20,
8:59 PM PST (Mon Dec 21, 04:59 UTC)** on HackerSquad (a working project plus a
demo video narrated by a human; AI voiceovers are ineligible). Rules:
<https://ultra-fast-buildathon.fireworks.ai/rules> · Help: <https://discord.gg/fireworks-ai>

Registering gives **7 days of Nexus Pro free**, or $40 in credits if you
already had a Nexus account. The free days come as a **coupon code emailed
on Dec 14** to your registered address. Redeem it at nexus.fireworks.ai,
signed in with that **same email**. An old Fireworks *Platform* account
(app.fireworks.ai) with no balance shows as "suspended" during
`nexus login`, so don't sign in with that account.
The rules require a new project started during build week, which this repo is.

Your hackathon usage covers two separate things:

## 0. Claude as orchestrator, Fireworks as workers (what we use)

Claude Code stays on its normal Anthropic setup. All Nexus harnesses are
`off`; don't run `nexus claude`. Claude delegates bulk or fast work to
Fireworks by calling [`scripts/fw.ts`](../scripts/fw.ts):

```bash
bun scripts/fw.ts "Draft 4 intent-distinct story choices for ..."
bun scripts/fw.ts --json --system "Reply as JSON" "..."
echo "long prompt" | bun scripts/fw.ts
bun scripts/fw.ts --file prompts/scene.md
```

- The key comes from the macOS Keychain item that `nexus login` created
  (service `FireworksAI`), or from `$FIREWORKS_API_KEY`. It's never printed or
  written to disk.
- Model `auto` (Nexus Auto) is the only model on the hackathon Pro plan. It
  picks a model per request, for example an `-ultrafast` DeepSeek.
- Stdout is the reply. Stderr shows the model, token counts, and latency.
- The Nexus key expires with the free week (**Dec 22**).

Good jobs to delegate: drafting story scenes and choices, generating lesson
tips and content variations, test fixtures, and second-opinion reviews.

## 1. Coding agent: Claude Code on Fireworks (Nexus), not used here

Prerequisites: Node 22+ (you have 24) and Claude Code 2.1.242+ (you have 2.1.327).

```bash
curl -fsSL https://nexus.fireworks.ai/install.sh | bash
```

```bash
nexus login
```

Then start Claude Code through Nexus from this folder:

```bash
nexus claude
```

You can also choose a model, for example `nexus claude --model auto`.

- On **Pro** (the free hackathon plan), use `auto` (Nexus Auto). Direct
  open-model IDs such as `glm-latest` are listed as Enterprise-only on the plans
  page, so they may fail with `404 Model id not found`.
- `nexus claude` needs no settings file. A manual alternative is to put
  `ANTHROPIC_BASE_URL=https://api.fireworks.ai/inference` and
  `ANTHROPIC_AUTH_TOKEN=<fw key>` in `~/.claude/settings.json` `env`. Don't put
  that in this repo's `.claude/settings.json`, because the key would get
  committed.
- Claude Code's `/model` picker does not list hand-configured Fireworks models.

### Ultra-fast booster (optional, up to 8× faster)

Daily challenges post Dec 15–19 at 17:00 UTC on
<https://ultra-fast-buildathon.fireworks.ai/get-ultra-fast>. Do the challenge
post on LinkedIn or X, then submit the link and a screenshot before 23:00 UTC
to be included in that day's review. Ultra-fast is usually enabled by the next
day, and you get an email.

## 2. App runtime: Fireworks API from our backend

Used for **AI story generation** in Sign Stories. Fireworks is OpenAI-compatible,
so the regular `openai` SDK works:

```ts
import OpenAI from "openai";

const fireworks = new OpenAI({
  apiKey: env.FIREWORKS_API_KEY,               // server-only secret
  baseURL: env.FIREWORKS_BASE_URL,             // https://api.fireworks.ai/inference/v1
});

const res = await fireworks.chat.completions.create({
  model: env.FIREWORKS_MODEL,                  // "auto" on Nexus Pro
  messages: [/* story-scene prompt */],
  response_format: { type: "json_object" },
});
```

- Base URLs: OpenAI-style `https://api.fireworks.ai/inference/v1`,
  Anthropic-style `https://api.fireworks.ai/inference`.
- Auth: `Authorization: Bearer $FIREWORKS_API_KEY`.
- Get the key from `nexus login` or Settings at <https://nexus.fireworks.ai>.
  Platform keys from app.fireworks.ai don't carry the Nexus plan.
- Local: put the key in `apps/api/.dev.vars` (gitignored), which the Worker reads. The `scripts/fw*.ts` tools read `$FIREWORKS_API_KEY` or the Keychain instead. Deployed: store it as a
  Worker secret with `bunx wrangler secret put FIREWORKS_API_KEY`. **Never** use an
  `EXPO_PUBLIC_` variable for it, because that would ship the key to browsers.
- The docs don't explicitly confirm that Nexus keys may be used from a deployed
  app backend. That's fine for a hackathon demo, but check the terms before
  wider use.
