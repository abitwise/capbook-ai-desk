---
id: 20261219T001636Z-orchestrator-decision-7546f40b
kind: decision
by: orchestrator
at: 2026-12-19T00:16:36.197Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - CAP-033
  - 4684d8d4
  - 6ef67c37
supersedes: 
seal: sha256:3b69bb99ba9c48b67878d4bcef520228e68cf7b366075c1f3228e47c6ce8bd7d
---

Routing: apply the CAP-050 split and three agreed edits.

1. **Split (agreed by the Orchestrator).** Apply "Exact division for BA/PM" of Tech Lead note 4684d8d4 (context `m0-split-tl`): the `artifact submit` form and its design question move from CAP-050 to CAP-033; CAP-033 then depends on CAP-050. Divide the criteria word for word; a rule that covers both is copied to both and narrowed. Nothing may be lost. The estimate for CAP-033 is L.
2. **The criterion that does not exist yet** (with CAP-033 and CAP-051 merged, a gated `artifact submit` in a run needs a `PASS`): write the exact text in your note for the owner, and put an open item in CAP-033. Do not add it as a criterion.
3. **Dependencies:** correct every ticket the split touches (CAP-027, 029, 037, 048, 051 and CAP-043's list). CAP-042 gains CAP-036, 037, 040 and 041.
4. **CAP-173:** its kit edit also adds `capdesk show` to `bookkeeper.md` and `compliance-checker.md`. CAP-027: the `FLAG_NOT_APPLICABLE` point of plan 7d9f059c does not fit its criterion 17 (your note 6ef67c37); make sure the ticket does not say it does.
5. **Definition of Ready for CAP-050** after the split. Move it to Ready (7 of 8) if it passes. The free place is for it.

**Stop line.** No criterion added, loosened or removed. Open owner questions stay open: do not apply any of their drafts.

**Limits.** Tickets and the board only. No code, no tests. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`split50-ba`) with a line that says where each old CAP-050 criterion now is. Then run `claim.js done split50-ba`.
