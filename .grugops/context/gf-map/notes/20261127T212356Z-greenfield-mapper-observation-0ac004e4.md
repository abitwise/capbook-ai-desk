---
id: 20261127T212356Z-greenfield-mapper-observation-0ac004e4
kind: observation
by: greenfield-mapper
at: 2026-11-27T21:23:56.381Z
verified_by: 
confidence: high
refs:
  - 2026-11-27-capbook-ai-desk-design.md
  - WF-00
  - memory-bank/greenfield-plan.md
supersedes: 
seal: sha256:bc1f5c7367c096ac27c8f3c68dd373ea55a0d37b5af3a42c258fce8caa006ea2
---

Open items for Architect/Design (ADRs) — NOT decided by the Greenfield Mapper. Full list: memory-bank/greenfield-plan.md §8.

From design §18 "Left to the builder": O-1 file names/schemas/command flags; O-2 per-role context-pack budgets + fill order; O-3 default price provider; O-4 fundamentals adapter for screening (whether/which); O-5 named screening metrics + currency/period normalisation; O-6 fund look-through exposures; O-7 packaging/distribution per harness (and npm or not); O-8 severity mapping + preset thresholds; O-9 reference model for OpenCode/Pi conformance; O-10 conformance + agent-eval scenario format.

Raised by gf-map: O-11 toolchain ADR (ratify proposed tooling); O-12 determinism enforcement (no clock reads outside src/cli); O-13 computed-block marker + ledger entry format; O-14 generated adapter output must go into a book, never collide with this repo's own grugops `.claude/`, `.agents/`, `AGENTS.md`, `CLAUDE.md`; O-15 factory.config fit: web-service NFR defaults (perf_p95_ms 300, availability 99.9%, WCAG-2.2-AA) and environments dev/staging/prod with prod deploy confirmation do not obviously apply to a hostless CLI — decide which apply and seed NFRs from design NFR-01…NFR-11. id_prefix ABC still pending owner decision.

Also: Workflow 00 step 2 says leave memory-bank/plans/initial-plan.md a thin stub; that file does not exist in this repo and gf-map did not create it (out of stated scope). Orchestrator to decide.
