---
id: 20261127T223659Z-architect-design-decision-61befac5
kind: decision
by: architect-design
at: 2026-11-27T22:36:59.895Z
verified_by: 
confidence: high
refs:
  - ADR-0023
  - memory-bank/50-decisions/ADR-0023-one-artifact-chain-per-run-and-kind.md
  - ADR-0013
  - ADR-0007
  - ADR-0021
  - CAP-033
  - CAP-048
  - CAP-025
  - CAP-031
  - CAP-006
  - FEAT-006
  - EPIC-001
  - NFR-10
supersedes: 
seal: sha256:b4f7f18a0192cd42682020ff59afedde810c10e90d7f6fc4c31ef00bbf979ea2
---

ADR-0023 (new, accepted): one artifact chain per run and kind. Answers SA-Q32, and names the code for the BA/PM duplicate-submission rule.

Decision:
- For every M0 artifact kind except compliance-verdict, a run holds at most one chain. A chain is the original plus the revisions that supersede it.
- `artifact submit` runs two checks before storing, against the manifest artifacts[], in ADR-0004 step 3 under the lock. Both exit 2 with the book unchanged.
  1. ARTIFACT_DUPLICATE. Identical bytes to an artifact of the same kind already stored in the run. This applies to every kind, verdicts included, because a duplicated FAIL verdict would count twice towards REVISION_LIMIT. The error names the stored path. This check runs first.
  2. SUPERSEDES_REQUIRED. A second artifact of a non-verdict kind with no `supersedes`. The error names the chain head. The hint depends on the head's latest verdict: on FAIL, "carry supersedes: <head>"; on PASS or no verdict, "start a new run".
- "Every chain head" in `run finish` therefore means at most one head per kind.
- Dry-run proposals (ADR-0021) are not counted.
- A later kind that needs several artifacts per run must declare it, with its own bound, in its own ADR.

Rejected:
- A second chain. It would bypass REVISION_LIMIT, because each new chain gets 3 more submissions. A stray second pack would also fail `run finish`.
- A no-op on duplicates. BA/PM chose to refuse.
- Putting the checks in standalone verify. A later verify would see the artifact itself and report a false duplicate.

Amends ADR-0013 and ADR-0007.

Tickets: CAP-033 (the checks), CAP-048 (the revision hint), CAP-025 (finish), CAP-031 (verify unchanged).

NFR-10: both refusals leave the book byte-identical.

FEAT-006 behaviour rows to update (System Analyst): "same bytes twice" gets ARTIFACT_DUPLICATE, and "different bytes, no supersedes" gets SUPERSEDES_REQUIRED.

Two-way decision, so not BLOCKED.
