---
id: 20261130T152616Z-tech-lead-decision-e028c3e3
kind: decision
by: tech-lead
at: 2026-11-30T15:26:16.384Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-094
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:8e20d42b71a8aa095c709cd9ccba6862f170df190b4b96c74687898d6e5e0cb4
---

Tech Lead cap-103-tl: the CAP-103 plan (P4b, Parts A and B together). Owner note f620ae8d ruled Part B yes and signed A-1 to A-3, B-1 and B-2 by name. Inputs: the ticket; ADR-0001 rows "YAML parse work (P4)" and "YAML pass order", and the ADR-0006 lines marked (gf-arch65); Architect 710abeed and its scratch prototype (arch65/pw2.mjs, sink.mjs, fuzz*.mjs); Security 4948babd (C3, C4); QE 633b2ee1; BA/PM d80aeb2b. I read the code and tests at 8333e22 in a detached scratch worktree. Only count probes ran (Lexer tokens on small strings; no parse).

## Verdict
- Score 11: F1 2, F2 1, F3 2, F4 2, F5 2, F6 2.
- Level senior; adapter `grugops-software-engineer-senior`; size L; one PR, not SPLIT_REQUIRED.
- One more existing line needs the owner's name before merge (B-3 below). Until it is signed, the ticket can be built but cannot merge.

## Factors
- **F1 = 2.** The files:
  - src/core/model/yaml.ts;
  - 5 existing tests: parse-work.test.ts, parse-work-qe.test.ts, parse-work-read.test.ts, yaml-unique-keys-option.test.ts, and a comment in test/cli/parse-work-diff-qe.test.ts;
  - about 6 new test files.
- **F2 = 1.** The ADR fixes the files, the rules and the pins, and the Architect's prototype exists. Two points are still open:
  - the order of the line-end addition is my choice (below), because the ADR does not fix it;
  - B-3 waits on the owner, and the test plan for that line depends on the answer.
- **F3 = 2.** The tags:
  - test integrity: 6 existing-line sites;
  - security and availability: NFR-15 heap bound, NFR-14 leakage, NFR-10 single error;
  - the shared reader contract.
- **F4 = 2.** The plan drives yaml's Parser and Composer and overrides `Composer.onError`, which yaml's types mark private. No precedent exists in the repo. The nearest is parseWork's Lexer pass at yaml.ts:85-142.
- **F5 = 2.** The tests cross layers:
  - unit tables;
  - fast-check differential and property tests;
  - store and read integration;
  - about 40 child processes at 1536 MiB;
  - new fixtures.
- **F6 = 2.** parseBook is the one YAML reader. Callers at 8333e22: config.ts:192, versions.ts:121, positions/version.ts:191, and store.ts:91 (parseWork). The CAP-010 branch adds instruments/master.ts:92, policy/check.ts:178 and policy/schema.ts:378.

## Order of additions (my call; the ADR does not fix it, and every ADR pin holds either way)
1. Each token adds its own weight as one addition, then the budget check runs.
   - A quoted token adds scalar, plus 22 per `\n`, plus d, as one addition.
   - A SCALAR marker adds scalar. Its body token then adds 22 per `\n` as a separate addition.
2. A `\n` or `\r\n` token at depth 0 then adds the line-end bare, 65 per node token, as a separate addition with its own check. This applies only when the line has no `-`, `?` or `:` at depth 0.
3. After the last token, the end-of-text bare addition runs, with its own check.

Effects:
- The over/under verdict does not depend on the order, because every addition is 0 or more. Only the value an early stop returns does.
- This order keeps parse-work.test.ts:318 unedited.
- The prototype pw2.mjs folds step 2 into the newline's own addition, so its early-stop values differ. The engineer follows this note.

## Spy entries (the ticket asks the Tech Lead to name them)
- **A-2: `Parser.prototype.parse`.** It is the one yaml entry that receives the text, and parseWork uses the Lexer only.
  - Install it with `vi.spyOn(Parser.prototype, "parse")` calling through, as F1 to F4 of yaml-parse-overflow already do. This replaces the `parseDocument` wrapper in the `vi.mock`.
  - The counters keep their meaning: calls, texts over 1 MiB (throw), and texts holding ZZMARK.
  - yaml's own `parseDocument` also calls `Parser.prototype.parse`, so the re-pointed test is green both at the base and after the fix. That proves the claim on both sides.
- **A-3 and criterion 3's options: the `Composer` constructor.** It is the one entry that takes the options.
  - Wrap it in the `vi.mock("yaml")` export as a subclass that records its options. A-3 keeps `toHaveBeenCalledTimes(4)` and `toMatchObject({ uniqueKeys: false })` on those calls.
  - The new criterion 3 test asserts `toStrictEqual` with exactly the four fixed options, and 0 calls to the `parseDocument` export.
  - Both are red at the base: yaml's own `parseDocument` builds its `Composer` internally, not through the mocked export.

## Signed lines, re-read at 8333e22 (they match the ticket's numbers; nothing has moved)
- **A-1, test/core/model/parse-work-qe.test.ts:**
  - the alias row at :34-40 (comment :35, title :36, sum :39);
  - the budget test at :113-117 (comment :114, pins :115-117).
  - Under a and b to e the row sums 426: \x02 15, `[` 55, `*a` 110, `,` 30, ws 20, `*b` 110, `]` 6, `\n` 15, line-end bare 65.
  - New pins: budget 426 gives 426; 425 gives 426 (the crossing is the line-end addition, 361 + 65); 360 gives 361 (the crossing is the last newline, 346 + 15).
- **A-2, test/core/positions/parse-work-read.test.ts:**
  - the header comment :1-10;
  - the hoisted spy :29 and the mock :31-48;
  - the (d) checks: `spy.calls` 0 at :188-189, and `spy.large` and `spy.marked` 0 at :206-210;
  - the control :223-231, whose `calls >= 1` is at :230.
- **A-3, test/core/model/yaml-unique-keys-option.test.ts:** the header :1-4, the import :6, the mock :9-12, and U1 :15-25 (:21 the 4 calls, :22-24 the options).
- **B-1, test/core/model/parse-work.test.ts:**
  - the header :1-6 and the constants :12-20. OPEN becomes [55, 110], and constants are added for alias [40, 110], line 22, bare 65, and d (4, free length 128);
  - the TABLE :37-269. 15 of 21 rows move (the probe gave these sums with a to e):
    - `a\n` 107;
    - `"a"\n` and `'a'\n` 107 each;
    - `[a, b]\n` 386;
    - `{a: 1}\n` 446;
    - `[[a]]\n` 366;
    - `{a: 1, ? b, - c}\n` 946;
    - `[- a]\n` 356;
    - `["a", 'b']\n` 386;
    - `[a]]\n` 252;
    - `- [a\n- b\n` 382;
    - `|\n  x\n` 144: the header is a bare node, and the body has one line;
    - `&x a\n` and `!t a\n` 137 each;
    - `﻿a\n` 122.

    Unchanged: `a: 1\n`, `- a\n`, `? a\n: b\n`, `]\n`, `# c\n`, and the empty text.
  - measurement 4 at :285-308. The values at :306 become 107, 159, 122, 259, 386, 446, 366, 36, 252, 382, 144, 30, 137, 137, 122, 0;
  - the early stop at :311-320:
    - :312-313 become "15, 70, then 160";
    - :317 becomes `parseWork("a\n", 107)` = 107;
    - :318 (41 gives 42) and :319 (117) stay as they are;
  - the default budget at :329-336:
    - `[` × 1310719 = 144179115, at most the budget;
    - × 1310720 = 144179225, over it, crossing at the end-of-text addition;
    - × 1310721 and × 1310800 = 144179270, with the explicit budget too;
  - criterion 5 at :366-376. 1048576 × `[` = 15 + 55 + 110 × 1048575 + 65 = 115343385, and 65536 × `[` = 7208985. The titles change with them.
- **B-2, parse-work-qe.test.ts:**
  - the header :1-7;
  - CRLF :13-19, now 181 (+22: the plain body `a\r\nb` holds a `\n`);
  - `---\na\n...\n` :20-26, now 167;
  - `%YAML 1.2\n---\na\n` :27-33, now 167;
  - `"a\nb"\n` :41-47, now 129;
  - flow-error-end from depth 2 :48-69, now 492;
  - a document start inside an unclosed flow :70-90, now 412;
  - `]][a]\n` :91-97, now 258.

  The BOM row at :98-104 stays at 60.

## NOT SIGNED: B-3, parse-work.test.ts:378-393, "property: every byte adds at most 110 weight points" (assertion :386-388)
- Under b and e a one-byte text counts over 110: `[` and `{` count 135 (15 + 55 + 65), and `*` counts 120.
- Measured with the prototype counter and fast-check 4.11, the same seed 9494 and 2000 runs: the property fails at run 29, counterexample `"["`.
- The worst excess over 200000 random texts from the same alphabet is 25 points.
- B-1 as signed names :366-374, not this property.
- Proposed change: `110 * Buffer.byteLength(text) + 25`, with the 25 spelled out in the test: one zero-byte document start (15) plus one unclosed depth-0 open with its bare (55 + 65 − 110 = 10). The seed, run count and alphabet stay. The claim stays "every byte adds at most 110", plus a fixed 25 per text.
- The owner must sign it by name before merge. If the owner declines, the ticket stops, because the owner-approved weights b and e make the line false.
- Related text nit (BA/PM, Architect): ticket B2 and ADR-0001 say 1 MiB of `[` counts "at no more than 1126.4 units". It counts 115343385, which is 1126.40024 units. The new B2 test pins the exact count and `<= PARSE_WORK_MAX`, never `<= 1126.4 * 102400`.

## Expected unedited (verify in the full suite; any other change stops for the owner)
- yaml-parse-overflow F1 to F4 (they mock `Parser.prototype.parse`, which f still drives).
- Every reason-and-line test.
- parse-work-calibration.test.ts (4 shapes, 120 s timer, the counts stay affine), parse-work-write.test.ts, positions-diff-heap.test.ts, parse-work-order-qe.test.ts, and parse-work-diff-qe.test.ts (its fixture now holds about 1.03M items, about 3.1 MB).
- yaml-duplicate-keys-property and yaml-key-passes-qe, which use `parseDocument` as an oracle.
- escape-source.test.ts:44: yaml.ts keeps `from "./escape.js";` and holds none of the set's hex bounds.
- write-cap.test.ts criterion 2 (16 MiB of short rows; its pad is at most one row, under 128 characters, so d adds nothing).
- cap074-qe.test.ts at 16 MiB (its 4 MB emoji pad adds about 78 units through d; estimated about 1132 of 1408 units).
- Comment only, declared in the note: the premise in parse-work-diff-qe.test.ts:7-10 is corrected. parse-work-write.test.ts:8 still says "about 258846"; per rule 12 it is flagged, not fixed.

## Dev tasks (red first; worktree off the repo tree, branch `grugops/ticket-to-pr-CAP-103` from 8333e22)
**T0. Set up.**
- `git worktree add -b grugops/ticket-to-pr-CAP-103 <path> 8333e22`, then `npm ci` and `npm run build`.
- Baseline gate: QE recorded 4320 passed and 0 skipped at 8333e22.

**T1 (red). The counter tests, a to e** (criteria 1, 10, B1, B2).
- New test/core/model/parse-work-p4b.test.ts. A table spelled out token by token, with pinned yaml 2.9.1 tokens:
  - a: `- *a\n`, `k: v\n*a\n`, `[*a, *b]\n`, and a stop at the alias that crosses the budget;
  - b: a block `[` and `{` at 55, and flow staying 110;
  - c: a plain body with 2 breaks, a `\r\n` counted once, a quoted token with breaks, and the body marker after a `|` header that is not a node;
  - d: `"` tokens of JS length 128 (+0) and 129 (+4), and a single-quoted token of length 129 (+0);
  - e: the node classes at depth 0 only; a line with `-`, `?` or `:` adds nothing; the tally resets at `\n`, at `\r\n` and at the end of text;
  - a check after each kind of addition;
  - the pins: × 1310719 = 144179115, × 1310720 = 144179225, and `- [a\n- b\n` = 382.
- B2: the 1-to-3-character unit property, made deterministic by enumerating all 8420 units of the Architect's alphabet at about 30000 bytes. 1048576 and 65536 bytes of `[` count exactly 115343385 and 7208985, each at most the budget.
- Edit the signed lines A-1, B-1 and B-2 (and B-3 once signed).
- Each test is red at 8333e22.

**T2 (red). Part f and the outcomes** (criteria 2, 3, 6, B3).
- New test/core/model/yaml-first-error.test.ts, small texts in the worker:
  - one case for each rule (1) to (5). Pin the `Parser` token type each case depends on, and use `parseDocument` as the oracle inside the test;
  - an offset of −1 gives no `line`. If no text reaches −1, say so in the note;
  - 0 calls to the `parseDocument` export (red), and `Composer` gets exactly the four options (red).
- Re-point A-2 and A-3 as named above.
- New test/core/model/parse-work-p4b-children.test.ts. Every heavy parse runs in a `node --max-old-space-size=1536` child with `spawnSync` timeout 10000 and SIGKILL, one at a time. The child builds the text from the shape source and imports dist. A run is green only with signal null, status 0, the same byte count, and the pinned literal result. maxRSS and wall time are logged, never asserted:
  - criterion 2: `[` + `*a,` × n + `]\n` at the smallest n over the budget gives the P4 reason with no line. n − 1 gives `YAML aliases (*name) are not allowed` at line 1. Both run in children: at the base, n − 1 is a full 3 MB alias parse;
  - criterion 6: the three `]` inputs give `the file is not valid YAML`. The first is red at the base (killed or aborted);
  - B3: one text per class, (b) to (e), each sized at test time, gives the P4 reason with no line. The stored-version case of each class goes through `readVersion` + `parseVersion` and gives exactly 1 `FILE_MODIFIED` with the stored-version P4 message. Use a builder child at 4096 MiB and then a 1536 MiB read child, following parse-work-read.test.ts.
- Never parse a dense text in the vitest worker: at the base these texts are accepted and parsed in full.

**T3 (fix). Weights a to e in yaml.ts, `PARSE_WEIGHTS` and `parseWork`.**
- One table and one pass, and the export signature stays the same.
- Use the addition order above, with `(budget)` checked after every addition. The doc comment states the rules.
- T1 turns green.

**T4 (fix). Part f in yaml.ts.**
- parseBookPasses steps 2 and 3:
  - `new Parser(lineCounter.addNewLine)`, and `new Composer({ ...BOOK_PARSE_OPTIONS })`;
  - override `onError` through a typed cast, for example `(composer as unknown as { onError: ... }).onError = ...`;
  - rules (1) to (5) as in ADR-0001 part f. The offset follows yaml's `getErrorPos` (a number, a range start, or `token.offset`);
  - the line comes from `lineCounter.linePos(offset).line`; an offset of −1 gives no line;
  - the existing `REASONS` map is unchanged.
- The stop value must be one Error instance created once at module load. `@typescript-eslint/only-throw-error` is on (recommendedTypeChecked). It is caught by identity only, and every other error still propagates to the RangeError guard. It is thrown again without recording when yaml's catch blocks report a second time.
- Drop the `parseDocument` import. No `prettyErrors`.
- Steps 4 to 10 stay as they are.
- Export the first-error parse for the differential test only, as yaml.ts:357 and :371 already do, and keep it out of src/index.ts. It returns `{ code, line? }` or the composed document.
- T2 turns green.

**T5 (guards).**
- Criterion 4, new test/core/model/yaml-first-error-differential.test.ts, never skipped:
  - fast-check over the token alphabet (the ATOMS of arch65/fuzz.mjs, 1 to 14 atoms) and the line alphabet (the LINES of fuzz2.mjs, 1 to 10 lines, about 10% CRLF, about 80% a final newline);
  - committed: 10000 runs each, recorded seeds, `{ timeout: 120_000 }` each;
  - each text: the code and line equal `parseDocument(text, fixed options)`'s `errors[0] ?? warnings[0]`. For texts both accept, `toJS` (toStrictEqual) and `doc.range` are equal;
  - the engineer note records one local run of at least 110000 texts (50000 + 60000) with 0 differences.
- Criterion 9 (NFR-14): ZZMARK in an error token, an alias name, a second document and a pending directive. Each result's keys are exactly ok, reason and line, with no ZZMARK.
- Criterion 8:
  - a builder child (4096 MiB, kill timer) copies CAP-094 criterion 4's cash builder. Copy it: extracting a helper would edit parse-work-write.test.ts;
  - it solves the row count with the exported counter, then pins 258835 rows, 15272191 bytes, count 144178931, and 258836 rows counting 144179488;
  - store and refuse stay covered by the unedited parse-work-write.test.ts.
- B5: record the canonical block master (gf-arch57 line 251: minimal 4-field entries, 205676 entries at P4) and the JSON-flow master (`instrumentsNearBound` on the CAP-010 branch, 109226 entries) under P4b, counted only, in the note.
- Optional, record only: the F4 deep shapes through f and through `parseDocument` in a `--stack-size=300` child. A difference goes to the Architect and is not fixed in this PR.
- The comment fix in parse-work-diff-qe.

**T6 (calibration, criterion 7 and B4).** New test/core/model/parse-work-calibration-p4b.test.ts.
- The CAP-094 calibration file stays unedited.
- The shapes: the 9 QE shapes and the 26 gf-arch65 shapes, with `>` as its own shape, plus block cash-like rows and the writer's cash builder. The writer's builder is built to a file by a 4096 MiB builder child, then read by the 1536 MiB child.
- n is the largest n whose count is at most the budget, or the largest within 16777216 bytes when that comes first.
- The counts are not always linear from n = 1 (d starts at length 128), so do not reuse CAP-094's `solve` as it is. Solve from two large sample points, or search on the monotone count. Then assert the exact boundary: n is within the limits, and n + 1 is over the budget or over the byte bound.
- One child per shape, 1536 MiB with a 10 s SIGKILL, one at a time. The expected result of each shape is a pinned literal.
- The per-test timeout is declared, for example 60_000.
- Log maxRSS and wall time. Any shape over 5 s locally is listed in the note as a CI-timer risk.
- An abort or kill on any leg stops the ticket for the Architect. No weight, budget, shape or timer is loosened.

**T7 (gate and note).**
- `npm run lint` (use `--ignore-pattern '.claude/'` if worktrees sit inside the repo), typecheck, build, `npm test`, `node scripts/check-licences.mjs`, and the skip registry check with the skip count unchanged (0). Run all as a non-root user.
- A trial merge into local main in a scratch worktree, under local main's newer src/core lint rules (CAP-100).
- The engineer note records:
  - every existing-line change: file, line, old text, new text, and why;
  - the red counts (failing and passing);
  - the differential run;
  - maxRSS and wall time per shape;
  - B5.

## Scope reach, dropped options, floor
- **Reach:** yaml.ts only in src. The parseBook callers need no change. store.ts picks up the new weights through `parseWork`.
- **Dropped:**
  - the worker-thread fallback and the G2 CPU bound (out of scope);
  - a shared calibration helper, which would edit tests that must stay unedited;
  - raising the CAP-094 calibration timer;
  - B5 as a committed test;
  - fixing the stale comment in parse-work-write.
- **Floor:**
  - the gf-arch47 RangeError guard still wraps steps 1 to 10, and every error other than the stop value propagates;
  - 0 bytes of file text, yaml message or offset in any result (NFR-14);
  - every refusal is still exactly 1 error with its existing code, and the book is unchanged (NFR-10);
  - the options stay in one place (ADR-0002 rule 4);
  - every heavy parse runs in a 1536 MiB child with a 10 s SIGKILL;
  - no skip, only, todo, runIf, skipIf or retry;
  - red first;
  - every existing-line change is declared and owner-signed.

## Risks
- **R1 (R-103-1), private `onError`.** Criteria 3 and 4 catch a yaml change. The fallback (a worker thread) needs the Architect.
- **R2, the 10 s timer on CI legs** (Node 24.11, macOS): `UNKNOWN - verify`.
  - The prototype's figures are local.
  - The writer's cash builder through parseBook in 10 s is not measured by gf-arch65.
  - Not raised in the PR; it goes to Security/NFR and the Architect.
- **R3, concurrent heavy children across vitest files on a small runner.** The new file adds about 40 children of up to 1.5 GiB. CAP-094's heavy files already run in parallel. An OS kill reads as a failure: report it, do not loosen.
- **R4, B-3 unsigned.** It blocks the merge, not the build.
- **R5, line drift for pathological stack depth.** Possible only when the stack overflows inside yaml's compose catch. Both paths refuse; only the line could differ. F4 pins no line. Record only.
- **R6, addition order.** My call above. If the Architect reads the ADR otherwise, only the early-stop pins move.

## Interactions
- **CAP-094.** The branch starts at 8333e22. CAP-094 merges to local main first, and the Orchestrator merges local main forward before CAP-103 merges.
- **CAP-010 (cap-010-rework, in development).**
  - Its new readers, master.ts:92, policy/check.ts:178 and policy/schema.ts:378, all call parseBook, so they get a to f with no change on either side.
  - Its branch does not touch yaml.ts or any test CAP-103 edits, so no textual conflict is expected.
  - Merge order (already on CAP-010): CAP-103 lands on local main first. CAP-010 then merges local main forward and re-runs its criterion 26, whose fixtures are solved with the exported counter. The JSON-flow master gains b + e = 90 points once, and the policy version gains 90 for each `[]` on its own line. It also runs the 1 MiB stray-`]` shape through its readers. Its P4 mappings for policy and master are its own T5.
- **CAP-011.** It consumes the B5 master figures. Its instruments.yaml reader goes through parseBook.
- **CAP-017 and CAP-020.**
  - Their writers get the P4b count through storeScopedVersion → parseWork. The cash limit stays 258835 rows.
  - R-094-5, the store-path headroom, is theirs to re-measure through their CLI paths.
  - Under C3(b), none of CAP-010/011/017/020 merges a reader of an untrusted YAML input of 1 MiB or less before CAP-103.

## Tech Lead plan section for the ticket (the Orchestrator pastes it)
- Level senior, adapter grugops-software-engineer-senior, sum 11, size L, this note.
- Scope: yaml.ts parts a to f, plus the tests above.
- Dropped and floor: as above.
- Owner: B-3 (parse-work.test.ts:378-393) needs a name before merge.

## Safety
- Count-only probes, under `timeout`, with the parent at `--max-old-space-size=4096`. No YAML parse, no child, no `Node.toString()`.
- The scratch worktree is removed, and no background process was started.
