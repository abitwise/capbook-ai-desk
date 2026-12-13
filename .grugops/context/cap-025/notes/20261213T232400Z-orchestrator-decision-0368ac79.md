---
id: 20261213T232400Z-orchestrator-decision-0368ac79
kind: decision
by: orchestrator
at: 2026-12-13T23:24:00Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - cap025-026-arch
  - dada3e5e
  - 4b40eea0
  - ADR-0030
  - ADR-0013
  - ADR-0021
  - 4e367a7d
supersedes: 
seal: sha256:fd5aa503da4fa380e779dd1d6c1e237b98d208eafcbf0cb44893542d33d09722
---

Routing cap025-026-arch -> grugops-architect-design. Rule on the design questions BA/PM raised:
- CAP-026 D-26-1 (note 4b40eea0): code, exit and message when the S24-1 manifest-writer self-check refuses.
- CAP-025 D-25-1..D-25-6 (note dada3e5e; full text in CAP-025's Readiness section): outcome_reasons/abandon reason fields and old-manifest readability; how RUN_OPEN finds the open run and damaged closed manifests; run abandon on a not-open run; --reason length/well-formedness; how run finish reads stored artifact bytes (bound, faults, group, shared reader with CAP-033, build order vs CAP-033/CAP-050, gf-arch85); run status verified_artifact by path only.

One answer per question with the reason. Record rulings as new decisions or pointers on ADR-0030 (or the ADR that owns each). Under owner delegation 4e367a7d: adding a new decision or pointer is allowed; changing the text of an accepted decision is not — draft that for the owner instead and say so. Then update CAP-025/CAP-026 criteria where a ruling fixes a criterion (or leave a precise note for BA/PM if wording is theirs), and say whether CAP-025 now meets the Definition of Ready. Planning files only; no code, no runs, no `git stash`, no push, no main. Stage only your own files; retry on index.lock. Notes in contexts cap-025 and cap-026; `claim.js done cap025-026-arch`.
