---
id: 20261127T234338Z-system-analyst-observation-9b1a3bfe
kind: observation
by: system-analyst
at: 2026-11-27T23:43:38.804Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - EPIC-001
  - EPIC-002
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0013
  - ADR-0014
  - ADR-0018
  - ADR-0020
  - ADR-0021
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0027
  - CAP-014
  - CAP-017
  - CAP-020
  - CAP-021
  - CAP-024
  - CAP-026
  - CAP-028
  - CAP-033
  - CAP-037
  - CAP-038
  - CAP-041
  - CAP-042
  - CAP-043
  - CAP-048
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/features/FEAT-004.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-006.md
  - memory-bank/plans/features/FEAT-007.md
  - memory-bank/plans/features/FEAT-008.md
supersedes: 
seal: sha256:e7412bf40d7eedc8dea21399cbb4e81a39b103a6544bf4aee994d98ccdd7a58f
---

M0 behavior map, gf-analysis6 (System Analyst): the gf-arch10 and gf-arch12 answers and the gf-plan4 / gf-plan5 BA/PM decisions are folded into the `## Behavior` sections of FEAT-001 to FEAT-008. Only `## Behavior` was edited. Each section's header line names gf-analysis6. Scope, acceptance, open items, tickets, ADRs, the board and src/ are untouched. Nothing committed. The rows point to the ADRs and do not restate them.

FEAT-001 (ADR-0026 "Where the config check sits", ADR-0020 rules 1 and 3, ADR-0011, ADR-0024, all gf-arch10; ADR-0007 gf-arch10)
- Refusal order: step 1 lists FLAG_MISSING. Step 3 (writes) now opens with the config check (CONFIG_INVALID or DISPATCH_SETTING_INVALID / APPROVAL_MODE_UNSUPPORTED). The adopt step keeps CHAIN_BROKEN before the config check. adapter generate skips 2a and runs the config check at the same place. New step 4 (reads): the scan, then the config check, which refuses and keeps the warnings. doctor never refuses. The SA-Q44 open sentence is replaced and points to ADR-0026.
- The read paragraph now says reads still answer, unless the config is invalid. The adopt paragraph and the config.yaml adopt-class row say every adopt is refused while an invalid config is on disk. The way out is revert or correct, then adopt.
- The config-invalid row is split, and the ADR-0026 case rows are added: run start after an invalid hand edit gives OUT_OF_BAND_PENDING; compute is refused with the warning kept; readonly gives PROFILE_DENIED first; adopt strategy.md is refused; adopt of the invalid config gives the field code once; the corrected config is adopted with strategy.md, exit 0; a deleted or unparseable config gives CONFIG_INVALID with no field; the doctor finding; the Desk Lead kit rule (doctor before asking for an adopt). Also a FLAG_MISSING row (before NOT_A_BOOK).
- New open sentence: SA-Q48 (step-3 accumulation).

FEAT-006 (ADR-0007 gf-arch10, ADR-0021 rule 7 gf-arch12, ADR-0026 gf-arch12)
- The submit paragraph has the required flags: --kind and --role always, --run on the apply only, each FLAG_MISSING. The dry run does not require --run.
- The "submit without --run" row is now FLAG_MISSING with field run, from argv. It is split from the RUN_NOT_OPEN row. New rows: missing --kind or --role; a dry run without --run (no FLAG_MISSING, no proposal, ADR-0021 decision 2); a fourth strategy proposal gives REVISION_LIMIT, while digest and profile are still recorded (worked example 2); a byte-identical re-record at the limit is still a no-op.
- The proposal-bound sentence now says per revision scope, with the artifact scope taken from the front matter kind.
- Head codes: POLICY_HEAD_NONE first on render.

FEAT-005 (ADR-0021 rule 7, ADR-0025, ADR-0006, ADR-0013 gf-arch12; ADR-0026 gf-arch12; ADR-0007 and ADR-0026 gf-arch10)
- The SA-Q42 row is replaced with the per-scope rule, pointing to the ADR-0021 scope table. New rows: two accounts (example 1); an import dry run refused whole when either scope is at the limit, and the shared source (example 3, the kit choice left to BA/PM); proposals[] mapping entries carry `source`.
- Builder paragraph: both fixed lines, policy first, in place of only the head-dependent part; errors[] lists POLICY_HEAD_NONE first. The Desk Lead row is split into one head missing and both missing (CAP-028 golden). The Portfolio Analyst row gets the code order.
- The Compliance mapping diff reads the saved file named by proposals[].source.
- --workflow is required on `context` and `run start` (FLAG_MISSING). Config rows at run start (pending edit gives OUT_OF_BAND_PENDING; invalid with nothing pending gives CONFIG_INVALID before DISPATCH_REQUIRED and RUN_OPEN) and on a read `context`.

FEAT-004
- prices set: --date and --currency give FLAG_MISSING; an empty value gives FLAG_VALUE_INVALID. "Missing currency or date" is removed from the generic refusal list.
- BA/PM kept the POLICY_HEAD_NONE refusal and the cash-sleeve rule (gf-plan4). The "BA/PM may change" wording is removed.
- Both heads: POLICY_HEAD_NONE first.
- compute is refused on an invalid config, with the warning kept.
- The SA-Q45 row: still with the owner, now isolated to the marked line in CAP-022 criterion 8. The example book does not depend on it (gf-plan5).

FEAT-003
- The `positions close` row: deferred to M1 (EPIC-002), BA/PM gf-plan4 note 20261127T231311Z-ba-pm-decision-68e443b0. The next import replaces the account's rows; a sale is a full `sell`.
- Also fixed, because they were stale: the partial sell is no longer "BLOCKED on owner" (average cost, owner 3A, ADR-0018 decision 6 gf-arch8). Same-day batches are kept allowed (gf-plan4 decision 2, plus the Bookkeeper kit question). The SA-Q35 row is closed by owner 7A.
- --account is required (FLAG_MISSING). The mapping proposals[] entry carries source. REVISION_LIMIT per account and per source, with a row for example 3.
- Apply without --expect-head: by the ADR-0007 gf-arch10 rule this is FLAG_MISSING with field expect-head, but CAP-017 and CAP-020 do not state the condition yet (BA/PM follow-up).
- Update gate: BA/PM says the gate-2 breach rule is needed here too, but CAP-038 and CAP-034 do not carry it yet (BA/PM follow-up already in gf-plan5).

FEAT-002 (owner of setup gate 2 through CAP-037)
- Gate 2 evidence rule (BA/PM gf-plan5, confidence medium): Compliance judges a positions or mapping proposal against its source, not the policy. A drift or limit breach in recorded holdings is not a FAIL reason. The verdict may note it, and the status pack reports it.
- New rows: the example's equity-em breach passes setup-2 (CAP-037 criterion 1); a proposal failing a checklist item is a FAIL. Which concrete faults can still reach Compliance after the core's row checks is marked UNKNOWN - verify.
- REVISION_LIMIT per scope in step 5, the FAIL row, and a row for worked example 2. Step 8 per account and per source. SA-Q35 closed (7A). The preset is accepted (ADR-0027).

FEAT-007
- Rows that contradicted FEAT-002 and FEAT-006 are brought in line: routing by "configured" (SA-Q36), the prices step (SA-Q30), two inbox counts (gf-plan3).
- New rows: the example status pack shows exactly one breach, equity-em (CAP-014, CAP-043 criterion 2); spawn failure mid-run (gf-plan4 decision 4).

FEAT-008
- Spawn-failure row: replaced UNKNOWN - verify with the BA/PM rule (stop and ask; retry or abandon; never switch mid-run; a restart counts as a CAP-043 attempt).
- The dispatch hand-edit row has the config-check behaviour (doctor first, revert or correct, then adopt).
- New rows: adapter generate without --harness gives FLAG_MISSING; an unknown config key gives CONFIG_INVALID (CAP-041 criterion 5).
- The ADAPTER_TARGET_REFUSED row now carries SA-Q47.

No board move: no ticket sits in In Analysis for this subtask.
