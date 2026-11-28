---
id: 20261128T002146Z-architect-design-decision-f93be2a8
kind: decision
by: architect-design
at: 2026-11-28T00:21:46.535Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0013
  - ADR-0023
  - ADR-0021
  - CAP-033
  - CAP-031
  - CAP-048
  - FEAT-006
  - EPIC-001
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md
  - memory-bank/50-decisions/ADR-0023-one-artifact-chain-per-run-and-kind.md
supersedes: 
seal: sha256:6e9193d154780d876041e9cf421b675633bdbc6055bd95795b6e95efaadb58a5
---

Architect/Design, gf-arch14: the checks inside `artifact submit`'s change set (group 5), and where each REVISION_LIMIT sits. This answers System Analyst SA-Q50 (context gf-analysis7, note 20261128T001003Z-system-analyst-observation-997868c7). The ADRs are amended in place, marked "(gf-arch14)", with the history kept:
- ADR-0026: group 6 text, a new block "`artifact submit`'s change set", Alternatives and Consequences;
- ADR-0023: rule 2 placement;
- ADR-0013: the Bound line and the status.

Ruling: group 5 for `artifact submit` is two checks, in this order.
1. ARTIFACT_DUPLICATE, alone. It runs on the apply only, because identical dry-run proposal bytes are the ADR-0021 no-op. It compares the bytes with the run's stored artifacts of the same kind. When it fails, verify does not run. So a duplicate whose block has since gone BLOCK_STALE gives ARTIFACT_DUPLICATE only.
2. verify at submit, one check. Every reason from verify steps 1 to 5 is listed together, in step order.
- At submit, step 4 holds SUPERSEDES_REQUIRED (submit only), SUPERSEDES_INVALID and the ADR-0013 chain bound REVISION_LIMIT.
- A step that needs a front matter field that step 1 refused does not run. CAP-031 states which.

Then group 6: VERDICT_REQUIRED on a gated apply with --run, and the ADR-0021 rule 7 proposal REVISION_LIMIT on a dry run with --run. The group 6 REVISION_LIMIT is the proposal bound only. The chain bound shares the code but sits in group 5.

SA-Q50 answers:
- (a) They are not one check. ARTIFACT_DUPLICATE comes first and alone. SUPERSEDES_REQUIRED is listed together with verify's reasons. A duplicate whose block is also BLOCK_STALE gives ARTIFACT_DUPLICATE only.
- (b) A fourth gated submission in a chain, with an approval and --run, whose bytes have no PASS, gives REVISION_LIMIT (the chain bound) only, not VERDICT_REQUIRED. With no approval, it gives APPROVAL_REQUIRED only (group 4).

Why:
- A duplicate means the agent lost track of the run. Fixing the duplicate's verify reasons would only lead to SUPERSEDES_REQUIRED next.
- When SUPERSEDES_REQUIRED is listed with verify's reasons, a FAIL-head revision is fixed in one round (add supersedes and re-render). When the head has a PASS, the hint (a new run) makes the block reasons moot.
- A PASS cannot lift the chain bound. Reporting VERDICT_REQUIRED first would send the kit to a Compliance review that the bound then refuses. This is the same reason RUN_OPEN comes before DISPATCH_REQUIRED.
- Moving the chain bound into group 6 would split verify step 4 in two.

Rejected:
- the chain bound in group 6;
- all three as one check;
- SUPERSEDES_REQUIRED as its own check before verify, which costs a round trip.

The cases are in the ADR-0026 table under "`artifact submit`'s change set".

Follow-ups (not edited here):
- BA/PM:
  - CAP-033: the duplicate-with-a-moved-ref case gives ARTIFACT_DUPLICATE only; a second status pack with no supersedes after a FAIL, with one block BLOCK_STALE, lists BLOCK_STALE and SUPERSEDES_REQUIRED.
  - CAP-031 or CAP-048: the fourth gated submission in a chain with no PASS gives REVISION_LIMIT only, and with no approval, APPROVAL_REQUIRED only.
- System Analyst: in FEAT-006, replace the SA-Q50 open sentence with the ruling (ADR-0026 gf-arch14).
