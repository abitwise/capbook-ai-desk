---
id: 20261129T143621Z-orchestrator-decision-049612fb
kind: decision
by: orchestrator
at: 2026-11-29T14:36:21.428Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-064
supersedes: 
seal: sha256:1b5a022409860cb070c03e6bfacd2db47b8e2278031b9528270129602ace55fe
---

Routing after Security/NFR cap-012-sec1 (note 20261129T143543Z-security-nfr-decision-fa682477), 2026-11-29. No match on the CAP-064 path trigger: `--approval-file` is only read through readInputFile, never written, never a book path. The Tech Lead's other no-match findings are confirmed by spot-check. No pre-dev requirement. Carried to the CAP-012 security review: R-a (a gated command that does not pass ctx.approval to the writer; applies from CAP-010, which needs a test that its approval reaches the ledger) and R-b (the stored instruction is untrusted text; any later text-mode display must escape it). BA/PM gf-plan35 also: CAP-064's path-trigger wording becomes "a planned path the core writer writes" (Security's pointer), and R-a goes into CAP-010. cap-012-sec1 closed. Moved Ready for Dev -> In Development; engineer subtask cap-012-dev (grugops-software-engineer-senior) on a new branch from main 63dfea3. It rebases on CAP-066 and CAP-065 as they merge; the plan covers either order with CAP-015.
