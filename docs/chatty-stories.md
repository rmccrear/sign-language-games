# Chatty Stories: plan for an open-ended mode

**Status: plan only, nothing is built.** Written Dec 19, 2026 on branch `open-world`.

## The idea

The player wanders a world that Fireworks writes as they go. They talk to
characters, travel between places and follow odd things they notice. Small
plots start, deepen and finish, and then the world carries on and remembers what
happened. Two worlds first: **fantasy** and **space**.

Sign Stories already continues forever, but each scene knows only the one before
it, so the story wanders. Chatty Stories adds three things:

1. **Story material** we write ahead of time: places, characters and plots.
2. **A selector** that gives the model only the beginning, middle or end of it.
3. **Memory**: where the player is, who they met and what they did.

**Division of labour:** code owns the map, the plot position and the rules. The
model owns the words, the jokes and the surprises.

## What one turn looks like

> *The troll's growl turns into a hiccup.* "Don't you dare laugh," he mutters.
> What do you do?
>
> - **Sign A** to ask how long he has had them. *(plot)*
> - **Sign B** to bring him a big cup of water. *(plot)*
> - **Sign C** to check the humming under the bridge. *(explore)*
> - **Sign D** to dash to the Castle Market. *(travel)*

Every turn has two plot moves, one exploring move and one travel move, so the
player can always leave the plot. Each turn also has one spoken line from a
character, which is what makes it chatty.

## Story material

One "world pack" per world in `packages/shared/src/worlds/`. Draft sizes:

| Part | Amount per world | Sent to the model |
| --- | --- | --- |
| Core: setting, tone, the player's job | about 80 words | always |
| Places, each with exits | 6 | the current one, plus exit names |
| Characters: voice, want, secret | 6 | at most 2 who are here |
| Oddities, for exploring moves | 8 | 1 |
| Plots | 4, from PR 14 | the current beat only |

Places, characters and plots are each written **in three parts**, so one selector
works on all of them:

| | Beginning | Middle | End |
| --- | --- | --- | --- |
| **Moss the hedgehog** (fantasy) | Collects lost buttons and names each one. | Is hunting for one special button, and will not say why. | The button opens the little door. Moss wants to go home. |
| **The Comet Market** (space) | Stalls drift about. Everyone shouts prices in songs. | One stall is always shut, but its lamp is warm. | The stall belongs to someone waiting for a letter you carry. |

### What PR 14 gives us

[PR 14](https://github.com/rmccrear/sign-language-games/pull/14) has four fantasy
and four space plots with five beats each. They fit this split directly:

| Part | PR 14 beats | Job given to the model |
| --- | --- | --- |
| Beginning | hook | Make the player curious. Do not say why. |
| Middle | complication, discovery | Add a hitch, then turn the truth over. Do not solve it. |
| End | climax, then ending | Reach the big moment, then finish warmly. |

We also reuse its blank-filling code, its three endings per plot (collectible),
and its ready-written choices as the fallback when the model fails.

The plot text is being revised in the `funnier-plots` worktree, where the edits
are not committed yet. This plan relies only on the file's structure, so those
edits can land separately. Merge PR 14 before building step 2.

## Choosing beginning, middle or end

A pure function, `selectMaterial(pack, state)`, returns the exact text to send.
The part is set in two ways:

**1. Automatically, as the player goes.**

| Part | Moves on after |
| --- | --- |
| Beginning | 1 plot move |
| Middle | 2 plot moves (one per beat) |
| End | 1 plot move, then the ending |

Travel and exploring do not move the plot, so wandering is free. After 3 turns
away from it, the plot comes to the player: a character turns up with news.
When a plot ends, its ending is collected, the facts stay in memory, and a new
plot opens at its beginning. After all four, they return with new blanks filled in.

**2. By hand, when starting.** The start screen offers **Start a new tale**,
**Jump into the middle** and **Head for the big finish**. Jumping ahead shows a
short recap, filled from the skipped beats with no model call. `?part=middle` in
the address does the same, for sharing, demos and testing.

Later parts are never sent early, because a model that can see the ending uses it.
That happened in the test below.

## Memory

Saved in the browser (`slg.chatty.v1`), one save per world:

- place, plot, beat, filled blanks and turns since the last plot move
- characters met, items held (up to 6) and plots finished
- up to 12 short facts proposed by the model, such as "Moss owes you a favour".
  Code trims them and drops repeats; the oldest go first

The server stays stateless. It receives ids and looks the material up itself. The
facts and last choice are the only free text it accepts, with length limits as today.

## Speed: what I measured

I ran 12 trial turns through `scripts/fw.ts` on `auto`, one at a time, using two
PR 14 plots and all three parts. This is a small sample from one afternoon.

| | Result |
| --- | --- |
| Typical time | 4.6 s median; 10 of 12 finished in 1.7–6.0 s |
| Slow ones | **24.7 s and 133.5 s** |
| Passed every check first time | **5 of 12** (DeepSeek 5 of 6, GLM 0 of 6) |
| Why they failed | a bad letter cue in all 7; repeated action types in 3; a wrong mix of moves in 1 |

Two things went wrong that the checks do not catch. One travel choice finished the
whole plot in its result line, and one scene used the ending's text too soon.
Both had been sent the ending text.

What the plan does about it:

| Problem | Answer |
| --- | --- |
| Waiting | Every choice comes with a one-sentence **result**, shown the moment it is signed. The next turn loads behind it. |
| Very slow calls | Stop at 8 s, try once more, and give up at 12 s in total. |
| Failed calls | Show the PR 14 beat with its blanks filled in. The player never hits a dead end. |
| Bad letter cues | Drop the cues and keep the scene, instead of retrying. This alone would have rescued 3 of the 7. |
| Wrong mix of moves or types | Code assigns each choice its move and action type before asking. |
| Endings given away | Send the ending only on the final turn. |

We do not write all four next turns in advance. It would cost four times as many
calls and would hit the limit of 10 a minute.

## Where the code goes

| Piece | File |
| --- | --- |
| World packs and their checker | `packages/shared/src/worlds/` |
| State, pacing, selector, fallback (pure, tested) | `packages/shared/src/chatty.ts` |
| `POST /chatty/turn`, with its own rate limit | `apps/api/src/chatty.ts` |
| Screen and start picker | `apps/web/app/chatty.tsx` |
| Save file | `apps/web/src/story/chattyStore.ts` |

The camera, hold-to-choose and XP code is reused. The story screen is already
1,369 lines, so Chatty Stories gets its own screen and shares only the pieces it
needs. `callFireworks` gains a timeout, which would also help Sign Stories.

## Build order

1. **Material:** the two world packs and a checker. Every exit leads somewhere,
   every entry has three parts, and nothing is scary or cruel.
2. **Engine:** state, selector, pacing and fallback. At this point the mode can be
   played from start to finish with no model at all.
3. **Writer:** the API route, prompt, time limits and checks. Repeat the 12-turn
   test; aim for at least 10 usable turns and nothing over 12 s.
4. **Screen:** start picker, play, result line, save and resume, home card.
5. **Later:** spelling words instead of A–D (using unlocked letters), a map of
   places visited, and more worlds.

Following our usual practice, Fireworks writes the code from specs, Claude writes
the specs and reviews, and the work lands as a PR with a "What Fireworks did" section.

## Risks

- **Two dates.** Buildathon submissions close **Sun Dec 20, 8:59 PM PST**, and the
  Fireworks key expires **Dec 22**. After that, live writing stops unless the key
  is replaced, and only the fallback plays.
- **A–D teaches little over a long session.** Open-ended play with four letters is
  mostly repetition. Step 5's spelling is what makes it worth learning from.
- **Unread text.** Players will see words nobody has reviewed. Tone rules and a
  blocked-word check help, but do not guarantee every line.
- **Sameness.** Four plots per world will repeat. Places, oddities and memory hide
  that for a while; more plots are the real fix.

## Assumptions to confirm

- "Select beginning, middle or end" means both automatic pacing and a choice for
  the player at the start.
- "Chatty" means every scene has a character speaking.
- The first version uses A–D, and spelling follows.
