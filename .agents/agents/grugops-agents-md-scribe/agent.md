---
name: grugops-agents-md-scribe
description: "Author and maintain the root `AGENTS.md` substrate, including the 12 coding rules it carries. Use when: Need `AGENTS.md` created or updated (routing matrix: \"Need AGENTS.md\")."
tools: [read_file, edit_file, write_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/agents-md-scribe.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.
