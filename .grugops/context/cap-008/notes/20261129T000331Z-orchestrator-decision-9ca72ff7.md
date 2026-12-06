---
id: 20261129T000331Z-orchestrator-decision-9ca72ff7
kind: decision
by: orchestrator
at: 2026-11-29T00:03:31.196Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-015
  - src/core/book/read.ts
supersedes: 
seal: sha256:d679a4d84b9d9eb7ed2108f4360b4e568c3446b72ca826cef3ba73dcfbc8e96d
---

Sequencing decision (Orchestrator, owner delegation tenth set: low impact), 2026-11-29, on the CAP-008 plan (note 20261129T000235Z-tech-lead-decision-6bcd448b).
The plan assumed CAP-015 was still in Backlog, so it has CAP-008 build src/core/book/read.ts first. CAP-015 was already pulled for T1-T4 (pull note 20261129T000011Z-orchestrator-decision-e7c6d63c), and its engineer is building read.ts (listDir, readBookFile) now. To keep one file opener and one writer of read.ts:
1. CAP-015's T1 owns read.ts. CAP-008's T1 shrinks to extending it (raw name bytes, hashBookFile, walkBook) on top of CAP-015's read.ts once that is on main, or on CAP-015's T1 commit if CAP-008 must start earlier (then CAP-008 merges after CAP-015).
2. CAP-008 stays in Ready for Dev and is pulled when CAP-007 is on main (T2-T8 need it anyway), so no time is lost.
3. Merge order stands as the Tech Lead gave it, with CAP-015 before CAP-008: CAP-007, CAP-015, CAP-008, CAP-009, CAP-010.
4. Architect readings R1 (doctor's existence-form book check, one ADR-0026 line) and R2 (install.json reader shape in ADR-0005) are queued as subtask gf-arch26, low priority; bundled with the CAP-052 Architect pass if the owner confirms that move.
5. For the CAP-007 Security re-check: doctor's looser book check (lstat existence of the ledger, any type) is intentional per this plan.
