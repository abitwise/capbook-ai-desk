---
id: 20261213T134800Z-orchestrator-decision-f719faf7
kind: decision
by: orchestrator
at: 2026-12-13T13:48:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - 20261213T133026Z-tech-lead-decision-668803ba
  - memory-bank/plans/nfr/NFR-15.md
supersedes: 
seal: sha256:1e3e3cc7eda9470f8fdf44d0d3aa36737ef11446527b1eb7131ed3df0e71f88a
---

# Orchestrator: route two small BA/PM fixes (task cap128-ba-follow)

cap-128-tl is done (done/ verified; 92caa60e; decision 668803ba): senior, sum 8, S, Ready → Ready for Dev. CAP-060 moved Backlog → Ready in 7012c238.

## Ask (BA/PM, cap128-ba-follow)
1. **F-128-TL-1** on CAP-128: the "error" definition says `data: {}` for every reader, but the policy commands keep the existing C5 shape `data: {"errors_total": 1}` (`checkData` in `src/core/policy/commands.ts`), as criterion 3(a) and Architect 2abdd2f9 already say. Add one amendment line; no criteria change in substance, column unchanged.
2. **NFR-15 budget**: `state-check` reports `memory-bank/plans/nfr/NFR-15.md` at 8,268 bytes against the 8,192 budget (BUDGETS.nfrBytes). Bring it under the budget without losing a requirement line (tighten wording, or move dated history per the NFR file format), and check that `node tools/grugops/state-check.js .` shows no NFR finding.
No code, no test runs. Commit only those files with explicit pathspecs on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done cap128-ba-follow`.
