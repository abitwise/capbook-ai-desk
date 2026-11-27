---
id: 20261127T223700Z-architect-design-decision-4c8aaa95
kind: decision
by: architect-design
at: 2026-11-27T22:37:00.079Z
verified_by: 
confidence: high
refs:
  - ADR-0018
  - memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
  - ADR-0014
  - ADR-0017
  - ADR-0010
  - CAP-020
  - FEAT-003
  - EPIC-001
supersedes: 
seal: sha256:cd9a041f2b786e0d93de073a7793ec61c786050b57297a89a4e55f9dce49deb6
---

ADR-0018 amended (gf-arch6), answering SA-Q34: which as-of the trade-batch AS_OF_BEFORE_HEAD check uses.

Decision: `--as-of` is compared with the accounts[].as_of (ADR-0014) of every account the batch touches. Deposits and withdrawals count as touching an account.
- Strictly earlier is refused: AS_OF_BEFORE_HEAD, one error per account, naming the account and its date, with field entries[i].account for the first touching entry.
- The same date is allowed. This is an Architect default; BA/PM may make it a refusal.
- The head's top-level as_of is no longer compared.

Why:
- accounts[].as_of is the account's last full snapshot (an import). A trade dated before it is already in the broker's figures, so it would count twice.
- The top-level as_of can be another account's later import date (ADR-0014). Comparing with it would wrongly refuse a valid late-recorded trade.

Decision 7 now states that the top-level as_of is the as-of of the write that made the version. It can be earlier than the parent's, which ADR-0014 already allows. No M0 rule reads it for ordering or freshness: staleness reads accounts[].as_of (ADR-0017), and blocks pin versions by id (ADR-0010).

Test added to the ADR: a batch dated before a touched account's date is refused; one dated after it but before the head's top-level as_of is accepted; the same date is accepted.

Ticket: CAP-020. It is still blocked only on the owner's partial-sell cost-basis answer.

FEAT-003 row for SA-Q34 to update (System Analyst).
