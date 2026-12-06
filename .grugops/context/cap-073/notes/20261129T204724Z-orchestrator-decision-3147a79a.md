---
id: 20261129T204724Z-orchestrator-decision-3147a79a
kind: decision
by: orchestrator
at: 2026-11-29T20:47:24.344Z
verified_by: 
confidence: high
refs:
  - CAP-073
  - ADR-0002
supersedes: 
seal: sha256:c9acf0da67f8b2638b589eef4c729704e1c1ed9dc832452a9a3eaeb352b44632
---

CAP-073 accepted, 2026-11-29. Security PASS_WITH_RISKS (note 0bf1ea80; no fix in this ticket). Accepted under UAT option A (owner delegation). It waits in Ready for UAT: it merges last (after CAP-075, CAP-010 and CAP-008), and the owner's veto point on the allow-list comes before merge (revert `git revert 5dec026 8755ff4 da1951a`).
Risks accepted under the owner's delegation (LOW), both already present; CAP-073 only adds checks:
- R1 (QE G1): an ambient `declare` in src/core silences every name-based global ban. Fix candidate tried by Security: one `coreSyntax` entry banning `[declare=true]` declarations. Clean on main and all in-flight branches.
- R2: tier (a) `process` properties are only deny-listed. `process.report.getReport()` (env and clock), stdin, cpuUsage, chdir, exit and others pass. Only `process.kill` is used.
Deadline for both: before EPIC-001 closes, before the M2 provider exception lands, or before the first `declare` in src/core, whichever is first. Until then, each src/core review greps the diff for `declare` (Security and QE checklists).
Follow-up routed: Architect gf-arch46 writes the ADR-0002 line(s) for an ambient-declaration ban and a `process` property allow-list (kill only) in tier (a). Then BA/PM cuts the follow-up ticket. Both enforce existing bans (rule 1, gf-arch40), add no relaxation and refuse no current code. The Architect confirms whether that is within the rules or an owner rule change.
INFO items G4-G8 and the contract-module `process` gap go into the same follow-up as optional items.
