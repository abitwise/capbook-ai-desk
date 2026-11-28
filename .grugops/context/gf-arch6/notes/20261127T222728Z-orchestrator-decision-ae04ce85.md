---
id: 20261127T222728Z-orchestrator-decision-ae04ce85
kind: decision
by: orchestrator
at: 2026-11-27T22:27:28.370Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0021
supersedes: 
seal: sha256:61c769c40d1d03353f1185a5a68b155533a8a7a766d6caf104ef30782e1001ba
---

Subtask gf-arch6 — Architect/Design: remaining M0 edge cases and missing error codes.

Read first: `gf-analysis2` and `gf-analysis3` (gf-analysis3 notes are the source of truth for the open-question list: 20261127T222636Z-system-analyst-observation-c6ef7519 and decision 20261127T222551Z-system-analyst-decision-b13b05bb), `gf-plan3` (BA/PM running in parallel — read what it has published), ADR-0001…ADR-0022, and `cap-001` (engineer decision note 20261127T222626Z-software-engineer-decision-0e453cbe).

Scope — decide by amending ADRs or adding ADR-0023+; one `decision` note per ADR with affected CAP ids in refs:
- SA-Q32: a second submission in the same run and kind, different bytes, no `supersedes` — second chain or refused?
- SA-Q33: is `context --run` a read or a write when an out-of-band edit appears mid-run; how a run stranded by such an edit is closed (even `run abandon` is a write).
- SA-Q34: which as-of the trade-batch `AS_OF_BEFORE_HEAD` check compares against.
- SA-Q37: import mapping entries saved by a positions apply are in neither the proposal nor the approval.
- SA-Q38: should the Compliance pack refuse a proposal recorded in another run?
- Name error codes for the BA/PM-decided refusals that have none (listed in gf-analysis2/gf-analysis3, e.g. duplicate import rows, `init` on a non-empty directory).
- CAP-001 engineer extras: it banned `Math.expm1`, `log1p`, `cbrt`, `hypot` in `src/core/model` beyond ADR-0002; ratify or trim (record in ADR-0002). It also added `tools/` to lint ignores (grugops kit tools) — ratify or correct.
Out of scope: tickets, board, FEAT files, code. Refs discipline: only real ADR-, NFR-, CAP-, FEAT-, EPIC- ids and file paths. Commit: none.
