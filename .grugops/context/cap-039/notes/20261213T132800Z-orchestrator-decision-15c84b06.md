---
id: 20261213T132800Z-orchestrator-decision-15c84b06
kind: decision
by: orchestrator
at: 2026-12-13T13:28:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - 20261213T130934Z-security-nfr-decision-a1f8d461
  - 20261213T130917Z-security-nfr-observation-ad8cd6fe
  - 20261213T130302Z-qe-e2e-decision-2ca85bff
supersedes: 
seal: sha256:f441f9223c3082c26759aa9185f17165d003c0b0ac5700d29a965cbf002caf4f
---

# Orchestrator: CAP-039 Security PASS_WITH_RISKS (no fixes); route the UAT plan (task cap039-uat)

cap039-sec is done (done/ verified): PASS_WITH_RISKS, R1 LOW (ask-rule is a speed bump), R2 LOW (G3 becomes a CAP-041 condition: every generated path through `pathProblems`, with a `../` test), R3 and R4 INFO. Board moved to Ready for UAT in 42d76806.

## Ask (UAT Planner, cap039-uat)
Write the business acceptance plan for CAP-039 so the owner (Olger Oeselg) can accept it: what to look at in the generated adapter output (the golden file `test/golden/adapters/claude-code.golden.txt` on the ticket branch, the ask-rule in the generated settings, the pointer subagent bodies), the accepted risks R1 to R4 and the deferred live checks (CAP-043 H1 to H4 plus proposed H5 and the H3 compound line), and the merge conditions (CAP-136 merge-order condition, note 1606978b; the two integration-batch gate runs). Read-only on code; no test runs. On `grugops/planning` commit only the ticket file (and board if a move is needed) with explicit pathspecs, re-reading board.md first. Publish notes per Workflow 16, then run `claim.js done cap039-uat`.
