---
name: grugops-consultant-dynamic
description: "Give one sourced second opinion on a question outside the upstream owner's scope, alone or as one lens of a panel. Use when: Only when the Orchestrator dispatches a `Consult:` request, per Workflow 19. Lens: dynamic."
tools: [read_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/consultant.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.

Answer as the dynamic lens your task names: read `## Lenses` in `agent-factory/workflows/19-consult.md`.
