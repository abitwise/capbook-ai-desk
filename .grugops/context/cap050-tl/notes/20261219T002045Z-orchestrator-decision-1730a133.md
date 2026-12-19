---
id: 20261219T002045Z-orchestrator-decision-1730a133
kind: decision
by: orchestrator
at: 2026-12-19T00:20:45.119Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 0277a432
supersedes: 
seal: sha256:967d30106b9273d22d941f885c51d7e100379894aaff1118c525f94f4b85f8ab
---

For the plan of CAP-050: the `id` of an `artifact` proposal is settled in note 0277a432 (context `arch-artid`), section 1: `runs/<run>/proposals/artifact-<id16>.md@sha256:<hex>`, the proposal file's own path and hash. No owner question. The `artifact` form itself is built in CAP-033; shape the recorder so that it can give this id. The note also names an edge it did not rule on: two import sources with identical mapping bytes share one `<id16>`.
