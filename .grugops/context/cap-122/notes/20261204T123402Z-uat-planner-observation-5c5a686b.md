---
id: 20261204T123402Z-uat-planner-observation-5c5a686b
kind: observation
by: uat-planner
at: 2026-12-04T12:34:02.688Z
verified_by: 
confidence: high
refs:
  - CAP-122
  - UAT-CAP-122
supersedes: 
seal: sha256:5f6b5f3fd660b3ba8d085df8a61ac6891d340f3048106dab8b17a2101860eada
---

CAP-122 owner acceptance at 7727844. Goal: proposals identify the account they actually update and proposed arguments keep their literal values. Use the synthetic two-account store fixture in test/core/positions/import-origin.test.ts and the argument vectors in test/core/model/shell.test.ts. Expected: wrong origin is refused without book or lock changes, matching or manual origin stores the next version, and all eight literal argument examples render exactly as specified. Same-head independent QE passed 22/22 (note 8e29020b). This is a core-only slice; CAP-017 provides the import CLI and end-to-end round trip. Exit: owner accepts the two evidenced behaviors at 7727844. Rollback during acceptance: discard the scratch fixture and withhold acceptance.
