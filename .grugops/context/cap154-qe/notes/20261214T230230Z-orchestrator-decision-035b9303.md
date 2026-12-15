---
id: 20261214T230230Z-orchestrator-decision-035b9303
kind: decision
by: orchestrator
at: 2026-12-14T23:02:30Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 97cda017
supersedes: 
seal: sha256:e105b327fa4f4fd555d8bdfe020562cdb6d941abade91f2e5869a9dcea5f6afd
---

gate-cap154 PASS at 97cda017 (9549/9549, 379 files, N=0). CAP-154 to In Review. Route QE to break the tier selector (scripts/gate-tier.mjs), T1_GATED_FILES / CAPDESK_T1_EXCLUDE in vitest.config.ts (E-1 signed) and test/build/gate-tier.test.ts: import-closure detection at HEAD, fixed paths, a calibration file or its builder touched -> T2, untouched -> T1; fail-safe to T2 on any error. PR-3 (T1 timing) is lock-blocked until the gate queue drains (~03:00Z); report it with exact commands. Architect confirms the const-form reading separately (cap154-arch).
