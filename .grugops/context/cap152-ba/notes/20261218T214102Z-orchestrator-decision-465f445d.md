---
id: 20261218T214102Z-orchestrator-decision-465f445d
kind: decision
by: orchestrator
at: 2026-12-18T21:41:02.750Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - 60144f04
  - a640c041
supersedes: 
seal: sha256:995632913fa8ada19753dc1a7dce2e048a3ea3cc94370f18a797610c695a9070
---

Routing: draft the CAP-152 wording corrections for the owner. Draft only.

**Why draft only.** AGENTS.md "Approvals" (note 2e23f8ee): an acceptance criterion changes only after the owner is asked. The owner signed the E-lines (d264533f, item 9) but has not been asked about this wording.

**Task.** Write the exact before and after text for `memory-bank/plans/tickets/CAP-152.md`. The evidence is engineer note 60144f04 (context `cap152-dev`) and Tech Lead note a640c041 (context `tl-160-152`). Verify each point against them and against git before you use it:
- criteria 1, 3 and 6, and assumptions A1 and A2: the base named there is aadbce40; the branch's merge base is 0bf5db89;
- criterion 5: the "+ 1000000" fault for the prices-heap case 2 master count cannot turn that test red; the engineer used + 10000000;
- criterion 7: the wall reference is 2358.70 s; the latest T2 is batch 52's, 2172 s. Batch 53's T2 is newer: look up its wall in note d4c6fd9f (context `gf-orch`) and say which one the text should use.

For each edit, say whether it changes what the criterion demands or only corrects a reference. If any edit would make a criterion easier to pass, say so plainly. Add a summary for the owner in plain language, at most 8 lines.

**Limits.** Do not edit the ticket, the board or any other file.

**Hand-back.** One note in this context (`cap152-ba`), then run `claim.js done cap152-ba`.
