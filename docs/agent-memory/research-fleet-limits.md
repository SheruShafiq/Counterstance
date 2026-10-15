---
name: research-fleet-limits
description: Haiku research fleets (2026-10-14, ~400 agents): the search budget, IP blocks, hedging verifiers, the user's redundancy limit and their usage limit
metadata:
  type: feedback
---

The user asked for animation research at huge scale ("go nuts", 2026-10-14), then pushed back at ~600 verifiers: "it's starting to feel redundant". They also hit their own usage limit mid-run.

**Why:** what actually limited quality was sources, not agent count. The WebSearch budget (200 per turn, shared by every agent) ran out in minutes; then our volume got this Mac rate-limited for hours by YouTube captions, DuckDuckGo and OpenAlex (a headless browser got the same blocks; never route round bot checks). Haiku verifiers answered "partly" to all 69 blanket checks (no signal); one careful check per load-bearing claim (17) gave precise corrections. One research agent deleted the orchestrator's scratch files.

**How to apply:** size fleets to the sources, not the budget; read the key talks first, one at a time (dev/tools/research/); verify only what the plan rests on; tell agents to write only in their own folder; ask the user for clips or PDFs they own when a source is blocked (they offered: "I have other ways to retrieve them"). Related: [[plan-and-multi-agent]], [[reusable-recipes]].
