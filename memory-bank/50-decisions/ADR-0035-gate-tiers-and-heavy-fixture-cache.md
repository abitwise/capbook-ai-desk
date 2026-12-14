# ADR-0035: Gate tiers T1 and T2, and a shared cache for heavy-test fixtures (CAP-150 S3 and tiers)

## Status

**Accepted** 2026-12-14 by the Orchestrator under the owner's delegation, on the owner's instruction ("accept ADR-0035 under delegation", note 20261214T202320Z-orchestrator-decision-8a38e6e2 in context owner-decisions). OI-1 (§3 AGENTS.md text) and OI-2 stay owner items; T1 is not a gate until OI-1 is signed. Proposed: written 2026-12-14 by Architect/Design (subtask `cap150-arch`). It answers owner decision 20261214T190600Z-orchestrator-decision-61c2e70f: keep one core, and do the S3 fixture cache and the T1/T2 tiers together.

Inputs:
- Tech Lead analysis 03b48cc1 (`.grugops/context/cap150-tl/runtime-analysis.md`);
- Tech Lead brief 3cc07287 (`.grugops/context/cap150-1200/brief.md`), options B and C;
- Tech Lead plan 92542267;
- CAP-150, CAP-151 and CAP-152;
- ADR-0001 rows "Heavy-child test harness" (gf-arch72, with gf-arch73 rule 7 and gf-arch75) and "YAML parse work (P4)" (gf-arch50, with the P4b amendments gf-arch65, gf-arch73, gf-arch75 and gf-arch80);
- NFR-15;
- AGENTS.md "Test" and "Test integrity";
- `vitest.config.ts`, `test/build/heavy-files.test.ts`, `test/build/heavy-files-qe.test.ts`, `test/helpers/book.ts`, `test/helpers/build-dist.ts` and `test/helpers/skip-guard.ts`;
- the vitest 5.1.2 source in `node_modules/vitest/dist/chunks/index.6pLw0FLK.js`.

I read code only. No test was run, and no code was edited.

**What needs the owner before it is used.**
- **OI-1.** The AGENTS.md text in decision 3: lines 82, 93 and 96, plus one new line. The tiers change the owner-approved gate form ("No filter in the gate run", R-1 and CAP-099) and the "full suite once" rule (CAP-149, e1f2f5a1). No T1 gate runs before the owner signs this text.
- **OI-2.** A reading of CAP-123 criteria 1 and 2 (decision 1.8). It decides only whether `positions-import-heap` may use the cache.
- **E-lines.** Each edit to an existing test file, and the `vitest.config.ts` edit, is an E-line that the owner signs before merge (note 28e33095).

**What this ADR does not change.**
- NFR-15 text, including "Verified by".
- Any ADR-0001 row, including gf-arch72 rules (1) to (7), and the P4 weights and budget.
- Any test file header. "Never skipped: it runs on every CI leg, and a yaml or Node upgrade re-runs it" stays true under decisions 2.5 and 2.6.
- The one-core rulings ae6bfbfd and 9ee91abd, AGENTS.md line 83, the suite lock (ce8b5296) and the 5400 s kill bound.
- CI: `ci.yml` keeps a full `npm test` on both legs.

## Context

1. **The time.** A full one-core gate run took 2359 s at batch 47. Heavy files took 1869 s of it (log time) and light files 429 s (03b48cc1, section 0). The owner's target is 1200 s (46ae495b). With every heap child kept, a full one-core run cannot go below about 1345 s (03b48cc1, section 4). On one core, therefore, 1200 s can only hold for a run that leaves some work out. Under 61c2e70f that is the per-ticket gate. The batch gate stays the full run, once per batch (46ae495b).

2. **Repeated builds (C3 in 03b48cc1).** Several heavy files each build the same large fixture. One example is the largest canonical cash-only version (258835 rows), built in positions-diff-heap, compute-heap, run-heap, parse-work-write and parse-work-write-p4b. Others are the 201366-rate prices file and the largest masters. The positions-import-heap builders cost about 18 s and 153 s. All of these are deterministic functions of the builder code, the `dist` modules, the dependency versions, Node and the builder's parameters.

3. **The harness rules a cache must keep** (ADR-0001 gf-arch72 and gf-arch73 rule 7).
   - A heavy file is a test file whose source passes a heap cap of 1536 MiB or more.
   - The guards read every file under `test/` that is not a `*.test.ts` file. They fail if one carries a heap-cap spelling. So no helper may spawn a heap-capped child, and every heavy child is spawned from a test file that the guards can list.

4. **The calibration's real inputs.** I computed the static import closure of each of the 5 calibration files. That covers `src` imports, plus each `DIST("…")` or `dist/…` reference mapped back to its `src` file. The scratch script is `/tmp/claude-1000/s/316987055407/scratchpad/cap150-arch/closure.mjs`.

   | File | Closure (apart from the file itself) |
   |---|---|
   | `parse-work-calibration-p4b-2`, `parse-work-calibration`, `parse-work-p4b-qe` | `src/core/model/yaml.ts`, `src/core/model/escape.ts`; packages `yaml`, `vitest` |
   | `parse-work-calibration-p4b` | the above, plus `positions/version.ts` (its writer-cash builder), `book/{config,read,versions}.ts`, `model/{canonical,date,hash,num,order}.ts`, `codes.ts`, `result.ts`; package `zod` |
   | `parse-work-p4b-children` | 31 `src/core` files (most of `book/`, `model/`, `policy/schema.ts`, `prices/{file,selection}.ts`, `instruments/master.ts`, `positions/version.ts`), plus `test/helpers/book.ts` (`makeBook`) |

   **So the trigger list in 03b48cc1 and 61c2e70f (`yaml.ts`, `escape.ts`, the yaml version, `tsconfig.build.json`, Node) is complete for 3 of the 5 files, but not for p4b and p4b-children.** A change to `serializeVersion` moves p4b's writer-cash boundary (the pinned 258835 rows), and a hand list would miss it.

5. **vitest 5.1.2 facts that bear on how T1 selects files.** These come from reading the source, and were not run.
   - The CLI `--exclude` sets the root's `cliExclude` (line 9129). `exclude` is not on `PROJECT_CLI_OVERRIDES` (lines 6957 to 6983). So it most likely does not reach the `light` and `heavy` projects. `UNKNOWN - verify`.
   - A positional file filter makes the run "filtered" for the CAP-099 skip guard (`test/helpers/skip-guard.ts` header). In a filtered run, a statically skipped test no longer counts. That would weaken the guard.

6. **The full reset.** The AGENTS.md full reset (`rm -rf node_modules …`, then `npm ci`) clears anything under `node_modules/.cache`. A cache kept there is cold in every gate that follows a reset, and it is never shared between checkouts or worktrees.

## Decision

### 1. The S3 fixture cache

**1.1 What is cached.** A cache entry is the output of one *builder*: a plain ES module that runs from `dist` in a child process. It is stored as a directory tree plus the builder's JSON result. Three rules:
- **Only NFR-15 command and store fixtures are cached.** The heavy files outside the T1-gated set (decision 2.2) may use it.
- **The 5 calibration files never use the cache.** Their solve and boundary counts *are* the P4 evidence of record. Their trigger paths (decision 2.4) are also key inputs, so a cache could never be warm in a run where they matter.
- **No builder that runs in the vitest worker is cached.** It imports `src` through vite, under coverage, and `dist` is the only build this key covers.

**1.2 Where it lives, and when gates are cold.**

| Run | Cache directory | Temperature |
|---|---|---|
| Dev loop (no variable set) | `<checkout>/node_modules/.cache/capdesk-test-fixtures` | Warm across runs in one checkout. Cleared by `npm ci`. |
| CI (`npm test`) | The same default, on a fresh runner | **Cold.** Builds are shared within the run only. |
| **T1**, the per-ticket gate | `CAPDESK_FIXTURE_CACHE_DIR` set to one persistent host directory outside every checkout, on disk and not on tmpfs. On this host: `$HOME/.cache/capdesk-test-fixtures`. | **May be warm.** |
| **T2**, the batch gate | `CAPDESK_FIXTURE_CACHE_DIR=<scratch>/fixture-cache`, a directory the gate creates empty and removes after the record is written | **Must be cold.** |

- `CAPDESK_FIXTURE_CACHE=off` turns the cache off: every builder runs and nothing is read or stored. It is for measurement and debugging. No gate form uses it.
- **Why T1 may be warm.** T1 is not the batch's full proof; T2 is. The one failure a cache adds is an incomplete key, which would test stale bytes. Under this table that failure can reach only a T1 result. Every batch's T2, and CI on every push, rebuild every fixture from source before anything reaches `main`.
- **Why T2 must be cold.** It is the batch's one full proof (46ae495b). A fresh, empty directory makes "cold" a fact the record can show. It does not depend on someone having run the full reset.
- **Sharing within a run.** Even a cold run shares a build between files: the first file to need a fixture builds it, and later files copy it. This is not weaker than building twice. `dist` is built once by globalSetup before any test, so every reader in the run sees the same key inputs.
- **If the cache cannot be written** (for example a sandbox refusal), the helper logs `store-failed` and goes on uncached. A cache error never fails a test. Only the leak and contract errors in 1.4 do.

**1.3 The key.** The key is the SHA-256 of a canonical JSON object (sorted keys) with exactly these inputs. The helper exports their names as `KEY_INPUTS`.

| Input | What it is | Why it is complete |
|---|---|---|
| `format` | A constant, `1`, bumped on any change to the entry layout | Invalidates every entry at once |
| `builder` | The SHA-256 of each file in the builder's closure: the builder module and every sibling module it imports, by path relative to the repository | The helper computes the closure and fails closed on any other import (1.4) |
| `dist` | The SHA-256 over every file under `dist/` (sorted relative path plus content hash) | `dist` is what the builder runs. Its bytes already reflect `src`, `tsconfig.json`, `tsconfig.build.json` and the TypeScript version, so none of those needs listing. It is hashed whole, not per import closure (see Alternatives). Stale `dist` files from deleted sources only cause extra misses. |
| `lock` | The SHA-256 of `package-lock.json` | Covers `yaml`, `zod` and every transitive version |
| `runtime` | The installed `version` of each `dependencies` package, from `node_modules/<name>/package.json` | Catches a `node_modules` that does not match the lockfile |
| `node` | `process.version`, `process.platform` and `process.arch` | The builder is spawned with `process.execPath`, the worker's own Node |
| `git` | The output of `git --version`, memoised per process | A builder that commits writes `.git` bytes that depend on the git version |
| `env` | The worker's values of `TZ`, `LANG`, `LC_ALL` and every `GIT_*` variable (absent is `null`) | The vitest `ENV` git pins reach the builder child. Builders must not read any other variable (1.4). |
| `params` | Canonical JSON of every builder input except the output directory | Fixture parameters, such as `headMax`, `rates`, `date` and row counts. The helper refuses a value that is not plain JSON (a function, `undefined`, `NaN` or an infinite number). |

The output directory's path is not a key input. Entries must not depend on it (1.4, leak check).

**1.4 Contracts and safety rules.**

*Builder contract.*
- A builder lives at `test/helpers/heavy-builders/<name>.mjs`.
- It takes one JSON argument, `{ out, ...params }`.
- It writes only under `out`, which starts empty, and prints one JSON result on stdout. Timing and logs go to stderr.
- It uses only static imports, from `node:*`, from `../../../dist/**` and from sibling `./*.mjs` modules. The helper parses the imports and throws on any other specifier, and on any `import(`.
- It reads no clock, randomness or environment. The guard (1.7) rejects these in builder sources: `Date.now`, a `new Date()` with no argument, `Math.random`, `randomUUID`, `randomBytes`, `performance.now` and `process.env`.

*Atomic write.*
- On a miss, the builder writes into the caller's empty destination.
- The helper then copies that tree into `<cache>/tmp/<key>.<pid>.<random>/`. The manifest is written last. It holds the key, the key inputs, the result, and each file's relative path, mode, size and SHA-256.
- The helper then renames the directory to `<cache>/entries/<key>`. If the target already exists, a concurrent builder won the race; the helper discards its own copy and keeps the existing entry.
- There is no build lock. A concurrent duplicate build is allowed.

*Restore.*
- On a hit, the helper copies the entry into the caller's empty destination. A reflink (`COPYFILE_FICLONE`) is allowed, and a hardlink or a symlink never is.
- The helper then hashes every restored file against the manifest.
- **It never hands out a path inside the cache.**

*Corrupt-entry fallback.* Any of these is a miss:
- the manifest is missing, unparseable, of another format, or carries a key that differs from the directory name;
- a file is missing, extra, or has a wrong size or hash;
- any copy error.

The helper then moves the entry into `<cache>/trash/` (a rename), empties the destination, builds, and stores a new entry. The log line names the fixture and `corrupt`.

*Leak check, at store time.*
- The helper refuses to store, and **throws**, which fails the test, when the destination's absolute path or its realpath appears in the result JSON or in any stored file. Files under `.git/objects/` and `.git/index` are not scanned.
- Only regular files and directories may be stored. A symlink, FIFO or socket refuses the store and throws.
- These are builder bugs, because a hit would then hand out bytes that point at another run's directory.

*Size bounds and cleanup.*
- An entry over 1 GiB is used once and not stored.
- The total cap is 2 GiB by default (`CAPDESK_FIXTURE_CACHE_MAX_MIB`). After each store, the helper evicts entries least recently used first, by the mtime of each entry's `last-used` file (touched on a hit), until the total is at most 75% of the cap. Eviction is a rename into `trash/`, then removal.
- At first use in each process, the helper removes `tmp/*` older than 1 hour (runs killed at the 5400 s bound leave these) and empties `trash/`.

*Logging.* Each call logs one line, `fixture-cache <builder> <hit|miss|corrupt|store-failed|off> <first 12 hex digits of the key>`, so the gate record can count hits and misses.

**1.5 The helper and its limits** (ADR-0001 gf-arch73 rule 7).
- The helper is `test/helpers/fixture-cache.ts`. It carries no heap-cap spelling, and the existing guard (`heavy-files-qe.test.ts`, helper line) already enforces that.
- **It never spawns Node.** Its source holds no `process.execPath`. Its only child process is `git --version`.
- It returns the builder's argv to the test file, which spawns it. So the heap cap stays in the heavy test file, and the gf-arch72 list and guards are unchanged. The API shape is binding; the names are the Tech Lead's:

  ```ts
  cachedFixture(
    spec: { builder: string /* "test/helpers/heavy-builders/<name>.mjs" */; params: Json },
    dest: string, // an empty directory, from tempDir()
    build: (argv: readonly string[]) => string, // the test file runs process.execPath with its own heap flag, then argv; returns stdout
  ): { result: unknown; hit: boolean }
  ```
- Builder modules (`test/helpers/heavy-builders/*.mjs`) carry no heap-cap spelling either, and the same guard reads them.
- Only files that are on `HEAVY_TEST_FILES` and not on `T1_GATED_FILES` may import the helper, apart from its own guard test.

**1.6 Which fixtures.** The Tech Lead picks the builder modules. The candidates are these (03b48cc1, C3); a builder is shared only where bytes are equal, `UNKNOWN - verify` per pair:

| Fixture | Consumers |
|---|---|
| The largest canonical cash-only version | positions-diff-heap (v1), compute-heap, run-heap, parse-work-write, parse-work-write-p4b |
| The 201366-rate prices file | prices-heap case 1, compute-heap, run-heap |
| The JSON-flow master and the 6 MiB policy | compute-heap, and policy-heap if equal |
| The largest minimal master (205676 entries) | instruments-heap, positions-import-heap |
| The criterion 1 and criterion 2 books | positions-import-heap (subject to OI-2). A builder that makes a whole book starts from the empty `out` and calls `initBook` from `dist` with a fixed pid and host, not `makeBook`, whose ledger carries `process.pid`. |

**1.7 Proof that the cache cannot hide a change.** These are layered:
1. **Key guard, light** (`test/build/fixture-cache.test.ts`).
   - It pins `KEY_INPUTS` to the table in 1.3, so removing an input fails it.
   - For **each** input it changes one value on a scratch root and checks that the next call misses and calls `build`. The scratch root is a fake `dist`, lockfile, `node_modules/<dep>/package.json` and builder module, plus injected host facts. The inputs it changes are:
     - a byte of the builder, and a byte of a sibling module it imports;
     - a byte of one `dist` file, and a `dist` file added;
     - a lockfile byte, and an installed dependency version;
     - `node`, platform, arch, git and an env value;
     - a param value, and `format`.
   - A mutator table keyed by `KEY_INPUTS` must have an entry for every input, so adding an input without a case fails.
   - With equal inputs it checks a hit (`build` not called), with restored bytes and result equal to the first build.
2. **Fallback guard, same file.** Each of these rebuilds and passes: a truncated file, one flipped byte, a deleted manifest, a garbage manifest, an extra file, and a leftover `tmp/` directory. Two more checks:
   - a leak of the destination path into a file or the result throws;
   - a symlink in the output throws.
3. **Contract guard, same file, real tree.**
   - Every module under `test/helpers/heavy-builders/` passes the import rule and the determinism grep.
   - `fixture-cache.ts` holds no `process.execPath`.
   - Every importer of `fixture-cache.ts` is on `HEAVY_TEST_FILES` and not on `T1_GATED_FILES`.
4. **Determinism at landing.** In the ticket that moves a file onto the cache, two cold runs of that file, each in its own fresh cache directory, give manifests that are equal for every file outside `.git/`, and equal results. A warm run then gives the same test counts and the same logged fixture lines (n, bytes, counts) as the cold run.
5. **The backstop.** T2 and CI are cold (1.2).

**1.8 OI-2, positions-import-heap.**
- CAP-123 criteria 1 and 2 say the head is "built at test time through `storeScopedVersion`".
- On a cold run (T2 and CI) that is literally true. On a warm T1, the test restores bytes that the same builder built through `storeScopedVersion` in an earlier run, under an equal key.
- My reading is that the criterion still holds: the head went through the writer, at test time, by the test's own code. The text is owner-approved, though, so the owner confirms the reading.
- If the owner reads it strictly, positions-import-heap does not use the cache. T1 then loses its largest warm saving (about 165 s; 03b48cc1, file 3).

### 2. The tiers

**2.1 Tiers.**
- **T0, the dev loop:** unchanged and not a gate. It is CAP-149's business.
- **T1, the per-ticket gate:** every light file, every heavy file that is not T1-gated, and each T1-gated file whose trigger fires (2.4). It runs in the gate form with coverage, the skip guard and N = 0.
- **T2, the batch gate:** the full suite, once per integration batch (46ae495b), with a cold cache. It is today's gate form, unchanged apart from the cache directory.
- **CI:** unchanged. A full `npm test` on both legs.

**2.2 Classification.**
- `vitest.config.ts` exports `T1_GATED_FILES`, the 5 calibration files:
  - `test/core/model/parse-work-calibration-p4b-2.test.ts`
  - `test/core/model/parse-work-calibration-p4b.test.ts`
  - `test/core/model/parse-work-calibration.test.ts`
  - `test/core/model/parse-work-p4b-children.test.ts`
  - `test/core/model/parse-work-p4b-qe.test.ts`
- **Every other file is always in T1,** including every heavy file not on the list. That covers a heavy file added later: it is in T1 unless an amendment of this ADR adds it to the list, and the guard pins the list.
- No light file may be gated.

**2.3 How T1 leaves files out: config-level exclusion, not a CLI filter.**
- `vitest.config.ts` reads `CAPDESK_T1_EXCLUDE`, a comma-separated list, through one exported pure function, `t1Exclude(value)`, and sets the heavy project's `exclude` to the result. Unset or empty means `[]`, which is today's behaviour, and is what `npm test` and CI get.
- The function **throws**, so the run stops before any test, when:
  - a name is not on `T1_GATED_FILES`;
  - a name appears twice;
  - the value is non-empty while `GITHUB_ACTIONS=true`, so CI always runs the full set.
- When the list is non-empty, the config writes one stderr line naming the left-out files.
- Why this mechanism:
  - The skip guard sees an unfiltered run, so every skip still counts (Context 5).
  - It leaves files out, so anything not named runs, which is "default in" by construction.
  - It does not depend on whether `--exclude` reaches projects.
- The gf-arch72 guard (`heavy-files.test.ts`) passes unedited, because it checks the heavy project's `include`, `env`, order and `maxWorkers`, and `include` is unchanged.

**2.4 The selector.** It is `scripts/gate-tier.mjs`, committed, plain Node with no dependencies.
- **Input.** `node scripts/gate-tier.mjs --base <ref>` (the ticket's target branch, local `main`). The script reads `git diff --no-renames --name-only <base>...HEAD`, so a deletion or rename lists both paths, and `git status --porcelain --untracked-files=no`. Its output depends only on the commits (the merge base and HEAD) and the tree at HEAD.
- **Output.**
  - stdout gets one JSON object: `{ base, mergeBase, head, run: [...], exclude: [...], reasons: { <gated file>: [<matched paths>] | "<fail-closed reason>" } }`.
  - `--exclude-list` prints only the comma-joined `exclude`, for `CAPDESK_T1_EXCLUDE`.
  - It exits 0 when it decided, and non-zero only on a usage error.
- **The trigger set of a gated file** is the union of:
  1. the file itself;
  2. its static import closure at HEAD over `src/**` and `test/**`. That covers `import … from`, `export … from` and `import("<literal>")`; a `DIST("<literal>")` argument or a `dist/<path>.js` literal maps to `src/<path>.ts`. Today's closures are in Context 4;
  3. fixed paths: `package.json` (which holds `engines.node` and the dependency ranges), `package-lock.json` (yaml, vitest and typescript versions), `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `test/helpers/build-dist.ts`, `scripts/gate-tier.mjs` and `test/build/gate-tier.test.ts`.

  A gated file is excluded only when no changed path is in its trigger set. Each file joins on its own triggers: a change to `src/core/positions/version.ts` brings in p4b and p4b-children, not p4b-2.
- **Why the HEAD closure is enough.** If a change moves a file out of a closure, then some import link on the old path changed. The first changed link is a file that is still reachable at HEAD and is in the diff, so the trigger fires.
- **Fail closed. Exclude nothing (all 5 run) and record the reason when:**
  - the base does not resolve, or a git command fails;
  - tracked files are dirty;
  - an `import(` argument is in no recognised form. The recognised forms are a string literal, `${JSON.stringify(DIST("<literal>"))}`, and `${JSON.stringify(<name>)}` where `<name>` is a `const` bound to a `dist/…js` literal in the same file;
  - a `DIST` or `dist/` reference maps to no existing `src` file;
  - a relative import does not resolve.
- **Node with no diff.** A host Node upgrade changes no file. Rule: when `node -v` differs from the Node named in the last T2 record, the next gate runs as T2. That T2, and CI on its `26.x` latest, carry the ADR-0001 gf-arch50 "a yaml or Node upgrade must re-run the P4 calibration" rule. A yaml upgrade always changes `package-lock.json`, so it always fires.

**2.5 The tier guard test** (`test/build/gate-tier.test.ts`, light). It covers:
1. `T1_GATED_FILES` is a subset of `HEAVY_TEST_FILES`, and equals the 5 names pinned in the test. So every heavy file is classified: gated by name, or always.
2. `t1Exclude`:
   - `""` and unset give `[]`;
   - a non-gated name throws, and so does a duplicate;
   - any non-empty value under `GITHUB_ACTIONS=true` throws.
3. The selector's pure core, `select(changedPaths, closures)`, never excludes a file that is not on `T1_GATED_FILES`. This is a fast-check property over random path sets that include new, unlisted heavy-like paths. It also excludes a gated file only when no changed path is in that file's trigger set.
4. The closure scan of the real tree:
   - each gated file's closure contains at least the pinned minimum: yaml.ts and escape.ts for all 5, plus positions/version.ts for p4b and p4b-children, plus `test/helpers/book.ts` for p4b-children;
   - on synthetic sources each fail-closed form gives "exclude nothing".
5. Each fixed trigger path alone empties `exclude`. A diff of only `docs/**` and `memory-bank/**` excludes all 5.

**2.6 Gate record changes.** Both tiers record the tier (`T1` or `T2`) and `node -v`. Lines 94 and 95 (N and the registry check) are unchanged.

*T1 also records:*
- the base ref, the merge base and the head SHA;
- the selector's JSON, verbatim;
- `CAPDESK_T1_EXCLUDE` as passed;
- the files run (from `vitest.json`), with a check that every `HEAVY_TEST_FILES` entry not excluded is among them;
- the cache directory and the counts of `hit`, `miss`, `corrupt` and `store-failed` from the log.

*T2 also records:*
- that the cache directory was empty before the run (`ls -A` is empty);
- the same cache counts, where a hit can only be a share within the run;
- the file count, equal to the `test/**/*.test.ts` count outside `test/fixtures/`.

Everything else in today's record stays: the wall time, file and test counts, per-file times, N, the registry exit and the Lines figure.

### 3. Proposed AGENTS.md text (OI-1, for the owner to sign; this ADR does not edit AGENTS.md)

Line 82, the last two sentences:
- now: "The local gate does not run it: the gate test run below is the gate's one full-suite run, with the same threshold and skip guard (CAP-149)."
- proposed:

> The local gate does not run it: the T2 gate run below is each integration batch's one full-suite run, and the T1 gate run is each ticket's gate, both with the same threshold and skip guard (CAP-149, ADR-0035).

Line 93, replaced by these two lines:

> - Gate test run, T2: the batch gate (CAP-099 form, owner-approved R-1; kill bound 5400 s and one worker, owner ruling 2026-12-09, note ae6bfbfd, replacing the 1500 s of note 2c547605; `<scratch>` is an absolute directory outside the repo; owner ruling <date>, note <id>, ADR-0035): first `mkdir <scratch>/fixture-cache` (new and empty), then `CAPDESK_FIXTURE_CACHE_DIR=<scratch>/fixture-cache timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` (`gtimeout` on macOS). No filter in the T2 run: no `-t`, file, `file:line`, `--project`, `--config`, `--exclude` or `CAPDESK_T1_EXCLUDE`. A CLI `--reporter` replaces the config reporters, so `--reporter=default` alone drops the guard; name it as above. Each integration batch runs T2 once, at the batch tip, before it merges to `main`. When `node -v` differs from the Node named in the last T2 record, the next gate is a T2.
> - Gate test run, T1: the per-ticket gate (ADR-0035): on the ticket branch with a clean tree, `X=$(node scripts/gate-tier.mjs --base main --exclude-list)`, keep the selector's JSON (`node scripts/gate-tier.mjs --base main > <scratch>/tier.json`), then `CAPDESK_T1_EXCLUDE="$X" CAPDESK_FIXTURE_CACHE_DIR="$HOME/.cache/capdesk-test-fixtures" timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run …`, with the same flags as T2. The only filter allowed is `CAPDESK_T1_EXCLUDE` as the selector printed it: it can name only the calibration files on `T1_GATED_FILES`, and only when the ticket's diff does not touch their inputs. No `-t`, file, `file:line`, `--project`, `--config` or `--exclude`. Every light file and every other heavy file runs.

Line 96, replaced by:

> - A gate passes only when the vitest run exits 0, N is 0 with no guard line and the registry check exits 0. Each gate runs vitest once and does not also run `npm test` (CAP-149, owner sign-off note e1f2f5a1); CI's unit step runs the full `npm test` on both legs after the owner pushes. The gate record names the tier, `node -v`, the vitest wall time, the file and test counts and the per-file times from `<scratch>/vitest.json`, N, the registry check's exit, the Lines figure of the coverage `All files` row in the run's log, and the `fixture-cache` hit, miss, corrupt and store-failed counts from the log. A T1 record also names the base, merge base and head, `<scratch>/tier.json`, the `CAPDESK_T1_EXCLUDE` value, and that every heavy file not excluded ran. A T2 record also names that the cache directory was empty before the run. On a tree cut before CAP-099 (no `test/helpers/skip-guard.ts`), drop that one `--reporter` flag. On a tree without `scripts/gate-tier.mjs`, every gate is a T2. Security ran the CAP-099 form as probe R4 on `171d76b` (CAP-099 note fe3a2acf); the Orchestrator ran it at local `main` `898d3c3` (integration batch 27): 6402/6402, N = 0, registry clean, and `npm test` alone 6402/6402 under the two-run gate before CAP-149.

**A new line after line 85** ("Test (single file)"):

> - Heavy-test fixture cache (ADR-0035): heavy files reuse built fixtures from `node_modules/.cache/capdesk-test-fixtures`, or from `CAPDESK_FIXTURE_CACHE_DIR` when set. `CAPDESK_FIXTURE_CACHE=off` builds every fixture. A cache error never fails a test; it builds instead.

Lines 83 and 84 (one core, the suite lock) are unchanged. A T1 run holds the suite lock, because it runs heavy files.

### 4. Work breakdown (for BA/PM, subtask `cap150-cut`)

Sizes and levels are suggestions. The Tech Lead scores them per plan.

| # | Piece | Files | Size | Level | E-lines | Depends on |
|---|---|---|---|---|---|---|
| **P1** | Tier selector, config switch and guard | new `scripts/gate-tier.mjs`; new `test/build/gate-tier.test.ts` (plus a script test if coverage of `scripts/**` needs it); `vitest.config.ts` (`T1_GATED_FILES`, `t1Exclude`, heavy `exclude`) | M | mid | 1: `vitest.config.ts` | none. It can start now. OI-1 must be signed before the first T1 gate, not before the merge. |
| **P2** | Fixture-cache helper and guard (no consumers yet) | new `test/helpers/fixture-cache.ts`; new `test/build/fixture-cache.test.ts` | M | senior. Safety-critical: key completeness, atomic store, fallback. The Architect checks the key table at review. | 0 | none |
| **P3** | Cash, prices, master and policy builders; move the compute family onto the cache | new `test/helpers/heavy-builders/{cash-version,prices-w1,master-jsonflow,policy-max}.mjs` (names are the Tech Lead's); edit `compute-heap`, `run-heap`, `positions-diff-heap`, `prices-heap` | M to L | mid | 4, one per edited file | P2. CAP-152 first: it edits positions-diff-heap and prices-heap. |
| **P4** | Move the parse-work writers and the instruments master onto the cache | edit `parse-work-write`, `parse-work-write-p4b`, `instruments-heap`; new `master-min.mjs` | M | mid | 3 | P2 and P3 (the cash builder). CAP-152 first (instruments-heap). Each share is checked for byte equality; where bytes differ, there is no share and no edit. |
| **P5** | positions-import-heap books onto the cache | new builder modules for the criterion 1 and criterion 2 books (fixed pid and host, `initBook` from `dist`); edit `positions-import-heap` | M | mid, with a senior reviewer | 1 | P2, **OI-2**, and CAP-152 first (its S1 edit to this file) |
| **P6** | Gate procedure (no engineer ticket) | the Orchestrator's gate scripts get the T1 and T2 forms and record fields; the scribe applies the AGENTS.md text after OI-1 | S | Orchestrator | none | P1, OI-1 |

- **Every edit to an existing test file is one E-line**, signed by the owner before merge. Each E-line names the file, the lines, the text before and after, and the guarded meaning it keeps. These must hold:
  - the same test count;
  - the same expects and pins;
  - the same heap caps and timers;
  - the same NFR-15 child run on the same bytes.
- New files are not E-lines.
- **Each piece P3 to P5 carries:**
  - a per-file measurement of its files, cold and warm, alone on one core under the suite lock, before and after;
  - the determinism check in 1.7 item 4;
  - a CAP-150 criterion 5 mutant per guarded family (QE).
- P1 carries the first T1 run, recorded against 1200 s, with the trigger state named.

**Estimates (`UNKNOWN - verify` until measured).** These build on 03b48cc1 and 3cc07287 log times. After CAP-151 and CAP-152:

| Run | Estimate |
|---|---|
| T1 cold | about 1255 s minus cold sharing (about 30 to 50 s), so about 1205 to 1225 s |
| T1 warm, if OI-2 is yes | about 1000 to 1060 s |
| T1 when p4b-2, p4b, p4b-qe and parse-work-calibration trigger | about 590 s more |
| T2 cold | about 1770 to 1790 s |

So **a cold T1 is about level with the 1200 s target**, and a warm T1 meets it. This is the reason T1 may be warm (1.2).

## Alternatives

- **A cache only under `node_modules`, so every gate is cold.** This is the safest. But `npm ci` clears it, and it is never shared between checkouts. The T1 gate is then cold every time, at about 1205 to 1225 s, which is level with the target or over it. It stays the dev-loop default.
- **A warm T2.** Rejected. It would leave the batch with no run that builds every fixture from source.
- **Key on `src`, `tsconfig.json`, `tsconfig.build.json` and the TypeScript version instead of the `dist` bytes.** Rejected. It means more inputs to list, it can miss an emit-affecting input, and `dist` is what the builder actually runs.
- **Key on each builder's own `dist` import closure.** This would give more hits after a `src` change outside the closure. It is rejected for now: the builders' closures cover most of `core` anyway, and an incomplete closure is exactly the failure that would hide a change. It can be revisited with measured hit rates.
- **Cache the calibration solve (n and its counts).** Rejected. These are the evidence of record, and their trigger set is part of the key, so they would always miss when they run.
- **A verify mode (rebuild on a hit and compare).** Not needed: the two-cold-run determinism check at landing, plus cold T2 and CI, cover the same failure.
- **Hardlinks or symlinks into the cache.** Rejected, because a test that writes to its book would corrupt the entry.
- **A per-key build lock.** Rejected as complexity. A concurrent duplicate build is correct, and is only slower.
- **Positional file filters for T1** (listing every file to run). Rejected. It makes the run "filtered" for the skip guard, which then stops counting static skips, and it leaves out anything not listed.
- **CLI `--exclude`.** Rejected. From the source, it most likely does not reach projects (Context 5, `UNKNOWN - verify`), and it is a CLI filter the gate form forbids.
- **A hand-written trigger list** (`yaml.ts`, `escape.ts`, the yaml version, `tsconfig.build.json`, Node). Rejected, because it is incomplete for p4b and p4b-children (Context 4), and it goes stale when an import is added.
- **Gating all 5 calibration files on one shared trigger set.** Rejected, because the union is 31 `src` files, so almost every core ticket would trigger all 5. Per-file triggers keep p4b-2, p4b-qe and parse-work-calibration on yaml.ts and escape.ts alone.
- **T1′, which maps the command heavy files to changed command paths.** Rejected, as in 03b48cc1: a change anywhere in core can move a command's peak.
- **Calibration off every local run, CI only** (brief option D). The owner did not choose it.

## Consequences

**Gains.**
- About 1200 s per-ticket gates on one core, with a warm cache meeting the target (estimates).
- The batch full proof stays at one run per batch.
- NFR-15 command and store evidence runs in every gate.
- The P4 calibration runs in every T2, in every CI run, and in every T1 whose diff reaches its inputs.

**Loss, stated plainly.** A ticket whose diff does not reach a calibration file's inputs is not calibration-checked at its own gate. The first local check is that batch's T2, and CI checks it after the push. By the closure argument in 2.4 such a ticket cannot change the calibration's outcome, apart from a host Node change, which the "next gate is T2" rule covers. A wrong closure scan would make that argument false. The fail-closed rules and the guard's pinned minimum closures bound this risk, and T2 catches it within the batch.

**Exposure.** A warm T1 can test stale fixture bytes only if the key is incomplete. Then T2 and CI, both cold, catch it before `main`. The key guard (1.7) makes an incomplete key a visible change to a pinned list.

**Unchanged.** NFR-15, ADR-0001 (gf-arch72 rules (1) to (7), and gf-arch50 with P4b), the test headers, the one-core rulings, the suite lock and CI.

**Costs.**
- New light guard tests, of a few seconds (`UNKNOWN - verify`).
- Up to 2 GiB of disk per cache directory.
- A new env read in `vitest.config.ts`. It is visible through its stderr line, and it throws under CI.

**Ordering.** The `groupOrder` gap is out of scope here: under `--maxWorkers=1` the light project runs after heavy (3cc07287, fact 3). It affects how soon a developer sees a light failure, not gate correctness. It is left on CAP-150 for its own decision.

**Interactions.**
- CAP-152 edits positions-diff-heap, prices-heap, instruments-heap and positions-import-heap, so it lands before P3 to P5.
- CAP-117 (P4c) changes yaml.ts, which triggers every gated file.
- CAP-142 adds a heavy file, which is always in T1 by default.
- CAP-085: as BA/PM noted, it does not edit positions-diff-heap.

**NFR owners.** NFR-15 keeps its owner. This ADR adds no NFR. Gate integrity (lines ≥ 80%, N = 0) applies to T1 and T2 alike.

## Rollback

- **Tiers.** Stop running T1: every gate runs the T2 form, and the AGENTS.md text goes back to today's lines 82, 93 and 96. With `CAPDESK_T1_EXCLUDE` unset, `vitest.config.ts` behaves exactly as today. The selector and its guard can stay or be reverted; nothing else reads them.
- **Cache.** Set `CAPDESK_FIXTURE_CACHE=off` for an immediate stop, with no code change. A full rollback reverts the consumer edits (P3 to P5) per file. The builder modules work without the cache, so a partial rollback can keep them. Removing the cache directories leaves nothing behind.
- **Cost.** No product code, stored book byte or owner-approved NFR or ADR text changes, so rollback is a test-infrastructure revert only.
