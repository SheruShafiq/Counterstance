# The native shells (CS-204)

Counterstance's own apps around the live game (https://counterstance.vercel.app), so it runs the same way everywhere: no Safari
flags, no browser versions. The user, 2026-10-10: "I wanna bring it all together". Each shell loads the live site, so a push to
`main` reaches every app at once and co-op partners in a browser stay on the same build. The game itself has no shell code
(`window.CounterstanceShell` tells it where it runs, if it ever needs to know).

| Platform | Shell | Engine | Folder |
|---|---|---|---|
| Mac, Windows (Linux free) | Electron 44 | its own pinned Chromium 152 | `desktop/` |
| iPhone, iPad | Capacitor 8 + our `GameViewController` | WebKit (Apple allows no other engine on iOS) | `mobile/ios/` |
| Android | Capacitor 8 (not added yet: needs the Android SDK) | the system's Chromium WebView | `mobile/android/` |

## Desktop

```
cd native/desktop && npm install
npm start                   # the live game, fullscreen
npm run dev                 # the local server (localhost:8765)
npm run pack                # out/: Counterstance-…-universal.dmg (Mac) and Counterstance-…-win.zip (Windows)
```

The Chromium switches are in `main.js`, each with its reason. Unsigned for now: on a Mac, right-click → Open the first time;
on Windows, SmartScreen → More info → Run anyway.

## iPhone

```
cd native/mobile && npm install && npx cap sync ios
open ios/App/App.xcodeproj  # Signing & Capabilities → Team: your Apple ID; plug in the iPhone; Run
```

What it adds over Safari is in `GameViewController.swift`. If Xcode hangs on "Resolve Package Graph" (its downloader stalled on
2026-10-10 while curl worked), put Capacitor's two frameworks in SwiftPM's cache by hand, then resolve:

```
C=~/Library/Caches/org.swift.swiftpm/artifacts; for n in Capacitor Cordova; do curl -sL -o "$C/https___github_com_ionic_team_capacitor_swift_pm_releases_download_8_5_3_${n}_xcframework_zip" "https://github.com/ionic-team/capacitor-swift-pm/releases/download/8.5.3/$n.xcframework.zip"; done
cd native/mobile/ios/App/CapApp-SPM && swift package resolve
```
