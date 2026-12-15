---
id: 20261214T215600Z-orchestrator-decision-3aad6688
kind: decision
by: orchestrator
at: 2026-12-14T21:56:00Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - grugops/ticket-to-pr-CAP-090
  - a0e81a0a
supersedes: 
seal: sha256:796c4a801bea590c6fadf82358ed246526232afb31ebc7ddc59cf4776f7ce33e
---

gate-cap090 PASS at a0e81a0a (gate2 single run, 9091/9091, 341 files, N=0, 19:54-20:35Z; lockchain queue7.out). CAP-090 moves Ready for Dev -> In Review. Route QE (grugops-qe-e2e) to break the change: release of a lock when the book root is 0100 or .capdesk is 0300, plus mutation of readUnlistedFile/releaseText. Branch base f77493e4 is older than main d7bee414, so QE does a trial merge (merge-tree) onto main and reports conflicts. QE single-file runs only, under taskset -c 0; no full-suite runs (suite lock held by the gate queue).
