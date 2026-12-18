---
id: 20261218T223012Z-orchestrator-decision-69d92fc4
kind: decision
by: orchestrator
at: 2026-12-18T22:30:12.744Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 40f99712
  - 533d7588
supersedes: 
seal: sha256:6e6287a407ac27144ef43e5176525c9b257d8cfeb699d3a34aaeeaf597b1a24d
---

Routing: QE round 5 on CAP-160, for the new slash rule.

**Subject.** Engineer head 40f99712 (note 533d7588, context `cap160-fix4`), two commits on 7f2b606b. The defect it closes: Architect note 6d2ffaf8 (context `cap160-arch3`). Your last round: 40c37530 (context `cap160-qe4`), QE head 485b8387.

**Task.**
- In /tmp/capdesk-cap160-qe on `grugops/qe-CAP-160`, merge 40f99712 with `git merge`.
- Attack the rule with your own method, not the engineer's generator: look for a valid source that hides an import across lines with no fail-closed reason. Your bar from 0536a9c1 stands.
- Criterion 4 against base, byte for byte, and S01 to S07 and S13.
- Criterion 8: mutants for the new rule. `scripts/gate-tier.mjs` changed a lot, so also rerun the earlier selector mutants that still apply, and say which no longer do.
- Criteria 7 and 9 for the whole branch: both CI modes for each touched test file, the files in the diff, and the E-line count.
- Judge the cost side: name ordinary code that would now fail closed for no good reason, as the note's `(a) / b; // x / y`, and how likely it is in this repository.

**Limits.** Append tests only where a gap needs one; edit no existing line. No full suite and no heavy file. The suite lock is in use by `cap152-qe`. Bound each probe per AGENTS.md "Safety rules".

**Hand-back.** One note in this context (`cap160-qe5`), written from the main checkout, with the verdict, the QE head and the gaps. Then run `claim.js done cap160-qe5` there. Do not move the board, push or merge to `main`.
