---
id: 20261127T222636Z-system-analyst-observation-c6ef7519
kind: observation
by: system-analyst
at: 2026-11-27T22:26:36.148Z
verified_by: 
confidence: medium
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - CAP-013
  - CAP-014
  - CAP-020
  - CAP-036
  - CAP-037
  - CAP-038
  - CAP-042
  - CAP-046
  - ADR-0005
  - ADR-0007
  - ADR-0011
  - ADR-0014
  - ADR-0017
  - ADR-0018
  - ADR-0021
  - NFR-11
supersedes: 20261127T221916Z-system-analyst-observation-b3dbc58a
seal: sha256:9ba2909cb2682ac5aee0536bfac98b6d60e56b5016049e8d11af39356b7f20bb
---

Corrected in gf-analysis3; supersedes gf-analysis2 note 20261127T221916Z-system-analyst-observation-b3dbc58a. Changes:
- the two gf-arch4 confirmations are closed;
- the Architect's run-record question is answered (decision 20261127T222551Z-system-analyst-decision-b13b05bb);
- two small Architect edges are added (SA-Q37, SA-Q38).
Everything else is carried over unchanged. BA/PM subtask gf-plan3 is now deciding SA-Q30, SA-Q31, SA-Q35, SA-Q36 and the inbox question, so read its notes before acting on those.

Open questions after the M0 behavior map refresh, by decider. Nothing here is guessed. The FEAT `## Behavior` tables point at these labels.

OWNER (through the Orchestrator; another role already asked each one)
- Values for the one M0 preset (CAP-013; BA/PM asked). It blocks setup and the M0 exit.
- Partial-sell remaining cost basis: average cost, or stated by the owner (ADR-0018 decision 6). It blocks CAP-020 only.
- Confirm that "flagged stale" means past stale_price_days, with the date and age always shown (ADR-0017).
- Confirm the NFR-11 figure of at most 3 hours a month (not a behaviour item; listed for completeness).

BA/PM (gf-plan3 is running on the first four)
- SA-Q30, affects the M0 exit. No M0 workflow step enters manual prices.
  - The example inputs hold prices (CAP-014), and status needs them. Yet neither setup (CAP-037), update (CAP-038) nor status (CAP-036) has a `prices set` step, and no role owns prices.
  - With no prices, every holding is PRICE_NEVER and valuation coverage is 0%. That is a derived gap, never written to unknowns.yaml (ADR-0017, confirmed in gf-arch4). The pack still verifies, so the M0 exit could pass with an empty valuation.
  - To decide: which role and step enter prices; whether the agent may transcribe owner-stated prices with `prices set` (it is not gated); and whether the M0 exit should require a minimum valuation coverage.
  - A file form of `prices set` would be structural, for the Architect.
- SA-Q31 (with the Architect). An export dropped in the book root stays FILE_UNTRACKED after a successful import.
  - That is non-blocking for writes (ADR-0011), but `doctor` exits 2 on any finding, so "doctor exits 0" end states fail.
  - Options: the kit tells the owner to keep exports outside the book; or `doctor` exits 0 when only non-blocking findings remain (an ADR-0007 change, for the Architect).
  - Acceptance runs avoid the problem by using .capdesk/scratch/inputs/ (ADR-0005 rule 4).
- SA-Q35. Multi-account first load: one dry-run, proposal, verdict, gate and apply cycle per account, in sequence (ADR-0014, ADR-0021). Confirm the owner experience (NFR-11), or ask the Architect for a multi-account confirmation.
- SA-Q36. Interrupted setup after `run abandon`: the book may have a policy head but no position version. What counts as a "configured book", and does setup resume from where it stopped, or hand over to `update`?
- Inbox: whether never-priced holdings count in the M0 inbox as a derived source (CAP-046; the Architect recommends yes).
- ADR-0018 open items:
  - opening balances stated in chat;
  - a trade settled through broker FX;
  - `positions close`, which is in FEAT-003 scope but in no ADR command list.
- Architect defaults BA/PM may change: CASH_NEGATIVE as a warning; trade batches not advancing accounts[].as_of; valuation coverage counted by rows.
- Spawn failure mid-run in M0 (CAP-042 defers the fallback): what the Desk Lead does inside the failing run.

ARCHITECT
- Closed since the superseded note:
  - the install order (ADR-0005 rule 7);
  - missing prices never written to unknowns.yaml (ADR-0017);
  - the run-record question, answered as "run records", so ADR-0021 needs no revisit.
- ADR-0021 follow-up (UNKNOWN - verify): whether the 24 KiB Compliance pack budget holds a strategy and its policy together on the example inputs.
- SA-Q32. A second submission in the same run and kind, with different bytes and no `supersedes`: a second chain, or refused?
- SA-Q33. `context --run` stores a pack and updates the manifest. Is it a write (lock plus scan, refused on OUT_OF_BAND_PENDING) or a read (warn)? Confirm that an out-of-band edit mid-run strands the run until the owner reverts or adopts.
- SA-Q34 (low). Which date the AS_OF_BEFORE_HEAD check for a trade batch uses: the top-level as_of, or each touched account's accounts[].as_of.
- SA-Q37 NEW (low). A positions proposal holds only the version bytes. The apply also saves imports/mappings/ entries (ADR-0014), which are book state and decide later imports, yet they are in neither the proposal nor the approval items. Should the Compliance pack list them?
- SA-Q38 NEW (low). Does `context compliance-checker --run R --subject proposal:<id16>` refuse a proposal recorded in another run? Proposed: refuse, matching the VERDICT_SUBJECT_INVALID rule for verdict items.
- Name the error codes for the refusals BA/PM decided:
  - duplicate import rows;
  - currency mismatch on an import row and on `prices set`;
  - init on a non-empty directory;
  - --book not a book;
  - compute with no version, and with no policy head;
  - the same bytes submitted twice;
  - adopt of a path with no pending finding.
- `context` for a role/workflow pair the role does not serve: proposed exit 2, UNKNOWN - verify.

BA/PM WORDING FOLLOW-UPS (FEAT acceptance and ticket text are BA/PM's; gf-plan3 holds both)
- CAP-037 acceptance 2: "nothing is written to the book" becomes "no book state changes". The enumerated book-state set is in decision 20261127T222551Z-system-analyst-decision-b13b05bb.
- FEAT-006 acceptance bullet 3: "mentions a decision id" means the token `capdesk:decision/<id>`.
