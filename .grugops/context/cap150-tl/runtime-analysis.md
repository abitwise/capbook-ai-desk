# CAP-150 runtime analysis (Tech Lead, subtask cap150-tl)

A runtime analysis, not yet a dev plan. Read only: no code was edited, and no heavy file or full suite was run.

**Inputs**
- Orchestrator note 8a325ce0 and BA/PM notes 6480e86e and 70089c66 (context `cap149-ba`).
- `vitest.config.ts`.
- ADR-0001: the rows "Heavy-child test harness" (gf-arch72) and "YAML parse work (P4)" (P4b, gf-arch65/73/75/80).
- NFR-15.
- CAP-123.
- The 18 heavy test files and the light top 20.
- Batch 47's gate run `gate-b47r1c`: `vitest.json` and `vitest.log`, from `eb430dec` on one core with `--maxWorkers=1` (vitest 5.1.2, Node 26.14.0). The log carries each child's maxRSS and wall-time line.

**One measurement I took myself.** I ran a bounded micro-benchmark of `parseWork` from `dist` on core 8, not core 0, with and without V8 precise coverage. Precise coverage uses `callCount` and `detailed`, which is how vitest's v8 provider collects. It ran twice, under `timeout 300` and `--max-old-space-size=4096`:

| Text | Size | Plain | Precise coverage | Ratio |
|---|---|---|---|---|
| `- [a]` × 586094 | 3.5 MB | 1.22–1.34 s | 3.11–3.13 s | 2.3x |
| cash-like flow rows | 11.4 MB | 1.80–1.85 s | 4.43–4.54 s | 2.4x |

Script: `/tmp/claude-1000/s/316987055407/scratchpad/cap150-tl/bench.mjs`.

Every saving below is an estimate built from the logged child walls, the code and that ratio. Each needs a measured before-and-after run on the ticket branch.

## 0. Corrections to the measured baseline

1. **Per-file times in `vitest.json` leave out `beforeAll` time.** The `vitest.log` file lines include it. Heavy is **1869 s** in the log against 1826 s in the json. Light is **429 s**, close to 426 s. Three files hide time this way:
   - `parse-work-write`: 73.8 s, not 51.6 s (a builder of about 22 s).
   - `run-heap`: 42.9 s, not 26.5 s (a builder of about 16 s).
   - `parse-work-diff-qe`: 5.6 s, not 1.2 s.

   The wall time of 2359 s is 429 + 1869 s, plus about 60 s of setup, the `dist` build and coverage.

2. **The top 12 heavy files by log time** are:

   | File | Time |
   |---|---|
   | p4b-2 | 406 s |
   | p4b | 380 s |
   | positions-import-heap | 274 s |
   | instruments-heap | 166 s |
   | p4b-qe | 159 s |
   | prices-heap | 78 s |
   | parse-work-write | 74 s |
   | positions-diff-heap | 72 s |
   | compute-heap | 44 s |
   | run-heap | 43 s |
   | parse-work-calibration | 42 s |
   | write-cap | 31 s |

   Below them: p4b-children 25, parse-work-write-p4b 24, policy-heap 19, parse-work-read 14, cap074-qe 14 and parse-work-diff-qe 6 s.

3. **Heavy files ran first in batch 47.** p4b-2 started at +2 s, and the light files finished from about 1950 s on. ADR-0001 gf-arch72 rule (2) says the heavy project "starts after every other file has finished" (`groupOrder: 1`). Under vitest 5.1.2 that did not hold. On one worker the total is the same. But a developer waits about 32 minutes before seeing any light failure. `UNKNOWN - verify` why; possibly vitest 5 changed `groupOrder`. This goes to the Architect as an ADR-versus-behaviour gap.

4. **Heavy files ran one at a time.** The project's `maxWorkers: 2` was not in effect under `--maxWorkers=1` and `taskset -c 0`: each file started when the previous one ended. "Two heavy files at once" therefore does not happen in the local gate today.

5. **The main cost hidden in the heavy files is the parent process, not the heap child.** The children's own parse or command walls (logged) add up to about **856 s** of the 1869 s:
   - calibration files: about 422 s;
   - command and store files: about 434 s.

   The other ~1010 s is fixture building and counting in the vitest worker or in builder children. Much of that work is repeated, and the worker part runs under precise coverage at about 2.4x cost.

## 1. The common causes (referenced by id in section 2)

- **C1. Repeated full-text counts.** A test counts the same multi-MB text again after a search loop has already counted it. `parseWork` over a 2 to 16 MB text costs about 1.5 to 2 s in the worker (fast core, with coverage). Examples:
  - Calibration `solve()` ends with `fits(n)` and `fits(n+1)`, both full counts. The test then repeats `parseWork(text)` and `parseWork(build(n+1))`: **4 full counts where 2 prove the boundary.**
  - `prices-heap` case 1 counts the same 15 MB `after` text **5 times**.
  - `instruments-heap` criterion 16 counts `text` twice, `merged` twice and `largest` twice.
  - Builders such as positions-diff, compute, run, parse-work-write and parse-work-write-p4b re-count n and n+1 after their loops.

- **C2. Counting and serializing under precise coverage.** The parent imports `parseWork` and `stringifyBook` from `src` inside the vitest worker. Precise coverage is process-wide, so the same code imported from `dist` in the worker is slowed too. Measured slowdown: 2.3 to 2.4x. Child processes are not covered, which is why builders that run in a child are cheaper per byte.

- **C3. The same fixture built many times.** Several files build the same largest canonical cash version (about 258835 rows, the version P4 binds), each with its own solve:
  - positions-diff (v1);
  - compute-heap;
  - run-heap;
  - parse-work-write;
  - parse-work-write-p4b;
  - p4b's "writer-cash".

  Files also re-solve the largest master (205676 minimal entries, or 105240 JSON-flow rows) and the 201366-rate prices file. Each solve costs 15 to 25 s.

- **C4. The incremental head build in positions-import-heap.** The dense head is placed by 14 sequential `storeScopedVersion` calls, one per account. Store k reads and parses a head of (k−1)/14 of 14.2 MB, then self-parses its built version. That is about 15 full-version parses. At the logged ~9 s per 15 MB cash parse (H1: two parses in 18.7 s), that comes to about 135 s of the builder's **153 s**.

- **C5. Many at-budget shapes, one child each.** The calibration set holds 33 + 29 + 14 + 4 + 13 at-budget or near-budget children. Each child is 0.4 to 11 s of real parse work. That is the guarded evidence itself (the gf-arch65/73/75/80 shape lists).

## 2. The top 12 heavy files

The savings column assumes the fix types are stacked in the order listed. Fix types:

- **S1:** dedupe counts. Return n's counts from the solve, and memoize `count(text)` in a `const`.
- **S2:** move the parent's counting and large fixture serialization into a plain child (no coverage) from `dist`, as the builder children already do.
- **S3:** a shared fixture provider with a content-addressed disk cache. The key is the sha256 of:
  - the builder source;
  - the transitive `dist` modules it imports;
  - `process.version`;
  - the `yaml` version.
- **S4:** hand-place the positions-import-heap head and record it in the ledger, as positions-diff, compute and run already do.
- **S5:** tier the file (section 4).
- **S6:** fewer shapes or repetitions.

### 1. `test/core/model/parse-work-calibration-p4b-2.test.ts` (406 s, 33 tests)

**Guards**
- CAP-103 criteria 7 and B4 (CAP-119 split): the P4b calibration. These are gf-arch65's last 7 shapes, gf-arch73's flow nests (G1-QE), cash-like, and gf-arch75's block nests and staircases.
- ADR-0001 row "YAML parse work (P4)", P4b "Measured at the budget"; NFR-15 Known gap, closed by P4/P4b.
- The guarded property: every listed shape at the exact budget boundary (n fits, n+1 over) completes under `--max-old-space-size=1536` with its pinned result.
- The header says "never skipped … a yaml or Node upgrade re-runs it".

**Where the time goes**
- Children: 195 s of `parseBook` wall, 0.4 to 11 s per shape.
- Parent: 211 s, about 6.4 s per shape:
  - `solve()` makes two small sample counts (n = 2000 and 4000), then at least 2 full counts;
  - the test repeats 2 more full counts (C1);
  - all of it runs in the worker under coverage (C2), on texts of 1.7 to 16 MB;
  - about 0.3 s per shape goes to child spawn and module load.
- Fixtures are per test; nothing is shared, and none needs to be.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1: assert the counts `solve` already computed | about 100 s | No. Same two boundary facts, same child. | QE confirms equal test, skip and pass conditions (gf-arch72 assertion ruling: no timer or timeout changes) |
| S2: run solve and the boundary counts in one plain child | about 60 s more | No. The same counter, from `dist`, built from the same `src` by globalSetup. `parseWork` lines stay covered by `parse-work*.test.ts` in the light project. | none |
| S3: cache (n, count(n), count(n+1)) keyed on yaml.js and escape.js in `dist`, the shape source, Node and yaml | about 35 s on a warm cache | Only if the key is incomplete. | Architect ruling (a cache inside the gf-arch72 harness) |
| S5: path-triggered plus batch tier | 406 s off the per-ticket gate | Only if the trigger list is incomplete. The property depends only on `src/core/model/yaml.ts`, `escape.ts` (its only import), the `yaml` package version, `tsconfig.build.json` and Node. | Owner item: the gate form (AGENTS.md "No filter in the gate run", R-1/CAP-099); NFR-15 and header "never skipped" wording |
| S6: drop near-duplicate shapes (nest-2 … nest-32, the qmark-nest and dash-nest families) | 60 to 100 s | **Yes**: shrinks the gf-arch65/73/75 evidence of record. | Owner item plus Architect. Not recommended. |

### 2. `test/core/model/parse-work-calibration-p4b.test.ts` (380 s, 29 tests)

**Guards.** As file 1: CAP-103 criteria 7 and B4. It holds CAP-094 QE's 9 shapes, gf-arch65's first 19, and the writer's cash builder at the budget (258835 rows).

**Where the time goes**
- 28 shape tests: 352 s in all, of which children 109 s and parent about 243 s (about 8.7 s per shape). The extra over file 1 comes from 16 MB texts (close-line, doc-starts, literal-short and others) and from search loops that iterate more where the slope estimate is off.
- "writer-cash": 28.4 s. Its builder child takes about 20 s. That builder is a copy of CAP-094 criterion 4's solve, which builds and counts a 15 MB version around 4 times or more. The parse child takes 8 s.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 | about 120 s | No | QE |
| S2 | about 70 s | No | none |
| S3 for writer-cash, shared with parse-work-write and parse-work-write-p4b | about 20 s on a warm cache | No, with a complete key | Architect |
| S5 | 380 s off the per-ticket gate | As file 1 | Owner item, as file 1 |

### 3. `test/cli/positions-import-heap.test.ts` (274 s, 2 tests)

**Guards**
- CAP-123 criteria 1 and 2 (formerly CAP-017 criteria 28 and 29).
- VERSION_TOO_LARGE with the byte message and with the P4 message, on the dry run and the apply, with 0 bytes changed (NFR-10).
- NFR-15 on the store path, with the head at its post-P4 bound and the master at its bound.
- Security F-074-1 (MEDIUM).

**Where the time goes**
- Criterion 1: 28 s. A builder of 18 s (3 accounts of long rows, 3 stores), then two children of 5 s.
- Criterion 2: 245 s.
  - The **builder takes 153 s**. Of that, about 135 s is the 14 incremental stores (C4) and about 15 s is the row solve, which builds and counts a 241k-row version per iteration.
  - The children take 68 s: dry run of (b) 19.8 s, apply of (b) 19.7 s, apply of (a) 28.6 s. The read-back takes about 8 s.
  - The parent takes about 16 s: it builds the 13.8 MB master with `stringifyBook` and counts it 3 times under coverage, and `state()` hashes the book 4 times.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S4: place the dense head by hand, with core `serializeVersion` and a ledger record. The parent asserts bytes ≤ 16777216 and count ≤ budget, which are exactly the writer's acceptance rules. | about 135 s | The import and NFR-15 property stays. The writer path at the bound stays covered by parse-work-write (iii). It does drop "the head went through the writer". | **Owner item**: CAP-123 criteria 1 and 2 (accepted text) say "built at test time through `storeScopedVersion`". BA/PM rewords, and the owner signs. |
| S3: cache the built book, copied per run with git and ledger | about 165 s on a warm cache (both builders) | No, with a complete key. The head still went through the writer once. | Architect only. Prefer this over S4 if the owner wants the criterion text kept. |
| S1 and S2 on the master | about 12 s | No | none |

The children (68 + 10 s) are the claim and stay.

### 4. `test/cli/instruments-heap.test.ts` (166 s, 4 tests)

**Guards**
- CAP-011 criteria 15, 16 and 23: VERSION_TOO_LARGE checks 1, 2 (P4) and 3, on the dry run and the apply, plus the exact 16777216-byte pass.
- Criterion 18: the NFR-15 instruments evidence of record, the largest master and the largest unknowns list parsed together (ADR-0009, gf-arch76).

**Where the time goes**
- Children: about 101 s over 11 runs.
- Parent: about 64 s. Masters of 13.6 to 16.5 MB and a 16.8 MB unknowns list are built with `stringifyBook` in the worker under coverage (C2). Each is counted 2 to 3 times (C1); criterion 16 alone does about 7 full counts.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 | about 25 s | No | QE |
| S2: build and count in a plain builder child, as compute-heap does | about 20 s | No | none |
| S3: the largest minimal master (205676 entries) is shared with positions-import-heap | about 8 s on a warm cache | No | Architect |

The 11 children (each criterion's dry run and apply) stay.

### 5. `test/core/model/parse-work-p4b-qe.test.ts` (159 s, 15 tests)

**Guards**
- CAP-103 QE criterion 6 (Security/NFR C3: 1 MiB inputs are refused, never aborted).
- Part g flow nests (gf-arch73 G1-QE) and part h block nests (gf-arch75, gf-arch80 G8), each at the budget under 1536 MiB.

**Where the time goes.** Children take 80 s and the parent 79 s, about 5.6 s per shape. Solve plus the two re-counts (C1), under coverage (C2).

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 and S2 | about 50 s | No | none |
| S5 | 159 s off the per-ticket gate | As file 1 | Owner item |

### 6. `test/cli/prices-heap.test.ts` (78 s, 2 tests)

**Guards.** CAP-021 criterion 13: NFR-15 for `prices set` (gf-arch81 W1, owner note 2c547605). Case 1 is 201366 rates; case 2 is 192841 closes with the master.

**Where the time goes**
- Children: 12.2 s and 19.4 s.
- Parent: about 46 s.
  - Case 1 calls `count(after)` 5 times on a 15.3 MB text, plus `count(before)`, all in the worker under coverage.
  - Case 2 counts the master twice and `after` twice.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1: one `const` per count | about 22 s | No. The literal pin `144178491` stays. | none |
| S2 | about 10 s | No | none |
| S3: the 201366-rate file is shared with compute-heap and run-heap | about 3 s | No | Architect |

### 7. `test/core/positions/parse-work-write.test.ts` (74 s, 4 tests; about 22 s in `beforeAll`)

**Guards**
- CAP-094 criteria 4 and 6: the store counts parse work after the byte check and before `nextNumber`, the self-parse and any write.
- Exactly 1 VERSION_TOO_LARGE with the P4 message at k+1.
- The k-row store accepted, and its read accepted, under 1536 MiB (NFR-15 store path after P4; ADR-0006 "The write cap", P4 line; ADR-0026).

**Where the time goes**
- The `beforeAll` builder (about 22 s, in a 4096 MiB child) solves k with `count(k)` and `count(k+1)` loops, then counts `tk`, `tk1` and `tPad` again (C1).
- Tests (i) 10.5 s and (ii) 11.5 s are store children. Test (iii) is a 29.6 s store child.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 inside the builder | about 6 s | No | QE (the file was kept "unedited" by CAP-103 as a scope guard, not a rule) |
| S3: share this builder with p4b writer-cash and parse-work-write-p4b (three copies of one solve today) | about 16 s on a warm cache | No | Architect |

The three store children are the claim and stay.

### 8. `test/cli/positions-diff-heap.test.ts` (72 s, 1 test)

**Guards.** CAP-062 T7, NFR-15 for `positions diff`: two disjoint largest cash-only versions (CAP-094 re-base); state and config padded to 65536 bytes.

**Where the time goes**
- Children: H1 18.7 s, H2 29.1 s.
- Builder: about 24 s. For each version, `largest()` makes about 4 full serialize-and-count passes over 15 MB, 2 of them repeats (C1).

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 | about 10 s | No | none |
| S3: v1 is byte-identical to compute-heap's and run-heap's head (lower-case accounts, parent null, source "x") | about 10 s on a warm cache | No | Architect |

### 9. `test/cli/compute-heap.test.ts` (44 s, 1 test)

**Guards.** CAP-022 criterion 18, NFR-15 for `compute`. Every parsed file is at its writer's bound: the cash head, a 6 MiB policy, the JSON-flow master and 201366 rates.

**Where the time goes**
- Child: 26.5 s.
- Builder child: about 17 s. It solves and counts the head (counts repeated after the loop, C1), solves the master and counts it twice, and builds the policy and prices files.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 | about 5 s | No | none |
| S3, shared with run-heap | about 10 s on a warm cache | No | Architect |

### 10. `test/cli/run-heap.test.ts` (43 s, 2 tests; about 16 s in `beforeAll`)

**Guards**
- CAP-024 criterion 19: NFR-15 for `run start`.
- Criterion 20: the manifest reserve at the real constants (ADR-0030).

**Where the time goes**
- Criterion 19 child: 21.6 s.
- The `beforeAll` builder (about 16 s) is the compute-heap builder minus the master.
- Criterion 20: 3.7 s.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 | about 4 s | No | none |
| S3 | about 10 s on a warm cache | No | Architect |

Merging run-heap and compute-heap into one file that builds once would save the same 10 s without a cache. Their criteria come from different tickets, so it needs QE.

### 11. `test/core/model/parse-work-calibration.test.ts` (42 s, 4 tests)

**Guards.** CAP-094 criterion 2: the P4 calibration, the 4 tightest gf-arch50 shapes at the budget under 1536 MiB.

**Where the time goes.** Children take 21 s and the parent 21 s: solve plus the two re-counts, under coverage.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| S1 and S2 | about 15 s | No | none |
| S5 | As file 1 | As file 1 | Owner item |

### 12. `test/core/positions/write-cap.test.ts` (31 s, 4 tests)

**Guards.** CAP-074: VERSION_TOO_LARGE before the self-parse and before any write (ADR-0006 "The write cap", ADR-0026 gf-arch39). Exactly 16777216 bytes is stored and read back under 1536 MiB.

**Where the time goes**
- Tests (a), (b) and (c) take 6.5 to 6.9 s each. Each runs an in-process `storeScopedVersion` that serializes a 16 MiB version, in the worker under coverage.
- Test (d) is a 10.3 s child.
- The 50 s timers are owner-protected (gf-arch72) and stay.

| Fix | Saving | Weakens a guard? | Needs |
|---|---|---|---|
| Build the oversized change once for (a) and (b) | about 3 s | No | QE |

The tests must stay in-process, because they assert the call order. Low priority.

**Not in the top 12:** p4b-children (25 s, parent 16 s: S1 and S2 save about 5 s), parse-work-write-p4b (24 s, a builder of the same canonical cash version: S1 and S3 save about 15 s), policy-heap, parse-work-read, cap074-qe and parse-work-diff-qe (small).

### Two options that do not help here

- **Run 2 heavy files at once.** Under the owner's `taskset -c 0` ruling (notes ae6bfbfd and 9ee91abd) this saves nothing, because the work is CPU-bound on one core. On 2 cores (`taskset -c 0,1`, with `--maxWorkers=2` or a project override that the CLI flag does not cap, `UNKNOWN - verify`), the heavy wall time about halves; the longest file then bounds it at about 245 s after S1 and S2. This is an **owner item** (OQ-150-3, local cores).
- **Merge children.** Merging the at-budget calibration children into one process is ruled out. Each child must be a fresh heap, or maxRSS is no longer per shape. Merging builders is S3.

## 3. The light project's slowest 20 files (195 of 429 s)

66 light tests take over 1 s each and 201 s in all. Tests under 100 ms total 90 s, and tests from 100 ms to 1 s total 134 s. The owner's "a few milliseconds each" holds for the bulk: p50 is 1.2 ms. What makes the light time is about 2.6% of the light tests, which wait on processes, git or timers.

| File | Time | Cause | Cheap win? |
|---|---|---|---|
| yaml-key-passes-linear | 16.3 | 1 MiB and 64 KiB control maps that prove yaml's quadratic read | Smaller controls, about 4 s. QE: the control must still exceed its read-count threshold. |
| lock | 13.9 | one test: 2 processes × 30 race rounds | Fewer rounds weakens race power. Batch tier only. |
| doctor | 13.6 | 47 tests that spawn git, each under 1.2 s | No |
| policy-parse-work | 13.0 | 6 MiB stored-version P4 cases | Possibly S1. `UNKNOWN - verify` |
| cap064-qe | 12.4 | 2 × 12 rounds of 3-process races | Batch tier, as lock |
| cap008-doctor-qe3 | 11.9 | the FIFO test waits out doctor's real 10 s git kill (`DOCTOR_TIMEOUT_MS`, ADR-0004 gf-arch48) | about 9.5 s, but only with a product seam for the timeout. Architect. Not cheap. |
| determinism/helper | 10.7 | "fails on a timeout": 24 runs × 200 ms | about 4.5 s if the helper stopped at the first timeout. A helper behaviour change; QE. |
| contract | 10.3 | NFR-01 TZ/locale/clock matrix, 24 bin spawns | See the note below the table |
| cap128-qe | 10.2 | 50 tests that spawn the bin | No |
| cap008-read-timeout | 10.1 | 1 test that waits out the real 10 s git kill | As cap008-doctor-qe3, about 9.5 s |
| writer-qe-gaps | 8.3 | 12 processes racing a stale lock | Batch tier |
| contract-qe-r2 | 8.2 | bin spawns | No |
| compute-golden | 7.8 | 24-run NFR-01 matrix | See the note below the table |
| positions-diff | 7.3 | 24-run NFR-01 matrix | See the note below the table |
| cap129-command-listings | 7.1 | 4 × doctor and command runs on 2 books | No |
| parse-work-p4b | 7.1 | 8420-unit per-byte property | No: it is the P4 per-byte proof |
| yaml-first-error-differential-qe | 7.0 | 150 texts nested 300 deep | No |
| cap062-qe | 6.7 | 24-run NFR-01 matrix | See the note below the table |
| positions/version-size | 6.5 | recorded measured shapes | No |
| compute | 6.4 | spawns | No |

**NFR-01 matrices.** Four files (contract, compute-golden, positions-diff, cap062-qe) each spawn the bin 24 times, about 21 s in all. One shared matrix child per TZ/locale, running every command, would save about 15 s. QE ruling; no owner item.

**Light total without owner items:** about 20 to 25 s (the controls, the matrix sharing and the helper), so 429 s becomes about 405 s. With the Architect's timeout seam it falls by another 19 s, to about 385 s. With the race tests moved to the batch tier, it falls by about 33 s more.

The light project already fits the "about 7 min" dev loop. Its time is mostly process and git spawns, not computation.

## 4. Proposed tiers (one core, `taskset -c 0`, `--maxWorkers=1`)

Every saving below is an estimate (`UNKNOWN - verify` until measured).

**What "after S1+S2" means.** The no-owner-item fixes S1 and S2 save about **540 s** of heavy time, taking it from 1869 s to about **1330 s**:

| Group | Saving |
|---|---|
| p4b-2 | 160 s |
| p4b | 190 s |
| p4b-qe | 50 s |
| parse-work-calibration | 15 s |
| p4b-children | 5 s |
| instruments-heap | 45 s |
| prices-heap | 33 s |
| positions-import-heap | 12 s |
| positions-diff-heap | 10 s |
| compute-heap | 5 s |
| run-heap | 4 s |
| parse-work-write | 6 s |
| write-cap | 3 s |

**The floor.** If every heavy child is kept, the children alone are about 856 s. Add light (429 s) and overhead (about 60 s), and **a full one-core run cannot go below about 1345 s (22 min)**. So **BA/PM's proposed 900 s full one-core target (OQ-150-1) cannot be reached** without:
- fewer shapes (S6, which weakens the evidence);
- moving heavy files out of the full run's scope;
- or more cores.

### T0: the dev loop

Light only, no coverage:

```
taskset -c 0 npx vitest run --project light --maxWorkers=1
```

CAP-149's `test:light` adds `--changed` or `related` on top.

- **Today:** about 429 s plus about 30 s of setup (the `dist` build), so **about 7.5 min**. Without coverage it is likely 5 to 15% less (`UNKNOWN - verify`). After the light wins: **about 6.5 to 7 min**.
- **Changed-file runs:** seconds to about a minute. They miss tests that spawn `dist`, as the Orchestrator noted.
- Needs no suite lock (OQ-149-3) and no owner item; it is not a gate.

### T1: the per-ticket gate

Light plus the NFR-15 command and store heavy set. That is every heavy file except the five calibration files (p4b-2, p4b, p4b-qe, parse-work-calibration and p4b-children).

- **The calibration set joins by path trigger.** It runs when the ticket's diff touches any of:
  - `src/core/model/yaml.ts` or `src/core/model/escape.ts`;
  - `package-lock.json` (a change to the `yaml` version);
  - `tsconfig.build.json`;
  - the Node version (`engines` or the local Node).

  That set is the calibration children's complete input (`dist/core/model/yaml.js` imports only `yaml` and `./escape.js`).
- **Today, without the fixes:** 429 + 859 + 60 = **about 1350 s (22.5 min)**.
- **After S1+S2:** the command and store set falls to about 741 s, so T1 is **about 1230 s (20.5 min)**. With S4 or a warm S3 for positions-import-heap: **about 1095 s (18 min)**.
- **When the path trigger fires:** add the calibration set, 1012 s today or **about 590 s after S1+S2**.
- **Leaner variant T1′:** light plus only the heavy files mapped to the changed command path. That is about 8 to 12 min, but path mapping for command files is approximate, because any core change can move a command's peak. Not recommended over T1.
- **Needs an owner item.** AGENTS.md's gate form says "No filter in the gate run: no -t, file, file:line, --project or --config" (owner-approved R-1, CAP-099). NFR-15 and the test headers say "never skipped, runs on every CI leg". `ci.yml` stays a full `npm test`, so "every CI leg" still holds. The skip guard and skip registry still apply to the subset run. Interacts with CAP-149 OQ-149-1 and OQ-149-2.

### T2: the batch gate (or nightly) full run

Everything, one run, with coverage: the CAP-149 single-run form.

| Configuration | Wall time |
|---|---|
| Today | 2359 s (39 min) |
| After S1+S2 | about **1820 s (30 min)** |
| Plus S4 | about 1685 s (28 min) |
| Plus a warm S3 | about 1510 s (25 min) |
| The floor, every child kept | about 1345 s |
| 2 cores (owner item OQ-150-3), after S1+S2 | about 940 s (16 min) |

- **Where the cache lives matters.** S3 helps T2 only if its cache survives. The AGENTS.md full reset (`rm -rf node_modules …`) clears a cache under `node_modules/.cache`. That makes the gate a cold, full-proof run, which is a safety property worth keeping. If so, S3 speeds up T0 and T1 only.
- **"Nightly" needs a runner.** No CI `schedule:` exists, and agents never push. The integration batch gate is the natural T2, so nothing merges to `main` without the full set. A true nightly would be a local cron or a CI schedule; both are owner items.

## 5. Recommended order

1. **S1 and S2 in all heavy files.** Test-only, no owner item, about 540 s off every full run. Pass conditions, test counts, timers and timeouts are unchanged; QE confirms equal counts per the gf-arch72 assertion ruling. This fits one ticket of size L. If it is cut, split it per BA/PM's rule:
   - part a: the calibration files (about 420 s saved);
   - part b: the NFR-15 command and store files (about 120 s saved).
2. **Owner items**, raised together:
   - (a) the tier gate form T1 with the path trigger, plus T2 at batch;
   - (b) positions-import-heap's head: S4 (CAP-123 criterion text), or keep the text and take S3;
   - (c) 2 local cores for T2 (OQ-150-3).
3. **Architect:**
   - the S3 cache design and key;
   - the `groupOrder` gap (heavy ran first under vitest 5.1.2);
   - whether the CLI's `--maxWorkers=1` overrides the heavy project's `maxWorkers: 2`.
4. **Light wins** (about 20 to 25 s): QE-level only.

**Not recommended:** S6 (fewer calibration shapes), and fewer race rounds in the gate tier. Both weaken evidence of record.

## 6. Open items and unknowns

- Every saving above is an estimate. The per-count cost assumes core 0 is about 1.5x core 8 (5.16 against 3.29 GHz per ADR-0001 gf-arch72); `UNKNOWN - verify`.
- How light time changes without coverage: `UNKNOWN - verify`.
- The calibration path trigger must be kept in sync whenever `yaml.ts` gains an import. A guard test can assert the import closure, as `heavy-files.test.ts` does for the list.
- No E-lines are proposed by this analysis. If S4 is chosen, CAP-123's criteria 1 and 2 change; whether that takes E-lines or a BA/PM reword with the owner's signature is BA/PM's call (note 28e33095).
