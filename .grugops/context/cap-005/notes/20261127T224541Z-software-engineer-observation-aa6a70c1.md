---
id: 20261127T224541Z-software-engineer-observation-aa6a70c1
kind: observation
by: software-engineer
at: 2026-11-27T22:45:41.811Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
  - src/core/model/num.ts
  - test/core/model/num.test.ts
  - eslint.config.js
  - test/lint/determinism.test.ts
supersedes: 
seal: sha256:5e01d15adafbb5f9a4319314b38e11f0f6e7b666ab0a1ccca9cc49fce28530a8
---

CAP-005 rework cap-005-r2: aligned with ADR-0002 as amended by gf-arch7 (decision 20261127T224211Z-architect-design-decision-34f578d8). Published as an observation (this install refuses artifact-ref without a gate stamp).

Branch `grugops/ticket-to-pr-CAP-005` (checked out in worktree /home/olger/projects/public/capbook-ai-desk/.claude/worktrees/agent-afcaae14a833df84a). New commit: aa5998f, on top of 71df22f and 88a5da1. Not pushed, no PR.

Changes (4 changed, 2 new files):
- src/core/model/num.ts: formatWeight(x) = (x * 100).toFixed(2); the RangeError check runs on the scaled value and names both x and the product (formatWeight(1e19) and formatWeight(Number.MAX_VALUE) throw). All three formatters drop the "-" when the result matches ^-0(\.0+)?$ (string check after rounding, as the ADR says).
- test/core/model/num.test.ts: holds the ADR-0002 rule 5 table verbatim, in order, as one table-driven test (39 value rows; the "all three" NaN/Infinity/-Infinity/1e21/-1e21 row and the formatWeight 1e19 row are separate tests). Three added rows (formatWeight 0 and -0, formatQuantity -0), none contradicting the table. The provisional "-0.00"/"-0" rows are gone. Property test: for any finite double with |x| < 1e21 (formatWeight: |x*100| < 1e21) every output passes isDecimalString and does not match ^-0(\.0+)?$. A second property test: tiny negatives that round to zero print a plain zero in all three formatters.
- eslint.config.js: new `modelSyntax` = the src/core syntax selectors plus BinaryExpression[operator='**'] and AssignmentExpression[operator='**='], used by the src/core/model tier only. No file exception (CAP-020 adds the decimal.ts one). The tier() helper gained a `syntax` parameter defaulting to coreSyntax, so the other tiers are unchanged.
- test/lint/determinism.test.ts plus fixtures test/fixtures/lint/pow-operator.ts and test/fixtures/lint/date-bare.ts: `**` and `**=` give exactly 2 no-restricted-syntax errors in src/core/model and none in src/core/book; bare Date() still fires in src/core/model.

Board: CAP-005 is ready for In Review. The worktree sandbox blocks board edits, so the Orchestrator moves In Development -> In Review.
