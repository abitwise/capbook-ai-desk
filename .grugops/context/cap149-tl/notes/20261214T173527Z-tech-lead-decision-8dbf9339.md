---
id: 20261214T173527Z-tech-lead-decision-8dbf9339
kind: decision
by: tech-lead
at: 2026-12-14T17:35:27.067Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - cap149-tl
  - 20261214T172130Z-orchestrator-observation-8a325ce0
  - 20261214T172745Z-ba-pm-observation-6480e86e
  - 20261214T172750Z-ba-pm-decision-70089c66
  - 20261214T171730Z-orchestrator-decision-e9017e94
  - 20261205T211350Z-orchestrator-decision-8f71eed0
  - 20261213T223000Z-orchestrator-decision-28e33095
  - ce8b5296
  - ae6bfbfd
  - 9ee91abd
  - CAP-099
  - CAP-102
  - CAP-103
  - CAP-023
  - CAP-150
  - EPIC-001
  - main@f77493e4
supersedes: 
seal: sha256:e9f2f112f9d7a41258879ee17d82cb252a62f00f7e001585d714ceb42ecdbec2
---

# Tech Lead plan: CAP-149, the gate runs the full suite once, and npm scripts run the light, heavy and changed-file subsets (task cap149-tl)

Planned 2026-12-14 at local main f77493e4. Routing: Orchestrator 8a325ce0. Read:
- the ticket;
- BA/PM notes 6480e86e and 70089c66;
- AGENTS.md lines 80-97;
- at main: `vitest.config.ts`, `package.json`, `.github/workflows/ci.yml`, `test/helpers/skip-guard.ts`, `test/helpers/build-dist.ts`, `tools/grugops/skip-integrity.js`;
- the Orchestrator's scratch `b46/gate2.sh`;
- the vitest 5.1.2 sources in `node_modules/vitest/dist` (`--changed`, the JSON reporter and the coverage defaults);
- every test that greps hit for "npm test" and "scripts".

I ran no vitest, no npm script and no capdesk command. The suite lock was held by `orchestrator gate gate-cap091` (start 17:27:07Z).

## Result: mid, sum 7. Ready. No split
- Adapter: `grugops-software-engineer-mid`.
- Rules fired: 5 (a sum of 4 to 7 gives mid) and 7 (F3 = 2 gives at least mid).
- Not SPLIT_REQUIRED, and size S holds. The ticket branch holds 2 files. The AGENTS.md text is a separate planning commit (see "Branches").

## Facts the plan rests on (vitest 5.1.2, read from the installed sources)
- **The coverage threshold.** `--coverage` turns coverage on, and `coverage.thresholds.lines: 80` comes from the config whatever `--reporter` flags the CLI gives. The gate form passes no `--coverage.thresholds*` flag, so it is the same threshold as `npm test`.
- **The skip guard.** A CLI `--reporter` replaces the config's reporter list, so the gate form names `./test/helpers/skip-guard.ts`. Locally, `configDefaults.reporters` is `["default"]` (with `"github-actions"` added only in CI). So the gate form's reporters are exactly `npm test`'s local reporters plus `json`.
- **`--changed` with no value** selects staged, unstaged and untracked files (`GitVCSProvider.findChangedFiles`). It defaults `passWithNoTests` to true (`if (resolved.changed) resolved.passWithNoTests ??= true`), so a tree with no change runs 0 files and exits 0. Criterion 8's `UNKNOWN - verify` is resolved: no `--passWithNoTests` flag is needed.
- **`forceRerunTriggers`** default to `**/package.json` and `**/{vitest,vite}.config.*`. A change to either file selects every spec in the run.
- **Selection.** The default resolver (`AffectedModulesResolver`) walks the static import graph. A change to a globalSetup dependency would select every spec. `test/helpers/build-dist.ts` and `no-root.ts` import no `src/` module, so a `src/` change does not trigger that.
- **The JSON reporter, per file.** `testResults[]` carries `name`, `startTime` and `endTime`. `startTime` is the earliest test start and `endTime` the latest test end, so the gap is test time without import and collect. That is the measure note 8a325ce0 summed to 2252 s.
- **Coverage reporters.** The default list is `text`, `html`, `clover` and `json`. `text` prints the `All files` row, whose 5th column is % Lines. `gate2.sh` already greps it.

## Scores (rubric order)
- **F1 = 1.** 3 files:
  - `package.json`;
  - the new `test/build/test-subset-scripts.test.ts`;
  - `AGENTS.md`. This is the Orchestrator's planning commit after the owner signs, not the engineer's.
- **F2 = 0.** The exact script strings, the test, the AGENTS.md text and every probe with its Given/When/Then are below.
- **F3 = 2.** Tags:
  - test integrity: the gate's pass condition changes, and one full-suite run is removed;
  - config: `package.json` scripts.
- **F4 = 1.** A new mix of known patterns:
  - the script-pin test copies `test/build/test-totals-qe.test.ts:71-78`;
  - the lock wrapper copies `gate2.sh` and AGENTS.md "Suite lock";
  - vitest `--changed` is new to this repository.
- **F5 = 1.** One committed unit file in one layer, plus 7 uncommitted probes, each a single file or a subset run.
- **F6 = 2.** The gate's pass condition is the shared contract every ticket and batch gate runs against. `npm test`, `ci.yml` and the `test` script do not change.
- **Sum 7.**

## The single-run gate form (no change to the command; the gate drops its `npm test` step)
The exact command, under the suite lock, from the candidate worktree:
```
taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json > <scratch>/vitest.log 2>&1
```
- It keeps the threshold, because `--coverage` plus the config's `thresholds.lines: 80` makes the run exit non-zero below 80%. `--coverage.reportOnFailure=true` still prints the table on a red run.
- It keeps the guard, because the guard reporter is named.
- It has no filter: no `-t`, file, `file:line`, `--project` or `--config`.

What the gate records, all from this one run:
- **Wall time:** the step's seconds, as `gate2.sh` `step()` already prints them.
- **Counts:** `node -e 'const j=require(process.argv[1]);process.stdout.write(j.numPassedTests+"/"+j.numTotalTests+" files "+j.testResults.length)' <scratch>/vitest.json`, as in `gate2.sh`.
- **N:** the AGENTS.md skip-count capture, unchanged. A missing or unparseable JSON is `UNKNOWN - verify`, never 0. The gate also checks that the log has no guard line (`grep -q "a skipped test is a failure (owner ruling R5)" <scratch>/vitest.log` finds nothing).
- **Per-file times (new):**
  ```
  node -e 'const j=require(process.argv[1]),p=require("node:path");for(const r of j.testResults)console.log(((r.endTime-r.startTime)/1000).toFixed(2)+"\t"+p.relative(process.cwd(),r.name))' <scratch>/vitest.json | sort -rn > <scratch>/file-times.tsv
  ```
  The record quotes the sum and the top 10. CAP-150 reads the file.
- **Coverage:** `grep -E "^ *All files" <scratch>/vitest.log | head -1`. The record quotes the % Lines column, which must be at least 80. The run's exit 0 already proves it.
- **The registry check**, unchanged: `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"`.

For the Orchestrator, not the engineer: `gate2.sh` matches this form already, except for the per-file line. Add that line when the signed text lands. Until the owner signs OQ-149-1, AGENTS.md line 96 as written still asks for `npm test` alone (BA/PM R2).

## Proposed AGENTS.md text (OQ-149-1; for the owner to sign; the engineer does not edit AGENTS.md)

**Line 82, replace the whole bullet:**
> - Test (all, with coverage): `npm test` (runs `vitest run --coverage`; the threshold and the reporter list, which adds the CAP-099 skip guard `test/helpers/skip-guard.ts`, live in `vitest.config.ts`). CI's unit step runs it. The local gate does not run it: the gate test run below is the gate's one full-suite run, with the same threshold and skip guard (CAP-149).

**Line 83: only its third sentence changes.** The rest of the bullet stays byte-identical, including the `taskset -c 0 npm test -- --maxWorkers=1` example and "Expect about 40 to 50 minutes per run".
- Old: "That covers the gate run below, the gate's `npm test` (as `npm test -- --maxWorkers=1`, same 5400 s kill bound) and any other local full-suite run, such as a measurement run, and keeps the machine quiet."
- New:
> That covers the gate run below and any other local full-suite run, such as a measurement run or a local `npm test` (as `npm test -- --maxWorkers=1`, same 5400 s kill bound), and keeps the machine quiet.

**Line 96, replace the whole bullet:**
> - The gate passes only when the vitest run exits 0, N is 0 with no guard line and the registry check exits 0. The gate runs the full suite once and does not also run `npm test` (CAP-149, owner sign-off note <id>); CI's unit step runs `npm test` on both legs after the owner pushes. The gate record names the vitest wall time, the file and test counts and the per-file times from `<scratch>/vitest.json`, N, the registry check's exit, and the Lines figure of the coverage `All files` row in the run's log. On a tree cut before CAP-099 (no `test/helpers/skip-guard.ts`), drop that one `--reporter` flag. Security ran this form as probe R4 on `171d76b` (CAP-099 note fe3a2acf); the Orchestrator ran it at local `main` `898d3c3` (integration batch 27): 6402/6402, N = 0, registry clean, and `npm test` alone 6402/6402 under the two-run gate before CAP-149.

The batch 27 record is kept as history, with its `npm test` figure marked as from before CAP-149. Dropping the record is the other option; it is the owner's choice.

**New subset bullets, inserted after line 85 ("Test (single file)"):**
> - Test (subsets, developer loop only, CAP-149): `npm run test:light` (the `light` project: every test file not on `HEAVY_TEST_FILES`), `npm run test:heavy` (the `heavy` project: exactly the `HEAVY_TEST_FILES` files) and `npm run test:changed` (the light test files that an uncommitted change, staged, unstaged or untracked, reaches through the import graph; it never runs a heavy file; a change to `package.json` or `vitest.config.ts` selects every light file; with no change it runs 0 files and exits 0). Local forms: `taskset -c 0 timeout -s KILL 1800 npm run test:light -- --maxWorkers=1` and `taskset -c 0 timeout -s KILL 1800 npm run test:changed -- --maxWorkers=1`. The heavy run only inside the suite lock, as one command: `(L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock; mkdir "$L" || { cat "$L/owner"; exit 1; }; trap 'rm -r "$L"' EXIT; printf 'context %s test:heavy\npid %s\nstart %s\n' "<task>" "$$" "$(date -u +%FT%TZ)" > "$L/owner"; taskset -c 0 timeout -s KILL 5400 npm run test:heavy -- --maxWorkers=1)`. A changed heavy file runs alone in the same wrapper (`npx vitest run <file> --maxWorkers=1` in place of the npm script).
> - A subset run is never a gate run and never gate evidence. No subset script passes `--coverage`, so none checks the coverage threshold. `test:changed` follows imports only, so it misses the tests that run the built `dist/cli/index.js` as a child: a change to `src/cli/index.ts` selects 0 files, while `test/cli/contract.test.ts` and `test/cli/cap008-lazy-fetch.test.ts` run that code through `dist/`.

These numbers are proposals the owner may change:
- the 1800 s kill bound for the light and changed runs;
- 2600 s (criterion 1);
- 600 s (criterion 6).

OQ-149-3 is unchanged: the text above gives `test:light` no lock, by the letter of the rule.

## The npm scripts (exact)
```
"test:light": "vitest run --project light",
"test:heavy": "vitest run --project heavy",
"test:changed": "vitest run --changed --project light"
```
- **No `--coverage`.** Criterion 6 says neither subset fails on the threshold. With coverage on, a subset would fail the global 80% because `coverage.include` covers all of `src/`.
- **The order in `test:changed` matters.** `--changed [since]` takes an optional value, so a file name appended after a trailing `--changed` would be read as a git ref. With `--project light` last, appended args (`-- --maxWorkers=1` or a file filter) cannot reach `--changed`.
- **How `test:changed` treats heavy files: excluded, not locked.** `--project light` leaves every `HEAVY_TEST_FILES` file out by construction. The npm script never needs the lock, and it stays portable to CI and other hosts.
- **How `test:heavy` takes the lock: the AGENTS.md command wraps it.** The npm script takes no lock, because the lock path belongs to this host (AGENTS.md "Suite lock"). A host path in `package.json` would break other hosts.
- Both subsets follow `HEAVY_TEST_FILES`. When CAP-023 lands (its branch adds `test/cli/compute-concentration-heap.test.ts`), the heavy count is 19 with no script change. Criterion 6 compares counts on one tree, never against a fixed 18.
- **The heavy project and `--maxWorkers`.** The heavy project sets `maxWorkers: 2`. Whether the CLI `--maxWorkers=1` overrides a project-level value is `UNKNOWN - verify`. It is the same today in the gate form, and `taskset -c 0` holds the run to one core either way. The engineer records the observed worker count if the output shows it, and does not act on it.

## Branches
- **Ticket branch:** `grugops/ticket-to-pr-CAP-149` from local main **f77493e4**. Use a worktree outside the repository, Node 26.13.0 or later, and `npm ci`. It holds `package.json` and the new test, nothing else.
- **AGENTS.md is not on the ticket branch.** It goes on the planning branch as Orchestrator `docs(agents)` commits. This is the precedent of every gate-text change (f722f2ba, 395573da, b1df192c, aee729ed) and of note 28e33095 (owner-approved text is not delegated). It goes in two steps:
  1. When the owner signs: lines 82, 83 and 96 only. They name no new script, so they can land before the ticket merges. This ticket's own gate can then run single (criterion 1 measured on it), and R2 closes.
  2. Right after the ticket's merge to local main: the two subset bullets. They name scripts that exist only after the merge.

  If the owner signs after the merge, both steps land together. Criterion 5 is read after step 2.
- **Overlaps at f77493e4:**
  - `grugops/ticket-to-pr-CAP-023` and `grugops/qe-CAP-023` add one entry to `HEAVY_TEST_FILES` in `vitest.config.ts`. This ticket does not touch `vitest.config.ts`, so there is no conflict.
  - No in-flight branch touches `package.json`, `ci.yml`, `test-totals-qe.test.ts` or `workflow.test.ts`.
  - CAP-150 edits test files and maybe `HEAVY_TEST_FILES`. It is independent.

## Dev tasks
Rules for the engineer:
- Never `git stash`.
- Every vitest run is `taskset -c 0 ... --maxWorkers=1`, bounded by `timeout` (`-s KILL`), with `node --max-old-space-size=4096` where node is called directly.
- Single light files are run as `taskset -c 0 timeout -s KILL 300 npx vitest run <file> --maxWorkers=1`.
- **No full-suite run and no heavy-file run without the suite lock.** Take the lock once with `mkdir`. If it is held, read `$L/owner`, stop and report; never wait in a loop and never remove another session's lock.
- The engineer runs **no full gate**. The Orchestrator's gate is the one full run (this ticket's value).
- Scratch: `/tmp/claude-1000/s/316987055407/scratchpad/cap149-dev/`.

**T1 `package.json`.** Add the three scripts above after `"test"`, in the order `test:light`, `test:heavy`, `test:changed`. Change nothing else: `"test"` stays `vitest run --coverage`, with no dependency, lockfile, `engines` or `files` change.

**T2 `test/build/test-subset-scripts.test.ts` (new, light, no timeout).**
- Header comment: CAP-149. The subsets are for the developer loop only. `test:changed` runs only the light project, so it never runs a heavy file outside the suite lock.
- Read `package.json` the way `test/build/test-totals-qe.test.ts:71-78` does.
- Case 1, given the candidate `package.json`, when its scripts are read, then the three scripts equal the exact strings in T1. `toEqual` on an object of the three.
- Case 2, given `vitest.config.ts`'s default export (`heavy-files.test.ts` already imports from it), then `test.projects` names are `["light", "heavy"]`.
- Red at base: case 1 fails (the three are undefined), and case 2 passes as a pin.
- Run it alone 3 times and record the times. CAP-112 rule: no timeout unless a case measures 2500 ms or more.

**T3 Checks.** `npm run lint`, `npm run typecheck` and `npm run build` must each exit 0 (criterion 10). Light single-file runs, unedited:
- `test/build/test-totals-qe.test.ts`;
- `test/ci/workflow.test.ts`;
- `test/build/package-files.test.ts`;
- `test/build/heavy-files.test.ts`;
- `test/build/skip-guard.test.ts`;
- `test/build/no-skip.test.ts`.

Then `git diff f77493e4 -- .github/workflows/ci.yml vitest.config.ts test/` must show only the new file (criterion 4).

### Phase A: no lock needed, any time
Each probe writes its output to the scratch directory and commits nothing.
- **P2 (criterion 2, the threshold is kept).** `test/core/book/unknowns.test.ts` is a light unit file whose run alone covers less than 80% of `src/` lines.
  - Given that file, when it runs once as `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/p2.json test/core/book/unknowns.test.ts`, and once as `taskset -c 0 timeout -s KILL 300 npm test -- --maxWorkers=1 test/core/book/unknowns.test.ts`;
  - then both exit non-zero, and both logs hold vitest's line `Coverage for lines (x%) does not meet global threshold (80%)`, with the same x.
- **P3 (criterion 3, the guard is kept).**
  - Given a throwaway `git worktree add --detach <scratch>/p3wt HEAD`, then `npm ci` in it (or `ln -s` the engineer worktree's `node_modules`), with one `it(` in `test/core/book/unknowns.test.ts` changed to `it.skip(`.
  - When that file runs there with the gate form's flags (outputFile `<scratch>/p3.json`) and again as `npm test -- --maxWorkers=1 <file>`, then each exits non-zero and prints the `SKIP_GUARD_LINE` text, and the AGENTS.md capture on `p3.json` gives N = 1. Both exits are also non-zero on coverage. Record that the guard line is present; that, not the exit code alone, is the evidence.
  - Then `git worktree remove --force <scratch>/p3wt`.
- **P7a (criterion 7, the lock is held).** Point the wrapper at a scratch lock, never the real path: `L=<scratch>/p7.lock`, with `mkdir` and an `owner` file reading `context other-session\n`. Save `sha256sum $L/owner` and `stat -c %Y $L`.
  - When the AGENTS.md heavy command runs with that `L`, then it exits 1, stdout holds `context other-session`, `pgrep -af vitest` shows no process from this run, and the hash and mtime are unchanged.
  - Then remove the scratch lock (it is this session's own).
- **P7b (criterion 7, the failure path).** With `L=<scratch>/p7b.lock` absent, the wrapper runs `npm run test:heavy -- --maxWorkers=1 no-such-file`. No heavy file runs: vitest stops with "No test files found" and exits 1. Then the exit is non-zero and `<scratch>/p7b.lock` does not exist afterwards (the EXIT trap fired).
- **P9 (criterion 9, the documented limit).**
  - Given the engineer worktree, when the line `process.env.GIT_NO_LAZY_FETCH = "1";` is deleted from `src/cli/index.ts` and `taskset -c 0 timeout -s KILL 600 npm run test:changed -- --maxWorkers=1 --reporter=default --reporter=json --outputFile=<scratch>/p9.json` runs, then it selects 0 files (`testResults.length` 0, or vitest's "No test files found") and exits 0. No test imports `src/cli/index.ts`: `git grep "src/cli/index" -- test/` hits only a comment in a fixture.
  - And when `test/cli/cap008-lazy-fetch.test.ts` runs alone, then it fails. It runs that line through `dist/`, which `globalSetup` rebuilt from the edited tree.
  - Restore with `git checkout HEAD -- src/cli/index.ts`, then check that `git status --porcelain` is clean.

### Phase B: one suite-lock hold, after the Orchestrator's gate releases it (about 20:00Z)
Take the real lock once, with the owner text `context cap149-dev subsets`. If `mkdir` fails, stop and report, with the Phase B list as the remaining work. Inside the one hold:
- **P6 (criterion 6).** Run `taskset -c 0 timeout -s KILL 1800 npm run test:light -- --maxWorkers=1 --reporter=default --reporter=json --outputFile=<scratch>/light.json`. Then run `test:heavy` the same way, with `-s KILL 5400` and `heavy.json`.
  - Then each exits 0, and neither log has a coverage line.
  - `light.json` file names hold no `HEAVY_TEST_FILES` entry, and `heavy.json` file names equal the list exactly.
  - Record the files, tests and wall time of each. `test:light` takes at most 600 s.
  - The sum of `numTotalTests` is checked against the Orchestrator's gate count on the same tree, recorded when the gate runs.
  - A skip in either subset is covered by the config reporter. The P3 mechanism is the same one, so there is no extra probe.
  - The light run is inside the lock as a precaution (taskset core 0 is shared with any gate). It is not a ruling on OQ-149-3.
- **P8 (criterion 8).**
  - Given a one-line comment added to `src/core/book/unknowns.ts`, when `test:changed` runs (json to `p8.json`), then:
    - it runs fewer files than `light.json`;
    - it includes `test/core/book/unknowns.test.ts`, the only light file that imports the module directly (`git grep -l 'src/core/book/unknowns.js"' -- test/`);
    - it excludes `test/cli/instruments-heap.test.ts`, the heavy file that imports it directly;
    - it exits 0.
  - Restore with `git checkout HEAD -- src/core/book/unknowns.ts`.
  - And with a clean tree, `test:changed` runs 0 files and exits 0.
- P7's success path is P6's heavy run when the real wrapper is used. After the hold, `$L` does not exist.

### Phase C (the Orchestrator)
- The gate at the candidate, in the form AGENTS.md holds at that time. After step 1 of "Branches", that is the single run, and criterion 1 is measured on it.
- Before the owner signs, the gate is AGENTS.md's two-run form, and criterion 1 is measured at the next gate after step 1.
- After a red gate: at most one more, then stop.
- Criterion 4's hosted CI check is read after the owner pushes.

## E-lines
**None.** Every test that pins scripts or gate text passes unedited:
- `test/build/test-totals-qe.test.ts:77` pins `scripts.test` to `vitest run --coverage`, which is unchanged;
- `test/ci/workflow.test.ts:88-95` checks only that the npm scripts CI names (lint, typecheck, build, test) exist. `ci.yml` is unchanged, and new scripts do not affect it;
- `test/build/package-files.test.ts:37` has `"scripts"` as a development directory name, not package scripts;
- no test reads the gate text of the repository's AGENTS.md. The `AGENTS.md` hits in `test/cli/cap008-doctor-qe.test.ts` are temp-book fixtures.

If any existing test fails, the engineer stops and reports. No skip, no edit.

## Dropped (named, nobody asked)
- `vitest related $(git diff --name-only)`: it needs a shell and misses untracked files. `--changed` covers both.
- `--changed <ref>` (branch against main) in the script: criterion 8 reads "uncommitted". A developer can still type `npx vitest run --changed main --project light`.
- A lock inside the npm script, or a new `scripts/suite-lock.sh`: a host path in `package.json`, and a single-use abstraction.
- Taking the lock in `test:changed`: heavy files are excluded instead.
- `--coverage` on any subset.
- A `--coverage.reporter=json-summary` flag in the gate form: it changes the gate command for a figure the `text` row already gives.
- Any change to `npm test`, `ci.yml`, `vitest.config.ts`, the 5400 s bound, the lock rule, one core or one worker, or line 144 ("two-run gate", OQ-149-2).
- A watch-mode script and a new vitest project.

## Floor (never cut)
- The one gate run keeps `--coverage` with the config threshold of 80% lines, the named skip guard, the JSON N capture, the registry check and no filter.
- `npm test` and CI are byte-unchanged (criterion 4).
- A heavy file never runs outside the suite lock. `test:changed` excludes heavy files, and `test:heavy` runs only in the lock wrapper.
- The AGENTS.md text is the owner's signed text, committed by the Orchestrator, never by the engineer.
- No skip, no existing-test edit, no `git stash`.

## Unknowns
- Whether CLI `--maxWorkers=1` overrides the heavy project's `maxWorkers: 2`: `UNKNOWN - verify`. It does not change any criterion.
- Whether a past gate's gate-form run and `npm test` run ever disagreed (BA/PM R1): `UNKNOWN - verify`. The owner accepts the risk with OQ-149-1.
- The macOS CI leg: unaffected, because no CI file changes.

## Security/NFR review
Not needed as a separate pass. There is no trust boundary, dependency or product code change. The test-integrity change is the owner's sign-off on the gate text (OQ-149-1). QE checks probes P2 and P3.
