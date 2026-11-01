---
name: weekly-quota-cap
description: "Counterstance - stop all work (HQ and every lane) before 80% of the weekly plan quota (the user, 2026-10-31); read get_usage at every wake and pace the lanes"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 85328b90-4d46-47ae-8715-6b86dcc0112e
  modified: 2026-10-31T08:18:43.153Z
---

The user, 2026-10-31, on the Pro plan, with the weekly all-models quota at 67% and a reset on 2026-11-04 at 14:00 UTC: "Continue
working and if possible stop before you hit 80% of this week's qouta."

**Why:** seven Opus lanes share one weekly quota, and the user wants headroom left for the rest of the week.

**How to apply:**
- HQ reads `mcp__ccd_session_mgmt__get_usage` at every wake.
- Under 80%, only the user's latest asks run (the prologue default, teach-by-doing and the command list, the queued landings).
  Spikes and measurements (the MotionBricks spike, the arena cost) wait for the reset.
- Never wake an idle lane just to pass news: its cold context costs more than the message is worth.
- At about 76%, every lane lands what it has and stops. HQ's crons (the daily review, the tech watch) skip with one line.
- HQ's quota-watch cron runs half-hourly while lanes work and every 3 hours while they rest. Each firing is a turn over HQ's
  whole context, so a half-hourly watch over idle lanes wastes the quota it guards.
- Under the cap, the daily review and the tech watch run lean: a few searches, a short entry, no deep reading.
- Keep the last few percent for the user's own feedback that week, rather than spending it on lower cards.
- Resume after the reset.
- Treat this as standing every week unless the user says otherwise.

Related: [[no-redundant-tests]], [[reusable-recipes]].
