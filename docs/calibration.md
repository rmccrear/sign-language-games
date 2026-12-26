# Classifier calibration on real hands

Source: Mendeley ASL Image Dataset (CC BY 4.0). Citation and license are in
[data/README.md](../data/README.md). Landmarks come from the same MediaPipe
1.4.0 hand model the web app ships. Only these summary numbers are
committed; the images and landmarks stay local.

## Reproduce

```bash
# images (A–D) extracted under data/external/mendeley-asl/imgs/
python scripts/extract-landmarks.py --model apps/web/public/mediapipe/hand_landmarker.task \
  --root data/external/mendeley-asl/imgs/Dataset_Original/Train --out data/external/mendeley-asl/train.jsonl --stride 4
python scripts/extract-landmarks.py ... --root .../Dataset_Original/Test --out .../test.jsonl
python scripts/extract-landmarks.py ... --root ".../Controlled Evaluation Dataset" --out .../eval.jsonl
bun scripts/eval-classifier.ts data/external/mendeley-asl/{train,test,eval}.jsonl
```

MediaPipe found a hand in 73–100% of images, depending on the set. That
gives 5,536 hands: 3,114 train (every 4th video frame), 118 test, and 2,304
controlled evaluation.

## Results (Dec 15)

| Set | Top-1 before | Top-1 after | Confirm before | Confirm after | False-confirm after |
| --- | --- | --- | --- | --- | --- |
| Train | 77.6% | **98.8%** | 68.9% | **98.0%** | 1.2% |
| Test | 74.6% | **97.5%** | 71.2% | **95.8%** | 2.5% |
| Controlled eval | 75.2% | 76.3% | 65.3% | 72.7% | 14.4% |

"Confirm" means the target letter scores ≥ 0.7, which is what the game
requires. "False-confirm" means a different letter also scores ≥ 0.7.

What changed:
- **D** went from 10% to 64% top-1, and to about 98% outside one clip. Real
  D hands keep the middle, ring and pinky loosely bent to meet the thumb,
  not curled into a fist. The rule now asks that the index stand out above
  the middle and ring fingers, with the others bent on average, and the
  thumb near the middle finger.
- **B:** real signers rarely fold the thumb far across the palm or press
  the fingers fully together. Both checks are looser now, because straight
  fingers already separate B from the other letters.
- **C:** a new guard requires that the index not stand out. Before it, a D
  hand also passed as C (608 false confirms).
- **A:** unchanged (99%).

Known gap: the controlled-eval D clip (478 frames) is filmed side-on with
the wrist out of frame. Our ratios are measured from the wrist, so they skew
when MediaPipe guesses the wrist position. Measuring joint angles instead of
distances from the wrist would fix this. The app already asks players to
keep their whole hand in frame.

## Letter packs 2–3 (O L I Y F G T S E), Dec 15 night

These letters were added later with rules tuned against synthetic fixtures.
On real hands they did poorly: T was right 1% of the time (read as A), I 3%
(read as Y), S 15%. We extracted the same three sets for these letters:
17,914 hands in total across all 13 letters. Run
`bun scripts/feature-percentiles.ts <jsonl>` to see every measurement per
letter; it uses the new `measureHand`, so the numbers match the classifier
exactly.

| Set | Top-1 before | Top-1 after | False-confirm before | False-confirm after |
| --- | --- | --- | --- | --- |
| Train (10,667) | 71.3% | **97.4%** | 33.6% | **4.1%** |
| Test (372) | 81.5% | **93.5%** | 24.7% | 8.6% |
| Controlled eval (6,875) | 37.6% | 55.7% | 49.5% | 34.2% |

Per-letter top-1 on train after the change: A 97, B 100, C 96, D 99, O 97,
L 96, I 98, Y 97, F 100, G 96, T 97, S 96, E 97.

What separates the look-alikes (training set, 10th–90th percentile):
- **A vs T:** thumb tip to the middle knuckle. A 0.49–0.67, T 0.21–0.35.
- **T vs S:** fingertips to the thumb. T 0.80–0.95, S 0.29–0.52.
- **S vs E:** thumb angle to the index. S 89–116°, E 50–77°. Also, E's
  thumb stays close in (thumb-out 0.40–0.57).
- **I vs Y:** thumb distance from the pinky knuckle. I 0.87–1.11, Y 1.39–1.77.
- **G vs L:** thumb tip to index tip. G 0.43–0.97, L 1.24–1.51.
- **G vs D:** thumb tip to middle tip. G 0.71–1.03, D 0.09–0.23.
- **F:** the index is bent (0.97–1.11) and touches the thumb (0.13–0.22).

Scoring note: a letter's score is the geometric mean of its checks, so one
failed check among five or six passing ones can still average above 0.7.
The deciding checks (above) therefore use narrow sigmoids, so a hand on the
wrong side of the gap scores near 0.

Fixtures: the synthetic A, T, Y and E fixtures were re-fit by grid search,
so the keyboard simulation and the tests now match real geometry. The
planar fixture model can't tuck T's fingertips away from the thumb while
keeping the thumb near the index knuckle, so that one fixture test bound
is the rule's threshold (0.42) rather than the real-hand range.

The controlled-eval set stays low (D 1%, F 26%, G 22%). It is filmed with
the wrist out of frame and the hand side-on, which skews every
measurement taken from the wrist. That's issue #2 (joint angles).

## C tightened (user report: "C accepts anything"), Dec 16

Real dataset signs almost never passed as C: 0.5% of 5,327 hands of letters
we don't recognize (H K M N P Q R U V W X) did. The leak came from
**relaxed, in-between hands**, which the dataset doesn't contain. 24.6% of
synthetic relaxed hands (random blends of open, fist, A, B and O with
jitter) passed as C. Compared with real C hands (95th percentile), those
hands had the fingers further apart (0.36 vs 0.28) and the thumb not facing
the fingertips (0.90 vs 0.81).

C now also requires, using real-C ranges: fingers together (spread < 0.30),
thumb facing the fingertips (thumb to middle tip < 0.86, fingertips to
thumb < 0.86, thumb to index tip < 0.80, thumb angle < 36°), and a narrower
bend window (ratio 0.97–1.26).

| | Before | After |
| --- | --- | --- |
| Relaxed hands passing as C | 24.6% | **6.4%** |
| Real C confirmed (train) | 93.6% | **96.1%** |
| Real C confirmed (test, n=29) | 89.7% | 82.8% |
| Unrecognized letters passing as C | 0.5% | 0.7% |

The C fixture's thumb pointed away from the fingers (75°). It was refit to
match a real C (24°, 0.55 from the index tip).

## False-positive check: hands that aren't a finished sign, Dec 16

`bun scripts/negatives.ts <letters.jsonl> --others <others.jsonl>` reports
how often each letter confirms on three negative sets:
- **In-between:** two real hands of different letters, aligned and blended
  30–65% of the way, like a hand mid-transition or not yet formed.
  Passing as one of the two end letters is counted separately ("near end");
  the 600 ms hold is what filters those out.
- **Relaxed:** synthetic resting or half-closed hands, always between two poses.
- **Unrecognized:** 5,327 real hands of H K M N P Q R U V W X, letters the
  game doesn't teach.

**Fixed G.** G checked "middle, ring and pinky curled" as an average, so an
extended middle finger got averaged away. Half of all unrecognized hands
passed as G (R, K, H, V, U). Each finger is now checked on its own: real
G middle ≤ 0.81, those letters ≥ 1.15. Unrecognized hands passing as G went
from 49.6% to 7.6%, and passing as any letter from 79.5% to 37.3%. Real G
still confirms 97% (train) and 90% (test).

Still open (from the report): S accepts M/N (thumb under the fingers,
genuinely close), D accepts Q, E accepts X, and relaxed hands still pass as
C (15%), S (10%) and E (9%). The synthetic relaxed set is a stand-in;
recorded real relaxed hands would make a better negative set.

### Recording real "Not a sign" hands

The contribute screen has a **Not a sign** label: record a hand that should
not count as any letter (resting, half-formed, or moving into and out of the
chosen letter). Then:

```bash
bun scripts/export-samples.ts --remote --out takes.jsonl
bun scripts/analyze-samples.ts takes.jsonl --not-sign-out not-sign.jsonl
bun scripts/negatives.ts data/external/mendeley-asl/all-train.jsonl --recorded not-sign.jsonl
```

Any letter confirmed on a not-sign take also shows up in `analyze-samples`
as a false accept. Not-sign takes are never written to letter eval lines.

## Packs 4-7 (U H W, R V N, K P M, X Q), Dec 18

The 11 still letters use the same method. Hands found: 5,327 train, 318 test
and 3,868 controlled evaluation (MediaPipe found a hand in 45% of those 8,661
images). Extract them with `--letters HKMNPQRUVWX`, then append each file to the
matching 13-letter file.

| Set | Hands | Top-1 | Confirm | False-confirm |
| --- | --- | --- | --- | --- |
| Train | 15,994 | 96.5% | 96.8% | 7.2% |
| Test | 690 | 95.2% | 94.8% | 8.1% |
| Controlled eval | 10,743 | 62.2% | 57.6% | 28.2% |

On the original 13 letters alone, the old rules scored 97.5 / 93.8 / 58.9% top-1.
Those numbers are not directly comparable: there are now 24 letters to confuse.

How often each new letter gets an "exact" grade, in percent. Exact is what the
game needs to unlock a pack: the letter is accepted and no look-alike from its
family fits better.

| | H | K | M | N | P | Q | R | U | V | W | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Test | 97 | 90 | 93 | 100 | 83 | 100 | 100 | 100 | 100 | 100 | 83 |
| Controlled eval | 75 | 33 | 46 | 73 | 80 | 45 | 40 | 59 | 6 | 96 | 55 |

V has only 36 controlled-eval hands.

What separates the look-alikes:
- **U, V, R:** the gap between the index and middle tips, and which side the
  middle finger is on (crossed means R).
- **H vs U, P vs K, Q vs G:** which way the fingers point.
- **K vs V:** the thumb, up between the two fingers.
- **M, N, T:** which finger the thumb sits beside.
- **S vs E:** thumb tip height against the middle knuckle (S above -0.67
  knuckle-line lengths, E below).
- **S vs M and N:** how tightly the fingers fold. For N, the pinky tip's height
  above the thumb base; for M, the ring finger's last joint above the pinky tip
  (S at most 0.27, M at least 0.31, 5th-95th percentile on the tuning clips).
  Thumb depth is still checked, but it is MediaPipe's least reliable axis.
- **X vs D:** the bent index finger.

D, G, S, T and E were tightened because they accepted some of the new letters.

**Cautions.**
- Most training letters come from one or two video clips, so the training score
  says little about other people's hands.
- The S, M, N, T and E cutoffs were tuned on train plus controlled eval, so
  controlled eval is not an untouched check for them. The test set was looked
  at while iterating.
- **S was fixed after a dip.** Adding M and N first cut its exact rate on test (30
  images, 3 clips) from 73% to 63%. The height checks above raised it to 80%, and
  on eval from 78% to 99%. The cutoffs come from train and eval clips, but test
  results showed us that M's rule needed the extra check, so 80% is not a fully
  independent result.
- **The cost:** S is looser on unfinished hands. Synthetic relaxed hands that pass
  as S rose from 4% to 10%, while E's fell from 9% to 1%.

**Unfinished hands** (`bun scripts/negatives.ts`, no real "unrecognized" set any
more, since all its letters are now taught): 41% of synthetic relaxed hands
match at least one of the 24 letters, mostly C (15%) and S (10%). X is the
loosest new letter: it accepts 12% of hands halfway between two other letters.
The game only checks the letter it asked for, and needs a steady hold.

## J and Z: movement instead of a pose, Dec 18

J and Z can't be scored from one frame, or from a start and an end pose: J is an
I at both ends and Z a pointing finger at both ends. `motion.ts` follows one
fingertip (pinky for J, index for Z) through three steps:

| Step | J | Z |
| --- | --- | --- |
| Hold the start shape still | 300 ms | 300 ms |
| Draw | 300-2000 ms | 500-3000 ms |
| Stop | 200 ms | 200 ms |
| Hand lost, still tolerated | 250 ms | 250 ms |

Distances are in hand sizes (wrist to middle knuckle), corrected for the 4:3
picture and frozen before the stroke, because turning the hand makes it look
smaller. Either mirror image counts, so left hands work. With J possible, a
moving I does not count as I.

**Every number is a guess.** There are no recordings of real J or Z movements, so
all of this ran on simulated hands:

| Simulated movement | Accepted |
| --- | --- |
| 2,000 random clean strokes each (12-30 fps, any size, tilt up to 22 degrees, jitter) | J 98.8%, Z 99.9% |
| Random seven-part scribbles with the right handshape | J 10.6%, Z 2.0% |
| J drawn partly by turning the wrist, 300 each of five mixes | 0%, 62%, 74%, 0%, 8% |

The last row is the main risk. We don't know how closely those mixes match how
people sign J, so the rule was not loosened to fit them.

**To tune it:** on the Contribute screen, record J and Z (4 seconds each: still,
draw, stop), from several people and both hands, plus still I's and random
pointing as "Not a sign". Then run the export and `analyze-samples` commands
above, which replay each take through the detector.

The tracker also used to skip camera frames that arrived slightly early. In a
simulation, a 30 fps camera was delivering about 19 fps.

## The camera's shape (user report: "A and Y are hard, rotation matters a lot"), Dec 19

Landmark x is a fraction of the picture's width and y of its height. The rules
were tuned on square photos, but the webcam picture is 4:3, so every player's
hand was measured squashed, by an amount that changed with its tilt. `camera.ts`
now restores true proportions (`trueShape`) before any letter is scored. Raw
landmarks stay as the camera gives them for drawing, J/Z and recorded takes;
exported eval lines are in true proportions.

Accepted as exact, dataset hands seen through a simulated 4:3 camera:

| | Before | After |
| --- | --- | --- |
| Y, upright (train) | 49% | **97%** |
| A, upright (train) | 78% | **97%** |
| U, upright (train) | 70% | **95%** |
| All letters (train / test / controlled eval) | 90.8 / 89.6 / 52.5% | **96.4 / 94.3 / 56.5%** |
| A given wrong letter (train / test / controlled eval) | 0.61 / 0.46 / 1.29% | **0.21 / 0.22 / 1.06%** |

Tilting in the picture plane by up to 30 degrees no longer matters, except for
letters defined by direction (H, K, G, Q). Turning the palm away from the camera
still does.

**Turned hands** (Dec 25). Real photos accepted as exact, by how far the knuckles
tip toward the camera: E 57% up to 30 degrees, 0% past it; T 68% / 9%;
N 84% / 0%; I 66% / 2%; Y 71% / 5%. A turned side-on (palm width under 0.7 of the
palm length, normally 0.81) passed 5 of 18 times. Rotating saved landmarks does
not reproduce this: the rules use 3D distances, so the loss is most likely
MediaPipe misplacing fingers it sees at an angle. The rules are unchanged; a failing hand outside its letter's
normal range is told to turn back before any finger hint (`rotationHints`).

**Held signs** (`hand-change.ts`): after a letter is accepted, the same hand must
not count as the next one. The first rule was tested only on simulated hands and
blocked 12% of correct next signs on dataset hands (TH, SH, WH, GH over 90%).
The new one blocks about 0%: a hand is still held if it moved under 0.15 hand
sizes or still scores as the old letter, and look-alikes are left to grading.
The pairs came from different photos, so real play may differ.
