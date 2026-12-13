---
id: 20261213T231250Z-orchestrator-decision-5a0a3623
kind: decision
by: orchestrator
at: 2026-12-13T23:12:50Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - CAP-024
  - backlog-ba-025-026
  - 4e367a7d
  - dfc50fe9
supersedes: 
seal: sha256:64bfccf6999c44f2dfa2d08a603b54d46868af84801c61b10079f88eacefb026
---

Routing backlog-ba-025-026 -> grugops-ba-pm.

CAP-024 is now on main (batch 46, 633230d0; pushed 13df09c3). CAP-025 (P1, says it meets every DoR check, held only by Ready WIP) and CAP-026 depend on it. Ready is 3/8. Re-check both against main as it is now: dependencies merged or not (CAP-009, CAP-055, CAP-024 and any others named), the CAP-024 Security conditions S24-1 and S24-2 added to them (dfc50fe9), the CAP-024 QE gaps routed to them (`addToRun` writes an entry outside the schema -> CAP-026; `run finish` on a finished run exits 0 -> CAP-025/026), ADR-0030 (run manifests) and any code CAP-024 already built that changes their scope (e.g. `run finish` exists now: what does CAP-025 still add?). Update scope/criteria where CAP-024's landing changes them (cite notes), keep sizes honest, and move each that meets the Definition of Ready to Ready (Board row + front matter). If a design question appears, name it for the Architect rather than deciding it.

Planning files only; no code, no runs, no `git stash`, no push, no main. Stage only your own files; retry on index.lock. Notes in contexts cap-025 and cap-026; `claim.js done backlog-ba-025-026`.
