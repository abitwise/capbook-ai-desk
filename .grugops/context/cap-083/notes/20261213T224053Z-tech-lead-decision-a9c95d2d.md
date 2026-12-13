---
id: 20261213T224053Z-tech-lead-decision-a9c95d2d
kind: decision
by: tech-lead
at: 2026-12-13T22:40:53.803Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - CAP-062
  - CAP-082
  - ADR-0006
  - NFR-10
  - R62-2
  - CAP-086
  - CAP-060
  - 20261213T223040Z-orchestrator-decision-d6b5bc86
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - 20261213T222830Z-orchestrator-observation-de47744d
  - ready-tl-triage
supersedes: 
seal: sha256:69aca4d6edaa41ab94793ca4c270c1c180ba68bdbd451589542d28fb625225b9
---

# Tech Lead plan: CAP-083 positions diff keeps the second reference's count problem (task ready-tl-triage)

Plan made at local main 13df09c3 (src and test identical to batch 46's 633230d0). Read only: the ticket, `src/core/positions/commands.ts` `diffRefs` (the shared `reported` set, lines 106-137), `src/core/book/versions.ts` `readCandidates` (the count problem, line 252-257) and `candidates` (the listing problem). Nothing was run. Under owner delegation 4e367a7d and routing d6b5bc86.

## Level
**mid**, adapter `grugops-software-engineer-mid`. Sum 3. Size XS holds.

## Scores
- **F1 = 1.** 3 files: `src/core/book/versions.ts`, `src/core/positions/commands.ts`, new `test/cli/cap083-diff-count.test.ts`.
- **F2 = 0.** Exact change and cases below.
- **F3 = 1.** Public interface: the `positions diff --json` error list grows by one entry in the two-stop case.
- **F4 = 0.** Same shape as the existing dedupe in `diffRefs`.
- **F5 = 1.** New tests in one layer (CLI), with 402 hand-placed files built in the test.
- **F6 = 0.** One caller (`diffRefs`); the new export has one caller.
- Rule fired: 4 (sum 0-3 with F3 = 1 gives mid).

## CAP-060 trigger check
No Profile member, no delete command, no unattended run. No match.

## How the count problem is told apart (Security's first way)
In `versions.ts`, the count message is built from a module constant `COUNT_PREFIX = "the directory holds "` (bytes unchanged), and an exported `isCountProblem(p)` returns true when `p.code === "FILE_MODIFIED"`, `p.file` has no `/` (it is the kind) and `p.message` starts with `COUNT_PREFIX`. The listing problem (`the directory cannot be listed`) does not match. In `diffRefs`'s read loop, a count problem is pushed and **never checks or enters `reported`**. So a later listing problem on `<b>` after `<a>`'s read stopped is still reported once (BA/PM's race note): the count problem never marks `positions` as reported.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-083` from local main; Node 26.13.0 or later.

**T1 `src/core/book/versions.ts`.** Add `COUNT_PREFIX`, build the count message from it, export `isCountProblem`. The message bytes do not change (`test/core/book/cap067-version-cap*.test.ts` pin them).

**T2 `src/core/positions/commands.ts` `diffRefs`.** In the read loop, before the `FILE_MODIFIED` dedupe: `if (isCountProblem(e)) { read.push(e); continue; }`. Update the comment above `reported`. The check loop does not change.

**T3 `test/cli/cap083-diff-count.test.ts`** (one temp book per file; V1 and V2 through the existing positions helper; broken files hand-placed with `writeFileSync`, named `<NNNN>-<id16>.yaml` with bytes whose SHA-256 does not start with the id16):
- G/W/T (criterion 1): Given X and Y each with 201 broken files, when `capdesk positions diff X Y --json`, then exit 2 and exactly 402 errors: 200 for X, X's count problem, 200 for Y, Y's count problem; both count problems have `file` `positions` and the message with `201`.
- G/W/T (criterion 2): 201 for X and 205 for Y give 402 errors, and Y's count problem says `205`.
- G/W/T (criterion 3): X and `sha256:<X + 48 hex>` give exit 2 and 202 errors: X's 200 once, then `<a>`'s and `<b>`'s count problems.
- Assert counts, order and the two count messages only; no snapshot of 402 entries.
- Seen red at the base first (401, 401, 201), in a throwaway worktree at the base (no `git stash`).

**T4 No regression (criterion 4), single-file light runs:** `test/cli/positions-diff.test.ts`, `test/cli/cap062-qe.test.ts`, `test/core/book/cap082-qe.test.ts`, `test/core/book/cap082-unlisted.test.ts`, `test/core/book/versions.test.ts`, `test/core/book/cap067-version-cap.test.ts`, `test/core/book/cap067-version-cap-qe.test.ts`, all unedited. Do not run `test/cli/positions-diff-heap.test.ts` alone (heavy; the gate covers it).

## E-lines
**0.** New test file only.

## Local runs (case A)
- **Suite-lock runs: 2 at the candidate** (gate form, then `npm test -- --maxWorkers=1`), about 90 min. At most one more pair after a red run.
- **0 at the base:** base counts 340 files, 9084 tests, N = 0 (batch 46 gate, note de47744d), code-identical tree; the Orchestrator confirms the reuse.
- Single-file runs need no lock; all under `taskset -c 0`.

## Overlap with in-flight branches
- **CAP-086** edits `test/cli/positions-diff.test.ts` (its E-9 helper at :759) and no file CAP-083 edits. No conflict; CAP-083 does not edit that file.
- **CAP-060** (planned tonight) edits `nextNumber` in `versions.ts`; CAP-083 adds lines beside `readCandidates`. Separate hunks.
- CAP-128 and CAP-023: none.

## Dropped
- Dedupe only on candidate paths (Security's second way): it would report CAP-082's listing problem once per reference.
- A new field or code on the count problem.
- A test for the race (listing failure on `<b>` after `<a>` stopped): not a criterion; the rule above makes it hold by construction. QE may probe it with the cap082-qe listing seam.

## Floor
- Every stopped read reports its count problem (NFR-10).
- CAP-062 and CAP-082 tests pass unedited.
- The count message bytes are unchanged.
