# Fireworks as a coding worker: evaluation log

Setup: Claude Code (Anthropic) orchestrates and Fireworks writes code. All calls
went to Nexus `auto` on the hackathon Pro plan, which routed each one to either
`deepseek-v4p1-flash-1214-ultrafast` or `glm-5p3`. Logs for `fw-task` runs are
in `.fw/log.jsonl` (gitignored).

## Scorecard (Dec 15, scaffold day)

| # | Task | Model | Time | Result |
| --- | --- | --- | --- | --- |
| 1 | Whole-repo scaffold, one call (16k max tokens) | deepseek-ultrafast | 15s | ❌ Empty reply: the whole budget went to reasoning |
| 2 | Same, 32k max tokens | deepseek-ultrafast | 26s | ❌ JSON cut off; 76k chars of reasoning |
| 3 | Root + `packages/shared` (types, story, validator, tests) | deepseek-ultrafast | 10s | ✅ Typechecks and **13/13 tests pass** on the first try |
| 4 | `apps/api` Hono Worker + Fireworks client | glm-5p3 | 22s | ⚠️ Guessed the shared API (`{success,data}` vs the real `{ok}`); pinned Wrangler **3** (current is 4) |
| 5 | `apps/web` Expo Router app (5 screens) | glm-5p3 | 43s | ⚠️ Nice UI, but a syntax error, a typo (it flagged this itself), Expo SDK **53** (current is 58), and an invented `Scene` type |
| 6 | Fix web `package.json` versions after an install error | glm-5p3 | 34s | ❌ Guessed versions again (still wrong); Expo's own `expo install --fix` solved it |
| 7 | Fix tsc errors across api + web (with real exports shown) | glm-5p3 | 111s | ✅ Fixed the API contract, a syntax error, and a typo |
| 8 | `fw-task`: fix story screen against the real shared + API contract | glm-5p3 | 20s | ✅ Passed on the first round |
| 9 | `fw-task`: make AI scene generation reliable (schema, normalize, retry) | deepseek-ultrafast | 9s | ✅ First round; **3/3 live calls returned 200** in about 2s each |

Runtime use, where Fireworks powers the game itself: `/story/generate` returns
a valid, mostly intent-distinct scene in about 2s, and it works from the
browser UI.

## Session 2: building the playable app (Dec 15, afternoon)

Claude wrote the contracts (`hand.ts`, `lessons.ts`, `progress.ts`, and the
MediaPipe API excerpt) and Fireworks wrote the implementation, through
`fw-task`.

**Totals:**
- 17 tasks, 30 rounds, about 45 minutes of model time, about 490k output
  tokens.
- 8 tasks passed on the first round.
- 2 tasks failed after 4 rounds, both caused by workflow bugs (listed below).
- 1 task "passed" with an empty file (also listed below).

| Model (via `auto`) | Calls | Avg time | Avg output |
| --- | --- | --- | --- |
| deepseek-v4p1-flash-ultrafast | 12+ | **~17s** | ~16k tok |
| glm-5p3 | 17 | **~140s** | ~17k tok |

The same tasks pass on either model. GLM is about 8× slower, and on Pro we
can't choose the model (only `auto`).

What Fireworks built: the A–D hand classifier (scale, rotation, and mirror
invariant, with coaching hints), the synthetic hand fixtures, the
hold-to-confirm state machine, progress, XP, levels and streaks, the MediaPipe
webcam layer, the `useSignInput` hook with keyboard simulation, and the
Hold It!, Sign Quest, home, and Sign Card screens. There are **70 tests**,
all passing. In the browser, the simulated A confirms in 0.6s for +15 XP, and
a wrong sign (B) is rejected with correct coaching.

**Tested with a real webcam (Dec 15):** A, B, C, and D are all recognized
from a live hand in Chrome. The classifier was tuned only on Fireworks'
synthetic hand fixtures and needed no changes for real hands. One
bundler issue showed up only in the real browser (Metro can't bundle
MediaPipe's dynamic `import()`). Claude diagnosed it, and Fireworks applied
the CDN-loading fix in 2 rounds.

### Workflow bugs found (and fixed in `fw-task`)

| Bug | Cost | Fix |
| --- | --- | --- |
| Parallel runs shared prompt filenames (same millisecond), so tasks got each other's prompts | about 15 min plus a failed classifier task | pid and random suffix on prompt files |
| An empty file "passed" because the check only looked for errors *mentioning* the file | a false pass; 2 later tasks worked around the missing hook (one duplicated its logic) | reject empty files; checks must assert positively (required exports and usages) |
| `bun test \| tail` hid failing tests | risk of a false pass | `set -o pipefail` in checks |
| Cut-off replies gave a generic "bad JSON" message | wasted rounds | detect max_tokens and tell the model to think briefly |
| zsh expanded `[letter]` paths in the shell | 1 aborted run | quote route paths |
| Per-file tsc missed the package's `noUncheckedIndexedAccess` | a late-found type error | checks use the package tsconfig |

### Model behaviors to watch

- **Big math plus a fixture task in one call** ran out of tokens on
  reasoning 4 times. Split into fixtures, then the classifier, it passed in 2
  rounds and 1 round.
- **It works around a missing contract instead of reporting it**: it copied
  types, cast to `as any`, or re-implemented the missing hook. → Checks forbid
  `as any` and local re-implementations, and require the real import.
- **It repeated the stray-`n` JSX typo** (GLM, twice).
- **A behavior bug that types can't catch** (a held sign confirmed twice
  across scenes) was found in browser QA. Fireworks fixed it in 1 round once
  it was described.

## What it's good at

- **Contained grunt work given real context:** fixing code against types it
  can see, adding a route, hardening a function, writing tests. Rows 3, 7, 8,
  and 9 all passed.
- **Speed:** the ultrafast DeepSeek route finishes most scoped tasks in
  **9–20s**.
- **UI first drafts:** the screens look friendly and playful without much
  direction.
- **Runtime content generation:** fast enough to use live in the game.

## What it's weak at

- **Current package versions:** it guesses from stale knowledge (Expo 53,
  Wrangler 3, nonexistent `~14.0.0`), and feeding back the errors didn't help.
  → Use tools (`expo install`, `bun add pkg@latest`) and never ask it for
  versions.
- **Unseen contracts:** in parallel jobs, each invented the other packages'
  APIs. → Always include the real files as read-only context.
- **Huge single requests:** a whole-repo scaffold uses up the token budget on
  reasoning. → Split into tasks of one package or a few files each.
- **Subtle product rules:** "intent-distinct" choices sometimes overlap
  (water vs. coffee). → Enforce these in code or review them; don't trust the
  prompt alone.

## How we use it now

`scripts/fw-task.ts` follows the pattern that works:

1. Claude writes the contract: the task, the read-only `--context` files, and
   the `--edit` allowlist.
2. Fireworks writes complete files as JSON. Files outside the allowlist are
   rejected.
3. `--check` (tsc, `bun test`, or a live curl) decides pass or fail. On
   failure, the errors go back to Fireworks, for up to 3 rounds.
4. Claude reviews the diff before committing.

Claude keeps for itself: architecture, contracts and types, dependency and
version changes, security and secrets, and final review.

## Session 3: speed, chart images, deploy (Dec 15, late afternoon)

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Hysteresis + EMA smoothing (shared, with tests) | deepseek-ultrafast | 2 | ✅ 84/84 tests |
| Debug overlay + smoothing wired into hook + 2 screens | deepseek-ultrafast | 1 (16s) | ✅ |
| Release gate stuck on first load (found **via the debug overlay**) | deepseek-ultrafast | 1 (7s) | ✅ confirms in ~0.67s |
| Rate limit + prod CORS for the Worker | **glm-5p3-flash** (new) | 1 (7.5s) | ✅ |
| Swap emoji for sign images on 3 screens | glm-5p3 | 1 (54s) | ✅ |

**Vision: clipping A–D from the ASL chart.**
- `auto` accepts image input and routed it to deepseek-ultrafast, at 2–3s per
  call.
- The first call reported the image as "entirely black": the PNG's
  transparent background flattens to black. Flattening onto white fixed it.
- Across three runs, the boxes overlapped the prototype's hand-tuned boxes at
  0.57–0.87. Several were *better* (the full A thumb and C wrist), but runs
  varied: one clipped D, another included part of a label.
- What worked: union the runs, then a deterministic pixel pass keeps the
  largest connected drawing. That gives clean, complete hands.
- Takeaway: Fireworks vision is good at *proposing* regions. Make them exact
  with code.

**Deploy:**
- Both Workers are live. Live story generation returns in about 2.3s.
- Still seen: generated choices sometimes overlap in meaning (two drink
  orders). The validator only checks that intent labels differ, not that
  their meanings differ.

**Intent diversity fix:**
- Every generated choice now carries a `category` from a fixed list of 8.
- `checkIntentDiversity` requires all four to differ, and generation retries
  with feedback up to 3 times.
- Fireworks passed in 2 rounds (deepseek, then glm). The check was 5 live
  generations, all returning 200 with 4 distinct categories. It's also
  verified on the deployed API (about 2s).
- Watch-out: to get past a missing `bun:test` type it added `// @ts-ignore`
  instead of fixing the config. That's the same "work around the gap"
  habit. Claude replaced it by excluding tests from the Worker tsconfig,
  which keeps Bun types out of Worker code.

## Session 4: load speed + loose C (Dec 15, evening)

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| `load-progress.ts` (shared progress model + tests) | deepseek-ultrafast | 1 (12s) | ✅ |
| Tracker loader: self-hosted assets, streamed byte progress, parallel downloads, preload, keep-alive | deepseek-ultrafast | 2 (14s + 10s) | ✅ (round 1: `Uint8Array` → `BlobPart` type error, fixed itself) |
| Loading card UI + early preload in the layout | deepseek-ultrafast | 1 (13s) | ✅ |

- **Root cause (found by Claude reading the code):** three things made loading
  slow. Hand tracking only began after camera permission. The tracker was
  closed on every screen change. The runtime came from two third-party CDNs.
  The fix serves the files from the app's own origin (about 12 MB
  compressed, with a 1-week cache), starts the download at app start, and
  keeps one tracker for the whole session. It's ready in under 1s locally,
  with no camera needed.
- **Loose C (from a real-webcam report):** Claude made this change directly,
  as tuning work. C now averages a wide "bent" window across the four
  fingers and adds a thumb-not-across-palm guard against B. A regression test
  blends the C pose 30–60% toward B.
- **Workflow bug:** zsh printed `bad substitution` for a `${...}` inside the
  double-quoted task string. Fireworks still produced the right code from
  the surrounding text, but task specs should be passed with single quotes
  or a heredoc.
## Gameplay session (Dec 15)

Gameplay and UX work on its own branch. Claude wrote the specs and checks, and
Fireworks wrote the code.

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Sign Quest choices as "Sign A" prompts (handshape picture, "Sign A to…", live "Hold it…" bar, quiet tap fallback) | deepseek-ultrafast | 1 (5.3s) | ✅ verified in the browser with simulated B and with tap |

- **Why:** player feedback. The old A/B/C/D badges on clickable cards looked
  like a multiple-choice quiz to click, not a sign to make.
- **The check asserted the design positively:** the image is used, the
  "Sign {id}" label and the "or tap to choose" link exist, the old badge
  styles are gone, `choose(id)` appears exactly once (only the fallback
  link), and there is no `as any`. Fireworks met every point on the first try.
| Per-letter learning phase: `signPhase()` + tests, Sign Quest hides the picture once a letter is practiced ("from memory", with a peek link) | deepseek-ultrafast | 2 | ✅ fixed its own Pressable style type error in round 2; verified with B at 'practiced' |
| Sign Quest camera as a feedback mirror: bigger view, green/red highlight, live status overlay, placement tip, camera above the choices on narrow screens | deepseek-ultrafast | 3 (marked FAIL) | ✅ **false fail**: the code was right, but my check required the literal `{cameraPanel}` and Fireworks wrote `{narrow ? cameraPanel : null}` |

- **Lesson (checks):** grep checks should assert *what* must exist, not the
  exact *spelling* of the JSX. The empty check output gave Fireworks nothing
  to fix, so it spent 3 rounds re-sending correct code. → Make each grep print
  what is missing (`grep -q X || { echo "missing X"; false; }`), so a
  failure gives feedback it can act on.
- **The contract-first split worked again:** Claude wrote `SignPhase`,
  `PHASE_2_MASTERY` and `SignPhaseOf` into `progress.ts`, and Fireworks
  implemented them against that contract without inventing an API.


### Letter pack 2 (O L I Y F G)

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Fixtures for 6 new handshapes (plus optional thumb depth for O/F) and fixture tests | deepseek-ultrafast | 3 (marked FAIL) | ✅ **false fail again**: the poses and tests were right; my check also ran a classifier test that could only pass after the *next* task |
| Lessons for 6 letters + `normalizeProgress` (old A–D saves gain the new letters) + tests | deepseek-ultrafast | 1 (15s) | ✅ accurate ASL tips |
| `isPackUnlocked` / `unlockedLetters` + tests | deepseek-ultrafast | 1 (10s) | ✅ reused `signPhase` as required |
| Classifier rules for 6 letters, exhaustive `switch`, rotation ±90° for sideways G, "no false positives between any two letters" test | deepseek-ultrafast | 4 | ✅ but rounds 1–3 were **cut off at 40k output tokens** (no JSON). Same pattern as the first classifier: heavy geometry burns the budget on reasoning |
| Web plumbing: images + `fitSign`, sim keys, load saves through `normalizeProgress` | deepseek-ultrafast | 1 (14s) | ✅ (my check's second `cd` was broken, which hid a real story type error; caught by running tsc myself) |
| Home deck grouped by pack with lock and unlock, Hold It! "next" within unlocked letters, `fitSign` everywhere, story type fix | deepseek → glm-5p3 | 2 | ✅ round 1 replaced the story's start scene with an invented `INTRO_SCENE_ID_PLACEHOLDER`; round 2 put it back |

- **Sign images:** the prototype's old crops were rough (L included its
  label and the hand was cut off). Claude cropped the 6 new letters from the
  author's chart with rough boxes, then a stdlib-only pixel pass
  (`scripts/crop-signs.py`, which keeps the largest connected drawing). No
  vision call was needed when the boxes are easy to eyeball. Code makes the
  crop exact, as in session 3.
- **Classifier and real hands:** to stop G/L/O from matching A/D, Fireworks
  tightened A ("thumb not out") and D (thumb-to-middle window 0.5 → 0.4).
  This is fine on synthetic hands, but **A and D need a real-webcam re-check**,
  like the six new letters.
- **Check-writing lessons (my side):** 3 of 7 problems this session were in
  *my* checks, not Fireworks' code. Checks should print what's missing, use
  one `cd` per subshell, and never include tests that belong to a later task.

### Mobile pass

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Home + Sign Card: `Link asChild` + Pressable (web `Link` renders inline, which broke tile layout), 4 tiles per row | deepseek-ultrafast | 1 (9s) | ⚠️ passed tsc, but the home screen **crashed at runtime**: expo-router rejects style arrays on an `asChild` child |
| ↳ fix with the browser error pasted in, check greps for arrays under `asChild` | deepseek-ultrafast | 1 | ✅ `StyleSheet.flatten` |
| Hold It! compact on phones; Sign Quest camera **pinned to the top** on phones so the hand stays visible while scrolling choices | deepseek → glm-5p3 | 2 | ⚠️ passed, but GLM wrote a literal `n` after a JSX `>` (its escaped-newline typo, now 3 times) → "Unexpected text node" warning. Fixed by hand. |

- **Browser QA found both runtime bugs**: the `asChild` style-array crash and
  GLM's stray `n`. Types can't see either one. → For screen tasks, checks
  should also grep `'>n +<'`, and every screen change needs a browser look at
  phone width.

### Context grading + Phase 3 spelling + letter pack 3 (T S E)

The user's idea: humans read fingerspelling in context, so grade the
**expected** letter instead of telling every look-alike apart. Claude wrote
the contracts (`context.ts`: families, tiers; `spell.ts`: the spelling state
machine; `StoryChoice.word`; `exact` on progress events). Fireworks
implemented 11 tasks:

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| T/S/E fixtures | glm-5p3 | 1 (212s) | ✅ |
| Spelling state machine + 11 tests | deepseek-ultrafast | 1 (7.5s) | ✅ |
| Story words (FOOD/LOST/CAB/BYE …) + validation | deepseek-ultrafast | 1 (28s) | ✅ |
| Close-sign XP, word XP, T/S/E lessons | glm-5p3 | 1 (78s) | ✅ |
| T/S/E classifier rules | deepseek-ultrafast | 3 | ✅ rounds 1–2 **cut off at 40k tokens** (the geometry pattern, 3rd time) |
| Context grading + tests | deepseek → **kimi-k3p1-pro-ultrafast** | 2 | ✅ a 3rd model appeared on `auto` and fixed a test-typing error in 10s |
| `SpellWord` tile component | deepseek-ultrafast | 1 (5.8s) | ✅ |
| Hook: context grades, `currentGrade`, grade passed to `onConfirm` | deepseek-ultrafast | 1 (13s) | ✅ |
| Hold It! exact/close feedback | deepseek-ultrafast | 1 (11s) | ✅ |
| Sign Quest spelling mode | glm-5p3 | 1 (134s) | ⚠️ "passed" with a stray `n` as a fake **JSX attribute** (`<SpellWord n word=…>`), its 4th stray-`n` |
| Double letters + simulator parity (found in browser QA) | glm-5p3 | 1 (98s) | ✅ |

- **Browser QA found a real design bug that tests couldn't:** FOOD could not
  be spelled. (1) The keyboard simulator stopped sending frames on key-up,
  so the hold never reset. (2) With a real camera, signers don't drop the
  hand between double letters, so O-O never re-triggered. The fix is
  hold-longer-to-repeat (`repeatHoldMs`) plus a "Double letter — keep
  holding O" prompt.
- **Verified in the browser:** an A hand on a T target gives "Close! That
  looked like A" with a coaching tip and +5 XP; B on T is ignored; T is
  "Perfect". In Sign Quest, L-O-**A**-T spells LOST (the S tile turns yellow,
  coached) and moves to the next scene; FOOD works both ways (drop between
  O's, or hold O longer).
- **Check-writing trap (mine):** `cmd | grep -q X` under `set -o pipefail`
  can report failure when X *is* found, because grep exits early and the
  upstream gets SIGPIPE. My "tsc reported story errors" test was inverted
  that way, so the stray-`n` type error "passed". → Capture output in a
  variable (`out=$(tsc); test -z "$out"`), never pipe to `grep -q` when
  checking for presence.

## Signer capture session (Dec 15, evening)

Goal: a "Contribute signs" mode. Experienced signers record labeled takes of
any letter A–Z. The app stores MediaPipe hand landmarks only (no video), and
the takes are replayed offline through the classifier for tuning. Claude
wrote the contract (`packages/shared/src/samples.ts`), the D1 migration, the
bindings, and six task specs. Fireworks wrote the rest.

| # | Task | Model | Rounds | Result |
| --- | --- | --- | --- | --- |
| 1 | Take validator + `compactFrame` + tests (shared) | deepseek → glm → deepseek | 3 (marked FAIL) | ✅ The code was correct. The "failure" was a type error in task 2's test file, because both ran in parallel and the check type-checks the whole package |
| 2 | `evaluateTakes` (re-score, majority vote, confusion, false accepts) + tests | glm-5p3 | 1 (149s) | ⚠️ Logic correct. A test had a `Prediction` vs `AnyLetter` type error, which my check missed (it used `;` instead of `&&` after tsc). Claude fixed it with a one-line cast |
| 3 | `POST /samples` + `GET /samples/stats` (rate limit, size cap, validate, D1 prepared insert, CORS) | deepseek-ultrafast | 1 (11s) | ✅ It factored the CORS middleware correctly |
| 4 | `export-samples.ts` (wrangler d1 paging → JSONL) + `analyze-samples.ts` (tables) | deepseek-ultrafast | 2 | ✅ Round 1 hit max_tokens |
| 5 | Web store (localStorage, download, upload) + `useTakeRecorder` state machine with keyboard simulation | glm-5p3 | 1 (61s) | ✅ It marks a take as simulated even when the key was held before recording started |
| 6 | `/contribute` screen: intro card, short survey, consent, A–Z picker, labels, record/review/save | deepseek-ultrafast | 1 (25s) | ✅ |

End-to-end, verified locally:
- Browser pane, simulated keys: 59–61 frames per 2s take, uploaded with
  "Sent ✓".
- Local D1 stats matched what was recorded.
- `export-samples.ts` exported 4 takes.
- `analyze-samples.ts` printed per-letter accuracy and a confusion matrix.
  It flagged **E (signed as a fist) → A** and a **C "mistake" → D** as false
  accepts.
- The API rejects a malformed take with path-named errors (400), bad JSON
  (400), and a 400 KB body (413). CORS allows only the configured origin.

Follow-up: export to the `eval-classifier.ts` JSONL format (`takesToEvalLines`
and `--eval-out`). This came from the deploy session's suggestion.
deepseek-ultrafast took 3 rounds:
- round 1 failed one test
- round 2 was correct
- round 3 hit max_tokens and wrote nothing

So fw-task reported FAIL even though round 2's files were left on disk and
passed the check when Claude reran it. `eval-classifier.ts` read the converted
file unchanged.

Lessons:
- **Parallel tasks in one package interfere through the package-wide type
  check.** Run them one after another, or check only the task's own files.
- **Check commands need review too.** One `;` instead of `&&` turned a
  failing type check into a pass. Chain every step with `&&`.
- Claude kept the shared contract, the SQL schema, the wrangler bindings, and
  the one-line home and route edits (which keep merges with the gameplay
  branch simple). Fireworks wrote every implementation file in 1–2 rounds,
  except the interference case.

## Session 5: merges + spelling words in the story API (Dec 15, night)

- **Merges (Claude):** merged the gameplay branch (13 letters, Sign Quest
  phases 2–3) and PR #1 (signer capture). The classifier conflict was
  resolved by putting the calibrated B/C/D rules into gameplay's per-letter
  `switch`. Real-hand A–D confirm rates were unchanged (98.0% train). The
  new O rule takes some near-closed C hands, so top-1 fell from 98.8% to
  96.9%. PR #1's tests assumed only A–D existed, so Claude updated them
  (E → Q as the unrecognized letter, plus a splayed "matches nothing" hand).
- **Story words (Fireworks, deepseek-ultrafast):** correct by round 1.
  Live scenes came back valid with relevant words: CAT and BEST in a
  library; DOG, BALL and FEEL in a park.
- **Claude's bug:** the round-1 check read `v.valid`, but `validateScene`
  returns `{ ok }`. That false failure pushed Fireworks through 3 more
  rounds, and the last one ran out of tokens (40k) while trying to "fix"
  correct code. Same lesson as the gameplay session: a wrong check costs
  more than no check. Before handing a check over, test it once against a
  known-good input.

## Session 6: real-hand calibration of letter packs 2–3 (Claude)

- Claude did this calibration directly, as data analysis rather than code
  generation. The packs 2–3 rules Fireworks wrote earlier passed every
  synthetic test but scored 1–55% on real hands for T, I, S, E and G. The
  rules had been fit to Fireworks' own fixtures: the tests agreed with the
  code they were written alongside, but not with reality. **Lesson:**
  model-written rules and fixtures need an outside reference, such as real
  data, before anyone trusts them.

### Hold cue: "Good, hold it there…"

User ask: make players hold a sign for about half a second, with a hint.
The 0.6 s hold already existed, but its cue ("Hold it…") showed before the
match and never changed. Claude specced a shared `holdCue(progress, tier)`
(Good, hold it there… → Almost… keep holding; Close… hold it there for
look-alikes). deepseek-ultrafast did it in **1 round, 16s**: the shared
function, tests for every branch, and both screens. Browser QA found one gap:
after the confirm, Hold It! fell back to "Good, hold it there…". Claude fixed
it by hand ("Got it! ✓").

### Sign Quest: no time limit

User: Quest players need time to read and decide, not just sign. Claude
specced removing the 10s attempt clock and "Time's up" card from Sign Quest
only (Hold It! keeps its drill timer). deepseek-ultrafast: **1 round, 8.6s**,
−111 lines, with greps checking that the clock is gone and the look-alike
hints and hold cue stay.

## Session: 24 letters and spaced review (Dec 18)

- **Strategy (Claude Fable + Fireworks):** seven calls for proposals, critiques
  and word lists. All four proposals gave a different pack order, so Claude
  decided. See [learning-strategy.md](learning-strategy.md).
- **Rules, lessons, pictures (Claude):** data analysis on real hands, by hand.
- **Coding (Fireworks), each passing its check in round 1:**

| Task | Model | Time |
| --- | --- | --- |
| Review scheduling, queue and old-save migration | glm-5p3 | 139 s |
| Story words limited to unlocked letters (web and API) | deepseek-ultrafast | 30 s |
| From Memory screen | deepseek-ultrafast | 31 s |
| Home card, pack counts, Hold It! button | deepseek-ultrafast | 11 s |

- **Why round 1:** the scheduling task had acceptance tests written by Claude
  before the code existed, kept out of the files Fireworks could edit.
- **Fixed by hand after review:** an empty "examples" list in the story prompt
  for players with only packs 1-2, a "Close!" note that hid the hold cue, and two
  buttons on one screen both called "Try again".

## Session: J and Z (Dec 18)

- **Strategy (Claude Fable + Fireworks):** one Fable answer and three from
  DeepSeek agreed on following the path rather than capturing two poses. Two
  DeepSeek answers measured the fingertip from the wrist, which would erase most
  of a Z, so Claude used the position in the picture.

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Motion detector (`motion.ts`) against 95 acceptance tests | deepseek-ultrafast | 4 | failed: each round spent all 40,000 tokens on reasoning and returned no code. Claude wrote it. |
| Sign input wiring and cue text | deepseek-ultrafast | 1 (45 s) | passed; Claude cut three copies of the release gate down to one |
| Fingertip trail on the camera | glm-5p3 | 1 (20 s) | passed |
| Hold It! screen | glm-5p3 | 1 (30 s) | passed |
| From Memory screen | deepseek-ultrafast | 1 (9 s) | passed; one duplicated table removed by hand |
| Sign Quest screen | deepseek-ultrafast | 1 (11 s) | passed |

- **Takeaway:** a long spec with many interacting rules used up the reasoning
  budget. Small wiring tasks, one or two files each, passed first time.

## Session: Spelling Stories (Dec 19)

Claude wrote the rules and acceptance tests first (letters allowed per chapter,
one different word per choice, every path reaches an ending). Fireworks wrote the
story and most of the code.

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Story chapters 1-2 | glm-5p3-flash | 1 (44 s) | passed; opening words changed by hand when the story moved from 4 to 10 starting letters |
| Story chapters 3-4 | glm-5p3-flash | 1 (63 s) | passed |
| Story chapters 5-6 | deepseek-ultrafast | 1 (11 s) | passed; two lines edited by hand for continuity |
| Story chapters 7-8 | deepseek-ultrafast | 1 (14 s) | passed |
| Mistake detection and sign input wiring | glm-5p3 | 3 | code was right; the check failed on a type change made by a task running at the same time |
| Hint panel and story picker card | deepseek-ultrafast | 1 (10 s) | passed; too tall on a phone, see below |
| Spelling Stories player, letters-only Sign Stories | deepseek-ultrafast | 1 (17 s) | passed; one unused import removed by hand |
| Compact hint for several letters | deepseek-ultrafast | 1 (3 s) | passed |

- **Takeaway:** do not run two tasks at once when the check type-checks files the
  other one changes.

## Session: Usability survey (Dec 19)

Claude did the survey and wrote the specs. See
[usability-survey.md](usability-survey.md).

| Task | Model | Rounds | Result |
| --- | --- | --- | --- |
| Header Home link, feedback panel, scroll hint, 404 page (5 files) | glm-5p3, then deepseek-ultrafast | 3 (144 s) | round 1 cut off at 30,000 tokens, round 2 failed typecheck, round 3 passed |
| Home page order | glm-5p3 | 1 (32 s) | passed |
| Sign Cards footer and story picker tabs | glm-5p3 | 1 (52 s) | passed |
| Camera beside the letter on wide screens | deepseek-ultrafast | 1 (2 s) | passed |
| Contribute form and recording on one screen | glm-5p3 | 1 (97 s) | passed; camera shrunk by hand so Save stays visible |
| Scroll button in its own strip; camera kept across layouts | deepseek-ultrafast | 1 (4 s) | passed |
| Spelling undo in the shared state machine, with tests | glm-5p3 | 1 (21 s) | passed |
| Spelling peek event in the progress reducer, with tests | glm-5p3 | 2 (48 s failed, 43 s) | passed on round 2 (round 1 left a type unexported) |
| Review fixes: a peek on due letters, credit per position and letter, with tests | glm-5p3 | 1 (92 s) | passed |

- **By hand:** the story player, practice, review and contribute pages, the
  camera messages, and fixes found in the browser, such as a scroll button that
  covered the last choice.
- **Missed at first:** two earlier tasks in this session passed typecheck but added
  bugs that review found: a button that covered Record, and a camera that
  restarted when the layout changed. The specs had not ruled them out.
- **Takeaway:** typecheck does not catch layout problems. Every page still needed
  a look in the browser at each size.
