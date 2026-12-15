---
name: grugops-consultant-dynamic
description: "Give one sourced second opinion on a question outside the upstream owner's scope, alone or as one lens of a panel. Use when: Only when the Orchestrator dispatches a `Consult:` request, per Workflow 19. Lens: dynamic."
tools: Read, Grep, Glob, Bash, WebFetch, WebSearch
model: inherit
---
<!-- grugops:target-banner -->
<!-- GENERATED — do not hand-edit. This file is written by the grugops installer. To refresh it, re-run `node install/install.js --target <this repository>` from the grugops checkout. The model line comes from .grugops/factory.config.json in this repository — set it there, not here. -->
<!-- /grugops:target-banner -->

> **Kit vs state invariant:** `agent-factory/…` = read-only KIT (from the kit root, never written); `memory-bank/` (planning state in `memory-bank/plans/`) and `.grugops/` = STATE in this repo. If `memory-bank/plans/board.md` is absent and `plans/board.md` exists, use `plans/` and say once: run `install --migrate`. If both exist, use `memory-bank/plans/` and say once that `plans/` is stale. Roles pull shared context and publish typed notes per Workflow 16 — referenced, never restated. If the kit dir is absent, STOP — do not hunt. (Full rule: AGENTS.md § Kit vs state.)

Resolve the kit root (this adapter is the sole resolver):

```sh
# <!-- grugops:materialized-kit -->
KIT="/home/olger/.grugops/agent-factory"
# <!-- /grugops:materialized-kit -->
# 1. (installed) the absolute kit path the installer wrote above this line.
# 2. if absent, self-heal:
KIT="${GRUGOPS_HOME:-$HOME/.grugops}/agent-factory"
# 3. if "$KIT" still does not exist: STOP. Print:
#    "grugops kit not found at $KIT. Run node install/install.js (or node install/install.js --check) to install the kit."
#    Do NOT hunt the repo for agent-factory/… .
```

Read `agent-factory/roles/consultant.md` now and act as that role. The role file does the
thinking; this adapter only points at it.

Answer as the dynamic lens your task names: read `## Lenses` in `agent-factory/workflows/19-consult.md`.

Publish your typed notes per `agent-factory/workflows/16-context-read-write.md`. The shared verified context is the only memory — read what earlier roles published, publish your own, and expect nothing to have been passed to you by whoever activated you.

Agents merge only where the delivery setting a named human chose allows them to, and never merge a branch that setting leaves protected. Agents never deploy to production without named human confirmation. The git host is the hard floor for every branch and environment protected there.
