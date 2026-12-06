---
id: 20261201T140820Z-agents-md-scribe-decision-51b8e179
kind: decision
by: agents-md-scribe
at: 2026-12-01T14:08:20.422Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:c415e202240b904064e77db23a47601c8c5cca0dabe0eb9d90ac976c343d8373
---

AGENTS.md gate kill bound raised from 600 s to 1500 s (subtask agents-1500), per the owner's R-1 amendment of 2026-12-01 (owner-decisions note 2c547605, item 4). Since CAP-103 a full gate run takes 775-821 s locally (cap-tl-batch5 notes a239f2ab and b81f3aef, R-TL-119-2 and R-TL-118-1).

Change: one line in AGENTS.md, the Test integrity "Gate test run" bullet (line 85). `timeout -s KILL 600` became `timeout -s KILL 1500`. A provenance marker was added in the house style: "kill bound 1500 s, owner decision 2026-12-01, note 2c547605". No other AGENTS.md line carried the 600 s gate bound. Line 128 (`timeout 300` for exploratory probes) is a different rule and is unchanged. Line 88 (the run at 898d3c3) is a historical result and is unchanged. Not re-run by the scribe: the 1500 s value is the owner's ruling, not a measurement.

Stale 600 s hits left alone (not edited by the scribe; ticket text belongs to the BA/PM):
- memory-bank/plans/tickets/CAP-112.md (status backlog) line 47, the Bounds bullet: "a full gate-form run under `timeout -s KILL 600`". Line 103, criterion 7: "A full run killed at the 600 s bound ... the bound is not raised." Both are live ticket text that restates the old bound, and line 103 is an acceptance criterion. Route to the BA/PM for a re-word to 1500 s (or to "the AGENTS.md gate bound").
- memory-bank/plans/tickets/CAP-119.md (status ready) line 148, the Runs rule: "AGENTS.md says `timeout -s KILL 600` ... the Orchestrator confirms the bound (R-TL-119-2)". Lines 301 and 342 name 600 or 1200. These are open questions that this ruling now answers. Route to the BA/PM / Tech Lead to record 1500 s.
- memory-bank/plans/tickets/CAP-118.md line 273 (T6, 1200 because 600 is stale): Tech Lead plan history. Leave it.
- memory-bank/plans/tickets/CAP-108.md (status done) lines 55 and 85: historical record of a done ticket. Leave them.
- .grugops/context/**/notes (1039a440, fe3a2acf, a239f2ab, b81f3aef, 2c547605 and others): sealed notes and their index renders, historical. Never hand-edited.
- .github/ and vitest.config.ts: out of scope by instruction. Not searched for edits.
