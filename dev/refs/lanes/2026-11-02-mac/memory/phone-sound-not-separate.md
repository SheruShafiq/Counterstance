---
name: phone-sound-not-separate
description: "Don't push phone-speaker sound fixes; the user hears every sound fine on their iPhone"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0f0d7212-9212-4236-b265-2cbe5665d801
  modified: 2026-10-12T09:20:01.712Z
---

Don't treat the iPhone's sound as a separate problem or keep proposing phone-specific sound fixes. The user, 2026-10-12: "all sounds that work on mac work on my iPhone I don't know whats your obsession with making it work on iPhone separately".

**Why:** their ear on the real device beats my phone-speaker model (a crude 400 Hz high-pass), and the repeated phone flags (CS-112, Q157 d) read as nagging.

**How to apply:** judge sounds against the laptop mix. `dev/lab/report.mjs mask/sheet` shows the phone numbers as information only; pass `--phone` only if the user raises a phone sound problem themselves. Related: [[just-build-localhost-first]], [[challenge-the-user]].
