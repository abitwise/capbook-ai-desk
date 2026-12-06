---
id: 20261130T165512Z-software-engineer-decision-232e8c3f
kind: decision
by: software-engineer
at: 2026-11-30T16:55:12.594Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-094
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:287d61b4209ef193b170ed4ff0a86c2b0c05779f047416c4603634cb1caaa043
---

Software Engineer cap-103-dev (senior): CAP-103 P4b Parts A and B built on branch grugops/ticket-to-pr-CAP-103 off CAP-094 8333e22, per Tech Lead note e028c3e3 (addition order, spy entries, pins). Status: BLOCKED at the gate on one item (G below): an at-budget calibration child is SIGKILLed by the 10 s timer under full-suite load. Nothing was loosened.

## Heads and commits
- Final head ac9a4ac. Head before B-3: b819531.
- 198fbda red: P4b counter table, order, pins (criteria 1, B1, B2) + signed A-1, B-1, B-2.
- 5c889de red: first-error rules (criterion 3), children (criteria 2, 6, B3) + signed A-2, A-3.
- 1a5f48b fix: weights a to e (yaml.ts PARSE_WEIGHTS, parseWork).
- d84de1d fix: part f, firstErrorParse (yaml.ts); parseBook no longer calls parseDocument.
- 48ccd3d guards: differential (criterion 4), NFR-14 (criterion 9), writer pins (criterion 8), diff-qe comment.
- 42c0599 calibration (criteria 7, B4), new parse-work-calibration-p4b.test.ts.
- b819531 BOM atom escaped (invisible-chars guard).
- ac9a4ac B-3 ALONE, labelled OWNER SIGN-OFF PENDING.

## Red first (at 8333e22 src)
- T1: parse-work-p4b + parse-work + parse-work-qe: 71 failed, 12 passed.
- T2: yaml-first-error + yaml-unique-keys-option: 6 failed, 15 passed.
- T2 children: 7 failed, 1 passed. close-80 1048560 B: SIGABRT heap OOM. close-line 1 MiB: SIGKILL at 10 s. Alias n: alias reason, not P4. B3 b-e: ok:true.
- The passing child is close-line at 64 KiB, as the ticket expects.
- A-2 parse-work-read: 2 passed at base and after, as the TL said.
- After the fixes, the only red left is the B-3 line on b819531: fast-check seed 9494, "[" counts 135 > 110.

## Existing-line changes (all owner-signed, f620ae8d item 4, unless marked)
- A-1 parse-work-qe.test.ts. Alias row :35 comment, :36 title ("an alias is ws, in flow mode inside a flow seq" -> "an alias adds the flow alias weight inside a flow seq"), :39 sum 156 -> 426. Pins :114-117 (156/156/141 at 156/155/140) -> 426/426/361 at 426/425/360. Why: weights a+b+e; the claim "at the budget is not over, one under is" is unchanged.
- A-2 parse-work-read.test.ts. Header :1-10 and the hoisted :29. The vi.mock parseDocument wrapper :31-48 becomes vi.spyOn(Parser.prototype, "parse"). It calls through with the same counters and the same >1 MiB throw.
  - The comments :188, :206-208 now name yaml's Parser. Control title :223 "...sees parseDocument" -> "...sees yaml's Parser".
  - Values :189, :209-210, :230 unchanged.
  - New non-assertion lines: `import { Parser } from "yaml"`, and a comment plus an eslint-disable-next-line for @typescript-eslint/unbound-method on the captured original.
- A-3 yaml-unique-keys-option.test.ts. Header :1-4; import :6 (parseDocument) removed. Mock :9-12 becomes a Composer subclass that records its options through a hoisted vi.fn.
  - U1: :16 spy, :21 toHaveBeenCalledTimes(4) kept, :23 call[1] -> call[0] toMatchObject({ uniqueKeys: false }).
  - Red at base (0 calls).
- B-1 parse-work.test.ts.
  - Header :1-6. OPEN [30,110] -> [55,110]; added LINE 22 and BARE 65.
  - Deviation: no ALIAS or d constants. No row of that table uses them, and an unused const fails lint. Their rows are in parse-work-p4b.test.ts.
  - TABLE: 15 rows gain BARE (and LINE for "|\n  x\n"). The |-header row is retitled.
  - :306 -> [107,159,122,259,386,446,366,36,252,382,144,30,137,137,122,0].
  - :312-313 "15, 45, then 135"/135 -> "15, 70, then 160"/160.
  - :317 parseWork("a\n",42)=42 -> parseWork("a\n",107)=107. :318-319 unchanged.
  - :330-335 -> x1310719 = 144179115; x1310720 = 144179225 (crossing at the end-of-text addition); x1310721, x1310800 and the explicit budget = 144179270. One expect added.
  - :366-374 -> 115343385 and 7208985, titles spelled 15 + 55 + 110 x (n-1) + 65.
- B-2 parse-work-qe.test.ts. Header :1-7. CRLF 159 -> 181; "---\na\n...\n" 102 -> 167; "%YAML 1.2\n---\na\n" 102 -> 167; "\"a\nb\"\n" 42 -> 129; depth-2 reset 467 -> 492; doc start in flow 257 -> 412; "]][a]\n" 168 -> 258. Comments re-spelled. BOM row 60 unchanged.
- B-3 NOT SIGNED (ac9a4ac alone): parse-work.test.ts:378 title + :386-388.
  - The bound 110 * byteLength(text) becomes 110 * byteLength(text) + FIXED, with FIXED = 15 + (55 + 65 - 110) = 25 spelled out.
  - Seed, runs and alphabet are unchanged.
  - If the owner declines, drop ac9a4ac; b819531 then fails this one test.
- Comment only: the parse-work-diff-qe.test.ts:7-10 premise is corrected. parse-work-write.test.ts:8 "about 258846" is flagged, not fixed (rule 12).
- No other existing assertion changed. The suite shows the rest pass unedited: F1-F4, every reason/line test, CAP-094 calibration, write, diff-heap, order-qe, diff-qe, write-cap, cap074-qe, escape-source.

## Decisions and deviations
- firstErrorParse(text, lineCounter) returns {ok:false, code, line?} | {ok:true, doc}. It is exported for the differential test only (not in src/index.ts).
  - It uses composer.compose(filteredTokens, true, len).next().
  - The stop value is one module-level Error, caught by identity and only when an error is recorded.
  - onError is replaced through a typed cast.
- Rule (2) (doc-end before any document) and offset -1 are reached by no text under yaml 2.9.1. 300000 random atom texts were searched and the 110000-text differential saw 0 offset -1. Both are tested on the real token stream, filtered.
- Children size from counts spelled out from the ADR (the exported counter confirms them afterwards), so B3 and criterion 2 are red at base. Sized by the counter alone, base and fix would agree.
- Criterion 8: 15272191 bytes is the canonical a..z cash version (258835 rows, count 144178931; 258836 rows count 144179488), pinned. The writer builder's own k-version is 15336125 bytes, because its k rows carry "ZZMARK". Same counts.
- B2: the 8420 units at about 30000 bytes count at most 110/byte + 25; the worst is "[" at exactly +25.

## Differential (one local run, dist, fast-check)
- 110000 texts, 0 differences in code+line, toJS and range.
- Token alphabet: 50000 texts (seed 65), 11216 accepted.
- Line alphabet: 60000 texts (seed 66), 7510 accepted.
- Committed: 10000 each, seeds 10301 and 10302, 120 s bound each.

## B5 (count only, under P4 and P4b)
- Canonical block master of 4-field entries: 205676 entries, 13780292 bytes, count 144178891, the same under P4b (no b, d or e charge).
- JSON-flow master (CAP-010 instrumentsOf): 109226 entries, 6225883 bytes. Count 144178341 -> 144178431 (+90 = b 25 + e 65); 109227 entries count 144179751.

## Timings (Node 26.12.1, Linux, file alone; maxRSS MiB / wall ms). OVER 5 s = CI-timer risk.
- Children: alias n 66/290; alias n-1 1340/3645; close-80 63/158; close-line 1 MiB 62/130; 64 KiB 61/17.
- B3 parse / read: b 68/661 and 98/661; c 62/72 and 80/63; d 69/354 and 89/402; e 178/799 and 94/888.
- Calibration (37):
  - blank-block 968/1014
  - alias-flow 1349/3426
  - dq-short-lines 748/3347
  - close-80 84/1940
  - close-line 84/1950
  - tag-flow 1225/4034
  - tag-block 1095/5830 OVER 5 s
  - flow-in-block 1420/5029 OVER 5 s (highest RSS)
  - flow-error-lines 993/3101
  - x-lines 747/3349
  - dq-lines 788/3309
  - flow-lines 898/3014
  - alias-block 1256/4500
  - alias-lines 614/2504
  - anchor-flow 1364/4175
  - anchor-block 1256/6071 OVER 5 s
  - anchors-line 846/4679
  - blank-indented-block 1018/1236
  - literal-short 868/1177
  - folded-short 898/1246
  - plain-blank 379/735
  - nested-flow-closed 1363/3485
  - empty-flows 1317/4452
  - dash-lines 1125/4145
  - qmark-lines 1057/3990
  - compact-maps 935/3848
  - bad-indent 864/4005
  - doc-starts 84/1130
  - dq-long 652/887
  - dq-escapes 386/444
  - dq-and-aliases 1304/2926
  - blank-block-and-flows 1222/3479
  - literal-items 1147/5174 OVER 5 s
  - plain-items 1189/5610 OVER 5 s
  - empty-keys 1109/4913
  - cash-like 1283/7474 OVER 5 s
  - writer-cash 1306/7054 OVER 5 s
- None aborted or was killed alone. The calibration file alone takes 243 s.

## Gate at ac9a4ac (content), non-root uid 1000
- Pass: npm ci, lint, typecheck, build, check-licences, skip-integrity --skip-count 0 ("No findings").
- vitest --coverage: 4437 tests, 4436 passed, 1 FAILED, 0 skipped, 0 todo; lines 99.01%.
- G (BLOCKING): under the full parallel suite, an at-budget alias-list child (1340-1353 MiB, 3.1-3.6 s alone) is SIGKILLed by the 10 s timer. This happened in every full run, 4 of 4:
  - calibration alias-flow;
  - criterion 2 n-1;
  - in one run also qmark-lines and writer-cash.
- Load peaked at about 22 on 24 cores with 6-8 heavy children at once. More than 15 GB of RAM stayed free, so this is CPU or GC contention, not the OS.
- Per the TL plan and the ticket, a kill stops the ticket for the Architect and Security/NFR (R2, R3). Timer, shapes and weights are unchanged.
- Options for them (not taken here):
  - run the heavy child files sequentially (a vitest project or fileParallelism change, outside this ticket's scope);
  - rule the timer.
- Note: alias-flow is also the at-budget shape with the least heap margin (about 1350 of 1536).

## Trial merge
- `git merge-tree` against local main 3b1fe93: clean.
- In a detached scratch worktree (removed afterwards; main ref untouched):
  - npm ci, eslint (CAP-100 rules), typecheck and build all pass;
  - test/build, test/lint and the light CAP-103 files: 41 files, 2513 tests passed.

Not checked: the full suite on the merged tree; Node 24.11 and macOS (R-103-2, UNKNOWN - verify); the optional F4 --stack-size=300 comparison of f against parseDocument (not run). Risk for a human: B-3 needs the owner's name before merge; G needs an Architect and Security/NFR ruling before the gate can be green.
