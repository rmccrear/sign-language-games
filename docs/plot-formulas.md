# Plot formulas for Sign Stories

**Status: Sign Stories plays these with no model.** The stories are in `packages/shared/src/plot-formulas.json`. `plot-formulas.ts` beside it loads them, fills in the blanks and checks their structure. `formula-story.ts` turns a formula into four scenes and an ending, and the story screen (`apps/web/app/story/index.tsx`) plays one after a genre's bundled opening. No scene is requested from the API any more, and no model has been run on the formulas.

## Goal

Sign Stories asks a cloud model to invent every scene from scratch, so plots wander. The formulas move the plot out of the model and into data. Each one is a finished five-beat story with blanks. A small on-device model (roughly 1-4B parameters) then has one small job at a time: reword one beat. Plain code can also fill the blanks and give a playable story with no model at all.

## What the research said, and what we did with it

| Finding | Source | Design choice |
| --- | --- | --- |
| Planning the whole storyline first beat planning as you go: readers preferred it for coherence (49% v 28%) and staying on topic. | [Plan-and-Write, Yao et al. 2019](https://ar5iv.labs.arxiv.org/html/1811.05701) | All five beats are fixed before the first scene. The model never plans. |
| Feeding a plan back into each prompt gave long stories a more coherent plot (+14 points) and kept them on the premise (+20). | [Re3, Yang et al. 2022 (abstract)](https://arxiv.org/abs/2210.06774) | Every prompt carries the current beat, not the story so far. |
| Very small models write fluent, consistent short stories in simple vocabulary and can follow a one-line summary or a word list. Creativity and tracking context are what they lose first. | [TinyStories, Eldan and Li 2023](https://ar5iv.labs.arxiv.org/html/2305.07759) | Ask for surface wording only. Keep grade-3 English. Give the summary of the beat, never ask for a plot. |
| Output can be forced to match a grammar or JSON schema while it is generated. The schema is not shown to the model, so the prompt must still describe it. | [Willard and Louf 2023 (abstract)](https://arxiv.org/abs/2307.09702), [llama.cpp grammars](https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md) | Structure comes from our JSON plus a grammar, not from the model's goodwill. |
| Strict output formats can lower reasoning quality. | [Tam et al. 2024 (abstract)](https://arxiv.org/abs/2408.02442) | Keep the model's output tiny and flat: a few short strings, no nested plan. |
| "Branch and bottleneck": choices split and rejoin at shared events. Without remembered state it is really a "gauntlet", which is the easiest shape to author and lets players see most of the content. | [Ashwell, Standard Patterns in Choice-Based Games](https://heterogenoustasks.wordpress.com/2015/01/26/standard-patterns-in-choice-based-games/) | Four moves per beat, all leading to the same next beat. Three endings give the path a little weight. |
| Storylets (small scenes unlocked by state) scale better than branching trees. | [Emily Short, Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/) | Not used yet. A possible next step if we want choices to matter more. |
| Story spine: routine, "but one day", a chain of "because of that", "until finally". | [Kenn Adams interview, NPR/WUNC](https://www.wunc.org/2026-06-23/meet-the-creator-of-the-story-spine-an-8-sentence-tool-to-create-and-analyze-stories) | Each move's `result` is a "because of that" that hands over to the next beat. |
| Kishotenketsu: set-up, development, twist, resolution. Conflict is optional. | [Wikipedia](https://en.wikipedia.org/wiki/Kish%C5%8Dtenketsu) | The `discovery` beat is the twist. Most formulas turn on a misunderstanding, not a fight. |
| Folk tales reuse a small set of ordered functions and roles (lack, departure, a donor who tests the hero, return). | [Wikipedia on Propp](https://en.wikipedia.org/wiki/Vladimir_Propp) | Fantasy fetch quest and its keeper. |
| Quest, Voyage and Return, and Comedy (confusion until one clarifying event) as basic plots. Critics say the scheme is applied too rigidly. | [Wikipedia, The Seven Basic Plots](https://en.wikipedia.org/wiki/The_Seven_Basic_Plots) | Used as names for shapes, not as rules. |
| Freytag's five parts end in a fall and catastrophe. | [Wikipedia](https://en.wikipedia.org/wiki/Freytag%27s_Pyramid) | We kept five beats but replaced the fall with a warm ending. |
| Kids' mysteries: plan the reveal first, spread fair clues, use a red herring, no clue dump at the end. | [Fleur Bradley, SCBWI blog](https://scbwi.blogspot.com/2024/05/3-tips-for-writing-mystery-for-kids.html) | Mystery formulas were written backwards from a harmless reveal. |
| Spooky for kids: familiar place, slow build through sounds, harmless explanation, scary figure becomes a friend, safe ending. | [FriesenPress](https://www.friesenpress.com/blog/2025/16/10/the-anatomy-of-a-spooky-tale-for-kids) | Every spooky formula follows build-up, reveal, comfort. |
| Language tasks work best when there is a real gap to close: missing information, or an opinion to share. Slice-of-life stories often have no plot at all. | [Wikipedia, task-based language learning](https://en.wikipedia.org/wiki/Task-based_language_learning), [Wikipedia, slice of life](https://en.wikipedia.org/wiki/Slice_of_life) | Everyday formulas are small real tasks with a hitch, so there is something to say at each beat. |

**Where the evidence is thin.** The genre advice for mystery and spooky comes from practitioner blogs, not studies. I found no craft source specific to space adventure, so those four reuse general shapes. No source tested 1-4B models on beat-by-beat rewording: TinyStories models were trained for that one task, and the planning papers used other model types. Three papers were read as abstracts only (marked above). Treat the small-model claims as a reasonable bet, not a result.

## The 20 formulas

| Genre | Title | Pattern |
| --- | --- | --- |
| fantasy | The Missing Ingredient | fetch quest with a helper who sets a test |
| fantasy | The Grumpy Guardian | the feared monster who needs help |
| fantasy | The Spell That Went Sideways | story spine chain of "because of that" |
| fantasy | Through the Little Door | voyage and return |
| space | The Strange Signal | kishotenketsu twist |
| space | The Stowaway | taking the lost one home |
| space | Stuck on the Small Moon | breakdown and trade |
| space | The Call from Far Away | rescue |
| mystery | The Vanishing Prize | whodunit with a red herring |
| mystery | The Borrowed Things | trail of clues to a kind secret |
| mystery | The Great Mix-Up | comedy of errors |
| mystery | The Secret Helper | stakeout for a secret do-gooder |
| spooky | The Bump in the Night | build-up and release |
| spooky | The Ghost Who Lost Something | the helpful haunting |
| spooky | Who Is Scared of Whom? | mirror reversal |
| spooky | One More at the Door | cumulative tale, rule of three |
| everyday | The Wrong Order | service script with a hitch |
| everyday | The Right Bus | finding the way (information gap) |
| everyday | Lost and Found | problem and solution |
| everyday | A New Friend | small talk to friendship |

## How to use them, one beat at a time

1. **Code picks** a formula for the genre and one option per slot. Keep the picks for the whole story.
2. **Code fills** the current beat: `situation`, and each move's `action` and `result`.
3. **Scene text** is the previous move's `result` followed by this beat's `situation`, plus "What do you do?" (or "What do you say?" for everyday).
4. **Choices A-D** are the four `action` strings. Their `category` values are already valid and different, so the intent check passes by construction.
5. **After the climax**, show the ending beat's `situation` and one of the three `endings`. Any ending fits any path. Pick at random, or by the category the player chose most.
6. **Words and cues** (the fingerspelled word and the "B for Boo" cue) are added by another layer. That layer may need to nudge the wording of an action.

The model is optional at every step. If it is missing, slow, or returns something invalid, show the filled template as it is.

### Worked example

Formula `the-stowaway`, beat 2 (`complication`), with `hidingSpot` = "the sock drawer" and `stowaway` = "a small space penguin". The player just chose "Whisper hello." The whole prompt:

```text
Rewrite this scene for a children's story game. Keep every fact. Use simple words.
Write 2 short sentences, then stop.

Before: It wakes with a jump and begins to sniffle.
Scene: Your little guest is lost and wants to go home. It can only point out of
the window and draw a wobbly picture in the dust.
```

That is about 60 words, with no story history and no JSON. Constrain the reply to plain text of a fixed maximum length. The choices need no model call: they are the four filled actions ("Match the drawing to your star charts.", and so on). If you also want the model to reword a choice, send one action at a time and ask for one imperative sentence.

## Limits and what is untested

- **No model of any size has been tried on these prompts.** The app shows the filled templates as they are.
- **It is a gauntlet.** Moves change the next sentence, not the plot. Replaying a formula with new slot picks changes the surface only. Twenty formulas will feel repetitive sooner than free generation does.
- **Results are bridges, not consequences.** A `result` was written to lead into the next beat for any slot pick. Some are vague on purpose ("the trouble fades away").
- **Slot combinations were spot-checked, not all read.** A script checked the structure and I read about 60 random fills. There are thousands of combinations, and a few will sound odd.
- **Everyday moves are things to say**, written as the sentence itself, like the existing cafe story. The other genres use short commands.
- **Cues are partial.** Actions were not written around the choice letters A-D. `formula-story.ts` orders the four moves so the most of them contain a word starting with their letter ("A for Ask"). About half the choices get a cue; the rest show their category. Spelling words are not added: Sign Stories is played with single letters, and Spelling Stories has its own written stories.
- **British spelling** ("cosy", "pyjamas") follows the existing stories.
