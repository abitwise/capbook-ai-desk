---
id: 20261127T232824Z-orchestrator-failed-attempt-bbae2b4d
kind: failed-attempt
by: orchestrator
at: 2026-11-27T23:28:24.167Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0002
  - eslint.config.js
  - tsconfig.json
supersedes: 
seal: sha256:cef4838b0d183d0f14771b8646846c8631f180cd3d4d896e7e49e8747c042a94
---

Cause: gate

CAP-001 Security/NFR review (subtask cap-001-sec) ended BLOCKED_NEEDS_FIX at head 73c3bc8 with one required fix, R1. `.js`, `.mjs` and `.cjs` files under src/core escape every ADR-0002 rule 2 ban, and the build ships them (QE item N1, confirmed). The cause is `allowJs`/`checkJs` in tsconfig.json, which CAP-001 introduced. Security's proposed one-block fix and its Given/When/Then cases are in result note 20261127T232715Z-security-nfr-observation-96aaf0e7. The accepted risks A1–A7 and the later-ticket fixes (CAP-004; a new ADR-0002 rule 2 ticket L1–L4; an M7 `files` owner) are in decision note 20261127T232719Z-security-nfr-decision-3a508e9c. Read them there; they are not restated.
This is the second block on CAP-001. Per the Tech Lead's re-plan note 20261127T225939Z-tech-lead-decision-fe34970e, the other move is spent and senior has no higher level, so step 15 ends in a hand-off or the human stop. The gate-failure stop (exhaust_self_fix_budget default block) applies to whichever move is chosen.
Board: CAP-001 In Security/NFR → Blocked; the Tech Lead clears it (Workflow 04 step 15).
