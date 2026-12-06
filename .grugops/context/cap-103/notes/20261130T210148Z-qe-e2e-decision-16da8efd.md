---
id: 20261130T210148Z-qe-e2e-decision-16da8efd
kind: decision
by: qe-e2e
at: 2026-11-30T21:01:48.521Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - NFR-15
  - ADR-0001
supersedes: 
seal: sha256:d3760f18efd160ce70e2af430d783c98d097a3d82d9e93b87dc37fa46828ff3b
---

QE/E2E cap-103-qe2: re-check of CAP-103 (P4b) after dev round 3, on branch grugops/ticket-to-pr-CAP-103. Reviewed ec8124b (afd0bb6 G2, 1e66568 G3, a6f4597 calibration, ec8124b part g plus the three owner-signed lines; owner note 510b0d69). QE head e363577 = ec8124b + 1 QE test commit. Node 26.12.1, Linux. Every probe ran under `timeout`. Every at-budget parse ran alone in a child capped at --max-old-space-size=1536 with a 120 s SIGKILL, one at a time. No `Node.toString()` was called.

## Verdict: FAIL (BLOCKED_NEEDS_FIX, route: Architect, then Security/NFR)
- G1-QE is closed. Every flow-nest shape (the listed ones and 30 more) completes at the budget under part g.
- G2-QE and G3-QE are closed. The diff is clean, and the writer pins and B-3 are unchanged.
- G5-QE (new, MEDIUM; the owner owns the rating): explicit-key block nests `? ? ... ? a` abort on heap at the budget.
  - This refutes the ticket's Value line ("No command aborts on heap").
  - It also refutes the gf-arch73 path-A NFR-15 text that the owner approved: "Every shape measured at the budget completes". That text says "A shape found to abort re-opens this bullet".
  - It aborts the same way at the base 8333e22, so it is pre-existing, not a regression.
- Criterion 7's stop rule applies, so the ticket goes to the Architect. No weight, budget or shape was changed.
- CAP-103 is still a strict improvement over main.

## G5-QE (MEDIUM, pre-existing): block nests of explicit keys abort on heap at the budget
- Shape: `("? ".repeat(d) + "a\n").repeat(n)`, at the largest n with parseWork <= PARSE_WORK_MAX. n+1 is over in every case.
- Every completed run is refused by K1 ("a map key is a list or map", line 1). K1 runs only after compose, so the composed tree is built first.

  | d | n | bytes | result at ec8124b (src = e363577) | base 8333e22 |
  |---|---|---|---|---|
  | 2 | 731874 | 4391244 | K1 L1, 1464 MiB, 7.0 s | |
  | 4 | 392858 | 3928580 | K1 L1, 1573 MiB | |
  | 8 | 203930 | 3670740 | K1 L1, 1650 MiB | |
  | 16 | 103950 | 3534300 | heap abort (SIGABRT) | heap abort |
  | 32 | 52486 | 3464076 | K1 L1, 1643 MiB (at the edge) | |
  | 64 | 26372 | 3428360 | heap abort, 2 of 2 runs | heap abort |
  | 128 | 13218 | 3410244 | heap abort | |
  | 256 | 6617 | 3401138 | heap abort | |

- Where the memory goes, at d=64:
  - yaml's Parser alone, keeping the CST: 1045 MiB, ok.
  - firstErrorParse (compose): heap abort.
  - So the Composer under-charged: per level, `?` 70 plus ws 15 pays for a BlockMap, an item, a YAMLMap, a Pair and an empty value Scalar.
- Not reached by 1 MiB inputs (C3(b) and CAP-010's 1 MiB condition unaffected): d=64 at 1048450 bytes gives K1 L1 at 602 MiB; d=256 at 1048560 bytes gives K1 L1 at 636 MiB.
- Who can reach it: a hand-placed book file under the 16 MiB read bound. Availability only. It is refused anyway once composed (K1).
- Variants:
  - `- ? ` alternating, d=64: K1 L1, 1630 MiB.
  - `? &a ` with anchors, d=64: K1 L1, 1452 MiB.
- Not committed as a test: it is red on the product, and the fix belongs to the Architect. Ideas for the Architect, not rulings:
  - a block-mode qmark weight that pays for the empty value;
  - or a K1 refusal before compose, at token level, when a `?` is followed by a node indicator at depth 0.
- Repro: scratchpad qe103c-probe.mjs `<dist> blk-qmark-64`.

## G6-QE (LOW, pre-existing): block dash nests complete, but with less margin than the calibrated worst
- Shape: `("- ".repeat(d) + "a\n").repeat(n)` at the budget. All complete:
  - d=4: 1422 MiB
  - d=8: 1589
  - d=16: 1614
  - d=32: 1622
  - d=64: 1625
  - d=128: 1648 (27.1 s, GC thrash)
  - d=256: 1651, 3 of 3 runs at 1641 to 1652
  - d=512: 1651
  - d=1024: refused not valid YAML L1
- Variants at d=256, all ok:
  - empty end: 1650
  - CRLF: 1654
  - `[]` end: 1652
  - d=8 with empty end: 1608
- Margin (the Architect's cap test): d=256 aborts at a 1280, 1408 and 1472 MiB cap, and completes at 1504 (1607 RSS).
  - For comparison, `- [a]`, the calibrated worst, and the G1 d=8 nest complete at 1280 (d=8: 1316 RSS).
  - So block dash nests are the tightest measured shape that completes. A slower CI leg, or Node 24.11, could abort them: `UNKNOWN - verify`.
- The CAP-094 calibration holds only `- - -` (d=3).
- Same root as G5 (block nests). Fix them together.

## (1) G1-QE closed: part g holds on the flow class
At the budget with g, each line gives n, the result, maxRSS in MiB and the wall in s:
- G1-QE shapes:
  - d=8: 100403, ok, 1421, 13.3
  - d=10: 81181, ok, 1425, 13.5
  - The calibration file runs d=2..8, 16 and 32 in the gate.
- Not on any list:
  - `- &a [` × 32 nests: 1513. At a 1408 cap: ok, 1401.
  - the same empty: 1488
  - in a flow list: 1497
  - `- &a [...]` d=8: 1510
  - anchors on empty flow entries: 1360
  - `- [[[[[[[[:]]]]]]]]`: 1442
  - `- [a: [a: ... ]]` × 8: 955
  - `[:,…]`: 849
  - `[: ,…]`: 929
  - `[?,…]`: 869
  - `[{},…]`: 1046
  - `[[[]],…]`: 1185
  - flow map with distinct keys `{k: [a], …}`: 957
  - the same with 8-level lists: 1281
  - the same with duplicate keys: duplicate L1, 1157
  - `{k: []…}`: 702
  - `- {a: [[[[[[[[a]]]]]]]]}`: 1202
  - `- [{[a]}]`: K1 L1, 1209
  - `- [{a: [a]}]`: 1090
  - `- [{a: [{a: …}]}]` × 4: 973
  - `[{a: [b]},…]`: 987
  - `- !a [` × 8 tags: tags L1, 1280
  - comments between every close, `[[[[[[[[a #c\n] #c\n]…`: 1213
  - comment lines:
    - in the prelude: 489
    - trailing: 1039
    - inside `[`: 869
    - between items: 1120
    - before a map value: 1049
  - blank prelude: 389
  - `[a, #\n…]`: 1149
  - one long line `[[a],{b},…]`: 1197
  - one long line of 16-level nests: 1411
  - CRLF:
    - `- [[[[[[[[a]]]]]]]]\r\n`: 1421
    - a multi-line CRLF flow list of 8-level nests: 1397
  - indented multi-line flow: 1359
  - multiple documents (nest-8 items, then `---`): MULTIPLE at line 100404, 1282
  - `--- [` + d=8 list + `...`: 1395
  - JSON-style `{"k": [[[[1]]]]…}`: 1160
  - `- - - - [[[[a]]]]`: 1407
- Highest flow-class maxRSS: 1513 (anchored nests). Every flow shape completed.

## (2) G2-QE closed: the fail-closed check
- The code matches the ruling: error before warning, line from `pos[0]`, run only after held, first and warning.
- On real yaml 2.9.1 it changes no outcome. I compared parseBook at e363577 with the same build with the one check line removed (`listed = undefined`), over 83000 texts (5 generators, seeds 1032 to 1034, the previous round's generators): 0 differences.
- Under the simulated yaml (the Composer ignores later onError assignments):
  - texts accepted that today refuses (fail open): 0;
  - texts refused that today accepts: 0;
  - premise: without the check, the 8 known texts were accepted; with it, all were refused.
- INFO: under the simulation, the reason or line differs from today's in 8243 of 63000 texts. The parse no longer stops at the first error, and yaml's list is not in offset order, so it can give MULTIPLE_DOCS at a later line, or "not valid YAML" instead of the tag reason.
  - The ADR rule ("refuse with the first entry") holds.
  - yaml-fail-closed.test.ts's header says "parseBook must then refuse every text with today's reason and line". That is true for its 16 texts, not in general. Comment only.
- New light test yaml-fail-closed-qe.test.ts (below). It is red when the check is removed (counterexamples `[` and `"multi\na: 1\n`).

## (3) G3-QE closed: the guard line
- heavy-files-qe.test.ts now reads every non-`*.test.ts` file under test/ (38 files).
- Red probe: a temporary test/helpers file with `"--max_old_space_size=" + String(1536)` and a test/fixtures JSON with the dash spelling failed it, and named both files. Both were removed.
- Residuals (LOW, the Architect decides whether the definition covers them):
  - (a) `--max-heap-size=1536` is a V8 flag Node accepts. It gives a 1536 MiB heap limit (measured), and no guard regex reads it.
  - (b) a flag name split across a concatenation (`"--max_old_space_" + "size=…"`), as the guard file itself does.
  - (c) a `test/fixtures/**/*.test.ts` file is outside both lists. It is excluded from vitest, so it can only run if imported.
  - The space form `--max-old-space-size 1536` is rejected by Node (measured).

## (4) Test integrity, 20b7fc6..ec8124b
- Merged CAP-094 lines:
  - only parse-work.test.ts :16 (CLOSE [6, 60]), :121 (title "(flow 60)") and :323 (366 to 416);
  - these are the three owner-signed lines (note 510b0d69), all in ec8124b.
- CAP-103's own files:
  - parse-work-p4b.test.ts: :21 CLOSE, and the literal list `[[a]]\n` and `{[a]}\n` 366 to 416 (now :439 and :440; the rows' texts are at :104 and :120, and their sums follow the constant);
  - parse-work-calibration-p4b.test.ts: additions only;
  - heavy-files-qe.test.ts: the guard line, an addition;
  - yaml-fail-closed.test.ts: new.
- No timer, timeout, seed or run count changed. No case was removed. The diff adds no skip, only, todo, runIf, skipIf or retry.
- B-3 (parse-work.test.ts:399-411, signed per the Orchestrator, note d5fea1ad) is untouched.
- INFO: ec8124b's subject and the src comment at yaml.ts:65 still say "owner sign-off pending". The owner signed afterwards, so this is stale wording only.

## (5) The writer pins and B-3: unchanged
- parse-work-write-p4b.test.ts, parse-work-write.test.ts and positions-diff-heap.test.ts are not in the diff, and they pass in the gate below.

## Tests added (QE commit e363577, one commit; no existing assertion changed; no owner line)
- test/core/model/parse-work-p4b-qe.test.ts (heavy, already in HEAVY_TEST_FILES, so vitest.config.ts is untouched): 6 at-budget children, each accepted, with n+1 over:
  - anchored 32-level nest, in items and in a flow list;
  - `- [[[[[[[[:]]]]]]]]`;
  - a CRLF multi-line flow list of 8-level nests;
  - a flow map of 8-level lists;
  - `- [{a: [a]}]`.
  - 180 s timeout each, KILL_MS 120 s.
- test/core/model/yaml-fail-closed-qe.test.ts (light, never skipped): under the simulation, ok-ness equals today's. 2 generators x 3000 texts, seeds 10341 and 10342.
- Both are move-safe: they touch no file that ec8124b touches.

## Gate at e363577
- npm ci: 0. lint: 0. typecheck: 0. build: 0.
- `timeout 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true`: exit 0.
  - 232 files, 4476 tests: 4476 passed, 0 failed, 0 skipped, 0 todo.
  - 4476 = the dev's 4468 + 8 QE tests (6 heavy, 2 light).
  - Lines 99.01%, statements 98.46%. The threshold (80) is unchanged.
  - Took 531 s.
- check-licences: ok. skip-integrity --skip-count 0: "No findings", exit 0.
- One full suite was run.

## Safety
- Probes ran sequentially, one heavy child at a time, with a 1536 MiB cap and a 120 s kill. Each batch ran under timeout 300.
- The scratch worktree qe103c is removed. No background process of mine is left (checked with ps).
- Evidence in the scratchpad: qe103c-probe.mjs, qe103c-stage.mjs, qe103c-g2.mjs, qe103c-r1.log, qe103c-g2.log, qe103c-gate/.
