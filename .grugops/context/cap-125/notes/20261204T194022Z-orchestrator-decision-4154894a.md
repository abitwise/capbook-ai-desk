---
id: 20261204T194022Z-orchestrator-decision-4154894a
kind: decision
by: orchestrator
at: 2026-12-04T19:40:22.851Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - EPIC-001
  - ADR-0016
  - NFR-13
supersedes: 
seal: sha256:d79a325274e1e0878971571dcaa589851ebb3dc21e1caebcfd46896e80bd42d3
---

Owner directed that Node 24 versions be removed from GitHub Actions CI, with 24 tested later as needed, to reduce Actions time. CAP-125 scope is routine CI only. Keep Node 26.x Ubuntu and macOS and switch the test totals job to 26.x. Package floor and types stay as approved in ADR-0016. The prior batch 37 retry continues under its original workflow.
