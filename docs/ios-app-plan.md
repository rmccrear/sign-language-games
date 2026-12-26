# Plan: a self-contained iOS app

Dec 25, 2026. Written against `main` at `05e104f`.

**Goal:** Sign Language Games as an iPhone app that works in airplane mode from
the first launch. It never contacts a server, and needs no account, download
or AI service. The hand model, the stories and the progress all live on the phone.

## The approach

Add an iOS build to the existing Expo app, and write one native piece: a camera
view that finds the hand. Everything else is shared with the web app.

| Option | Verdict |
| --- | --- |
| **Expo app + native hand camera** | **Chosen.** Screens are already React Native, and the letter rules, stories and progress are plain TypeScript with tests. |
| Rewrite in SwiftUI | Rejected. It means porting and re-testing the tuned letter rules, then keeping two copies in step. |
| Web app inside a web view | Rejected. Quickest to start, but it runs the slower browser hand tracking, and Apple can reject apps that are only a wrapped website. |
| Apple's Vision hand tracking instead of MediaPipe | Fallback only. Its hand points are 2D, and our rules use depth and were tuned on MediaPipe's points, so they would need re-tuning. |

## The starting point

Checked on `main` before any iOS work:

- The app **already bundles for iOS** (3 MB of code, plus images), and all 866
  tests pass.
- **No game needs the network.** Sign Stories (20 plots) and Spelling Stories
  (120 chapters) are bundled. Only Feedback and Contribute call the API.
- Xcode 27.1 and an iOS 26.5 simulator are installed. Expo 58 supports iOS 16.4+.

What stood in the way (✅ is done on the `ios-camera` branch):

| Gap | Where | Fix |
| --- | --- | --- |
| ✅ The camera is a "use the web version" card | `HandCamera.tsx` | The native module below |
| ✅ Progress is lost on quit | `ProgressProvider`, `genreStore` | Expo's `localStorage` for native (`expo-sqlite/localStorage/install`), so this code stays as it is |
| ✅ Spelling Stories should crash on open | `story/index.tsx`: calls `window.addEventListener`, which native lacks | Run it on web only |
| ✅ Signs can't be simulated without a keyboard | `HandCamera.ios.tsx` | A debug-only row of letter buttons |
| Reduce Motion is ignored | `LetterBurst.tsx` | Use React Native's `AccessibilityInfo` |
| Text says "webcam", "browser", "hold a letter key" | Home, Sign Cards, Hold It!, Sign Stories, camera | iOS wording |
| No icon or splash (bundle ID and camera text are ✅) | `app.json` | Add them |

## The native hand camera

A local Expo module in Swift, `apps/web/modules/hand-camera`:

```txt
front camera → MediaPipe Hand Landmarker → 21 points → JS: toFrame → useSignInput → game
     └→ mirrored preview + hand skeleton, drawn natively
```

- **Video never crosses into JavaScript.** Only the 21 points, handedness, frame
  size and timestamp do, about 30 times a second.
- **Same MediaPipe version (1.4.0) and model file** as the web app
  (`hand_landmarker.task`, 7.8 MB), in the app bundle.
- **Same `HandCamera` props**, so the game screens don't change. iOS uses
  `HandCamera.ios.tsx`; the web version is untouched.
- **Send points unmirrored and upright**, as the web does. Only the preview is
  mirrored. Mistakes here break recognition quietly, so test it directly.
- Handles permission denied (with a link to Settings), phone calls,
  backgrounding, and dropping late frames instead of queueing them.

## Progress

**Phase 1 runs on a real iPhone, but has not fully passed.** The speed, heat and
letter checks are still open. Checked on
Dec 25, 2026:

| Check | Result |
| --- | --- |
| Builds with the standard Expo setup, iOS 16.4 and later | Yes, for the simulator and as a signed release build |
| MediaPipe and the hand model load on iOS | Yes, in the simulator |
| Same letters as the reference landmarks | 679 of 687 test images. Correct on 94.8%, against 95.2%. This used Google's Mac build of the same version, on single images. |
| MediaPipe's reports to Google are refused | Yes. It tried once in 70 seconds of tracking and was refused. Tested on the Mac build with the app's own blocker. |
| Progress survives a restart | Yes, in the simulator |
| Hold It!, Sign Stories and Spelling Stories take simulated signs | Yes, in the simulator |
| Hold It! follows a real hand on an iPhone 12 mini (iOS 27.2.1, release build) | Yes, reported by the owner |
| Speed, heat, each letter, either hand, J and Z, airplane mode | **Not reported yet.** Use `signgames://camera-test`. |

## Phases

Each phase is one or more PRs. Stop after phase 1 if its checks fail.

### 0. Clear the way
Merge or close the open code-quality and security PRs (28, 30, 31 and 32) first.
They edit the same camera, input and storage files.

### 1. Prove the camera (the risky part)
Build the native module with a bare test screen. **Pass when, on a real iPhone:**
- it holds 24+ tracked frames a second for 10 minutes without the phone slowing it down;
- a set of dataset images gives the same letters through iOS as through the web
  model, apart from borderline scores;
- A, B, C, D, S, T and a drawn J are each accepted, with either hand;
- everything works in airplane mode.

To try it: `bun run ios` in `apps/web`, then open `signgames://camera-test`.

### 2. Make every game playable
Fix the gaps in the table above. Remove Contribute from the iOS app, and replace
Feedback with a link that opens an email or web page.
**Pass when** a new player can go from the first letter to a finished Spelling
Story in airplane mode, and progress survives a restart.

### 3. Make it feel like an iPhone app
- Portrait layout with the camera in thumb-free view and all four choices visible.
  The usability survey found 39 of 120 spelling chapters hide a choice on phones.
- Haptic tap on a confirmed sign. Screen stays awake while playing.
- A first-run page: why the camera is needed, that video stays on the phone, and
  how to prop the phone up. Signing one-handed while holding it is awkward.
- VoiceOver labels, larger text sizes, Reduce Motion.

### 4. Ship
Icon, screenshots, privacy page and label, TestFlight with a few real learners,
then the App Store. iPad can follow here: its layouts mostly exist.

**Testing throughout:** the shared tests cover rules and stories. The simulator
has no camera, so it covers screens through the debug letter buttons. Anything
about recognition needs a real iPhone.

## Risks

| Risk | What we know | Plan |
| --- | --- | --- |
| **MediaPipe packaging** | Google's CocoaPods package is deprecated, and its Swift package fits badly with Expo 58. | `scripts/prepare-ios.ts` downloads Google's two frameworks, checks them against fixed checksums, and the module bundles them as files. No changes to the React Native build. |
| **MediaPipe reports usage to Google** | Its code posts to `play.googleapis.com/log`, its privacy file declares performance and diagnostic data, and it has no off switch ([request](https://github.com/google-ai-edge/mediapipe/issues/6397)). | `NetworkBlocker.swift` refuses the requests inside the app. Release builds refuse all web requests. |
| **Speed** | Google's docs say iOS runs these models on the CPU only. | Measure in phase 1, on the oldest iPhone we want to support. |
| **Accuracy** | 95% on the test images but 62% on the harder set. J and Z have only been tried on simulated hands. | iOS inherits this. Phase 1 checks that it is no worse. |
| **Players getting stuck** | A new pack needs 3 exact signs of every letter, and some letters rarely score exact on hard images. | Add a way past a stuck letter before the App Store release. |
| **Teaching quality** | No fluent Deaf signer has reviewed the lessons. | Get a review before the App Store release. |

## Left out of version 1

AI-written stories, accounts, sync (including moving web progress over),
Contribute, Android and word signs. Apple's built-in model could later reword
scenes offline, but only on phones with Apple Intelligence, so it can never be
required.

## Setup on this Mac

`pod` currently runs a broken copy from an old Ruby. The Homebrew one works: put
`/opt/homebrew/bin` ahead of `~/.rvm` in the PATH and set `LANG=en_US.UTF-8`.

## Decisions (Robert, Dec 25)

- **Fully offline.** The app makes no network requests.
- **General audience,** not Apple's Kids category.
- **Progress is saved on the phone,** by the same code as on the web.
- **As old as we can go without straining the React Native build:** iOS 16.4, the
  minimum of Expo 58. That includes the iPhone 8 and iPhone X. React Native alone
  would allow 15.1, but only by patching Expo.

Still open: TestFlight and the App Store need a paid Apple Developer account ($99
a year). Running it on your own phone does not.

## Sources

- [MediaPipe Hand Landmarker for iOS](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/ios)
- [MediaPipe setup for iOS](https://developers.google.com/edge/mediapipe/solutions/setup_ios) (CPU only, Swift Package Manager)
- [Apple Foundation Models](https://developer.apple.com/documentation/foundationmodels)
