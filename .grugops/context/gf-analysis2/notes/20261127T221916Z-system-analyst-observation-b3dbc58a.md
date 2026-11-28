---
id: 20261127T221916Z-system-analyst-observation-b3dbc58a
kind: observation
by: system-analyst
at: 2026-11-27T22:19:16.658Z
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
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0017
  - ADR-0018
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - NFR-11
supersedes: 20261127T221610Z-system-analyst-observation-6d922b02
seal: sha256:8f9dd388fda51a4a6026aca50ac12ffbb087b9b8a7be69dd8607351e92e39ccc
---

Revised after gf-arch4 published ADR-0020 to ADR-0022; supersedes 20261127T221610Z-system-analyst-observation-6d922b02. Open questions after the gf-analysis2 refresh of the M0 behavior map, by decider. Nothing here is guessed. SA-Q30 to SA-Q36 are new in this pass, found by walking the flows against ADR-0009 to ADR-0019. The FEAT `## Behavior` tables point at these labels.

OWNER (through the Orchestrator; all were already asked by another role)
- Values for the one M0 preset (CAP-013; BA/PM asked). It blocks setup and the M0 exit.
- Partial-sell remaining cost basis: average cost or owner-stated (ADR-0018 decision 6). It blocks CAP-020 only.
- Confirm that "flagged stale" means past stale_price_days, with the date and age always shown (ADR-0017).
- Confirm the NFR-11 figure of at most 3 hours a month (not a behaviour item; listed for completeness).

BA/PM
- SA-Q30 NEW, affects the M0 exit. No M0 workflow step enters manual prices. The example inputs hold prices (CAP-014), and status needs them, but neither setup (CAP-037), update (CAP-038) nor status (CAP-036) has a `prices set` step, and the design names no role that owns prices. With no prices, every holding is PRICE_NEVER, valuation coverage is 0%, and the pack still verifies, so the M0 exit could pass with an empty valuation. To decide: which role and step enter prices (for example a Bookkeeper step in setup and update after positions, or a Portfolio Analyst ask-first step in status that lists the unvalued and stale rows); whether the agent may transcribe owner-stated prices with `prices set` (it is not gated); and whether the M0 exit should require 100% valuation coverage on the example book. If a file form of `prices set` is wanted (one call per instrument means one ledger entry and commit each), that is structural, for the Architect.
- SA-Q31 NEW (with the Architect). An export the owner drops in the book root stays FILE_UNTRACKED after a successful import. That is non-blocking for writes (ADR-0011), but `doctor` exits 2 on any finding (ADR-0004, ADR-0007), so "doctor exits 0" end states (FEAT-002 behaviour, CAP-037 acceptance) fail. Options: the kit tells the owner to keep exports outside the book, or to remove them after import (the core never deletes owner files); or `doctor` exits 0 when only non-blocking findings remain (an ADR-0007 change, Architect).
- SA-Q35 NEW. Multi-account first load: each apply is bound to its own dry run's head (ADR-0014), and each apply needs a PASS on its own version bytes (ADR-0021). So setup gate 2 becomes one dry-run, proposal, Compliance verdict, gate and apply cycle per account, in sequence. With the example inputs (at least 2 accounts) that means at least 2 positions gates and 2 pre-gate verdicts. Confirm that this owner experience is intended (NFR-11 one session), or ask the Architect for a multi-account confirmation.
- SA-Q36 NEW. An interrupted setup: after `run abandon`, the book may have a policy head but no position version, or only some accounts loaded. What counts as a "configured book" for routing, and does `setup` resume from the first unwritten item, or hand over to `update` for the remaining accounts?
- ADR-0018 open items: opening balances stated in chat (impossible in M0, because accounts come only from imports); a trade settled through broker FX; `positions close` for a removal that is not a sale. `positions close` is in FEAT-003 scope but in no ADR command list.
- Architect defaults BA/PM may change: CASH_NEGATIVE as a warning; trade batches not advancing accounts[].as_of; valuation coverage counted by rows.
- Spawn failure mid-run in M0 (CAP-042 defers the fallback): what the Desk Lead does inside the failing run.

ARCHITECT
- Still pending in gf-arch4: (1) confirm the install order init, then adapter generate, then setup (ADR-0005 and ADR-0020 imply it); (2) confirm that missing prices are derived and never written to unknowns.yaml (ADR-0017 already says so). Resolved there by now: pre-gate Compliance (ADR-0021), the force setting (ADR-0020) and the mention rule (ADR-0022).
- ADR-0021 follow-up (Architect, UNKNOWN - verify): whether the 24 KiB Compliance pack budget holds a strategy and its policy together on the example inputs. If not, the kit splits gate 1 into several verdicts, which costs owner time (NFR-11).
- SA-Q32 NEW. A second submission in the same run and kind, with different bytes and no `supersedes` (for example a fresh status pack instead of a revision): a second chain, or refused? ADR-0013's "every chain head" implies several chains can exist; the BA/PM rule refuses only identical bytes.
- SA-Q33 NEW. Writes inside an open run when an out-of-band edit appears mid-run. ADR-0011 lists `context` as a read (warn), but `context --run` stores a pack and updates the manifest, which is a write. ADR-0021 states that a dry run with `--run` is a write (lock plus scan); `context --run` has no such statement. Which rule applies? Also confirm the consequence: `artifact submit`, `run finish` and `run abandon` are refused until the owner reverts or adopts, so the run is stranded meanwhile.
- SA-Q34 NEW (low). ADR-0014 lets an import for one account carry an earlier as-of than another account's, so a version's top-level as_of can be earlier than its parent's. ADR-0018 compares a trade batch's --as-of to the head's top-level as_of (AS_OF_BEFORE_HEAD). Define which date that check uses: top-level, or each touched account's accounts[].as_of.
- Name the error codes for the refusals BA/PM decided: duplicate import rows; currency mismatch on an import row and on `prices set`; init on a non-empty directory; --book not a book; compute with no version (and with no policy head); the same bytes submitted twice; adopt of a path with no pending finding.
- `context` for a role/workflow pair the role does not serve: proposed exit 2, UNKNOWN - verify.

BA/PM WORDING FOLLOW-UPS, from ADR-0021 and ADR-0022 (FEAT acceptance and ticket text are BA/PM's, so not edited here)
- CAP-037 acceptance 2: "nothing is written to the book" becomes "no book state changes". Run records do change.
- FEAT-006 acceptance bullet 3: "mentions a decision id" means the token `capdesk:decision/<id>`.
