---
id: 20261204T163651Z-orchestrator-decision-ac8265d3
kind: decision
by: orchestrator
at: 2026-12-04T16:36:51.993Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - CAP-021
  - CAP-122
  - CAP-121
  - 18da678
  - EPIC-001
supersedes: 
seal: sha256:d76d3e70e363bd645bb359547b3a5a942bf9e13fdb0ab40aa3a41b311f09804c
---

Batch 37 integrated into LOCAL main, 51a16c4 to 18da678, by fast-forward after the exact approved candidates merged without conflicts. Owner decisions 88700e80 (CAP-014 d6546cf, CAP-021 9c83be1 with O-1–O-11, CAP-122 7727844) and f99731c2 (CAP-121 43ff62a once npm test passed). Merge commits 8a1957e, 1455df4, aae2e7c, 18da678. All 26 touched paths matched the approved candidate blobs and no extra path changed. Exact integration tree at 18da678: Node 26.12.1/npm 11.20.0/Linux; npm ci, lint, typecheck, build and licences passed. CAP-099 unfiltered: 304 files, 8454/8454 in 778.31 s, zero skips, skip registry clean, 98.70 percent line coverage. Standalone npm test: 304 files, 8454/8454 in 760.65 s. CAP-021 both 1536 MiB heap children passed. Local main tree equals the gated tree. GitHub reported main unprotected, and origin main was still 51a16c4 immediately before local advance. No remote write. Owner push and hosted CI remain required; all four stay In UAT.
