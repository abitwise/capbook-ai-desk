---
id: 20261127T231153Z-architect-design-decision-ce138c3b
kind: decision
by: architect-design
at: 2026-11-27T23:11:53.589Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0020
  - ADR-0026
  - ADR-0011
  - ADR-0024
  - ADR-0021
  - CAP-006
  - CAP-007
  - CAP-008
  - CAP-009
  - CAP-021
  - CAP-024
  - CAP-033
  - CAP-042
  - FEAT-001
  - FEAT-006
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md
supersedes: 
seal: sha256:c42a1bdd929e4612586e2fcffb2dcf78f4f88ccd8130d572baa096fc85c1b5cd
---

gf-arch10 (Architect/Design): answers to System Analyst SA-Q44 and SA-Q46 (context gf-analysis5, note 20261127T230452Z-system-analyst-observation-cdd7c710). ADR edits are marked "(gf-arch10)", history kept. Nothing committed.

1. SA-Q44, WHERE THE CONFIG CHECK SITS -> ADR-0026 new section "Where the config check sits" (full order, reasons, case table). Pointers added to ADR-0020 (rule 1 and rule 3), ADR-0011 and ADR-0024. No new code.
- Write order: usage checks, NOT_A_BOOK, PROFILE_DENIED, BOOK_LOCKED (exit 1), OUT_OF_BAND_PENDING, then CONFIG check (CONFIG_INVALID or the field's own code DISPATCH_SETTING_INVALID / APPROVAL_MODE_UNSUPPORTED), then the other step 3 codes (APPROVAL_REQUIRED, RUN_FLAG_REQUIRED, VERDICT_REQUIRED, DISPATCH_REQUIRED, RUN_OPEN, ...).
- `ledger adopt` skips step 2a but keeps its CHAIN_BROKEN refusal at that place, before the config check. `adapter generate` runs the config check at the same place.
- Read order: usage checks, NOT_A_BOOK, scan (findings go to warnings[] as OUT_OF_BAND_PENDING), then CONFIG check (refuses, exit 2, keeping the scan warnings), then the read's own checks.
- `doctor` never refuses: a config fault is a finding (ADR-0020 rule 1, unchanged).
- A missing or unparseable config file is CONFIG_INVALID with `file` and no `field`.
Why: nothing before step 3 reads the config (the profile check reads the run's pinned profile, the scan reads the ledger). The first readers are the approval check (approval_mode), run start (dispatch) and the commit (git.autocommit). In M0 an invalid config comes only from an unadopted hand edit or a file written by a newer capdesk. A hand edit is always a blocking finding, so writes report it at step 2a with the remedy, valid or not. This keeps ADR-0020 rule 3 and CAP-042 criterion 2 as written. Reads refuse because the book's settings are unknown, and ADR-0020 rule 1 already says so.
Cases (all exit 2 unless stated):
- (a) `run start` after an invalid hand edit: OUT_OF_BAND_PENDING, FILE_MODIFIED naming .capdesk/config.yaml. With no pending finding (a newer-version file): CONFIG_INVALID at the head of step 3.
- (b) `compute` with the same edit: refused, CONFIG_INVALID (or the field code) in errors[], OUT_OF_BAND_PENDING in warnings[], no figures.
- (c) `--profile readonly` with a write it denies, config invalid: PROFILE_DENIED.
- (d) `ledger adopt strategy.md` while the config is invalid: CONFIG_INVALID (or the field code), nothing adopted, the strategy.md edit stays pending. `ledger adopt .capdesk/config.yaml` with an invalid edit: the field code, reported once, the edit stays pending. Way out: revert the config with git, or correct the edit to a valid value. Then `ledger adopt strategy.md .capdesk/config.yaml` (all-or-nothing, one approval) exits 0. An invalid edit is never adoptable, so adopting the config is the way out only after it has been corrected.
- doctor: a CONFIG_INVALID (or field-code) finding next to FILE_MODIFIED.
Kit rule (Desk Lead): on OUT_OF_BAND_PENDING naming .capdesk/config.yaml, run `capdesk doctor` before asking the owner to adopt.
Rejected: the config check before PROFILE_DENIED (two rules for hand edits; reverses ADR-0020 rule 3 and CAP-042), reads warning on a config fault, validating the pending config edit inside the step 2a refusal.

2. SA-Q46, MISSING REQUIRED FLAG -> ADR-0007: new usage code FLAG_MISSING, exit 2, `field` = the flag name without dashes, one error per missing flag. CAP-006 MUST seed it.
- It is a usage check from argv alone (step 1 of the order), before NOT_A_BOOK.
- Examples: `prices set` without --date or --currency; `positions import` without --account; `context` or `run start` without --workflow; `adapter generate` without --harness; `artifact submit` without --kind or --role, and without --run on the apply. The dry run accepts --run but does not require it (ADR-0021 decision 2).
- Boundaries: a flag present with no value or an empty value stays FLAG_VALUE_INVALID. A requirement that depends on book state or the gate keeps its *_REQUIRED code, checked later: RUN_FLAG_REQUIRED (an optional --run with a run open), DISPATCH_REQUIRED (config `auto`), APPROVAL_REQUIRED. Rule of thumb: *_MISSING codes come from argv, *_REQUIRED codes depend on the book.
- A requirement that depends only on other flags (--run on the artifact submit apply) is still FLAG_MISSING, checked before the book is opened. The owning command ticket states the condition.
Rejected: extending ARGUMENT_MISSING (every ARGUMENT_* code means a positional, and `field` would be ambiguous); FLAG_REQUIRED (it collides in meaning with RUN_FLAG_REQUIRED for "no --run"); per-command codes.

CAP-006 PLAN IMPACT (Tech Lead note 20261127T224415Z-tech-lead-decision-ab17d85e). SA-Q44 changes nothing in CAP-006, which opens no book. SA-Q46 changes:
- T1: seed FLAG_MISSING {kind: error, exit: 2} with the usage codes. The seed becomes 33 codes (9 + 11 + 13), and the registry test's name list includes it.
- T4: CommandSpec gains `requiredFlags: readonly string[]` (flag names without dashes, default empty) for unconditional requirements. Conditional requirements are added by the owning command ticket, still before the book is opened, with the same code. CAP-006 builds no hook for them.
- T5 step 3: after the strict parse and the positional arity check, each absent requiredFlags entry gives FLAG_MISSING with `field`, in the declared order. New in-process tests with a probe command that requires a flag: absent gives 2 FLAG_MISSING with that field; given with no value gives FLAG_VALUE_INVALID; present gives success.
- T7: a FLAG_MISSING row in the docs/commands.md Codes table.
F-scores and the level are unchanged (senior). The plan's open Architect items are closed.

FOR BA/PM (tickets; nothing edited here):
- CAP-006: the four plan points above, and the seed count of 33.
- CAP-033 criterion 5 ("no --run exits 2"): name FLAG_MISSING with field run, on the apply only.
- CAP-021: `prices set` without --date or --currency gives FLAG_MISSING. CAP-016/CAP-017 (`--account`), CAP-024 (`--workflow`), CAP-026 (`--workflow`) and the adapter ticket (`--harness`) likewise, where they test it.
- CAP-007: config tests per the ADR-0026 table (read refused with the warning kept; missing or unparseable file is CONFIG_INVALID with no field). CAP-009: adopt refused while the config is invalid; corrected config adopted with strategy.md. CAP-024: `run start` gives OUT_OF_BAND_PENDING on an invalid edit (CAP-042 criterion 2 already says so). CAP-008: unchanged.
FOR THE SYSTEM ANALYST:
- FEAT-001: replace the SA-Q44 open sentence with the config place in the order, and add the case rows (ADR-0026 table). Mark SA-Q44 resolved.
- FEAT-006 (and FEAT-004 if it shows the gap): the "submit without --run" row gets FLAG_MISSING, field run. Mark SA-Q46 resolved.
