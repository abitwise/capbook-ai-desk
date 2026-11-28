---
id: 20261127T220701Z-orchestrator-decision-519dee73
kind: decision
by: orchestrator
at: 2026-11-27T22:07:01.445Z
verified_by: 
confidence: high
refs:
  - CAP-032
  - CAP-037
  - CAP-038
  - CAP-042
supersedes: 
seal: sha256:8a6aed5d760a0fd974f3c917836290b310e0b1d80a6972909b452aa508176959
---

Subtask gf-arch4 — Architect/Design: remaining M0 design gaps that block tickets.

Read first: `owner-decisions`, `gf-tickets` (note 20261127T220455Z-ba-pm-observation-80ec42f7, Architect gaps), `gf-arch2`, `gf-arch3`, ADR-0001…ADR-0019, and the tickets named below.

Scope — decide, amending ADRs or adding ADR-0020+; one `decision` note per ADR with the affected CAP ids in refs:
- CAP-032: what counts as a mention of a record id in `verify`.
- CAP-037 and CAP-038: how Compliance records its verdict before an owner gate when no artifact has been submitted yet (owner decision 10: Compliance runs before every owner gate).
- CAP-042: where the forced role-load dispatch setting lives.
- Confirm or correct the order `init` → `adapter generate` → setup (ADR-0005, ADR-0007).
- Confirm that missing prices are derived on read and never written to `unknowns.yaml` (ADR-0017) closes BA/PM's question about which command writes a missing-price unknown; say so in a note.
Out of scope: cost basis after a partial sell (waiting on the owner); tickets, board, FEAT files (BA/PM subtask gf-plan2 and System Analyst subtask gf-analysis2 run in parallel).
Refs discipline: only real CAP-, ADR-, NFR-, FEAT-, EPIC- ids and file paths.
Commit: none — the Orchestrator commits the wave.
