# Usability survey (Dec 19, 2026)

**What this is:** one expert walkthrough by Claude, prompted by two complaints:
some pages have no way back to the top menu, and options are hard to see because
you have to scroll. It is not research with real players. Severity and size are
the reviewer's judgment.

**How it was done:** every page, plus the states inside pages, in a desktop
browser at four sizes: phone 375x812, tablet 768x1024 and 1024x768, laptop
1280x720. The browser had **no camera**, so signs were simulated with the
keyboard and every camera page was seen in its "camera blocked" state. No story
server was running, so AI scenes showed their error state.

**Reading the numbers:** "1280 in 614" means 1280 px of content in a 614 px
space, so more than half is hidden. Size: S is under an hour, M a few hours,
L needs a design decision.

## 1. Way back to the top menu

"Before" is `main`; "after" is this PR. Each page was opened directly by its
address, which is the same as a refresh or a shared link, at all four sizes, at
the top and scrolled to the bottom. The result was the same at every size.

Before, pages reached from inside the app also had a small back arrow in the
header. It went back one step, and it was missing after a refresh or shared link.

| Page or state | Before: after a refresh or shared link | After: at the top | After: scrolled down |
| --- | --- | --- | --- |
| Sign Cards | None | Home link | Home link |
| Sign Cards, unknown letter | None | Home link | Home link |
| Hold It!: playing | None | Home link | Home link |
| Hold It!: success | None (four buttons, none to the menu) | Home link | Home link |
| Hold It!: time's up | None | Home link | Home link |
| From Memory: nothing learned yet | None | Home link | Home link |
| From Memory: playing | None | Home link | Home link |
| From Memory: round summary | Home button | Home link and button | Home link and button |
| Story picker, both modes | None | Home link | Home link |
| Sign Stories: reading, choosing, next scene | None | Home link | Home link |
| Sign Stories: next scene failed to load | None | Home link | Home link |
| Spelling Stories: reading, choosing, between chapters | None | Home link | Home link |
| Spelling Stories: ending | None (Play again, Choose another story) | Home link | Home link |
| Contribute: form, recording, reviewing a take | None | Home link | Home link |
| Unknown address | None ("Go back" and "Sitemap") | Home link and button | Home link and button |

The home page is the menu, so it has no Home link. Camera-blocked was the state
of every camera page here. The header is outside the scrolling area, so the link
never scrolls away.

## 2. Options visible without scrolling

An option counts as visible only if all of it is on screen and nothing covers it.
Sizes: phone 375x812, tablet upright 768x1024, tablet sideways 1024x768, laptop
1280x720. **Bold** marks options that are still hidden.

| Page | Options | | Phone | Tablet upright | Tablet sideways | Laptop |
| --- | --- | --- | --- | --- | --- | --- |
| Home: games | Sign Cards, Hold It!, Sign Stories, Spelling Stories | Before | 0 of 4 | 0 of 4 | 0 of 4 | 0 of 4 |
| | | After | 4 of 4 | 4 of 4 | 4 of 4 | 4 of 4 |
| Home: open letters, packs 1 and 2 open | 10 letters | Before | 4 of 10 | 10 of 10 | 4 of 10 | 4 of 10 |
| | | After | **0 of 10** | **4 of 10** | **0 of 10** | **0 of 10** |
| Sign Cards | Previous, Practice, Next | Before | Practice hidden | All | Practice hidden | Practice hidden |
| | | After | All | All | All | All |
| Sign Cards, unknown letter | 26 letters | Before | 6 of 26 | 12 of 26 | 16 of 26 | 16 of 26 |
| | | After | 26 of 26 | 26 of 26 | 26 of 26 | 26 of 26 |
| Story picker: letters | 5 stories and the other mode | Before | 4 of 6 | 6 of 6 | 6 of 6 | 5 of 6 |
| | | After | All | All | All | All |
| Story picker: spelling | 6 stories and the other mode | Before | 4 of 7 | 7 of 7 | 7 of 7 | 6 of 7 |
| | | After | All | All | All | All |
| Sign Stories: first scene | 4 choices | Before | 1 of 4 | 3 of 4 | 2 of 4 | 2 of 4 |
| | | After | 4 of 4 | 4 of 4 | 4 of 4 | 4 of 4 |
| Sign Stories: next scene, after choosing from the bottom | 4 choices and the story text | Before | 2 of 4, text off screen | 4 of 4, top cut off | 3 of 4, top cut off | 3 of 4, top cut off |
| | | After | 4 of 4 and text | 4 of 4 and text | 4 of 4 and text | 4 of 4 and text |
| Spelling Stories: chapter 1 | 4 choices | Before | 0 of 4 | 2 of 4 | 1 of 4 | 1 of 4 |
| | | After | 4 of 4 | 4 of 4 | 4 of 4 | 4 of 4 |
| Spelling Stories: chapters 2 to 8 (before: 4 and 7 only) | 4 choices each | Before | 0 of 4 | 1 or 2 of 4 | 1 or 2 of 4 | 1 of 4 |
| | | After | 4 of 4, but **3 of 4 in chapters 6 and 7** | 4 of 4 | 4 of 4 | 4 of 4 |
| Hold It! and From Memory: playing | Status and hold bar | Before | Visible | Visible | Hidden | Hidden |
| | | After | Visible | Visible | Visible | Visible |
| Hold It!: success and time's up | Result buttons | Before | All | All | All | All |
| | | After | All | All | All | All |
| From Memory: playing and summary | Peek, Skip; next steps | Before | All | All | All | All |
| | | After | All | All | All | All |
| Contribute: form | 5 answers, consent, Start | Before | Start hidden | All | All | All |
| | | After | All | All | All | All |
| Sign Stories: first scene | Generate new scene | Before | Hidden | Hidden | Hidden | Hidden |
| | | After | Visible | Visible | Visible | Visible |
| Contribute: recording | 26 letters, 3 kinds, Record | Before | Record hidden | All | Record hidden | Record hidden |
| | | After | All | All | All | All |
| Contribute: recording, other states (Common mistake, Not a sign, J, message after a take) | Record | Before | Not measured | Not measured | Not measured | Not measured |
| | | After | Visible | Visible | Visible | Visible |
| Contribute: reviewing a take | Save, Discard | Before | Not measured | Not measured | Not measured | Not measured |
| | | After | All | All | All | All |

The "More below" button has its own strip under the page, so it never covers
anything.

What is still hidden, and why:

- **Home letters:** the games took the top spot, so the letters moved just below
  them. A "More below" button points to them. Sign Cards also reaches every
  letter.
- **Spelling Stories, phone:** the longer story text pushes the last choice
  down. A "More choices" button shows. This was first measured in Spooky
  chapters 6 and 7 only. A later check of all 120 spelling chapters (Dec 20) found
  39 that don't show all four choices on a phone: 33 show 3 of 4 and 6 show
  2 of 4. Tablets and laptops show 4 of 4 in all of them.
- **Spelling Stories with the hint showing, phone:** fixed in a later PR. The
  hint now covers the camera bar at its own size, so no choice moves.
- **Contribute:** Download and Clear are below the fold at every size. They are
  extras, not choices needed to record.

Spelling Stories was measured in the Spooky story. Other stories have different
text lengths. Letters A to D were set as already practiced.

**Corrected Dec 20, after review.** An earlier version of this page was wrong in
four places, all now fixed in the app:

- Contribute showed Record on every size only in the default state. With "Not a
  sign" chosen on a phone, the "More below" button covered it.
- "Generate new scene" was hidden in Sign Stories but not listed.
- The Hint button (about 36 px) and the note box (about 41 px) were smaller than
  the 44 px claimed.
- On a phone, the "More choices" button did not show in chapters 6 and 7.

## 3. Everything found

- 27 findings fixed in this PR. One high-severity finding is left: on a phone
  without a camera, three games cannot be played (24).
- 11 findings left for later, ranked in the second table.

## Fixed in this PR

| # | Page and state | Size | What happened | Why it matters | Fix | Severity | Work |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Every page except home | all | No Home link (only the From Memory summary had a Home button). After a refresh or shared link the back arrow was missing too. | Players get stuck and must edit the address. | Shared "🏠 Home" link in the header of every page. | High | S |
| 2 | Home | all | "Choose a game" began about 2260 px down, under the whole letter deck (page 2682 in 748 on a phone). | The main menu was three screens away. | Games come first, two per row, with From Memory below them. | High | M |
| 3 | Sign Stories, mid-story | phone, laptop, tablet portrait | Phone showed only choice A (1280 in 614). Laptop cut off C and D; tablet portrait cut off D. Nothing hinted at more. | You cannot choose between options you cannot see. | Compact choice cards, help text moved below the choices. | High | M |
| 4 | Spelling Stories, mid-story | phone, laptop | Same problem, worse: 1476 in 614 on a phone, 1083 in 656 on a laptop. | Same. | The word and "Spell ... to" share one line. All four fit, except two long chapters on a phone (26). | High | M |
| 5 | Stories, after choosing | phone | The next scene opened still scrolled down, with its text off screen. | You miss what happened. | Each new scene starts at the top. | High | S |
| 6 | Hold It! and From Memory, playing | laptop | The hold bar, status and timer sat below the bottom of the window (859 and 821 in 656). | The feedback you need while signing was hidden. | Camera sits beside the letter on wide screens and is never taller than the window. | High | M |
| 7 | Any long page | all | No sign that there was more below. | Hidden options look like missing options. | Shared "More below" button while at the top of a page. | Medium | S |
| 8 | Unknown address | all | A black developer page titled "Unmatched Route". | Looks broken. | Friendly page with a way home. | Medium | S |
| 9 | Sign Cards, unknown letter (`/learn/7`) | all | The 26 letters ran off both sides of the screen. | Most could not be reached. | The letters wrap. | Medium | S |
| 10 | Many pages | phone | The floating feedback button covered "C →" and Practice, story cards, "or tap to choose" and the consent row. | Blocked real controls. | Feedback moved into the header. | Medium | S |
| 11 | Sign Cards | phone, laptop | "Practice it on webcam" was below the bottom (814 in 748; 768 in 656). | The next step was hidden. | Previous, Practice and Next stay fixed at the bottom. | Medium | S |
| 12 | Sign Cards | all | Every next or previous letter was added to history, so Back walked through each card. | Leaving took many presses. | Moving between letters replaces the page. | Medium | S |
| 13 | Hold It!, camera blocked | phone | Status text was drawn over "Try again", which could not be clicked while a hand was seen. | No recovery from the most common problem. | Message and button moved clear of the status, and clickable. | Medium | S |
| 14 | Stories, camera blocked | phone | The small camera frame cut off the message. | You cannot tell what is wrong. | Shorter message that fits. | Medium | S |
| 15 | Story picker | phone | The fifth genre was cut off and Spelling Stories was at 964 px (1104 in 748). | The second mode was easy to miss. | Two tabs at the top, compact cards. | Medium | M |
| 16 | Stories, server unreachable | all | Showed the raw text "Failed to fetch". | Means nothing to a player. | Plain message with what to do. | Medium | S |
| 17 | Contribute, first page | phone | Start was below the bottom, with no hint (872 in 748). | Looks like a dead end. | Tighter form that fits one screen. | Medium | S |
| 18 | Result after a hold | all | The buttons had no button role. | Screen readers did not announce them as buttons. | Role added. | Medium | S |
| 19 | Various | phone | Small targets: "or tap" 96x14, peek 49x19, Change story 102x29, "I'm ready" 88x27, close feedback 14x22, Try again 25 to 33 high. | Easy to miss with a thumb. | At least 44 px, apart from the header back arrow (30). Includes the Hint button and the note box. | Medium | S |
| 20 | Home, locked packs | all | Each locked pack took as much room as an open one. | Made the page long. | One row each. Trade-off: locked packs no longer show hand pictures. | Low | S |
| 21 | Home tips, taglines, small labels | all | Pale text, contrast as low as 1.91 (4.5 is the usual minimum). | Hard to read. | Darker text on the pages changed here. | Low | S |
| 22 | Stories | all | The page title was repeated under the header. | Used space the choices needed. | Title only in the header. | Low | S |
| 23 | Contribute, camera blocked | phone | The message ran into the frame-rate badge. | Untidy. | Message starts below it. | Low | S |
| 27 | Contribute, recording and reviewing | all but tablet upright | Record was far below the letters (958 px down on a phone). | Every take needed scrolling. | Letters, camera and Record fit one screen, side by side when wide. Save takes Record's place after a take. | Medium | M |
| 35 | Any page with "More below" | all | The button floated over the page and could cover a control, such as Record. This PR had introduced it. | A tap hit the wrong thing. | It has its own strip under the page. | High | S |
| 36 | Hold It! and From Memory | tablet | Turning the tablet restarted the camera while the clock ran. This PR had introduced it. | Lost time and tracking. | One layout that only changes styles, so the camera stays. | High | S |
| 37 | Sign Stories | all | "Generate new scene" was below the choices, off screen, with no hint. | Easy to miss. | Moved to the top of the story card. A failure message now shows at the top too. | Medium | S |

## Left for later

| # | Page and state | Size | What happens | Why it matters | Proposed fix | Severity | Work |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 24 | Hold It!, From Memory, Spelling Stories | phone | Without a camera there is nothing to do. The tip says to hold a key, but phones have no keyboard. (Letter stories can be tapped.) | A player who blocks the camera is stuck, with misleading advice. | Decide on a no-camera mode, and hide the keyboard tip on phones. | High | L |
| 25 | Buttons and badges | all | White text on teal is 2.17, on coral 2.78, on blue 3.48. | Below the usual 4.5 minimum. | Darken the palette in one go. | Medium | M |
| 26 | Spelling Stories, 39 of 120 chapters (first seen in Spooky 6 and 7) | phone | The last one or two choices need a short scroll. | Less quick to compare. | Shorter story text, or fold it once read. | Low | M |
| 38 | Spelling Stories, hint showing | phone | The hint pushed one or two choices down. **Fixed in a later PR:** the hint covers the camera bar instead. | Harder to compare while stuck. | Done. | Low | M |
| 28 | Camera games, camera blocked | all | Still says "Show your hand". | Contradicts the camera message. | Pause the prompt until the camera works. | Medium | S |
| 29 | Result after a hold | all | Keyboard focus stays behind the overlay. | Keyboard and screen-reader players lose their place. | Move focus to the overlay. | Medium | S |
| 30 | Header back arrow | all | 30x30 target. | Small for a thumb; Home now sits beside it. | Custom back button. | Low | S |
| 31 | Stories, XP message | all | Briefly covers the status and camera. | Hides feedback for a moment. | Move it. | Low | S |
| 32 | Browser tab | all | Always "Sign Language Games". | Tabs and history look the same. | A title per page. | Low | S |
| 33 | Home, locked packs | all | No hand pictures since finding 20. | Less of a preview. | Tap to expand. | Low | S |
| 34 | Stories, header row | tablet portrait | The label wraps and "Start over" drops to a second line. | Untidy only. | Shorter label. | Low | S |
| 39 | Feedback box over a story | all | A code review of the spelling PR (Dec 20) found that the letter-key stand-in can still sign letters while typing in the feedback box. Not re-checked in the browser here; it predates that PR. | Typing feedback could spell a word or pick a choice by accident. | Ignore letter keys while a text field has focus. | Medium | S |

Checked and fine: Tab shows a focus ring. (This list first said typing in the
feedback box does not trigger signs; see finding 39.)

## What was not checked

- A real camera, a real hand, a real phone or tablet, or a screen reader.
- Pages while the hand tracker is still loading.
- A live AI scene past the opening ones, since no story server was running.
  "Generate new scene" was tested with a stand-in reply and with a failure.
- The camera surviving a turn of the tablet was checked by the video element
  staying the same, with the camera blocked, not with a live picture.
