---
id: 20261127T224221Z-architect-design-observation-b115af60
kind: observation
by: architect-design
at: 2026-11-27T22:42:21.074Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - CAP-001
  - CAP-020
  - CAP-022
  - CAP-023
  - NFR-01
supersedes: 
seal: sha256:ef4882a0d6a4c7aae2b1c5e8ba9adf350424b22eda1098d96318f98551bd98de
---

gf-arch7 artifacts and handover (Architect/Design). Recorded as an observation, because this scripted host refuses artifact-ref. Nothing committed.

Written:
- memory-bank/50-decisions/ADR-0002-determinism-enforcement.md, amended in place. The changes are a gf-arch7 Status paragraph, the corrected `**` landing bullet in rule 2, the rule 5 "num.ts contract" with the normative vector table, five Alternatives lines, two Consequences lines and a Rollback paragraph. Decision note 20261127T224211Z-architect-design-decision-34f578d8.

Not touched: tickets, board, FEAT files, NFR files, nfr-catalog (NFR-01 unchanged, no new NFR), code. That includes the CAP-005 worktree, which was read only.

Handover:
- Orchestrator: relay the CAP-005 follow-ups in the decision note to the senior engineer on grugops/ticket-to-pr-CAP-005: formatWeight x100 with the scaled range check, negative-zero normalisation, the ADR-0002 table in num.test.ts, and the `**` model-tier lint rule with a fixture test. CAP-005's "## Tech Lead plan" open-items list is now answered, and the ticket text can point to ADR-0002 (gf-arch7) when the board is next edited.
- CAP-001 reviewer: may land the `**` rule as a review fix. If it does, CAP-005 drops its own copy on rebase.
- CAP-020 (future): add the decimal.ts file exception to the `**` rule with the file.
- CAP-022 and CAP-023 Tech Lead: fractions throughout, policy abs_pp and rel_pct divided by 100 at the policy read, display only through formatWeight. Open: should a breach be judged on the rounded displayed figure? UNKNOWN - verify, for BA/PM.
