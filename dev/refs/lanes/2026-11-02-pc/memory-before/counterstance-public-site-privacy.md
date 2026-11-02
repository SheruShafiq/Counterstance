---
name: counterstance-public-site-privacy
description: The Vercel site serves the repo root; docs were public until .vercelignore (2026-09-28). Never put private Project_0 material in repo files
metadata:
  type: project
---
On 2026-09-28 an outside review found that https://counterstance.vercel.app served every file in the repo. That included docs/PROJECT0.md, with Project_0's twist and the user's personal character notes. It was fixed the same day:
- a `.vercelignore` now excludes `*.md`, `docs/`, `dev/`, `tools/`, `dist/` and the package files;
- PROJECT0.md was trimmed of the story's acts, twist, ending and personal notes;
- AGENTS and BOARD no longer name the twist.

Old deployment URLs redirect to Vercel SSO, so they're not public. The GitHub repo is private, but its history still holds the old text.

**Why:** a push is a public deploy, and a design doc in the repo is a public web page unless it's ignored.
**How to apply:**
- Keep `.vercelignore` in place, and check any new top-level file or folder against it.
- Never write Project_0's plot, twist or the user's personal details into any repo file, even a "private" doc.
- After a privacy-related change, fetch the live URL to confirm it returns 404.

Related: [[counterstance-project-vision]], [[counterstance-direction-2026-09-28]]
