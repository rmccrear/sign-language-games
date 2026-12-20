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

## Summary

- 23 findings fixed in this PR. One high-severity finding is left: on a phone
  without a camera, three games cannot be played (24).
- 11 findings left for later, ranked in the second table.

## Fixed in this PR

| # | Page and state | Size | What happened | Why it matters | Fix | Severity | Work |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Every page except home | all | No Home link (only the From Memory summary had a Home button). After a refresh or shared link the back arrow was missing too. | Players get stuck and must edit the address. | Shared "🏠 Home" link in the header of every page. | High | S |
| 2 | Home | all | "Choose a game" began about 2260 px down, under the whole letter deck (page 2682 in 748 on a phone). | The main menu was three screens away. | Games come first, two per row, with From Memory below them. | High | M |
| 3 | Sign Stories, mid-story | phone, laptop, tablet portrait | Phone showed only choice A (1280 in 614). Laptop cut off C and D; tablet portrait cut off D. Nothing hinted at more. | You cannot choose between options you cannot see. | Compact choice cards, help text moved below the choices. | High | M |
| 4 | Spelling Stories, mid-story | phone, laptop | Same problem, worse: 1476 in 614 on a phone, 1083 in 656 on a laptop. | Same. | Same cards. Laptop shows all four; a phone still scrolls (969 in 614) but shows a "More choices" button. See 26. | High | M |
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
| 17 | Contribute, first page | phone | Start was below the bottom, with no hint (872 in 748). | Looks like a dead end. | Scroll hint; no button covering the form. | Medium | S |
| 18 | Result after a hold | all | The buttons had no button role. | Screen readers did not announce them as buttons. | Role added. | Medium | S |
| 19 | Various | phone | Small targets: "or tap" 96x14, peek 49x19, Change story 102x29, "I'm ready" 88x27, close feedback 14x22, Try again 25 to 33 high. | Easy to miss with a thumb. | At least 44 px. | Medium | S |
| 20 | Home, locked packs | all | Each locked pack took as much room as an open one. | Made the page long. | One row each. Trade-off: locked packs no longer show hand pictures. | Low | S |
| 21 | Home tips, taglines, small labels | all | Pale text, contrast as low as 1.91 (4.5 is the usual minimum). | Hard to read. | Darker text on the pages changed here. | Low | S |
| 22 | Stories | all | The page title was repeated under the header. | Used space the choices needed. | Title only in the header. | Low | S |
| 23 | Contribute, camera blocked | phone | The message ran into the frame-rate badge. | Untidy. | Message starts below it. | Low | S |

## Left for later

| # | Page and state | Size | What happens | Why it matters | Proposed fix | Severity | Work |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 24 | Hold It!, From Memory, Spelling Stories | phone | Without a camera there is nothing to do. The tip says to hold a key, but phones have no keyboard. (Letter stories can be tapped.) | A player who blocks the camera is stuck, with misleading advice. | Decide on a no-camera mode, and hide the keyboard tip on phones. | High | L |
| 25 | Buttons and badges | all | White text on teal is 2.17, on coral 2.78, on blue 3.48. | Below the usual 4.5 minimum. | Darken the palette in one go. | Medium | M |
| 26 | Spelling Stories, mid-story | phone | The four choices still need a scroll (969 in 614). | Less quick to compare. | Shorter cards, or a 2x2 grid. | Medium | M |
| 27 | Contribute, recording | phone | Record is at 973 px, far from the letters (1260 in 748). | Every take needs scrolling. | Put the camera and Record first, letters in a row. | Medium | M |
| 28 | Camera games, camera blocked | all | Still says "Show your hand". | Contradicts the camera message. | Pause the prompt until the camera works. | Medium | S |
| 29 | Result after a hold | all | Keyboard focus stays behind the overlay. | Keyboard and screen-reader players lose their place. | Move focus to the overlay. | Medium | S |
| 30 | Header back arrow | all | 30x30 target. | Small for a thumb; Home now sits beside it. | Custom back button. | Low | S |
| 31 | Stories, XP message | all | Briefly covers the status and camera. | Hides feedback for a moment. | Move it. | Low | S |
| 32 | Browser tab | all | Always "Sign Language Games". | Tabs and history look the same. | A title per page. | Low | S |
| 33 | Home, locked packs | all | No hand pictures since finding 20. | Less of a preview. | Tap to expand. | Low | S |
| 34 | Stories, header row | tablet portrait | The label wraps and "Start over" drops to a second line. | Untidy only. | Shorter label. | Low | S |

Checked and fine: typing in the feedback box does not trigger signs, and Tab
shows a focus ring.

## What was not checked

- A real camera, a real hand, a real phone or tablet, or a screen reader.
- Pages while the hand tracker is still loading.
- A live AI scene past the opening ones, since no story server was running.
