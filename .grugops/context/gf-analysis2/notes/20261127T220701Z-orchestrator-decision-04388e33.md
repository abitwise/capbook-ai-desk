---
id: 20261127T220701Z-orchestrator-decision-04388e33
kind: decision
by: orchestrator
at: 2026-11-27T22:07:01.488Z
verified_by: 
confidence: high
refs:
  - EPIC-001
supersedes: 
seal: sha256:7bc8e33699f83586e1c5e99d889bb5a9576d0d65f8cd19401b09935ba8fa6946
---

Subtask gf-analysis2 — System Analyst: refresh the M0 behavior map against the newer ADRs and owner decisions.

Read first: `owner-decisions`, `gf-analysis` (your earlier map), `gf-tickets`, `gf-arch2`, `gf-arch3`, and `gf-arch4` (running in parallel — re-read it before you finish), ADR-0001…ADR-0019+.

Scope: update the `## Behavior` sections of FEAT-001…FEAT-008 so every flow, rule and edge case matches ADR-0009…ADR-0019 and the 16 owner decisions (e.g. `instruments set`, block kinds `changes`/`stale`/`inbox`, adopt rules, approval records in the ledger, run lifecycle, `--expect-head`, price correction, refused import writing nothing, last-known-price fallback and coverage, `positions add` trade batches, stale thresholds, preset-only setup, Compliance before every owner gate). Mark each question from your first map as resolved (by which ADR or decision) or still open (by whom). Publish the changes and the remaining open questions as notes.
Out of scope: FEAT scope/acceptance sections (BA/PM), tickets, board, ADRs, new FEAT files (BA/PM subtask gf-plan2 is adding some in parallel).
Refs discipline: only real FEAT-, CAP-, ADR-, NFR-, EPIC- ids, `req:FR-nn`, and file paths; SA question labels only in note bodies.
Commit: none — the Orchestrator commits the wave.
