---
id: 20261206T221146Z-orchestrator-decision-e7f26ea8
kind: decision
by: orchestrator
at: 2026-12-06T22:11:46.861Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - .grugops/factory.config.json
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:80a9858812dd3d29cfdd6b88560de5588e496beb57a61a29ce0976492560fe32
---

# Owner decisions 2026-12-06: planning lives on main; Architect gf-arch87 findings

Decided by Olger Oeselg (owner), in session, 2026-12-06.

1. **Planning on main (option A).** Planning state (memory-bank/, .grugops/, AGENTS.md, tools/grugops/, the grugops agent files) lives on local `main`, so every owner push of `main` carries and backs up the plans with the code. The separate long-lived planning branch `grugops/bootstrap-greenfield-capdesk` is retired after a one-time merge into local `main` through the two-run gate.
   - Mechanism, kept inside the kit's commit convention (`_commit-convention.md` (a): agents never commit on a protected branch; `main` is always protected): planning commits are made on the working branch `grugops/planning` and fast-forwarded into local `main` right after each commit (`git fetch . grugops/planning:main`, fast-forward only). This extends the existing `protected_branch_merge: notify` exception (owner decision 2026-11-28) to planning-only fast-forwards. Never a non-fast-forward, never a rewrite of `main`, never a push: the owner pushes.
   - After each integration batch fast-forwards `main`, `grugops/planning` is brought level with `main` before the next planning commit. While a batch is between its cut and its fast-forward, planning fast-forwards to `main` wait, so the batch's gated tree is the one that lands.
   - AGENTS.md rule (Safety rules, the protected-branch exception) to be updated by the AGENTS.md scribe (task agents-plan-main).
2. **Architect gf-arch87 findings: go with the recommended actions.** The Architect amends ADR-0016 (an amendment line for the CAP-125 Node 26-only routine matrix) and ADR-0002 (Status and golden-suite consequence still give the old matrix; the "CI matrix proves the Node 24.11.0 floor" claims), stating that the floor is now proven only by on-demand runs, and records whether an on-demand Node 24.11.0 run has happened since 2026-12-04 (task gf-arch88).
