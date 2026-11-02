---
name: deploy-needs-git-identity
description: "Vercel blocks deploys of commits not authored as the account's identity; this machine needed git user set"
metadata:
  node_type: memory
  type: project
  originSessionId: 088cd03f-9968-43a3-a95c-ab051f5bbc85
  modified: 2026-10-06T17:18:22.886Z
---

Pushes to `main` only deploy if the commit author is the account's identity (`Sheru Shafiq WORK`, the user's email). On 2026-10-06 this Mac had no git identity, git fell back to `Masroor Ahmad Shafiq <sheru@masroors-mbp.home>`, and Vercel BLOCKED three deploys silently; the site stayed on the old build.

**Why:** a push to main is the user's play build; a blocked deploy means they play stale code while the docs say it shipped.

**How to apply:** the repo's local git config is now set. On any new machine or clone, set `git config user.name` / `user.email` before committing, but do NOT check Vercel after every push (the user, 2026-10-07: "stop checking vercel deployments everytime ... just focus on localhost until we actually finish something, feel free to commit and push but don't have to check vercel every single time"). Check READY only when something is finished and handed over, or a deploy is suspected blocked (Vercel `list_deployments`, project `prj_C7HcF9R3wWEebpoSNzTr3H0VRVQw`, team `team_Rn9ephF8pAx89XaQ080GDBem`). Also in docs/guide/lessons.md. Related: [[browser-pane-local-only]].
