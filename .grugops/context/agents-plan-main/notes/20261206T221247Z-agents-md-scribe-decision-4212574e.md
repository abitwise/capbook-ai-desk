---
id: 20261206T221247Z-agents-md-scribe-decision-4212574e
kind: decision
by: agents-md-scribe
at: 2026-12-06T22:12:47.343Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:8a9ade4739b297206a6afce378047379567e04e90853ebda4b493548afc3b5cc
---

# agents-plan-main: AGENTS.md Safety rules updated for planning on main

Source: owner-decisions note e7f26ea8 (2026-12-06, option A).

Changed (AGENTS.md only, Safety rules, the protected-branch bullet):
- The single exception became two sub-bullets, both only while `checkpoints.protected_branch_merge` is `notify`:
  1. Ticket merges (owner decision 2026-11-28): unchanged text.
  2. Planning fast-forwards (note e7f26ea8): planning state (memory-bank/, .grugops/, AGENTS.md, tools/grugops/, grugops agent files) lives on local `main`; commit planning-only changes on `grugops/planning`, then `git fetch . grugops/planning:main` (fast-forward only) right after each commit; planning fast-forwards wait while an integration batch is between cut and fast-forward; after a batch lands, bring `grugops/planning` level with `main` before the next planning commit; `grugops/bootstrap-greenfield-capdesk` is retired after its one-time merge into `main` through the two-run gate.
- Shared closing sub-bullet: never push, force-push or rewrite `main` history; owner pushes; branch guard and commit format pointed to the kit's `_commit-convention.md` (not restated); never deploy prod without human confirmation.

No other place in AGENTS.md named the old planning branch or said planning lives off main, so nothing else changed. AGENTS.md is 19,1xx bytes, well under the 32 KiB cap. Not committed (the Orchestrator commits).
