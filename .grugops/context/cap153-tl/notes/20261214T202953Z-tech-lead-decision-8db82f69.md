---
id: 20261214T202953Z-tech-lead-decision-8db82f69
kind: decision
by: tech-lead
at: 2026-12-14T20:29:53.132Z
verified_by: 
confidence: medium
refs:
  - CAP-153
  - CAP-150
  - ADR-0035
  - ADR-0001
  - NFR-15
  - CAP-154
  - CAP-151
  - CAP-155
  - CAP-156
  - CAP-157
  - c75ee075
  - e36d8eaa
  - 8a38e6e2
supersedes: 
seal: sha256:70fe95e41c732c4bcfa91bde1b5a4fdcf4d2a7b4d1457efa7ad0946f3193b013
---

Tech Lead, subtask cap153-tl, 2026-12-14. CAP-153 plan = ADR-0035 piece P2 only: the helper `test/helpers/fixture-cache.ts` and its light guard `test/build/fixture-cache.test.ts`, with no consumers. Built on ADR-0035 (Accepted 2026-12-14 under delegation, note 8a38e6e2), Architect note c75ee075 and BA/PM note e36d8eaa. I read code only. I ran no test, no heavy file and no full suite.

## Verdict
- **Score 8 (F1 0, F2 1, F3 2, F4 1, F5 2, F6 2). Level: senior. Adapter: `grugops-software-engineer-senior`.** Size M confirmed; one PR; no split. Rubric rules fired: 3 (plain sum), 6 (8-12 gives senior), 7 (F3 = 2 gives at least mid).
- The level sits on the band edge. With F5 = 1 the sum would be 7 (mid). F5 is 2 for a stated fact, below. The ADR's suggestion (senior) agrees.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 0 | 2 files, both new: `test/helpers/fixture-cache.ts`, `test/build/fixture-cache.test.ts`. No config, no fixture file in git, no existing test edited. |
| F2 spec | 1 | Files, API, seams and every Given/When/Then are named below. Three points stay open to a light probe: PR-1 (the `node:fs` pass-through mock that proves "manifest last"), PR-2 (which stream carries the log line into the gate log), PR-3 (the socket case on the macOS leg). The design itself is the ADR's; nothing needs the Architect. |
| F3 risk | 2 | Tags: test integrity (an incomplete key or a shared restore lets a warm T1 pass on stale bytes), concurrency (two processes store the same key; rename race), data writes (a persistent host directory shared by every checkout). |
| F4 novelty | 1 | No cache exists in the repo, but every part has a precedent: atomic temp-then-rename in `src/core/book/writer.ts:203`; sha256 tree snapshot in `test/helpers/book.ts:78`; `mkfifo` and `socketAt` in `test/helpers/doctor.ts:163-172`; import-specifier scanning in `test/build/src-layout*.test.ts`; heap-cap spellings built from parts in `test/build/heavy-files-qe.test.ts`. New mix of known patterns. |
| F5 tests | 2 | One layer (one light file), but it needs new fixtures: a scratch root built at run time (fake `dist/` tree, `package.json`, `package-lock.json`, `node_modules/<dep>/package.json`, builder plus a sibling module, injected host facts), plus symlink, FIFO, socket, realpath-alias and unwritable-directory fixtures, and a `node:fs` write trace. CAP-154's guard (scored 1) used synthetic source strings only. |
| F6 blast | 2 | 0 callers today (`grep -rn fixture-cache test` finds none). It sets a shared contract and schema: the API and builder contract that CAP-155 to CAP-157 adopt in about 9 heavy files, and the on-disk entry layout (format 1) that every checkout reads from the one shared T1 directory `$HOME/.cache/capdesk-test-fixtures`. |

## Base and branch
- Base: local `main` = **72aaea62**. Branch `grugops/ticket-to-pr-CAP-153` from main. Suggested worktree: `/tmp/capdesk-cap153`.
- If an integration batch lands on `main` before the branch is cut, cut from the new main; if after, rebase before review. Never use `git stash`.

## Overlap check (done on 72aaea62)
- **CAP-154** (In Development, branch at 72aaea62, no commits yet). Plan 41d78475: `vitest.config.ts` (E-1), new `scripts/gate-tier.mjs`, new `test/build/gate-tier.test.ts`. **No common file.** Either may merge first. Interaction: criterion 8 reads `T1_GATED_FILES`, which CAP-154 adds. How the guard reads it in either order is under task T6, G3. CAP-154's selector scans import closures of the 5 gated files; the helper never enters one, because criterion 8 forbids a gated importer.
- **CAP-151** (branch d32c3710): edits 4 calibration test files only. **No common file**, no interaction.
- **CAP-149** (branch 9b64e42a, unmerged): `package.json` and new `test/build/test-subset-scripts.test.ts`. No common file.
- Every other unmerged ticket, QE and batch branch: none touches `test/helpers/`, `test/build/`, `vitest.config.ts`, `tsconfig.json`, `eslint.config.js` or `package.json` (scan of `git diff --name-only main...<branch>`).

## E-lines: 0
I read every existing guard that lists or scans `test/helpers/` or `test/build/`. None pins a listing that a new file breaks, so **no existing test is edited and there are 0 E-lines**.
- `test/build/heavy-files-qe.test.ts`, "no file under test/ other than a *.test.ts file carries a heap cap": it lists every non-test file under `test/` at run time and pins only `toContain("test/helpers/build-dist.ts")`. The new helper passes **only if it holds no heap-cap spelling with `=`** in any form its regex reads (dash, underscore, `--max-heap-size`, a template placeholder, or a string that ends at `=` and is concatenated).
- `test/build/heavy-files-qe.test.ts` and `test/build/heavy-files.test.ts`, "every test file with a cap of 1536 MiB or more is on the list": the new guard is a `*.test.ts`. It must hold no such spelling either, or it becomes "heavy" and fails the list pin. Every heap-cap needle in the guard is built from parts with no `=` (the heavy-files-qe precedent).
- `test/build/orphan-tests.test.ts`: the helper must not import `it`, `test`, `describe`, `suite` or `bench`, or a namespace or default import of `vitest`.
- `test/build/no-skip.test.ts` scans every script under `test/`: neither file holds a skip, only or todo form, comments included.
- `test/build/invisible-chars.test.ts`: plain ASCII.
- `test/build/root-guard.test.ts` pins the `globalSetup` list: unchanged.
- Coverage covers `src/**/*.ts` and `scripts/**/*.mjs` only, so the helper does not move the Lines figure.
- If the engineer finds an edit to any existing file is needed, it is an E-line the owner signs by name before merge (28e33095). Stop and report; do not make it.

## The no-heap-flag rule (ADR-0001 gf-arch73 rule 7; ADR-0035 §1.5)
- The helper **never spawns Node**. It holds no `process.execPath` and no heap-cap spelling.
- Its **only child process is `execFileSync("git", ["--version"], { encoding: "utf8" })`**, memoised in a module variable.
- It returns the builder's argv, `[<absolute builder path>, JSON.stringify({ out: dest, ...params })]`, to the caller's `build` callback. The heavy test file spawns `process.execPath` with its own heap flag, then argv. The heap cap stays in a `*.test.ts` the guards list.
- The guard never spawns Node either. Its `build` callback is an in-process fake that follows the builder contract: it parses `argv[1]`, writes files under `out`, and returns one JSON string. The builder module in the scratch root is bytes to hash, never run. The only child the guard spawns is `mkfifo` (the `test/helpers/doctor.ts` precedent).

## Interface for P3 to P5 (binding shape per ADR §1.5; the names are mine)
```ts
export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export const KEY_INPUTS = ["format","builder","dist","lock","runtime","node","git","env","params"] as const;
export interface FixtureSpec { builder: string; params: { [k: string]: Json } } // builder: "test/helpers/heavy-builders/<name>.mjs"
export function cachedFixture(
  spec: FixtureSpec,
  dest: string,                                  // an empty directory, from tempDir()
  build: (argv: readonly string[]) => string,    // runs process.execPath + own heap flag + argv; returns stdout
): { result: unknown; hit: boolean };
```
- A consumer (CAP-155 to CAP-157) writes, in the heavy test file:
  `const dest = tempDir(); const { result } = cachedFixture({ builder: "test/helpers/heavy-builders/cash-version.mjs", params: { rows: 258835 } }, dest, (argv) => execFileSync(process.execPath, [<the file's own heap flag>, ...argv], { encoding: "utf8", maxBuffer: <n>, timeout: <n> }));`
- Consumer rules: narrow `result` itself; **never branch test logic or assertions on `hit`** (cold and warm runs must give the same test counts and expects, §1.7 item 4); write nothing in the bytes or result that depends on `dest`'s path; keep every heap cap and timer in the test file.
- **Test seam, for the guard only:** `export function cachedFixtureWith(opts: CacheOptions, spec, dest, build)`. `cachedFixture` is `cachedFixtureWith(optionsFromEnv(process.env, ROOT), ...)`. `CacheOptions` = `{ root; cacheDir; off; capBytes; entryMaxBytes; facts: { format; node: { version; platform; arch }; git; env }; log: (line: string) => void }`. `ROOT` is the repository root from `import.meta.url`. Consumers never call `cachedFixtureWith`; criterion 8's importer rule plus review enforce that.
- `export function optionsFromEnv(env, root): CacheOptions`, pure apart from the memoised `git --version`:
  - `cacheDir` = `CAPDESK_FIXTURE_CACHE_DIR`, or `<root>/node_modules/.cache/capdesk-test-fixtures` when unset or empty;
  - `off` = `CAPDESK_FIXTURE_CACHE === "off"` exactly; any other value is ignored;
  - `capBytes` = `CAPDESK_FIXTURE_CACHE_MAX_MIB` × 1048576, default 2048 MiB. A value that is not a positive integer throws (operator error, loud);
  - `entryMaxBytes` = 1 GiB, fixed (no variable: nobody asked);
  - `facts` = format `1`, `process.version`, `process.platform`, `process.arch`, the memoised git version, and `TZ`, `LANG`, `LC_ALL` and every `GIT_*` from `env` (absent is `null`);
  - `log` = `console.log` (PR-2 confirms it reaches the run log at column 0).
- **How the guard sets the size bounds small** (criterion 7): it passes `capBytes` and `entryMaxBytes` in bytes through `cachedFixtureWith`. The MiB mapping of the env variable is tested separately on `optionsFromEnv`.
- **Entry layout, format 1:** `<cache>/entries/<key>/` holds `files/<tree>`, `last-used` (empty, mtime is the LRU clock) and `manifest.json` (`format`, `key`, `inputs`, `result`, `files: [{ path, mode, size, sha256 }]`, sorted by path). `<cache>/tmp/<key>.<pid>.<random>/` and `<cache>/trash/` as in §1.4.
- **Log line:** `fixture-cache <name> <hit|miss|corrupt|store-failed|off> <key[0..12]>`, where `<name>` is the basename of `spec.builder` without `.mjs`. Exactly one line per call. An entry over the per-entry bound logs `miss`.

## Dev tasks (all in the two new files)
**T1. Key (`fixture-cache.ts`).**
- `KEY_INPUTS` as above, `as const`.
- `format`: `facts.format` (default 1).
- `builder`: closure from `spec.builder`. `spec.builder` must match `^test/helpers/heavy-builders/[^/]+\.mjs$`, else throw. Parse static `import … from "<s>"`, `export … from "<s>"` and bare `import "<s>"`. Allowed: `node:*`; `../../../dist/<path>` that still resolves inside `<root>/dist`; `./<name>.mjs` (recurse, cycle-safe). Any `import(` and any other specifier **throws** (a contract error). Value: `{ <repo-relative path>: sha256 }` for the builder and every sibling in its closure; a sibling the builder does not import is not in it.
- `dist`: sha256 over the sorted lines `<relative path>\0<sha256>\n` of every regular file under `<root>/dist`.
- `lock`: sha256 of `<root>/package-lock.json`.
- `runtime`: for each key of `<root>/package.json` `dependencies`, sorted, the `version` in `<root>/node_modules/<name>/package.json`, or `null` if missing.
- `node`: `{ version, platform, arch }` from facts. `git`: facts.git. `env`: facts.env.
- `params`: canonical JSON. Throw on any value that is not plain JSON, at any depth: a function, `undefined`, `NaN`, `±Infinity`, a bigint, a symbol, or an object whose prototype is not `Object.prototype` or `null` (Date, Map). Throw if `params` has an `out` key (it would override the destination in `{ out, ...params }`).
- Key = sha256 hex of the canonical JSON (keys sorted at every depth) of the nine inputs.
- `dest` must be an existing empty directory; else throw.

**T2. Lookup, restore, corrupt fallback.**
- If `entries/<key>` exists: read and parse `manifest.json`; require `format` equal to facts.format and `key` equal to the directory name; require the set of files under `files/` (lstat walk; a non-regular, non-directory entry is "extra") to equal the manifest's set; copy each file with `copyFileSync(src, dst, constants.COPYFILE_FICLONE)` (reflink allowed, falls back to a copy; **never** `linkSync` or `symlinkSync`), `chmodSync` to the manifest mode, and hash the **restored** file against the manifest size and sha256.
- Any failure, any throw inside this step included, is `corrupt`: rename `entries/<key>` to `trash/<key>.<pid>.<random>`, empty `dest`'s contents, and go to the miss path. On success: `utimesSync(last-used)` to now, log `hit`, return `{ result: manifest.result, hit: true }`.
- The returned result is the manifest's stored result, which held no cache path at store time (T3 leak scan of the result is against `dest`; add the check that it also holds no `cacheDir` path, criterion 4).

**T3. Miss and store.**
- `stdout = build(argv)`; `result = JSON.parse(stdout)` (a non-JSON stdout throws: builder bug).
- Before any cache write: lstat-walk `dest`; a symlink, FIFO, socket or any non-regular non-directory **throws**. Leak scan: the strings `dest` and `realpathSync(dest)` must not occur in `JSON.stringify(result)` or in the bytes of any file, except files under a `.git/objects/` directory or a file named `index` directly in a `.git` directory, at any depth. A hit **throws**. Nothing is written to the cache before these checks pass.
- Total size over `entryMaxBytes`: log `miss`, return the result, store nothing.
- Store: `mkdirSync(tmp/<key>.<pid>.<random>/files, { recursive: true })`; per file `copyFileSync` (no `cpSync`, so PR-1's trace sees each write), keep modes; write `last-used`; **write `manifest.json` last**; `renameSync(tmp…, entries/<key>)`. If the target exists (`EEXIST` or `ENOTEMPTY`), remove the own tmp copy and keep the existing entry.
- Any fs error in the store (EACCES, EROFS, ENOTDIR, ENOSPC …): best-effort remove of the tmp copy, log `store-failed`, return the built result. **A cache error never throws**; only T1 contract errors and the T3 leak and type checks do.
- Then evict (T4). Log `miss`, or `corrupt` if T2 sent it here.

**T4. Housekeeping and eviction.**
- First use per resolved `cacheDir` per process (a module-level `Set`): remove `tmp/*` whose mtime is over 1 hour old; empty `trash/`. A failure here is ignored (it is a cache error).
- After each successful store: total = lstat byte sum over `entries/*`. While total > `capBytes`, take the entry with the oldest `last-used` mtime, rename it into `trash/`, then remove it, until total ≤ 0.75 × `capBytes`. The fresh entry is newest, so it goes last.

**T5. `off` and logging.** `off`: compute the key (reads the tree, not the cache), call `build`, log `off`, return `{ result, hit: false }`; no read, no mkdir, no store, no housekeeping in `cacheDir`. Every path logs exactly one line through `opts.log`.

**T6. Guard (`test/build/fixture-cache.test.ts`, light, not on `HEAVY_TEST_FILES`).** A `scratch()` helper builds, under `tempDir()` from `test/helpers/book.ts`, a root with `dist/core/a.js`, `dist/core/b.js`, `package.json` (`dependencies: { dep: "^1.0.0" }`), `package-lock.json`, `node_modules/dep/package.json` (`version 1.0.0`), `test/helpers/heavy-builders/b.mjs` (imports `node:fs`, `../../../dist/core/a.js`, `./lib.mjs`), `test/helpers/heavy-builders/lib.mjs` and an unimported `other.mjs`, plus a separate `tempDir()` cache directory and fixed facts. A `fakeBuild(files, result)` returns a counting callback that writes the given files under `JSON.parse(argv[1]).out` and returns `JSON.stringify(result)`. `log` collects lines into an array. Each test uses a fresh root and cache. No case ever sets `CAPDESK_FIXTURE_CACHE_DIR` to a host directory. Cases:

*Key, criterion 1.*
- K1. `KEY_INPUTS` equals the nine names in §1.3 order (`toEqual`), so adding or removing one is red.
- K2. `MUTATORS: Record<(typeof KEY_INPUTS)[number], Mutator[]>` (typecheck forces completeness); runtime: `Object.keys(MUTATORS).sort()` equals `[...KEY_INPUTS].sort()` and every list is non-empty.
- K3 (one `it.each` row per mutator, 14 rows). Given a stored build (build count 1, log `miss`), when one change is applied alone, then the next call logs `miss`, the build count is 2 and the 12-hex key differs: format 1→2; a byte of `b.mjs`; a byte of `lib.mjs`; a byte of `dist/core/a.js`; `dist/core/c.js` added; a byte of `package-lock.json`; `node_modules/dep/package.json` version 1.0.0→1.0.1; node version; platform; arch; git version; `TZ` value; a new `GIT_X` variable (absent→set); a param value.
- K4. Equal inputs: second call logs `hit`, build count stays 1, `hit: true`, sha256 per restored file and the result equal the first build's.
- K5. Equal inputs, two different `dest` directories: hit.
- K6. Hit (precision, not a criterion but cheap): a byte change to the unimported `other.mjs`, and `params` with the same keys in another order.
- K7. `it.each` over a function, `undefined`, `NaN`, `Infinity`, `-Infinity`, and one nested (`{ a: [NaN] }`): throws, build count 0, no `entries/`.
- K8. Contract throws: a builder path outside `test/helpers/heavy-builders/`; a builder with `import(`; a builder importing `yaml` and one importing `../x.mjs`; `params.out`; a non-empty `dest`. Build count 0.
- K9. Argv shape: the callback receives exactly `[join(root, spec.builder), JSON.stringify({ out: dest, ...params })]`.

*Corrupt, criterion 2* (`it.each`, 9 rows). Given a stored entry, when damaged as: a truncated file; one flipped byte; manifest deleted; manifest garbage; manifest `format: 2`; manifest `key` another hex; an extra file in `files/`; a missing file; a stray `tmp/` directory inside `entries/<key>` (reading (a), below). Then: build count 2, the test passes, `trash/` holds exactly one entry, the log line is `fixture-cache b corrupt <key>`, `dest` holds exactly the built tree (no stray file from the damaged entry), and a third call with a new `dest` logs `hit`.
- **Reading of "a leftover `tmp/` directory".** (a) a stray `tmp/` inside an entry, which is an extra-file corruption and matches criterion 2's "rebuild, trash, corrupt"; (b) a leftover `<cache>/tmp/<key>.<pid>.<random>/` from a killed store, which is a plain `miss` whose store still succeeds. The plan covers both: (a) here, (b) as A4. QE confirms the reading.

*Leak and type, criterion 3.* Each throws, the test catches it with `toThrow`, and `entries/` is absent or empty and `tmp/` empty afterwards:
- L1. `dest` in a stored file. L2. `dest` in the result JSON. L3. `realpath(dest)` in a file, with `dest` passed as a path through a symlinked directory (`symlinkSync(real, alias)`). L4. A symlink in the output. L5. A FIFO (`mkfifo`). L6. A socket: `socketAt()` from `test/helpers/doctor.ts` in a short dir, then the fake build `renameSync`s the socket into `out` (PR-3). L7 (allowed). `dest` written into `.git/objects/ab/cd` and into `.git/index` stores and later hits.

*Restore, criterion 4.*
- R1. After a hit, every restored file: `lstatSync(f).isSymbolicLink()` is false and `statSync(f).nlink === 1`.
- R2. `JSON.stringify(result)` contains neither `cacheDir` nor its realpath.
- R3. Write to a restored file, then call again with a new `dest`: hit, original bytes.

*Atomic store, criterion 5.*
- A1 (PR-1). With a pass-through `vi.mock("node:fs")` that records `writeFileSync`, `copyFileSync`, `mkdirSync` and `renameSync` with their paths: the last write call whose path is under `tmp/<key>.*` before the `renameSync` to `entries/<key>` is `manifest.json`, and no write lands under that tmp path after the rename.
- A2. Same-key race: inside the outer `build` callback, a nested `cachedFixtureWith` call with the same spec and another `dest` stores the entry first. Then: the outer call logs `miss`, `entries/` has exactly one entry whose `manifest.json` inode and mtime equal the inner one's, `tmp/` is empty, and both `dest` trees have equal sha256 per file.
- A3. At first use of a new cache directory: `tmp/old` with mtime 2 h ago is removed, `tmp/young` (1 min ago) is kept, `trash/x` is gone. A second call in the same process, after planting a new 2-h-old `tmp/old2`, does not remove it (first use only).
- A4. A leftover `tmp/<key>.1.x` (young) for the same key: the call logs `miss`, stores, and the next call hits.

*Errors and off, criterion 6.*
- E1. `cacheDir` = a path under a regular file (ENOTDIR on both legs): log `store-failed` exactly once, build count 1, result returned, `dest` holds the built tree.
- E2. An existing cache whose `entries/` is `chmod 0o555` (tests never run as root, CAP-095): `store-failed`, result returned. Restore `0o755` in `finally` so `tempDir()` cleanup works.
- E3. `off: true` on a non-existent `cacheDir`: 2 calls, build count 2, log `off` twice, `cacheDir` still does not exist.
- E4. `off: true` with a pre-stored entry: build is called, the entry's directory listing and `last-used` mtime are unchanged.
- E5. Every case: `log.length` equals the number of calls and each line matches `^fixture-cache b (hit|miss|corrupt|store-failed|off) [0-9a-f]{12}$`. E6. A call through the default `log` writes that line via `console.log` (`vi.spyOn`).
- E7. `optionsFromEnv`: unset dir gives `<root>/node_modules/.cache/capdesk-test-fixtures`; a set dir is used; `CAPDESK_FIXTURE_CACHE=off` gives `off`, any other value does not; `CAPDESK_FIXTURE_CACHE_MAX_MIB=3` gives `capBytes` 3145728; unset gives 2147483648; `0`, `-1`, `1.5` and `abc` throw; `entryMaxBytes` is 1073741824; env facts pick `TZ`, `LANG`, `LC_ALL` and `GIT_*` only, absent as `null`.

*Size, criterion 7* (`entryMaxBytes` 4096, `capBytes` 10000, through `cachedFixtureWith`).
- S1. A 5000-byte build: returned, logged `miss`, nothing under `entries/`; the next call builds again.
- S2. Three stored entries of 3000 bytes with `last-used` mtimes set by `utimesSync` to t-3, t-2, t-1; a fourth store takes the total over 10000; then the two oldest are gone, `entries/` total ≤ 7500, the newest two remain, `trash/` is empty afterwards. A store that stays under the cap evicts nothing.

*Contract on the real tree, criterion 8.*
- G1. Every `*.mjs` under `test/helpers/heavy-builders/` (none today; the dir may be absent; the loop runs on `[]`) passes the import rule (the helper's exported scanner) and the determinism grep. On synthetic sources, each forbidden form is rejected: `import x from "yaml"`, `import x from "../../x.mjs"`, `import("node:fs")`, `Date.now`, `new Date()`, `Math.random`, `randomUUID`, `randomBytes`, `performance.now`, `process.env`; and `new Date(0)` is accepted.
- G2. `fixture-cache.ts` source holds no `process.execPath`, no heap-cap name (needle regexes built from parts, never with `=`), and every child-process call in it (`execFileSync|execFile|spawnSync|spawn|fork|exec`) is the one `execFileSync("git", ["--version"]…)`.
- G3. Importers: every `test/**/*.{ts,mts,mjs}` whose import specifier ends in `fixture-cache.js` or `fixture-cache.ts`, apart from `test/build/fixture-cache.test.ts`, is on `HEAVY_TEST_FILES` and not on the gated list. Today the set is `[]`. The gated list is a constant in the guard, the 5 names of ADR-0035 §2.2. **How it reads `T1_GATED_FILES` before CAP-154 merges:** `import * as config from "../../vitest.config.js"`, take `(config as unknown as Record<string, unknown>)["T1_GATED_FILES"]`, and assert it is `undefined` or equals the pinned 5 (sorted). Once CAP-154 lands, the same line checks the real export with no edit to this file (so no later E-line). A pure `importerViolations(importers, heavy, gated)` is proved on synthetic input: a light importer and a gated importer are both listed.

**T7. Checks and record (engineer).**
- Single file, light: `taskset -c 0 npx vitest run test/build/fixture-cache.test.ts`, then the guards that scan these files: `taskset -c 0 npx vitest run test/build/heavy-files.test.ts test/build/heavy-files-qe.test.ts test/build/orphan-tests.test.ts test/build/no-skip.test.ts test/build/invisible-chars.test.ts`. All are light; no suite lock is needed for them.
- `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'` in a checkout with agent worktrees), `npm run typecheck`, `npm run build`.
- Criterion 9: `git diff 72aaea62 -- test src scripts vitest.config.ts package.json package-lock.json .github` lists exactly the two new files.
- Criterion 10: one gate run in the current AGENTS.md line 93 form (T1 is not a gate before OI-1), under the suite lock. Record the file's time and each test's time from `vitest.json`; any test at 2500 ms or more gets a declared timeout (CAP-112 rule). File and test counts = base + the new file and its tests; N = 0; registry exit 0; Lines ≥ 80%.

## Probes (light, before the code they gate; under `timeout 300`, `node --max-old-space-size=4096`; scratch `/tmp/claude-1000/s/316987055407/scratchpad/cap153-dev/`)
- **PR-1.** A 2-file scratch (a module writing with named `node:fs` imports, a test with a pass-through `vi.mock("node:fs", async (orig) => …)`): the recorder sees the module's calls. If it does not, A1 falls back to a recorder passed through `CacheOptions` (one optional `trace` field); record the reason.
- **PR-2.** One `console.log("fixture-cache x miss 0123456789ab")` in a scratch test, run with `--reporter=default`: the line appears at column 0 in the output. If not, use `process.stdout.write` and record why.
- **PR-3.** The socket case needs a short path (macOS limits a Unix socket path to 104 bytes). Make that one dir with `mkdtempSync("/tmp/fc-")`. The case must run on both legs: a skip is a failure (R5).

## Dropped (nobody asked)
A build lock; a verify mode; keying on each builder's own `dist` closure; an async API; an env variable for the per-entry bound; a cache-clear command or npm script; reflink as a requirement; cache statistics beyond the log line; a determinism grep at call time (it is the guard's); Windows paths; any builder module, any consumer edit, `vitest.config.ts`, AGENTS.md (OI-1) and the CAP-123 reading (OI-2).

## Floor (never cut)
- The key holds all nine inputs and the guard proves each one misses alone.
- A restore hashes every file, never links, and never hands out a cache path.
- Store: type check and leak scan before any cache write; manifest last; rename; keep the existing entry on a race.
- A corrupt entry rebuilds and never fails a test; a cache error never fails a test; contract, leak and type errors always throw.
- Plain-JSON params only.
- No Node spawn, no `process.execPath`, no heap-cap spelling in either file; the only child of the helper is `git --version`.
- No test touches a real host cache directory. No skip, only or todo. No existing file edited (0 E-lines). Never `git stash`.

## Hand-off
- Ticket stays in Ready for Dev; the Orchestrator dispatches `grugops-software-engineer-senior` on branch `grugops/ticket-to-pr-CAP-153` from `main` 72aaea62.
- At review, the Architect checks the key table against ADR-0035 §1.3 (§4, P2). QE's criterion 11 mutants map to K3 (each input), T2 hash check (C rows), A1 (manifest first), L1 to L3 (leak scan skipped) and R1 (hardlink restore).
