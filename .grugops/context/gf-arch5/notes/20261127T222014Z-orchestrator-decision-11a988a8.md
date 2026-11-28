---
id: 20261127T222014Z-orchestrator-decision-11a988a8
kind: decision
by: orchestrator
at: 2026-11-27T22:20:14.586Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0016
  - NFR-01
  - NFR-12
supersedes: 
seal: sha256:a90e2911198affe62ad8a6d98cea285c40b4de697f565f42b530c1fe769a159d
---

Subtask gf-arch5 — Architect/Design: toolchain licence fix and stale NFR lines raised by the CAP-001 Tech Lead plan.

Read first: context `cap-001` (Tech Lead licence probe 20261127T221752Z-tech-lead-observation-0f542403 and plan 20261127T221843Z-tech-lead-decision-cd1dbd49), ADR-0001, ADR-0016, NFR-01, NFR-12.

Finding to adjudicate: vite 8.4 (pulled by vitest 5) depends on `lightningcss`, licensed MPL-2.0, outside the ADR-0001 allowlist, so CAP-001 criterion 3 (licence check exits 0 on the real lockfile) cannot pass. Tech Lead proposes a direct devDependency pin `vite ^7.3.8` (vitest 5 accepts vite 6.4/7/8; the vite 7 tree has 195 packages, all allowlisted). Alternatives: allow MPL-2.0 for dev-only packages (changes NFR-12 → needs the owner), or replace vitest (already rejected in ADR-0001).
Scope:
- Decide and amend ADR-0001 (and ADR-0016's tool table) with the chosen route and the reason; verify the facts yourself rather than trusting the probe. If the only acceptable route changes NFR-12, publish it as a `claim` with `confidence: UNKNOWN - verify` for the Orchestrator to put to the owner, and do not change NFR-12.
- Fix stale lines: NFR-01 "Verified by" still names Node 22/24/26 (ADR-0016 says 24.11.0 / 24.x / 26.x); NFR-12 evidence line should record the lightningcss fact.
Out of scope: code (a senior engineer is implementing CAP-001 now in a separate worktree), tickets, board, the ADRs gf-arch4 is editing in parallel (ADR-0005, ADR-0007, ADR-0020+). Do not edit `memory-bank/30-architecture.md` unless you add an ADR.
Refs discipline: only real CAP-, ADR-, NFR- ids and file paths. Commit: none.
