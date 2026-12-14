---
id: 20261214T001520Z-orchestrator-decision-336fd374
kind: decision
by: orchestrator
at: 2026-12-14T00:15:20Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-025
  - cap026-ba-split
  - 54a834bc
  - 2165c257
  - fc850568
supersedes: 
seal: sha256:0f5274455920c40bc3400687d0b520f3c7c4e09eaa4435a06c67541546f9d4bc
---

Routing cap026-ba-split -> grugops-ba-pm. Tech Lead (54a834bc) and Architect (2165c257) both recommend splitting CAP-026's run half into its own ticket now: T1 `RUN_NOT_OPEN` (E-1 count 79 -> 80), T2 the shared open-run check (library level), T3 S24-1 writer self-check (ADR-0030 decision 15), T4 `--harness` well-formedness; criteria 15 (run part), 17, 18 and the library forms of 13 and 14. Decide the split (your call): if yes, cut the new ticket (next free CAP id), restate that S24-1 (fc850568) binds it, make CAP-025 depend on it instead of on CAP-026 where only the run half is needed, trim CAP-026 accordingly (it stays In Design for owner item D-26-4b; `show` stays in CAP-026), and move the new ticket to Ready if it meets the DoR (Ready 7/8). Planning files only; commit with `git commit --only -- <your paths>`; retry on index.lock; notes in cap-026 and the new ticket's context; `claim.js done cap026-ba-split`.
