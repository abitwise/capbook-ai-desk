---
name: grugops-release-manager
description: "Cut a release and hand it to a named human for approval. Use when: `mode=enterprise`, or a release request — work in `Ready to Release` is signed off and ready to ship."
tools: [read_file, edit_file, write_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/release-manager.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.
