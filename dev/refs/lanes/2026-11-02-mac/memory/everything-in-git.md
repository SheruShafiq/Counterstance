---
name: everything-in-git
description: Counterstance - every reference, research note and keeper render goes into the repo the same pass (media in dev/refs/ via Git LFS); storage cost doesn't matter
metadata:
  type: feedback
---

The user, 2026-10-15, handing back the work MacBook: "we are putting as much as possible on git for future too, idc how much storage it costs. Iam sick and tired of loosing my refrences I work so hard to put together." (Also: "Put all of them in repo ... Iam tried of loosing my refrences.")

**Why:** references lived in ~/Downloads/anim-refs, git-ignored dev/refs/ and dev/trailer/out/, and scratchpads; a machine move nearly lost 3 GB of them, and a scratchpad research file was lost.

**How to apply:** the moment a reference arrives or is gathered (video, audio, papers, talks, transcripts, screenshots), put it under dev/refs/ (Git LFS via .gitattributes, never served) and commit; research notes go in docs/ (refs in docs/refs/). Never leave work in Downloads, a scratchpad or /tmp; never git-ignore something the user made or collected. Now in AGENTS.md too. Related: [[commit-through-private-index]], [[shared-ownership]].
