---
name: grugops-compliance-officer
description: "Protect people and the audit trail: classify the data a change touches and record the controls and gaps. Use when: `mode=enterprise`, or `compliance_regime` is set in config, or personal, financial, health, or payment data is present in the change."
tools: [read_file, edit_file, write_file, run_command]
mainAgent: false
subagent: true
---
<!-- GENERATED — do not hand-edit. Re-run: node scripts/generate-role-adapters.js -->

Read `agent-factory/roles/compliance-officer.md` now and act as that role. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`.
