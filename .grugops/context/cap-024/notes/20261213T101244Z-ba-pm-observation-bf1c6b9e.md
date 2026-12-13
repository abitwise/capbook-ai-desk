---
id: 20261213T101244Z-ba-pm-observation-bf1c6b9e
kind: observation
by: ba-pm
at: 2026-12-13T10:12:44.312Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-006
  - CAP-007
  - CAP-009
  - CAP-010
  - CAP-015
  - CAP-022
  - CAP-055
  - CAP-082
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:8fad489e71ea4b5523bacbdc2c56aca007e8ed049afb08088dd96099b25e5afe
---

# BA/PM: CAP-024 dependency state at local main 723a7d89 (2026-12-13)

- The ticket files of CAP-006, CAP-007, CAP-009, CAP-010, CAP-015, CAP-022, CAP-055 and CAP-082 all say `status: done`, `column: Done`. CAP-022 is in the board's Done column, and CAP-010 is in memory-bank/plans/archive/board-done.md.
- Price selection: `buildSelection` in src/core/prices/selection.ts is the one builder (ADR-0017 d13). `compute` puts its id in `data.inputs.prices` (src/core/compute/figures.ts). The builder takes `base` from the policy, and `held` and `cashCurrencies` from the position version.
- Heads: `readHeads` in src/core/book/versions.ts. `nextNumber(root, kind)` there is typed to the version kinds `policy` and `positions`.
- Config: `dispatch: auto | role-load` in src/core/book/config.ts. The codes DISPATCH_SETTING_INVALID, DISPATCH_REQUIRED, DISPATCH_FORCED, FLAG_MISSING and RUN_FLAG_REQUIRED are in src/core/codes.ts.
- ADR-0006: the run manifest line (field list) is the same as at gf-plan10. Its history since 2026-11-28 shows edits to other paragraphs only.
- ADR-0001 alias row (gf-arch42): run manifests are named as a later `parseBook` reader. No ADR names the manifest reader's fault code yet.
Ticket updated: memory-bank/plans/tickets/CAP-024.md (scope bullet, criterion 12, dependency facts, Readiness cap-024-ba).
