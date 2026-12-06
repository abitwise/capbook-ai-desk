---
id: 20261130T000608Z-software-engineer-decision-1ffdfb02
kind: decision
by: software-engineer
at: 2026-11-30T00:06:08.504Z
verified_by: 
confidence: high
refs:
  - CAP-081
supersedes: 
seal: sha256:15a086f41d4d204841d7ed63317797af1c068082510f98e08e5405b17b2da5f5
---

CAP-081 Software Engineer (mid) note, subtask cap-081-dev. Branch grugops/ticket-to-pr-CAP-081, base d9339e0, head 2c93e5d (3 commits, test-only, 3 files). Worktree, Node 26, Linux. Nothing pushed, main untouched.

## T0 (criterion 3 record, before any edit)
- cap076-qe.test.ts ran 6 times under a 24-worker burn (`timeout 300 node --max-old-space-size=4096 -e 'for(;;){}'`), load average 2.7 to 17.7 (it ramps during each run). 21 tests per run, all green, 7.4 to 9.0 s each.
- Scratch-only instrumentation (not committed, reverted with git checkout): the ACT child listed every /dev/fd entry with fd, dev, ino and readlink of /proc/self/fd/N from the SAME readdir snapshot as the count, before and after the loop.
- N = 126 act children (6 runs x 21 tests, counting every act call). Extra fd after the loop: 0 times. fdsAfter equalled fdsBefore in all 126. No extra fd, so no fd pointing into the book, the ledger path or a fixture: NOT a product leak. The failure seen on 5dd92e1 did not reproduce (Tech Lead's N = 7244 plus these 126). Cause stays `UNKNOWN - verify` (most likely a transient runtime fd); the new check prints `<fd> <dev> <ino>` if it returns on the book filesystem.

## Commits
- 7631c4f test(book): cap076-qe fd check compares fd identities on the book filesystem (CAP-081 T1)
- f1580a6 test(book): config-bounds 5000-key test gets a 30 s timeout (CAP-081 T2)
- 2c93e5d test(cli): approval-qe 1 MiB test gets a 30 s timeout (CAP-081 T3)
Each commit message declares the old and new and why the claim holds.

## Declared integrity edits (the five, as planned)
1. cap076-qe refusedClean: old `expect(seen.fdsAfter).toBe(seen.fdsBefore)`; new `expect(leakedFds(seen, [root, prep])).toEqual([])`, 4th parameter `prep` (both call sites pass `f.prep`). Every fd the code under test can open sits on the book or fixture filesystem and is still caught, even when the fd number is reused (fd, dev, ino compared); only Node runtime fds (anon, pipe, socket) are no longer counted.
2. ACT `fds()`: a count of /dev/fd entries becomes a list of `"<fd> <dev> <ino>"` via fstatSync (bigint). EBADF (the readdir's own fd) is skipped; every other error is rethrown. Same snapshot points. fstat, not readlink (macOS /dev/fd is not a symlink dir; macOS behaviour is `UNKNOWN - verify` on the macOS CI job).
3. ACT `Q_PLANT`: `if (env.Q_PLANT) fs.openSync(env.Q_PLANT, "r")` after the loop, before `fdsAfter`. Empty string in all 20 existing callers (`plant: o.plant ?? ""`), so they are unchanged.
4. config-bounds "lists 200 faults then one count problem for 5000 unknown keys": `{ timeout: 30_000 }` added; fixture and assertions unchanged (indentation only, prettier).
5. approval-qe "exactly 1048576 bytes ...": `{ timeout: 30_000 }` added; the fixture is still exactly 1048576 bytes; assertions unchanged.
Addition (not an edit): guard test "the fd check catches a planted leak under the book and ignores a non-book fd". Also `statSync` import, the `ActOptions.plant` field and the `leakedFds` helper. No skip, todo, retry, repeats or loop; no other test changed.

## Timeout re-measure (5 alone runs, host load about 5)
- config-bounds 5000 keys: 322, 193, 182, 160, 165 ms. Max 322 ms, 4x = 1.3 s.
- approval-qe 1 MiB: 877, 919, 910, 882, 880 ms. Max 919 ms, 4x = 3.7 s.
- 4x max is under 30 s for both, so 30_000 kept (rule from the plan).

## Planted-leak evidence (guard, instrumented once, then reverted to the committed file)
- Plant ledger path (a directory in place): leakedFds = ["20 43 208487919"], refusedClean throws `expected [ '20 43 208487919' ] to deeply equal []`.
- Plant `<root>/.capdesk/config.yaml`: leakedFds = ["20 43 208487964"], refusedClean throws the same shape.
- Plant `f.saved` (fixture dir): leakedFds = ["20 43 208488055"], refusedClean throws the same shape.
- Plant /dev/null: raw fd list 20 before and 21 after (extra `20 7 5`, dev 7 is devtmpfs, the book is on tmpfs dev 43); leakedFds = [], refusedClean passes.
- The guard passes in the committed suite.

## Load check (criterion 5), 24 burn workers each `timeout 300`, killed after every run (ps shows 0)
Full suite `timeout 300 npm test`, 3 runs in a row, all exit 0, 155 files, 3104 tests (3103 + 1 guard) each:
- run 1: wall 235 s (vitest 232.4 s), load at start 5.1, at end 26.2
- run 2: wall 220 s (vitest 216.3 s), load at start 22.3, at end 26.9
- run 3: wall 234 s (vitest 231.0 s), load at start 23.0, at end 26.2
No run hit the 300 s bound, but the margin is about 65 to 80 s: the suite alone is slow under this burn (the Tech Lead saw 233 s too). The bound was not raised. Two security reviews were also running on this host (loads at start of 22 to 25 in runs 2 and 3).
The three files (89 tests), 5 runs under the burn: 5/5 green, 10.6 to 11.2 s each, load at start 22 to 25.

## Gate (unloaded apart from the review probes)
npm ci ok; `npm run lint` exit 0 (eslint . in the worktree, exit 0 re-run); `npm run typecheck` ok; `npm run build` ok; `npx vitest run --coverage` exit 0, 155 files, 3104 tests, 97.3 s, coverage report printed (all files: 98.14 statements, 94.39 branches, 100 functions, 98.72 lines); `node scripts/check-licences.mjs` ok; prettier --check on the 3 changed files ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0, no findings. Working tree clean.

## Deviations
- None from the plan. The load-check shell calls were auto-moved to the background by the tool after 180 s; each finished and I read its result, nothing was left running. No scratch change is in the commits.
- Watch item for QE and the reviewer: the full suite under the nproc burn takes 220 to 235 s against the 300 s `timeout`; a slower host could pass 300 s. Not a test failure; reported, bound unchanged.
