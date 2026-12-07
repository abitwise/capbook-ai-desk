---
id: 20261207T222640Z-orchestrator-decision-01d223cc
kind: decision
by: orchestrator
at: 2026-12-07T22:26:40.875Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - package.json
supersedes: 
seal: sha256:db7ec4321e446a80593f991181cd046a14b3801674b7597d742344dc61cd73d1
---

# Owner decisions 2026-12-07: main pushed; no Node 24 runs, Node 26 is LTS

Olger Oeselg (owner), 2026-12-07, verbatim: "1. pushed main ; 2. Node 24 run - never needed anymore, node 26 is LTS".
1. origin/main = 7941ea4c (verified by fetch 2026-12-07T22:26Z): the plans reach origin for the first time; hosted CI run 47930669100 started on push. CAP-017 still holds In UAT until CAP-123 lands.
2. Node 24: no on-demand Node 24 run will ever be needed; Node 26 (LTS) is the supported runtime. The workflow_dispatch / on-demand-run items raised in gf-arch88 (note 1794fe77) are closed: no trigger is added. Consequence for the Architect (task gf-arch89): ADR-0016 still sets the engines floor `>=24.11.0`, which would now be untested by design. Rule the floor to match (the Node 26 LTS line, exact minimum to verify) and amend ADR-0016 and ADR-0002; name the code/doc changes (package.json engines, @types/node, docs, tests that pin the floor) for a BA/PM ticket. Nothing ships outside the ticket flow.
