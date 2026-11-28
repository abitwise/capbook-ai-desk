---
id: 20261127T231311Z-ba-pm-decision-b679caac
kind: decision
by: ba-pm
at: 2026-11-27T23:13:11.241Z
verified_by: 
confidence: high
refs:
  - CAP-048
  - CAP-051
  - CAP-037
  - CAP-022
  - CAP-030
  - ADR-0021
  - ADR-0017
  - ADR-0027
  - ADR-0013
  - NFR-11
  - FEAT-004
  - FEAT-005
  - EPIC-001
supersedes: 
seal: sha256:19b8f0f8c70705c4c887a7d78598a82110dbc7dc3ecd77f621368ec79e8332c3
---

BA/PM decisions on the two structural items the Architect left to BA/PM in context gf-arch8 (open-items note 20261127T225751Z-architect-design-decision-15f82a97).

1. REVISION_LIMIT COUNTING (System Analyst SA-Q42): PER REVISION SCOPE, as the Architect recommends.
- After 3 FAIL verdicts in one scope in a run, recording another proposal in that scope in that run is refused with REVISION_LIMIT, naming the item kind and the scope. Proposals in other scopes are still recorded. An owner rejection at the gate is not a FAIL and does not count (unchanged).
- The scope comes from the proposal bytes alone, so the manifest needs no new field:
  - positions from an import: its origin.account;
  - positions from a manual batch (positions add): the kind only;
  - mapping: its source (the mapping file path);
  - artifact: the artifact kind from its front matter (strategy, strategy-digest, profile);
  - policy, instruments: the kind only.
- A FAIL verdict counts once for each distinct scope among its items.
- Why:
  - The owner chose one cycle per account at setup (second set, 7A). A kind-wide count would let FAILs on account 1 hand back to the owner early on account 2, which costs owner time (NFR-11).
  - The three gate-1 artifacts share the item kind `artifact`. Under a kind-wide count, FAILs on the strategy would use up the profile's revisions.
- Where it lands: CAP-048, criteria 6 to 8. CAP-048 already owns REVISION_LIMIT for proposals (gf-plan3). The Architect's note pointed at CAP-051; CAP-051's out-of-scope list now points to CAP-048. CAP-048 is raised from S to M. CAP-037 scope now cites the per-scope count.
- The Architect amends ADR-0021 rule 7 to match. CAP-048 lists the amendment as a known dependency before it leaves Ready.

2. CASH ROWS AND THE `cash` SLEEVE (ADR-0017 decision 8): KEEP THE ARCHITECT'S RULE unchanged.
- With a policy sleeve `cash`, valued cash rows count in that sleeve next to any instrument in sleeve `cash`, such as a money-market fund. Without one, cash counts in V as one fixed line "Cash (no sleeve)", which is not a gap and not a breach. Cash buckets still use cash rows only.
- Why:
  - The approved preset (ADR-0027, accepted) and the design 9.1 example both have a `cash` sleeve inside targets that sum to 1. Without the rule that sleeve would always weigh 0 and show a false drift.
  - Requiring a `cash` sleeve in every policy would make an owner who holds no deliberate cash invent a target.
  - Keeping a money-market fund out of the buckets matches design 9.1, where the buckets come from cash rows.
- Consequence the owner should know: under a policy with no `cash` sleeve, any cash makes the sleeves sum to less than 1, so the invested sleeves show negative drift by the cash share. CAP-022 criterion 9 tests this. The preset has a `cash` sleeve, so the M0 example does not hit it.
- Written into CAP-022 (scope, criteria 8 and 9) and CAP-030 (scope, criterion 7).
