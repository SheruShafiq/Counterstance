**Title:** macOS: a running Chrome keeps creating code_sign_clone copies and never removes the old ones (30 copies, 44 GB in 15 hours)

**Chrome:** 155.0.8059.40 (updated from 154.0.8037.98 on 2026-10-13, 10:09)
**OS:** macOS 27.2 (26B5086k), Apple silicon MacBook Air

**What happens**
`/private/var/folders/<…>/X/com.google.Chrome.code_sign_clone/` filled with `code_sign_clone.XXXXXX` folders, each holding a
full `Google Chrome.app.bundle` of about 1-1.5 GB. Over 15 hours (2026-10-13 20:39 to 2026-10-14 11:50) there were 31 of them,
about 44 GB, until the disk was nearly full.

Only one is in use at a time. `lsof +D` on the folder shows just the browser process holding a single clone. That process
was started at 2026-10-13 20:39:52 and never restarted, yet the clone it holds was created on 2026-10-14 at 11:50:14. So the same
long-running browser process keeps making new clones and leaves the old ones behind.

**Expected**
At most one clone per running Chrome, with old clones removed when they're replaced or when Chrome quits.

**Steps (as observed)**
1. Launch Chrome on macOS and leave it running for a day. Sleep and wake happen during that time, and a Chrome update was staged the day before.
2. Watch the code_sign_clone folder grow by about one copy every 30 minutes, each 1-1.5 GB.

**Notes**
Automation launches on the same Mac (Playwright) use the separate headless shell, not Google Chrome.app. The clone that's in use
belongs to the user's own browser process. As a workaround we delete clones that no process holds open.
