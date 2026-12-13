---
id: 20261213T124600Z-orchestrator-decision-7b655264
kind: decision
by: orchestrator
at: 2026-12-13T12:46:00Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - CAP-039
  - CAP-024
  - CAP-023
  - CAP-086
  - CAP-068
  - CAP-128
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
  - 20261213T162000Z-orchestrator-observation-1a98bb09
supersedes: 
seal: sha256:8476cc74036f2819559f58cf1707036a2dcdf3f188beca02df9fcab4af0bea33
---

# Owner decisions 2026-12-13: start development; M1 option A; R1 kept

Owner, verbatim: "yes start development, M1 option A, keep R1".

1. **Start development.** The owner starts the Ready for Dev tickets, with local runs under the AGENTS.md "Local full-suite runs" limits (`taskset -c 0`, `--maxWorkers=1`, `timeout -s KILL 5400`, one full run at a time under the suite lock). The Orchestrator pulls them at In Development WIP 3. Order: CAP-140 and CAP-039 first, CAP-024 after its M1 fold, then CAP-023 and CAP-086. **CAP-068 is held**: O-068-1 (Compliance C1 LOW acceptance) and the criterion 6 reading ("seen red first") are still unanswered.
2. **M1 = option A** (ADR-0030 decision 7): every manifest writer runs the ADR-0006 write-cap byte check and P4 parse-work count on the built bytes, with the reserve (run start and library additions refuse above 15728640 bytes or 135168000 parse work; run finish and abandon only above the full limits). Approved before CAP-024 was pulled, so per decision 7 BA/PM adds the criteria to CAP-024 (not a follow-up ticket).
3. **R-128-1 = R1 kept** (Architect decision 2abdd2f9). CAP-128 stays as planned; no R2 fold.

Still open with the owner: O-068-1, CAP-068 criterion 6, R-112-6, R-132-3, CAP-085 measure-or-close.
