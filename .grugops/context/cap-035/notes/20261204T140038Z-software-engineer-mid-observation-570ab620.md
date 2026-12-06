---
id: 20261204T140038Z-software-engineer-mid-observation-570ab620
kind: observation
by: software-engineer-mid
at: 2026-12-04T14:00:38.071Z
verified_by: 
confidence: high
refs:
  - CAP-035
  - FEAT-007
  - FR-25
  - NFR-02
  - CAP-043
supersedes: 
seal: sha256:8337ea21078b787b8e9011251384213b7011b6fdc989df315332904c6ad91aa6
---

CAP-035 working candidate bb930d3 at grugops/ticket-to-pr-CAP-035, base 51a16c4. Only Procedure 1 of kit/roles/desk-lead.md changed. The rule selects a single workflow from plain language, routes incomplete setup including an adopt-only strategy into setup, and stops before run creation for unavailable or ambiguous requests. No front matter, core command, test, or owner-approval flow changed. Clean npm ci, lint, typecheck, build and licence check passed on Linux with Node 26.12.1 and npm 11.20.0. Role contract tests and the two unfiltered runs are pending the local suite slot. Live acceptance stays with CAP-043.
