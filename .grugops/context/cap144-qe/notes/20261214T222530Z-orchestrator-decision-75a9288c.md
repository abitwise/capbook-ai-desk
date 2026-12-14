---
id: 20261214T222530Z-orchestrator-decision-75a9288c
kind: decision
by: orchestrator
at: 2026-12-14T22:25:30Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - CAP-143
  - CAP-112
  - 408e8b63
supersedes: 
seal: sha256:cc88f350eee86ddd15f8fa0b9550572926a88e828f875f63a195b64c4de3f5f1
---

CAP-144 (declared CAP-112-rule timeouts on light calls at 50%+ of the 5000 ms default on hosted macOS; CAP-143 folded in as E-6) gate PASS at 408e8b63 (9084/9084), R1 alone runs 25/25. Owner signed E-1..E-6. Moved Ready for Dev -> In Review. Route QE: verify each declared T against the CAP-112 rule from the measured alone and hosted times (context cap-144), run the R2 hang checks (inject a hang per E-line and confirm it times out at T, not the kill bound), check that no other line changed, and trial-merge onto local main. Single-file light runs only, taskset -c 0.
