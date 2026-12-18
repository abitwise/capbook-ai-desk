---
id: 20261218T133947Z-qe-e2e-observation-bc064c8b
kind: observation
by: qe-e2e
at: 2026-12-18T13:39:47.563Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - EPIC-001
  - FEAT-005
  - ADR-0032
  - ADR-0010
  - ADR-0026
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
  - E-166-1
  - E-166-2
  - S166-1
  - S166-2
  - S166-4
  - 8adb701f
  - 31f03124
  - 672ce962
  - a3261827
  - 20261218T133942Z-qe-e2e-decision-fd54a63b
  - 20261218T130750Z-software-engineer-senior-decision-f9917208
supersedes: 
seal: sha256:5f579a0c142210e11fd555d117ef5f66552ec6df1387a0fa6adf9b0fcec2b757
---

QE/E2E on CAP-166: **PASS_WITH_GAPS.**
- Tested at candidate 8adb701f, and again at the fix head 31f03124, which is merged into grugops/qe-CAP-166 as 93d898ba.
- QE branch head: 672ce962.
- Criteria 1 to 9 are met. Criterion 10 is met in substance; see gap 1.
- No product defect is open.
- Rulings: E-166-1 approved, and E-166-2 approved and applied (a3261827). Both are in the decision note of this context.

## Criteria (at the merged head)
- **1 and 2.** Met, from the engineer's cases plus QE's. Every fault in the list gives exactly the guard: exit 1, no pack, no `stack:`, the book byte-identical. This holds with and without `--run`, and through `show`.
- **3.** Met.
  - On review NIT 4 (f9917208), QE reads criterion 3 as the reviewer does. The engineer's golden-minus-lines bodies equal `bodyOf` and `unknownsBody` output, because render-golden pins `render` to those files.
  - QE also closes the point directly. `cap166-blocks-qe` takes all 7 bodies from `render` itself, on the example book and on a hostile book whose names start with `#`, `-`, `1.`, `>` or a section marker, or hold LF and U+202E. All 14 are accepted, with bytes unchanged.
- **4 to 6.** Met.
  - QE added the following:
    - the workflow check needs no run on disk (`0001-setup`, `0001-update`, `10000-setup`);
    - malformed ids reach `RUN_NOT_FOUND` alone;
    - `--run ""` gives the pre-existing usage fault, `field: run`.
  - On the as-of check, QE added:
    - `AS_OF_MISMATCH` wins over `PACK_UNDEFINED` and over a section fault, and the builder is never called;
    - an explicit later as-of is refused;
    - a malformed as-of gives `AS_OF_INVALID`;
    - an id with no manifest gives `RUN_NOT_FOUND`;
    - after two mismatches, the right call stores exactly 1 pack, 1 `roles` entry and 1 ledger entry, with `as_of` and `workflow` equal to the run's.
- **7.** Met (E-166-1, plus the engineer's registry and docs-row test).
- **8.** Met. `cap166-privacy` passes, and `privacy.test.ts` and `cap026-privacy-packs.test.ts` pass unedited.
- **9.** Met. grugops/planning 4824ee78 adds a pointer at ADR-0010 line 15 and the ADR-0026 code-table row at line 145. Both are added lines only (diff has no `-` line), and both point to ADR-0032 decision 7 for `AS_OF_MISMATCH`.
- **10.** Lint (`eslint . --ignore-pattern .claude/`) exit 0, typecheck exit 0 and build exit 0, all at 672ce962. Existing test files changed since 0bf5db89: only `codes.test.ts` (E-166-1) and `cap026-engine-qe.test.ts` (E-166-2). See gap 1. The T1 gate is the Orchestrator's.

## Fix head 31f03124 (S166-1, S166-2, S166-4), covered
- **S166-1.** QE checked the 4 layers, plus a refused upper-case or empty layer, a layer holding `-->`, and ids that are upper-case, start with a digit or `-`, hold a space or LF, or are 49 characters long. Each is refused in a required section and in an omitted one; an id of 48 characters is accepted. A bad marker is refused before any part renders.
- **S166-2.** QE checked n = 3, 4, 7 and 40. One backtick fewer than n does not close. n, n+1, and 3 spaces with a trailing space and tab do close, and the line rule resumes after the close. A tab or 3 spaces plus a tab before the backticks does not close, and neither does an NBSP after them.
- **S166-4.** A lone high or low surrogate, a reversed pair, a high surrogate at the end, and a lone surrogate inside a fence are all refused. A whole pair is accepted, bytes unchanged.

## Runs (one core, `taskset -c 0`, `--maxWorkers=1`; no heavy file, no full suite)
- At 672ce962:
  - 22 files, 693 of 693 passed, 0 skipped;
  - the files: `test/core/context` (5), cap026-context-run, cap026-context, cap026-qe, cap026-show, cap166-pack-guards, cap166-guards-qe, cap166-blocks-qe, cap026-immutable-packs, render-golden (after `npm run build`), run, main, `test/docs` (3), codes, escape-source and contract-qe.
- E-166-2 check: 6 planted faults × 3 set-ups, on the one hostile-subject test. The fault list and results are in the decision note.

## Mutation (planted in src, restored from the file each time; src clean after)
- **Pass 1, at 8adb701f: 60 mutants.**
  - The engineer's 2 files miss 36, and the QE files miss 5. 4 survive both: fence open without `$`, fence open with `~`, a run id with 5 digits in the workflow check, and "last line skipped".
  - "Last line skipped" is **equivalent**: `sectionText` always ends the body with LF, so the skipped tail is always empty.
  - The 8 fence-close RegExp mutants of pass 1 are superseded by `closesFence`.
- **Pass 2, after the merge: 19 mutants.**
  - They are the 4 surviving mutants of pass 1, the `closesFence` scan (9), `isWellFormed`, the id and layer check (4), and moving the marker check after the render.
  - The engineer's files miss 4: fence open without `$`, fence open with `~`, the 5-digit id, and a case-insensitive layer.
  - **The QE files kill all 19.**
- Review LOW 1 (f9917208) is closed. Mutants `[.)]` to `\.`, `(?:\s|$)` to `\s`, `\d{1,9}` to `\d+` and to `\d` all survive the engineer's tests and are killed by `cap166-section-qe`. QE added the suggested cases: `1)`, a bare `1.`, `123456789. x`, a tab-led line, `- \tx`, lines led by U+0001 and U+007F, and an accepted `1234567890. x`.
- The QE tests also kill these, which the engineer's tests miss:
  - every C0 bound (U+0000, tab at U+0009, U+0008, U+000B, U+001F);
  - the escape-set `a-1`, `b+1`, last-only and BMP-only mutants;
  - the 6 line-class range mutants;
  - the heading `'` and `:` mutants;
  - "after close, stop checking";
  - `| ` versus `|`;
  - moving the as-of check after `build()`.

## Gaps
1. **LOW, bookkeeping.** Criterion 10 says "E-166-1 is the only edit to an existing test line". E-166-2 is a second one. QE approved it under 2e23f8ee, and no assertion is weakened. The batch pull request must list E-166-2, and BA/PM or the Orchestrator should add it to the ticket. This is not a requirement change.
2. **Not run by QE:** the T1 gate, the full suite, heavy files, coverage, hosted macOS and NFR-15 timings. These belong to the Orchestrator, Security and the engineer. The engineer recorded line-heavy timings at or slightly over Security's band; Security re-checks them.
3. **S166-3 is an owner item, not tested as a defect.** The line rule accepts a line led by NBSP or U+3000, and QE pins that this is accepted as the ADR text says.
4. **Out of scope:** builder hostile-value tests (CAP-027 to CAP-029). The check cannot see a missed escape inside a line (decision 6).

## Board
The Orchestrator owns the T1 gate. Ready for UAT can follow it, as the Orchestrator decides. QE does not land the branch: the delivery step needs the T1 gate first.

## Tests added (an artifact-ref waits for the T1 gate-run id)
QE tests for CAP-166 on grugops/qe-CAP-166 (worktree /tmp/capdesk-cap166-qe). Head 672ce962. The branch merges the engineer's fix head 31f03124 (93d898ba) onto 8adb701f.
- a3261827: E-166-2 in `test/core/context/cap026-engine-qe.test.ts`. A local builder writes `- Subject: ${mdInline(s)}`; `subjectBuilder` and every assertion are unchanged.
- 672ce962: three new files.
  - `test/core/context/cap166-section-qe.test.ts`. The line rule character by character: all 32 ASCII punctuation characters, bare and after `- `, plus the white-space leads. The ordered-list marker on both sides (review f9917208 LOW 1). Every escape-set bound and its neighbours, and the C0 ends. Fence open and close forms, and the close count (S166-2). Well-formed text (S166-4). The marker's id and layer (S166-1). Heading edges. Faults on a later line, part and section.
  - `test/cli/cap166-guards-qe.test.ts`. Decision 7 order and edges through `run()`. The workflow check is argv only. The as-of check wins over every build fault and calls no builder. A refusal leaves no trace.
  - `test/cli/cap166-blocks-qe.test.ts`. The 7 CAP-030 bodies from `render`, on the example book and a hostile book, are accepted with bytes unchanged (criterion 3).
- At 672ce962 the three new files and the E-166-2 file pass with the CAP-166 set: 8 files, 399 of 399. The wider set: 22 files, 693 of 693.
