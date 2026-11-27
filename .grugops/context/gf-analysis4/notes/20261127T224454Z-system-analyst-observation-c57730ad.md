---
id: 20261127T224454Z-system-analyst-observation-c57730ad
kind: observation
by: system-analyst
at: 2026-11-27T22:44:54.912Z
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
  - ADR-0010
  - ADR-0017
  - ADR-0018
  - ADR-0021
  - ADR-0023
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - CAP-013
  - CAP-020
  - CAP-033
  - CAP-037
  - CAP-042
  - CAP-043
  - CAP-046
  - CAP-051
  - NFR-11
supersedes: 20261127T222636Z-system-analyst-observation-c6ef7519
seal: sha256:9c835241290f97e6505dc8d82703f469757d050cadfaa445ed242e2bfa679275
---

Corrected in gf-analysis4; supersedes gf-analysis3 note 20261127T222636Z-system-analyst-observation-c6ef7519 (open questions after the M0 behavior map refresh). Since that note, gf-arch6 (ADR-0023 to ADR-0026, ADR-0018 and ADR-0002 amended) and gf-plan3 (BA/PM) answered most items. FEAT-001 to FEAT-006 `## Behavior` now carry the answers (this folder's observation 20261127T224427Z-system-analyst-observation-1dcb43a5). Nothing here is guessed.

RESOLVED SINCE THE SUPERSEDED NOTE
- Architect (gf-arch6):
  - SA-Q32: one chain per run and kind; ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED (ADR-0023).
  - SA-Q33: `context --run` is a write; a mid-run edit blocks every write in the run, finish and abandon included, until revert or adopt, then the same run resumes; `ledger adopt` is exempt from RUN_FLAG_REQUIRED and VERDICT_REQUIRED, `run: null` (ADR-0024). This also answers the BA/PM item in CAP-051.
  - SA-Q34: the trade-batch AS_OF_BEFORE_HEAD check compares each touched account's accounts[].as_of (ADR-0018).
  - SA-Q37: the mapping file is a proposal and an approval item, kind `mapping` (ADR-0025).
  - SA-Q38: PROPOSAL_NOT_IN_RUN (ADR-0025).
  - Codes named (ADR-0026): ROW_DUPLICATE, ROW_ACCOUNT_MISMATCH, CURRENCY_MISMATCH (rows and `prices set`), BOOK_EXISTS, INIT_TARGET_NOT_EMPTY, NOT_A_BOOK, POSITIONS_HEAD_NONE, POLICY_HEAD_NONE, NOTHING_TO_ADOPT, PACK_UNDEFINED (the proposed exit 2 confirmed).
- BA/PM (gf-plan3):
  - SA-Q30: the Bookkeeper prices step; the M0 exit needs 100% valuation coverage (CAP-043).
  - SA-Q31: exports go in .capdesk/scratch/inputs/ or outside the book; no doctor exit-code change.
  - SA-Q36: the configured-book definition; setup resumes.
  - Inbox: never-priced holdings count as a second source (CAP-046).
  - Architect defaults kept: CASH_NEGATIVE a warning, trade batches do not advance accounts[].as_of, coverage by rows.
  - Opening balances in chat and cross-currency settlement: out of CAP-020 scope.
  - Wording follow-ups done: CAP-037 criterion 2 ("no book state changes"), FEAT-006 acceptance 3 (the token).

STILL OPEN, BY DECIDER

OWNER (through the Orchestrator; BA/PM observation 20261127T223541Z-ba-pm-observation-23a8a993 holds the wording)
- Preset values (CAP-013). Blocks setup and the M0 exit.
- Partial-sell remaining cost basis (ADR-0018 decision 6). Blocks CAP-020 only.
- "Flagged stale" = age strictly greater than stale_price_days (ADR-0017).
- NFR-11 at most 3 hours a month.
- SA-Q35: one dry run, Compliance, gate and apply per account at setup (option A, what CAP-037 is written to) or one confirmation for all accounts (option B, needs an ADR).

BA/PM
- `positions close` (FEAT-003 scope, no ADR command, out of CAP-020 scope). Not handled in gf-plan3.
- Spawn failure mid-run in M0 (CAP-042 defers the fallback).
- Architect defaults BA/PM may change (gf-arch6): `compute` refused with no policy head (POLICY_HEAD_NONE); a trade batch dated the same day as a touched account's snapshot allowed.
- Owner-time cost of the extra `mapping` item at import gates that add mappings (ADR-0025, NFR-11): ticket text for CAP-017, CAP-018, CAP-012, CAP-027, CAP-026, CAP-033, CAP-009, CAP-007, CAP-021, CAP-022 and CAP-006 should pick up the gf-arch6 codes and rules (Architect handover; not done yet).

ARCHITECT
- ADR-0021 follow-up (unchanged): whether the 24 KiB Compliance pack holds a strategy and its policy together on the example inputs. UNKNOWN - verify.
- Refusal code for `artifact submit --dry-run` with an ungated kind (status-pack, compliance-verdict). Raised by BA/PM in CAP-033; not in ADR-0026. UNKNOWN - verify.
- SA-Q39 NEW (low). The `inbox` block refs: ADR-0010's table lists `unknowns` only; ADR-0017 decision 5 names `prices=` for the unvalued source; CAP-046 lists `policy`, `positions`, `prices`, `unknowns`. FX_NEVER depends on the instrument's master currency, and the six valuation blocks carry `instruments=`. Should `inbox` carry `instruments=` too, so a master currency change makes it stale? ADR-0010 needs the table row updated either way.
- SA-Q40 NEW (low). NOT_A_BOOK applies to every command except init, --version and --help (ADR-0026), and must precede the lock and scan. Its order relative to PROFILE_DENIED is not stated.
- SA-Q41 NEW (low). POSITIONS_HEAD_NONE / POLICY_HEAD_NONE refuse "a context builder whose required sections need computed state" (ADR-0026). Which M0 builders those are is not listed. Constraint: the setup Strategist pack (FEAT-002 step 3) is built before any head exists, so it must not need computed state, or setup cannot run. The Compliance pack for a first `positions` proposal ("no head yet") is the same case.
- SA-Q42 NEW (low, with BA/PM). REVISION_LIMIT counts 3 FAIL verdicts per item kind per run (ADR-0021). Multi-account setup records one `positions` and possibly one `mapping` proposal per account in the same run (SA-Q35 option A), so FAILs on account 1 count toward account 2's limit. Intended, or per item?
- SA-Q43 NEW (low). A mapping proposal holds the full file for a source. Two accounts imported from the same source in one run each record a full-file mapping proposal; the second one's id moves once the first apply saves its entries. Covered by VERDICT_REQUIRED (the second dry run follows the first apply), so this is a confirm-only item: the second account's mapping diff is against the file as saved by the first apply.
- Not behaviour, carried from gf-arch6 for completeness: package.json `files` field (O-7, M6); ADR-0002's Node 24.11 edition checks. Both UNKNOWN - verify.
