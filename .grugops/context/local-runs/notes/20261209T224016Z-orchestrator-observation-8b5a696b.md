---
id: 20261209T224016Z-orchestrator-observation-8b5a696b
kind: observation
by: orchestrator
at: 2026-12-09T22:40:16.596Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - AGENTS.md
supersedes: 
seal: sha256:f790e6045c268e65d8c271a3d90bb1f3546651dbb9c862ecde6ac4999179be88
---

Owner measurement, verbatim: "whole suit accross all cores drove temps to 100 degrees °C, one worker caused it to have 80 degrees." (2026-12-09)
- This corrects the Orchestrator's earlier reading. A single Tctl sample of 37.6 °C at about 22:30Z was taken during the one-worker run, and that is not representative. The owner's figures stand: the parallel suite reaches about 100 °C and the one-worker suite about 80 °C on this host.
- Consequence: one worker is not enough to make local full-suite runs acceptable here. Any local full run needs a lower CPU ceiling (a cgroup CPUQuota below one core, or a capped clock or boost, an owner host setting), a quiet-time window, or the hosted runs instead. The lock stays held until the owner decides (note 20f9f653).
