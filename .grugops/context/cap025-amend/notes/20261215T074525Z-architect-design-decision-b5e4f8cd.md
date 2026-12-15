---
id: 20261215T074525Z-architect-design-decision-b5e4f8cd
kind: decision
by: architect-design
at: 2026-12-15T07:45:25.113Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - D-25-7
  - ADR-0030
  - ADR-0007
  - NFR-10
  - NFR-14
  - 3d59074b
  - 833b21f7
  - fa2b8330
  - a73bc477
  - memory-bank/plans/tickets/CAP-025.md
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:7c5dd6d5bb927a4faa4eebe0c1ab2791040f59bd4b1dbb4e835b53a65d319020
---

# Architect: owner-signed D-25-7 option A applied to ADR-0030 decision 14 and CAP-025 criterion 18. Tech Lead sum 9 holds.

Task cap025-amend (routing note 20261215T075200Z-orchestrator-decision-3d59074b; the owner's words, verbatim: "D-25-7 - sing option A - Olger", where "sing" means "sign"). The amendment text is from note 20261214T225300Z-architect-design-decision-833b21f7. Applied at base 62709f7c and committed as a73bc477 on grugops/planning. No test was run because these are doc edits only.

## Files changed
- memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
  - Status: one amendment paragraph added after the last Status paragraph.
  - Decision 14: the paragraph and list are replaced. Condition 2 ("empty") is gone, and the old condition 3 is now condition 2.
  - Decision 14 "Why a usage check": one sentence added.
  - Alternatives: one line added, (cap025-arch, D-25-7), the per-command exemption, rejected.
- memory-bank/plans/tickets/CAP-025.md
  - Scope, Architect answers: the D-25-4 bullet is replaced.
  - Criterion 18 is replaced as a whole.
  - Board notes: one log line added. The column, the front matter and board.md are not touched.

## Deviations from the 833b21f7 verbatim text
The OLD text of both files matched the current files exactly, so no change was needed for drift since 833b21f7. The deviations are only the marks this task asked for:
1. ADR-0030 Status paragraph. The draft's opening was "Amended 2026-12-14 (Architect/Design, subtask cap025-arch, context `cap025-arch`; signed by the owner <date>, note <id>)". It now reads "Amended 2026-12-15, owner-signed (Architect/Design; drafted 2026-12-14 in subtask cap025-arch, context `cap025-arch`, note 833b21f7 (full id); applied in subtask cap025-amend, context `cap025-amend`; signed by the owner 2026-12-15, verbatim "D-25-7 - sing option A - Olger", read as sign, note 3d59074b (full id))". The placeholders are filled and the date is the signing date. The rest of the paragraph is verbatim.
2. ADR-0030 Alternatives line. It is placed at the end of the Alternatives list, after the (cap025-026-arch, D-26-1) lines. The draft only said "append". The text is verbatim.
3. CAP-025 criterion 18 and the D-25-4 scope bullet. Each is verbatim, plus one trailing mark: "(cap025-amend: owner-signed amendment 2026-12-15, D-25-7 option A, note 20261215T075200Z-orchestrator-decision-3d59074b; text from note 833b21f7.)".
4. Decision 14 and the "Why a usage check" sentence are verbatim. Their owner-signed mark is the Status paragraph plus the draft's "(cap025-arch)" markers. No inline date was added.

## Contradiction check: none found, nothing else edited
- ADR-0030 is consistent with option A in these places:
  - Decision 13 "run abandon's order": step 1 is the decision 14 check, argv only. The stage 2 empty-value rule is part of that same step 1.
  - Decision 15 "Why INTERNAL_ERROR": `--reason` has step 1 checks.
  - The Consequences line on the decision 14 criteria.
  - The Rollback text.
  - Status "Owner: none needed" belongs to the cap025-026-arch amendment and is history. This amendment is marked as owner-signed.
- ADR-0013 Status pointer ("1 to 4096 bytes of well-formed text, else `FLAG_VALUE_INVALID`"): still true.
- ADR-0026 pointer: does not cover `--reason`.
- ADR-0007 gf-arch10 and docs/commands.md Usage checks step 2: unchanged. Option A relies on them.
- docs/commands.md has no `run abandon` section yet. T6 writes it to the amended decision 14.
- CAP-025 is consistent with option A in these places:
  - Scope bullet `run abandon <id> [--reason]`.
  - Criteria 3, 9, 14, 16 and 17 (`--reason "again"`), and criterion 19 (4096 x U+007F).
  - The test note on criterion 18: the lone surrogate goes through run(). Still true.
  - The NFR line: criterion 18 is under NFR-10 and NFR-14. Still true, because the stage 2 message is fixed text and rawName is the defined option name.
  - The Readiness D-25-4 question. It is history.
- Not edited, because it is planning or status text and does not contradict A:
  - The ticket's "Tech Lead plan" section still says "Not dispatchable yet: F2 = 2 on D-25-7" and describes option A as "recommended". That is now stale status, and it is the Tech Lead's and Orchestrator's to update. The Orchestrator's log line of 2026-12-15 already records the ruling.
  - Sealed note fa2b8330 T4 says "The empty case waits on D-25-7". Under A, T4's checkFlags guards with `given()` and adds no empty-case branch, as every other checkFlags does.

## Tech Lead sum 9: holds
- F2 goes from 2 to 0, because D-25-7 is answered and every file, change and G/W/T is named.
- F1 2, F3 2, F4 1, F5 2 and F6 2 are unchanged. Option A adds no file and no src/cli/main.ts or CommandSpec change.
- Sum 9, senior (grugops-software-engineer-senior). Not SPLIT_REQUIRED.
- No new E-line. A grep at 62709f7c finds `needs a non-empty value` only at src/cli/main.ts:309, and no test pins it. The only test change is criterion 18's empty clause in the new test/cli/cap025-run.test.ts: the message `--reason needs a non-empty value`, no hint, checked for both `--reason ""` and `--reason=`.
- Nothing is left open for the owner.
