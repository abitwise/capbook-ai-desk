---
id: 20261130T193814Z-architect-design-decision-1a570400
kind: decision
by: architect-design
at: 2026-11-30T19:38:14.694Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-094
  - CAP-010
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:fc4ecada84bcdf0d4fe726a375aa1cda2c84803f38ea94281881aaeceda63063
---

Architect/Design gf-arch73. Answers CAP-103 QE (context `cap-103`, note 20261130T190159Z-qe-e2e-decision-dbaecaa6): G1-QE MEDIUM, G2-QE, G3-QE. ADR-0001 and ADR-0006 are amended, with lines marked "(gf-arch73)". The rule text is in ADR-0001 row "YAML parse work (P4)" part g, row "YAML pass order" ("Fail closed"), row "Heavy-child test harness" (7), and in Alternatives, Consequences and Rollback.

Method:
- CAP-103 head 20b7fc6, in a detached scratch worktree (scratchpad `arch73/`, now removed), with yaml 2.9.1, Node 26.12.1 and Linux.
- Every at-budget shape ran alone in a child at `--max-old-space-size=1536`, with a 120 s SIGKILL and the full `parseBook`. Each sweep ran under `timeout 300`.
- "With g" means `PARSE_WEIGHTS.close` changed from [6, 10] to [6, 60] in scratch src, then rebuilt. Nothing was committed.

## 1. G1-QE: the general rule and the fix
**Why nesting costs more.** I measured live heap after gc, per item, at 10% of the at-budget n:
- `blk-nest-d` is `- ` + `[`×d `a` `]`×d.
- Bytes per weight point:
  - d=1: 8.59
  - d=2: 9.55
  - d=4: 10.33
  - d=8: 11.08
  - d=16: 11.41
  - d=32: 11.59
- The budget's own rate at 1536 MiB is 1536 MiB / 144179200 = 11.17.
- The marginal cost per nested level is constant: 1413 B from d=8 to 16, and 1414 B from 16 to 32. Of that, the CST is 1061 B (yaml's FlowCollection, its item slot `{start, key, sep}`, and the `[` and `]` source tokens), and the composed YAMLSeq with its range and items arrays is 357 B. toJS adds 184 B.
- The weight per level is open 110 plus close 10, so 120 points, or 11.8 B/point.
- Depth adds nothing. What costs is a collection whose entry has no indicator to pay for it. The table pays for entries through a block item's dash and line end, a flow entry's comma, or a pair's colon. The first entry of a flow collection that is itself a collection has none of these.
- It is not specific to block items. At d=8, measured in B/point:
  - flow list `[` + `[[[[[[[[a]]]]]]]],`×n: 11.27
  - `? ` explicit keys: 11.24
  - `- k: ` map values: 10.93
  - empty nests `- [[[[[[[[]]]]]]]]`: 11.00
- At the head, the flow-list d=8 shape aborts at the budget (SIGABRT, heap OOM, 16.3 s). One level in a flow list, `[[a],…]` (9.39 B/point, not on any list), completes at the budget at 1550 MiB RSS in 9.8 s.
- Flow maps nested as `{a: {a: …}}` pay a colon and a scalar per level: 4.9 B/point.
- An unclosed nest has no close token. Part f stops it at its first error, and its CST alone is 7.7 B/point. At the budget with g, `- [[[[[[[[a` ×139979 is refused at line 2 at 1147 MiB.
- An unclosed `{` run that I first measured through yaml's raw Composer was killed at 120 s, because the raw Composer builds every error. Through `parseBook` it is linear: 64000 `{` took 0.4 s at 109 MiB.

**Ruling: part g (owner decision pending). A close in flow mode weighs 60, not 10.**
- What it charges: a `]` or `}` that leaves the depth above 0, which is exactly a collection closed inside a flow collection. A level then weighs 170, which is 8.31 B/point, under the `- [a]` rate of 8.59.
- Why 60: it is the smallest multiple of 10 that brings every measured family to the `- [a]` rate or below. 55 is the bare minimum (1413 / 8.59 = 164.5 points per level).
- Per-byte bound: a flow-mode close always follows its own flow-mode open, so a pair adds at most 170 for 2 bytes. The largest weight per byte stays 110, and B2 and B-3 pass unchanged with g.
- So no 64 KiB file and no 1 MiB input can reach the budget, and no outcome at 1 MiB or below changes.
- Rejected, with the measurements:
  - a depth-dependent open charge or a per-depth surcharge: the cost is constant per level, and any open above 110 breaks the per-byte bound;
  - a depth cap in block items: the class also lives in flow lists, keys and values; it would need d ≤ 3 and a new reason, and it leaves `[[a],…]` at 1550 MiB;
  - a first-entry rule: it needs parser state;
  - close 110: it refuses more files for no measured gain.

**Measured at the budget with g.** Each line gives the shape, n, the result, maxRSS in MiB and the wall in s.
- The G1-QE depths, all ok:
  - d=1: 586094, 1370, 5.2
  - d=2: 346584, 1407, 5.1
  - d=3: 246039, 1402
  - d=4: 190713, 1415
  - d=5: 155701, 1400
  - d=6: 131550, 1424
  - d=7: 113885, 1427
  - d=8: 100403, 1418, 4.9
  - d=10: 81181, 1420
  - d=16: 51566, 1426, 11.0
  - d=32: 26138, 1422, 12.7
  - d=64: 13159, 1424, 13.3
  - At the head, d≥8 aborts (QE), and d=6 and d=7 reach 1607 to 1614 MiB.
- The flow list `[[[[[[[[a]]]]]]]],`: 97418, ok, 1395. At d=32: 1426.
- `[[a],…]`: 497169, ok, 1328.
- `[{a},…]` inside `[`: 1187.
- `[{[a]},…]`: refused by K1 at line 1, 1151.
- `[[a, b],…]`: 1260.
- `- [[a], b]`: 1359.
- `? [a]` items: K1 at line 1, 1450, 6.7.
- `? [[[[[[[[a]]]]]]]]`: K1, 1320.
- `- k: [[[[[[[[a]]]]]]]]`: ok, 1396, 14.7.
- `- {a: …}` at d=8: 735.
- `- [[[[[[[[]]]]]]]]`: 1388.
- `- [[a],[[a],[[a],[[a],a]]]]` (nests with siblings): 1318.
- `- [[a],…×8]`: 1296.
- The tag list `[!a a,…]` at 901119 items: tag reason at line 1, 1221, 3.9.
- `- [a]` with CRLF: 1472, 15.2.
- `- [:]`: ok, 1480, 8.0. It is the highest measured, and g does not change it.
- Smallest heap cap: `- [:]`, `- [[a]]` and d=8 each complete under a 1280 MiB cap (1355, 1330 and 1346 MiB RSS), as does `- [a]`, the calibrated worst. At the head, `- [[a]]` needs a cap between 1281 and 1344 (QE).
- CAP-103's own calibration file with g: 37 of 37 passed (298 s, one child at a time). It covers the gf-arch65 and QE lists, the block cash-like rows and the writer's cash builder. A second run with an annotation reporter also passed 37 of 37 (244 s). Per-shape maxRSS in MiB with g:
- blank-block 966
- alias-flow 1331
- dq-short-lines 748
- close-80 84
- close-line 84
- tag-flow 1226
- tag-block 1098
- `- [a]` 1445 (the highest in the file)
- `- [a` 995
- x-lines 748
- dq-lines 787
- flow-lines 896
- alias-block 1250
- alias-lines 615
- anchor-flow 1358
- anchor-block 1231
- anchors-line 846
- blank-indented 1086
- literal 827
- folded 804
- plain-blank 379
- `[[…]]` closed 994 (n 848113, down from about 1.2M)
- `[[],…]` 1018 (n 720895, down from 961193)
- `-` lines 1126
- `?` lines 1056
- compact maps 948
- bad indent 887
- `---` 80
- dq-long 650
- dq-escapes 387
- dq plus aliases 1310
- blank block plus flows 1225
- `- |` items 1171
- `- x` 1198
- `x:` 1109
- cash-like rows 1275 (7.4 s, the slowest)
- the writer's cash builder 1312 (258835 rows, count 144178931, next 144179488).

maxRSS varies by about 75 MiB between runs: `- [a]` gave 1370 in one run and 1445 in the other. So the cap test below is the margin measure.

**Writer pins hold.** `parse-work-write-p4b.test.ts` passes with g:
- 258835 rows, 15272191 bytes, count 144178931;
- 258836 rows count 144179488.
- The cash writer keeps its limit. The core writes block style, whose only flow collections are an empty `[]` or `{}` at depth 0, closed in block mode. So no owner item arises from the writer.
- The canonical master is unchanged too: a 15.4 MB `stringifyBook` master counts the same, 147264694, under both weights.
- The CAP-010 JSON-flow stand-in moves from 109226 entries (6225883 bytes) to 105240 entries (5998681 bytes, 672 MiB). CAP-010 solves it at test time.

**What g refuses that parses today (owner).** Only hand-placed files near the budget, never a file the core writes:
- `[[a],…]` with 497170 to 600746 entries;
- `- [[a]]` with 346585 to 393932 items;
- JSON-flow masters with 105241 to 109226 entries;
- the deeper nests, which at their top sizes abort today.

## 2. Fix in place, not a narrowing merge (recommendation)
- CAP-103 gets one more dev round, size S:
  - g (one constant);
  - the G2 check;
  - the G3 guard line;
  - the moved test lines (section 5);
  - the calibration additions: d in {2..8, 16, 32}, the d=8 nest in a flow list, `[[a],…]`, `? [a]`, `- [:]` and `- [a]` with CRLF.
- Then a QE re-check and Security/NFR.
- Reasons:
  - (a) The owner has to act before the merge in either case, because B-3 has no name yet. g and its lines go in that same request. The narrowing path needs the owner twice: the C4 re-confirmation now, and g in P4c.
  - (b) g is measured on this head: 37 of 37 passed, and every depth completes.
  - (c) The Value line and NFR-15 "Closed by P4 and P4b" become true for every measured class.
  - (d) CAP-010's 1 MiB condition is met with or without g. CAP-010 waits one round. Its merge-forward re-probe (Security note b7971303) is due anyway, because the head moved after ce32f65.
- Fallback, if the owner declines g or wants CAP-010 first:
  - CAP-103 merges without g. It is a strict improvement, because the shape aborts at 8333e22 too.
  - **The owner must then re-confirm the C4 MEDIUM acceptance by name for collections nested in flow collections. It was given as "MEDIUM until CAP-103 lands", and that no longer closes the gap.**
  - The Value line and NFR-15 take the narrowing text.
  - P4c carries g, the G2 check and the guard line, with the C3 deadline: before the first unattended book-reading ticket is pulled.

## 3. G2-QE: the fail-closed check, in CAP-103, within the rules
- After step 3, if `doc.errors` or `doc.warnings` is not empty, refuse with the first entry, an error before a warning. The code maps to its reason as in step 3. The line is `lineCounter.linePos(pos[0]).line`.
- On yaml 2.9.1 both lists are always empty, so no file changes outcome.
- Measured with QE's simulation of a yaml that ignores the callback, on 16 texts:
  - without the check, 8 refused texts were accepted;
  - with it, every text gave today's reason and line (0 differences).
- Test for the ticket: the simulation (`Object.defineProperty` on `Composer.prototype.onError`, restored after) over QE's list. Each text gives today's result.

## 4. G3-QE residuals
- Ruled: the guard also reads every non-`*.test.ts` file under `test/` and fails if one carries a heap-cap spelling. On 2026-11-30 none does, at 20b7fc6 and at CAP-010 6892f04. The line goes in CAP-103's own guard files, so it is not a merged line.
- Accepted at LOW:
  - an uncapped child, which is not NFR-15 evidence;
  - `worker_threads` `resourceLimits`, which no test uses.
- QE checks new spawn sites at review.

## 5. Pins that move (line numbers at 20b7fc6)
Owner's name needed. These are merged CAP-094 lines, and B-1 signed only the values of b to e:
- `test/core/model/parse-work.test.ts:16` (line 16 at 8333e22, outside every signed range): `const CLOSE = [6, 10] as const;` becomes `[6, 60]`.
- `:121` (line 115 at 8333e22): the title "nested open (flow 110) and nested close (flow 10)" becomes "(flow 60)". The `[[a]]\n` sum moves from 366 to 416 through the constant. It is the only row that reads `CLOSE[F]`.
- `:323` (line 306 at 8333e22, inside B-1's range 285-308): the measurement-4 literal for `[[a]]\n` moves from 366 to 416.

No owner name needed:
- `test/core/model/parse-work-p4b.test.ts:21`, CAP-103's new file: `CLOSE` becomes [6, 60]. Its rows at :104 (`[[a]]\n`) and :120 (`{[a]}\n`) follow, 366 → 416.

Unchanged, measured with g:
- `parse-work-qe.test.ts` (B-2);
- B-3;
- the B1 pins;
- criterion 5;
- the writer pins.

Still owed, unchanged: B-3 (`parse-work.test.ts:399-411`) needs the owner's name.

## Owner items
1. Rule part g (close in flow mode 60), which refuses the hand-placed classes in section 1. The Architect recommends approval.
2. Sign the three merged lines in section 5 by name. They apply only if g is approved.
3. B-3, still pending.
4. Only on the fallback path: re-confirm C4 MEDIUM for the G1-QE class.

## NFR-15 text (the Orchestrator applies it; the file is at 8190 of 8192 bytes, so this replaces text rather than adding to it)
- **Target, instruments bullet:** replace "The CAP-010 JSON-flow stand-in is then at most 6225883 bytes." with "The CAP-010 JSON-flow stand-in is then at most 6225883 bytes (5998681, 105240 entries, under P4b part g; gf-arch73)."
- **Known gap bullet, path A (g merges):** replace everything from "(gf-arch65) **Narrowed by CAP-094, not closed.**" up to, but not including, "(gf-arch57) K1 closes" with:
  "(gf-arch73) **Closed by P4 and P4b (owner-approved <date>)** when CAP-103 merges parts a to g (ADR-0001 row "YAML parse work (P4)"). Every shape measured at the budget completes under 1536 MiB, the highest at 1480 MiB RSS (`- [:]`). That includes the CAP-094 QE shapes (note 633b2ee1) and the CAP-103 QE shapes (note dbaecaa6, collections nested in flow collections). Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix. A shape found to abort re-opens this bullet. "
- **Known gap bullet, path B (fallback):** the same span becomes:
  "(gf-arch73) **Narrowed by CAP-094 and CAP-103, not closed.** Every shape measured at the budget completes, except collections nested in flow collections (CAP-103 QE note dbaecaa6: `- [[[[[[[[a]]]]]]]]` items at 8 levels or more, and the same nest in a flow list). They are pre-existing on main, and no input of 1 MiB or less reaches them. The owner re-confirmed the MEDIUM acceptance for this class on <date> (C4). The bullet becomes "Closed by P4 and P4b" when part g (ADR-0001 P4 row, ticket P4c) merges, before the first ticket that runs a book-reading command unattended is pulled. Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix. "
- The replaced history goes to `memory-bank/plans/archive/nfr/NFR-15-history.md`.

## Within the rules or needs the owner
- Within the rules:
  - the G2 check;
  - the G3 guard line;
  - the calibration additions;
  - the CAP-103 own-file line.
- Needs the owner:
  - g (a refusal class);
  - the three merged lines;
  - B-3;
  - the C4 re-confirmation, on the fallback path only.

## Evidence
Scratchpad files, not committed:
- `arch73-shapes.mjs`, `arch73-heap.mjs` and `arch73-heapchild.mjs`: live heap per item;
- `arch73-book.mjs` and `arch73-bookchild.mjs`: full `parseBook` at the budget;
- `arch73-g2.mjs`, `arch73-master.mjs`;
- logs `arch73-b1.log`, `arch73-b2.log`, `arch73-b3.log`, `arch73-cal60.log` and `arch73-cal60.json`.

No `Node.toString()` was called. The heavy children ran one at a time.
