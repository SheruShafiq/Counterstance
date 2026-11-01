---
name: scripted-edit-comments
description: "In a scripted replace (python s.replace), never append a // comment to a new_str that is followed by more code on the same line; run comment-lint after every scripted edit"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-30T18:46:35.718Z
---

When a replacement lands mid-line (the old string was followed by more code on that line), a `// (...)` added at the end of the new
string comments out the rest of the line, which then never runs. AGENTS §4.2 forbids code after `//`; `node dev/tools/comment-lint.mjs
<files>` finds it.

**Why:** 2026-10-29 I did it three times in one session: the touch HUD's notes call swallowed (the phone would never have shown a note),
a test's button lookup swallowed (g undefined), a loop's tail swallowed (a syntax error).

2026-10-30, again three times in a day (the memorial's ring, home's signs, the club's SERVICE / EXIT sign swallowed): the trap is a
replacement whose old_str ends mid-line, even when it looks like a whole statement. Default: never put `//` in new_str at all; write the
comment as its own line before the statement.

**How to apply:** put the comment on its own line above (`ls = s.rfind('\n', 0, i) + 1` and insert there), or only at the true end of a
line; run comment-lint on every file a scripted edit touched, before any test. See [[commit-through-private-index]].
