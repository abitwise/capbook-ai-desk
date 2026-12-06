---
id: 20261201T135838Z-tech-lead-decision-b81f3aef
kind: decision
by: tech-lead
at: 2026-12-01T13:58:38.359Z
verified_by: 
confidence: high
refs:
  - CAP-118
supersedes: 
seal: sha256:b7e7f902fee126b8ea5f1ce544fa8b7a75671b3c33f74617d0f9d41acc6ee884
---

Tech Lead plan, CAP-118, subtask cap-tl-batch5, 2026-12-01. Planned against local main 2f28161 (unpushed; origin/main d643b50) with `git show`/`git grep` only. Inputs: the ticket (gf-plan86), QE note a3b70da2 (ci-red-diag2), BA/PM note 3681b979 (gf-plan86), ADR-0001 gf-arch72 (assertion ruling), AGENTS.md gate form. Probes (scratch only, no suite, no worktree): `prettier --check --stdin-filepath` on the base text and on the head text built by `tlb5-mkhead.mjs`, and `tlb5-mutant.mjs` (the head loop at weights 110 and 109) on QE's bundle `cidiag2-pw-14e80a6.cjs`, whose `src/core/model/yaml.ts` equals main's (`git diff 14e80a6 main -- src/core/model/yaml.ts` empty). Load 16.7 to 19.0 during the probe.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 2 (F1 0, F2 0, F3 2, F4 0, F5 0, F6 0). Rules fired: 4 (sum 0-3 with F3 not 0 gives mid) and 7 (F3 = 2 gives at least mid). Not XL; one PR, one file. **Dispatchable: yes. Can start now: yes**, cut from local main 2f28161. Merge waits for the owner's sign-off by name on O-1 to O-6 (one set).

## Owner items, re-read at 2f28161
`git show main:test/core/model/parse-work-p4b.test.ts` (1656 lines; `git diff d643b50 main` on it is empty). Every line number and old text in the ticket matches byte for byte, with the indentation shown:
- O-1: line 543, the `it` title "...to about 30000 bytes counts at most 110 per byte plus a fixed 25". Matches.
- O-2: insert between 559 `    const over: string[] = [];` and 560 `    for (const unit of units) {`. Both match.
- O-3: line 561 `      const text = unit.repeat(Math.ceil(30000 / unit.length));`. Matches.
- O-4: line 562 `      const excess = parseWork(text) - 110 * Buffer.byteLength(text);`. Matches.
- O-5: line 563 `      if (excess > FIXED) over.push(unit);`. Matches. Lines 564 to 567 (`if (excess > worst) {` ... `}`) match and stay.
- O-6: insert between 569 `    expect(over).toEqual([]);` and 570 `    expect([worst, worstUnit]).toEqual([25, "["]);`. Both match.
- Unchanged: 571 `  }, 120_000);`; B1 501-515; `UNIT_ALPHABET` 519-540; the 1 MiB `[` test 573-578; the 64 KiB test 580-585. All match.
- Head text (O-1 to O-6 applied by exact line match): 4 lines removed (543, 561, 562, 563) and 13 added. `npx prettier --check` passes on it: **no Prettier reflow**. No ESLint-relevant construct changes (`short` and `long` are ordinary identifiers).
- No ticket in flight edits the file (board: In Development holds none of it; CAP-117 is Backlog).

## Reach
- One file: `test/core/model/parse-work-p4b.test.ts`, the one `it` at line 543. No src, fixture, helper, config, export or caller. The test count is unchanged (the `it` count of the file is the same).
- Dropped (nobody asked): QE options (a) src speed-up, (c) move B2 to heavy or its own group, (d) a larger timeout; a third length; a helper for the two-length loop; any change to `UNIT_ALPHABET`, `FIXED`, the units count, B1, or the 1 MiB / 64 KiB `[` tests; any edit to CAP-103's ticket, NFR-15 or ADR-0001.
- Floor (never cut): the per-unit bound at both lengths; the `[25, "["]` worst-case assertion; the `over` check; the 120_000 ms timeout; no skip, todo, only, runIf, skipIf or retry; every changed line inside a signed owner item.

## Dev tasks
**T1. Apply O-1 to O-6 exactly** (`test/core/model/parse-work-p4b.test.ts`). Match each item by its text at the branch base; record new line numbers if the base moved. No reflow is expected (TL check above); declare any.
- Given the head, when B2 runs, then `over` is `[]`, `grew` is `[]`, and `[worst, worstUnit]` is `[25, "["]` (criteria 1, 2). TL prediction from the bundle: over 0, grew 0, **14 units with an equal excess at both lengths**, worst 25 at `"["`. The engineer note records the equal count (QE and BA/PM: 14).

**T2. Not vacuous, in place of red-first** (criterion 3). Red-first does not apply: the base test passes and the head test passes; the change is to the inputs and adds one check. What proves the head test is not vacuous is a scratch mutation that must make both checks fail:
- After the head commit, edit the working copy only: in O-4's two lines, `110 *` becomes `109 *`. Do not touch line 546 (`FIXED = 15 + (55 + 65 - 110)`, whose `toBe(25)` would fail first and hide the result) or any comment.
- `expect(over)` fails first and stops the test, so add one temporary line before `expect(over)`: `console.log(JSON.stringify({ over: over.length, grew: grew.length, bracketInBoth: over.includes("[") && grew.includes("[") }));`.
- Run `timeout 300 env NODE_OPTIONS=--max-old-space-size=4096 npx vitest run test/core/model/parse-work-p4b.test.ts -t "the bound per byte"`. Expected: exit 1 on `expect(over)`. The log line reads **over 14, grew 14, bracketInBoth true** (TL prediction at weight 109: the same 14 slope-0 units in both lists, worst 3025 at `"["`). Another count is recorded and explained. It passes the criterion only if both lists are non-empty and hold `"["`.
- Restore with `git checkout -- test/core/model/parse-work-p4b.test.ts`. Then `git status --porcelain` is empty, and `git grep -n "109 \*" -- test/core/model/parse-work-p4b.test.ts` finds nothing. Record the counts and both checks in the engineer note.

**T3. Runtime under coverage, alone** (criterion 4).
- Base worktree: `git worktree add --detach <path> <base>`, then `npm ci` in it.
- Slow-core pair: read `/sys/devices/system/cpu/cpu*/topology/thread_siblings_list` and pick one 3.29 GHz core and its sibling (QE: CPUs 0-3 and 12-15 run at 5.16 GHz, the rest at 3.29 GHz. TL read on 2026-12-01: cpu4 siblings `4,16`, cpu5 `5,17`, so `taskset -c 4,16`; re-read it on your run).
- Each run holds the shared suite lock (`/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`, mkdir and owner file, as `cidiag2-concurrent.sh` does) and is bounded: `timeout 300 env NODE_OPTIONS=--max-old-space-size=4096 taskset -c <a>,<b> npx vitest run --coverage --coverage.thresholds.lines=0 --reporter=default --reporter=json --outputFile=<scratch>/b2-<tag>.json test/core/model/parse-work-p4b.test.ts -t "the bound per byte"`.
- `-t` matches the `describe`, so the 1 MiB and 64 KiB tests run too. Read B2's own `duration` from the JSON `assertionResults`. Replacing the reporters drops the skip guard, which is fine for a timing probe (not the gate). Run base, head, base, head. Record the 1-minute load at the start and end of each run, the CPU list, and B2's duration.
- Pass: the head's median is at most 0.25 times the base's median. QE: 14.3 s against 90.8 s with a busy sibling; 13.4 / 36.6 s at other loads.

**T4. Runtime under the light project's concurrency** (criterion 5).
- Copy `cidiag2-concurrent.sh` (read-only input in the TL/QE session scratchpad `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/`) to your own scratchpad. Change `WT` to your worktree.
- **Also change `S` to your own scratchpad**, so QE's evidence files `cidiag2-conc.json` and `.log` are not overwritten. That is a second line beyond the ticket's "only the worktree path"; declare it in the note. Leave the lock, the CPU list 4,5,16,17, the 10 files and the flags unchanged.
- Record B2's duration, the load at the start and end, and the end time of the last neighbour. Pass: B2 at most 30 s (QE base 69.98 s).

**T5. Scope** (criterion 6): `git diff -w <base> -- test` shows only O-1 to O-6. `git diff <base> -- src vitest.config.ts .github package.json package-lock.json eslint.config.js` is empty. Lines 571 and 573-585 are unchanged. The JSON test count is equal at base and head.

**T6. Gates** (criterion 8), as a non-root user, in the worktree:
- the AGENTS.md gate form (CAP-099), with its kill bound raised from 600 to 1200. The 600 cannot hold since CAP-103: local gate walls were 775-821 s (int33, qe010r4; QE CAP-103 699c03b3, CAP-113 engineer 6f42c9a6 and CAP-115/116 QE used 900). Record the bound used, the exit, N and any guard line.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"`;
- `npm run lint` (in a checkout with `.claude/worktrees/`, `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm run build`, `npm test`. Each exits 0.

**T7. Engineer note and PR** (criterion 7): the note records T1 to T6, each run's load, and the PR names the owner's sign-off note for O-1 to O-6. Criterion 9 (CI after the owner's push) is the Orchestrator's Board note, not the engineer's.

## Scores
- F1 = 0. One file: `test/core/model/parse-work-p4b.test.ts`. The measurements use scratch scripts that are not committed.
- F2 = 0. Exact file, exact lines (O-1 to O-6 verbatim, re-read at 2f28161), exact test cases with predicted values (T1, T2).
- F3 = 2. Tag: test integrity (an assertion change on a merged test, ADR-0001 gf-arch72; owner items).
- F4 = 0. Same shape as the existing test; precedent CAP-108 E-1 (owner-signed input change on a merged test).
- F5 = 0. One existing unit test changes; no new test, fixture or layer.
- F6 = 0. Test-only; no caller. `git grep` at main finds one mention of the file, a comment in `test/core/model/parse-work.test.ts:22`, and no importer.

## Risks
- R-118-1 to R-118-3: as written in the ticket (CI slower than projected; future length threshold; CI vCPU topology). Criterion 9 is the real check.
- R-TL-118-1: the gate form's kill bound of 600 s is stale (T6). Using 1200 bounds the run; the Orchestrator confirms whether R-1 needs the owner for it, and routes AGENTS.md to the scribe.
- R-TL-118-2: the machine's load was 17 to 19 during planning. Timings are noisy. Base and head alternate in one window under the suite lock, and the pass reads ratios of medians.
- R-TL-118-3: the mutation edit could leak into the commit. T2 restores and checks `git status` and `git grep`.

## Parallel build and merge order (with CAP-119)
- **Parallel: yes.** The files are disjoint. CAP-118 edits only `test/core/model/parse-work-p4b.test.ts`, a light file with no heap cap. CAP-119 edits `vitest.config.ts` and `test/core/model/parse-work-calibration-p4b.test.ts`, and adds `test/core/model/parse-work-calibration-p4b-2.test.ts`. Neither file list touches the other's, nor either guard test.
- The timed runs of both share one machine and must not overlap. Each holds the shared suite lock. Run CAP-118's measurements first: they are short, and it is P0.
- **Merge order: CAP-118 first** (P0, CI red on two legs), then CAP-119 rebased on it. No textual conflict is possible. Do not hold CAP-118 for CAP-119; one owner push may carry both, since criterion 9 here and criterion 8 there read different numbers.
