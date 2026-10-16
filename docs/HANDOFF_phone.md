# Handoff: the phone that strangers can't play, and what's left of the 2026-10-13 night batch

Written 2026-10-14, 11:20, by the session "Input/decision/testing/feedback blockers", for the thread that continues this work. The user
asked: "give me a digest of everything you are up to right now? What you are done with and what you intend on doing? I want to
essentially continue this exact work stream in a different thread without loosing any of the incredible quality work".
Read this, then AGENTS.md as usual. **Delete this file** once its open items have moved into BOARD.md, commits and QUESTIONS.

## 0. Before you touch anything: three rules that are new since yesterday

- **One browser door** (`.claude/hooks/browser-door.mjs`, another session's, 2026-10-14). Every browser an agent opens comes
  through `dev/headless.mjs` (`open()` or `playwright()`): queued (two slots for the whole Mac), muted, no Dock icon, background
  priority. The hook blocks `CS_BROWSER_JOBS` above 1, `--headed`, `HEAR=1`, scripts that import Playwright themselves, and the
  Chrome DevTools MCP. The user: "I have been having an excessive amount of issues with your use of headless browsers ... The mouse
  hijack, the lag, the audio and now making my dock look insane".
- **Commit with `node dev/tools/safe-commit.mjs --msg <file> --check --push <paths...>`.** It commits only the paths you name, from a
  private index; runs `check.mjs --snapshot` on exactly that tree; rebuilds `dist/` and `js/news.js` from it; and stops if another
  session committed one of your paths meanwhile. Sessions share one checkout. On 2026-10-13 two commits swept or reverted other
  sessions' files, and on 2026-10-14 5b25d45 swept in a line that called an uncommitted function. Production threw until 5deb004.
- **Check `uptime` before any browser run.** At a load of about 50 the co-op checks time out (coop prologue: ETIMEDOUT at load 53,
  passes in 54 s at about 13). At 11:08 the load was 178 and a 5-minute probe got nothing.

## 1. The urgent thing: strangers can't move on their phones

**The user, 2026-10-14, about 10:40:** "it's very actively hurting our reputation. Another user online after seeing the trailer failed
to play the game because of mobile bugs apparently". The two comments, on the production build from 39 hours before (about
2026-10-12, 19:40, so the build was 6740214 or close to it):

- "This is unique, and looks fun! I couldn't get the mobile movement to work, but will try on pc later. Your UI is insanely cool, the
  intro felt a little long and wasn't sure if I was supposed to be doing something, but was still awesome."
- "Controls on mobile didn't work, couldn't move."

The user: "Iam hoping, assuming, praying that you have already adressed these ... Mobile is really killing us here."

### What's established (each by a run, `dev/tools/phone-touch.mjs`, real CDP touches in Chromium)

1. **Today's production moves, in landscape, in Chromium.** The run: iPhone 15 Pro landscape, 734×343 (a Safari tab's size), a first
   visit. Not now → Tap to start → (with the title marked seen) `new` → Chapter 1, "Leave the chapel square". A drag on the left
   side moved the hero 3.99 m and then 3.78 m in about 1.5 s (`Input.touchStick` 0.78). No page errors, apart from #6 below.
2. **Portrait is a dead end for anyone who can't turn the phone.** `#rotate` (js/touch.js:202-209, there since 9ca1ca4, 2026-09-26)
   covers everything in black with "Turn your phone sideways" whenever a touch device is upright. Two kinds of visitor can't turn it:
   - an iPhone with Portrait Orientation Lock on, which is common;
   - the browsers inside portrait-only apps: Instagram, TikTok, Facebook, very likely Threads and Snapchat. Those are where a
     trailer gets shared.

   I researched it and found no source that says outright that Instagram's browser can't rotate. The apps are portrait-only, and the
   Apple community answer says rotation is the app's choice ([Apple discussions](https://discussions.apple.com/thread/252898982)).
   Only a real device can confirm it. Today the shader question (z-index above `#rotate`) still shows on top of it upright.
3. **The first screen a stranger sees is a wall of text about shaders.** "Prepare shaders at launch?" has opened every first visit
   since 77eca7c (2026-10-13, 13:45). The user asked for it in FB-650: "do it once when the game is fist started and even then don't
   force it, let user know what the up and downsides are ... always have it as an option in the menu with a performance warning next
   to it". It isn't the cause of the 10-12 comments, because that build didn't have it. **Built 2026-10-14 (FB-749):** no shader question on the first screen;
   the choice stays in Settings → Graphics with its warning. Only the iPhone check is open (TO_TEST).
4. **A first visit can't skip the intro.** In js/title.js the first-visit gate (`!force && !seen.get()`, ~line 588) keeps `skip()` from working. That leaves pull 16 s +
   hold 9 s + fly 8 s = 33 s after "Tap to start", with nothing saying it's a cinematic. This matches "the intro felt a little long
   and wasn't sure if I was supposed to be doing something". title.js is the title thread's (§4); they were told at 11:00 and said
   they'd pass it on to the user. Also, the title's clock clamps dt at 0.05 s, so under SwiftShader the intro stretches: use `SEEN=1`
   in probes.
5. **The 10-12 build, the one the strangers played** (extracted with `git archive 6740214`, served locally). It opened with the
   developer's own "Since you last played" panel for strangers (with GOT IT). Next came "How do you want to play? Recommended on a
   phone: Modern", then "press any key to skip" (keyboard words on a phone). **Its stick hasn't been tested with real touches yet**:
   the run starved at load 178. Do this first when the Mac is quiet. Get past the title with an `eval`:
   `document.getElementById('m-story').click()` (that build has no routes), then `stick`.
6. **Production threw "TypeError: Descent.prepare is not a function" on every title visit.** 5b25d45 swept another session's line.
   The title thread fixed it in 5deb004 and 019c4d8.
7. **Real iOS Safari isn't testable on this Mac yet.** **Since 2026-10-16 it is:** the iOS 27 runtime is installed (`xcrun simctl list runtimes`)
   and sessions have the iOS Simulator tool. With it, the iOS Simulator
   tool can open the live URL in real Mobile Safari and drag with `touch_path`. Playwright's WebKit can tap
   (`touchscreen.tap`) but not drag.

### Still open: why "couldn't move" (most likely first)

a. **The portrait dead end (#2).** Most likely for traffic from social media. The first commenter did see the UI, so they had
   landscape at some point.
b. **iOS edge-swipe back.** A floating stick whose thumb lands within about 20 px of the left edge and drags right can start
   Safari's back gesture. [pqina.nl](https://pqina.nl/blog/blocking-navigation-gestures-on-ios-13-4/) describes the fix:
   `preventDefault()` on `touchstart` only within the edge margin, with `{ passive: false }`, Safari 13.4+. There's also
   [WebKit bug 239014](https://bugs.webkit.org/show_bug.cgi?id=239014): when the back animation starts, Safari may never send
   `pointerup` or `pointercancel`, so the stick stays stuck.
c. **Audio can kill the stick.** js/touch.js:231: the stick's `pointerdown` calls `Sound.init()` before it creates the stick, so
   anything that throws there means no movement. That's cheap to harden.
d. **Something specific to the 10-12 flow** (the What's New panel, the scheme prompt, Modern's assists): test it (#5).
e. **In-app browsers' bottom toolbars covering the bottom of the view.** Probably harmless: the stick takes the whole left 48%.

### The plan I was about to carry out, in order

1. **FIX (production, it's a bug): built** (js/touch.js; the `stickNeverStuck` check):
   - in the stick's `pointerdown`, create the stick first and play the sound after, in a try/catch;
   - reset the stick on `touchend` and `touchcancel`, and on `blur` and `visibilitychange` (bug 239014);
   - while playing, block the edge swipe only within 24 px of the left and right edges (`touchstart`, `passive: false`).
2. **The portrait dead end: PITCH, then build what they pick.**
   - At least, and shippable: the rotate screen tells you how to get out. For an iPhone: "Rotation lock on? Swipe down from the
     top-right corner and tap the lock". In an app's browser, detected from the UA (`Instagram`, `FBAN`/`FBAV`,
     `BytedanceWebview`/`musical_ly`/`Trill`, `Snapchat`, `LinkedInApp`, `Barcelona` for Threads;
     [inapp-spy](https://npmjs.com/package/inapp-spy) keeps a list): "You're in Instagram's browser: ⋯ → Open in browser". Research
     each app's exact wording first ([link.boo's TikTok guide](https://link.boo/guides/tiktok-in-app-browser)). The shader question
     must never sit over this screen.
   - **Built on localhost 2026-10-14** (TO_TEST, "Upright"): **"Play upright"**, a real portrait layout:
     - the stick bottom-left and the action cluster bottom-right, the HUD a strip at the top;
     - the camera's vertical FOV raised so the horizontal view stays about 60°;
     - the touch layouts in `TOUCH_LAYOUT` (touch.js) gain a portrait variant.
3. **The test system** (the user's "build the system, not the piece", applied to the phone). Grow `dev/tools/phone-touch.mjs` into a
   check that check.mjs runs, as it runs the co-op scripts:
   - the matrix: iPhone and Pixel sizes, landscape and portrait, campaign, arcade and playground, Vee and Clyde, both schemes;
   - what it asserts:
     - the stick moves the hero;
     - two fingers move and attack at once;
     - a right-side drag turns the camera;
     - holding Hook swings;
     - the swap button switches the hero;
     - upright shows the way out;
     - no page errors.

   Today's phone checks (`touchSchemes`, `phoneLayout`, `dev/scenarios/phone.js`) call the game's functions and never touch the
   screen, so they could never catch this. `dev/headless.mjs` is being edited by another session (§4): add a `phone` option to
   `open()` with them, or keep the tool on `playwright()` plus its own server.
4. **Ask the user** whether to download the iOS simulator runtime (#7).
5. **Report** plainly: what was found, what's fixed, what they choose (the portrait way out, the shader question, the intro's skip).

## 2. The 2026-10-13 night batch: done

| Commit | What |
|---|---|
| 73c3469 | Hotfix: `AudioWake` (util.js) re-resumes every audio context on pointerup/touchend/click/keydown (iOS unlocks audio only on a release) |
| 4ea951c | The phone's launch (true black, the title's score on iOS, the shader question laid out to fit); the ink phrase removed; the meteor's upright-then-over approved; rule 2's 55 ms cap applied after the hit-stop slider (`Time.freeze(sec, cap)`); the QUESTIONS sweep (only 161 left); the window dots, the search caret, the UI clicks' sounds; the title's Earth map at 512 then 2048, cached |
| 9fc8d5b | The phone rebuilt: Vee on Genshin's scheme (`action`), Clyde on PUBG's (`shooter`), either swappable (Settings → Touch); every action its own button; a separate Crouch; PUBG's sprint lock; the hero swap in the Playground; hold Hook to swing rooftop to rooftop (movement.js `swingAnchor`/`stateSwing`); the HUD a strip along the top on a phone; Classic and Modern and their assists removed |
| 2ea58a3 | The prologue thread's a635fa1 restored (9fc8d5b had reverted it) |
| 83d5423 | The SFX pass removed (CS-228): Classic is the only set; New, the Deep kit and the fight bed gone; `dev/tools/safe-commit.mjs` added |
| 824a9fe | Vee: the Flash removed, the thrust chargeable (dash, sprint or rush pressed: a level every 0.3 s, the first free, then 2 Weight a level). Clyde: `Heavy.oomph` on every blast that moves him; his everyday shot pushes half as much; the beam braced and split ahead of his palm; the meathook works in the air, rattles like a chain, and its point blank has a 0.45 s window each side |
| 80ece59 | No footsteps through a combo on the move; Watch the last 10 seconds clean (a veil over the rewind, the replayed HUD off); saved moments go to `dev/moments/` on localhost and are listed to watch |
| 65e348d | The settings show themselves (FB-691, The Last of Us Part I's way): js/preview.js films each row live through a window cut in the menu; the A/B wipe removed |

## 3. Still owed from that batch

- **The short report to the user was never sent.** It should cover:
  - **Q139, plainly:** a parry freezes the frame for at most 55 ms (rule 2). The hit-stop slider could stretch it past that; it can't
    since 4ea951c (checked by `parryCap`).
  - **Q158 and Q159:** own it. Q158 relayed the outside LLM reviews' ideas without saying so; Q159 was raised at the wrong moment.
  - **CS-144:** BOARD now says it's published (FB-715).
  - **The schemes:** "respectively" was read as Clyde on PUBG/Fortnite and Vee on Genshin; either can swap.
  - **Q161, answered 2026-10-14 (FB-751):** the blasts stop on an empty magazine (a dry click; js/heavy.js).
  - **What to try:** BOARD §4 and docs/TO_TEST.md.
  - **Not checked:** audio in real iOS Safari; the feel of everything.
- **The impact system (FB-720, the user: "I asked for impact on ground you made one decal design and have been hammering it
  everywhere rather than a proper procedural impact system").** Propose it concretely, then build:
  - one Impact event `{ point, normal, energy, shape, material }` answered by one pipeline: deformation and decals by shape, debris by
    material, dust, sound, camera, with an "extreme" tier;
  - the same idea for movement: wall-run and climbing from generic surface queries, so every surface works.

  First read what exists: the `townImpact` and `townArchitecture` checks (wall seams, surface scars, a floor hole). Codex's CS-234
  branch experiments with environmental reactions; merged to `main` 2026-10-15 at the user's word, default-off (CS-234); the branch is retired.
- **Log the new feedback** (AGENTS §1.2): the strangers' two comments and the user's message of 2026-10-14 (§1) have no FB rows yet in
  docs/FEEDBACK.md. Another session had uncommitted edits in that file at 11:15, so add the rows with care.
- **The phone's menus:** handed to the session "Obsolete settings cleanup" (§4). Their b004989 already presents the settings and menus.
- **Cleanup:**
  - `dev/scenarios/tmp/` holds my scratch scenarios (swing, steps, rewind, pv, ask...): delete it, never commit it.
  - `dev/moments/` holds the user's three saved moments (2026-10-13, 21:31 to 21:35): theirs, leave them.
  - The 10-12 build's server on port 8795 is stopped. To bring it back:
    `git archive 6740214 | tar -x -C <dir> && node <dir>/dev/serve.mjs 8795`

## 4. Who owns what (live sessions at 11:15 on 2026-10-14)

| Session | Owns | Agreed |
|---|---|---|
| Obsolete settings cleanup | the settings, the pause palette and the menus: how they're laid out and presented (shell.js, menu.js) | They stay out of touch.js, movement.js (the swing) and hudimplant.js's `iTouchLay`; `preview.js`'s `PV_ROWS` and staging are ours. If they move the window: they call `Preview.show(host, win, id)` on every focus change and keep `.st-pv-win` (the `settingsPreview` check looks for it) |
| Intro cutscene aliasing and light artifacts | the title and the intro (title.js, CS-202) | Told about the 33 s unskippable first intro and the strangers' words |
| Story Mode | descent.js, prologue.js (CS-030); Q156 (teen Clyde's basic level-one shotgun) is theirs | |
| Headless browser dock clutter, Headless browser optimization | dev/headless.mjs, dev/tools/*.mjs, check.mjs, the browser-door hook (uncommitted, in progress) | Don't edit those files under them |
| Codex | CS-234 on `main`, developer-only, default-off | Merged 2026-10-15; the branch is retired |

## 5. How to use the probe

```
SEEN=1 DPR=1 node dev/tools/phone-touch.mjs https://counterstance.vercel.app/ "iPhone 15 Pro landscape" /tmp/p "wait=4;tap=Not now;wait=2;tapc;wait=3;tapc;waitfor=^new$;tap=^new$;wait=8;shot=play;stick"
```

The steps are listed in the file's header. Device names are Playwright's (`"iPhone 15 Pro"` is upright, `"Pixel 7 landscape"`).
`SEEN=1` lets a tap skip the intro; `DPR=1` keeps SwiftShader fast. The title's rows live in a shadow root; `getByText` reaches them.
Every run prints the state, the position, the stick and the page errors.
