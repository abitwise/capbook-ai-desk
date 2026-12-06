---
id: 20261129T232741Z-architect-design-decision-58e2b2b1
kind: decision
by: architect-design
at: 2026-11-29T23:27:41.587Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - P4
  - ADR-0001
  - ADR-0006
supersedes: 
seal: sha256:fbeb8f026dcbb219af20791205b4b95dbf13309ed0de5d0bcab013f6604f84d2
---

Architect/Design, subtask gf-arch50. Design of P4, the parse-work budget that closes the NFR-15 known gap the owner accepted under P3 (owner-decisions note 20261129T223356Z-orchestrator-decision-0449f919). Inputs: gf-arch44 note 05c08507 (option (c), P4), gf-arch49 note ed0cf428, NFR-15, ADR-0001 (aliases row, gf-arch42/43/47), ADR-0006 (item 4 bounds, the write cap, gf-arch41/44 lines), ADR-0026 (`VERSION_TOO_LARGE`), CAP-075 Security note 43a36607 (R1, R2), `src/core/model/yaml.ts` at 8bf6b59 (CAP-075 branch) and at 2269d62 (main). Nothing committed. No ticket, board, queue or code edited. The only file edit is the NFR-15 title (item 5).

## Result
DONE, as an owner proposal (PROPOSAL P4 below). Headline:
1. Mechanism: before `parseDocument`, one streaming pass over the `yaml` Lexer tokens (it builds no nodes) sums a fixed integer weight per token, by token class and by mode (inside a flow collection or not). It stops at the first token over the budget. Measured cost: 0.85 to 1.07 s on a 16 MiB canonical file (15 to 18 per cent of the parse) and at most 3 MiB of heap.
2. No plain counter tracks the heap across YAML styles. Heap per lexer token ranges from 0.084 to 0.57 KiB (6.8 times), and heap per node from 0 to 1.23 KiB. A file with 2 scalars and 16 MiB of comment lines aborts under 1536 MiB, so a node or scalar count alone misses it. The weighted count covers every one of the 41 measured shapes, with a cover factor between 1.06 and 2.69.
3. Budget: 1408 "MiB-units" (integer constant 144179200, weights in units of 1/100 KiB). At the budget, the worst measured shapes peak at 1360 MiB of real heap, which leaves 176 MiB (11.5 per cent) under 1536.
4. One budget cannot hold both NFR-15 and the 16 MiB position write cap with margin, as the gf-arch44 note warned. The canonical 16 MiB cash-rows version counts 1546.7 units. The recommended option (A) keeps the 16 MiB byte cap and has every writer run the same budget check on the bytes it built (`VERSION_TOO_LARGE`, second message). So the densest version the core writes (cash rows only) tops out at about 14.56 MiB (258840 rows) instead of 16 MiB. Short position rows, policy versions and every input file are unaffected.
5. P4 does not bound R1 (a 4 KB file) or R2 (CPU, not heap). K1 and the R2 fix are separate passes after compose. Recommended pass order below. No new error code is needed.

## Measurements (scratch, not ticket evidence)
Setup: Node 26.12.1 on Linux, yaml 2.9.1. Main 2269d62, `npm ci` and `npm run build` in a detached scratch worktree (now removed). `parseBook` from that dist. The fixtures were synthetic, built at measure time and deleted afterwards. The canonical shapes were built with the dist `stringifyBook`/`serializeVersion`.
Bounds per AGENTS.md Safety:
- every child ran under `timeout 60`, inside a `systemd-run --user --scope -p MemoryMax=3G -p MemorySwapMax=0` cgroup;
- each sweep ran under `timeout 300` or less, and every generator or counter ran with `--max-old-space-size=4096`;
- sizes were stepped up (64 KiB, 1 MiB, 2 MiB, then budget-sized files), and no case passed 30 s or 2 GB RSS;
- `Node.toString()` was never called.

"Real" below means the smallest `--max-old-space-size`, found by bisection in steps of 16 MiB or less, under which `parseBook` completes. "Stage" is the heap retained after a forced GC by yaml's own `Parser` (CST) plus `Composer` (document), with the same options. Stage tracks real at 12 to 29 MiB below it. maxRSS is evidence only.

1. Where the peak is (stage, 1 MiB files). The CST is 70 to 85 per cent of the peak. The composed document and the JS value are small. Example, flow list of zeros: CST 361 MiB, CST plus document 433, document alone 73, document plus JS 77 (real 450). So the cost tracks the tokens yaml's `Parser` stores, which depend on style.
2. Real heap per 1 MiB file, then per 2 MiB where measured:
   - flow list of zeros `[0,0,…]`: 450, then 903;
   - `[0, 0, …]`: 388, then 765;
   - `[{},{},…]`: 419, then 823;
   - `["",…]`: 311, then 616;
   - `[{a: 0},…]`: 357, then 696;
   - `[[0],[0],…]`: stage 562, then real 1168 at 2 MiB (so about 2.6 MiB of it aborts under 1536);
   - block `- 0`: 202. `- a: 0`: 280. Flow pairs `[a: 0,…]`: 264. `-` alone: 273. `- a:`: 342;
   - canonical cash rows only: 94, then 167. Canonical policy (most sleeves, short ids): 109. CAP-010 JSON-flow instruments master: 109;
   - one map then comment lines: 109. One item then blank lines: 94. Blank lines inside `[`: 94.
3. At 16 MiB, under 1536:
   - canonical cash rows only (16777188 bytes): completes in 5.6 s, maxRSS 1414 MiB, real 1264. This matches gf-arch44 (1152 to 1280);
   - canonical instruments master with minimal 4-field entries (16777202 bytes, my stand-in for the CAP-011 shape): completes in 7.2 s, maxRSS 1541, real 1376;
   - gf-arch39-style short position rows (16777118 bytes): completes in 4.9 s, maxRSS 1218;
   - one map then comment lines: completes at 8 MiB (maxRSS 917) and aborts at 16 MiB (exit 134), with only 2 scalars in the file;
   - a file of only blank lines or only comments, with no document: completes at 16 MiB (maxRSS 729 and 828). yaml streams tokens outside a document.
4. Per-unit spread at 1 MiB (stage):
   - heap per lexer token is 0.084 KiB (blank lines in a document) to 0.57 KiB (`[[:],…]`);
   - heap per scalar-or-collection node is 0 (comments) to 1.23 KiB (`[{},…]`);
   - by mode, the worst block-mode shapes are `- :` at 0.38 KiB per token and `- - -` at 0.35. The worst flow-mode shapes are `[[:],…]` at 0.57 and `[[""],…]` at 0.55;
   - the canonical files are 0.21 to 0.25 KiB per token.
5. The proposed weighted count (table below), predicted against measured stage heap, for 41 shapes:
   - the minimum cover is 1.06 (`[[:],…]`), then `[[""],…]` and `[[[]],…]` at 1.08, `[[0],…]` at 1.09, `- ? ""` at 1.14 and `- - -` at 1.15;
   - the canonical files cover 1.22 (policy), 1.26 (cash), 1.26 (master stand-in) and 1.28 (short rows);
   - the maximum cover is 2.69 (blank lines inside a flow collection). The JSON-flow master covers 2.58 and flow pairs 2.61.
6. Validation at the budget (1408 MiB-units). Each shape was generated just under the budget, and its real heap bisected:
   - `[[:],…]` 2392794 bytes: real 1360;
   - `[[""],…]` 3000737 bytes: 1360;
   - `[[0],…]` 2392794 bytes: 1344;
   - `[[[]],…]` 2669727 bytes: 1344;
   - `- ? ""` 5254004 bytes: 1264;
   - `- - -` 3600894 bytes: 1248;
   - `- "": ""` 5789718 bytes: 1200;
   - `- :` 3114692 bytes: 1168.
   All complete under 1536. Not bisected: `- ?` and `- a:` at the budget (generated, 1402.7 and 1402.6 units).
7. Pre-pass units at the core's caps:
   - cash rows only, 16 MiB: 1546.7 units (over 1408);
   - master stand-in, 16 MiB: 1714.2 units (over);
   - short rows, 16 MiB: 1327.4 units (passes);
   - policy at 6291450 bytes: 719.2 units (passes).
   Densest input shape (`[:,:,…]`, 1 MiB): 1075.2 units, so no input file of at most 1 MiB, and no 64 KiB file, can reach the budget.
8. Refused by the pre-pass:
   - the 4 MiB flow list of zeros (aborts today);
   - the 3 MiB one, which completes today (real about 1350, scaled from the 1 and 2 MiB runs; gf-arch44 measured maxRSS 1584);
   - the 16 MiB flow-style cash version (aborts today);
   - the canonical 16 MiB policy (aborts today);
   - the 16 MiB comment-lines file (aborts today);
   - a 16 MiB blank-lines file (completes today, and the schema refuses it anyway);
   - the CAP-010 JSON-flow master at 16 MiB and at 6226966 bytes, which completes today. Its largest accepted size is about 5.9 MiB.
9. Pre-pass cost:
   - 16 MiB canonical files: 851 to 1074 ms (parse 4.9 to 7.2 s), heap delta at most 3 MiB, maxRSS at most 176 MiB including the text;
   - refused files exit early in 0.3 to 1.6 s;
   - a 1 MiB file takes 65 to 250 ms, and a 64 KiB file about 10 to 30 ms.
10. yaml 2.9.1 has no node or size limit option (only `maxAliasCount`, checked in `dist/options.d.ts`). `Parser` has a public `*next(source)`.

## 1. Mechanism (recommended)
A pure function in `src/core/model/yaml.ts`, run by `parseBook` first, before `parseDocument`. It iterates `new Lexer().lex(text)` and adds one weight per token:
- A SCALAR marker (`\x1f`) and its body count as one scalar. A quoted scalar token (first character `"` or `'`) is one scalar.
- `[` or `{` adds "open" in the current mode, then flow depth goes up by 1. `]` or `}` brings flow depth down by 1 (never below 0) and adds "close" in the new mode. The `\x18` flow-error-end token resets depth to 0.
- `-`, `:`, `?` and `,` add dash, colon, qmark and comma.
- Every other token (space, newline, comment, anchor, tag, document markers, BOM, block-scalar header) adds "ws".
- Mode is flow while the depth is above 0, else block.
- If the running sum passes the budget, stop and refuse.

Weights (integers, unit 1/100 KiB of parse heap per token, calibrated on yaml 2.9.1 and Node 26.12.1):

| class | block | flow |
|---|---|---|
| ws | 15 | 20 |
| scalar | 12 | 90 |
| open | 30 | 110 |
| close | 6 | 10 |
| dash | 65 | 90 |
| qmark | 70 | 90 |
| colon | 90 | 90 |
| comma | 15 | 30 |

Budget: `PARSE_WORK_MAX = 144179200` (1408 × 1024 × 100), one constant for every file kind.

Why this shape:
- It counts what drives the peak: yaml's CST stores every token, and an item, array or collection object is costlier in flow mode.
- Whitespace and comments must count (measurement 3).
- It is deterministic: it depends only on the text, so the same file gets the same verdict everywhere.
- It never recurses, so it cannot overflow the stack.
- Its cost is one extra lex.

The weights are an upper bound over every measured context, not a fit. They over-count the canonical files by 1.22 to 1.28, and that over-count is what costs the 16 MiB cash case.

Rejected:
- a node or scalar count (a 16 MiB comment-lines file aborts with 2 scalars);
- a flat token count (6.8 times spread; at a safe budget the cash version would stop at about 6.9 MiB);
- a CST `Parser` pre-pass (it builds the CST, which is the peak);
- yaml options (none exist);
- a canonical-form fast path, or JSON book files (a custom parser, or a one-way format change);
- an over-fitted weight set: free-form fitting reached a cover of 1.004, but with zero weights a new shape could exploit.

Allowed variant, the Tech Lead's call: drive yaml's `Parser.next(token)` and `Composer` from the counting lexer, so the text is lexed once and a refused file builds at most a budget's worth of CST. It saves the 15 to 18 per cent, but it re-implements `parseDocument`'s glue (`prettifyError` line positions, the `MULTIPLE_DOCS` stop), so the default is the separate pre-pass.

## 2. Budget, and why one budget cannot hold both
- A budget that admits the 16 MiB canonical cash version must be at least 1547. Scaling the worst measured shape (1360 real at 1402 units) gives about 1500 MiB at 1547, which is 2 per cent headroom (scaled, not run). That is too thin, because shapes I did not measure may cover worse than 1.06.
- Options, with numbers:
  - **(A) Recommended.**
    - Budget 1408, and every writer runs the same check on its built bytes. The 16 MiB byte cap (P1) stays.
    - Cash rows only top out at about 14.56 MiB (258840 rows).
    - Short rows pass to 16 MiB, and policy at 6 MiB uses 719 units.
    - A canonical master with minimal entries tops out at about 13.1 MiB.
    - Worst measured real heap at the budget is 1360 MiB.
    - No real portfolio comes near: the gf-arch44 cash case needs 17 imports of 17576 cash rows each.
  - **(B)** Budget 1547, to keep the 16 MiB cash version: about 2 per cent headroom. Rejected.
  - **(C)** Raise the NFR-15 limit to 2048 MiB with budget 1856. Every canonical 16 MiB shape passes (the master stand-in uses 1714), and the worst case scales to about 1800 (12 per cent headroom, scaled, not run). This is an owner machine-floor decision. Node's default heap on small machines is `UNKNOWN - verify`.
  - **(D)** Lower the position byte cap to 14 MiB (14680064 bytes; cash at 14 MiB is about 1353 units). The master would need its own, lower cap, and a byte cap breaks when a writer's shape changes. Rejected in favour of (A), which is (D) computed by the counter.
- Per-kind budgets: rejected. NFR-15 is per process, so the worst shape at the budget is the same whatever kind the file claims to be. 64 KiB files and inputs of at most 1 MiB can never reach 1408 (maximum 1075).

## 3. Interaction with K1 and R2 (not deciding either)
- P4 does not cover R1: that file is about 4 KB, and the cost is in `toJS` `stringifyKey`.
- P4 does not cover R2 either. At the budget, a flat block map can hold about 900k keys (colon plus 2 scalars plus 3 ws is about 1.6 KiB per key), and yaml's quadratic check would take hours.
- A lexer pass cannot tell reliably that a key is a collection or which map a key belongs to (implicit keys, indentation). So neither K1 nor a per-map key cap belongs in the pre-pass. Both are exact as visit passes on the composed document, and composing is cheap next to the CST (measurement 1).
- Recommended order inside `parseBook`, after the caller's size bound and UTF-8 decode:
  1. P4 pre-pass;
  2. `parseDocument`, with `uniqueKeys: false` only if the R2 fix is approved;
  3. the errors and warnings check;
  4. if the R2 fix is approved, an O(n) duplicate-key pass. It copies yaml's equality: scalar `.value` under `===`, so -0 equals 0 and NaN is never equal (a JS `Map` treats NaN as equal, so special-case it); collection and alias keys never compare equal. It keeps the reason `a key appears twice in one map` with the line of the second key, and runs first among the visit passes, nearest today's precedence. The only change it can make is which refusal wins when a duplicate key and another parse error are in the same file. The Tech Lead pins that.
  5. tags and merge keys;
  6. surrogates;
  7. aliases;
  8. K1 (collection map key), if approved. It replaces the gf-arch47 key-anchor pass.
  9. `toJS`.
- R2: prefer the O(n) pass to a per-map key cap. The pass refuses nothing new, while a cap is a new refusal and needs the owner.

## 4. Refusal shape
- `parseBook` gets one new failure: `{ok: false, reason: "the file needs more parse work than the limit allows"}`. It is fixed ASCII, with no line (the count is over the whole file) and no file text. The Tech Lead picks how a caller tells it apart from other failures (for example a discriminator on the result).
- Each caller keeps its parse-failure code (ADR-0001 gf-arch42 mapping). No new code.
  - Stored position or policy version: one `FILE_MODIFIED` naming the version path, no `field`, no `line`, `message: the stored version needs more parse work than the limit allows` (parallel to the size-bound message). It counts like any other candidate that is not intact (ADR-0026 gf-arch25 R2, the gf-arch41 cap).
  - `instruments.yaml`: one `FILE_MODIFIED`, `file: instruments.yaml`, `message: the instrument master needs more parse work than the limit allows`.
  - `.capdesk/state.yaml` (`FILE_MODIFIED`) and `config.yaml` (`CONFIG_INVALID`, `file`, no `line`): mapped as for every parse failure. Unreachable at the 65536-byte bound.
  - Input files: `YAML_MALFORMED`, `file`, no `line`. Unreachable for 1 MiB or less.
- Writers: `VERSION_TOO_LARGE` (existing). Second message: `the new version would need more parse work than the read limit allows`, with the same hint, no `file`, `line`, `field` or `data`. It runs on the built bytes right after the byte comparison, before the self-parse, apply and dry run alike. "It and `NO_CHANGE` never both apply" still holds, because a version equal to the head has the head's count, and the head passed the read budget.
- The instruments writer (CAP-011): it needs the same check, so the core never writes a master its readers refuse. Its code is open: `VERSION_TOO_LARGE` names a version, so ADR-0009 would either reuse it or add a code. `UNKNOWN - verify` whether CAP-011 has any write cap today. ADR-0009 names none.

## PROPOSAL P4, for the owner
Bound the parse work of every `parseBook` call with the weighted lexer count and budget above (option (A)). This closes the NFR-15 known gap: a hand-placed dense file gets one fixed refusal instead of a heap abort.
- **What it newly refuses:**
  - any book file whose count is over 1408 MiB-units. In practice that is only files read under the 16 MiB bound (stored versions and `instruments.yaml`), because 64 KiB files and inputs of 1 MiB or less never reach it;
  - files that abort today (the 4 MiB zeros list, the flow-style and canonical-policy 16 MiB files, the 16 MiB comment-lines file);
  - some files that parse today: a hand-placed canonical cash version over about 14.56 MiB, a 3 MiB zeros list, and a JSON-flow master over about 5.9 MiB (the CAP-010 test's 16 MiB stand-in among them);
  - on the write side, a built version over the budget (`VERSION_TOO_LARGE`), so the densest cash-only version drops from 16 to about 14.56 MiB.
- **Why no file the core writes is refused:** the writers apply the same function to the bytes they write, so every version the core writes passes the read check by construction. Measured: short rows at 16 MiB use 1327 units and policy at 6 MiB uses 719. Every file the core wrote before P4 is far below the budget in practice (`UNKNOWN - verify` for books in the wild; none exist yet).
- **Cost:** one extra lex, 15 to 18 per cent of the parse time at 16 MiB, and no measurable heap.
- **Alternatives for the owner:** (C) raise NFR-15 to 2048 MiB and keep every 16 MiB shape; (B) keep 16 MiB at about 2 per cent headroom (not recommended).
- **ADR lines that would change (proposed wording; not applied):**
  - ADR-0001, new row "YAML parse work (P4)": "`parseBook` first counts the parse work of the text in one pass over the `yaml` Lexer tokens, building no nodes: a fixed integer weight per token by class and by flow mode (table in `src/core/model/yaml.ts`, calibrated on the pinned `yaml` and Node). Above `PARSE_WORK_MAX` it refuses with the fixed reason `the file needs more parse work than the limit allows`, no line, before `parseDocument`. Each caller maps it to its parse-failure code (the aliases row mapping). A `yaml` or Node upgrade re-runs the calibration test before it merges." The YAML row gains "(P4) parse work bounded (row "YAML parse work")".
  - ADR-0006 item 4, a new bullet "(P4) **The parse-work budget**": the stored-version, `instruments.yaml` and `state.yaml` reads refuse a file over the budget with the messages in §4. "The write cap" gains "(P4) and the built bytes' parse work is at most `PARSE_WORK_MAX`, checked right after the byte comparison". The gf-arch44 sub-bullet gains "Closed by P4: a dense hand-placed file is refused, not parsed." Consequences gain the effective maximum (cash rows only, about 14.56 MiB), and Rollback gains a line.
  - ADR-0026, the `VERSION_TOO_LARGE` row and section: the second message, plus a case-table row "a built version over the parse-work budget". The ADR-0001 caller mapping row covers the read side, with no new code.
  - NFR-15: the target's position line becomes "a position version at the largest size its writer accepts (16777216 bytes, or less where the parse-work budget binds), cash rows only". "Known gap" becomes "Closed by P4 (owner-approved <date>)" once P4 ships. The instruments line names the canonical master at the largest size its writer accepts.
- **Ticket(s) it would become** (BA/PM words them):
  1. One core ticket: the pre-pass, the constant, the reason, the caller mappings (positions version, state, config, and policy version and master once CAP-010 lands), the writer check in `storeScopedVersion` and `policy set`, the `VERSION_TOO_LARGE` message, and tests:
     - a unit table of the counter;
     - a calibration test: at least the 4 tightest shapes (`[[:],…]`, `[[""],…]`, `- ? ""`, `- - -`), each built at the largest size under the budget, parse in a child `--max-old-space-size=1536` and exit normally; maxRSS recorded, never asserted; never skipped;
     - a cash-only version at the writer's largest accepted size round-trips, and one more row gives `VERSION_TOO_LARGE`;
     - an over-budget file is refused before any parse, with the book unchanged;
     - the densest 1 MiB input is accepted.
     It must merge before the first ticket that runs a book-reading command unattended (the P3 deadline).
  2. CAP-010 criterion 26 conflicts with P4. Its `instruments.yaml` of at least 16777088 bytes (JSON-flow in the test) is refused under P4. If P4 is approved, its master becomes the largest canonical master under the budget, or criterion 26 is re-based in the P4 ticket if CAP-010 merges first.
  3. CAP-011 gains the write-side check, and its NFR-15 instruments measurement uses its real shape.
  4. NFR-15 evidence for CAP-017, CAP-020 and CAP-062: the densest position fixture is "cash rows only at the writer's largest accepted size".

## 5. NFR-15 title (done, within P3)
memory-bank/plans/nfr/NFR-15.md line 1 is now "# NFR-15 Peak memory of one command on the largest book files the core writes". The `_Source_` line records the retitle and the old title. The nfr-catalog.md line does not carry the title, so it is unchanged. `node tools/grugops/state-check.js .` was run after the edit (see the hand-back).

## UNKNOWN - verify
- The weights and the budget on Node 24.11 (the floor) and on macOS, where V8 object sizes may differ. The calibration test on the CI matrix answers this.
- Shapes I did not measure that cover worse than 1.06. The calibration test pins the known tightest shapes, but not every possible style.
- The real shape and size of the CAP-011 master, and whether CAP-011 has a write cap.
- Node's default heap limit on small machines (only matters for option C).
- Wall times are noisy (other suites were running). No pass or abort result depends on wall time.
