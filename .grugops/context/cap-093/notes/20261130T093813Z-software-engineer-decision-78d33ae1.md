---
id: 20261130T093813Z-software-engineer-decision-78d33ae1
kind: decision
by: software-engineer
at: 2026-11-30T09:38:13.542Z
verified_by: 
confidence: high
refs:
  - CAP-093
  - R2
  - K2
supersedes: 
seal: sha256:d5378bb9c3348ea2ecbabd9debfdf5be299219e28c3121368918e1c4c0bd167b
---

CAP-093 implemented by cap-093-dev (senior) on branch `grugops/ticket-to-pr-CAP-093`, from local main ca872fe (CAP-075 K1 in the base). Head aeb5641. Not pushed, not merged. Plan followed: TL note 2405c523, Architect gf-arch59 note 4f211da2 (C11a/C11b), and the board-note shapes from CAP-075 QE G3 and the Security re-review.

## T0
- `isCollection(pair.key)` (yaml.ts:172) and `function parseBookPasses` (yaml.ts:95) are both in the base. CAP-094 is not (no `PARSE_WORK_MAX` in src), so CAP-094 re-runs its calibration if it merges second.

## Commits (plan order, red first)
1. 9e478df test(model): six new test files, red at the base.
2. fb5cbf3 fix(model): src/core/model/yaml.ts only. `uniqueKeys: false` (trailing comment names ADR-0001 R2) lands in the same commit as the step-4 pass. DUPLICATE_KEY leaves REASONS. Exports `firstDuplicateKey` and `firstJsKeyClash` (doc comments say they are for the linearity test only). Adds a private `firstClash(doc, idOf)` (one Set per map, each key value read once, maps with fewer than 2 pairs skipped, the clash with the smallest range[0] kept) and `refuseAt`. K2 id is a typeof chain, not `String(unknown)`. One sentence added to the parseBook doc comment. CAP-094 seams untouched: the core-schema comment, the first two statements of parseBookPasses, `type Document` next to `type Node`, helpers at the end of the file.
3. 1a45628 style(test): prettier on three new test files (whitespace only).
4. 01e0c42 test(model): the L3 control timed out at the 5 s default under coverage and load in gate run 1. The reference quadratic check is now an index loop with no slice and compares the same keys; L3 and the L6 control declare 60 s. No assertion changed.
5. aeb5641 test(model): H3 logs its category counts (console.info). No assertion changed.

## Tests (new files only)
- test/core/model/yaml-key-passes.test.ts: C1 (17 rows plus 2), C2 (4, the declared class), C5 (13), C6, C7, C9, C10, C11a, C11b.
- test/core/model/yaml-key-passes-linear.test.ts: L1 to L5; L6 counts both passes on `"? [a]\n: 1\n"` x6553 (64 KiB), x100000 (1 MB), and `{[],...}` at 64 KiB and 1 MiB through a counting getter on `pair.key`, plus a quadratic control; L7 runs parseBook on the same four shapes in a child process (`--max-old-space-size=1024`, killed after 30 s, text sent on stdin).
- test/core/model/yaml-unique-keys-option.test.ts: U1 (vi.mock of yaml.parseDocument).
- test/core/model/yaml-duplicate-keys-property.test.ts: H3, seed 93, 3000 runs.
- test/core/book/key-clash-refusal.test.ts: B1 config, B2 state.
- test/core/positions/key-clash-version.test.ts: V0 fixture guard, V1, V2, W1, W2.

## Red evidence (commit 9e478df on the base src)
- 33 failed: C2 x4; C5 x13; the K2 half of C10; C11a and C11b (base gives line 3); U1 (the call had uniqueKeys true); H3 (property (b): "expected 4 to be 6", toJS dropped K2 keys); B1; B2; V0; L1, L2, L4 and L6 x4 (`firstDuplicateKey is not a function`); L7 for both 1 MiB shapes (child killed by SIGTERM at 30 s).
- Green guards at the base: C1, C6, C7, C9, the duplicate half of C10, L3, the L6 control, L5, L7 for the two 64 KiB shapes, V1, V2, W1, W2.

## Green evidence (fb5cbf3 and later)
- The six files: 69/69 passed.

## Quadratic guard numbers (bounded: timeout 60 s per case, `--max-old-space-size=4096`; probes scratchpad dev93-probe1.mjs and dev93-counts.mjs)
- 4096-key flat map: the duplicate pass reads key values 4096 times, the K2 pass 4096 (bound 8192). The quadratic reference reads them 16773120 times.
- Collection keys, `pair.key` reads per pass (both passes give the same count, exactly 2 per pair: 1 from yaml's visit and 1 from the pass): 6553 pairs (64 KiB) 13106; `{[],...}` 64 KiB, 21844 pairs, 43688; 100000 pairs (1 MB) 200000; `{[],...}` 1 MiB, 349524 pairs, 699048. The quadratic reference on the 64 KiB list-key map reads 21474180.
- Compose wall time with raw yaml, uniqueKeys false against true: list keys 64 KiB 100 against 190 ms; `{[],...}` 64 KiB 82 against 1480 ms; list keys 1 MB 939 ms against 51224 ms (RSS 425 MB); `{[],...}` 1 MiB 812 ms against more than 60 s (killed by timeout 60).
- parseBook end to end (L7 children, after the fix): 105, 105, 1306 and 1407 ms; on the base the two 1 MiB shapes were killed at 30 s. L5, 65536 keys (644250 bytes): parseBook ok in 449 to 467 ms (evidence, not asserted).

## Differential (H3, fast-check seed 93, 3000 runs)
- 0 counterexamples: 1277 files where yaml's first error is DUPLICATE_KEY gave the same reason and line; 1320 accepted files kept one JS key per pair; (a') held. 0.7 s.

## Gate (worktree, head aeb5641)
- `npm ci` 0; `npm run lint` 0; `npm run typecheck` 0; `npm run build` 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: run 1 (at 1a45628) had 1 failure, my own L3 control timing out at 5 s under load, fixed in 01e0c42. Run 2 (at aeb5641): 210 files, 4247 tests, 4247 passed, 0 failed, 0 pending, 0 todo. Coverage: all files 98.95% lines; yaml.ts 98.8% lines, 85.18% branches, with line 280 (the K2 id chain's unreachable `return undefined`, as the TL plan says) uncovered.
- `node scripts/check-licences.mjs` ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.

## Existing assertion changes
None. No existing test file was edited.

## Deviations from the plan
- The board notes added shapes, so L6 (counting) and L7 (child with kill timer) were added. L7 has a kill timer like CAP-075's M2: a bound, not a wall-time assertion, at 20 times the measured time.
- H3 uses 3000 runs with flow maps nested to depth 2 and asserts at least 300 files in each branch, so the property cannot pass vacuously.

Not checked: Node 24.11 and macOS (`UNKNOWN - verify`, the CI matrix covers them). Security/NFR review is still required before UAT. Whichever of CAP-093 and CAP-094 merges second re-runs CAP-094's calibration.
