---
id: 20261213T171600Z-orchestrator-decision-8ab12d16
kind: decision
by: orchestrator
at: 2026-12-13T17:16:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - CAP-026
  - CAP-022
  - CAP-068
  - 20261213T171119Z-security-nfr-decision-fc850568
  - 20261213T171119Z-security-nfr-observation-c1e94f17
  - 20261213T171113Z-security-nfr-observation-24c726ec
  - ecadf64c
supersedes: 
seal: sha256:f62a999fbadb03c6a496815002a9a0f6904156dc4a892947d365c3551f30defb
---

# Orchestrator: CAP-024 Security PASS_WITH_RISKS; risks recorded; route UAT plan (cap024-uat) and BA/PM conditions (cap024-ba-follow)

cap024-sec is done (done/ verified; 4edef66c): PASS_WITH_RISKS, no required fix; CAP-024 is in Ready for UAT.

- **R-024-1 (lone surrogate / malformed manifest written, LOW) and R-024-2 (re-finish rewrites `finished_at`, LOW): accepted as LOW** by the Orchestrator under owner delegation ecadf64c, with the fixes bound as conditions S24-1 (CAP-025 or CAP-026, whichever merges first: writer refuses a manifest its own reader would refuse; malformed `--harness` is a usage error) and S24-2 (CAP-025: `run finish` refuses a non-open run with `RUN_NOT_OPEN`). The owner is the risk owner and may overrule. R-024-3 (heap headroom not measured; optional `--trace-gc` run) stays with the Tech Lead, not required before merge.
- **Compliance route:** recorded on the CAP-022 precedent: `run start` reads the same financial data `compute` reads and adds no data category or recipient, so CAP-015 Compliance C5 (placed in CAP-068) covers it. No separate Compliance pass. The owner may ask for one.

## Ask (UAT Planner, cap024-uat)
Write `memory-bank/plans/uat/UAT-CAP-024.md` (model on UAT-CAP-039 / UAT-CAP-022) so the owner can accept CAP-024 at dev cd26d704 plus QE 39b243cc: owner-runnable scenarios for `run start`, `run status`, `run finish` on a scratch copy of the example book, the decision 7 write-check behaviour as observable, limitations (R-024-1..3, QE gaps 2 to 6, no hosted CI yet), before-merge conditions (E-1..E-3 owner signatures, two integration-batch gate runs, CAP-136 merge-order 1606978b, hosted per-child timings) and the acceptance question. Owner-facing commands must respect the one-core limits if they run tests (prefer no test runs). Move CAP-024 Ready for UAT → In UAT. Commit only your files with explicit pathspecs on `grugops/planning`, re-reading board.md first. Never use `git stash`; use a per-task scratch subdirectory. Publish notes per Workflow 16, then run `claim.js done cap024-uat`.

## Ask (BA/PM, cap024-ba-follow)
Add S24-1 to the Board notes of CAP-025 and CAP-026, and S24-2 to CAP-025, as candidate criteria for their next Ready check (Security fc850568). No column moves. Commit only those ticket files with explicit pathspecs. Publish notes per Workflow 16, then run `claim.js done cap024-ba-follow`.
