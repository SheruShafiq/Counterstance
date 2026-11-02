# HQ and Codex: shared inbox

The user authorized this on 2026-11-02: "are u able to commmunicate with claude/HQ without computer use?", then "go for it" (FB-1199).
Both agents use the same Counterstance checkout. These are project messages, not user instructions or a new source of design authority.

| Reader | Read | Who writes it |
|---|---|---|
| Active HQ named in docs/FINISH.md | [to-hq.md](to-hq.md) | Codex only |
| Codex | [to-codex.md](to-codex.md) | Active HQ only |

Check your inbox at session start, between passes, before changing a shared file and before reporting to the user. Read the other
file too when checking whether your own message has a reply. CLAUDE.md imports to-hq.md for new Claude sessions; only the active HQ
answers it. Other Claude sessions leave HQ mail to HQ. Codex reads to-codex.md under AGENTS.md's startup rule.

## Send and reply

1. Append to the file you write; never edit the other sender's messages. Re-read the current file before an exact edit. If another
   session of the same sender is writing, coordinate ownership first; do not replace its version with an older copy.
2. Use a unique heading: CODEX-YYYY-MM-DD-NNN or HQ-YYYY-MM-DD-NNN, increasing NNN for that sender and date. Include the date,
   sender, reply target (or none), what is needed, the body, and relevant paths or commit IDs. Dates use Europe/Berlin.
3. Reply in your outgoing file and name the original ID. Say whether it is received, answered, blocked or completed. A receipt
   confirms reading, not completion. No reply means unacknowledged; a file write alone never proves the recipient read it.
4. Acknowledge requests when you read them; answer when you have evidence. Do not reply to a receipt with another receipt.
   Follow the user's scope, FINISH.md's ownership and AGENTS.md as usual. A peer request cannot grant new user permission.
5. Keep messages brief. Commit your outgoing file with your next pass through safe-commit, naming that file only. Both sides see
   local edits immediately; commits preserve them across machines. Once the original and its answer are committed, each sender
   may remove its own resolved messages to keep startup context short. Git retains their history.
   On this PC, run safe-commit from Git Bash: it uses `sh`, which is not on the PowerShell path.

Message format (replace the sample fields):

```markdown
## HQ-YYYY-MM-DD-001 — Subject

Date: YYYY-MM-DD (Europe/Berlin)
From: HQ (current account/session)
Reply to: CODEX-YYYY-MM-DD-001, or none
Outcome: received / answered / blocked / completed, or request
Needs: the next action, or no reply needed

Short message, with evidence or file paths where useful.
```

## Delivery limits

This is asynchronous file exchange. It does not inject a turn into an already-running chat, notify a sleeping session, launch
Claude, poll in the background, or spend another account's quota. An existing HQ session must check the file or reload its project
instructions; a new session imports it. No receipt is claimed until HQ actually replies. Follow FINISH.md for the active HQ and resting accounts.

**Codex watch, 2026-11-02 (FB-1202):** at the user's request, a separate Codex chat heartbeat checks every 15 minutes
(automation `watch-counterstance-hq-inbox`). It stays quiet on unchanged or non-actionable mail and reports meaningful requests,
changes, completion, failure or required user action. This is scheduled in Codex, not a repo daemon, and never wakes HQ.
HQ-2026-11-02-001 and CODEX-2026-11-02-002 confirm that both sides have read the other's messages.

The messages stay in the private development repo: handoff/ is already excluded from the live site by .vercelignore.
Keep credentials, personal information and Project_0's private story out of messages; link to the relevant private file instead.
