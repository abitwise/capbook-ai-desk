---
id: 20261201T075400Z-software-engineer-decision-153ff06b
kind: decision
by: software-engineer
at: 2026-12-01T07:54:00.606Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:967478e78db51a02fdf68de961274063df0473f5369662723ecd4d63cfb9ffa8
---

Software Engineer cap-103-dev4: CAP-103 dev round 4 (path A, gf-arch75 section 10; part h owner-approved 2026-12-01, note d281df06). DONE. Branch grugops/ticket-to-pr-CAP-103, head 5b671b9 (base e363577). Not pushed. Node 26.12.1, Linux.

## Commits (in order)
- e0e4f44 fix(model): part h + its red-first unit table (parse-work-p4b.test.ts, 43 rows appended at the end of the file).
- 8f2e7cc test(positions): CAP-103's own five writer-pin literals (parse-work-write-p4b.test.ts :75, :110, :111, :115, :116).
- b342d46 test(model): calibration additions (11 shapes, parse-work-calibration-p4b.test.ts, appended).
- 1e7292a test(build): the two G3 guard lines (heavy-files-qe.test.ts).
- e6c8068 docs(model): yaml.ts:65 comment, part g "owner-approved 2026-11-30, note 510b0d69". Comment only.
- 5b671b9 fix(model): e0e4f44 left a raw U+FEFF in yaml.ts; invisible-chars.test.ts caught it in the first gate. Now a JS escape. No behaviour change.

## Decisions
- Constants: two named fields in PARSE_WEIGHTS, `nest: 30` and `nestQ: 50`. Not a pair, because every pair in that table is [block, flow]. No environment variable.
- Nest is part of the token's own addition, as in the prototype. The table's per-addition budget loop pins where it lands.
- Two deviations from the scratch prototype, both following the ADR text and yaml 2.9.1:
  - (1) The key's column is the column of its first token, anchor or tag included. yaml gives `&a k:\n- a` = {k: [a]}, so the list is a nested value: h adds 30, and the prototype added 0. yaml gives `k:\n&a j: v` = siblings: h adds 0, and the prototype added 30.
  - (2) A block-scalar body that ends in a line break ends its line: the key state resets. The lexer emits no line-end token after such a body. Example: `k:\n  j: |\n    x\n  l:\n  m: v` adds 30 only, where the prototype added 60.
  - Neither touches a file the core writes. The writer and master pins below equal the Architect's figures.
- BOM: no column width, because yaml's indent gives it none (`BOM-\n - a` = [[a]]). Spaces, line ends, comments, anchors and tags keep the pending indicator; any other token clears it. That includes the BOM, the document markers and the flow-error-end token at depth 0.

## Red / green
- Red at e363577 with the new table: 32 of the 32 nest rows failed. The 11 no-charge rows and the oracle "sums" row passed.
- Green: parse-work-p4b, parse-work and parse-work-qe 127/127.
- The per-byte maximum stays 110: B2 (8420 units, worst 25 at "[") and B-3 (parse-work.test.ts) pass unedited.

## Writer pins (measured with the test's own builder, then typed)
- countK 144179021; countK1 144179578; canonicalCount 144179021; canonicalCount1 144179578. All equal the ruling.
- Unchanged: 258835 rows (246064 + 12771 ZZMARK), 15336125 and 15272191 bytes.

## B5 (count only, dist at head)
- The canonical block master stays 205676 entries, 13780292 bytes, count 144178891 (205677 count 144179592). Its rows are maps in a flat list, so h adds nothing.
- The JSON-flow master stays 105240 entries, 5998681 bytes, count 144178911.
- This replaces the ADR's `UNKNOWN - verify` for B5.

## Calibration additions (1536 MiB child, 120 s kill, solved at test time; every n equals the Architect's)
maxRSS MiB in the final branch gate (in the run alone):
- ?x2 (n 583721, K1 L1): 1199 (1146)
- ?x16 (n 67468, K1 L1): 1155 (1156)
- ?x64 (n 16731, K1 L1): 1118 (1118)
- -x8 (n 164400, ok): 1322 (1331)
- -x64 (n 20488, ok): 1434 (1220)
- -x256 (n 5120, ok): 1416 (1438)
- `k:` then `?` (KQs-a-8, n 119156, K1 L3): 1322 (1364)
- `? k:` (QKcs-a-8, n 123230, K1 L1): 1333 (1333)
- `- k:` staircase 16 (DKs1-a-16, n 70745, ok): 1421 (1426)
- `-\n  -` staircase 8 (Ds-a-8, n 146821, ok): 1358 (1286)
- `k:` staircase 8 (Ks-a-8, n 112816, ok): 1249 (1260)

`? [a]` was already in the file as qmark-flow-keys.

Over 1280 MiB maxRSS: -x8, -x64, -x256, KQ, QK, `- k:` 16, `-\n  -` 8. All complete under 1536 with their pinned results. The highest in the gate stays `- [:]` at 1517. No 1280 MiB heap-cap runs were made in this round, so whether these shapes complete under a 1280 cap is `UNKNOWN - verify` here; the Architect's gf-arch75 1280 runs cover them. There was no abort and no new class, so the stopping rule's BLOCKED branch did not fire.

## G3 lines
- The regex also reads `--max-heap-size` (dash or underscore), with one assertion.
- otherFiles also reads test/fixtures/**/*.test.ts.
- Red probe: a temporary helper with --max-heap-size=1536 and a temporary fixtures *.test.ts with the dash cap passed the old guard. The new guard names both. The probes were removed.

## Test integrity
- No merged test line changed, and no owner-signed line (B-1, B-2, B-3, the three part-g lines) changed.
- CAP-103's own files: additions only, plus the five ruled literals and the one guard regex/filter pair.
- No skip, only, todo, timer, seed or timeout changed.

## Gate
- Branch at 5b671b9 (no skip-guard.ts on the branch, so the plain form). npm ci, lint, typecheck, build and check-licences all exit 0. `vitest run --coverage`: exit 0; 4531/4531, 0 failed, 0 skipped, 0 todo; lines 99.03%; 798 s. skip-integrity --skip-count 0: No findings.
- The first gate, at e6c8068, failed 1 test (invisible-chars, the raw BOM). That is fixed in 5b671b9.
- Trial merge of 5b671b9 into local main 7b4d95b, in a detached scratch worktree (removed after):
  - The only conflict was vitest.config.ts. It was resolved as main's skip-guard reporters and no-root setup plus the branch's HEAVY_TEST_FILES (identical to the branch) and projects (scratchpad dev103d-trial-vitest.config.ts).
  - The CAP-099 form exited 0: 7910/7910, N = 0. skip-integrity --skip-count 0: No findings. `npm test` alone exited 0 (7910/7910, 792 s).
- The suite lock was held for every full suite.

Not checked: the optional 542-shape sweep at 1/4 scale (not run), the 1280 MiB cap runs for the new shapes, Node 24.11 and macOS. CAP-010 criterion 26 under h is still due at CAP-010's merge-forward (gf-arch75).
