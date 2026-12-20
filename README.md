# Sign Language Games

**Learn ASL fingerspelling by playing. Your hands are the controller.**

▶️ **Play it: <https://sign-language-games-web.fooyinfighter.workers.dev>**
(best with a webcam; no account)

Most beginner tools stop at flashcards: you see a letter and recognize it, but
rarely have to make it yourself. Here, your webcam reads your handshape and
every correct sign *does* something. It scores a round, or picks what happens
next in a story.

**Who it's for:** hearing beginners who have seen the ASL alphabet chart but
freeze when they have to sign from memory.

Built for the Fireworks **Ultra-fast Buildathon** (Dec 14–20, 2026).

## Try it in two minutes

1. Open the link, allow the camera, and keep your whole hand in frame.
2. **Hold It!** → sign **A** (a fist with the thumb at the side) and hold it
   for a second.
3. Try a wrong or sloppy shape. The game gives a hint instead of a point.
4. **Sign Stories** → pick a genre, read the scene, then sign **A, B, C or D** to
   choose. Later scenes are written live by a Fireworks model.

**No camera?** Hold a letter key (such as A) to simulate that sign.

**Ready for more?** **Spelling Stories** asks for a whole fingerspelled word
each time.

**Share a story.** The address holds the mode and genre, so you can copy it:
`/story?mode=letters&genre=space` or `/story?mode=spelling&genre=space`. Leave
out `genre` to open that mode's genre picker.

## What works today

| Mode | What the player does |
| --- | --- |
| 📘 **Sign Cards** | See a picture of the handshape and a tip for making it. |
| 🎯 **Hold It!** | Make the sign on webcam and hold it for 1 second, or draw it for J and Z. Each attempt lasts 10 seconds (20 for J and Z), with a hint and a retry if it doesn't match. |
| 🧠 **From Memory** | Sign letters you've learned with the picture hidden. They come back after 1, 3, 7, 14 and 30 days. |
| 📖 **Sign Stories** | Choose what happens in a story by signing. One letter per choice. Five genres: Fantasy, Space, Mystery, Spooky and Everyday. |
| 💬 **Chatty Stories** | Wander an open-ended fantasy or space world that a Fireworks model writes as you go. It remembers what you did, and small plots begin, end and make way for new ones. |
| 🔤 **Spelling Stories** | Advanced: fingerspell a whole word to choose. Six genres, each a branching story in eight chapters with four endings. |

- **All 26 letters in eight packs:** A B C D → O L I Y F G → T S E → U H W →
  R V N → K P M → X Q → J Z. J and Z are drawn in the air.
- **Picture → memory → spelling.** Three exact signs of a letter with its
  picture shown put it into From Memory. Three of every letter in a pack unlock
  the next pack. Spelling Stories is open from the start: it begins with the
  first two packs (ten letters) and adds one pack per chapter. Letters you are
  still learning show a picture, and a Hint button appears after a mistake.
- **Spaced review.** A letter signed from memory waits longer before it returns.
  Peeking brings it back tomorrow, and look-alikes are reviewed together.
  Review never blocks a new pack. The plan and its limits are in
  [docs/learning-strategy.md](docs/learning-strategy.md).
- **Progress:** XP, levels, daily streaks, a Sign Deck with mastery per letter,
  and collectible story endings. It's saved in your browser.
- **Contribute signs:** volunteers can record hand landmarks (points, not
  video) to help improve recognition.

**Not built yet:** word signs, lesson videos from fluent signers, accounts, and syncing progress
between devices.

## How signs are recognized

MediaPipe Hand Landmarker finds 21 points on the hand, in the browser. Small,
readable rules then score each letter from those points, such as "is the index
finger up?" or "does the thumb touch the middle fingertip?". Because the rules
are explainable, a miss can turn into a useful hint.

- **J and Z are followed over time.** Hold the start shape for 0.3 seconds, draw
  the letter, then stop. The game scores the path of one fingertip, so holding
  an I still never counts as J.
- **Grade only what's asked.** The game checks the target letter or the current
  choices, not the whole alphabet.
- **Look-alikes are hints, not answers.** A, S, T, E, M and N are all fists and
  look very similar on a webcam, so the game coaches the difference.
- **Video stays on your device.** Frames are never uploaded. Hand landmarks are
  sent only if you choose to record them on the Contribute screen.

### Accuracy on real hands

Measured Dec 18 on the Mendeley ASL Image Dataset (CC BY 4.0), across all 24
letters. "Top guess" means the right letter scored highest of the 24.
"Accepted" means the right letter scored high enough for the game to take it.

| Image set | Hands | Top guess correct | Accepted | A wrong letter also accepted |
| --- | --- | --- | --- | --- |
| Training (used to tune the rules) | 15,994 | 96.5% | 96.8% | 7.2% |
| Test | 690 | **95.2%** | 94.8% | 8.1% |
| Controlled evaluation (harder) | 10,743 | **62.2%** | 57.6% | 28.2% |

Neither check set is fully independent. The fist rules (S, T, E, M, N) were
tuned partly on the controlled set, and we looked at test results while working.
Images where MediaPipe found no hand are not counted.

The controlled set includes hands filmed side-on with the wrist out of frame,
which skews every measurement taken from the wrist. These are single images. The
game also requires a steady hold, which filters out brief mistakes.

To reproduce this, follow [docs/calibration.md](docs/calibration.md), then run
`bun scripts/eval-classifier.ts` on the landmark files. Dataset details are in
[data/README.md](data/README.md).

### Known limits

- J and Z are new and have only been tested on simulated hands. There is no
  accuracy figure for them, and a J made mostly by turning the wrist is often
  missed.
- Side-on hands, or a wrist out of frame, are often misread.
- Some letters rarely earn an "exact" on the harder images: D 0%, V 6% (only 36
  hands), G 15%, F 21%, K 33%, R 40%. A player could get stuck on one, because
  the next pack needs three exact signs of each letter.
- No fluent Deaf signer has reviewed the lessons or the letter order yet.
- Relaxed, half-closed hands can sometimes pass as C or S.
- We have not yet measured how much players learn.
- This is a starting point for fingerspelling, not a replacement for Deaf-led
  instruction. ASL is a full language, and fingerspelling is one small part.

## How it uses Fireworks Nexus

**Model setting:** `auto` (Nexus Auto) for every use below.

1. **In the game.** Sign Stories asks Nexus Auto to write new story scenes. The
   Worker checks each scene before a player sees it: four choices with
   different intents. Invalid scenes are rejected. In four live requests on
   Dec 18, scenes took 9–22 seconds. Each story's opening scenes are bundled,
   so they start without waiting and don't depend on the model. Spelling Stories
   is fully bundled: Fireworks wrote it ahead of time, and tests check that every
   word uses only its chapter's letters.
2. **In Chatty Stories.** Nexus Auto writes every scene. Our code picks the place,
   the plot and which part of it (beginning, middle or end) the model may see. In
   a 30-turn live test on Dec 19, all 30 were usable, at a median of 1.8 seconds. Calls
   that hang are cut off, and a ready-written scene takes over. See
   [docs/chatty-stories.md](docs/chatty-stories.md).
3. **Building it.** Claude Code sent scoped coding tasks to Nexus Auto with
   [`scripts/fw-task.ts`](scripts/fw-task.ts), which runs a spec → generate →
   typecheck and test → feedback loop. Nexus routed them to DeepSeek and GLM
   models.

[docs/fireworks-eval.md](docs/fireworks-eval.md) records those tasks one by
one, including the ones that failed and who fixed them.

## Tech stack

| Piece | Tech |
| --- | --- |
| Web app | Expo 58 + Expo Router (React Native Web), TypeScript |
| Hand tracking | MediaPipe Tasks Vision 1.4, in the browser |
| API | Hono on a Cloudflare Worker, rate-limited per IP |
| Storage | Browser storage for progress; Cloudflare D1 for contributed signs and feedback |
| AI stories | Fireworks (OpenAI-compatible API), called only from the Worker |
| Tooling | Bun workspaces and `bun test` |

```txt
apps/web          Expo app: screens, camera, hand tracking
apps/api          Hono Worker: story generation, samples, feedback
packages/shared   letter rules, stories, progress logic, and most tests
scripts           Fireworks tooling and classifier evaluation
docs              calibration, deploy, and the Fireworks log
```

## Run it locally

You need [Bun](https://bun.sh), Node 22+, and a Fireworks API key if
you want AI-written scenes.

```bash
git clone https://github.com/rmccrear/sign-language-games.git
cd sign-language-games
bun install
bun test
bun run typecheck
```

Start the web app on <http://localhost:24680>. The first run downloads the
MediaPipe hand model.

```bash
bun run dev:web
```

For AI-written scenes, put your key in `apps/api/.dev.vars` (gitignored):

```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars   # then set FIREWORKS_API_KEY
```

Then start the API on <http://localhost:18090> in a second terminal:

```bash
bun run dev:api
```

| Setting | Where | Value |
| --- | --- | --- |
| `FIREWORKS_API_KEY` | `apps/api/.dev.vars` locally, Worker secret when deployed | your key |
| `FIREWORKS_MODEL` | `apps/api/wrangler.jsonc` | `auto` |
| `FIREWORKS_BASE_URL` | `apps/api/wrangler.jsonc` | `https://api.fireworks.ai/inference/v1` |
| `EXPO_PUBLIC_API_URL` | web build | defaults to `http://localhost:18090` |

The key stays on the server. Never put it in an `EXPO_PUBLIC_*` variable,
because those are shipped to the browser. To deploy, see
[docs/deploy.md](docs/deploy.md).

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
- **Fireworks models via Nexus Auto** (mostly DeepSeek V4.1 Flash and GLM-5.3)
  wrote most of the application code: about three quarters of the non-test
  lines as of Dec 18 (commit `c3ff58a`), nearly all of them on Dec 15. That
  includes most of the hand tracking, Hold It!, the original Sign Stories,
  progress, spelling mode, the API and the Contribute screen. The figure is an
  estimate; [docs/fireworks-share.md](docs/fireworks-share.md) explains it.
- **Claude Code** (Anthropic) planned the work, wrote the specs, docs and
  tooling, tuned the sign recognition on real hands, and reviewed changes. It
  also wrote some features directly, including the look-alike hints, genre
  picker, letter cues, feedback form and camera view changes.
- [docs/fireworks-eval.md](docs/fireworks-eval.md) records the Fireworks tasks,
  including failures. Newer commits carry a `Generated-By: Fireworks <model>`
  line when Fireworks wrote the code.

**Sign images:** the pictures in `apps/web/assets/signs/` are cropped from the
author's own ASL fingerspelling chart (used in the prototype). Fireworks vision
proposed crop boxes, and a pixel pass isolated each drawing.

**Data:** the classifier was tuned and measured on the Mendeley ASL Image
Dataset (CC BY 4.0). No images are redistributed. See
[data/README.md](data/README.md).

**Third-party code:** open-source dependencies only (Expo, React Native, Hono,
MediaPipe, Wrangler, etc.), under their own licenses.
