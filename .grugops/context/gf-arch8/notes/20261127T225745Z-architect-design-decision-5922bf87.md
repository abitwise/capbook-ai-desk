---
id: 20261127T225745Z-architect-design-decision-5922bf87
kind: decision
by: architect-design
at: 2026-11-27T22:57:45.092Z
verified_by: 
confidence: high
refs:
  - ADR-0010
  - ADR-0017
  - ADR-0021
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0008
  - CAP-046
  - CAP-007
  - CAP-026
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-051
  - CAP-037
  - FEAT-001
  - FEAT-005
  - FEAT-006
  - NFR-11
supersedes: 
seal: sha256:0bc3bca785b0bacf3ee99802c738385d927c201ce3de47db541fdd457a77ee8a
---

Answers to System Analyst SA-Q39 to SA-Q43 (context gf-analysis4, note 20261127T224454Z-system-analyst-observation-c57730ad). Edited ADR text is marked "(gf-arch8)".

SA-Q39 (inbox refs) -> ADR-0010 and ADR-0017 amended. The inbox refs are final: policy, positions, prices, unknowns. No instruments=, no doctor=.
- Rule added to ADR-0017 decision 2: a selected close is valued in the close's own `currency` field, and a cash row in its own currency. `prices set` already refuses a close whose currency differs from the master (CURRENCY_MISMATCH), so they agree when written.
- So the valued/unvalued classification (PRICE_NEVER, FX_NEVER) reads only policy (base currency), the position version and the price selection, never instruments.yaml. The selection's canonical JSON must hold each selected close's date and currency and each rate's date and pair (CAP-022).
- `stale` keeps its refs for the same reason. The six valuation blocks keep instruments= for sleeves and exposures.
- CAP-046 as written (four refs, criterion 5) is correct; no ticket change.
- Rejected: valuing in the master currency, which would add instruments= to inbox and stale only to learn a currency the selection already holds.

SA-Q40 (NOT_A_BOOK order) -> ADR-0026 amended, ADR-0024 rule 2 extended. The order:
- (1) CLI usage checks in src/cli (the CAP-006 usage codes, FLAG_NOT_APPLICABLE);
- (2) NOT_A_BOOK;
- (3) PROFILE_DENIED, BOOK_LOCKED, OUT_OF_BAND_PENDING, then step 3 codes.
Reason: the effective profile reads the open run's pinned profile from the book (ADR-0007, design 10.4), so the book check must come first. Test for CAP-007: `--profile readonly` on a non-book gives NOT_A_BOOK.

SA-Q41 (head-refusing builders) -> ADR-0026 amended.
- Rule: a builder is refused POSITIONS_HEAD_NONE / POLICY_HEAD_NONE only when a REQUIRED section (ADR-0008 fill step 2) needs that head.
- A non-required section that needs a missing head renders one fixed line, "Not available: no position version yet." or "... no policy version yet."; it is never listed under ## Omitted.
- In M0 only portfolio-analyst/status refuses.
- Not refused: strategist/setup, compliance-checker (proposal subjects show "no head yet"; limits come from the policy head, else a policy proposal among the subjects, else the fixed line), bookkeeper/setup and update, desk-lead (the unvalued count renders the fixed line; the unknowns count still renders). So setup runs on a fresh book.

SA-Q42 (REVISION_LIMIT across accounts) -> NOT DECIDED; needs BA/PM. ADR-0021 rule 7 is unchanged and carries a pointer here. Structural recommendation: count FAILs per revision scope, a key derived from the proposal bytes alone, so no new manifest field:
- positions: the import's account (origin.account); a manual batch: kind only;
- mapping: the source (the mapping file path);
- artifact: the artifact kind from front matter (strategy, strategy-digest, profile);
- policy, instruments: kind only.
A FAIL verdict counts once for each distinct scope among its items. Extra finding: today the three gate-1 artifacts share the one item kind `artifact`, so FAILs on the strategy also count toward the profile. The scoped rule fixes both. Owner-time view (NFR-11): per-kind counting can hand back to the owner early on account 2 of a multi-account setup. Implementation lands in CAP-051 once BA/PM decides.

SA-Q43 (second account's mapping proposal) -> confirmed, no rule change; ADR-0025 status records it. With the per-account sequence (owner 7A), the second dry run follows the first apply. Its mapping proposal is the full file as saved by the first apply plus its own additions, and the Compliance diff is against that saved file. A dry run made before the first apply is caught at the apply by VERDICT_REQUIRED (hash differs), and HEAD_MOVED.
