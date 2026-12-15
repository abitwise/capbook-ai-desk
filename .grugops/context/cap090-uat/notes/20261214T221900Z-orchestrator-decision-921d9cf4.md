---
id: 20261214T221900Z-orchestrator-decision-921d9cf4
kind: decision
by: orchestrator
at: 2026-12-14T22:19:00Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - a0e81a0a
  - fac2c8d9
  - R-090-S1
  - R-090-S2
  - R-090-S3
  - R-090-S4
supersedes: 
seal: sha256:0970675ee1533e2d2bc4ca3fb9272961929b4dd7d43f6150309aee0914ca4d32
---

CAP-090 Security PASS_WITH_RISKS (context cap090-sec notes 6495bed4, 0f84b7a4), no required fixes. Orchestrator accepts under the owner's delegation: R-090-S1 LOW (existing ADR-0004 / R-064-1 swap races reach the new fallback, not widened; revisit when a long-running writer arrives), R-090-S3 LOW (exported readUnlistedFile; BA/PM to add a caller-watch row), R-090-S2 INFO (mid-run mode change gives INTERNAL_ERROR with the absolute path; BA/PM to add to CAP-079 test notes), R-090-S4 INFO (surviving mutants harmless; macOS confirmed only by the hosted macos leg). Moved In Security/NFR -> Ready for UAT. Route the UAT Planner to write memory-bank/plans/uat/UAT-CAP-090.md for the owner.
