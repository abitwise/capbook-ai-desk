---
id: 20261127T224427Z-system-analyst-observation-1dcb43a5
kind: observation
by: system-analyst
at: 2026-11-27T22:44:27.672Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - EPIC-001
  - ADR-0023
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0018
  - ADR-0021
  - ADR-0012
  - ADR-0011
  - CAP-006
  - CAP-007
  - CAP-009
  - CAP-012
  - CAP-016
  - CAP-017
  - CAP-018
  - CAP-020
  - CAP-021
  - CAP-022
  - CAP-024
  - CAP-025
  - CAP-026
  - CAP-027
  - CAP-030
  - CAP-031
  - CAP-033
  - CAP-037
  - CAP-038
  - CAP-046
  - CAP-048
  - CAP-051
  - NFR-10
  - req:FR-02
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/features/FEAT-004.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-006.md
supersedes: 
seal: sha256:7e48a71aec210f62d6a9f136553bc404cce02900899121077b7c19da3568ff1e
---

M0 behavior map, gf-analysis4 (System Analyst): ADR-0023, ADR-0024, ADR-0025, ADR-0026 and the amended ADR-0018 are folded into the `## Behavior` sections of FEAT-001 to FEAT-006. The BA/PM answers from context gf-plan3 (SA-Q30, SA-Q31, SA-Q36, the inbox, the kept Architect defaults) are folded in too, so no row still points at an answered question. Only `## Behavior` was edited; scope, acceptance, tickets, board and ADRs are untouched. Nothing committed. Each section's header line names gf-analysis4 and what changed.

SECOND SUBMISSION (ADR-0023; FEAT-006, FEAT-005)
- One chain per run and kind, verdicts excepted. `artifact submit` checks under the lock (ADR-0004 step 3), against manifest artifacts[] at that moment:
  1. ARTIFACT_DUPLICATE first: same bytes as a stored artifact of the same kind in the run, every kind including verdicts; names the stored path.
  2. SUPERSEDES_REQUIRED: non-verdict kind, run already holds one, no `supersedes`; names the head; hint on FAIL = carry supersedes, on PASS/none = new run.
- Submit-time only; standalone `verify` does not run them. Proposals are not counted (identical proposal re-record is a no-op).
- `run finish` sees at most one head per kind. A fresh status pack after a PASS needs a new status run (kit rule).
- Rows added: both hints, a revision naming the head accepted, naming a superseded artifact SUPERSEDES_INVALID, two different verdicts accepted.

WRITES UNDER A PENDING EDIT (ADR-0024; FEAT-001, FEAT-002, FEAT-005, FEAT-006)
- `context --run` is a write: PROFILE_DENIED under readonly, lock, step 2a scan (OUT_OF_BAND_PENDING, no pack stored), RUN_NOT_OPEN. Without --run it is a read that warns.
- Refusal order at a write: PROFILE_DENIED, BOOK_LOCKED, OUT_OF_BAND_PENDING, then step 3 codes. So `run start` with an edit pending and a leftover run reports OUT_OF_BAND_PENDING, then RUN_OPEN after the findings clear.
- Mid-run edit: every write in the run refused, `run finish` and `run abandon` included, no exemption. The run stays open; owner reverts or adopts; the SAME run resumes at the refused step. An adopt that moved a derived ref gives BLOCK_STALE at the next submit.
- `ledger adopt` is exempt from RUN_FLAG_REQUIRED and VERDICT_REQUIRED, takes no --run, ledger entry `run: null`; still gated and still refused on CHAIN_BROKEN. Every other gated write keeps RUN_FLAG_REQUIRED. This also closes the BA/PM item in CAP-051 (gf-plan3 note 20261127T223541Z-ba-pm-decision-cfd94a78).
- Session ends while blocked: run stays open; next session gets OUT_OF_BAND_PENDING, then RUN_OPEN.

TRADE-BATCH AS-OF (ADR-0018 as amended in gf-arch6; FEAT-003)
- `--as-of` is compared with accounts[].as_of of each touched account (deposits and withdrawals count), never the head's top-level as_of. Earlier: AS_OF_BEFORE_HEAD per account, field entries[i].account. Same date allowed (Architect default). A date after the touched account but before the top-level as_of is accepted.

MAPPING PROPOSAL AT THE IMPORT GATE (ADR-0025; FEAT-002 step 8, FEAT-003 steps 2 to 6, FEAT-005)
- The dry run returns data.mapping_additions[] and data.mapping {path, id}; with --run it records a second proposal `runs/<id>/proposals/mapping-<id16>.yaml` (data.mapping_proposal), both proposals in one ledger entry.
- Compliance reviews it (pack shows additions plus the diff, or "no saved mapping yet"); the verdict's items name it; the Bookkeeper quotes the additions at the gate.
- The apply's approval items name the version and the mapping file (`imports/mappings/<source>.yaml@sha256:<hex>`). VERDICT_REQUIRED needs a PASS on both, by content hash.
- Edges mapped: PASS on version only gives VERDICT_REQUIRED; `instruments set` (or an adopted mapping edit) between dry run and apply changes the hash and gives VERDICT_REQUIRED; no additions means one proposal; NO_CHANGE writes no mapping; ledger replay expects a `mapping` item on every import entry that writes the file; REVISION_LIMIT counts `mapping` as its own kind; terminal apply with no run still names the mapping item.

PROPOSAL_NOT_IN_RUN (ADR-0025; FEAT-002, FEAT-003, FEAT-005)
- `--subject proposal:<id16>` resolves only in the run named by --run. Unknown id, another run's proposal (named, hint: re-run the dry run with --run), or no --run: exit 2, nothing stored. Consequence written into FEAT-002: a resumed setup cannot reuse proposals or verdicts from the abandoned run.

ADR-0026 CODES, every former `UNKNOWN - verify` code cell replaced
- FEAT-001: BOOK_EXISTS (checked first), INIT_TARGET_NOT_EMPTY, NOT_A_BOOK, NOTHING_TO_ADOPT.
- FEAT-003: ROW_DUPLICATE (after identifier resolution, never summed), ROW_ACCOUNT_MISMATCH, CURRENCY_MISMATCH on rows.
- FEAT-004: CURRENCY_MISMATCH on `prices set` with or without --correct; POSITIONS_HEAD_NONE; POLICY_HEAD_NONE (Architect default); both listed when both are missing.
- FEAT-005: PACK_UNDEFINED (unknown role: empty list); head codes for builders that need computed state; `run start` with no heads not refused.
- FEAT-006: ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED; head codes on `render`.

BA/PM ANSWERS FOLDED IN (context gf-plan3, Behavior wording only)
- SA-Q30: the Bookkeeper prices step (setup after the last apply, update optional), transcribe only, coverage quoted (FEAT-002 step 9, FEAT-003 step 7, FEAT-004 actors).
- SA-Q31: exports in .capdesk/scratch/inputs/ or outside the book; Bookkeeper tells the owner the copy may be moved (FEAT-001, FEAT-002).
- SA-Q36: "configured book" = policy head, strategy.md, digest, profile and at least one position version; setup resumes; stored items not re-approved; leftover accounts through update (FEAT-002).
- Inbox: two sources, open unknowns and unvalued holdings, refs per CAP-046 (FEAT-006).
- Kept defaults: CASH_NEGATIVE as a warning, trade batches not advancing accounts[].as_of, coverage by rows (FEAT-003, FEAT-004). Opening balances in chat and cross-currency settlement out of CAP-020 scope (FEAT-003).

New open edges found while mapping are labelled SA-Q39 to SA-Q43 in the FEAT text and in this folder's open-question note.

No board move: no ticket sits in In Analysis for this subtask.
