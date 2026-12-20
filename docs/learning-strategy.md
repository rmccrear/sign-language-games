# Learning strategy: all 24 still letters, with spaced review

Decided Dec 18, 2026. It keeps the existing loop for every pack (picture →
from memory → spell words in Spelling Stories) and adds the missing piece: a short,
scheduled **From Memory** round that is both stage 2 of each pack and the
review of everything learned earlier.

## 1. The decision in brief

- The 11 new still letters arrive as four small packs: **U H W → R V N → K P M → X Q**.
  J and Z (motion) were reserved as pack 8, and were added the same day.
- Every letter gets a **Leitner box** and a **due date** (calendar days). A letter
  becomes due the moment it is "practiced", so the first From Memory round
  follows the guided hits straight away, then returns after 1, 3, 7, 14 and 30 days.
- One home card, **From Memory**, runs up to 6 due signs with the picture hidden
  and a Peek button. Look-alikes are placed next to each other.
- Review **never blocks** a pack. Pack unlocking is unchanged, so no save loses anything.
- A miss never lowers a letter (the recognizer may be at fault). Only Peek does,
  by one box.

## 2. Pack order

Rule: at most two letters from one look-alike family per pack, differing in one
feature the pack teaches; the third letter comes from another family. Each new
letter's nearest look-alike is either its pack partner or already learned.

| Pack | Letters | Why together | Newly spellable (2–6 letters) |
| --- | --- | --- | --- |
| 4 | U H W | U and H are one handshape turned 90°. W is unlike anything else, so the first new pack has an easy win. | HAT HUG BUS WEB COW OWL FISH HOUSE WHALE GHOST CLOUD WOLF |
| 5 | R V N | R is U crossed, V is U spread: both build on a letter one pack old. N is the first new fist, met against long-known S and T. | RAIN SUN RUN VAN HAND NEST BIRD HORSE RIVER TRAIN SNOW WIND |
| 6 | K P M | K is V plus the thumb; P is K pointing down. M is "N plus a finger", one pack after N rather than beside it. | MAP MILK PARK KING KEY CAMP SHIP PIG MOUSE HOME KITE SHARK |
| 7 | X Q | Rare letters last. X is met against D, Q against G (both from packs 1–2). | BOX FOX SIX MIX WAX EXIT NEXT TAXI QUIET QUICK SQUID QUILT |
| 8 | J Z | Motion letters, followed by `motion.ts`. | JAM JAR JET JUMP JUICE ZEBRA ZERO MAZE |

Every word was checked by script against the cumulative letters: only letters
known so far, at least one letter from that pack, no doubled letters.

Look-alike families (for "close" grading and review ordering):
fist `A S T E M N` · two-finger `U V R K H P` · point `D L G Q X Z` · round `C O` ·
pinky `I Y J` · flat `B` · pinch `F` · three `W`.

N was moved out of pack 4 after critique: the fists are the recognizer's weakest
set, and a hard letter in the first new pack risks stopping returning players at
the door. The cost is that N-words (SUN, HAND) arrive one pack later.

## 3. Spaced review algorithm

**Stored per letter** (added to `SignRecord`):

| Field | Type | Default | Meaning |
| --- | --- | --- | --- |
| `box` | integer 0–6 | 0 | 0 = not scheduled. 1 = practiced, not yet signed from memory. |
| `due` | `YYYY-MM-DD` or `null` | `null` | `null` with `box >= 1` means due now. |

Constants: `REVIEW_DAYS = { 2: 1, 3: 3, 4: 7, 5: 14, 6: 30 }`,
`REVIEW_SESSION_SIZE = 6`, `REVIEW_CONTRAST_MAX = 2`.

**Due:** `box >= 1 && (due === null || due <= today)` (string comparison).

**Migration** (`normalizeProgress`, which has no date): if `box`/`due` are missing
or invalid, set `box` = 2 for `practiced`, 3 for `fluent`, else 0, and `due = null`.
Mastery, hits and bestMs are untouched. Old letters therefore start due, but sort
after a new pack's box-1 letters.

**Entry:** on an exact `sign-confirmed` that leaves mastery at `practiced` or
above while `box === 0`: `box = 1`, `due = today`.

**Grading:** new event `{ type: 'review-graded', letter, outcome }`, sent once per
card. It is ignored unless the letter is due, so a letter moves at most once a day.

| Outcome | When | Effect |
| --- | --- | --- |
| `clean` | An exact hit within the card's 2 attempts, no Peek | `box = min(6, box + 1)`; `due = today + REVIEW_DAYS[box]` |
| `peeked` | Peek was pressed, whatever followed | `box = max(1, box - 1)`; `due = today + 1` |
| `missed` | No exact hit (close, wrong or timeout), no Peek | `box` unchanged; `due = today + 1` |

- A **close** hit is `missed` for scheduling. It still earns its XP as today.
- **Spelling Stories:** an exact `sign-confirmed` with `source: 'spell'` on a due letter
  is treated as `clean`. Spelling misses never touch the schedule.
- **Hold It!** (picture shown) never touches the schedule, apart from Entry.
- Exact hits in a review still send `sign-confirmed` (source `'review'`), so XP,
  hits and mastery work as now. `review-graded` itself gives no XP.

**Queue** (`buildReviewQueue(progress, today)`, pure, no randomness):

1. Due letters sorted by `box` ascending, then `due` ascending (`null` first),
   then `SIGN_LETTERS` order. Take the first 6.
2. Contrast partners: for each chosen letter in order, add its lowest-box family
   member that has `box >= 1` and is not already in the queue, until 2 are added.
   They are not due, so their outcome is ignored.
3. Order: group cards by family; order groups by their weakest chosen letter;
   keep step-1 order inside a group. Look-alikes end up adjacent (N, M, S).
4. **Nothing due:** return mode `free`: the 6 lowest-box scheduled letters, same
   ordering, nothing recorded. No scheduled letters at all: empty queue.

**Long absence:** no decay and no demotion. Overdue is simply due; still 6 per
round, and the player may start another. A clean hit on an overdue letter
promotes normally.

## 4. How review appears to the player

- **Home:** one **From Memory** card above the packs. Due: "6 signs ready" (the
  count is capped at 6, never "overdue"), and it is the primary button.
  Nothing due: "All caught up. Next round tomorrow / in N days", plus "Play a
  free round". No scheduled letters: "Learn your first signs to open this."
- **Pack row:** shows two counts, "Guided 3/3" (practiced) and "From memory 2/3"
  (`box >= 2`), so the three stages are visible. Migrated letters count as both.
- **Flow per pack:** Sign Cards → Hold It! with picture, 3 exact hits per letter
  → those letters are due at once, so From Memory lights up with them first, plus
  older look-alikes → Sign Stories words using every unlocked letter → next pack.
- **End of a round:** if more is due, "More ready. Another round?" Otherwise
  links to the next pack and to Sign Stories.
- **Gating:** none. A due review never blocks a pack, and the unlock rule stays
  "previous pack practiced". Reasons: there are no notifications, a noisy
  recognizer could trap a player, and old saves must keep their packs.
- **After pack 7:** pack 8 (J Z), then longer words (5–6 letters, then 7–8, e.g.
  RAINBOW, DOLPHIN, SANDWICH; needs the 6-letter cap in `validateScene` raised),
  then "word chains" of 2–3 words in a row. That last stage should say plainly
  that real ASL sentences are signed, not fingerspelled. From Memory keeps
  running underneath all of them.

## 5. Build now versus later

**Now (this PR):**
1. The 11 letters: types, `LETTER_PACKS` 4–7, families as listed, rules, lessons, pictures.
2. `box`/`due`, migration, Entry, `review-graded`, the Sign Stories rule,
   `isDue`, `buildReviewQueue`, with bun tests in `packages/shared`.
3. A `/review` screen built from Hold It!: picture hidden, Peek, 2 attempts per card.
4. The home card and the two pack-row counts.
5. Sign Stories spelling words limited to the player's *unlocked* letters.
   (Replaced Dec 19: Sign Stories are single-letter, and Spelling Stories adds one
   pack per chapter, whatever the player has unlocked.)
   `validateScene` currently accepts any `SIGN_LETTERS` letter, which becomes
   wrong once 24 letters exist but a player has unlocked 13.

**Later:**
- A one-time from-memory check before a pack opens, with an escape hatch (for
  example two no-Peek tries on separate days). Not now: a letter the recognizer
  rarely accepts would be a dead end.
- A side-by-side contrast drill for look-alike sets; hiding the picture in
  Hold It! for letters at box 2 or higher.
- Longer words, word chains, a round-completion bonus, per-letter miss
  counts to find weak recognizer rules, and tuning intervals from real data.

## 6. How this was made, and its limits

Claude (Fable) orchestrated seven calls to Fireworks Nexus Auto through
`scripts/fw.ts`, about 8.8k tokens in and 41.6k out. Nexus routed four calls to
`deepseek-v4p1-flash-1214-ultrafast` and three to `glm-5p3`.

| Lens (model) | Kept | Rejected |
| --- | --- | --- |
| Spaced repetition (DeepSeek) | Leitner boxes over ease factors; `null` = due now; one move per day; spelling hits count; no gate | — |
| Motor learning (GLM) | Contrast pairs; M after N; look-alikes adjacent in review; misses never demote | A `recognizerSuspect` counter; its pack order |
| Game design (DeepSeek) | 6 cards; no "overdue" wording; nudge, not gate | Pushing unseen due letters forward a day (the cap does this without rewriting dates) |
| Teaching and words (GLM) | Frequent letters early; honest framing of "sentences" | Its word lists (some used untaught letters); its per-letter tips (unverified, one was wrong) |
| Scheduler critique (DeepSeek) | Dropping the `slips` field and a same-day box-1 exception; migrated letters must not crowd out a new pack | Deferring contrast partners (free, since non-due cards are ungraded); showing the total due |
| Flow critique (DeepSeek) | W into pack 4; the gate's dead end, so the gate is deferred | Renaming to "Memory Check" |
| Word lists (GLM) | Candidates only; all lists were re-checked by script | — |

The four proposals each gave a different pack order; the final one is Claude's.

**What rests on evidence, and what is a guess.** Well established in general
learning research: practice spread over days is retained better than the same
practice massed, and producing an answer from memory strengthens it more than
looking at it again. Reasonably supported but less uniform, especially for motor
skills: mixing similar items helps tell them apart, at the cost of feeling
harder. Design guesses: the box count and intervals, 6 cards, Peek as the
forgetting signal, never demoting on a miss, and every pack grouping.

**Limits.** None of this has been measured on players. Fluent Deaf signers have
not reviewed the pack order, the look-alike families or any coaching text. The
schedule only runs when the player opens the game. Whether the recognizer can
separate the new letters, above all M/N from the other fists and P from K, is
not yet known, and it decides how fair the 3-exact-hit unlock is. Words were
checked for letters, not for how common they are.
