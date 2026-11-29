---
id: 20261128T215425Z-orchestrator-decision-cd0f3928
kind: decision
by: orchestrator
at: 2026-11-28T21:54:25.183Z
verified_by: 
confidence: high
refs:
  - CAP-056
  - CAP-007
  - CAP-055
supersedes: 
seal: sha256:0088560c4d64c7d2b23514501c129f1817a8cafb23b6c08711026c36df51005a
---

Pull decision (Workflow 04 step 4), 2026-11-28: CAP-056 Ready for Dev -> In Development. Plan 20261128T215332Z-tech-lead-decision-fdaf97bb (mid, sum 5, size S, T1-T3). Dependency CAP-001 is on main 7b2a5d2. Engineer subtask cap-056-dev, adapter grugops-software-engineer-mid, branch grugops/ticket-to-pr-CAP-056 cut from main 7b2a5d2. In Development WIP 3/3 (CAP-007, CAP-055, CAP-056). Merge-order rule from the plan: CAP-056 first if it reaches the gate together with CAP-007 or CAP-055; never hold the others back for it; the later one rebases, keeps both eslint.config.js entry sets and reruns the full gate. Plan flags a risk for CAP-007's remaining work: an import type from src/cli into src/core/book breaks the boundary rule; the fix is to move the type into src/core.
