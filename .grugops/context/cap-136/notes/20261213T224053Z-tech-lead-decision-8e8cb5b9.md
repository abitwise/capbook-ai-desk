---
id: 20261213T224053Z-tech-lead-decision-8e8cb5b9
kind: decision
by: tech-lead
at: 2026-12-13T22:40:53.848Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - CAP-024
  - CAP-039
  - R-136-2
  - 20261213T223040Z-orchestrator-decision-d6b5bc86
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - 20261213T222830Z-orchestrator-observation-de47744d
  - ready-tl-triage
supersedes: 
seal: sha256:384cc7707c46eeff26f0d64f7b3bd509465a6d865f02a54147ad126f133dc765
---

# Tech Lead plan: CAP-136 NFR-13 layout-name unit test (ADR-0016 rule 2) (task ready-tl-triage)

Plan made at local main 13df09c3 (src and test identical to batch 46's 633230d0, which holds CAP-024's `runs/` names and CAP-039's adapter generator). Read only: the ticket, `src/core/book/init.ts`, `src/core/book/paths.ts`, `src/core/book/writer.ts:262`, `src/core/run/manifest.ts`, `src/core/prices/file.ts`, `src/core/adapters/claude-code.ts`. `kit/workflows/` does not exist at the base. Nothing was run. Under owner delegation 4e367a7d and routing d6b5bc86.

## Level
**junior**, adapter `grugops-software-engineer-junior`. Sum 1. Size S holds.

## Scores
- **F1 = 0.** 2 files: new `test/core/book/layout-names.test.ts`, `memory-bank/plans/nfr/NFR-13.md`.
- **F2 = 0.** Exact files, the name sources and the cases are named below.
- **F3 = 0.** No tag: a new test and two NFR lines; no product code.
- **F4 = 0.** Same shape as the temp-book tests that call `initBook` (`test/core/book/init.test.ts`) and the generator tests (`test/core/adapters/claude-code.test.ts`).
- **F5 = 1.** New tests in one layer.
- **F6 = 0.** No caller changes.
- Rule fired: 4 (sum 0-3 with F2 = 0 and F3 = 0 gives junior).

## CAP-060 trigger check
No match.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-136` from local main; Node 26.13.0 or later.

**T1 The search (criterion 1).** `git grep -n` under `test/` at the base for: `ADR-0016`, `NFR-13`, `rule 2`, `toLowerCase`, `case-insensitive`, `[<>:\"|?*]`, `Windows`. List every hit in the engineer note and say covered or not covered with the reason. BA/PM found none on 2026-12-13; if one covers it, stop after T4.

**T2 `test/core/book/layout-names.test.ts`.** The name set comes from three sources; the note lists each name and its source:
- **From behaviour (criterion 4 holds by a `src` mutation):** run `initBook` into a temp directory and walk the tree, `.git/` left out. That yields `.capdesk/` and its files, `.gitattributes`, `.gitignore`, `instruments.yaml`, `unknowns.yaml` and the `EMPTY_DIRS` folders, including `imports/mappings/`, `reports/`, `runs/`, `.capdesk/scratch/`.
- **From exported `src` values:** `LOCK_FILE`, `BREAK_FILE` (`paths.ts`); `pricesFile("2026-01-02")` (`prices/file.ts`); `manifestFile("0001-<w>")` for each `w` of `WORKFLOWS` (`run/manifest.ts`; the run directory too); the keys of `generateClaudeCode(<the repository's kit files>)` (`adapters/claude-code.ts`), and the `.capdesk/kit/` names if the generator returns them.
- **A listed copy (the note names the `src` line to keep in step):** `strategy.md` (ADR-0006 only), `policy.yaml` (`policy/commands.ts:241`), `positions/0001-<16 hex>.yaml` and `policy/0001-<16 hex>.yaml` (`VERSION_NAME`, `versions.ts:50`), `imports/<16 hex>.csv` (`positions/import.ts:499`), and the writer's temp name `.<basename>.<pid>.capdesk-tmp` for each file basename in the set with a digits-only pid sample (`writer.ts:262`).
- Free segments and their bounds (Scope 4): `<NNNN>` digits, `<id16>` lower hex, `<YYYY-MM-DD>` digits and `-`, `<workflow>` the `WORKFLOWS` enum, `<role>` ADR-0028's name regex, `<pid>` digits, `<basename>` a name in the set. The skill folder `capdesk-<workflow>` yields no name at the base (no `kit/workflows/`), so it is not in the set (R-136-2 stays open for CAP-036 to CAP-038).
- G/W/T (criterion 2): Given every name segment in the set, when the test runs, then each holds none of `< > : " / \ | ? *` and no code point U+0000 to U+001F **or U+007F** (Tech Lead call: DEL is a control character; including it costs nothing). Failures list the bad names (`expect(bad).toEqual([])`).
- G/W/T (criterion 3): Given the set grouped by parent directory, then each group's size equals the size of its lower-cased set; failures list the twins.

**T3 Criterion 4 mutations** in a throwaway worktree (never `git stash`, never committed): (a) change `"runs"` in `EMPTY_DIRS` (`init.ts`) to `"ru:ns"`; (b) add `"Policy"` beside `"policy"` in `EMPTY_DIRS`. The test fails each time and names the bad name; the test file is not edited. Record both outputs.

**T4 `memory-bank/plans/nfr/NFR-13.md`.** Verified by names the test file. Evidence drops exactly the two phrases Scope 5 names and cites the test. The status word stays `partial`; the WSL and Windows-mounted-drive text is unchanged; the file stays under 8 KiB.

## E-lines
**0.** No existing test changes.

## Local runs (case A)
- **Suite-lock runs: 2 at the candidate** (gate form, then `npm test -- --maxWorkers=1`). Criterion 6: totals equal 340 files + 1 and 9084 tests + the new cases.
- **0 at the base:** base counts from the batch 46 gate (note de47744d); the Orchestrator confirms the reuse.
- The T3 mutation runs are single-file light runs, no lock, under `taskset -c 0`.

## Overlap with in-flight branches
None. CAP-086 adds no layout name (`prices/<date>.yaml` already exists). CAP-023 and CAP-128 add none. CAP-024 and CAP-039 are on main, so Scope 6's merge-order rule is met by including their names now. A later ticket that adds a name (CAP-041, CAP-036 to CAP-038) adds it to this test.

## Dropped
- Exporting `EMPTY_DIRS`, `VERSION_NAME` or the temp-name builder from `src` (no `src` change; the listed copy is documented).
- Names for later milestones (`dossiers/`, `journal/`).
- A Windows CI job.

## Floor
- Both halves of rule 2 are asserted over every name the base's `src` creates.
- A failing name is printed by name.
- No `src` change; a breaking name goes to the Architect, not into this ticket.
