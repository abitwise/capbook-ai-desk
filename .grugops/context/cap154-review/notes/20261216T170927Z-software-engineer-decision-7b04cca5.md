---
id: 20261216T170927Z-software-engineer-decision-7b04cca5
kind: decision
by: software-engineer
at: 2026-12-16T17:09:27.301Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - c0910502
supersedes: 
seal: sha256:e381d3768a47856a7bb95a1cb6cdcfab84a06e5432a3b75ebdc333d80ec68bba
---

Review: pass
Commit: c0910502e46c7f3cf10fd1543b70347fc00abf99

Agent code review of CAP-154 (subtask cap154-review), in a context that did not write it. Scope: `git diff main...grugops/ticket-to-pr-CAP-154` (3 files). Also checked: the merged tree grugops/batch-50 at 304adbddcf14c5073541f4305ca844bb01eb1433.

## Changes asked for in this commit
None.

## Needs action on the batch, not on this commit (MEDIUM)
**B-1. The batch does not carry the QE guard file it was meant to carry.** `test/build/gate-tier-qe.test.ts` (7ea2a147, branch grugops/qe-CAP-154, 10 tests G1 to G10) is in neither c0910502 nor 304adbdd. `git merge-base --is-ancestor 7ea2a147 304adbdd` exits 1.
- Note 4264ee5e told the engineer not to merge it because "the batch carries it". CAP-160 (ticket line 67 and criterion 4) also expects it on `main`.
- Effect: QE's mutant table (b80efbef) says the ticket's own guard kills 16 of 24 mutants, and 24 of 24 only with this file. Without it, for example, `tsconfig.build.json`, `package-lock.json` or `test/helpers/build-dist.ts` can be dropped from FIXED_TRIGGERS (scripts/gate-tier.mjs:28) and every test stays green. The cause is that c10 and c11 (test/build/gate-tier.test.ts) loop over the script's own exported list. The code is right today; what is missing is the guard against later edits.
- Fix: merge 7ea2a147 into the batch. `git merge-tree --write-tree 304adbdd 7ea2a147` is clean, and it adds one new file. This moves the batch tip, so the T2 now running at 304adbdd would not cover the new tip. The alternative is for the Orchestrator to record that the file lands in a later batch, before CAP-160 starts. I did not run the QE file on the batch tree.

## What I checked
- **Merge base.** The three-dot diff is right for a moved base and for a base merged into the ticket. With several merge bases, the one used is still an ancestor of `main`, so equal inputs there are inputs `main` already had.
- **Renames and deletions.** `--no-renames` lists both paths. A deleted closure member gives an unresolved import or a changed importer.
- **Config, lockfile and helpers.** The 8 fixed paths match ADR-0035 section 2.4, and `test/helpers/book.ts` comes in through the closure.
- **Git errors.** Every git call is inside a try whose catch runs all 5. `diff.relative=true` in git config does not hide a change from the repository root (probed). If the script crashes or gets bad arguments, stdout is empty, so nothing is excluded.
- **`t1Exclude` in CI.** It throws on a non-empty value when GITHUB_ACTIONS is "true"; unset or empty gives the full set. `ci.yml` is not in the diff.
- **Runs** (/tmp/capdesk-cap154, core 7): gate-tier 19/19 with GITHUB_ACTIONS empty and again with it "true"; heavy-files 4/4; heavy-files-qe 3/3; eslint on the 3 files exit 0.

**Merged tree 304adbdd** (read through `git show`; the batch worktree was not touched):
- `vitest.config.ts` is right. It holds CAP-161's `testTimeout: 15_000` on light only, and CAP-154's exclude on heavy only. The CAP-154 hunks are unchanged apart from line offsets. gate-tier.mjs and gate-tier.test.ts are identical to c0910502.
- The selector still covers the calibration files as CAP-151 rewrote them. The committed `closure()` gives 3, 14, 3, 33 and 3 files with no fail-closed reason, the same sizes as at c0910502. A cross-check with TypeScript's own import scanner found no relative import missing from the closures. I also looked through the closure files for file reads, spawns and dist paths, and found no repository input outside the closures.
- Over all 474 `.ts` files in src and test, the selector's static-import patterns drop no import or re-export that TypeScript's parser sees.
- The new light tests (gate-tier, fixture-cache, survey-parse, test-subset-scripts) do not use the old 5000 ms default as a speed check: they hold no elapsed-time assertion and state no time bound that rests on the default. None needs a declared `5_000`. The CAP-151 cases are heavy and declare 180 s or 420 s.

## LOW remarks (for CAP-160; not blocking)
Both are fail-open and were reproduced with the committed `main()` in temporary repositories. Neither form is in today's tree, and the batch T2 and CI still run all 5 files.
- **L-1, new: a `;` inside an import's braces hides the import.** scripts/gate-tier.mjs:45, STATIC uses `[^;]*?`. With `import {\n  a, // first; then b\n  b,\n} from "./m.js";` in yaml.ts, a later edit to m.ts excludes all 5. An ordinary comment is enough, so this is likelier than the accepted compact forms. A prose comment such as `// we import rows from 'x` with an unclosed quote above an import does the same. Adding such a comment fires the trigger at that gate; only later edits to the hidden file are missed. Fix: strip comments before the scan, or fail closed on an import the pattern cannot finish. CAP-160 does not list this one.
- **L-2: a tracked `.js` beside a closure `.ts`.** scripts/gate-tier.mjs:129 queues only the `.ts`. Adding or editing a committed `src/core/model/m.js` beside `m.ts` excludes all 5. The accepted gap names only an untracked one, and the CAP-160 plan drops the tracked case on purpose. Unlike L-1, it needs no earlier edit that fires a trigger. I did not run vitest to confirm which file it loads. `dist` is built from the `.ts` only, so at most the code imported in the test worker changes. Fix: queue both files when both exist.

## Not covered
- No full suite, no heavy file, no coverage run and no test run on the batch tree. The T2 at 304adbdd is the Orchestrator's.
- The hosted CI run (criterion 11) comes after the push.
- The accepted LOW gaps and the E-1 signature were not reopened.
