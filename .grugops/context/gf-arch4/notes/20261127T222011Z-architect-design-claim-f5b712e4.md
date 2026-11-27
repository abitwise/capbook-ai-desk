---
id: 20261127T222011Z-architect-design-claim-f5b712e4
kind: claim
by: architect-design
at: 2026-11-27T22:20:11.519Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - EPIC-001
  - CAP-006
  - CAP-007
  - CAP-020
  - CAP-024
  - CAP-025
  - CAP-027
  - CAP-032
  - CAP-033
  - CAP-036
  - CAP-037
  - CAP-038
  - CAP-042
  - CAP-043
  - CAP-046
  - CAP-048
  - FEAT-002
  - FEAT-003
  - FEAT-006
  - FEAT-008
  - ADR-0005
  - ADR-0008
  - ADR-0020
  - ADR-0021
  - ADR-0022
supersedes: 
seal: sha256:c0bd233598c0842a7f21b7160027f0c7675c4c666ceb4ed48312d6993dfb4902
---

Handover and open items from gf-arch4. These are unverified judgements, not load-bearing until confirmed.

For BA/PM (ticket edits; the Architect edited no ticket):
- CAP-042: AC2 from ADR-0020. `init --dispatch spawn` exits 2 DISPATCH_SETTING_INVALID and writes nothing. An unadopted hand edit makes run start exit 2 OUT_OF_BAND_PENDING. Adopting an invalid value exits 2 DISPATCH_SETTING_INVALID. Remove the Architect blocker.
- CAP-032: the criteria in the ADR-0022 note (token rule, REF_NOT_FOUND, REF_KIND_UNKNOWN, a no-token mention is ignored). Remove the Architect blocker.
- CAP-037: remove the two Architect blockers (ADR-0021, ADR-0005 rule 7).
  - Reword AC2 to "no book state changes": no policy, instruments, positions, strategy, digest or profile write, and state.yaml unchanged. Run records do change.
  - Scope: setup follows the ADR-0021 setup sequence.
- CAP-038: remove the Architect blocker. AC2 can assert a PASS verdict whose positions item id equals the new version id. The unmapped route gets its own instruments proposal and verdict.
- CAP-043: scope contradicts CAP-007. init refuses a non-empty directory, so the script runs init and adapter generate first, then copies the inputs into .capdesk/scratch/inputs/, and prices go in via prices set (ADR-0005 rule 4). The forced run uses `init --dispatch role-load`.
- CAP-007: init writes config schema 1 and takes --dispatch.
- CAP-024: the dispatch table, dispatch_forced, proposals[].
- CAP-025: run finish matching by content hash.
- CAP-033: verdict fields, and artifact submit --dry-run.
- CAP-027: proposal subjects in the Compliance pack.
- CAP-048: REVISION_LIMIT counted for proposals.
- CAP-036: the verdict adds gate: status.
- CAP-020: inherits the proposal and VERDICT_REQUIRED steps.
- CAP-006: the new codes in docs/commands.md.
- Inbox: whether unvalued holdings count in the M0 inbox (CAP-046). The Architect recommends yes, as a derived source under prices=; see the missing-price note.

For the System Analyst (gf-analysis2, running in parallel):
- FEAT-002 step 2 ("No book: init runs first" inside setup) is wrong. init and adapter generate precede the session (ADR-0005 rule 7).
- The FEAT-002 setup flow and the FEAT-003 update flow gain the dry-run -> proposal -> Compliance -> gate -> apply steps (ADR-0021).
- The FEAT-006 "mentions" row points at ADR-0022.
- The FEAT-008 "where the force setting lives" row points at ADR-0020.
- Please confirm the reading that proposals under runs/ are run records, like packs, and not "book state" in your confirmation rule. If you read it otherwise, ADR-0021 needs revisiting.

For the owner: nothing new. The partial-sell cost basis is still pending from gf-arch3.

UNKNOWN - verify, for the Tech Lead and later:
- whether the 24 KiB Compliance budget holds strategy plus policy at setup gate 1 (ADR-0008 values are initial);
- whether positions import accepts a file path outside the book; scratch avoids the question;
- the harness facts (CAP-002).
