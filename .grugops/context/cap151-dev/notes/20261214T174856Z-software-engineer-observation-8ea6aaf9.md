---
id: 20261214T174856Z-software-engineer-observation-8ea6aaf9
kind: observation
by: software-engineer
at: 2026-12-14T17:48:56.905Z
verified_by: 
confidence: high
refs:
  - CAP-151
  - CAP-150
  - ADR-0001
  - NFR-15
  - 92542267
supersedes: 
seal: sha256:248fabd177fff886d8e47673442270edc5c821ea70cbd923095659045ec68d2e
---

CAP-151 Part A, T-A1 done: A-E1 to A-E4 applied at branch `grugops/ticket-to-pr-CAP-151`, head **d32c3710**, base aadbce40 (worktree /tmp/capdesk-cap151, `npm ci` and `npm run build` done). Only the 4 files change; no change to src, test/helpers, vitest.config.ts, HEAVY_TEST_FILES, package files. Not measured: the suite lock was held (see the lock note). Every speed figure stays `UNKNOWN - verify`.

## What each E-line does (the exact diff follows, `git diff aadbce40 d32c3710`)
- **A-E1 p4b-2** (33 tests): header lines 6-10 reworded; the `parseWork` import dropped (`PARSE_WORK_MAX` stays); new `COUNT_KILL_MS = 50_000`; `solve` (old 186-206) becomes the plain counting child `COUNT_CHILD` (reuses `BUILD`; search code unchanged; `probe(n)` memoises bytes and count per n, builds each text once) plus `countInChild(shape, log)` (spawnSync, `--max-old-space-size=4096`, 50 s SIGKILL); the test body (old 253-261) reads n, bytes, work, nextBytes, nextWork from it. Same comparisons, including `nextBytes > BYTES_MAX || nextWork > PARSE_WORK_MAX` (nextWork null only when the bytes decide, read as `?? 0`, so null fails closed). Lines 262-266 (at-budget child, 180_000) unedited. The loop destructures `[, want]` since `build` is no longer used there.
- **A-E2 p4b** (29 tests): as A-E1; plus the writer-cash `WRITER` child memoises `count(k)` in a Map, so `count: count(k), next: count(k + 1)` reuse the loop's values (bytesOf(k) at old line 248 not memoised: it is one build, and a memo would hold 15 MB). Rows 258835, count at most MAX, next over MAX and the 240_000 timer unedited.
- **A-E3 p4b-qe** (15 tests): `gSolve` removed; new `COUNT_KILL_MS` and `countInChild(shapes, shape, log)` (source built from G_SHAPES or H_SHAPES; it also returns bytes). Part g and part h bodies read n, bytes, work, nextWork from it; expects keep `bytes <= 16777216`, `work <= PARSE_WORK_MAX`, `nextWork > PARSE_WORK_MAX`. Import lines 17-21 unedited (lines 101 and 116 still count 1 MiB texts in the parent). Criterion 6 tests, "yaml nests them" and the at-budget children unedited.
- **A-E4 parse-work-calibration** (4 tests): header 2-4, import, `solve` into a counting child with a memo of `all(n)` (budget Infinity), body reads n, bytes, work, nextWork. The default-budget recount becomes the Infinity count; same outcomes by plan section 3 rule 6. Inline 50_000 SIGKILL timer (single use).

Deviations from the plan, all recorded here: (1) the child builds each text once per n (probe), where the old `fits` built it twice (bytes, then count); same texts and counts. (2) A-E1, A-E2 and A-E4 take bytes from the counting child; the parent no longer builds the 16 MB text. The at-budget child still compares its own byte length against it (`expect(got.bytes, fault).toBe(bytes)`), now across two processes. (3) The new log lines read `CAP-151 counting child, shape <s>, n <n>: maxRSS .. MiB, wall .. ms` (p4b-qe: `CAP-151 QE counting child ...`). The `CAP-103 calibration shape ..., n, bytes` and CAP-094 lines are unchanged. (4) The "timeout: one parse child (KILL_MS) + 60 s" comments are unedited; the 50 s timer sits inside that 60 s slot.

## Exact diff
```diff
diff --git a/test/core/model/parse-work-calibration-p4b-2.test.ts b/test/core/model/parse-work-calibration-p4b-2.test.ts
index 1347395c..2fad1a03 100644
--- a/test/core/model/parse-work-calibration-p4b-2.test.ts
+++ b/test/core/model/parse-work-calibration-p4b-2.test.ts
@@ -4,10 +4,12 @@
 // last 7 of 26, from "dq-long", gf-arch73's collections nested in flow
 // collections (CAP-103 QE G1-QE), a block list of cash-like rows, and
 // gf-arch75's block collections; CAP-119 moved them here from
-// parse-work-calibration-p4b.test.ts, which holds the rest) the parent solves
-// the largest n whose text
-// counts at most PARSE_WORK_MAX under the exported counter, or the largest n of
-// at most 16777216 bytes when that comes first, and asserts the exact boundary
+// parse-work-calibration-p4b.test.ts, which holds the rest) a plain child (no
+// coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not asserted) solves
+// from dist, with the exported counter, the largest n whose text
+// counts at most PARSE_WORK_MAX, or the largest n of
+// at most 16777216 bytes when that comes first, and the parent asserts the exact
+// boundary on the counts it returns
 // (n + 1 is over the budget or over the byte bound). The counts are affine in n
 // only for large n (the double-quote weight starts at 128 characters), so the
 // slope comes from two large sample points and the boundary is then checked on
@@ -24,13 +26,15 @@ import { spawnSync } from "node:child_process";
 import path from "node:path";
 import { pathToFileURL } from "node:url";
 import { describe, expect, it } from "vitest";
-import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
+import { PARSE_WORK_MAX } from "../../../src/core/model/yaml.js";
 
 const DIST = (rel: string) =>
   pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;
 const BYTES_MAX = 16777216;
 /** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
 const KILL_MS = 120_000;
+/** 50 s safety kill of a counting child, inside the 60 s of the parent's work. */
+const COUNT_KILL_MS = 50_000;
 const ALIASES = "YAML aliases (*name) are not allowed";
 const DUPLICATE = "a key appears twice in one map";
 const COLLECTION_KEY = "a map key is a list or map";
@@ -184,25 +188,88 @@ process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
 `;
 
 /**
- * The largest n whose text is at most BYTES_MAX bytes and counts at most
- * PARSE_WORK_MAX. Bytes are affine in n; the count is affine for large n, so
- * its slope comes from two large sample points (2000 and 4000). The estimate
- * is then moved on the full texts with the monotone count until n fits and
- * n + 1 does not.
+ * The counting child: the largest n whose text is at most BYTES_MAX bytes and
+ * counts at most PARSE_WORK_MAX, from dist, with no coverage. Bytes are affine
+ * in n; the count is affine for large n, so its slope comes from two large
+ * sample points (2000 and 4000). The estimate is then moved on the full texts
+ * with the monotone count until n fits and n + 1 does not. Each n is built and
+ * counted once. It returns n and the bytes and counts of n and n + 1; the
+ * count is null when the bytes already decide.
  */
-function solve(build: (n: number) => string): number {
-  const bytes = (n: number) => Buffer.byteLength(build(n));
-  const fits = (n: number) =>
-    bytes(n) <= BYTES_MAX && parseWork(build(n)) <= PARSE_WORK_MAX;
-  const b1 = bytes(1);
-  const byBytes = 1 + Math.floor((BYTES_MAX - b1) / (bytes(2) - b1));
-  const n0 = 2000;
-  const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
-  const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
-  let n = Math.min(byBytes, n0 + Math.floor((PARSE_WORK_MAX - c0) / slope));
-  while (!fits(n)) n--;
-  while (fits(n + 1)) n++;
-  return n;
+const COUNT_CHILD = `
+const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
+${BUILD}
+const BYTES_MAX = ${String(BYTES_MAX)};
+const build = SHAPES[JSON.parse(process.argv[1]).shape];
+const t0 = performance.now();
+const bytes = (n) => Buffer.byteLength(build(n));
+const seen = new Map();
+const probe = (n) => {
+  let p = seen.get(n);
+  if (p === undefined) {
+    const text = build(n);
+    const b = Buffer.byteLength(text);
+    p = { bytes: b, work: b <= BYTES_MAX ? parseWork(text) : null };
+    seen.set(n, p);
+  }
+  return p;
+};
+const fits = (n) => {
+  const p = probe(n);
+  return p.work !== null && p.work <= PARSE_WORK_MAX;
+};
+const b1 = bytes(1);
+const byBytes = 1 + Math.floor((BYTES_MAX - b1) / (bytes(2) - b1));
+const n0 = 2000;
+const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
+const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
+let n = Math.min(byBytes, n0 + Math.floor((PARSE_WORK_MAX - c0) / slope));
+while (!fits(n)) n--;
+while (fits(n + 1)) n++;
+const at = probe(n);
+const next = probe(n + 1);
+const wallMs = Math.round(performance.now() - t0);
+const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
+process.stdout.write(JSON.stringify({ n, bytes: at.bytes, work: at.work,
+  nextBytes: next.bytes, nextWork: next.work, maxRssMiB, wallMs }));
+`;
+
+type Counted = {
+  n: number;
+  bytes: number;
+  work: number | null;
+  nextBytes: number;
+  nextWork: number | null;
+  maxRssMiB: number;
+  wallMs: number;
+};
+
+/** One counting child (4096 MiB, no coverage, 50 s SIGKILL timer); wall logged. */
+function countInChild(shape: string, log: (s: string) => void): Counted {
+  const child = spawnSync(
+    process.execPath,
+    [
+      "--max-old-space-size=4096",
+      "--input-type=module",
+      "-e",
+      COUNT_CHILD,
+      JSON.stringify({ shape }),
+    ],
+    {
+      encoding: "utf8",
+      timeout: COUNT_KILL_MS,
+      killSignal: "SIGKILL",
+      maxBuffer: 1 << 20,
+    },
+  );
+  const fault = `counting child, shape ${shape}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
+  expect(child.signal, fault).toBeNull();
+  expect(child.status, fault).toBe(0);
+  const got = JSON.parse(child.stdout) as Counted;
+  const line = `CAP-151 counting child, shape ${shape}, n ${String(got.n)}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`;
+  log(line);
+  console.log(line);
+  return got;
 }
 
 function runChild(
@@ -246,18 +313,17 @@ function runChild(
 }
 
 describe("criteria 7 and B4: every gf-arch65 shape at the budget completes under 1536 MiB", () => {
-  for (const [shape, [build, want]] of Object.entries(SHAPES)) {
+  for (const [shape, [, want]] of Object.entries(SHAPES)) {
     it(`${shape}: the full parseBook exits normally with its pinned result`, ({
       annotate,
     }) => {
-      const n = solve(build);
-      const text = build(n);
-      const bytes = Buffer.byteLength(text);
+      const counted = countInChild(shape, (s) => void annotate(s));
+      const { n, bytes } = counted;
       expect(bytes).toBeLessThanOrEqual(BYTES_MAX);
-      expect(parseWork(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      const next = build(n + 1);
+      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
       expect(
-        Buffer.byteLength(next) > BYTES_MAX || parseWork(next) > PARSE_WORK_MAX,
+        counted.nextBytes > BYTES_MAX ||
+          (counted.nextWork ?? 0) > PARSE_WORK_MAX,
       ).toBe(true);
       expect(runChild({ shape, n }, bytes, (s) => void annotate(s))).toEqual(
         want,
diff --git a/test/core/model/parse-work-calibration-p4b.test.ts b/test/core/model/parse-work-calibration-p4b.test.ts
index 4b0832d9..04292ee4 100644
--- a/test/core/model/parse-work-calibration-p4b.test.ts
+++ b/test/core/model/parse-work-calibration-p4b.test.ts
@@ -3,10 +3,12 @@
 // CAP-094's calibration file stays as it is. For each shape below (CAP-094 QE's
 // 9, the first 19 of gf-arch65's 26 with ">" as its own shape, up to
 // "doc-starts", and the writer's cash builder; CAP-119 moved gf-arch65's last 7
-// and the shapes after them to parse-work-calibration-p4b-2.test.ts) the parent
-// solves the largest n whose text
-// counts at most PARSE_WORK_MAX under the exported counter, or the largest n of
-// at most 16777216 bytes when that comes first, and asserts the exact boundary
+// and the shapes after them to parse-work-calibration-p4b-2.test.ts) a plain
+// child (no coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not
+// asserted) solves from dist, with the exported counter, the largest n whose
+// text counts at most PARSE_WORK_MAX, or the largest n of
+// at most 16777216 bytes when that comes first, and the parent asserts the exact
+// boundary on the counts it returns
 // (n + 1 is over the budget or over the byte bound). The counts are affine in n
 // only for large n (the double-quote weight starts at 128 characters), so the
 // slope comes from two large sample points and the boundary is then checked on
@@ -25,13 +27,15 @@ import { tmpdir } from "node:os";
 import path from "node:path";
 import { pathToFileURL } from "node:url";
 import { describe, expect, it } from "vitest";
-import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
+import { PARSE_WORK_MAX } from "../../../src/core/model/yaml.js";
 
 const DIST = (rel: string) =>
   pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;
 const BYTES_MAX = 16777216;
 /** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
 const KILL_MS = 120_000;
+/** 50 s safety kill of a counting child, inside the 60 s of the parent's work. */
+const COUNT_KILL_MS = 50_000;
 const INVALID = "the file is not valid YAML";
 const ALIASES = "YAML aliases (*name) are not allowed";
 const TAGS = "explicit YAML tags are not allowed";
@@ -150,25 +154,88 @@ process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
 `;
 
 /**
- * The largest n whose text is at most BYTES_MAX bytes and counts at most
- * PARSE_WORK_MAX. Bytes are affine in n; the count is affine for large n, so
- * its slope comes from two large sample points (2000 and 4000). The estimate
- * is then moved on the full texts with the monotone count until n fits and
- * n + 1 does not.
+ * The counting child: the largest n whose text is at most BYTES_MAX bytes and
+ * counts at most PARSE_WORK_MAX, from dist, with no coverage. Bytes are affine
+ * in n; the count is affine for large n, so its slope comes from two large
+ * sample points (2000 and 4000). The estimate is then moved on the full texts
+ * with the monotone count until n fits and n + 1 does not. Each n is built and
+ * counted once. It returns n and the bytes and counts of n and n + 1; the
+ * count is null when the bytes already decide.
  */
-function solve(build: (n: number) => string): number {
-  const bytes = (n: number) => Buffer.byteLength(build(n));
-  const fits = (n: number) =>
-    bytes(n) <= BYTES_MAX && parseWork(build(n)) <= PARSE_WORK_MAX;
-  const b1 = bytes(1);
-  const byBytes = 1 + Math.floor((BYTES_MAX - b1) / (bytes(2) - b1));
-  const n0 = 2000;
-  const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
-  const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
-  let n = Math.min(byBytes, n0 + Math.floor((PARSE_WORK_MAX - c0) / slope));
-  while (!fits(n)) n--;
-  while (fits(n + 1)) n++;
-  return n;
+const COUNT_CHILD = `
+const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
+${BUILD}
+const BYTES_MAX = ${String(BYTES_MAX)};
+const build = SHAPES[JSON.parse(process.argv[1]).shape];
+const t0 = performance.now();
+const bytes = (n) => Buffer.byteLength(build(n));
+const seen = new Map();
+const probe = (n) => {
+  let p = seen.get(n);
+  if (p === undefined) {
+    const text = build(n);
+    const b = Buffer.byteLength(text);
+    p = { bytes: b, work: b <= BYTES_MAX ? parseWork(text) : null };
+    seen.set(n, p);
+  }
+  return p;
+};
+const fits = (n) => {
+  const p = probe(n);
+  return p.work !== null && p.work <= PARSE_WORK_MAX;
+};
+const b1 = bytes(1);
+const byBytes = 1 + Math.floor((BYTES_MAX - b1) / (bytes(2) - b1));
+const n0 = 2000;
+const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
+const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
+let n = Math.min(byBytes, n0 + Math.floor((PARSE_WORK_MAX - c0) / slope));
+while (!fits(n)) n--;
+while (fits(n + 1)) n++;
+const at = probe(n);
+const next = probe(n + 1);
+const wallMs = Math.round(performance.now() - t0);
+const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
+process.stdout.write(JSON.stringify({ n, bytes: at.bytes, work: at.work,
+  nextBytes: next.bytes, nextWork: next.work, maxRssMiB, wallMs }));
+`;
+
+type Counted = {
+  n: number;
+  bytes: number;
+  work: number | null;
+  nextBytes: number;
+  nextWork: number | null;
+  maxRssMiB: number;
+  wallMs: number;
+};
+
+/** One counting child (4096 MiB, no coverage, 50 s SIGKILL timer); wall logged. */
+function countInChild(shape: string, log: (s: string) => void): Counted {
+  const child = spawnSync(
+    process.execPath,
+    [
+      "--max-old-space-size=4096",
+      "--input-type=module",
+      "-e",
+      COUNT_CHILD,
+      JSON.stringify({ shape }),
+    ],
+    {
+      encoding: "utf8",
+      timeout: COUNT_KILL_MS,
+      killSignal: "SIGKILL",
+      maxBuffer: 1 << 20,
+    },
+  );
+  const fault = `counting child, shape ${shape}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
+  expect(child.signal, fault).toBeNull();
+  expect(child.status, fault).toBe(0);
+  const got = JSON.parse(child.stdout) as Counted;
+  const line = `CAP-151 counting child, shape ${shape}, n ${String(got.n)}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`;
+  log(line);
+  console.log(line);
+  return got;
 }
 
 function runChild(
@@ -239,7 +306,15 @@ const bytesOf = (n) => {
   if (b.kind !== "version") throw new Error("builder: not a version");
   return serializeVersion(b.version).bytes;
 };
-const count = (n) => parseWork(new TextDecoder().decode(bytesOf(n)), Number.POSITIVE_INFINITY);
+const seen = new Map();
+const count = (n) => {
+  let c = seen.get(n);
+  if (c === undefined) {
+    c = parseWork(new TextDecoder().decode(bytesOf(n)), Number.POSITIVE_INFINITY);
+    seen.set(n, c);
+  }
+  return c;
+};
 const c1 = count(1);
 const per = count(2) - c1;
 let k = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
@@ -251,18 +326,17 @@ process.stdout.write(JSON.stringify({ rows: cash.length + k, bytes: out.length,
 `;
 
 describe("criteria 7 and B4: every gf-arch65 shape at the budget completes under 1536 MiB", () => {
-  for (const [shape, [build, want]] of Object.entries(SHAPES)) {
+  for (const [shape, [, want]] of Object.entries(SHAPES)) {
     it(`${shape}: the full parseBook exits normally with its pinned result`, ({
       annotate,
     }) => {
-      const n = solve(build);
-      const text = build(n);
-      const bytes = Buffer.byteLength(text);
+      const counted = countInChild(shape, (s) => void annotate(s));
+      const { n, bytes } = counted;
       expect(bytes).toBeLessThanOrEqual(BYTES_MAX);
-      expect(parseWork(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      const next = build(n + 1);
+      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
       expect(
-        Buffer.byteLength(next) > BYTES_MAX || parseWork(next) > PARSE_WORK_MAX,
+        counted.nextBytes > BYTES_MAX ||
+          (counted.nextWork ?? 0) > PARSE_WORK_MAX,
       ).toBe(true);
       expect(runChild({ shape, n }, bytes, (s) => void annotate(s))).toEqual(
         want,
diff --git a/test/core/model/parse-work-calibration.test.ts b/test/core/model/parse-work-calibration.test.ts
index 2c4bec0e..c0b1d26c 100644
--- a/test/core/model/parse-work-calibration.test.ts
+++ b/test/core/model/parse-work-calibration.test.ts
@@ -1,7 +1,9 @@
 // CAP-094 criterion 2: the P4 calibration guard (ADR-0001 "YAML parse work
-// (P4)"). Not a red test. For each of the 4 tightest shapes the parent solves
-// the largest n whose text counts at most PARSE_WORK_MAX (n + 1 is over), with
-// the exported counter; no size is hard-coded. A child under
+// (P4)"). Not a red test. For each of the 4 tightest shapes a plain child (no
+// coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not asserted) solves
+// from dist, with the exported counter, the largest n whose text counts at most
+// PARSE_WORK_MAX (n + 1 is over), and the parent asserts the boundary on the
+// counts it returns; no size is hard-coded. A child under
 // --max-old-space-size=1536 then runs the full parseBook from dist (every pass:
 // step 1 and the R2, tag, surrogate, alias, K1 and K2 passes, then toJS) and
 // must exit normally with ok: true. maxRSS and wall time are recorded, never
@@ -12,7 +14,7 @@ import { spawnSync } from "node:child_process";
 import path from "node:path";
 import { pathToFileURL } from "node:url";
 import { describe, expect, it } from "vitest";
-import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
+import { PARSE_WORK_MAX } from "../../../src/core/model/yaml.js";
 
 const DIST = (rel: string) =>
   pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;
@@ -42,28 +44,74 @@ process.stdout.write(JSON.stringify({ ok: r.ok, reason: r.ok ? null : r.reason,
   bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
 `;
 
-/** The largest n with parseWork(build(n)) <= PARSE_WORK_MAX; the count is linear in n. */
-function solve(build: (n: number) => string): number {
-  const all = (n: number) => parseWork(build(n), Number.POSITIVE_INFINITY);
-  const c1 = all(1);
-  const per = all(2) - c1;
-  let n = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
-  while (all(n) > PARSE_WORK_MAX) n--;
-  while (all(n + 1) <= PARSE_WORK_MAX) n++;
-  return n;
-}
+/**
+ * The counting child, plain (4096 MiB, no coverage, 50 s SIGKILL timer): the
+ * largest n with parseWork(build(n)) <= PARSE_WORK_MAX; the count is linear in
+ * n. Each n is counted once.
+ */
+const COUNT_CHILD = `
+const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
+${BUILD}
+const build = SHAPES[JSON.parse(process.argv[1]).shape];
+const t0 = performance.now();
+const seen = new Map();
+const all = (n) => {
+  let c = seen.get(n);
+  if (c === undefined) {
+    c = parseWork(build(n), Number.POSITIVE_INFINITY);
+    seen.set(n, c);
+  }
+  return c;
+};
+const c1 = all(1);
+const per = all(2) - c1;
+let n = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
+while (all(n) > PARSE_WORK_MAX) n--;
+while (all(n + 1) <= PARSE_WORK_MAX) n++;
+const wallMs = Math.round(performance.now() - t0);
+const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
+process.stdout.write(JSON.stringify({ n, bytes: Buffer.byteLength(build(n)),
+  work: all(n), nextWork: all(n + 1), maxRssMiB, wallMs }));
+`;
 
 describe("criterion 2: the 4 tightest shapes at the budget parse under 1536 MiB", () => {
   for (const shape of Object.keys(SHAPES)) {
     it(`${shape}: the full parseBook completes with ok: true in a child`, ({
       annotate,
     }) => {
-      const build = SHAPES[shape] as (n: number) => string;
-      const n = solve(build);
-      const text = build(n);
-      const bytes = Buffer.byteLength(text);
-      expect(parseWork(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(parseWork(build(n + 1))).toBeGreaterThan(PARSE_WORK_MAX);
+      const counter = spawnSync(
+        process.execPath,
+        [
+          "--max-old-space-size=4096",
+          "--input-type=module",
+          "-e",
+          COUNT_CHILD,
+          JSON.stringify({ shape }),
+        ],
+        {
+          encoding: "utf8",
+          timeout: 50_000,
+          killSignal: "SIGKILL",
+          maxBuffer: 1 << 20,
+        },
+      );
+      const countFault = `counting child, shape ${shape}: status ${String(counter.status)}, signal ${String(counter.signal)}, stderr ${counter.stderr.slice(-2000)}`;
+      expect(counter.signal, countFault).toBeNull();
+      expect(counter.status, countFault).toBe(0);
+      const counted = JSON.parse(counter.stdout) as {
+        n: number;
+        bytes: number;
+        work: number;
+        nextWork: number;
+        maxRssMiB: number;
+        wallMs: number;
+      };
+      const countLine = `CAP-151 counting child, shape ${shape}, n ${String(counted.n)}: maxRSS ${String(counted.maxRssMiB)} MiB, wall ${String(counted.wallMs)} ms`;
+      void annotate(countLine);
+      console.log(countLine);
+      const { n, bytes } = counted;
+      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(counted.nextWork).toBeGreaterThan(PARSE_WORK_MAX);
 
       const child = spawnSync(
         process.execPath,
diff --git a/test/core/model/parse-work-p4b-qe.test.ts b/test/core/model/parse-work-p4b-qe.test.ts
index 6518fbaa..f5edc67d 100644
--- a/test/core/model/parse-work-p4b-qe.test.ts
+++ b/test/core/model/parse-work-p4b-qe.test.ts
@@ -26,6 +26,8 @@ const DIST = pathToFileURL(
 
 /** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
 const KILL_MS = 120_000;
+/** 50 s safety kill of a counting child, inside the 60 s of the parent's work. */
+const COUNT_KILL_MS = 50_000;
 const TAGS = "explicit YAML tags are not allowed";
 const INVALID = "the file is not valid YAML";
 const MIB = 1048576;
@@ -164,16 +166,79 @@ process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
   bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
 `;
 
-/** The largest n whose text counts at most PARSE_WORK_MAX (all under 16 MiB). */
-function gSolve(build: (n: number) => string): number {
-  const fits = (n: number) => parseWork(build(n)) <= PARSE_WORK_MAX;
-  const n0 = 2000;
-  const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
-  const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
-  let n = n0 + Math.floor((PARSE_WORK_MAX - c0) / slope);
-  while (!fits(n)) n--;
-  while (fits(n + 1)) n++;
-  return n;
+/**
+ * A plain counting child (4096 MiB, no coverage, 50 s SIGKILL timer, wall
+ * logged, not asserted). From dist, it finds the largest n whose text counts at
+ * most PARSE_WORK_MAX (all under 16 MiB), with the count affine from two large
+ * sample points and moved on the full texts, each n counted once. It returns n,
+ * the bytes and counts of n, and the count of n + 1.
+ */
+function countInChild(
+  shapes: Record<string, (n: number) => string>,
+  shape: string,
+  log: (s: string) => void,
+): { n: number; bytes: number; work: number; nextWork: number } {
+  const source = `
+const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST)});
+const SHAPES = {${Object.entries(shapes)
+    .map(([k, f]) => `${JSON.stringify(k)}: ${f.toString()}`)
+    .join(", ")}};
+const build = SHAPES[JSON.parse(process.argv[1]).shape];
+const t0 = performance.now();
+const seen = new Map();
+const probe = (n) => {
+  let p = seen.get(n);
+  if (p === undefined) {
+    const text = build(n);
+    p = { bytes: Buffer.byteLength(text), work: parseWork(text) };
+    seen.set(n, p);
+  }
+  return p;
+};
+const fits = (n) => probe(n).work <= PARSE_WORK_MAX;
+const n0 = 2000;
+const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
+const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
+let n = n0 + Math.floor((PARSE_WORK_MAX - c0) / slope);
+while (!fits(n)) n--;
+while (fits(n + 1)) n++;
+const at = probe(n);
+const wallMs = Math.round(performance.now() - t0);
+const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
+process.stdout.write(JSON.stringify({ n, bytes: at.bytes, work: at.work,
+  nextWork: probe(n + 1).work, maxRssMiB, wallMs }));
+`;
+  const child = spawnSync(
+    process.execPath,
+    [
+      "--max-old-space-size=4096",
+      "--input-type=module",
+      "-e",
+      source,
+      JSON.stringify({ shape }),
+    ],
+    {
+      encoding: "utf8",
+      timeout: COUNT_KILL_MS,
+      killSignal: "SIGKILL",
+      maxBuffer: 1 << 20,
+    },
+  );
+  const fault = `counting child, ${shape}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
+  expect(child.signal, fault).toBeNull();
+  expect(child.status, fault).toBe(0);
+  const got = JSON.parse(child.stdout) as {
+    n: number;
+    bytes: number;
+    work: number;
+    nextWork: number;
+    maxRssMiB: number;
+    wallMs: number;
+  };
+  const line = `CAP-151 QE counting child ${shape} n ${String(got.n)}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`;
+  log(line);
+  console.log(line);
+  return got;
 }
 
 describe("part g, QE: flow nests the gf-arch73 list does not hold complete at the budget under 1536 MiB", () => {
@@ -181,12 +246,11 @@ describe("part g, QE: flow nests the gf-arch73 list does not hold complete at th
     it(`${shape}: the full parseBook exits normally and accepts it`, ({
       annotate,
     }) => {
-      const build = G_SHAPES[shape] as (n: number) => string;
-      const n = gSolve(build);
-      const bytes = Buffer.byteLength(build(n));
+      const counted = countInChild(G_SHAPES, shape, (s) => void annotate(s));
+      const { n, bytes } = counted;
       expect(bytes).toBeLessThanOrEqual(16777216);
-      expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(parseWork(build(n + 1))).toBeGreaterThan(PARSE_WORK_MAX);
+      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(counted.nextWork).toBeGreaterThan(PARSE_WORK_MAX);
       const child = spawnSync(
         process.execPath,
         [
@@ -314,12 +378,11 @@ describe("part h, QE: block nests h leaves uncharged, and three calibration addi
     it(`${shape}: the full parseBook exits normally with its pinned result`, ({
       annotate,
     }) => {
-      const build = H_SHAPES[shape] as (n: number) => string;
-      const n = gSolve(build);
-      const bytes = Buffer.byteLength(build(n));
+      const counted = countInChild(H_SHAPES, shape, (s) => void annotate(s));
+      const { n, bytes } = counted;
       expect(bytes).toBeLessThanOrEqual(16777216);
-      expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
-      expect(parseWork(build(n + 1))).toBeGreaterThan(PARSE_WORK_MAX);
+      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
+      expect(counted.nextWork).toBeGreaterThan(PARSE_WORK_MAX);
       const child = spawnSync(
         process.execPath,
         [
```
