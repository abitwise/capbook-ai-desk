---
id: 20261206T222413Z-tech-lead-decision-e9f9a22b
kind: decision
by: tech-lead
at: 2026-12-06T22:24:13.417Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
  - R-022-2
  - 20261206T221622Z-orchestrator-decision-61786140
  - 20261206T221537Z-orchestrator-decision-d21d5905
  - 20261206T205215Z-security-nfr-decision-be801775
  - 20261206T205221Z-security-nfr-observation-696dd516
supersedes: 
seal: sha256:e814939e84a64b4723976d2b394dd09202ff0c90fe33fd8600eb8d2166356858
---

# CAP-022 R-022-2 fix plan (cap-022-tl3): compute lists prices/ once

Tech Lead, subtask cap-022-tl3, 2026-12-06. Brief: Orchestrator 61786140. Owner decision: d21d5905 (R-022-2 fixed in CAP-022). Finding: Security/NFR be801775 section 1 and 696dd516 R-022-2. Rule: ADR-0017 decision 14 ("`compute` lists `prices/` once, with the same listing the version reads use"); ADR-0006 gf-arch41 ("how the read gets the listed entry is the Tech Lead's call"). Candidate c0900a97 (/tmp/capdesk-cap022), read only. I prototyped the fix and the test in a scratch copy and ran bounded probes only (timeout 300, 4 GiB heap). I did not run the full suite and committed nothing.

## Where the re-listing is
- `src/core/prices/file.ts` `readLatestPrices` calls `readPricesFile(root, date, ...)` once per date.
- `readPricesFile` calls `readBookFile(root, "prices/<date>.yaml")`. Its `locate()` (`src/core/book/read.ts`) runs `readdirSync` on the book root and then on `prices/` for every file, plus `names.includes` over the N names.
- So one compute lists `prices/` 1 + N times. Measured with the pin test below on c0900a97: 65 listings for 64 dated files.

## The fix (T1, one file: `src/core/prices/file.ts`)
- Split `readPricesFile` into the read and a private `pricesFrom(date, read: ReadBookFileResult, maxBytes)`. `pricesFrom` holds the existing reading table unchanged: missing gives empty prices; not-regular, too-large and cannot-be-read (errno) messages; fatal UTF-8; `parseBook` (P4); the schema. Keep the `// Never decoded or parsed.` comment on the too-large case.
- `readPricesFile(root, date, maxBytes)` keeps its signature and its `readBookFile` locate. `prices set` (src/core/prices/set.ts:188) is unchanged.
- In `readLatestPrices`, replace the per-date `readPricesFile` call with `pricesFrom(date, readListedFile(root, "prices", `${date}.yaml`, VERSION_FILE_MAX_BYTES), VERSION_FILE_MAX_BYTES)`.
  - The name is byte for byte the listed one: DATED matched the whole name, and `listDir` sorts by code unit, which is ascending date order.
  - `readListedFile` opens with O_RDONLY|O_NONBLOCK|O_NOFOLLOW, checks with fstat, and applies the same bound. It lists no directory.
- Update the `readLatestPrices` docstring: "each date's file is opened by its name from the one listing (readListedFile, ADR-0006 gf-arch41) and read through the CAP-021 reading table".
- Signatures unchanged: `listPriceDates`, `readLatestPrices`, `readPricesFile`. `compute/command.ts` is unchanged. One reading table, so there is no second prices reader (ticket scope line 53).
- The prototype diff is 64 lines. tsc (build and `-p tsconfig.json`) and eslint are clean. Prettier needs `--write`.

## Why the outputs stay byte-identical
- Read order: unchanged. State, policy, positions, instruments, the `prices/` listing, then the files in ascending date order. The first fault is still the sole error.
- Not a regular file, at the moment its date is reached:
  - a link gives ELOOP, which maps to not-regular;
  - a directory or FIFO opens with O_NONBLOCK, and fstat gives not-regular;
  - a socket gives ENXIO, EOPNOTSUPP or UNKNOWN plus lstat (gf-arch78), which maps to not-regular.
  - All of these give the same message, `the prices file is not a regular file`. The target of a link is never opened. Precedent: read-hardening.test.ts:177 and cap067-version-cap-qe.test.ts:380 pin readListedFile's not-regular result with no errno.
- Listed but gone at the open: "missing", so empty prices, as `locate` gave.
- Entry with a failed lstat (for example EACCES, when the folder has read but no search permission): the open fails with the same errno, so the message is the same `cannot be read (<ERRNO>)`.
- Too large, UTF-8, P4 and schema: the same code, now in `pricesFrom`.
- Residual: a `prices/` swapped for a link between the listing and an open is no longer re-detected per file. This is the residual ADR-0004 gf-arch24 already accepts. It is the same as the version reads (versions.ts readCandidates), so nothing new for the owner.
- Bounded probes on the prototype, all green:
  - test/core/prices + test/core/compute: 5 files, 89/89;
  - test/cli/compute.test.ts, compute-golden.test.ts and prices-set.test.ts, run against the scratch dist built from the fix: 66/66. This covers criteria 15, 17, 29 and 30, the goldens and the read order.
- `data` was JSON-identical, fix against c0900a97, at 1000, 3650 and 7300 files.

## The test that pins "once" (T2, new file `test/core/compute/prices-listing-once.test.ts`, light project)
- Why a new file: `vi.mock("node:fs")` is file-wide. The same pattern as test/core/book/read-open-unknown.test.ts: `vi.hoisted` state, a wrapper that records each `readdirSync` path (string or Buffer) while a flag is on, every call passed through to the real function.
- Given a book built by test/helpers/compute-book.ts `computeBook` with policy `policyOf([["core", 1]])`, master `[inst("X", "core")]` and position `pos("X", "10")`, plus 64 `prices/<date>.yaml` files written with `putPrices`. The dates are 64 consecutive days ending at AS_OF 2026-11-27, and file i holds close X = "<i+1>.00".
- When core `compute(root, AS_OF)` runs with counting on,
- Then:
  - it returns ok;
  - `readdirSync` was called exactly 1 time with `path.join(root, "prices")`;
  - the total `readdirSync` calls equal those of the same book with 1 dated file. This pins that nothing in the read lists per file, including a root re-listing;
  - `data` holds close "64.00" (the latest is used).
- Measured:
  - red on c0900a97: `expected 65 to be 1`;
  - green on the fix;
  - about 2.7 s under load, with no wall-clock assertion, so it is CI- and macOS-safe.
- A timing-bound test is dropped. Wall time on a shared runner is noisy, and the count is exact and catches any later re-listing.

## Measurements (indicative: built dist, core compute, 20 closes and 1 rate per file, load average 6-18 from the gate running on this machine)
| files | c0900a97 | fix |
|---|---|---|
| 1000 | 0.97 s | 0.79-0.91 s |
| 3650 | 5.6 s | 2.9-3.6 s |
| 7300 | 17.6 s | 5.6-6.6 s |
- After the fix the cost is linear, at about 0.8-0.9 ms per file (the parse and schema of each file). This corrects the "about 1.1 ms per file" reading in fb7e5b60: that figure held only near 3650 files at c0900a97, which was quadratic (Security/NFR be801775). There is still no time target (`perf_p95_ms` n/a), so this is recorded and never asserted.

## Rebase base and the CAP-017 overlap (T3, after local main holds CAP-017)
- Order:
  - T1 and T2 touch only `src/core/prices/file.ts` and one new test. CAP-017 (238d98b0) touches neither, so they can be committed on grugops/ticket-to-pr-CAP-022 now.
  - Then merge local main forward once it holds the CAP-017 merge. Merge, do not rebase, so the QE-verified commits keep their ids.
- `git merge-tree 238d98b0 c0900a97` gives exactly 5 conflicts, and every one is a union:
  - `src/core/codes.ts`: CAP-017's block first, then `WEIGHTS_UNAVAILABLE`, so the warning order ends `CASH_NEGATIVE`, `WEIGHTS_UNAVAILABLE`.
  - `src/cli/commands.ts`: both helper blocks, and `DEFAULT_COMMANDS` ends `positionsImportCommand`, `computeCommand`.
  - `docs/commands.md`: the `positions import` section, then the `compute` section.
  - `test/core/codes.test.ts` and `test/cli/book.test.ts`: as below.
- If main has moved past 238d98b0 by then, re-derive the line numbers and report any difference before asking for the sign-off.

### Existing-test lines to re-declare for the owner's sign-off (replaces E-1 and E-4 as signed in fde74343; line numbers as they stand after the merge of 238d98b0)
E-1, `test/core/codes.test.ts`:
- :134-135, added after CAP-017's `CAP017` const (:121-133). Old: none. New:
  - `// compute (CAP-022): WEIGHTS_UNAVAILABLE (ADR-0017 decision 9). One warning.`
  - `const CAP022 = ["WEIGHTS_UNAVAILABLE"];`
- :169, the title (238d98b0:167). The text up to "the 2 CAP-011 codes" is unchanged; only the end differs.
  - Old end: `..., the 2 CAP-021 codes and the 9 CAP-017 codes", () => {`
  - New end: `..., the 2 CAP-021 codes, the 9 CAP-017 codes and the WEIGHTS_UNAVAILABLE code", () => {`
- :179 (238d98b0:177). Old: `expect(keys).toHaveLength(77);`. New: `expect(keys).toHaveLength(78);`.
- :195, added after `...CAP017,` (:194). Old: none. New: `...CAP022,`.
- :395, added after `"CASH_NEGATIVE",` (:394) in the warnings list. Old: none. New: `"WEIGHTS_UNAVAILABLE",`.
- (Not an edit: CAP-022's own new test "CAP-022 criterion 21: ..." stays after "lists the docs table in code-unit order".)

E-4, `test/cli/book.test.ts`:
- :188, added after `["positions import", true, [true, false]],` (:187) in the pinned `DEFAULT_COMMANDS` list. Old: none. New: `["compute", true, false],`.
- The PROFILE_DENIED `mutates` list (:233-241) is unchanged: compute does not mutate.

E-2 and E-3 (helper.test.ts, contract.test.ts) and check.test.ts :401 do not overlap with CAP-017 (merge-tree: no conflict), so they stand as signed.

## Criterion change for BA/PM (I do not edit criteria)
- Required: add criterion 33 (cap-022-tl3; ADR-0017 decision 14; R-022-2), so QE and the Security/NFR delta check "once" against a criterion. None of criteria 17 and 30 says "once"; only the scope line 54 does. Proposed text:
  "**Given** the criterion 2 book with 64 `prices/<date>.yaml` files dated on or before the as-of, **when** `compute` runs, **then** `prices/` is listed exactly once, no directory is listed more times than with 1 dated file, and the latest close is used."
- Optional, not blocking: the test notes line 135 `UNKNOWN - verify` (how many files, the wall time). Answer: one per date on or before the as-of, linear at about 0.8-0.9 ms per file after the fix (table above).
- No other criterion moves. docs/commands.md:273 already says "The `prices/` listing, once", which becomes true. ADR-0017 d14 needs no amendment. This answers the Security/NFR question to the Architect in 696dd516: the code is made to match the ADR.

## Scope, dropped, floor
- Scope: T1 `src/core/prices/file.ts`; T2 the new test file; T3 the merge-forward of 5 files (docs/commands.md, src/cli/commands.ts, src/core/codes.ts, test/core/codes.test.ts, test/cli/book.test.ts).
- Dropped:
  - a timing-bound test;
  - passing listed entries (kind and errno) into readLatestPrices, as versions.ts readCandidates does, which needs a signature change and test churn for the same result;
  - a per-file lstat re-check of `prices/` (allowed by gf-arch41, not required; not done in the precedent);
  - a prices index or cache (d14 "Cost");
  - any change to `prices set` or to `readBookFile`;
  - any timeout edit.
- Floor:
  - fail closed, with the first fault the sole error and 0 changed bytes;
  - a link never followed and its target never opened;
  - the bound before decoding;
  - every message, `data`, the `prices=` id, the warning order and the exit codes byte-identical;
  - one parse peak (NFR-15; the criterion 18 heavy child is re-run by the gate).

## Score (fix round)
- F1 2: 7 files (1 source, 1 new test, 5 merge-forward).
- F2 0: exact files, changes and Given/When/Then named; prototype green.
- F3 2: test integrity (owner-signed existing-test lines), money (figures must stay byte-identical), the book read primitive (security: link handling).
- F4 0: precedents src/core/book/versions.ts readCandidates (listDir then readListedFile) and test/core/book/read-open-unknown.test.ts (node:fs mock with counters).
- F5 1: new tests in one layer (core), plus re-running existing CLI suites.
- F6 1: readLatestPrices has 1 caller (src/core/compute/command.ts:91); signatures unchanged; the merge touches the shared code registry and command registry (union only).
- Sum 6. Mapping rule 5 (4-7 gives mid) and rule 7 (F3 = 2 gives at least mid) fired.
- **Level mid, adapter `grugops-software-engineer-mid`.** Not XL, one PR. This is a fix-round plan, not a Blocked move, so it has no `Move:` line.

## After the fix
QE (criteria 17, 30, the new 33 and the goldens), then the Security/NFR delta on R-022-2 (d21d5905). The engineer runs the full gate only when this machine's running gate is done. The owner signs the re-declared E-1 and E-4 lines by name before CAP-022 merges.
