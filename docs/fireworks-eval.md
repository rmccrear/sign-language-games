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
