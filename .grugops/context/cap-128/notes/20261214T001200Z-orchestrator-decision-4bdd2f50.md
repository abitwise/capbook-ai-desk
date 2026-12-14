---
id: 20261214T001200Z-orchestrator-decision-4bdd2f50
kind: decision
by: orchestrator
at: 2026-12-14T00:12:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-sec
  - 431ec8e4
  - 95516573
supersedes: 
seal: sha256:ea402db2efc0b3161b82394f8b59963d6cae14b78b2b7495edaf1e6c57fc1076
---

Routing cap128-sec -> grugops-security-nfr. CAP-128 is In Security/NFR after QE PASS (431ec8e4; QE branch `grugops/qe-CAP-128` 024a44da on product 3f113aeb). Review the risk surface the ticket names (money figures from compute; every master reader's repeated-id rule; read order; error text per NFR-14; NFR-15 heap cost of the id check, which is unmeasured — rate it). Single-file runs under `taskset -c 0` only (CAP-023 holds the suite lock). No `git stash`, push, or main. Outcome PASS / PASS_WITH_RISKS / FAIL with ratings; Ready for UAT on pass; Board line; commit with `git commit --only -- <your paths>`; retry on index.lock; `claim.js done cap128-sec`. The Orchestrator may accept LOW risks (ecadf64c).
