---
id: 20261130T083414Z-software-engineer-decision-b2392363
kind: decision
by: software-engineer
at: 2026-11-30T08:34:14.007Z
verified_by: 
confidence: high
refs:
  - CAP-009
supersedes: 
seal: sha256:9ce846273f82848d1ffa7aa454a6f01feff2c13a8eba96294796ffa7942f35c8
---

Software Engineer (senior), subtask cap-009-dev5, 2026-11-30. Fix round on QE b66f1027 gaps G1, G3, G4. Test and docs only, no src change. Branch grugops/ticket-to-pr-CAP-009, 7f98d52 -> f4192cb (3 commits). Not pushed; main untouched.

## G1 MEDIUM, 37d55cc, test/core/book/read-memory.test.ts
- Lower bound `rise >= SIZE` -> `rise >= SIZE - 4096`, with a comment: rise is peak minus a base taken before the read; small ArrayBuffers alive at the base (Node's own) can be collected by a GC during the read, so under load the rise came 35 bytes short. The claim, `rise < 1.5 * SIZE`, is unchanged.
- Evidence, 30 busy loops on 24 cores, 5 runs of the file each: before 2/5 pass (3 fails, each 33554397 vs 33554432); after 5/5 pass.

## G3 LOW, d1fdd2e, test/core/book/step2a-cost.test.ts
- Measure: least of 3 process.cpuUsage() user+system per outOfBandScan, replacing median wall time. Bounds unchanged: (a) 2000 ms, (b) 300 ms. The chain check and escape regex run in-process and are counted in full; git children's CPU is not (spawnSync waits), stated in the header comment. Applied to (b) too through the one helper.
- Evidence, 60 busy loops, with --coverage, 5 runs: before 2/5 (fails at median 2141, 3040, 2419 ms wall); after 5/5. Measured under that load: (a) 680 and 685 ms CPU, (b) 17 and 21 ms CPU.
- Still catches the old step 2a: with escape.ts restored locally to ddee9d0^ (per-code-point loop), (a) 5656 ms CPU and (b) 962 ms CPU, both red. Restored; src unchanged on the branch.

## G4 LOW, f4192cb, docs/commands.md
- --approval row: "No command is gated yet" -> "Only `ledger adopt` is built and gated so far; each other command's ticket registers its own."
- positions diff: book checks now read "`NOT_A_BOOK`, then the out-of-band scan, whose findings become `OUT_OF_BAND_PENDING` warnings, then the config; see Book checks".
- Prettier realigned the global flags table (9 rows, padding only). No docs-guard test pins either line (grep of test/ for both strings: none); the cap009-qe docs guard and others stay green.

## Gate at f4192cb (worktree)
- npm ci ok (esbuild postinstall held by install-scripts policy); lint 0; typecheck 0; build 0.
- vitest run --coverage --coverage.reportOnFailure=true (load 23 to 16): 179 files, 3445/3445 passed, exit 0. Coverage: statements 98.29%, branches 94.84%, functions 99.72%, lines 98.88%. No load-sensitive rerun needed.
- check-licences ok; skip-integrity --skip-count 0: no findings, exit 0.

## Open
G2 (UX, ADR-0011 text) and G5, G6 (INFO) are not in this round; G2 routes to Architect and BA/PM per QE.

Not checked: the step2a bounds on a host other than this 24-core Linux box; CPU time under heavy SMT contention can still rise (680 ms at 60 loops leaves about 3x margin).
