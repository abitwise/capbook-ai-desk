---
id: 20261214T203246Z-software-engineer-observation-f6b61e38
kind: observation
by: software-engineer
at: 2026-12-14T20:32:46.848Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 41d78475
  - 9e9ddd85
supersedes: 
seal: sha256:715568ddd1b599f9d886aac3e396dc00c3dc894220a4ae2aa0fbfa54fc07c965
---

CAP-154 red/green evidence, the E-1 diff and PR-2, at branch `grugops/ticket-to-pr-CAP-154` head **97cda017** (base main 72aaea62, which is d2ae2aec plus one planning commit). Worktree `/tmp/capdesk-cap154`, Node v26.14.0, vitest 5.1.2. No full suite and no heavy file were run. Every vitest run was a light single file under `taskset -c 0 timeout -s KILL 300 npx vitest run <file> --maxWorkers=1`.

## Green
- `test/build/gate-tier.test.ts`: **19/19 passed**, exit 0, 4.5 s, 0 skipped.
- Existing tests, unedited (0 test-file E-lines), all exit 0:
  - heavy-files 4/4, heavy-files-qe 3/3, orphan-tests 26/26, root-guard 9/9;
  - skip-guard 9/9, skip-guard-qe 6/6, test-totals 12/12, config 2/2;
  - no-skip 61/61, invisible-chars 8/8, no-empty-registration 14/14;
  - test/lint/core-typescript-only-qe 19/19, src-layout 151/151, no-js-emit-qe 6/6, package-files 5/5.
- `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0, `prettier --check` on the 3 files clean.
- c15 coverage (`--coverage --coverage.include=scripts/gate-tier.mjs`, which works):
  - gate-tier.mjs Lines **96.33%** (105/109), Stmts 95.86%, Branches 79.71%, Funcs 100%;
  - uncovered lines 278-281 are the `import.meta.main` CLI entry.

## Red
Each mutant was applied alone, the file run, then restored byte-for-byte (cmp):
- M0, the test against the pre-E-1 `vitest.config.ts` (main's): 9 failed, 10 passed.
- M1, `select` drops FIXED_TRIGGERS: c10 (the property) and c11 fail.
- M2, `t1Exclude` loses the duplicate check: c5 fails.
- M3, heavy's `exclude` line removed: c9 fails.
- M4, the scanner loses the const-bound DIST form (p4b-qe): c11, c12 (3 cases) and c13 fail.

## PR-2: `list --filesOnly` on the real config
Run as `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs list --filesOnly --json=...`:
- (a) Unset: exit 0, 379 files, identical to the list under main's `vitest.config.ts` (a scratch copy via `--config`), with gate-tier.test.ts included. 19 are heavy.
- (b) The 5 names comma-joined: exit 0, 374 files. a minus b is exactly the 5 heavy calibration files, and b minus a is empty. One stderr line: `vitest.config.ts: CAPDESK_T1_EXCLUDE leaves out 5 T1-gated file(s) (ADR-0035): ...`.
- (c) `test/cli/run-heap.test.ts`: exit 1, `Error: CAPDESK_T1_EXCLUDE names "test/cli/run-heap.test.ts", which is not on T1_GATED_FILES (ADR-0035)`.
- (d) `GITHUB_ACTIONS=true` with parse-work-calibration: exit 1, `Error: CAPDESK_T1_EXCLUDE must be empty when GITHUB_ACTIONS=true, so CI runs every file (ADR-0035): got "..."`.

## Selector on real trees
- The closure scan at HEAD finds a 37-path union (31 `src/core` files, the 5 gated files and test/helpers/book.ts). That is identical to the Architect's `closure.mjs`, with no fail-closed reason. p4b has 14 files, and p4b-2, calibration and p4b-qe have 3 each (themselves, yaml.ts and escape.ts). p4b-children has 33.
- The same result holds on CAP-151 d32c3710, read-only. Both import forms are recognised.
- `node scripts/gate-tier.mjs --base main` on this branch: all 5 run, triggered by vitest.config.ts, scripts/gate-tier.mjs and test/build/gate-tier.test.ts (fixed triggers), with exit 0. `--exclude-list` prints an empty line.
- Read-only run in `/tmp/capdesk-cap151` with `--base aadbce40`: run p4b-2, p4b, calibration and p4b-qe (each triggered by its own edit); exclude p4b-children.

## E-1, the only E-line (`git diff 72aaea62 97cda017 -- vitest.config.ts`, +45/-0)
```diff
diff --git a/vitest.config.ts b/vitest.config.ts
index 48a9c15e..c975ba7b 100644
--- a/vitest.config.ts
+++ b/vitest.config.ts
@@ -27,6 +27,50 @@ export const HEAVY_TEST_FILES = [
   "test/core/positions/write-cap.test.ts",
 ] as const;
 
+// ADR-0035 §2.2: the T1-gated calibration files. The per-ticket gate (T1) may leave
+// one out only when scripts/gate-tier.mjs finds none of its inputs changed; every other
+// file always runs. test/build/gate-tier.test.ts pins this list.
+export const T1_GATED_FILES = [
+  "test/core/model/parse-work-calibration-p4b-2.test.ts",
+  "test/core/model/parse-work-calibration-p4b.test.ts",
+  "test/core/model/parse-work-calibration.test.ts",
+  "test/core/model/parse-work-p4b-children.test.ts",
+  "test/core/model/parse-work-p4b-qe.test.ts",
+] as const;
+
+/**
+ * ADR-0035 §2.3: the heavy files CAPDESK_T1_EXCLUDE leaves out. Unset or empty gives
+ * [], the full set. Throws, so the run stops before any test, on a name not on
+ * T1_GATED_FILES, a repeated name, or a non-empty value while GITHUB_ACTIONS=true.
+ */
+export function t1Exclude(
+  value: string | undefined,
+  githubActions: string | undefined = process.env["GITHUB_ACTIONS"],
+): string[] {
+  if (value === undefined || value === "") return [];
+  if (githubActions === "true")
+    throw new Error(
+      `CAPDESK_T1_EXCLUDE must be empty when GITHUB_ACTIONS=true, so CI runs every file (ADR-0035): got "${value}"`,
+    );
+  const names = value.split(",");
+  const gated: readonly string[] = T1_GATED_FILES;
+  names.forEach((name, i) => {
+    if (!gated.includes(name))
+      throw new Error(
+        `CAPDESK_T1_EXCLUDE names "${name}", which is not on T1_GATED_FILES (ADR-0035)`,
+      );
+    if (names.indexOf(name) !== i)
+      throw new Error(`CAPDESK_T1_EXCLUDE names "${name}" twice`);
+  });
+  return names;
+}
+
+const T1_EXCLUDE = t1Exclude(process.env["CAPDESK_T1_EXCLUDE"]);
+if (T1_EXCLUDE.length > 0)
+  process.stderr.write(
+    `vitest.config.ts: CAPDESK_T1_EXCLUDE leaves out ${String(T1_EXCLUDE.length)} T1-gated file(s) (ADR-0035): ${T1_EXCLUDE.join(", ")}\n`,
+  );
+
 // Git in book tests (CAP-007) ignores the developer's global and system
 // config (signing, hooksPath, templateDir, identity), so results match CI.
 //
@@ -93,6 +137,7 @@ export default defineConfig({
         test: {
           name: "heavy",
           include: [...HEAVY_TEST_FILES],
+          exclude: [...configDefaults.exclude, ...T1_EXCLUDE],
           env: ENV,
           sequence: { groupOrder: 1 },
           maxWorkers: 2,
```

Guarded meaning kept: with CAPDESK_T1_EXCLUDE unset (npm test, CI and T2), heavy's exclude is configDefaults.exclude, which is vitest's own default (`["**/node_modules/**","**/.git/**"]`), so the file list is identical (PR-2(a)). The root include and exclude, reporters, globalSetup, coverage, env, the light project, and heavy's include, order and maxWorkers are untouched.
