---
id: 20261209T122826Z-software-engineer-observation-a864ed75
kind: observation
by: software-engineer
at: 2026-12-09T12:28:26.898Z
verified_by: 
confidence: high
refs:
  - CAP-053
  - test/build/package-files.test.ts
  - NFR-08
  - CAP-112
  - fbac1f50
  - 20261209T115241Z-qe-e2e-decision-c012d3b8
  - 20261209T094350Z-tech-lead-decision-ea2a2180
supersedes: 
seal: sha256:32e5af0644623d43d167913a69545527d873834eeb838fa6a5e3bc5b00d71b6a
---

CAP-053 fix round 1, task cap053-dev-r1 (mid). Branch grugops/ticket-to-pr-CAP-053 in /tmp/capdesk-cap053, head fbac1f50a3bc0b0fa63d7337de9e8f85b799b71e (parent e071e1c6, base 73d4a2b0). Not pushed, not merged. Answers QE decision c012d3b8; plan ea2a2180 (context cap-053). Only test/build/package-files.test.ts changed (+55, -20); package.json untouched, no existing test edited, no skip, retry or global timeout.

Fixes
- R1: all five cases declare { timeout: 10_000 }. The sizing comment now shows the rule: 4 x 244 ms = 978 and 2 x 805 ms = 1611 round up to 5_000, and the 10_000 floor (at most 60_000) sets T. Measured figures from note 21313f4f kept.
- R2: both child-process calls in the file carry timeout and killSignal "SIGKILL": the npm pack call in packedPaths (NPM_KILL_MS = 7_000) and the git ls-files call in case 1 (GIT_KILL_MS = 2_000). Both are below T = 10_000, and 7_000 + 2_000 stays below T too. The file has no other child-process call (grep: two execFileSync, nothing else). A comment says why: execFileSync blocks the worker's event loop, so vitest's timeout cannot interrupt a hung child.
- G1: case 4 plants kit/bare.md holding a bare "/home/" with no name; the expectation stays exactly ["kit/leak.md: /Users/someone"], so a false positive is pinned. Mutation M5 of QE (regex narrowed to /home/) still fails case 4 as before; the new decoy is the check against a regex widened to bare /home/.
- G2: packedPaths throws "npm pack printed no JSON: <stdout>" on a parse failure and "npm pack did not list exactly one package: <stdout>" when the parsed value is not an array of exactly one entry. The non-null assertion is gone.
- G3: I chose to align the case 2 tree with the plan, not to record the deviation. makeTree now has 3 dist stubs (dist/index.js, dist/index.d.ts, dist/cli/index.js) and root AGENTS.md and CLAUDE.md in place of notes.txt; case 2 expects LICENSE, README.md, the 3 dist stubs, kit/charter.md, package.json. The kit file is named charter.md, not the plan's kit/a.md: the only remaining difference, same coverage. Case 5 expectations (memory-bank/decoy.txt and owner.md) unchanged.

Kill checks (scratch copy test/build/zz-scratch-kill.test.ts in the worktree, deleted afterwards; fake commands in a scratchpad PATH dir, deleted; Node 26.13.0)
- T below measured: with T = 50 ms on all five cases, 5 of 5 fail with "TestTimeoutError: Test timed out in 50ms" (cases ran 135 to 218 ms). So vitest does enforce T on these sync cases after they return, and the declared T bites.
- Kill timer fires: a fake `npm` that runs `sleep 25` first on PATH, case 3 only: the case failed at 7013 ms with "Error: spawnSync npm ETIMEDOUT" (wall 8.3 s incl. startup). A fake `git` that sleeps 25, case 1 only: failed at 2246 ms with "Error: spawnSync git ETIMEDOUT" (wall 3.6 s).
- Without the timer (the timeout and killSignal lines removed from the npm call, same fake npm): the case ran 25013 ms, 2.5 x T, and ended with the G2 error "npm pack printed no JSON:" (the stub printed nothing); vitest could not interrupt it. This is why R2 matters.
- Reverted: git status of the worktree was clean after each scratch run, and the scratch file removed. The one orphan `sleep 25` from the fake git was killed; no process left.

Gate (Node v26.13.0, npm 11.20.0, head fbac1f50, one script holding the CAP-112 suite lock taken with mkdir at 11:56:05Z, released by EXIT trap, absent afterwards; load 1.19 at start, 3.58 at end; wait loop was not needed)
- Gate form (AGENTS.md "Gate test run", kill bound 1500 s, no filter), 11:56:05Z to 12:12:00Z: exit 0, 323 files, 8804 tests, 8804 passed, 0 failed; numPendingTests 0 + numTodoTests 0, so N = 0; no guard line. `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0. Coverage 98.16 / 94.69 / 98.94 / 98.69.
- `npm test` alone, 12:12:00Z to 12:28:03Z: exit 0, 323 files, 8804 passed.
- New file's case durations in the gate run: 928, 694, 1072, 457, 459 ms, all far below T = 10000 and below both kill timers.
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npx prettier --check package.json test/build/package-files.test.ts` exit 0 (run on the same content before the commit).
- `git diff --numstat 73d4a2b0`: package.json 4/0, test/build/package-files.test.ts 213/0.

Not checked: macOS and hosted CI timings; the 7_000 ms npm kill under a hosted-runner stall (no figure beyond 1072 ms in the gate run and 805 ms under the 24-worker burn; widen the constant if hosted CI ever kills it); G4 (no README or LICENSE) and G5 (stale dist file) stay with the owner and the first-publish work.
