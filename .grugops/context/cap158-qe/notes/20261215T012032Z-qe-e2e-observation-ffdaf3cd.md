---
id: 20261215T012032Z-qe-e2e-observation-ffdaf3cd
kind: observation
by: qe-e2e
at: 2026-12-15T01:20:32.026Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - CAP-112
  - 5335f2b4
  - grugops/ticket-to-pr-CAP-158
  - 594d6c65
  - 337497c3
  - d4ec2d41
  - dd7078f5
  - ffd71ccf
supersedes: 
seal: sha256:4c4680760c9e9feb42890f8c37c15db36e54d1cea7da2a96efbcf9710548ac0e
---

**cap158-qe evidence (qe-e2e), 2026-12-15T01:20Z. Commands and results as they ran.** Candidate 5335f2b4 (grugops/ticket-to-pr-CAP-158), base 2b6378da, local main 891e5e59. Between base and main, `git diff -- src test scripts vitest.config.ts package*.json .github` is empty (docs and plans only). QE worktree /tmp/capdesk-cap158-qe (detached, `taskset -c 0 npm ci`, Node v26.14.0). Scratch dir: /tmp/claude-1000/s/316987055407/scratchpad/cap158-qe. Every vitest run was single-file: `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no coverage, suite lock not touched. gate-cap159 was sharing core 0 the whole time (load 1.7-2.5).

**1. T recomputed by CAP-112 criterion 3: max(4 x alone max, 2 x hosted max), rounded up to the next 5000, at least 10000.**
- Alone maxima: recomputed from the 30 raw JSONs in cap158-dev/alone/E-*-r*.json at base 2b6378da. All passed, rc 0, load 1.85-2.66. They match SUMMARY.txt: E-1 238, E-2 93, E-3 259, E-4 135, E-5 171, E-6 248.
- Hosted maxima: re-extracted by exact file and title from ci47-fix mac.jsonl (run 49354768609) and mac2.jsonl (run 49391720817). CAP-159's fixed-parser re-parse (cap159-dev/out/r1mac.cand, r2mac.cand) gives identical rows, so no row of the six hides behind the MISMATCH.
  - E-1: 3176 (run 2; run 1 2420)
  - E-2: 2856 (run 2; run 1 1029)
  - E-3: 3220 (run 1; run 2 2842)
  - E-4: 2687 (run 2; run 1 1605)
  - E-5: 2555 (run 2; run 1 803)
  - E-6: 2506 (run 1; run 2 2315)
- Older macOS legs (qe112 48060265482, 48105952872a1, 49029758105, 49172645409; 49155709882) are all at most 2119 ms. `gh run list --branch main` at 01:16Z shows no run after 49391720817.
- Ubuntu rows:
  - run 2 (cap144-qe ubu2.jsonl): E-1 650, E-2 533, E-3 676, E-4 418, E-5 364, E-6 709. This resolves the ticket's UNKNOWN.
  - run 1: 730, absent (<300), 727, 685, 392, 748.
- Sums:
  - E-1: max(952, 6352) -> 10000
  - E-2: max(372, 5712) -> 10000
  - E-3: max(1036, 6440) -> 10000
  - E-4: max(540, 5374) -> 10000
  - E-5: max(684, 5110) -> 10000
  - E-6: max(992, 5012) -> 10000
- Local load data:
  - gate-cap158 in-suite: 249, 95, 273, 145, 156, 248.
  - TL's highest over 19 gates: E-6 962, which gives 1924.
  - Neither changes T.
- Declared `10_000` on all 6 equals the rule. No call is near 15000: that needs an alone time over 2500 or a hosted time over 5000.

**2. Hang checks at 5335f2b4 for E-1, E-2, E-4, E-5, E-6.** Method: `await new Promise(() => {})` injected as the first statement of the body. E-5's body is synchronous and was made `async`. The file ran alone and unfiltered, was restored with `git checkout -- <file>`, then the blob was checked against HEAD and `git status --porcelain` was empty after each.
- E-1 run.test.ts: 10009 ms, TestTimeoutError "Test timed out in 10000ms". 25/26 others pass, 0 skipped, rc 1, wall 18.5 s.
- E-2 out-of-band-write: 10010 ms. 36/37 pass, wall 18.6 s.
- E-4 compute: 10029 ms. 40/41 pass, wall 27.1 s.
- E-5 cap008-doctor-qe2: 10030 ms. 15/16 pass, wall 21.0 s.
- E-6 run-faults: 10003 ms. 16/17 pass, wall 20.8 s.
- E-3 (cap158-dev hang/SUMMARY.txt): 10019 ms.
- All six are within T +/- 2 s, so the timeout is read, and none came near the 300 s kill bound. Outputs: hang-E-<n>.log/.json/.diff in the scratch dir.

**3. Diff.**
- `git log 2b6378da..5335f2b4`: 6 commits in E order (bd60165b E-1, 7f094e29 E-2, 29937fa8 E-3, df0e9fda E-4, d0e02f51 E-5, 5335f2b4 E-6). Each touches 1 file, +1/-1, the single hunk `-  });` / `+  }, 10_000);` at closes 414, 371, 143, 816, 447 and 105.
- `git diff -w`: only those 6 pairs. Nothing outside test/. Empty for src, scripts, vitest.config.ts, package*.json, .github, tsconfig*, tools.
- TypeScript AST compare of every it/test call in the 6 files, for base..head and for each commit: exactly one call changes per commit (run 399, out-of-band-write 356, cap060-gap2 123, compute 793, cap008-doctor-qe2 423, run-faults 96). Each gains trailing arg `10_000` (from none), the body is byte-identical, no other call changes, and the start lines do not move.
- Base blobs 90da02bb, fb0a0ad5, 274fcbef, db7376c6, 7f54f288, 0e8d4e71 equal the ticket.
- vitest.config.ts has no testTimeout or hookTimeout, and none of the 6 files is on HEAVY_TEST_FILES.

**4. Trial merges** (`git merge-tree --write-tree`, all rc 0, no conflict):
- Onto local main 891e5e59: tree 59c09b3f, no common file. The 6 files equal the candidate blobs.
- Onto CAP-144 408e8b63: tree 055dcdd4. The only common file is run.test.ts, and the merged file carries both `}, 10_000);` at 81 (CAP-144 E-4) and 414 (CAP-158 E-1), with no other difference.
- Onto qe-CI47 c06023dc: tree d2560dae, no common file.
- Onto CAP-159 f0498cab: tree 39f3f0f1, no common file.
- Stack main + qe-CI47 + CAP-144 + CAP-159 + CAP-158: unreferenced commit-tree 9a93d199, every step rc 0. It changes no src/. On the stack, the 6 files differ from the candidate only by CAP-144's line 81.
- run.test.ts on the stack, single-file: 26/26 pass, 0 skipped (E-1 495 ms under core-0 contention). The worktree went back to 5335f2b4 with a clean status.
