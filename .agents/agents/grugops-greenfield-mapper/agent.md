---
name: grugops-greenfield-mapper
description: "Shape empty land into a repo structure, a stack choice, and a first architecture sketch. Use when: Need shaping of empty land."
tools: [read_file, edit_file, write_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/greenfield-mapper.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.
