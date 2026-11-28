---
id: 20261128T001003Z-system-analyst-observation-997868c7
kind: observation
by: system-analyst
at: 2026-11-28T00:10:03.317Z
verified_by: 
confidence: medium
refs:
  - EPIC-001
  - FEAT-003
  - FEAT-006
  - FEAT-008
  - FEAT-001
  - ADR-0005
  - ADR-0013
  - ADR-0018
  - ADR-0023
  - ADR-0026
  - CAP-020
  - CAP-033
  - CAP-048
  - CAP-022
supersedes: 20261127T234343Z-system-analyst-observation-4be27ac0
seal: sha256:ee2860dbf096395ebb42da1102ea896dce8accf5e95c776564a8b4a33705eee5
---

Open questions after gf-analysis7. This replaces the open list in gf-analysis6 note 20261127T234343Z-system-analyst-observation-4be27ac0. Nothing here is guessed.

RESOLVED, each folded into the FEAT `## Behavior` text:
- SA-Q47, adapter target refusal. ADR-0005 rule 2 (gf-arch13): the ADR-0026 order with no exemption; non-book -> NOT_A_BOOK; missing or invalid config -> CONFIG_INVALID; ADAPTER_TARGET_REFUSED only when the target or an ancestor holds both .grugops/ and .git, checked right after the config check. Folded into FEAT-008 (outcome rows) and FEAT-001 (step 3).
- SA-Q48, stop or accumulate. ADR-0026 "One failing check stops the command" (gf-arch13): stop at the first failing check, which lists all its own faults; six step 3 groups in order; the import's row check is one check in three stages. Folded into FEAT-001, FEAT-002, FEAT-003, FEAT-005 and FEAT-006, with cases (a) CAP-025 criterion 8, (b) CAP-048 criterion 13, (c) CAP-051 criterion 9, as BA/PM placed them in gf-plan7.
- Follow-ups closed: CAP-017 and CAP-020 now state FLAG_MISSING for an apply without --expect-head (gf-plan7); ADR-0026 "What these do not change" tidy done by the Architect.

STILL OPEN
- SA-Q45 (owner). Is the cash sleeve flagged on drift? Unchanged; isolated to the marked line in CAP-022 criterion 8.
- Not a question, carried: BA/PM follow-up for CAP-038 and CAP-034 (gate-2 breach-not-a-FAIL rule at the update gate), from gf-analysis6. Not re-checked here.

NEW
- SA-Q49 (Architect, then BA/PM for a CAP-020 criterion; medium, test-visible). The trade batch's own checks inside step 3 group 5 are not staged. ADR-0018 decision 4 says the whole batch is validated and every failing entry is listed; ADR-0026 gf-arch13 says group 5's checks are named by the command's ticket and ADR, and the import's row check is staged, but ADR-0018 names no stages. Undefined, with test-visible outcomes:
  (a) a batch with a figure fault on entry 0 (DECIMAL_INVALID or VALUE_INVALID) and a head fault on entry 1 (INSTRUMENT_UNKNOWN, ACCOUNT_UNKNOWN, CURRENCY_MISMATCH, AS_OF_BEFORE_HEAD): both listed, or the figure stage first and then stop;
  (b) whether an entry with a figure fault also gets head checks;
  (c) how the file-order holdings treat a failed earlier entry: entry 0 a buy of X with price "0", entry 1 a sell of X; does entry 1 get POSITION_NOT_HELD / QUANTITY_EXCEEDS_HELD;
  (d) the codes for an unknown key, an unknown `action`, a missing required key, a `currency` that is not ISO 4217, and an unparseable batch file (ADR-0018 says "refused" with no code; ADR-0026 VALUE_MISSING / VALUE_INVALID are generic and may fit, but nothing says so for the batch).
  Options: mirror the import's rows stage (each entry carried to its first failing step; head checks and the holdings simulation only over entries that passed the figure step), or two stages (schema and figures, then stop; head checks only for a schema-clean batch). Recorded in FEAT-003.
- SA-Q50 (Architect, low; then BA/PM for CAP-033 and CAP-048). Inside `artifact submit`'s group 5, the check boundaries are not stated:
  (a) are verify's reasons, ARTIFACT_DUPLICATE and SUPERSEDES_REQUIRED one check (all listed together) or separate checks, and in which order (ADR-0023 says ARTIFACT_DUPLICATE runs first of its two, "next to SUPERSEDES_INVALID and REVISION_LIMIT")? Example: a duplicate submission whose block is also BLOCK_STALE.
  (b) ADR-0026 group 6 names REVISION_LIMIT "checked once, when a dry run with --run is about to record its proposal". The ADR-0013 chain bound (a fourth submission in a chain) is verify step 4 at submit, which reads as group 5, before VERDICT_REQUIRED. A fourth gated submission whose bytes have no PASS: REVISION_LIMIT (group 5 reading) or VERDICT_REQUIRED (if the chain bound is group 6)? Recorded in FEAT-006.

OBSERVED, not a question: an unquoted decimal comma in a comma-separated import splits the cell, so it gets CSV_MALFORMED (field count, expected and found counts), not the DECIMAL_INVALID decimal-comma message, which only a quoted figure reaches. Derived from RFC 4180 and the ADR-0026 table; recorded in FEAT-003 as derived. If the Architect wants the decimal-comma hint on that path, it is an ADR-0026 wording choice for the CSV_MALFORMED message.
