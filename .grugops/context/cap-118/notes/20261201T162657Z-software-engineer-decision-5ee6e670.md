---
id: 20261201T162657Z-software-engineer-decision-5ee6e670
kind: decision
by: software-engineer
at: 2026-12-01T16:26:57.612Z
verified_by: 
confidence: high
refs:
  - CAP-118
  - CAP-103
supersedes: 
seal: sha256:b91b2f9db1c95f5913194f236d508375f442eb33f74bcd6ab6d851db9b95a3be
---

CAP-118 engineer note (cap-118-dev, mid). Branch grugops/ticket-to-pr-CAP-118, base 2f28161dedd2e460c819b495d7ecdbcc9a42eb00, head 34d43c0062db948aa183b5a12d45bc20671e3c93. One commit, labelled "owner sign-off pending (O-1..O-6)". Not pushed. Owner items are NOT signed: this must not merge until the owner signs O-1..O-6 by name (ADR-0001 gf-arch72).

STATUS: built and probed; the full gate steps 2 to 4 (vitest run, skip-integrity, npm test alone) were NOT run. The shared suite lock was never free for me: I polled every 30 s for 120 min (14:26 to 16:26 UTC) and cap-011, cap-119 and cap-120 took it each time it was released, so the wait limit ran out. The gate result and B2's duration in the gate JSON are UNKNOWN - verify.

T1 (diff). Only test/core/model/parse-work-p4b.test.ts: 4 lines removed (543, 561, 562, 563), 13 added, exactly the ticket's old and new texts. Every old line matched at base (543, 559/560, 561, 562, 563, 569/570). No Prettier reflow (prettier --check passes). New line numbers at head: the B2 timeout line `}, 120_000);` is now line 580 (was 571), shifted by +9; nothing else moved. The file's `it` count is 15 at base and head.

T2 (non-vacuity, criterion 3). Scratch edit of O-4's two `110 *` to `109 *` (not line 546) plus a temporary console.log before `expect(over)`, run with `vitest run <file> -t "the bound per byte"` (no coverage), under the suite lock, load 2.83: exit 1 on `expect(over)` (AssertionError, 14 entries shown as "[ '[', '[[', '[[[', '[[{', '[{', ...(9) ]"). Log line: {"over":14,"grew":14,"bracketInBoth":true,"worst":3025,"worstUnit":"["}. So both lists have 14 entries and "[" is in both. Restored with `git checkout -- <file>`; `git status --porcelain` empty; `git grep -n "109 \*"` on the file finds nothing. The committed file does not contain the mutation.

Equal-excess units (criterion 2). QE's cidiag2-affine.mjs on bundle cidiag2-pw-14e80a6.cjs (1500 / 3000 / 30000, load 3.45): zeroSlope 14, posSlope 0, maxE 25 at "[", notAffine 200. This is the 14 that QE and BA/PM measured; it is the bundle (yaml.ts equal to main's), not the committed test, that was counted. The committed test passing with grew = [] is shown in the T3 and T4 runs (B2 passed).

T3 (criterion 4). Command as in the ticket with --coverage.thresholds.lines=0, `-t "the bound per byte"`, taskset -c 4,16 (cpu4 siblings 4,16, 3.29 GHz max; cpu5 siblings 5,17), base worktree detached at 2f28161, head = the branch worktree, suite lock held, reporters default + json (no skip guard, timing probe only). B2's duration from the JSON assertionResults:
- base1: 52482 ms (wall 57.0 s), load 2.77 to 2.72
- head1: 8040 ms (wall 12.0 s), load 2.72 to 2.61
- base2: 52456 ms (wall 56.4 s), load 2.61 to 2.03
- head2: 8164 ms (wall 12.2 s), load 2.03 to 1.87
Medians: base 52469 ms, head 8102 ms. Ratio 0.154, at most 0.25. PASS (6.5 times less; QE measured 6.4).

T4 (criterion 5). dev118-concurrent.sh is a copy of cidiag2-concurrent.sh with two declared changes: WT (my worktree) and S (my scratchpad, so QE's evidence is not overwritten); the lock is taken by my wrapper, same lock directory and mkdir semantics, instead of inside the script. CPU list 4,5,16,17, the 10 files and the flags unchanged. Run 14:24:41 to 14:25:30, load 1.61 at start and 4.43 at end (1-minute average): exit 0, 10 files and 399 tests passed. B2 took 12367 ms. The last neighbour (cli/cap107-qe.test.ts) ended 14:25:30.09. B2's file ended 14:25:00.66. PASS (at most 30 s; QE base 69.98 s).

T5 (criterion 6). `git diff 2f28161 HEAD -- src vitest.config.ts .github package.json package-lock.json eslint.config.js` is empty. `git diff -w` on test shows only the O-1..O-6 lines (13 added, 4 removed, one file). The 120_000 timeout and the 1 MiB and 64 KiB `[` tests are unchanged (shifted by +9 lines).

T6 gate step 1 at the head, all exit 0: npm ci, `npx eslint . --ignore-pattern '.claude/'`, `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs`. Steps 2 to 4 not run (see STATUS). Full-suite test count at base and head: UNKNOWN - verify (the file's `it` count is equal, 15).

Deviation from the plan, declared. The base worktree is at <scratchpad>/dev118-base, because worktree isolation refused a path under the shared checkout.

Not checked: the full gate (vitest with guard reporter, N, skip-integrity, npm test alone) and B2's duration in the gate JSON, against the 63 s base figure; the CI legs (criterion 9); the owner's sign-off.
