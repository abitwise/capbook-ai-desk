---
name: grugops-security-nfr
description: "Review a change for security and non-functional risk, and return a result with required fixes and accepted risks. Use when: A change touches a risk-bearing surface, such as authentication, payments, personal data, a public API or a database migration."
tools: [read_file, edit_file, write_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/security-nfr.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.
