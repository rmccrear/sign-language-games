# Sign Language Games

A gamified ASL (American Sign Language) learning app. Learners watch a sign,
practice it in front of their webcam, and then **use it to play**: their signs
are the controller that drives stories, quests, and mini-games.

Built for the Fireworks **Ultra-Fast Buildathon**. It grows out of the
`sign-lang-learners` prototype (Expo + MediaPipe + branching story) and uses the
deploy pattern from `Lingua-Lens-Explorer` (Cloudflare Worker API + Neon +
static web build).

---

## The core idea: your hands are the controller

Most sign-language apps stop at flashcards. Here, every sign you learn becomes
a **move you can make in a game**. You don't press button A, you *sign* A. A
correct sign moves the story forward, and a sloppy one makes the game ask you
to try again.

The learning loop follows **PPP** pedagogy, and each stage is a game mode:

| Stage | Game mode | What the player does |
| --- | --- | --- |
| **Present** | 🎬 *Sign Cards* | Watch a short video of the sign, read a tip, and flip the card to "learned". |
| **Practice** | 🎯 *Hold It!* | Make the sign on webcam. MediaPipe tracks the hand in the browser, and holding the correct handshape for about a second scores a hit. |
| **Produce** | 📖 *Sign Quest* | A branching story where every choice is a sign. Signing **A/B/C/D** (later whole words) picks what your character says or does. |

## Game modes

### 1. Sign Quest (flagship)
An interactive story where you are the main character. Each scene shows a
situation and four choices, and each choice is a **different intent** (ask for
help, express a need, give directions, leave politely), never four ways of
saying the same thing. You sign the choice to make it.

- Scenes start with letters `A`–`D`, then unlock word signs (`HELLO`,
  `HUNGRY`, `BUS`, `NORTH` …).
- **Genres:** the player picks Fantasy, Space, Mystery, Spooky or Everyday.
  Each has its own bundled story (an opening and four endings to collect).
- **AI story generation (Fireworks):** an LLM drafts new scenes in the chosen
  genre. The setting, goal and tone live in `apps/api/src/genre-briefs.ts`. The
  four choices must have distinct intents.
- **New options every scene:** after an ending, the story continues with a
  generated scene that follows on from the last choice and moves the plot
  forward. The client sends the last turn and the options already shown, and
  the API rejects a scene that repeats one.
- **Letter cues:** each choice's sentence highlights a word starting with its
  own letter ("B for Boo"), so the sign has something to stick to.
- Endings are collectible, so players go back to the start to find every branch.

### 2. Hold It! (practice arcade)
Short, timed rounds: a letter appears and you sign it before the timer runs
out. A stable sign earns full points. Fast streaks build a combo multiplier.

### 3. Spell Sprint
Fingerspell short words letter by letter (`C-A-B`, `B-A-D`). This trains the
transitions between handshapes, not only single static poses.

### 4. Daily Sign
One new sign per day plus a 60-second review of older ones (spaced
repetition), which keeps the streak going.

## Progression & rewards

- **XP** for every lesson watched, sign held, and story choice made.
- **Streaks** for daily play, with a streak freeze earned from perfect rounds.
- **Sign Deck:** a collection of every sign you have learned, with mastery
  levels (Seen → Practiced → Fluent) based on recent accuracy.
- **Unlocks:** new story chapters open as your deck grows, so the reward for
  learning is more game to play.
- **Badges:** first story ending, 10-day streak, alphabet complete, and so on.

## Design rules

- **Signs are verbs, not quiz answers.** Every sign the player makes should
  *do* something in the game.
- **Choices are intent-distinct.** Story options must differ in meaning, not
  just wording.
- **Grade only what's asked.** The recognizer checks only the target sign or
  the current scene's four choices, never the whole alphabet at once. This
  keeps it fast and forgiving.
- **Grade in context.** A webcam reliably tells handshape *families* apart
  (fist, flat, round …), but not the small differences inside one (A / S / T
  / E). When the game knows which letter should come next, a hand in the
  right family counts as **close**: it is accepted and coached ("Close! That
  looked like A. Tuck your thumb between …"). Only **exact** signs build
  mastery. Readers of fingerspelling use context the same way. While a word
  is being spelled, the candidate words narrow what is expected next, like
  autocomplete.
- **Grading stays on the device.** Webcam frames never leave the browser.
  MediaPipe Hand Landmarker plus explainable rule-based classifiers, with
  k-NN on landmarks as a later upgrade.
- **Respect Deaf culture.** Lesson videos come from fluent signers, and the
  app is clear that it is a starting point, not a replacement for Deaf-led
  instruction.

## MVP scope (hackathon)

1. Sign Cards for `A`–`D` (video + tip).
2. Hold It! with webcam grading for `A`–`D` (web only).
3. One Sign Quest chapter with branching, driven entirely by signs.
4. AI-generated bonus scene via Fireworks, validated to four intent-distinct
   choices that use only known signs.
5. XP + streak + Sign Deck, saved per user.

Stretch: word signs, Spell Sprint, leaderboard, crowdsourced sign videos.

## Planned stack & deploy

Modeled on `Lingua-Lens-Explorer`:

| Piece | Tech | Deploy |
| --- | --- | --- |
| Tooling | **Bun** workspaces: package manager, script runner, `bun test` | `bun install --frozen-lockfile` in CI and builds |
| Client | Expo + Expo Router (React Native Web) | Static web build on Cloudflare Pages |
| API | Hono on a Cloudflare Worker | `wrangler deploy` (staging / production envs) |
| DB | Neon Postgres (`main` = prod, `dev` = local) via Hyperdrive | Neon |
| Hand tracking | MediaPipe Hand Landmarker (in browser) | ships with client |
| Lesson video | Cloudinary | Cloudinary |
| AI story gen | Fireworks AI (OpenAI-compatible API), called from the Worker | Worker secret `FIREWORKS_API_KEY` |

This app owns its deploy setup and doesn't use the shared
`deploy-manage-infra` repo. See [docs/deploy.md](docs/deploy.md) for
environments, ports, secrets, and the deploy flow.

Bun is the package manager and script runner, unlike the pnpm used by the
sibling apps. Code still *runs* elsewhere: the API runs on Cloudflare's
`workerd` runtime, not Bun, and Expo's Metro bundler runs under Node. Bun is
the outer tooling (`bun install`, `bun run`, `bunx expo`, `bunx wrangler`,
`bun test`). Avoid `Bun.*` APIs in Worker or client code.

The API key stays on the server (Worker secret / `.env.local`). It is never
put in an `EXPO_PUBLIC_*` variable.

## Building with Fireworks (hackathon setup)

See [docs/fireworks-setup.md](docs/fireworks-setup.md) for two separate
things:

1. **Coding agent:** running Claude Code on Fireworks models through Nexus,
   using the hackathon's free usage.
2. **App runtime:** calling Fireworks from the API for story generation.

## Buildathon disclosures

**New project.** This repository was created on Dec 15, 2026, during the
Fireworks Ultra-Fast Buildathon build period (Dec 14–20). All code here was
written during the event.

**Prior work (credited).**
- The concept builds on my earlier, unpublished prototype `sign-lang-learners`
  (planning doc dated Mar 2026). That includes the PPP learning flow (Present →
  Practice → Produce), webcam grading of A–D with MediaPipe, and a branching
  story where you sign A–D to choose. The prototype's opening scene (a station
  cafe with hungry / north / bus / hello choices) was reused as the first story
  scene in `packages/shared`, and the A–D signing tips in `lessons.ts` are
  adapted from it. No prototype code was copied. This repo is a
  fresh implementation.
- The deploy shape (Cloudflare Worker + Pages + Neon) follows my other app,
  `Lingua-Lens-Explorer`. No code was copied.

**AI assistance (material).**
- **Claude Code** (Anthropic) acted as orchestrator. It wrote the docs, the
  Fireworks tooling in `scripts/`, the task specs, dependency and version
  fixes, and the reviews.
- **Fireworks models via Nexus** (`auto` → `deepseek-v4p1-flash-…-ultrafast`,
  `glm-5p3`) wrote most of the application code: the shared package and tests,
  the Hono API, the Expo screens, and the fixes. The task-by-task scorecard
  (what worked and what failed) is in
  [docs/fireworks-eval.md](docs/fireworks-eval.md).

**How Nexus is used.**
1. **Building:** coding tasks are delegated to Fireworks through the Nexus API
   with [`scripts/fw-task.ts`](scripts/fw-task.ts). That's a
   spec → generate → typecheck/test → feedback loop, with Claude Code
   orchestrating.
2. **In the game:** Sign Quest (continuing a story, or "Generate new scene") calls Fireworks (Nexus
   Auto) from the Worker to write new story scenes in about 2s, validated to
   four intent-distinct A–D choices.

**Sign images:** `apps/web/assets/signs/A–D.png` are cropped from the author's own
ASL fingerspelling chart (used in the prototype). Fireworks vision proposed the
crop boxes; a pixel pass isolated each hand drawing.

**Third-party code:** open-source dependencies only (Expo, React Native, Hono,
Wrangler, etc.), under their own licenses.

## Local setup

```bash
cp .env.example .env.local   # then fill in real values (gitignored)
bun install
bun test                       # shared package tests
bun run dev:web                # Expo web on http://localhost:24680
```

API (Worker on http://127.0.0.1:18090), using the Fireworks key that
`nexus login` stored in the macOS Keychain:

```bash
cd apps/api && FIREWORKS_API_KEY="$(security find-generic-password -s FireworksAI -a fireworks-api-key -w)" \
  CLOUDFLARE_INCLUDE_PROCESS_ENV=true bunx wrangler dev --port 18090 --ip 127.0.0.1
```

Layout: `apps/web` (Expo Router), `apps/api` (Hono Worker),
`packages/shared` (story types, data, validator). Most of the scaffold code was
written by Fireworks. See [docs/fireworks-eval.md](docs/fireworks-eval.md).
