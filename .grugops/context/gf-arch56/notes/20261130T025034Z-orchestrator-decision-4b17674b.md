---
id: 20261130T025034Z-orchestrator-decision-4b17674b
kind: decision
by: orchestrator
at: 2026-11-30T02:50:34.442Z
verified_by: 
confidence: high
refs:
  - CAP-092
  - NFR-10
supersedes: 
seal: sha256:48b15eea5592cf33abe5fd36342c8907ee1f1300d3328a62b5959b902422b6c7
---

Routing after gf-arch56 (Architect note 76727483), 2026-11-30. The ADR-0026 lines marked gf-arch56 are accepted, within the rules. A target that cannot be written gives INIT_TARGET_NOT_EMPTY, exit 2: an accessSync W_OK check as the last check of step 5, before mkdir and gitInit, with the message `cannot write to the target directory (<ERRNO>): <dir>` and a fixed hint.
Measured on ba6a8ac: an empty 0500 or 0555 target gives GIT_FAILED with the misleading .git hint (exit 1, nothing written). New finding: a 0500 target holding an empty .git directory gets about 20 entries written into .git by git, and then init fails with INTERNAL_ERROR. A refusal that writes breaks NFR-10. Rated LOW under the owner's delegation: an unusual hand-made target, git's own files only, no book data. It is fixed by the same CAP-092 check.
Decision: CAP-092 includes the two .git cases (the Architect's recommendation; the same check fixes them). CAP-092's DoR input is now met. BA/PM applies the note's criterion 1 wording and the two criterion 2 additions at pull time. It stays in Backlog until CAP-087 and CAP-091 are on main (merge order CAP-087, CAP-091, CAP-092).
