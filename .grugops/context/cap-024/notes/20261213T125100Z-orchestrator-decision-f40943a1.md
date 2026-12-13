---
id: 20261213T125100Z-orchestrator-decision-f40943a1
kind: decision
by: orchestrator
at: 2026-12-13T12:51:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T124954Z-architect-design-decision-5bbf6501
  - 20261213T124936Z-architect-design-observation-ba49a0be
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:93cfe90bf48d09b7b3a5ebb4cf9e847c51243598d9e243670c92749576e051eb
---

# Orchestrator: route the ADR-0030 decision 7 fold to BA/PM (task cap-024-ba3)

cap-024-arch3 is done (done/ verified; commits 3a144dc3, c89da73a; decision 5bbf6501). ADR-0030 decision 7 is accepted as option A with the reserve. The Architect corrected the routing note: CAP-024's library additions (`addToRun`) are in scope and get the reserve check now; `finishRun` gets the full limits; abandon is CAP-025.

## Ask (BA/PM, cap-024-ba3)
Fold decision 7 into CAP-024: add Given/When/Then criteria for the write check from the ADR's Consequences list (including the real-constants case: an addition refused at the reserve, then `run finish` succeeds on the same run; byte check before parse work; exactly one `VERSION_TOO_LARGE`; book byte-identical; limits settable smaller in tests). Remove the "Out of scope" write-check line and the "Open owner item M1" line; record M1 approved (owner note 7b655264). Also replace the CAP-128-style stale lines only in CAP-024. Record the CAP-025 carry-over (finish refused at full limits, `--reason` length) as a line for CAP-025's next Ready check in CAP-025's ticket Board notes. Re-check the size (L stays unless it moves to XL, which would be SPLIT_REQUIRED). Keep CAP-024 in Ready for Dev. No code, no test runs. Commit only your files with explicit pathspecs on `grugops/planning`; re-read board.md before any edit and commit right after it. Publish notes per Workflow 16, then run `claim.js done cap-024-ba3`.

## Next (Orchestrator)
cap-024-tl2 (plan delta: codes.test.ts VERSION_TOO_LARGE assertions, T6 finishRun heap case), then dev. ADR-0006 line 55 and ADR-0026 line 101 pointer lines still say "M1, not approved"; queued for an Architect touch after this fold.
