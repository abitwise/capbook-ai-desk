---
id: 20261206T080511Z-ba-pm-observation-437eae9f
kind: observation
by: ba-pm
at: 2026-12-06T08:05:11.897Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - NFR-01
  - ADR-0014
  - ADR-0026
  - 20261206T080509Z-ba-pm-decision-ca7e04ac
  - 20261206T075940Z-architect-design-observation-98caeda4
supersedes: 
seal: sha256:f27a332b78f1fab2e8c5a0c7e8e83a536e93ad8452f33e58dec2fe190464665e
---

BA/PM, task cap-017-ba, 2026-12-06. Owner items for CAP-017, after the BA/PM fold (decision note in this context). Neither one blocks development. B2 must be answered before the cut, because criterion 34 is written on the default.

## Needs-human: B2, an empty (header-only) import
- Question: a file that holds only the CSV header row, for `--account A`. Should the import be accepted, so that A's rows are replaced whole by none, or refused?
- Recommended default: ACCEPT, with no warning. This is how criterion 34 is written now. Reasons:
  - ADR-0014 replaces an account's rows whole on each import.
  - FEAT-003 relies on the next import to drop a holding removed other than by sale, so an import that drops every holding is the same rule at its limit.
  - The dry-run diff lists every removed row, and the apply needs the owner's approval.
  - The version schema allows an account with zero rows (Architect note 98caeda4). Accepting needs no new code.
- Other options:
  - (b) Accept with a new warning, such as "the import holds no rows".
  - (c) Refuse with a new code.
  - Both need an Architect amendment of ADR-0026 first. Either one rewrites criterion 34 only.
- Risk of the default: a wrong or truncated export empties the account once it is approved. The diff shows that before the approval.

## Needs-human: A4, a mistyped future `--as-of` (Architect residual, ADR-0014 Consequences cap-017-arch)
- Question: an applied import with a future date, for example 2062 for 2026, locks the account. Every later import or `positions add` with a true date is then `AS_OF_BEFORE_HEAD`, and M0 has no way back. Accept this for M0, or ask for a correction ticket?
- Recommended default: ACCEPT FOR M0.
  - A clock check breaks NFR-01, as the Architect ruled.
  - The as-of is echoed in every result. The dry-run diff shows the account's new `as_of` before the approval, and criterion 31 now tests that.
  - BA/PM adds no correction ticket unless the owner asks, because nobody has asked for that scope. If the owner asks, BA/PM writes a Backlog ticket for a later milestone (design not started).
- No CAP-017 criterion changes under either answer.

## Not owner items
B1, B3-B7, A1-A3 and A5 are folded or decided (decision note). Security/NFR confirms the two A2 message kinds at CAP-017 review (L3).
