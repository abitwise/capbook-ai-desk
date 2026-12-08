---
id: 20261208T120141Z-software-engineer-observation-f71dd978
kind: observation
by: software-engineer
at: 2026-12-08T12:01:41.810Z
verified_by: 
confidence: high
refs:
  - CAP-129
  - d3746247
supersedes: 
seal: sha256:53b4ce44530b3762c9a49998c22f742b554899e930c73109c702b0358fa4740f
---

# CAP-129 Engineer (cap-129-dev): scan hashes from the walk listing; candidate fbfede7a, gate green 8797/8797, N = 0

Software Engineer (senior), task cap-129-dev, 2026-12-08. Plan: Tech Lead d3746247 (context cap-129), built as planned with no design change. Worktree /tmp/capdesk-cap129, branch `grugops/ticket-to-pr-CAP-129`, cut from local main b0d13be4 (src/test/package.json identical to 63f6f409: `git diff --stat 63f6f409 b0d13be4 -- src test package.json` is empty). Not pushed, not merged.

## Candidate
- **Candidate SHA: fbfede7ad22cef139bc440a29156051c4f241a23** (2 commits on b0d13be4). The worktree is clean at it.
  - edbed338 `test(book): pin scan findings and the open-time swap before CAP-129` (T1)
  - fbfede7a `perf(book): hash each ledgered file from the scan's walk listing` (T2)

## Files changed
- src/core/book/read.ts: new `export function hashListedFile(root, rel)` = `hashPath(join(root, ...components(rel, false)))` (no listing, no lstat; malformed rel throws TypeError). Private `hashPath(path)` holds hashBookFile's old open-and-stream body (openRegular: O_RDONLY|O_NONBLOCK|O_NOFOLLOW + fstat). hashBookFile = locate + kind check + hashPath, behaviour unchanged. Header comment names hashListedFile.
- src/core/book/scan.ts: import and line 218 `hashBookFile(root, file)` -> `hashListedFile(root, file)`. The walked-kind checks at :207/:215 and the result mapping are unchanged.
- New tests: test/cli/cap129-scan-parity.test.ts (criteria 3, 5), test/fixtures/cap129/scan-parity.golden.json (golden recorded at main), test/core/book/cap129-scan-swap.test.ts (criterion 4), test/core/book/cap129-scan-listing.test.ts (criterion 1 + hashListedFile unit cases), test/cli/cap129-command-listings.test.ts (criterion 2), test/helpers/listing-counter.mjs (preload, `--import`; ESM like fake-clock.mjs, instead of the plan's .cjs; counts readdirSync per path and git execFileSync/spawnSync, writes JSON on exit).
- Existing-test edits: E-1, E-2, E-3 only, exactly as declared (below).
- No docs/ADR change (no behaviour change; A-1 is the Architect's).

## Deviations from the plan (small, test-side only)
- Parity golden covers strategy.md as OWNER_EDIT: the computeBook book has no ledgered strategy.md (an edit there gives FILE_UNTRACKED), so the base book ledgers `strategy.md` once through testWrite before the cases. The golden then shows OWNER_EDIT `strategy.md was edited outside the core`.
- Criterion 5 for the refused `prices set`: the lock take/release moves `.capdesk/`'s directory mtime (base behaviour), so for that command the fullSnapshot compare masks directory mtimes only. Every file's bytes, mode and mtime, every link and all of .git (ledger, refs, HEAD) are still compared. Read commands compare the full snapshot unmasked.
- Criterion 4 swap test: the rename into prices/ moves prices/'s mtime; the compare drops the swapped entry and prices/'s mtime only.
- All 10 parity cases are refused by `prices set` (exit 2, OUT_OF_BAND_PENDING); `policy show` exits 0 in all 10 (base behaviour, pinned by the golden).

## Red/green evidence
- **T1 green on main before the change:** cap129-scan-parity (11) + cap129-scan-swap (4) = 15/15 passed with src at b0d13be4, then committed as edbed338. Golden written from that run (ran twice, identical).
- **Criterion 1/2 red before the change** (src at base, new tests only): 7 failed. cap129-scan-listing: `expected 2 to be 1` (prices/ at N=1; the plan measured 65 at N=64), hashListedFile cases `TypeError: hashListedFile is not a function`. cap129-command-listings: policy show `[2, 65]` vs `[1, 1]`, compute `[3, 66]` vs `[2, 2]`, doctor `[2, 65]` vs `[1, 1]`, prices set `[3, 66]` vs `[2, 2]`.
- **Green after the change:** the 4 new files 27/27; E-1..E-3 files 31/31.
- **E-1..E-3 at base:** with the edited test files and src at base, 6 fail and 25 pass; all 6 are the count lines (`expected 3 to be 1`, cap009-qe-scan-passthrough :111, :127; cap009-cap082 :214 x4 CODES). Every code, message, hint and order assertion is green on both sides.
- **Kill mutations for criterion 4 (each reverted, `cmp` clean):**
  - M1 drop O_NOFOLLOW in openRegular: both link cases fail (scan and doctor: finding becomes "the file differs from its ledger entry"); FIFO cases pass.
  - M2 disable the fstat not-regular check in openRegular: both FIFO cases fail; link cases pass.

## Criterion 2 counts table (measured at the candidate; matches the plan's)
Built dists from b0d13be4 (base) and fbfede7a (candidate) in scratch; child process `node --import=listing-counter.mjs dist/cli/index.js <cmd> --book <copy>`. Same book as the plan (policy one sleeve, X, position X 10, N prices files via putPrices on the N days ending 2026-11-27). Linux, Node v26.12.1, load 5-9 (a parallel gate was running). Cell: prices/ listings / all listings / git processes.

| command | base N=1 | base N=64 | candidate N=1 | candidate N=64 |
|---|---|---|---|---|
| in-process outOfBandScan (crit. 1) | 2 / 28 / - (plan) | 65 / 154 / - (plan) | 1 / 13 / - | 1 / 13 / - |
| `policy show --json` | 2 / 34 / 5 | 65 / 160 / 5 | 1 / 19 / 5 | 1 / 19 / 5 |
| `compute --json --as-of 2026-11-27` | 3 / 39 / 5 | 66 / 165 / 5 | 2 / 24 / 5 | 2 / 24 / 5 |
| `doctor --json` | 2 / 30 / 25 | 65 / 156 / 151 | 1 / 15 / 25 | 1 / 15 / 151 |
| `prices set X 1.00 --date 2026-11-28 --currency EUR --json` (applied) | 3 / 35 / 16 | 66 / 161 / 16 | 2 / 20 / 16 | 2 / 20 / 16 |

Every cell equals the plan's d3746247 table. All exits 0; stdout sha256 identical base vs candidate for every command at N=1 and N=64. Pinned in the test: 1 / 2 / 1 / 2 and equal totals across N.
Wall times at 1000/3650/7300 not measured here (the plan recorded 1000; recorded only, never asserted).

## E-1..E-3 final diff (for the owner's sign-off by name; line numbers old -> new, identical to the plan's declaration)
**E-1 test/core/book/cap009-qe-scan-passthrough.test.ts**
- :110 old `      // The walk plus one locate per ledgered positions/ file (V1 and V2).` new `      // The walk only: each ledgered file is hashed from it (CAP-129).`
- :111 old `      expect(scan).toBe(3);` new `      expect(scan).toBe(1);`
- :127 old `    expect(scan).toBe(3);` new `    expect(scan).toBe(1);`

**E-2 test/core/book/cap009-cap082.test.ts**
- new :21-22 (after old :20) `  /** openSync of this path throws an error with this code (CAP-129). */` / `  open: new Map<string, string>(),`
- new :44-53 (after old :41) an `openSync` wrapper: if `rec.open.get(String(p))` holds a code, throw `Object.assign(new Error(`a\ncapdesk: OK: forged ${code}: open '${String(p)}'`), { code, syscall: "open", path: String(p) })`; else `return real.openSync(p, flags, mode);`
- new :100 (after old :87, beforeEach) and new :110 (after old :96, disarm) `  rec.open.clear();`
- :190 -> :204 old `"V1 and V2, the walk lists, then %s on each hash's locate: FILE_MODIFIED per file, nothing written",` new the same with `hash's open`
- new :209-210 (after old :194 `arm(root, code, 1);`) `      for (const f of [s1.file, s2.file])` / `        rec.open.set(path.join(root, f), code);`
- :198 -> :214 old `      expect(listings).toBe(3);` new `      expect(listings).toBe(1);`
- old :199-211 (both files FILE_MODIFIED `the ledgered file cannot be read (<code>)`, MODIFIED_HINT, PENDING, snapshot unchanged) untouched.

**E-3 test/cli/cap008-doctor-qe.test.ts**
- new :34-35 (after old :33) `  /** Right before the real open of this path, run `swap` once (CAP-129). */` / `  swapAtOpen: undefined as { path: string; swap: () => void } | undefined,`
- new :57-61 (after old :54 `rec.opened.push(String(p));`) `const so = rec.swapAtOpen; if (so !== undefined && String(p) === so.path) { rec.swapAtOpen = undefined; so.swap(); }` (prettier, 5 lines)
- new :148 (after old :140) `  rec.swapAtOpen = undefined;`
- :167 -> :175-178 old `/** Arms a swap of `rel` for `make(outsidePath)` right after its next string lstat. */` new 4-line doc `Arms a swap of `rel` for `make(outsidePath)` right after its next string lstat, or (`"open"`) right before its next open.`
- new :183 (after old :171) `  when: "lstat" | "open" = "lstat",`
- :175 -> :187 old `  rec.swapAt = {` new `  const swap = {`; new :191-192 `  if (when === "open") rec.swapAtOpen = swap;` / `  else rec.swapAt = swap;`
- :185 -> :199 old `armSwap(root, "instruments.yaml", (at) => mkfifo(at));` new `..., (at) => mkfifo(at), "open");`
- :187 -> :201 old `expect(rec.swapAt).toBeUndefined(); // the swap ran` new `expect(rec.swapAtOpen).toBeUndefined(); // the swap ran`
- :203 -> :217 old `armSwap(root, "instruments.yaml", (at) => symlinkSync(target, at));` new the same with `, "open"`
- :218 -> :232 old `    rec.swapAt = {` new `    rec.swapAtOpen = {`
- :243 -> :257 old `armSwap(root, CONFIG, (at) => mkfifo(at));` new `..., (at) => mkfifo(at), "open");`
- The ledger case (old :230-239) and old :257 onward keep the lstat swap, unchanged.
No expected code, message, hint or order changed; no assertion removed or relaxed. No other existing test edited.

## Gate (worktree, at fbfede7a, unfiltered, CI order)
- `npm run lint` exit 0; `npm run typecheck` exit 0.
- Gate vitest (CAP-099 form, coverage, skip guard, json): **exit 0, 321 files, 8797/8797 passed** (base 8770 + 27 new), numPending 0, numTodo 0, **N = 0**; `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0. **Wall 970 s** (Duration 970.33 s; load 4-9, another engineer's run on the host). Coverage all files lines 98.69 %.
- `npm run build` exit 0; `node scripts/check-licences.mjs` exit 0 (`check-licences: ok`).
- `npm test` alone: **exit 0, 321 files, 8797/8797 passed**, Duration 999.7 s (load 6-22).

## Security/NFR hand-off
R-129-1 as the plan states it: the ancestor-swap window for the scan now runs from the walk's listing to each open (the readListedFile class). Criterion 4 pins the last-component swap (link and FIFO) at the open; criterion 3 pins the 10 out-of-band kinds byte-identical with main.

Not checked: wall times at 1000/3650/7300 files (recorded by the plan at 1000 only); macOS (the UNKNOWN socket errno path is unchanged code, not run here). Owner item: E-1, E-2, E-3 need the owner's name before merge.
