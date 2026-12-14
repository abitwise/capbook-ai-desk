---
id: 20261214T191940Z-architect-design-decision-c75ee075
kind: decision
by: architect-design
at: 2026-12-14T19:19:40.850Z
verified_by: 
confidence: medium
refs:
  - CAP-150
  - ADR-0035
  - ADR-0001
  - NFR-15
  - 61c2e70f
  - 03b48cc1
  - 3cc07287
  - 92542267
supersedes: 
seal: sha256:89bf9ac6858d5a0b70ddc288a33cecc44ef81975636f9d401c95d8f4feb4781b
---

Architect/Design, subtask cap150-arch, on owner decision 61c2e70f (keep one core; do the S3 fixture cache and the T1/T2 tiers together). **ADR-0035 is Proposed**: `memory-bank/50-decisions/ADR-0035-gate-tiers-and-heavy-fixture-cache.md`. I read code only. No test was run.

## Decisions (details in the ADR)
1. **Cache location and temperature (ADR-0035 §1.2).**
   - Dev loop default: `node_modules/.cache/capdesk-test-fixtures`.
   - **T1 may be warm**, with `CAPDESK_FIXTURE_CACHE_DIR` set to a persistent host directory outside every checkout (on this host `$HOME/.cache/capdesk-test-fixtures`).
   - **T2 must be cold**: `<scratch>/fixture-cache`, created empty.
   - CI is cold, on a fresh runner.
   - Builds are shared within a run even when cold.
   - A cache I/O error never fails a test.
2. **The key (§1.3)** is SHA-256 over: `format`; the builder module and its sibling-import closure; **every `dist/` file** (this covers src, both tsconfigs and the TypeScript version); `package-lock.json`; the installed version of each runtime dependency; Node version, platform and arch; `git --version`; TZ, LANG, LC_ALL and `GIT_*`; canonical params. The output path is not in the key, and a leak check refuses entries that embed it.
3. **Safety rules (§1.4).**
   - Atomic tmp-then-rename store, with the manifest written last.
   - Every restored file is hashed against the manifest. Copy or reflink only, never a link.
   - A corrupt entry is moved to trash and rebuilt.
   - Limits: 1 GiB per entry and 2 GiB in total, evicted least recently used first. Leftover tmp directories over 1 h old are cleaned.
   - Only regular files are stored.
4. **Helper limits (§1.5).**
   - The helper is `test/helpers/fixture-cache.ts` and never spawns Node: no `process.execPath`, no heap-cap spelling.
   - It returns the builder argv, and the heavy test file spawns it with its own cap, so gf-arch72 and gf-arch73 rule 7 hold unchanged.
   - Builders are plain `test/helpers/heavy-builders/*.mjs` modules, with static imports from `node:`, `dist` and sibling modules only, and nothing nondeterministic.
   - Only heavy files that are not T1-gated may use the helper. **The 5 calibration files never use the cache.**
5. **Proof (§1.7).** A light key guard pins `KEY_INPUTS` and checks that a change to each input misses. It also tests the corrupt, leak and symlink fallbacks and the builder contracts on the real tree. Each consumer ticket runs a two-cold-run determinism check. Cold T2 and CI are the backstop.
6. **Tiers (§2).**
   - `T1_GATED_FILES` lists the 5 calibration files. Every other file, including any new heavy file, is always in T1.
   - Exclusion is config-level, through `CAPDESK_T1_EXCLUDE` and a pure `t1Exclude()` that throws on a non-gated name, a duplicate, or any value under `GITHUB_ACTIONS`.
   - It is not a CLI filter: a file filter weakens the skip guard, and `--exclude` likely does not reach projects in vitest 5.1.2 (`UNKNOWN - verify`).
   - The selector is `scripts/gate-tier.mjs --base main`, which reads `git diff --no-renames --name-only main...HEAD`.
   - **Triggers are per file**: the file itself, its static import closure at HEAD, and fixed paths (package.json, package-lock.json, both tsconfigs, vitest.config.ts, build-dist.ts, the selector and its guard).
   - It fails closed to "all 5 run" on a dirty tree, a bad base, or an import form it does not recognise.
   - Rule for a host Node change: the next gate is T2.
   - A guard test (`test/build/gate-tier.test.ts`) pins the 5 files and the minimum closures, and has a fast-check property that a non-gated file is never excluded.
7. **Finding (Context 4): the hand trigger list is incomplete.**
   - p4b-2, parse-work-calibration and p4b-qe depend only on yaml.ts and escape.ts.
   - **p4b also reaches `src/core/positions/version.ts`** and 12 more files, through writer-cash.
   - **p4b-children reaches 31 `src/core` files plus `test/helpers/book.ts`.**
   - Hence the computed closures.

## Owner items
- **OI-1.** The AGENTS.md text for lines 82, 93 (split into T2 and T1 lines) and 96, plus one new cache line after 85. It is quoted in ADR §3. Lines 83 and 84 are unchanged.
- **OI-2.** Does CAP-123 criteria 1 and 2 ("built at test time through storeScopedVersion") hold for a warm restore? My reading is yes. If the owner says no, positions-import-heap stays off the cache, and T1 loses about 165 s warm.
- **E-lines**, one per edited existing test file, plus `vitest.config.ts`.

## Breakdown for BA/PM (cap150-cut)
- **P1**, tier selector, config switch and guard: M, mid, 1 E-line (vitest.config.ts). It can start now.
- **P2**, cache helper and key guard: M, senior, 0 E-lines.
- **P3**, cash, prices, master and policy builders, with compute-heap, run-heap, positions-diff-heap and prices-heap moved onto them: M to L, mid, 4 E-lines. After P2 and CAP-152.
- **P4**, parse-work-write, parse-work-write-p4b and instruments-heap: M, mid, 3 E-lines. After P2, P3 and CAP-152.
- **P5**, the positions-import-heap books: M, mid with a senior reviewer, 1 E-line. After P2, OI-2 and CAP-152.
- **P6**, the gate procedure: Orchestrator, after P1 and OI-1.

## Estimates
All are `UNKNOWN - verify`, after CAP-151 and CAP-152.

| Run | Estimate |
|---|---|
| T1 cold | about 1205 to 1225 s |
| T1 warm, with OI-2 yes | about 1000 to 1060 s |
| T1 with the trigger fired | about 590 s more |
| T2 cold | about 1770 to 1790 s |

## Out of scope
- The groupOrder gap stays on CAP-150.
- No NFR-15, ADR-0001 or test-header text changes.
