---
id: 20261129T104800Z-orchestrator-decision-780585bb
kind: decision
by: orchestrator
at: 2026-11-29T10:48:00.004Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - CAP-055
  - CAP-015
  - ADR-0002
supersedes: 20261129T104708Z-orchestrator-decision-b59cc223
seal: sha256:b0f2e51455dae5c93039adc4b23260afd1b6ebb3e1f5cfcb441c1dee9a36d9ce
---

Supersedes the MOVE in 20261129T104708Z-orchestrator-decision-b59cc223; its risk acceptances stand unchanged (writer residual and N1 low with the Security deadline, G1 informational, G4 low with the macOS condition, K4 line covering QE G2 and G3), 2026-11-29.

New fact (CAP-015 engineer, failed-attempt note 20261129T104645Z-software-engineer-failed-attempt-05ea8f44; Orchestrator re-check): grugops/ticket-to-pr-CAP-007 at 2aa9217 is based on 7b2a5d2 and lacks the main commits for CAP-055, CAP-056 and CAP-057. `git merge-tree --write-tree main grugops/ticket-to-pr-CAP-007` reports content conflicts in docs/commands.md, src/core/codes.ts, src/core/model/yaml.ts and test/core/codes.test.ts (Orchestrator ran it). Engineer-reported, not re-run by the Orchestrator (UNKNOWN - verify): after a trial merge, CAP-055's test/core/model/escape-source.test.ts fails because src/core/book/paths.ts keeps its own code-point ranges (Orchestrator saw the ranges at paths.ts l.25-28), and tsc gives 4 errors in main's test/cli/escape.test.ts and escape-qe.test.ts (test objects lack CommandSpec fields host, pid, opensBook, mutates).

Consequence: the code Security passed at 2aa9217 must change to merge (paths.ts holds the R2 fold), so CAP-007 does not go to Ready for UAT now. Route, under the owner's delegation for decisions 1 and 2 (owner note 20261129T100240Z-orchestrator-decision-ecadf64c):
1. Architect subtask gf-arch28: rule how paths.ts's fold ranges relate to the CAP-055 one-copy rule (ADR-0002 rule 4).
2. Then senior engineer brings main into grugops/ticket-to-pr-CAP-007 (merge, not rebase), resolving the 4 content conflicts and the 2 semantic ones per gf-arch28, full gate.
3. Then a QE and Security/NFR delta check on the merge diff only, then Ready for UAT.
Move: CAP-007 In Security/NFR -> Blocked (dependency: gf-arch28 ruling, then the main catch-up). CAP-015 waits on this catch-up too.
