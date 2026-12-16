---
id: 20261216T184823Z-software-engineer-observation-0e5f7c10
kind: observation
by: software-engineer
at: 2026-12-16T18:48:23.874Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - a6c897ba
supersedes: 
seal: sha256:e84e9e0086a897815f1d5907b37ad5000f2523c96f7b5f9cedd3c881100d662a
---

# CAP-030 fix for Security R1 and review F1 (cap030-fix2), head a6c897ba, base d010ae15

Plan: note 5ad1312b, followed as written (T1 to T5). No deviation, no scope widened. Worktree /tmp/capdesk-cap030, branch grugops/ticket-to-pr-CAP-030. Node 26.14.0. Every run under `taskset -c 0`, `--maxWorkers=1`.

## Commits
- 0a173c0c fix(CAP-030): src/core/model/escape.ts (textEscape runs joined, mdFence loop), test/core/model/escape.test.ts, test/core/model/md-escape.test.ts.
- a6c897ba test(CAP-030): test/cli/render-heap.test.ts.

## Red (old escape.ts at d010ae15)
- md-escape.test.ts: 1 failed, 7 passed. The new F1 test fails with `RangeError: Maximum call stack size exceeded` (200000 separate one-backtick runs, then a run of 7).
- escape.test.ts: 16 passed on old code. The identity tests are meant to pass on old and new: they prove the bytes, not the defect.
- render-heap.test.ts on the old build, `-t "(d)"` (the pattern is a regex group, so it matched every test; all four ran, 202 s): (a), (b), (c) passed including their new text-mode runs; (d) FAILED, child exit null, signal SIGABRT, "Ineffective mark-compacts near heap limit ... JavaScript heap out of memory" at 1522 MiB, 60.5 s into the child. Log: /tmp/claude-1000/s/504679386370/scratchpad/cap030-fix2/red-heap-d.log (scratch, not committed).

## Green (new escape.ts, built with npm run build)
- escape.test.ts 16/16 (3.6 s), md-escape.test.ts 8/8 (2.3 s).
- Other light files, one at a time, all pass: escape-source 11, canonical-escape 13, yaml-escape 12, test/cli/escape 6, render/blocks 47, cli/render 18, render-golden 22 (26.7 s), cap030-qe 22. `git status` clean after them: no golden file changed.
- `npm run lint` exit 0 (19 s), `npm run typecheck` exit 0, `npm run build` exit 0, `npx prettier --check` on the 4 changed files clean.
- render-heap.test.ts, whole file, under the suite lock (mkdir, owner file, EXIT trap; lock was free, released after): 4/4 pass, 134 s vitest duration, 2m14s wall. Command: `taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/render-heap.test.ts --maxWorkers=1 --reporter=verbose --reporter=json --outputFile=...`. Child heap limit 1536 MiB in every case.

| run | maxRSS MiB | wall ms | stdout bytes |
|---|---|---|---|
| (a) --json | 1433 | 25409 | 4997048 |
| (a) text | 1431 | 25646 | 4811455 |
| (b) --json | 1482 | 13638 | 1265 |
| (b) text | 1364 | 13107 | 595 |
| (c) --json | 1154 | 6449 | 10297954 |
| (c) text | 1139 | 6494 | 10205090 |
| (d) text | 1285 | 3536 | 67084564 |

Test wall: (a) 68.7 s, (b) 41.8 s, (c) 17.3 s, (d) 4.2 s.
- (d) master: 16773952 bytes (limit 16777216), parse count 67108815, 17th entry over the byte bound, each entry at most 1048576 bytes.
- (b) maxRSS 1482 MiB is higher than the 1381 the Security note (386fd2cb) recorded on ff4d977c for its --json run; maxRSS is process RSS, not the V8 heap, and it varies run to run. It is under the 1536 limit and nothing aborted. (a) 1433 was 1450. UNKNOWN - verify whether the 100 MiB is noise or from the new text run in the same test; the --json child is a separate process.
- (d) maxRSS 1285 MiB is above the plan's estimate of about 570 MiB for R1's shape; it passes under 1536 and the old code aborts. The RSS peak is the parse of the 16 MiB master, shared with `compute`.

## Byte-equality proof (output of textEscape unchanged for any input)
1. In the repo: the new describe in escape.test.ts compares escapeValue and escapeDocument with a test-local copy of the d010ae15 loop over the ADR ranges: every code point 0 to 0x10FFFF (lone surrogates included), every code unit 0 to 0xFFFF in 3 contexts (a_b, after U+D800, before U+DC00), fast-check 2000 runs over the three string kinds with all of C0 in the pool, and fixed cases (empty; member first, last, alone, twice; LF and tab beside a member). All pass.
2. One-off probe (scratch /tmp/claude-1000/s/504679386370/scratchpad/cap030-fix2/probe.mjs, not committed), old file from `git show d010ae15:src/core/model/escape.ts` against the new file: escapeValue, escapeDocument, quoteValue, mdInline and mdFence over every code point, every code unit in 3 contexts and 300000 random strings: 8053600 comparisons, 0 differences (23 s).

## Harness-line edit (needs QE/E2E approval in a note, AGENTS.md "Approvals")
In `CHILD` of test/cli/render-heap.test.ts, the only changed existing line. It loosens nothing: --json runs parse as before.
- Before: `if (r.code === 0) {`
- After: `if (r.code === 0 && argv.includes("--json")) {`
Without it the text-mode run would hit `JSON.parse(r.stdout)` on a block. The file header comment was also extended (comment text only: the (c) line ends with `;` instead of `.`, then (d) and the text-run paragraph are added). All other changes are additions. No existing assertion was changed, removed or skipped.

## Not checked
- No full suite and no gate run (T1) here; the ticket needs its normal gate.
- macOS: UNKNOWN - verify. Hosted CI not seen.
- Time of `escapeDocument` on text above U+007E is not re-measured here (plan table: 2854 ms on 8 MiB of U+0100).
