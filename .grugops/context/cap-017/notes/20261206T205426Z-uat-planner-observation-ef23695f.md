---
id: 20261206T205426Z-uat-planner-observation-ef23695f
kind: observation
by: uat-planner
at: 2026-12-06T20:54:26.475Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - UAT-CAP-017
  - CAP-123
  - R-017-1
  - R-017-2
  - 8c06b4081623135b88150bbe7d73150a3e229587
  - 20261206T205414Z-uat-planner-observation-d9491484
  - 20261206T204805Z-security-nfr-observation-7855c858
  - 20261206T192559Z-orchestrator-decision-e38bebcc
supersedes: 
seal: sha256:92374a06370d3f4c92aba6e6719db8e64b916b02d48ea09ee6531d38be83b489
---

UAT Planner, task cap-017-uat-pack, 2026-12-06. The CAP-017 hold, its limitations and the acceptance question, for the Orchestrator. The pack is UAT-CAP-017 (memory-bank/plans/uat/UAT-CAP-017.md; pointer note d9491484).

## The hold, and when acceptance can close
- The rule: CAP-017 stays In UAT until CAP-123 is on local main (gf-plan92; CAP-123 "Hold condition"). It keeps the R-074-1 acceptance condition (23544e43) and F-074-1 with the code.
- The order: CAP-123 lists "CAP-017 merged to local main" as a hard prerequisite. So the sequence is:
  1. the owner accepts this pack;
  2. CAP-017 merges to local main (local integration, as in 88700e80);
  3. CAP-123 is planned, built, gated, accepted and merged to local main;
  4. only then can CAP-017 leave In UAT.
- The close: lean mode. The Orchestrator closes it to Done once all of these hold: the owner's accept, CAP-123 on local main, the owner's merge and push, and green hosted CI. CAP-123 is in Backlog today.
- Re-run rule: if CAP-123 forces a change to CAP-017 code, the UAT Planner names the scenarios to re-run before the close.

## Limitations the owner reads before signing (pack section)
- `--map` is FLAG_UNKNOWN until CAP-018.
- No mapping entries are written, although examples/book/README.md says the first import adds them (CAP-018).
- Not built here: `--run` (CAP-050) and JSON import (CAP-019).
- Accepted risks: R-017-1, R-017-2 (A5) and A4.
- Commands copied from text mode re-run exactly only for plain ASCII arguments.
- UNKNOWN - verify: zsh and macOS, and Node 24.11. The owner is asked to record his shell.
- QE T-1 and W-1.
- The CAP-022 merge-order re-declaration.
- The open Architect question on other master readers.

## Board (recommendation only; this task edited no board)
- In lean mode the UAT Planner owns Ready for UAT -> In UAT when acceptance begins. This dispatch forbade board edits, so the Orchestrator makes that move when it presents the pack to Olger.
- In UAT is at 1/4, so there is room.

## Exact acceptance question for Olger Oeselg
"Do you accept CAP-017 (positions import with dry run, account scope and all-or-nothing apply) at candidate 8c06b4081623135b88150bbe7d73150a3e229587, as shown by scenarios U1 to U12 of memory-bank/plans/uat/UAT-CAP-017.md and with its listed limitations, for merge to local main? CAP-017 then stays In UAT until CAP-123 is on local main. Reply accept, accept with notes, or hold with the failing scenario, and name the shell you used."

## Not done
- No owner answer is recorded.
- No sign-off is implied.
- Nothing is committed.
