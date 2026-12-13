---
id: 20261213T164900Z-orchestrator-decision-f3d15467
kind: decision
by: orchestrator
at: 2026-12-13T16:49:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T164738Z-software-engineer-observation-6d1abcfa
  - 20261213T164738Z-software-engineer-decision-74c770b0
  - branch:grugops/ticket-to-pr-CAP-024
  - NFR-15
supersedes: 
seal: sha256:365f61e2e382b3c26473c8fc862a8d8a421808be493c11a5df26b39e71a0dfad
---

# Orchestrator: CAP-024 In Review at dd42f2d3; route the c19 timeout ruling to the Tech Lead (task cap-024-tl3) before QE

cap024-dev2 is done (done/ verified; planning 67375ed7). Gate-form and `npm test -- --maxWorkers=1` green at dd42f2d3: 333 files, 8910/8910, 0 skipped. Two test-only fixes (daa3d9ac criterion 20 as one ordered test; dd42f2d3 invisible chars escaped).

## Ask (Tech Lead, cap-024-tl3)
Rule on `test/cli/run-heap.test.ts` c19: its `beforeAll` measured about 16.7 s alone and its test 22.1 s, so 4× is 66960 and 88228 ms, over the plan's 60000 cap; both are set at 60_000 and not split (the test is one `run start` child; compute-heap's whole test uses 600_000). Decide: keep 60_000 with a stated reason, raise with a precedent, or split (and what the split costs in heavy runs). Also judge the criterion 20 restructure (one ordered test instead of three) against the plan. Record NFR-15's thin margin (c19 child maxRSS 1444 to 1449 MiB passing, 1610 MiB once, against a 1536 MiB heap cap; RSS not heap) as a line for Security/NFR at the gate. If your ruling changes the test file, say exactly what and the run cost; the Orchestrator re-dispatches the engineer. No code, no runs. Commit only the ticket with explicit pathspecs. Publish notes per Workflow 16, then run `claim.js done cap-024-tl3`.

## Next (Orchestrator)
QE (cap024-qe) after this ruling, then Security/NFR for the NFR lines.
