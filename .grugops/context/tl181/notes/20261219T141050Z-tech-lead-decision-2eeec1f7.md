---
id: 20261219T141050Z-tech-lead-decision-2eeec1f7
kind: decision
by: tech-lead
at: 2026-12-19T14:10:50.263Z
verified_by: 
confidence: high
refs:
  - CAP-181
  - CAP-179
  - CAP-173
  - CAP-028
  - CAP-152
  - NFR-10
  - NFR-15
  - ADR-0001
  - cdf5a99e
  - 59e71182
  - 62573230
supersedes: 
seal: sha256:f8c445c83384541236f0a921b6ee2092269cbf8a8ecdd24ef41e9b0902c60e0e
---

Tech Lead plan for CAP-181 and check of CAP-179 (routing 62573230, 2026-12-19). No repository code, test or ticket changed. I tried both edits in private copies in the scratchpad; the exact patches are at the end of this note.

## Answer

| | CAP-181 | CAP-179 |
|---|---|---|
| Level | **mid**, sum 4 | **mid**, sum 3, unchanged |
| Adapter | `grugops-software-engineer-mid` | `grugops-software-engineer-mid` |
| Start | now | when batch 57 is on `main` |
| E-lines | 3, for QE/E2E | 3, for QE/E2E |
| Owner item | none | none |
| Watch | criterion 1 is tight for `cap129-command-listings` | expected saving is about 70 s, not 110 s; the floor is 55 s |

## CAP-181

**Base:** local `main` b818acef. The three files are the same there, at 6acd2ce2 and on batch 57, so the batch can land before or after.

**Score**

| Factor | Score | Fact |
|---|---|---|
| F1 files | 1 | 3 test files |
| F2 spec | 0 | exact edits below |
| F3 risk | 2 | test integrity |
| F4 novelty | 0 | precedent `test/cli/cap129-scan-parity.test.ts` |
| F5 test burden | 1 | existing tests in one layer, checked in 3 files |
| F6 blast radius | 0 | no file imports these three |

Sum 4. Rules 5 and 7 give mid.

**Tasks.** One per file, all in `test/cli/`. Patch A has the exact text.

- **T1 / E-181-1, `cap129-command-listings.test.ts`.** `beforeAll` builds the 1-file and the 64-file book once and copies them to a directory of their own. The test passes `shared(1)` and `shared(64)` to `counted`, which already runs each command on a copy. `bookWith` and `counted` do not change. One comment changes from "two books" to "two copies".
- **T2 / E-181-2, `cap128-qe.test.ts`.** The `computeBook` call moves from `bookWith` to `beforeAll`. `bookWith(text)` copies the shared book, then writes `instruments.yaml`.
- **T3 / E-181-3, `cap128-repeated-id.test.ts`.** The same, in `freshBook(m)`.

**Points to keep**
- The per-test `cache` and its `afterEach` stay. Each test still gets its own books.
- `beforeAll` needs its own limit: the default for a hook is 10 s, and on macOS one build took about 20 s. I use 120 s, as the precedent does. It is a new limit; no existing one changes. Name it in E-181-1 to E-181-3 for QE.
- The check that a shared book is unchanged goes in `afterAll`, not in a new test, so the test count stays 4, 50 and 26. It compares `fullSnapshot`, `.git` and mtimes included.
- Keep the `dir === ""` guard. Without it, a failed `beforeAll` could lead to `rmSync` on the wrong path.

**Tests**

| Given / when / then | My probe, on Linux |
|---|---|
| Given base and candidate, when each file runs, then names and counts are equal and all pass | 4, 50 and 26, names equal |
| Given the candidate, when tests run with `--sequence.shuffle.tests --sequence.seed=1`, then 2, then 3, then all pass | pass, 9 runs |
| Given a throwaway edit that writes into a shared book, when the file runs, then it exits 1 | exit 1 in `cap129-command-listings` and `cap128-repeated-id`; not tried in `cap128-qe` |
| Given a product mutant, when applied to both, then the same tests fail | same 4, 41 and 17 tests fail on both sides |
| Given the diff, then no existing `expect` line changes | the only `expect` lines in the patch are the 3 new `afterAll` checks |

Typecheck, eslint and prettier pass on the three files. The gate and coverage (criterion 6) were not run.

My mutants, if QE wants them: drop the repeated-id check in `src/core/instruments/master.ts` (line 137), and list `prices/` once more in `walkBook` (`src/core/book/read.ts`, line 416) when it holds more than one file. QE still picks its own.

**Speed**, process wall in seconds, one core, Node 26.14.0, other work running on the machine:

| File | Base | Candidate | Criterion 1 |
|---|---|---|---|
| `cap129-command-listings`, 4 pairs | 19.1, 28.0, 27.5, 27.6 | 9.9, 13.4, 13.4, 13.3 | 52%, 48%, 49%, 48% of base; the limit is 50% |
| `cap128-qe`, 1 pair | 22.9 | 7.0 | met |
| `cap128-repeated-id`, 1 pair | 21.5 | 8.6 | met |

- **Why the first file is tight:** about 6 s of each run is vitest start-up and the `tsc` build, which no edit here can remove. The tests themselves drop from about 21.6 s to 3.1 s, plus one build in `beforeAll` of about 4 s.
- **How to measure:** 3 base/candidate pairs per file, alternating, without `--coverage`, and compare medians. With coverage, one pair gave 51%. Record all walls.
- If the median is still over half, the ticket comes back to me, as the criterion says. Changing that limit is the owner's decision (AGENTS.md), so I do not propose it now.
- **On macOS** the three files took 227 s in batch 55. At the same ratios about 170 s of that goes away, or about 85 s of the leg with two files at once. Estimate, `UNKNOWN - verify`. That is more than CAP-179 is expected to save there, so this ticket is worth starting first.

**Dropped:** a shared helper in `test/helpers/` (out of scope), one book shared by both CAP-128 files (separate workers), and a faster way to write the 64 prices files (it would change the ledger).

**Floor:** each test has its own copy, the NFR-10 compare on every run stays, and the shared-book check stays.

## CAP-179

**Checked at aff5bf1e.** `render-heap.test.ts` is identical there, at bbe714ab, on batch 57 and on the CAP-173 branch. The ticket's line numbers hold, and (a), (c) and (f) all call `fullUnknowns`. **The plan stands, with four corrections:**

1. **The saving is smaller at today's speed.** The 110 s came from batch 55, when the machine ran this file at half speed. From batch 56's times (385.7 s for (a) to (e)) I now expect:

| Part | Saving | Basis |
|---|---|---|
| T1 `fullUnknowns` | about 25 s | (c) spends about 11 s outside its children |
| T2 case (b) | about 33 s | (b) spends about 43 s outside its children |
| T3 counting | about 12 s | the same edit saved 8.3 s in `positions-diff-heap` (CAP-152) |
| **Total** | **about 70 s** | estimate, `UNKNOWN - verify` |

   Criterion 1 asks for 55 s, so the margin is about 15 s. Without T2 it fails. I did not re-estimate macOS.
2. **In `BUILDER_A` only the positions are counted twice** (4 full counts become 2). The master and prices counts do not repeat, so leave them.
3. **In (b), every instrument is held** (72634 of 72634), so there is no "one more row" value. Criterion 4 has nothing to move there. The byte size of the next master cannot turn the case red alone either, because the work budget is what binds. Move its work count instead.
4. **The lock is needed for about 20 min, not 40**, at today's speed: batch 57 ran the whole file with (f) in 551 s.

**Score:** F1 0 (one file), F2 0 (exact edits below), F3 2 (test integrity, NFR-15 evidence), F4 0 (CAP-152), F5 1 (existing cases in one layer), F6 0. Sum 3. Rules 4 and 7 give mid.

**Tasks.** All in `test/cli/render-heap.test.ts`. Patch B has the exact text; line numbers are at aff5bf1e.

- **T1 / E-179-1, lines 409-432, 609, 691-696 and 908.** `BUILDER_U` builds the file in a plain child. `putFullUnknowns(root)` runs it once, checks the three bounds on every use, and copies the file into the book. A build that fails is not kept, so the next case builds again.
- **T2 / E-179-2, lines 370-381, 568-569 and 617-663.** `BUILDER_B` builds and counts each size once, then writes the master and the positions into the book. The test checks the same four conditions on the reported sizes. `makeBook()` moves ahead of the build.
- **T3 / E-179-3, lines 118-134 and 212-230.** A `Map` around the count in both builders. In `BUILDER_E` it is the text of `positions-diff-heap`.

Both new children use the file's existing `builder` function: 4096 MiB, the same kill timer, no new heap flag, no shared helper.

**How to show nothing is lost**

| Criterion | Method |
|---|---|
| 2, same fixtures | In both trees, a throwaway line in `renderChild` and `packChild` prints the sha256 of every file in the `--book` directory, leaving out `.git/` and the ledger. Compare the first print per case |
| 3, same cases | 6 tests and **26** children under 1536 MiB: (a) 4, (b) 4, (c) 2, (d) 1, (e) 3, (f) 12. Compare the logged lines without maxRSS and wall |
| 4, checks bite | Move each value in the builder's report. `BUILDER_U`: `bytes`, `bytesNext`, `work`, each red in (a), (c) and (f). `BUILDER_B`: work and bytes of `master` and `positions`, and work of `masterNext`, red in (b). `BUILDER_A`: work and next work of positions and master, bytes and next bytes of the policy, red in (a). `BUILDER_E`: work and next work of both versions, red in (e) |
| 5, no assertion lost | 70 `expect(` in the file before and after; 6 change only where their value comes from, and the fourth check of (b) keeps its meaning |
| 6, faults caught | QE's mutant, red on both sides |

(f) reads the book of (a) but does not check its bounds today; (a) does. Keep that as it is.

**What I checked:** typecheck, eslint and prettier pass on the edited file. With the budget and byte limit cut to one twentieth, old and new builders gave the same reports and the same file hashes for all four builders. **Not checked:** the full size, the real saving, and the test file itself, because a heavy file needs the suite lock.

**Dropped:** the repeated counts in (d) and (e) (about a second each, outside the ticket's scope), merging children, and splitting the file.

**Floor:** the same 26 children, heap limit, kill timers and test timeouts; every bound checked in each case that checks it today; no fixture smaller.

**For CAP-173's heavy case:** it can call `putFullUnknowns(root)` and `buildA()`.

## Next, Orchestrator

1. CAP-181: move to Ready for Dev and dispatch mid. It needs no suite lock; take the criterion 1 times when no gate runs.
2. CAP-179: dispatch mid when batch 57 is on `main`, before CAP-173's heavy case.
3. BA/PM adds a short `## Tech Lead plan` section to both tickets with this note's id. The routing note barred me from editing them.

The engineer may deviate from the patches and records why. They are drafts, not reviewed code: the engineer runs every check again.

## Patch A: CAP-181 (applies to `main` b818acef with `patch -p1`)

```diff
--- a/test/cli/cap129-command-listings.test.ts
+++ b/test/cli/cap129-command-listings.test.ts
@@ -9,8 +9,15 @@
 // Wall time is never asserted. Synthetic data only.
 import { spawnSync } from "node:child_process";
-import { cpSync, readFileSync } from "node:fs";
+import {
+  cpSync,
+  mkdtempSync,
+  readFileSync,
+  realpathSync,
+  rmSync,
+} from "node:fs";
+import { tmpdir } from "node:os";
 import path from "node:path";
 import { fileURLToPath, pathToFileURL } from "node:url";
-import { describe, expect, it } from "vitest";
+import { afterAll, beforeAll, describe, expect, it } from "vitest";
 import { tempDir } from "../helpers/book.js";
 import {
@@ -48,4 +55,29 @@
 }
 
+/** The two books, built once; each run gets a copy (`counted`). */
+const SIZES = [1, 64] as const;
+let dir = "";
+const shared = (n: (typeof SIZES)[number]) => path.join(dir, `book-${n}`);
+const built = new Map<number, Record<string, string>>();
+
+beforeAll(() => {
+  // Outside tempDir(), which is removed after each test.
+  dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap129-")));
+  for (const n of SIZES) {
+    cpSync(bookWith(n), shared(n), { recursive: true });
+    built.set(n, fullSnapshot(shared(n)));
+  }
+}, 120_000);
+
+afterAll(() => {
+  if (dir === "") return;
+  try {
+    for (const [n, before] of built)
+      expect(fullSnapshot(path.join(dir, `book-${n}`))).toEqual(before);
+  } finally {
+    rmSync(dir, { recursive: true, force: true });
+  }
+});
+
 interface Counted {
   code: number | null;
@@ -108,6 +140,6 @@
     "%s lists prices/ the same number of times on both books, and exits 0",
     (_name, argv, read, pricesListings) => {
-      const one = counted(bookWith(1), argv, read);
-      const many = counted(bookWith(64), argv, read);
+      const one = counted(shared(1), argv, read);
+      const many = counted(shared(64), argv, read);
       expect([one.code, many.code]).toEqual([0, 0]);
       expect([one.prices, many.prices]).toEqual([
@@ -116,5 +148,5 @@
       ]);
       expect(many.total).toBe(one.total);
-      // Timeout below: two books and two child runs; a bound, never an assertion.
+      // Timeout below: two copies and two child runs; a bound, never an assertion.
     },
     120_000,
--- a/test/cli/cap128-qe.test.ts
+++ b/test/cli/cap128-qe.test.ts
@@ -14,7 +14,16 @@
 // - Criterion 7 at the CLI: a block-style YAML hand edit, one id quoted and one plain.
 // Every run compares the book before and after (NFR-10). Synthetic ids only.
-import { chmodSync, readdirSync, rmSync, writeFileSync } from "node:fs";
+import {
+  chmodSync,
+  cpSync,
+  mkdtempSync,
+  readdirSync,
+  realpathSync,
+  rmSync,
+  writeFileSync,
+} from "node:fs";
+import { tmpdir } from "node:os";
 import path from "node:path";
-import { afterEach, describe, expect, it } from "vitest";
+import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
 import { run, type Io } from "../../src/cli/main.js";
 import { HOST, NOW, tempDir } from "../helpers/book.js";
@@ -27,4 +36,5 @@
   pos as holding,
 } from "../helpers/compute-book.js";
+import { fullSnapshot } from "../helpers/doctor.js";
 import {
   cash,
@@ -71,6 +81,12 @@
 ]);
 
-/** The ledgered book, then instruments.yaml hand-edited to `text`. */
-function bookWith(text: string): string {
+/** The ledgered book, built once. No run touches it, only a copy. */
+let dir = "";
+let built: Record<string, string> | undefined;
+const shared = () => path.join(dir, "book");
+
+beforeAll(() => {
+  // Outside tempDir(), which is removed after each test.
+  dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap128-")));
   const root = computeBook({
     instruments: [inst("FX-A", "s1"), inst("FX-B", "s2")],
@@ -84,4 +100,21 @@
     },
   });
+  cpSync(root, shared(), { recursive: true });
+  built = fullSnapshot(shared());
+}, 120_000);
+
+afterAll(() => {
+  if (dir === "") return;
+  try {
+    if (built !== undefined) expect(fullSnapshot(shared())).toEqual(built);
+  } finally {
+    rmSync(dir, { recursive: true, force: true });
+  }
+});
+
+/** A copy of the ledgered book, instruments.yaml hand-edited to `text`. */
+function bookWith(text: string): string {
+  const root = path.join(tempDir(), "book");
+  cpSync(shared(), root, { recursive: true });
   writeFileSync(path.join(root, "instruments.yaml"), text);
   return root;
--- a/test/cli/cap128-repeated-id.test.ts
+++ b/test/cli/cap128-repeated-id.test.ts
@@ -5,7 +5,15 @@
 // pinned at the base). Every run compares the book before and after: file list and
 // bytes, HEAD, the commit count and the ledger (NFR-10). Synthetic ids only.
-import { readdirSync, rmSync, writeFileSync } from "node:fs";
+import {
+  cpSync,
+  mkdtempSync,
+  readdirSync,
+  realpathSync,
+  rmSync,
+  writeFileSync,
+} from "node:fs";
+import { tmpdir } from "node:os";
 import path from "node:path";
-import { afterEach, describe, expect, it } from "vitest";
+import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
 import { run, type Io } from "../../src/cli/main.js";
 import { HOST, NOW, tempDir } from "../helpers/book.js";
@@ -18,4 +26,5 @@
   pos as holding,
 } from "../helpers/compute-book.js";
+import { fullSnapshot } from "../helpers/doctor.js";
 import {
   csv,
@@ -67,6 +76,12 @@
 ]);
 
-/** The ledgered book, then instruments.yaml hand-edited to `m`. */
-function freshBook(m: Master): string {
+/** The ledgered book, built once. No run touches it, only a copy. */
+let dir = "";
+let built: Record<string, string> | undefined;
+const shared = () => path.join(dir, "book");
+
+beforeAll(() => {
+  // Outside tempDir(), which is removed after each test.
+  dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap128-")));
   const root = computeBook({
     instruments: [inst("FX-A", "s1"), inst("FX-B", "s2")],
@@ -80,4 +95,21 @@
     },
   });
+  cpSync(root, shared(), { recursive: true });
+  built = fullSnapshot(shared());
+}, 120_000);
+
+afterAll(() => {
+  if (dir === "") return;
+  try {
+    if (built !== undefined) expect(fullSnapshot(shared())).toEqual(built);
+  } finally {
+    rmSync(dir, { recursive: true, force: true });
+  }
+});
+
+/** A copy of the ledgered book, instruments.yaml hand-edited to `m`. */
+function freshBook(m: Master): string {
+  const root = path.join(tempDir(), "book");
+  cpSync(shared(), root, { recursive: true });
   writeFileSync(
     path.join(root, "instruments.yaml"),
```

## Patch B: CAP-179 (applies to aff5bf1e with `patch -p1`)

```diff
--- a/test/cli/render-heap.test.ts
+++ b/test/cli/render-heap.test.ts
@@ -23,5 +23,6 @@
 //   whose manifest is near its reserve: `context`, `context --run` and `show` for
 //   each record kind of the Desk Lead and the Strategist.
-// The book of (a) is built once, for (a) and (f).
+// The book of (a) is built once, for (a) and (f), and the `unknowns.yaml` at its
+// bound once, for (a), (c) and (f). The builders run in plain children.
 // On (a), with `unknowns.yaml` at its bound, and on (b), `render stale --json` and
 // `render inbox --json` run too (CAP-046 criterion 16).
@@ -32,4 +33,5 @@
 import {
   appendFileSync,
+  copyFileSync,
   mkdirSync,
   mkdtempSync,
@@ -51,5 +53,4 @@
 } from "../../src/core/book/ledger.js";
 import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
-import { storedUnknown, syncUnknowns } from "../../src/core/book/unknowns.js";
 import {
   PARSE_WORK_MAX,
@@ -116,6 +117,11 @@
     positions: [], cash };
 };
-const vCount = (accounts, n) =>
-  count(new TextDecoder().decode(serializeVersion(version(accounts, n)).bytes));
+const memo = new Map();
+const vCount = (accounts, n) => {
+  const key = accounts[0] + "|" + n;
+  if (!memo.has(key)) memo.set(key,
+    count(new TextDecoder().decode(serializeVersion(version(accounts, n)).bytes)));
+  return memo.get(key);
+};
 const lower = [..."abcdefghijklmnopqrstuvwxyz"];
 const per = CURRENCIES.length;
@@ -132,5 +138,5 @@
 put(positionsFile, v.bytes);
 const positions = { file: positionsFile, rows: n,
-  work: count(new TextDecoder().decode(v.bytes)), workNext: vCount(lower, n + 1) };
+  work: vCount(lower, n), workNext: vCount(lower, n + 1) };
 
 // The policy: the policy-heap shape, the most sleeves within headMax bytes.
@@ -210,6 +216,11 @@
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
@@ -227,5 +238,5 @@
   if (Math.ceil(n / per) > accounts.length) throw new Error("too few accounts");
   const out = serializeVersion(version(accounts, n, parent, "x"));
-  const work = parseWork(new TextDecoder().decode(out.bytes));
+  const work = count(accounts, n, parent);
   const workNext = count(accounts, n + 1, parent);
   return { ...out, rows: n, accounts: Math.ceil(n / per), work, workNext };
@@ -251,4 +262,94 @@
 `;
 
+/** The list helpers of BUILDER_B and BUILDER_U, as the worker's below (the writer's form). */
+const LISTS = `
+const id = (prefix, i) => prefix + i.toString(36).toUpperCase().padStart(5, "0");
+const bookList = (items, map) => {
+  if (items.length === 0) return stringifyBook([]);
+  const parts = [];
+  for (let i = 0; i < items.length; i += 1024) {
+    parts.push(stringifyBook(items.slice(i, i + 1024).map(map)));
+  }
+  return parts.join("");
+};
+`;
+
+/** (b): the master and the positions, each size built and counted once. */
+const BUILDER_B = `
+const [{ serializeVersion }, { parseWork, PARSE_WORK_MAX, stringifyBook }, fs, path] =
+  await Promise.all([
+  import(${JSON.stringify(DIST("core/positions/version.js"))}),
+  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
+  import("node:fs"), import("node:path")]);
+const { root, limit } = JSON.parse(process.argv[1]);
+${LISTS}
+const gapFree = (i) => ({ id: id("H", i), name: "n", type: "etf", currency: "EUR",
+  sleeve: "growth",
+  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } } });
+// One account, one row per instrument of ids.
+const versionOf = (ids) => ({ schema: 1, parent: null, as_of: "2026-11-02",
+  origin: { kind: "import", account: "a", file: "sha256:" + "1".repeat(64),
+    format: "csv", source: "x" },
+  accounts: [{ account: "a", as_of: "2026-11-02" }],
+  positions: ids.map((instrument) =>
+    ({ account: "a", instrument, quantity: "1", cost_basis: "1", currency: "EUR" })),
+  cash: [] });
+const sized = (text) => ({ text, work: parseWork(text, Number.POSITIVE_INFINITY),
+  bytes: Buffer.byteLength(text) });
+const once = (make) => {
+  const memo = new Map();
+  return (k) => {
+    if (!memo.has(k)) memo.set(k, make(k));
+    return memo.get(k);
+  };
+};
+const within = (s) => s.work <= PARSE_WORK_MAX && s.bytes <= limit;
+// The most k within the budget and the bound: a linear guess, then exact.
+const most = (at) => {
+  const w1 = at(1000).work;
+  const per = (at(2000).work - w1) / 1000;
+  let k = 1000 + Math.floor((PARSE_WORK_MAX - w1) / per);
+  while (!within(at(k))) k -= 1;
+  while (within(at(k + 1))) k += 1;
+  return k;
+};
+const masterAt = once((k) => sized(bookList(Array.from({ length: k }, (_, i) => i), gapFree)));
+const n = most(masterAt);
+const ids = Array.from({ length: n }, (_, i) => id("H", i));
+const held = (list) => {
+  const v = serializeVersion(versionOf(list));
+  return { id: v.id, ...sized(new TextDecoder().decode(v.bytes)) };
+};
+const heldAt = once((k) => held(ids.slice(0, k)));
+const p = within(heldAt(n)) ? n : most(heldAt);
+const positionsFile = "positions/0001-" + heldAt(p).id.slice(7, 23) + ".yaml";
+fs.writeFileSync(path.join(root, "instruments.yaml"), masterAt(n).text);
+fs.writeFileSync(path.join(root, positionsFile), heldAt(p).text);
+const shown = ({ work, bytes }) => ({ work, bytes });
+process.stdout.write(JSON.stringify({ n, p, positionsId: heldAt(p).id, positionsFile,
+  master: shown(masterAt(n)), masterNext: shown(masterAt(n + 1)), positions: shown(heldAt(p)),
+  positionsNext: p === n ? null : shown(held([...ids.slice(0, p), id("Z", 0)])) }));
+`;
+
+/** (a), (c) and (f): `unknowns.yaml` with the most entries within the byte bound. */
+const BUILDER_U = `
+const [{ parseWork, stringifyBook }, { storedUnknown, syncUnknowns }, fs] = await Promise.all([
+  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
+  import(${JSON.stringify(DIST("core/book/unknowns.js"))}),
+  import("node:fs")]);
+const { file, limit } = JSON.parse(process.argv[1]);
+${LISTS}
+const minimal = (i) => ({ id: id("G", i), name: "n", type: "etf", currency: "EUR" });
+const unknownsOf = (k) => bookList(
+  syncUnknowns([], Array.from({ length: k }, (_, i) => minimal(i)), 2).unknowns, storedUnknown);
+const size = (text) => Buffer.byteLength(text);
+const uPer = (size(unknownsOf(2000)) - size(unknownsOf(1000))) / 1000;
+const g = Math.floor(limit / uPer);
+const text = unknownsOf(g);
+fs.writeFileSync(file, text);
+process.stdout.write(JSON.stringify({ entries: g * 4, bytes: size(text),
+  bytesNext: size(unknownsOf(g + 1)), work: parseWork(text, Number.POSITIVE_INFINITY) }));
+`;
+
 /** Runs run(argv) from dist; reports the exit, a summary of data, maxRSS and wall. */
 const CHILD = `
@@ -368,17 +469,4 @@
 }
 
-/** The most `k` with count(make(k)) within the budget: a linear guess, then exact. */
-function most(
-  make: (k: number) => string,
-  within: (t: string) => boolean,
-): number {
-  const w1 = count(make(1000));
-  const per = (count(make(2000)) - w1) / 1000;
-  let k = 1000 + Math.floor((PARSE_WORK_MAX - w1) / per);
-  while (!within(make(k))) k -= 1;
-  while (within(make(k + 1))) k += 1;
-  return k;
-}
-
 const gapFree = (i: number) => ({
   id: id("H", i),
@@ -406,28 +494,58 @@
 };
 
-/** `unknowns.yaml` with the most entries the writer accepts within the byte bound. */
-function fullUnknowns(): { text: string; entries: number } {
-  const minimal = (i: number) => ({
-    id: id("G", i),
-    name: "n",
-    type: "etf",
-    currency: "EUR",
-  });
-  const unknownsOf = (k: number) =>
-    bookList(
-      syncUnknowns(
-        [],
-        Array.from({ length: k }, (_, i) => minimal(i)),
-        2,
-      ).unknowns,
-      storedUnknown,
-    );
-  const uPer = (bytes(unknownsOf(2000)) - bytes(unknownsOf(1000))) / 1000;
-  const g = Math.floor(LIMIT / uPer);
-  const text = unknownsOf(g);
-  expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
-  expect(bytes(unknownsOf(g + 1))).toBeGreaterThan(LIMIT);
-  expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-  return { text, entries: g * 4 };
+interface BuiltUnknowns {
+  entries: number;
+  bytes: number;
+  bytesNext: number;
+  work: number;
+}
+let unknownsFile:
+  { dir: string; file: string; built: BuiltUnknowns } | undefined;
+afterAll(() => {
+  if (unknownsFile !== undefined) {
+    rmSync(unknownsFile.dir, { recursive: true, force: true });
+  }
+});
+
+/**
+ * Copies `unknowns.yaml` with the most entries the writer accepts within the byte
+ * bound into `root`. Built once; every use checks its bounds.
+ */
+function putFullUnknowns(root: string): BuiltUnknowns {
+  if (unknownsFile === undefined) {
+    const dir = mkdtempSync(path.join(tmpdir(), "capdesk-heap-u-"));
+    const file = path.join(dir, "unknowns.yaml");
+    try {
+      const built = JSON.parse(
+        builder(4096, BUILDER_U, { file, limit: LIMIT }),
+      ) as BuiltUnknowns;
+      unknownsFile = { dir, file, built };
+    } catch (err) {
+      rmSync(dir, { recursive: true, force: true });
+      throw err;
+    }
+  }
+  const { file, built } = unknownsFile;
+  expect(built.bytes).toBeLessThanOrEqual(LIMIT);
+  expect(built.bytesNext).toBeGreaterThan(LIMIT);
+  expect(built.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
+  copyFileSync(file, path.join(root, "unknowns.yaml"));
+  return built;
+}
+
+interface Size {
+  work: number;
+  bytes: number;
+}
+interface BuiltB {
+  n: number;
+  p: number;
+  positionsId: string;
+  positionsFile: string;
+  master: Size;
+  masterNext: Size;
+  positions: Size;
+  /** One more row; null when every instrument is held. */
+  positionsNext: Size | null;
 }
 
@@ -566,7 +684,4 @@
 });
 
-const positionsText = (ids: readonly string[]) =>
-  new TextDecoder().decode(serializeVersion(versionOf(ids)).bytes);
-
 describe("criterion 15: NFR-15, render under 1536 MiB", () => {
   it("(a) the CAP-022 criterion 18 book: render weights --json exits 0", ({
@@ -607,5 +722,5 @@
     );
     // `inbox` reads unknowns.yaml too, so it is put at its bound first.
-    writeFileSync(path.join(root, "unknowns.yaml"), fullUnknowns().text);
+    putFullUnknowns(root);
     recordHandEdit(root, "unknowns.yaml");
     staleAndInbox("(a)", root, annotate);
@@ -615,39 +730,24 @@
     annotate,
   }) => {
-    const masterOf = (k: number) =>
-      bookList(
-        Array.from({ length: k }, (_, i) => i),
-        gapFree,
-      );
-    const masterWithin = (t: string) =>
-      count(t) <= PARSE_WORK_MAX && bytes(t) <= LIMIT;
-    const n = most(masterOf, masterWithin);
-    const master = masterOf(n);
-    expect(masterWithin(master)).toBe(true);
-    expect(masterWithin(masterOf(n + 1))).toBe(false);
-
-    const ids = Array.from({ length: n }, (_, i) => id("H", i));
-    const posWithin = (t: string) =>
-      count(t) <= PARSE_WORK_MAX && bytes(t) <= LIMIT;
-    const rowsOf = (k: number) => positionsText(ids.slice(0, k));
-    const p = posWithin(rowsOf(n)) ? n : most(rowsOf, posWithin);
-    expect(posWithin(rowsOf(p))).toBe(true);
+    const root = makeBook();
+    const { n, p, positionsId, positionsFile, ...built } = JSON.parse(
+      builder(4096, BUILDER_B, { root, limit: LIMIT }),
+    ) as BuiltB;
+    const within = (s: Size) => s.work <= PARSE_WORK_MAX && s.bytes <= LIMIT;
+    expect(within(built.master)).toBe(true);
+    expect(within(built.masterNext)).toBe(false);
+    expect(within(built.positions)).toBe(true);
     // Either every instrument is held, or one more row is over the store's bound.
     expect(
-      p === n || !posWithin(positionsText([...ids.slice(0, p), id("Z", 0)])),
+      p === n || (built.positionsNext !== null && !within(built.positionsNext)),
     ).toBe(true);
 
-    const root = makeBook();
     const pv = policyVersion(POLICY);
-    const v = serializeVersion(versionOf(ids.slice(0, p)));
     const policyFile = `policy/0001-${pv.id.slice(7, 23)}.yaml`;
-    const positionsFile = `positions/0001-${v.id.slice(7, 23)}.yaml`;
     writeFileSync(path.join(root, policyFile), pv.bytes);
-    writeFileSync(path.join(root, positionsFile), v.bytes);
-    writeFileSync(path.join(root, "instruments.yaml"), master);
     writeFileSync(path.join(root, "unknowns.yaml"), "[]\n");
     writeFileSync(
       path.join(root, ".capdesk/state.yaml"),
-      `policy: "${pv.id}"\npositions: "${v.id}"\n`,
+      `policy: "${pv.id}"\npositions: "${positionsId}"\n`,
     );
     recordHandEdit(
@@ -661,5 +761,5 @@
 
     const got = renderChild(
-      `(b) render weights --json, ${n} gap-free master entries (${bytes(master)} bytes, count ${count(master)}), ${p} held`,
+      `(b) render weights --json, ${n} gap-free master entries (${built.master.bytes} bytes, count ${built.master.work}), ${p} held`,
       ["render", "weights", "--book", root, "--as-of", DATE, "--json"],
       annotate,
@@ -689,10 +789,9 @@
     annotate,
   }) => {
-    const { text, entries } = fullUnknowns();
     const root = makeBook();
-    writeFileSync(path.join(root, "unknowns.yaml"), text);
+    const { entries, ...built } = putFullUnknowns(root);
     recordHandEdit(root, "unknowns.yaml");
     const got = renderChild(
-      `(c) render unknowns --json, ${entries} unknowns (${bytes(text)} bytes, count ${count(text)})`,
+      `(c) render unknowns --json, ${entries} unknowns (${built.bytes} bytes, count ${built.work})`,
       ["render", "unknowns", "--book", root, "--as-of", DATE, "--json"],
       annotate,
@@ -904,7 +1003,8 @@
     // U+0001 is the densest escape: one byte becomes four.
     const dense = String.fromCodePoint(1).repeat(1_048_576);
+    putFullUnknowns(root);
     recordHandEdit(
       root,
-      put("unknowns.yaml", fullUnknowns().text),
+      "unknowns.yaml",
       put("strategy.md", dense),
       put(`reports/strategy-digest/${DATE}-0001.md`, dense),
```
