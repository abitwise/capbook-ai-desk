---
id: 20261214T223454Z-qe-e2e-observation-cae8b7b2
kind: observation
by: qe-e2e
at: 2026-12-14T22:34:54.042Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - CAP-143
  - CAP-112
  - 408e8b63
  - grugops/ticket-to-pr-CAP-144
  - 9bcbf344
  - 56964ba6
supersedes: 
seal: sha256:ae76c207a5bafed6d5ab53c01a10a7060a5393deef6da27d0957e3fc167403e9
---

**cap144-qe evidence (qe-e2e), 2026-12-14T22:34Z: commands as run, results as seen.** Candidate 408e8b63 (grugops/ticket-to-pr-CAP-144), base f77493e4, local main 9bcbf344. QE worktree /tmp/capdesk-cap144-qe (detached, `taskset -c 0 npm ci`, Node v26.14.0). Scratch: /tmp/claude-1000/s/316987055407/scratchpad/cap144-qe. All vitest runs single-file, `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no coverage, no suite lock (light files only; gate-cap154 held the lock and shared core 0 throughout).

**1. T recomputed (CAP-112 criterion 3: max(4 x alone max, 2 x hosted max), round up to 5000, floor 10000).**
- Alone maxima, read from the R1 JSONs /tmp/capdesk-cap144-runs/c1/*.json (5 runs per file at 408e8b63, all rc=0, load 1.87-2.74): E-1 126, E-2 164, E-3 169, E-4 204, E-5 269, E-6 146 (largest of 28 rows). Gate-cap144 in-suite: 124, 170, 173, 208, 247, 149.
- Hosted maxima: the ticket table (20 macOS legs to 49172645409) and CAP-143's table, plus the two hosted runs on main since (49354768609 aadbce40, 49391720817 4df0d28f; macOS rows from ci47-fix mac.jsonl/mac2.jsonl, Ubuntu of 49391720817 parsed by QE with survey-timeouts.mjs). `gh run list --branch main`: no other run.
  - E-1 3255 (49172645409; later 2203, 2901): max(504, 6510) -> 10000.
  - E-2 3126 (49172645409; later 1453, 2142): max(656, 6252) -> 10000.
  - E-3 2904 (49172645409; later 1351, 1921): max(676, 5808) -> 10000.
  - E-4 2829 (49172645409; later 1959, 1893): max(816, 5658) -> 10000.
  - E-5 **2631** (49354768609, after the cut; table max 2604; 2398 in 49391720817): max(1076, 5262) -> 10000.
  - E-6 2913 (48060265482; later 1374, 1408): max(584, 5826) -> 10000.
  - Ubuntu 49391720817: every E-row 314-583 ms. Declared 10_000 on all 6 = rule. A row would need a hosted 5000+ or alone 2500+ to reach 15000; none is near.

**2. R2 hang checks at 408e8b63** (injected `await new Promise(() => {})` first in the body; sync bodies made `async`; E-6 hangs only the `quantity "NaN"` row; restored with `git checkout -- <file>`, `git status` empty after each):
- E-1 policy: 10011 ms TestTimeoutError "Test timed out in 10000ms", 40/41 others pass, rc 1, wall 21.4 s.
- E-2 inputs: 10008 ms, 2/3 pass, wall 15.0 s. E-3 inputs: 10011 ms, 2/3 pass, wall 15.4 s.
- E-4 run: 10023 ms, 25/26 pass, wall 17.3 s. E-5 doctor: 10008 ms, 46/47 pass, wall 48.0 s.
- E-6 cap015-qe2: 10018 ms, 31/32 pass, wall 24.6 s.
- All at T +/- 2 s; none near the 300 s kill bound. Outputs: hang-E-<n>.log/.json/.diff in the scratch dir.

**3. Diff** `git diff main...408e8b63`: 5 test files, +6/-5; `-w` shows only 5 `  });` -> `  }, 10_000);` and 1 `+    10_000,`. TypeScript AST compare (main vs 408e8b63, every it/test call in the 5 files): exactly the 6 signed calls change (policy 912, inputs 31 and 41, run 41, doctor 164, cap015-qe2 233), each gains one trailing `10_000`, every body byte-identical, no other call changed, call lines unmoved. `const TIMEOUT = 30_000;` intact (doctor line 55). Empty for src, scripts, vitest.config.ts, package*.json, .github, tsconfig*, tools. No testTimeout in vitest.config.ts; none of the 5 files on HEAVY_TEST_FILES (main).

**4. Trial merges** (`git merge-tree --write-tree`, all rc 0, no conflict): onto local main 9bcbf344 -> tree c4677823 (the 5 files equal 408e8b63's blobs; main has not touched them since f77493e4, no lockfile change). Onto grugops/ticket-to-pr-CI47 56964ba6 -> tree 0051eb65. Stack main + CI47 + CAP-144 -> tree be1e0b05. **Overlap with test/cli/cap128-*.test.ts: none.** CI47 edits cap128-qe, cap128-repeated-id and two cap133 files; CAP-144 edits none of them.

**Extra, merged tree** (commit-tree 3e67078a, unreferenced, worktree back on 408e8b63): the 5 files once each, 149/149 pass, 0 skipped. E-call times 280/412/403/530/1022/420 ms under core-0 contention (load 2.5-3.4). Candidate rerun under the same contention: doctor E-5 1292, run E-4 1317. So the rise is contention, not main's code. 4 x 1022 = 4088, T unchanged.
