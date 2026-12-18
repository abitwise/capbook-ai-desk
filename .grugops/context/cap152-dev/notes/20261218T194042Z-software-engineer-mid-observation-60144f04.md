---
id: 20261218T194042Z-software-engineer-mid-observation-60144f04
kind: observation
by: software-engineer-mid
at: 2026-12-18T19:40:42.048Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - CAP-150
  - NFR-15
  - ADR-0001
  - 92542267
  - a640c041
supersedes: 
seal: sha256:8c0f163bfebb852f95d5948b026def374c9162ca5e55afa1187e7436746e8784
---

CAP-152 Part B done (T-B1, T-B2, T-B3, no full-suite run): branch `grugops/ticket-to-pr-CAP-152`, head **ea8050cf**, base local `main` **0bf5db89** (worktree /tmp/capdesk-cap152; throwaway base worktree /tmp/capdesk-cap152-base at 0bf5db89, `npm ci` and `npm run build`; Node 26.14.0, vitest 5.1.2). Only the 4 files change; `git diff 0bf5db89 -- test src scripts vitest.config.ts package.json package-lock.json .github` lists exactly them (no `src/`, no `test/helpers/`, no `vitest.config.ts`). Worktree clean. All 4 E-lines landed as planned: S1 in all four, S2 in B-E1 and B-E2; no S1-only fallback was needed.

## Base used (BA/PM fixes the wording)
Criteria 1, 3 and 6 name aadbce40. The four files are byte-identical from aadbce40 to `main`, but `src/` changed (CAP-025/026/030; Tech Lead a640c041). I measured and compared against **0bf5db89**, the branch's merge base, so the comparison isolates this ticket's edit. Meaning kept. Criterion 6's diff base is 0bf5db89 too. Criterion 7's wall reference is the latest T2 (batch 52, 2172 s), not 2358.70 s; the gate-form full run is the Orchestrator's T1 (not run by me).

## Criterion 1: speed (one core, `taskset -c 0`, `--maxWorkers=1`, coverage on, `node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --reporter=default --reporter=json`), one suite-lock hold, interleaved base then candidate file by file
| File | Base wall s | Cand wall s | Saved s | Estimate | JSON file time base / cand s | Tests | Exit base / cand |
|---|---|---|---|---|---|---|---|
| instruments-heap | 170.31 | 127.26 | 43.04 | about 45 | 166.9 / 124.2 | 4 / 4 | 1 / 1 |
| prices-heap | 81.69 | 47.81 | 33.88 | about 33 | 78.5 / 44.8 | 2 / 2 | 1 / 1 |
| positions-diff-heap | 65.20 | 56.88 | 8.32 | about 10 | 62.1 / 53.8 | 1 / 1 | 1 / 1 |
| positions-import-heap | 275.30 | 273.42 | 1.88 | about 5 | 272.2 / 270.3 | 2 / 2 | 1 / 1 |
| **Total** | 592.50 | 505.37 | **87.12** | about 93 | | | |

- Every file is faster at the candidate. The total saving **87.12 s is at least 46 s**. The positions-import-heap margin (1.9 s on 275 s) is within run-to-run noise (R-152-1); it is "faster" but not a robust figure.
- Exit 1 on every run on both sides: the single-file coverage threshold (not a test failure). Pass and fail read from the JSON.
- Builder child walls (candidate, plain node, no coverage): instruments-heap criterion 15 0.68 s, 16 10.25 s, 18 6.17 s, 23 3.23 s; prices-heap case 1 5.91 s, case 2 6.81 s. positions-diff-heap's existing builder child and positions-import-heap's (`builder 17852 ms` and `153245 ms` in its fixture line; base 17805 and 151334) are unchanged by design.
- Logs, JSON and the summary: /tmp/claude-1000/s/504679386370/scratchpad/cap152/B/ (`<file>-<base|cand>.json|log`, `summary.txt`).

## Criterion 2: test counts
JSON test counts at base and candidate: 4, 2, 1, 2 for the four files. All passed; pending 0, todo 0, failed 0, on both sides.

## Criterion 3: NFR-15 kept
- Children spawned under `--max-old-space-size=1536`: base and candidate **11, 2, 2, 5** (instruments-heap, prices-heap, positions-diff-heap H1 and H2, positions-import-heap). Matches note 03b48cc1.
- Every child's exit code and refusal JSON, the sha checks and the `state()` checks pass unchanged (the same expects, 4/2/1/2 tests green). Every child keeps its 1536 MiB limit; none is edited.
- Every `fixture: ...` console line (instruments-heap 4 fixture lines plus the criterion 16 "largest within the budget" line, prices-heap 2, positions-import-heap 1 and the byte case line) is byte-identical at base and candidate, except positions-import-heap's variable `builder N ms` tail. Compared by diff of the two logs. Counts, bytes and entries are the same.
- maxRSS per child, base vs candidate (MiB): crit 15 dry 821/754, apply 821/813, exact 1117/1115; crit 16 dry 1519/1503, apply 1516/1510, both 1512/1513, largest 1509/1509; crit 18 1503-ish both; crit 23 426/430, 427/423, 383/383; prices case 1 1528/1532, case 2 1506/1504; diff H1 1508/1509, H2 1526/1528. Recorded, never asserted. Per-child walls are in the logs.
- No literal pin changes (`15303837`, `144178491`, `16777188` untouched; `16777216` and `PARSE_WORK_MAX` bounds untouched). No test added, removed, renamed, skipped or re-parameterised. No heap limit raised, no fixture smaller.

## Criterion 4: harness kept
- `test/build/heavy-files.test.ts` and `heavy-files-qe.test.ts` pass unedited (7 tests); the 4 files stay on `HEAVY_TEST_FILES`.
- No existing per-test timeout, `KILL_MS` or `timeout()` formula is in the diff. New: `BUILDER_KILL_MS = 100_000` in instruments-heap and prices-heap (inside the 120 s "parent's fixture work" slot; worst builder wall 10.25 s). Never asserted; the builder's wall is logged as a `CAP-152 builder child ...` console line.
- Nothing under `test/helpers/` added or changed. gf-arch75 grep (`git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" -- test/`): 74 lines at base, 76 at candidate; the 2 new lines are `"--max-old-space-size=4096"` in instruments-heap and prices-heap only.
- `vitest.config.ts` not in the diff. prices-heap header "the parent never parses a fixture" stays true and is now stronger: the parent no longer imports `parseWork`, `stringifyBook` or `buildPricesFile`, and builds nothing.

## Criterion 5: faults still caught (throwaway edit of the committed file, `git checkout HEAD -- test/cli` after each; worktree clean after)
Run under the suite lock, no coverage, single file:
- instruments-heap criterion 16, builder `textCount: count(text) + 1000000`: that test fails `expected 145178891 to be less than or equal to 144179200`; the other 3 pass (criterion 15's textCount stays under the bound).
- prices-heap case 1, `countAfter: count(after) + 1000000`: fails `expected 145178491 to be 144178491`.
- prices-heap case 2, master count + 1000000 does not exceed the bound (master count 135181556, 9 M under), so I used + 10000000: fails `expected 145181556 to be less than or equal to 144179200`. The ticket's "+ 1000000 for the master count" cannot turn this one red; the wording should name the count that has margin under 1 M (BA/PM).
- positions-diff-heap, `work` + 1000000 in the memoised `largest`: fails `expected 145179021 to be less than or equal to 144179200`.
The QE product mutant in the NFR-15 heap family is QE's to apply; not done by me.

## Criterion 6: E-lines (owner signs each by name before merge; none is signed yet). Exact diff below.
Line numbers: base 0bf5db89 -> candidate ea8050cf.
- **B-E1 `test/cli/instruments-heap.test.ts`** (4 tests). S1: `full(1000)` and `full(2000)` built once each with count and bytes read once (old lines 387-396 -> the child's criterion 18 branch); `count(text)`, `count(merged)`, `count(largest)` each read once (old 281/290, 286/290, 344/357, 391/394, 399/405/413). S2: the fixture builds, counts and file writes of criteria 15 (old 195-253), 16 (old 270-356), 18 (old 375-413) and 23 (old 431-481) move into the plain builder child `BUILDER` (new lines 86-200, spawned by `build()` at 201-232, `node --max-old-space-size=4096 --input-type=module -e`, imports `dist/core/model/yaml.js` and `dist/core/book/unknowns.js`, SIGKILL `BUILDER_KILL_MS`). The 3-line `mostEntriesWithin` formula (`test/helpers/policy.ts` lines 89-97, unedited) is copied into the child. The child writes the same files (`instruments.yaml`, `unknowns.yaml`, `big.yaml`, `exact.yaml`, `one.yaml`, `both.yaml`, `last.yaml`, `flow.yaml`, `cut.yaml`); the parent makes the books with `makeBook()` and calls `recordHandEdit` on them (it replaces `bookWith`, which is removed). Removed from the parent because this edit left them unused: the imports `writeFileSync`, `path`, `storedUnknown`, `syncUnknowns`, `parseWork`, `stringifyBook`, `mostEntriesWithin`, and the helpers `count`, `bytes`, `Entry`, `minimal`, `withSleeve`, `gapFree`, `bookList`, `master`, `unknownsOf`, `bookWith` (the child holds their copies). `id` stays (assertions use it); `PARSE_WORK_MAX`, `makeBook`, `recordHandEdit`, `tempDir`, `state`, `NOW` stay.
  - Expects, each with its operand now read from the child's JSON (same comparison and bound): criterion 15 old 205-208, 212, 249-251, 253; criterion 16 old 281-282, 285-286, 316-318, 344-348; criterion 18 old 383-384, 398-400, 403-405; criterion 23 old 442-445, 479-480. Example: `expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX)` becomes `expect(f.textCount).toBeLessThanOrEqual(PARSE_WORK_MAX)`.
  - **Line 402 form change (declared):** `expect(unknownsOf(entries)).toBe(unknowns)` becomes `expect(f.unknownsMatch).toBe(true)`, where the child reports `unknownsOf(entries) === unknowns`. A failure now shows true/false, not a 16 MiB diff.
  - Order notes: the child writes all of a test's files up front (so `exact.yaml`, `one.yaml`, `both.yaml`, `last.yaml`, `cut.yaml` exist before the first refusal run); each command reads only the file it is named, so no result changes. `recordHandEdit` of the second book stays at the point where `bookWith` ran. Fixture strings are built in the parent from the returned values (byte-identical).
  - Guarded meaning kept: same refusals (VERSION_TOO_LARGE with the byte, P4 and check-3 messages), same exact-16777216 pass, same 11 NFR-15 children, same `state()` checks; fixtures still built by the core writer, 1024 entries at a time; only where counting runs changes.
- **B-E2 `test/cli/prices-heap.test.ts`** (2 tests). S1 and S2: the builds at old 160-167 and 196-208 (and `rate`, `code`, `id`, `close`, `masterText`, old 43-88) move into the plain builder child `BUILDER` (new 36-110, `build()` 112-146, SIGKILL `BUILDER_KILL_MS` 100 s inside the 120 s slot of `timeout()`, line 28 unedited). `count(after)` is read once, `count(before)` once, `count(master)` once, `count(after)` once in case 2. The child writes `before` and the master into the book, returns bytes, counts, the sha-256 of `after`, and the command's subject (`BASE/QUOTE` and currency for case 1, `id(N)` for case 2), so the parent holds no `rate`/`id` copy. The sha checks (old 188, 226) compare the written file's sha-256 with the child's `shaAfter`. Expects keep comparison and bound, operands now `built.*`: old 170-173 and 198-199, 209-211. Literal pins `15303837`, `144178491`, `16777188` untouched. Removed because unused: imports `writeFileSync`, `parseWork`, `stringifyBook`, `buildPricesFile`, `Close`, `Rate`; helpers `count`, `bytes`, `code`, `CODES`, `rate`, `id`, `close`, `masterText`. Header comment line 8 reworded ("the text the builder child built"); no code meaning.
- **B-E3 `test/cli/positions-diff-heap.test.ts`** (1 test). In the existing builder child: `count(accounts, n, parent)` memoises in a `Map` keyed by `accounts[0] | parent | n`; `work` (old line 72, default budget) reads `count(accounts, n, parent)`; `workNext` (old 73) now hits the memo. At the final n, count(n) is at most MAX (the loop ends only there), so the default-budget `work` equals the memoised full count (plan section 3 rule 6). Test body and expects unedited. Fixture bytes unchanged.
- **B-E4 `test/cli/positions-import-heap.test.ts`** (2 tests). S1 only: `count(master)` at old lines 471 and 497 becomes `const masterCount = count(master)` (new 471) read at 472 and in the fixture line (new 498). Expects unedited in meaning.
- Only imports this edit left unused were removed (listed above). No other edit to an existing test line, assertion, skip or timeout. `vitest.config.ts` and `test/helpers/` untouched.

## Criterion 7 (partly mine)
- `npm run lint`, `npm run typecheck`, `npm run build` exit 0 on the head; prettier check clean on the 4 files.
- Gate-form full run: not run by me (Orchestrator's T1). Expected T1 about 1550 s per a640c041.
- Hosted CI: after the owner's push, not yet.

## Deviations and open items
1. Base is 0bf5db89, not aadbce40 (above). BA/PM to fix criteria 1, 3, 6 and A1/A2 wording; criterion 7's reference is batch 52's T2 (2172 s).
2. Criterion 5's "master count + 1000000" does not turn prices-heap case 2 red (9 M margin); +10000000 does (above).
3. B-E4 (positions-import-heap) saves 1.9 s, below its 5 s estimate and inside noise; criterion 1 holds (faster, total 87.12 s), but R-152-1 applies.
4. The QE product mutant (criterion 5, second bullet), the owner's signature on B-E1 to B-E4, and the T1 gate are open.
5. Suite lock: I held it for three runs (smoke, criterion 1 series, fault probes), each released by its EXIT trap; none overlapped another session.

## Exact diff (`git diff 0bf5db89 ea8050cf`)
```diff
diff --git a/test/cli/instruments-heap.test.ts b/test/cli/instruments-heap.test.ts
index 2b38a5a1..80e7bc15 100644
--- a/test/cli/instruments-heap.test.ts
+++ b/test/cli/instruments-heap.test.ts
@@ -11,16 +11,9 @@
 // The child's exit is asserted; maxRSS and wall time are recorded, never asserted.
 // A heap abort is an NFR-15 finding for the Architect, never a test edit.
 import { spawnSync } from "node:child_process";
-import { writeFileSync } from "node:fs";
-import path from "node:path";
 import { fileURLToPath } from "node:url";
 import { describe, expect, it } from "vitest";
-import { storedUnknown, syncUnknowns } from "../../src/core/book/unknowns.js";
-import {
-  PARSE_WORK_MAX,
-  parseWork,
-  stringifyBook,
-} from "../../src/core/model/yaml.js";
+import { PARSE_WORK_MAX } from "../../src/core/model/yaml.js";
 import {
   git,
   makeBook,
@@ -29,7 +22,6 @@ import {
   snapshot,
   tempDir,
 } from "../helpers/book.js";
-import { mostEntriesWithin } from "../helpers/policy.js";
 
 const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
 const LIMIT = 16777216;
@@ -38,6 +30,8 @@ const INPUT_MAX = 1048576;
 const KILL_MS = 120_000;
 /** A test's timeout: its children's timers plus 60 s, plus the parent's fixture work. */
 const timeout = (children: number) => children * KILL_MS + 60_000 + 120_000;
+/** The builder child's SIGKILL timer: inside the 120 s "parent's fixture work" slot of timeout(). */
+const BUILDER_KILL_MS = 100_000;
 
 const BYTES_MSG =
   "the new instrument master would be larger than 16777216 bytes";
@@ -50,56 +44,195 @@ const UNKNOWNS_MSG =
 const UNKNOWNS_HINT =
   "each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is 16777216 bytes (16 MiB)";
 
-const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
-const bytes = (text: string) => Buffer.byteLength(text);
-
 /** Fixed-width ids under a prefix, so entries of one shape add the same bytes. */
 const id = (prefix: string, i: number) =>
   `${prefix}${i.toString(36).toUpperCase().padStart(5, "0")}`;
 
-type Entry = Record<string, unknown>;
-/** The stored forms, keys in ADR-0006 order. */
-const minimal = (i: string, name = "n"): Entry => ({
-  id: i,
-  name,
-  type: "etf",
-  currency: "EUR",
-});
-const withSleeve = (i: string, name: string): Entry => ({
-  ...minimal(i, name),
-  sleeve: "growth",
-});
-const gapFree = (i: string, name = "n"): Entry => ({
-  ...withSleeve(i, name),
-  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } },
-});
+const DIST = (rel: string) =>
+  new URL(`../../dist/${rel}`, import.meta.url).href;
 
-/** stringifyBook of the whole list, written 1024 entries at a time (the writer's form). */
-function bookList<T>(items: readonly T[], map: (t: T) => unknown): string {
+// The fixture builder runs in its own plain child (heap 4096 MiB, no coverage),
+// so the test worker never builds, counts or holds a fixture. It builds every
+// file through the core writer (stringifyBook, 1024 entries at a time as the
+// writer writes), counts with the exported parseWork, writes the files the
+// command reads into the directories it is given, and returns the lengths and
+// counts the parent asserts before it runs the command.
+const BUILDER = `
+const [{ PARSE_WORK_MAX, parseWork, stringifyBook }, { storedUnknown, syncUnknowns }, fs, path] = await Promise.all([
+  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
+  import(${JSON.stringify(DIST("core/book/unknowns.js"))}),
+  import("node:fs"), import("node:path")]);
+const { which, root, root2, cwd } = JSON.parse(process.argv[1]);
+const LIMIT = 16777216;
+const INPUT_MAX = 1048576;
+const count = (text) => parseWork(text, Number.MAX_SAFE_INTEGER);
+const bytes = (text) => Buffer.byteLength(text);
+const put = (dir, rel, text) => fs.writeFileSync(path.join(dir, rel), text);
+// Fixed-width ids under a prefix, so entries of one shape add the same bytes.
+const id = (prefix, i) => prefix + i.toString(36).toUpperCase().padStart(5, "0");
+// The stored forms, keys in ADR-0006 order.
+const minimal = (i, name = "n") => ({ id: i, name, type: "etf", currency: "EUR" });
+const withSleeve = (i, name) => ({ ...minimal(i, name), sleeve: "growth" });
+const gapFree = (i, name = "n") => ({ ...withSleeve(i, name),
+  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } } });
+// stringifyBook of the whole list, written 1024 entries at a time (the writer's form).
+const bookList = (items, map) => {
   if (items.length === 0) return stringifyBook([]);
-  const parts: string[] = [];
+  const parts = [];
   for (let i = 0; i < items.length; i += 1024) {
     parts.push(stringifyBook(items.slice(i, i + 1024).map(map)));
   }
   return parts.join("");
+};
+const master = (entries) => bookList(entries, (e) => e);
+// unknowns.yaml for entries as the writer builds it, first_seen 2.
+const unknownsOf = (entries) =>
+  bookList(syncUnknowns([], entries, 2).unknowns, storedUnknown);
+// The formula of test/helpers/policy.ts mostEntriesWithin (a .ts helper a child cannot import).
+const mostEntriesWithin = (make, counter, budget) => {
+  const w1 = counter(make(1000));
+  const per = (counter(make(2000)) - w1) / 1000;
+  return 1000 + Math.floor((budget - w1) / per);
+};
+let out;
+if (which === 15) {
+  // Long-string entries with no exposure maps: bytes bind long before the count.
+  const NAME = 8000;
+  const one = bytes(master([withSleeve(id("B", 0), "x".repeat(NAME))]));
+  const n = Math.floor(16_500_000 / one);
+  const book = Array.from({ length: n }, (_, i) => withSleeve(id("B", i), "x".repeat(NAME)));
+  const text = master(book);
+  const extra = withSleeve("ZZMARK-NEW", "ZZMARK".repeat(50_000));
+  const merged = text + master([extra]);
+  const input = JSON.stringify([extra]) + "\\n";
+  put(root, "instruments.yaml", text);
+  put(root, "unknowns.yaml", unknownsOf(book));
+  put(cwd, "big.yaml", input);
+  // Exactly 16777216 bytes, gap-free (check 3 passes), within the budget.
+  const exactBook = master(book.map((e) => gapFree(String(e.id), String(e.name))));
+  const base = bytes(master([gapFree("ZZMARK-NEW", "x")]));
+  const fill = LIMIT - bytes(exactBook) - base + 1;
+  const last = gapFree("ZZMARK-NEW", "x".repeat(fill));
+  const exact = exactBook + master([last]);
+  const unknowns = "[]\\n";
+  const exactInput = JSON.stringify([last]) + "\\n";
+  put(root2, "instruments.yaml", exactBook);
+  put(root2, "unknowns.yaml", unknowns);
+  put(cwd, "exact.yaml", exactInput);
+  out = { n, textBytes: bytes(text), textCount: count(text), mergedBytes: bytes(merged),
+    mergedCount: count(merged), inputBytes: bytes(input), exactBytes: bytes(exact),
+    exactCount: count(exact), unknownsBytes: bytes(unknowns), exactInputBytes: bytes(exactInput) };
+} else if (which === 16) {
+  // The canonical minimal master with the most entries within the budget (B5).
+  const minimals = (k) => Array.from({ length: k }, (_, i) => minimal(id("M", i)));
+  const n = mostEntriesWithin((k) => master(minimals(k)), count, PARSE_WORK_MAX);
+  const book = minimals(n);
+  const text = master(book);
+  const extra = minimal("ZZMARK-NEW");
+  const merged = text + master([extra]);
+  // unknowns.yaml is [] here: check 2 refuses before the unknowns are built.
+  put(root, "instruments.yaml", text);
+  put(root, "unknowns.yaml", "[]\\n");
+  put(cwd, "one.yaml", JSON.stringify([extra]) + "\\n");
+  // Over both: a name of U+0085, escaped to 6 bytes a character when written.
+  const nel = String.fromCodePoint(0x85);
+  const wide = minimal("ZZMARK-NEW", nel.repeat(520_000));
+  const wideInput = JSON.stringify([wide]) + "\\n";
+  const both = text + master([wide]);
+  put(cwd, "both.yaml", wideInput);
+  // The largest gap-free master within the budget (U1: a minimal one gets check 3).
+  const frees = (k) => Array.from({ length: k }, (_, i) => gapFree(id("F", i)));
+  const gn = mostEntriesWithin((k) => master(frees(k)), count, PARSE_WORK_MAX);
+  const all = frees(gn);
+  const largest = master(all);
+  put(root2, "instruments.yaml", master(all.slice(0, -1)));
+  put(root2, "unknowns.yaml", "[]\\n");
+  put(cwd, "last.yaml", JSON.stringify(all.slice(-1)) + "\\n");
+  out = { n, textBytes: bytes(text), textCount: count(text), mergedBytes: bytes(merged),
+    mergedCount: count(merged), wideInputBytes: bytes(wideInput), bothBytes: bytes(both),
+    bothCount: count(both), gn, largestBytes: bytes(largest), largestCount: count(largest),
+    largestNextCount: count(largest + master([gapFree(id("F", gn))])) };
+} else if (which === 18) {
+  // G entries with all four gaps, the most whose unknowns.yaml fits the bound.
+  const gaps = (k) => Array.from({ length: k }, (_, i) => minimal(id("G", i)));
+  // Fixed-width ids: each instrument adds the same unknowns bytes.
+  const uPer = (bytes(unknownsOf(gaps(2000))) - bytes(unknownsOf(gaps(1000)))) / 1000;
+  const G = Math.floor(LIMIT / uPer);
+  const unknowns = unknownsOf(gaps(G));
+  // Then gap-free entries up to the budget or the byte bound, whichever binds
+  // first; ids G... sort before H..., so the master is in the writer's order.
+  const free = (k) => Array.from({ length: k }, (_, i) => gapFree(id("H", i)));
+  const base = gaps(G);
+  const full = (k) => master([...base, ...free(k)]);
+  const full1000 = full(1000);
+  const full2000 = full(2000);
+  const count1000 = count(full1000);
+  const bytes1000 = bytes(full1000);
+  const fPer = (count(full2000) - count1000) / 1000;
+  const bPer = (bytes(full2000) - bytes1000) / 1000;
+  const F = Math.min(
+    1000 + Math.floor((PARSE_WORK_MAX - count1000) / fPer),
+    1000 + Math.floor((LIMIT - bytes1000) / bPer));
+  const text = full(F);
+  const entries = [...base, ...free(F)];
+  put(root, "instruments.yaml", text);
+  put(root, "unknowns.yaml", unknowns);
+  // Replaces one gap-free entry with a same-length name: same bytes, same count.
+  put(cwd, "one.yaml", JSON.stringify([gapFree(id("H", 0), "m")]) + "\\n");
+  out = { G, F, uPer, fPer, bPer, unknownsBytes: bytes(unknowns), textBytes: bytes(text),
+    textCount: count(text), unknownsMatch: unknownsOf(entries) === unknowns };
+} else {
+  const row = (i) => "{id: Q" + i.toString(36).toUpperCase().padStart(3, "0") + ",name: n,type: etf,currency: EUR}";
+  const input = (k) => "[" + Array.from({ length: k }, (_, i) => row(i)).join(",") + "]\\n";
+  const k = Math.floor((INPUT_MAX - 3) / (row(0).length + 1));
+  const entries = (m) => Array.from({ length: m }, (_, i) =>
+    minimal("Q" + i.toString(36).toUpperCase().padStart(3, "0")));
+  const text = master(entries(k));
+  const unknowns = unknownsOf(entries(k));
+  const flow = input(k);
+  put(cwd, "flow.yaml", flow);
+  // Fixed-width ids: each instrument adds the same unknowns bytes.
+  const uPer = (bytes(unknownsOf(entries(2000))) - bytes(unknownsOf(entries(1000)))) / 1000;
+  const cut = Math.floor(LIMIT / uPer);
+  const under = bytes(unknownsOf(entries(cut)));
+  put(cwd, "cut.yaml", input(cut));
+  out = { k, inputBytes: bytes(flow), textBytes: bytes(text), textCount: count(text),
+    unknownsBytes: bytes(unknowns), uPer, cut, under };
 }
+process.stdout.write(JSON.stringify(out));
+`;
 
-const master = (entries: readonly Entry[]) => bookList(entries, (e) => e);
-
-/** unknowns.yaml for `entries` as the writer builds it, first_seen 2. */
-const unknownsOf = (entries: readonly Entry[]) =>
-  bookList(
-    syncUnknowns([], entries as { id: string }[], 2).unknowns,
-    storedUnknown,
+/** Builds a case's fixture files in the builder child, SIGKILL at BUILDER_KILL_MS. */
+function build<T>(
+  which: 15 | 16 | 18 | 23,
+  dirs: { root: string; root2?: string; cwd: string },
+): T {
+  const t0 = Date.now();
+  const out = spawnSync(
+    process.execPath,
+    [
+      "--max-old-space-size=4096",
+      "--input-type=module",
+      "-e",
+      BUILDER,
+      JSON.stringify({ which, ...dirs }),
+    ],
+    {
+      encoding: "utf8",
+      maxBuffer: 1 << 20,
+      timeout: BUILDER_KILL_MS,
+      killSignal: "SIGKILL",
+    },
   );
-
-/** A book holding these files, recorded in the ledger so the write scan passes. */
-function bookWith(files: { master: string; unknowns: string }): string {
-  const root = makeBook();
-  writeFileSync(path.join(root, "instruments.yaml"), files.master);
-  writeFileSync(path.join(root, "unknowns.yaml"), files.unknowns);
-  recordHandEdit(root, "instruments.yaml", "unknowns.yaml");
-  return root;
+  console.log(
+    `CAP-152 builder child criterion ${which}: exit ${String(out.status)}, ${Date.now() - t0} ms wall`,
+  );
+  if (out.status !== 0) {
+    throw new Error(
+      `builder child exit ${String(out.status)}, signal ${String(out.signal)}: ${out.stderr.slice(0, 400)}`,
+    );
+  }
+  return JSON.parse(out.stdout) as T;
 }
 
 /** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
@@ -193,25 +326,29 @@ describe("criterion 15: VERSION_TOO_LARGE check 1, and exactly 16777216 bytes",
     "a merged master over 16777216 bytes refuses on the dry run and the apply, book byte-identical; exactly 16777216 bytes passes",
     ({ annotate }) => {
       // Long-string entries with no exposure maps: bytes bind long before the count.
-      const NAME = 8000;
-      const one = bytes(master([withSleeve(id("B", 0), "x".repeat(NAME))]));
-      const n = Math.floor(16_500_000 / one);
-      const book = Array.from({ length: n }, (_, i) =>
-        withSleeve(id("B", i), "x".repeat(NAME)),
-      );
-      const text = master(book);
-      const extra = withSleeve("ZZMARK-NEW", "ZZMARK".repeat(50_000));
-      const merged = text + master([extra]);
-      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
-      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(bytes(merged)).toBeGreaterThan(LIMIT);
-      expect(count(merged)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      const root = bookWith({ master: text, unknowns: unknownsOf(book) });
+      const root = makeBook();
+      const root2 = makeBook();
       const cwd = tempDir();
-      const input = `${JSON.stringify([extra])}\n`;
-      expect(bytes(input)).toBeLessThanOrEqual(INPUT_MAX);
-      writeFileSync(path.join(cwd, "big.yaml"), input);
-      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${n} entries), input ${bytes(input)} bytes, merged ${bytes(merged)} bytes`;
+      const f = build<{
+        n: number;
+        textBytes: number;
+        textCount: number;
+        mergedBytes: number;
+        mergedCount: number;
+        inputBytes: number;
+        exactBytes: number;
+        exactCount: number;
+        unknownsBytes: number;
+        exactInputBytes: number;
+      }>(15, { root, root2, cwd });
+      const n = f.n;
+      expect(f.textBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.textCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(f.mergedBytes).toBeGreaterThan(LIMIT);
+      expect(f.mergedCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      recordHandEdit(root, "instruments.yaml", "unknowns.yaml");
+      expect(f.inputBytes).toBeLessThanOrEqual(INPUT_MAX);
+      const fixture = `fixture: instruments.yaml ${f.textBytes} bytes (${n} entries), input ${f.inputBytes} bytes, merged ${f.mergedBytes} bytes`;
       console.log(`CAP-011 criterion 15: ${fixture}`);
       void annotate(fixture);
       const before = state(root);
@@ -237,21 +374,11 @@ describe("criterion 15: VERSION_TOO_LARGE check 1, and exactly 16777216 bytes",
       expect(state(root)).toEqual(before);
 
       // Exactly 16777216 bytes, gap-free (check 3 passes), within the budget.
-      const exactBook = master(
-        book.map((e) => gapFree(String(e.id), String(e.name))),
-      );
-      const root2 = bookWith({ master: exactBook, unknowns: "[]\n" });
-      const base = bytes(master([gapFree("ZZMARK-NEW", "x")]));
-      const fill = LIMIT - bytes(exactBook) - base + 1;
-      const last = gapFree("ZZMARK-NEW", "x".repeat(fill));
-      const exact = exactBook + master([last]);
-      const unknowns = "[]\n";
-      expect(bytes(exact)).toBe(LIMIT);
-      expect(count(exact)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
-      const exactInput = `${JSON.stringify([last])}\n`;
-      expect(bytes(exactInput)).toBeLessThanOrEqual(INPUT_MAX);
-      writeFileSync(path.join(cwd, "exact.yaml"), exactInput);
+      recordHandEdit(root2, "instruments.yaml", "unknowns.yaml");
+      expect(f.exactBytes).toBe(LIMIT);
+      expect(f.exactCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(f.unknownsBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.exactInputBytes).toBeLessThanOrEqual(INPUT_MAX);
       const got = record(
         "criterion 15 exact-bound dry run",
         child(dryRun("exact.yaml", root2), cwd),
@@ -269,25 +396,30 @@ describe("criterion 16: VERSION_TOO_LARGE check 2 (P4), over both limits, the la
     ({ annotate }) => {
       const cwd = tempDir();
       // The canonical minimal master with the most entries within the budget (B5).
-      const minimals = (k: number) =>
-        Array.from({ length: k }, (_, i) => minimal(id("M", i)));
-      const n = mostEntriesWithin(
-        (k) => master(minimals(k)),
-        count,
-        PARSE_WORK_MAX,
-      );
-      const book = minimals(n);
-      const text = master(book);
-      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
-      const extra = minimal("ZZMARK-NEW");
-      const merged = text + master([extra]);
-      expect(bytes(merged)).toBeLessThanOrEqual(LIMIT);
-      expect(count(merged)).toBeGreaterThan(PARSE_WORK_MAX);
+      const root = makeBook();
+      const root2 = makeBook();
+      const f = build<{
+        n: number;
+        textBytes: number;
+        textCount: number;
+        mergedBytes: number;
+        mergedCount: number;
+        wideInputBytes: number;
+        bothBytes: number;
+        bothCount: number;
+        gn: number;
+        largestBytes: number;
+        largestCount: number;
+        largestNextCount: number;
+      }>(16, { root, root2, cwd });
+      const n = f.n;
+      expect(f.textCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(f.textBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.mergedBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.mergedCount).toBeGreaterThan(PARSE_WORK_MAX);
       // unknowns.yaml is [] here: check 2 refuses before the unknowns are built.
-      const root = bookWith({ master: text, unknowns: "[]\n" });
-      writeFileSync(path.join(cwd, "one.yaml"), `${JSON.stringify([extra])}\n`);
-      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${n} minimal entries, count ${count(text)}), merged count ${count(merged)}`;
+      recordHandEdit(root, "instruments.yaml", "unknowns.yaml");
+      const fixture = `fixture: instruments.yaml ${f.textBytes} bytes (${n} minimal entries, count ${f.textCount}), merged count ${f.mergedCount}`;
       console.log(`CAP-011 criterion 16: ${fixture}`);
       void annotate(fixture);
       const before = state(root);
@@ -309,14 +441,9 @@ describe("criterion 16: VERSION_TOO_LARGE check 2 (P4), over both limits, the la
       expect(state(root)).toEqual(before);
 
       // Over both: a name of U+0085, escaped to 6 bytes a character when written.
-      const nel = String.fromCodePoint(0x85);
-      const wide = minimal("ZZMARK-NEW", nel.repeat(520_000));
-      const wideInput = `${JSON.stringify([wide])}\n`;
-      const both = text + master([wide]);
-      expect(bytes(wideInput)).toBeLessThanOrEqual(INPUT_MAX);
-      expect(bytes(both)).toBeGreaterThan(LIMIT);
-      expect(count(both)).toBeGreaterThan(PARSE_WORK_MAX);
-      writeFileSync(path.join(cwd, "both.yaml"), wideInput);
+      expect(f.wideInputBytes).toBeLessThanOrEqual(INPUT_MAX);
+      expect(f.bothBytes).toBeGreaterThan(LIMIT);
+      expect(f.bothCount).toBeGreaterThan(PARSE_WORK_MAX);
       const got = record(
         "criterion 16 over both, dry run",
         child(dryRun("both.yaml", root), cwd),
@@ -332,29 +459,12 @@ describe("criterion 16: VERSION_TOO_LARGE check 2 (P4), over both limits, the la
       expect(state(root)).toEqual(before);
 
       // The largest gap-free master within the budget (U1: a minimal one gets check 3).
-      const frees = (k: number) =>
-        Array.from({ length: k }, (_, i) => gapFree(id("F", i)));
-      const gn = mostEntriesWithin(
-        (k) => master(frees(k)),
-        count,
-        PARSE_WORK_MAX,
-      );
-      const all = frees(gn);
-      const largest = master(all);
-      expect(count(largest)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(count(largest + master([gapFree(id("F", gn))]))).toBeGreaterThan(
-        PARSE_WORK_MAX,
-      );
-      expect(bytes(largest)).toBeLessThanOrEqual(LIMIT);
-      const root2 = bookWith({
-        master: master(all.slice(0, -1)),
-        unknowns: "[]\n",
-      });
-      writeFileSync(
-        path.join(cwd, "last.yaml"),
-        `${JSON.stringify(all.slice(-1))}\n`,
-      );
-      const passFixture = `largest within the budget: ${gn} gap-free entries, ${bytes(largest)} bytes, count ${count(largest)}`;
+      const gn = f.gn;
+      expect(f.largestCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(f.largestNextCount).toBeGreaterThan(PARSE_WORK_MAX);
+      expect(f.largestBytes).toBeLessThanOrEqual(LIMIT);
+      recordHandEdit(root2, "instruments.yaml", "unknowns.yaml");
+      const passFixture = `largest within the budget: ${gn} gap-free entries, ${f.largestBytes} bytes, count ${f.largestCount}`;
       console.log(`CAP-011 criterion 16: ${passFixture}`);
       void annotate(passFixture);
       const pass = record(
@@ -372,45 +482,33 @@ describe("criterion 18: NFR-15 instruments evidence of record", () => {
   it(
     "the largest master and the largest unknowns list the writer accepts, one-entry dry run under 1536 MiB, exits 0",
     ({ annotate }) => {
-      // G entries with all four gaps, the most whose unknowns.yaml fits the bound.
-      const gaps = (k: number) =>
-        Array.from({ length: k }, (_, i) => minimal(id("G", i)));
-      // Fixed-width ids: each instrument adds the same unknowns bytes.
-      const uPer =
-        (bytes(unknownsOf(gaps(2000))) - bytes(unknownsOf(gaps(1000)))) / 1000;
-      const G = Math.floor(LIMIT / uPer);
-      const unknowns = unknownsOf(gaps(G));
-      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
-      expect(bytes(unknowns) + uPer).toBeGreaterThan(LIMIT);
-      // Then gap-free entries up to the budget or the byte bound, whichever binds
-      // first; ids G... sort before H..., so the master is in the writer's order.
-      const free = (k: number) =>
-        Array.from({ length: k }, (_, i) => gapFree(id("H", i)));
-      const base = gaps(G);
-      const full = (k: number) => master([...base, ...free(k)]);
-      const fPer = (count(full(2000)) - count(full(1000))) / 1000;
-      const bPer = (bytes(full(2000)) - bytes(full(1000))) / 1000;
-      const F = Math.min(
-        1000 + Math.floor((PARSE_WORK_MAX - count(full(1000))) / fPer),
-        1000 + Math.floor((LIMIT - bytes(full(1000))) / bPer),
-      );
-      const text = full(F);
+      // G entries with all four gaps, the most whose unknowns.yaml fits the bound;
+      // then gap-free entries up to the budget or the byte bound, whichever binds first.
+      const root = makeBook();
+      const cwd = tempDir();
+      const f = build<{
+        G: number;
+        F: number;
+        uPer: number;
+        fPer: number;
+        bPer: number;
+        unknownsBytes: number;
+        textBytes: number;
+        textCount: number;
+        unknownsMatch: boolean;
+      }>(18, { root, cwd });
+      const { G, F } = f;
+      expect(f.unknownsBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.unknownsBytes + f.uPer).toBeGreaterThan(LIMIT);
       expect(
-        count(text) + fPer > PARSE_WORK_MAX || bytes(text) + bPer > LIMIT,
+        f.textCount + f.fPer > PARSE_WORK_MAX || f.textBytes + f.bPer > LIMIT,
       ).toBe(true);
-      const entries = [...base, ...free(F)];
-      expect(unknownsOf(entries)).toBe(unknowns);
-      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
-      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
-      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      const root = bookWith({ master: text, unknowns });
-      const cwd = tempDir();
-      // Replaces one gap-free entry with a same-length name: same bytes, same count.
-      writeFileSync(
-        path.join(cwd, "one.yaml"),
-        `${JSON.stringify([gapFree(id("H", 0), "m")])}\n`,
-      );
-      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${G} four-gap + ${F} gap-free entries, count ${count(text)} of ${PARSE_WORK_MAX}), unknowns.yaml ${bytes(unknowns)} bytes (${4 * G} entries)`;
+      expect(f.unknownsMatch).toBe(true);
+      expect(f.unknownsBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.textBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.textCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      recordHandEdit(root, "instruments.yaml", "unknowns.yaml");
+      const fixture = `fixture: instruments.yaml ${f.textBytes} bytes (${G} four-gap + ${F} gap-free entries, count ${f.textCount} of ${PARSE_WORK_MAX}), unknowns.yaml ${f.unknownsBytes} bytes (${4 * G} entries)`;
       console.log(`CAP-011 criterion 18: ${fixture}`);
       void annotate(fixture);
       const got = record(
@@ -428,25 +526,24 @@ describe("criterion 23: VERSION_TOO_LARGE check 3", () => {
   it(
     "a 1 MiB flow input of minimal entries on a fresh book builds an unknowns list over the bound: refused on the dry run and the apply, book byte-identical; cut under the bound it passes",
     ({ annotate }) => {
-      const row = (i: number) =>
-        `{id: Q${i.toString(36).toUpperCase().padStart(3, "0")},name: n,type: etf,currency: EUR}`;
-      const input = (k: number) =>
-        `[${Array.from({ length: k }, (_, i) => row(i)).join(",")}]\n`;
-      const k = Math.floor((INPUT_MAX - 3) / (row(0).length + 1));
-      const entries = (m: number) =>
-        Array.from({ length: m }, (_, i) =>
-          minimal(`Q${i.toString(36).toUpperCase().padStart(3, "0")}`),
-        );
-      const text = master(entries(k));
-      const unknowns = unknownsOf(entries(k));
-      expect(bytes(input(k))).toBeLessThanOrEqual(INPUT_MAX);
-      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
-      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(bytes(unknowns)).toBeGreaterThan(LIMIT);
       const root = makeBook();
       const cwd = tempDir();
-      writeFileSync(path.join(cwd, "flow.yaml"), input(k));
-      const fixture = `fixture: input ${bytes(input(k))} bytes (${k} entries), built master ${bytes(text)} bytes, built unknowns.yaml ${bytes(unknowns)} bytes`;
+      const f = build<{
+        k: number;
+        inputBytes: number;
+        textBytes: number;
+        textCount: number;
+        unknownsBytes: number;
+        uPer: number;
+        cut: number;
+        under: number;
+      }>(23, { root, cwd });
+      const k = f.k;
+      expect(f.inputBytes).toBeLessThanOrEqual(INPUT_MAX);
+      expect(f.textBytes).toBeLessThanOrEqual(LIMIT);
+      expect(f.textCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(f.unknownsBytes).toBeGreaterThan(LIMIT);
+      const fixture = `fixture: input ${f.inputBytes} bytes (${k} entries), built master ${f.textBytes} bytes, built unknowns.yaml ${f.unknownsBytes} bytes`;
       console.log(`CAP-011 criterion 23: ${fixture}`);
       void annotate(fixture);
       const before = state(root);
@@ -471,14 +568,9 @@ describe("criterion 23: VERSION_TOO_LARGE check 3", () => {
       expect(state(root)).toEqual(before);
 
       // Fixed-width ids: each instrument adds the same unknowns bytes.
-      const uPer =
-        (bytes(unknownsOf(entries(2000))) - bytes(unknownsOf(entries(1000)))) /
-        1000;
-      const cut = Math.floor(LIMIT / uPer);
-      const under = bytes(unknownsOf(entries(cut)));
+      const { cut, under, uPer } = f;
       expect(under).toBeLessThanOrEqual(LIMIT);
       expect(under + uPer).toBeGreaterThan(LIMIT);
-      writeFileSync(path.join(cwd, "cut.yaml"), input(cut));
       const got = record(
         `criterion 23 under the bound (${cut} entries), dry run`,
         child(dryRun("cut.yaml", root), cwd),
diff --git a/test/cli/positions-diff-heap.test.ts b/test/cli/positions-diff-heap.test.ts
index 66ab3efb..b7306cbe 100644
--- a/test/cli/positions-diff-heap.test.ts
+++ b/test/cli/positions-diff-heap.test.ts
@@ -52,8 +52,13 @@ const version = (accounts, nRows, parent, source) => {
     accounts: used.map((a) => ({ account: a, as_of: "2026-11-02" })),
     positions: [], cash };
 };
-const count = (accounts, n, parent) => parseWork(new TextDecoder().decode(
-  serializeVersion(version(accounts, n, parent, "x")).bytes), Number.POSITIVE_INFINITY);
+const memo = new Map();
+const count = (accounts, n, parent) => {
+  const key = accounts[0] + "|" + parent + "|" + n;
+  if (!memo.has(key)) memo.set(key, parseWork(new TextDecoder().decode(
+    serializeVersion(version(accounts, n, parent, "x")).bytes), Number.POSITIVE_INFINITY));
+  return memo.get(key);
+};
 // The largest version the writer accepts (CAP-094): the most rows whose parse work
 // is at most PARSE_WORK_MAX. count(A, N) = c11 + (A-1)*acct + (N-1)*row, measured
 // on small versions, then checked on the full text (N fits, N + 1 does not).
@@ -69,7 +74,7 @@ function largest(accounts, parent) {
   while (count(accounts, n + 1, parent) <= PARSE_WORK_MAX) n++;
   if (Math.ceil(n / per) > accounts.length) throw new Error("too few accounts");
   const out = serializeVersion(version(accounts, n, parent, "x"));
-  const work = parseWork(new TextDecoder().decode(out.bytes));
+  const work = count(accounts, n, parent);
   const workNext = count(accounts, n + 1, parent);
   return { ...out, rows: n, accounts: Math.ceil(n / per), work, workNext };
 }
diff --git a/test/cli/positions-import-heap.test.ts b/test/cli/positions-import-heap.test.ts
index a7cb3591..5db3e888 100644
--- a/test/cli/positions-import-heap.test.ts
+++ b/test/cli/positions-import-heap.test.ts
@@ -468,7 +468,8 @@ describe("criterion 2, and criterion 1 P4 case: the import at the largest versio
       // parse-work budget, as the writer writes them (CAP-011), at most 16 MiB.
       const entries = mostEntriesWithin(masterText, count, PARSE_WORK_MAX);
       const master = masterText(entries);
-      expect(count(master)).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      const masterCount = count(master);
+      expect(masterCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
       expect(count(masterText(entries + 1))).toBeGreaterThan(PARSE_WORK_MAX);
       expect(bytes(master)).toBeLessThanOrEqual(LIMIT);
 
@@ -494,7 +495,7 @@ describe("criterion 2, and criterion 1 P4 case: the import at the largest versio
       };
       writeFileSync(path.join(root, "instruments.yaml"), master);
       recordHandEdit(root, "instruments.yaml");
-      const fixture = `fixture: head ${built.head.cash} cash rows in ${built.head.accounts} accounts, ${built.head.bytes} bytes, count ${built.head.work}; master ${entries} entries, ${bytes(master)} bytes, count ${count(master)}; (a) ${built.importRows.a} rows, csv ${built.csvBytes.a} bytes, built ${built.a.bytes} bytes, count ${built.a.work}; (b) ${built.importRows.b} rows, built ${built.b.bytes} bytes, count ${built.b.work}; PARSE_WORK_MAX ${PARSE_WORK_MAX}; builder ${wallMs} ms`;
+      const fixture = `fixture: head ${built.head.cash} cash rows in ${built.head.accounts} accounts, ${built.head.bytes} bytes, count ${built.head.work}; master ${entries} entries, ${bytes(master)} bytes, count ${masterCount}; (a) ${built.importRows.a} rows, csv ${built.csvBytes.a} bytes, built ${built.a.bytes} bytes, count ${built.a.work}; (b) ${built.importRows.b} rows, built ${built.b.bytes} bytes, count ${built.b.work}; PARSE_WORK_MAX ${PARSE_WORK_MAX}; builder ${wallMs} ms`;
       console.log(`CAP-123 ${fixture}`);
       void annotate(fixture);
       // (a) is the largest the writer accepts, (b) is one import row more; both inside the byte bound.
diff --git a/test/cli/prices-heap.test.ts b/test/cli/prices-heap.test.ts
index 24f89749..27c98ea1 100644
--- a/test/cli/prices-heap.test.ts
+++ b/test/cli/prices-heap.test.ts
@@ -5,25 +5,16 @@
 // timer. Every fixture is built at test time with the core builder and recorded
 // in the ledger, never committed; its counts are asserted before the run. The
 // parent never parses a fixture: it compares the written file's sha256 with the
-// text it built. The child's exit is asserted; maxRSS and wall time are
+// text the builder child built. The child's exit is asserted; maxRSS and wall time are
 // recorded, never asserted. A heap abort is an NFR-15 finding for the Architect,
 // never a test edit.
 import { spawnSync } from "node:child_process";
 import { createHash } from "node:crypto";
-import { readFileSync, writeFileSync } from "node:fs";
+import { readFileSync } from "node:fs";
 import path from "node:path";
 import { fileURLToPath } from "node:url";
 import { describe, expect, it } from "vitest";
-import {
-  PARSE_WORK_MAX,
-  parseWork,
-  stringifyBook,
-} from "../../src/core/model/yaml.js";
-import {
-  buildPricesFile,
-  type Close,
-  type Rate,
-} from "../../src/core/prices/file.js";
+import { PARSE_WORK_MAX } from "../../src/core/model/yaml.js";
 import { makeBook, NOW, recordHandEdit } from "../helpers/book.js";
 
 const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
@@ -34,57 +25,124 @@ const FILE = `prices/${DATE}.yaml`;
 const KILL_MS = 120_000;
 /** A test's timeout: its children's timers plus 60 s, plus the parent's fixture work. */
 const timeout = (children: number) => children * KILL_MS + 60_000 + 120_000;
+/** The builder child's SIGKILL timer: inside the 120 s "parent's fixture work" slot of timeout(). */
+const BUILDER_KILL_MS = 100_000;
 
-const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
-const bytes = (text: string) => Buffer.byteLength(text);
 const sha = (b: string | Uint8Array) =>
   createHash("sha256").update(b).digest("hex");
 
-/** The n-th three-capital code, AAA first. */
-const code = (n: number) =>
-  String.fromCharCode(
-    65 + Math.floor(n / 676),
-    65 + (Math.floor(n / 26) % 26),
-    65 + (n % 26),
-  );
+const DIST = (rel: string) =>
+  new URL(`../../dist/${rel}`, import.meta.url).href;
+
+// The fixture builder runs in its own plain child (heap 4096 MiB, no coverage),
+// so the test worker never builds, counts or holds a fixture. It builds each file
+// with the core writer (buildPricesFile, and stringifyBook 1024 entries at a
+// time for the master), writes the files the command reads, and returns the
+// byte lengths, the parse-work counts and the sha-256 of the text the command
+// must write.
+const BUILDER = `
+const [{ parseWork, stringifyBook }, { buildPricesFile }, fs, path, crypto] = await Promise.all([
+  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
+  import(${JSON.stringify(DIST("core/prices/file.js"))}),
+  import("node:fs"), import("node:path"), import("node:crypto")]);
+const { which, root, file } = JSON.parse(process.argv[1]);
+const count = (text) => parseWork(text, Number.MAX_SAFE_INTEGER);
+const bytes = (text) => Buffer.byteLength(text);
+const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
+// The n-th three-capital code, AAA first.
+const code = (n) => String.fromCharCode(
+  65 + Math.floor(n / 676), 65 + (Math.floor(n / 26) % 26), 65 + (n % 26));
 const CODES = 26 ** 3;
-/** The i-th pair: base by i / (CODES - 1), the quote any other code. */
-function rate(i: number): Rate {
+// The i-th pair: base by i / (CODES - 1), the quote any other code.
+const rate = (i) => {
   const b = Math.floor(i / (CODES - 1));
   const q = i % (CODES - 1);
-  return {
-    base: code(b),
-    quote: code(q >= b ? q + 1 : q),
-    rate: "1",
-    source: "manual",
-  };
-}
-/** Four-character ids, fixed width, so each close adds the same bytes. */
-const id = (i: number) => i.toString(36).toUpperCase().padStart(4, "0");
-const close = (i: number): Close => ({
-  instrument: id(i),
-  close: "1",
-  currency: "EUR",
-  source: "manual",
-});
-
-/** The master as the writer writes it: stringifyBook 1024 entries at a time. */
-function masterText(n: number): string {
-  const parts: string[] = [];
+  return { base: code(b), quote: code(q >= b ? q + 1 : q), rate: "1", source: "manual" };
+};
+// Four-character ids, fixed width, so each close adds the same bytes.
+const id = (i) => i.toString(36).toUpperCase().padStart(4, "0");
+const close = (i) => ({ instrument: id(i), close: "1", currency: "EUR", source: "manual" });
+// The master as the writer writes it: stringifyBook 1024 entries at a time.
+const masterText = (n) => {
+  const parts = [];
   for (let i = 0; i < n; i += 1024) {
     const ids = Array.from({ length: Math.min(1024, n - i) }, (_, k) => i + k);
-    parts.push(
-      stringifyBook(
-        ids.map((k) => ({
-          id: id(k),
-          name: "n",
-          type: "etf",
-          currency: "EUR",
-        })),
-      ),
-    );
+    parts.push(stringifyBook(ids.map((k) => ({ id: id(k), name: "n", type: "etf", currency: "EUR" }))));
   }
   return parts.join("");
+};
+let out;
+if (which === 1) {
+  const N = 201365;
+  const before = buildPricesFile({ closes: [], fx: Array.from({ length: N }, (_, i) => rate(i)) });
+  const after = buildPricesFile({ closes: [], fx: Array.from({ length: N + 1 }, (_, i) => rate(i)) });
+  fs.writeFileSync(path.join(root, file), before);
+  const { base, quote } = rate(N);
+  out = { subject: base + "/" + quote, currency: quote,
+    bytesBefore: bytes(before), bytesAfter: bytes(after),
+    countBefore: count(before), countAfter: count(after), shaAfter: sha(after) };
+} else {
+  const N = 192840;
+  const master = masterText(N + 1);
+  const before = buildPricesFile({ closes: Array.from({ length: N }, (_, i) => close(i)), fx: [] });
+  const after = buildPricesFile({ closes: Array.from({ length: N + 1 }, (_, i) => close(i)), fx: [] });
+  fs.writeFileSync(path.join(root, "instruments.yaml"), master);
+  fs.writeFileSync(path.join(root, file), before);
+  out = { subject: id(N), bytesMaster: bytes(master), countMaster: count(master),
+    bytesBefore: bytes(before), bytesAfter: bytes(after), countAfter: count(after),
+    shaAfter: sha(after) };
+}
+process.stdout.write(JSON.stringify(out));
+`;
+
+interface Built1 {
+  subject: string;
+  currency: string;
+  bytesBefore: number;
+  bytesAfter: number;
+  countBefore: number;
+  countAfter: number;
+  shaAfter: string;
+}
+
+interface Built2 {
+  subject: string;
+  bytesMaster: number;
+  countMaster: number;
+  bytesBefore: number;
+  bytesAfter: number;
+  countAfter: number;
+  shaAfter: string;
+}
+
+/** Builds a case's fixture files in `root` in the builder child, SIGKILL at BUILDER_KILL_MS. */
+function build<T>(which: 1 | 2, root: string): T {
+  const t0 = Date.now();
+  const out = spawnSync(
+    process.execPath,
+    [
+      "--max-old-space-size=4096",
+      "--input-type=module",
+      "-e",
+      BUILDER,
+      JSON.stringify({ which, root, file: FILE }),
+    ],
+    {
+      encoding: "utf8",
+      maxBuffer: 1 << 20,
+      timeout: BUILDER_KILL_MS,
+      killSignal: "SIGKILL",
+    },
+  );
+  console.log(
+    `CAP-152 builder child case ${which}: exit ${String(out.status)}, ${Date.now() - t0} ms wall`,
+  );
+  if (out.status !== 0) {
+    throw new Error(
+      `builder child exit ${String(out.status)}, signal ${String(out.signal)}: ${out.stderr.slice(0, 400)}`,
+    );
+  }
+  return JSON.parse(out.stdout) as T;
 }
 
 interface Ran {
@@ -158,34 +216,26 @@ describe("criterion 13: NFR-15, prices set in a 1536 MiB heap", () => {
     "case 1: one more minimal rate on a date holding 201365 rates; the file holds 201366",
     ({ annotate }) => {
       const N = 201365;
-      const before = buildPricesFile({
-        closes: [],
-        fx: Array.from({ length: N }, (_, i) => rate(i)),
-      });
-      const after = buildPricesFile({
-        closes: [],
-        fx: Array.from({ length: N + 1 }, (_, i) => rate(i)),
-      });
-      const per = count(after) - count(before);
-      expect(bytes(after)).toBe(15303837);
-      expect(count(after)).toBe(144178491);
-      expect(count(after)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(count(after) + per).toBeGreaterThan(PARSE_WORK_MAX);
       const root = makeBook();
-      writeFileSync(path.join(root, FILE), before);
+      const built = build<Built1>(1, root);
+      const countAfter = built.countAfter;
+      const per = countAfter - built.countBefore;
+      expect(built.bytesAfter).toBe(15303837);
+      expect(countAfter).toBe(144178491);
+      expect(countAfter).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(countAfter + per).toBeGreaterThan(PARSE_WORK_MAX);
       recordHandEdit(root, FILE);
-      const fixture = `fixture: ${FILE} ${bytes(before)} bytes (${N} rates); built ${bytes(after)} bytes, count ${count(after)} of ${PARSE_WORK_MAX}`;
+      const fixture = `fixture: ${FILE} ${built.bytesBefore} bytes (${N} rates); built ${built.bytesAfter} bytes, count ${countAfter} of ${PARSE_WORK_MAX}`;
       console.log(`CAP-021 criterion 13 case 1: ${fixture}`);
       void annotate(fixture);
-      const { base, quote } = rate(N);
       const got = record(
         "criterion 13 case 1 (201366 rates)",
-        child(set(root, `${base}/${quote}`, quote)),
+        child(set(root, built.subject, built.currency)),
         annotate,
       );
       expect(got?.out).toBeUndefined();
       expect(got?.code).toBe(0);
-      expect(sha(readFileSync(path.join(root, FILE)))).toBe(sha(after));
+      expect(sha(readFileSync(path.join(root, FILE)))).toBe(built.shaAfter);
     },
     timeout(1),
   );
@@ -194,36 +244,26 @@ describe("criterion 13: NFR-15, prices set in a 1536 MiB heap", () => {
     "case 2: one more close on a date holding 192840 closes, the master holding them and the new one; the file holds 192841",
     ({ annotate }) => {
       const N = 192840;
-      const master = masterText(N + 1);
-      expect(bytes(master)).toBeLessThanOrEqual(LIMIT);
-      expect(count(master)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      const before = buildPricesFile({
-        closes: Array.from({ length: N }, (_, i) => close(i)),
-        fx: [],
-      });
-      const after = buildPricesFile({
-        closes: Array.from({ length: N + 1 }, (_, i) => close(i)),
-        fx: [],
-      });
-      const per = bytes(after) - bytes(before);
-      expect(bytes(after)).toBe(16777188);
-      expect(count(after)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(bytes(after) + per).toBeGreaterThan(LIMIT);
       const root = makeBook();
-      writeFileSync(path.join(root, "instruments.yaml"), master);
-      writeFileSync(path.join(root, FILE), before);
+      const built = build<Built2>(2, root);
+      expect(built.bytesMaster).toBeLessThanOrEqual(LIMIT);
+      expect(built.countMaster).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      const per = built.bytesAfter - built.bytesBefore;
+      expect(built.bytesAfter).toBe(16777188);
+      expect(built.countAfter).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(built.bytesAfter + per).toBeGreaterThan(LIMIT);
       recordHandEdit(root, "instruments.yaml", FILE);
-      const fixture = `fixture: instruments.yaml ${bytes(master)} bytes (${N + 1} entries, count ${count(master)}), ${FILE} ${bytes(before)} bytes (${N} closes); built ${bytes(after)} bytes, count ${count(after)}`;
+      const fixture = `fixture: instruments.yaml ${built.bytesMaster} bytes (${N + 1} entries, count ${built.countMaster}), ${FILE} ${built.bytesBefore} bytes (${N} closes); built ${built.bytesAfter} bytes, count ${built.countAfter}`;
       console.log(`CAP-021 criterion 13 case 2: ${fixture}`);
       void annotate(fixture);
       const got = record(
         "criterion 13 case 2 (192841 closes)",
-        child(set(root, id(N))),
+        child(set(root, built.subject)),
         annotate,
       );
       expect(got?.out).toBeUndefined();
       expect(got?.code).toBe(0);
-      expect(sha(readFileSync(path.join(root, FILE)))).toBe(sha(after));
+      expect(sha(readFileSync(path.join(root, FILE)))).toBe(built.shaAfter);
     },
     timeout(1),
   );
```
