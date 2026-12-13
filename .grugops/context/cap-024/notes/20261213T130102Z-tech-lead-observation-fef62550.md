---
id: 20261213T130102Z-tech-lead-observation-fef62550
kind: observation
by: tech-lead
at: 2026-12-13T13:01:02.120Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - CAP-112
  - CAP-136
  - 20261213T130000Z-orchestrator-decision-22309699
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:c9c4dc40538861a8ed5bd9497029744a9f5035d3515c3cd462fb6ec1e16c2b68
---

# Tech Lead: CAP-024 plan delta base facts at local main f8c3a5b4 (read, not run)

- Base. Local main and `grugops/planning` are both f8c3a5b4. `git diff --stat 856c0b9e main` over src, test, docs, vitest.config.ts, package.json, package-lock.json, tsconfig.json and eslint config is empty. So plan 6c97434e, its precedents and the E-1 to E-3 line numbers hold. Spot-checked: `test/core/codes.test.ts` :135 (`CAP022` line), :169 (title), :179 (`toHaveLength(78)`).
- `VERSION_TOO_LARGE` pins in `test/core/codes.test.ts`. There are 4, and each reads in a way that an additive docs edit keeps green:
  - :247-262 `cell("VERSION_TOO_LARGE")` `toContain("`instruments set`")`;
  - :265-295 `stringContaining("`prices set`")`;
  - :327-345: exactly one codes-table row; the exact hint line `- `VERSION_TOO_LARGE`: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`; the Commands cell matching `/^every command that writes a stored version/`; the row containing `ADR-0026 (gf-arch39)`.
  - The cell is `split("|")[4]`, so a `|` inside the cell would break it.
  - No other test file reads the `VERSION_TOO_LARGE` docs row. `test/core/instruments/set.test.ts:30` splits hint lines inside the instruments section only.
- Docs table. The `VERSION_TOO_LARGE` Commands cell is 266 characters, and other rows pad to 136. Rows are not re-padded to one width, and no CI step runs prettier on markdown. So appending to the cell reflows nothing.
- `test/build/heavy-files.test.ts` asserts that `HEAVY_TEST_FILES` sorted **equals** the set of test files with a literal `--max-old-space-size=N`, N >= 1536, or a run-time `${`. So a test file with no heap-capped child must not be on the list, and one with such a child must be.
- Precedents for decision 7:
  - `src/core/positions/store.ts:97-120`: the byte check, then the parse-work check, before any write.
  - `src/core/prices/set.ts`:
    - `Limits {maxBytes, parseWorkBudget}` at :59;
    - `parseWork(text, budget) > budget` at :239;
    - the `opts: Partial<Limits>` "For tests only" argument at :256;
    - tests at `test/core/prices/set.test.ts:359-387` (n-1 / n, w-1 / w).
  - `test/cli/instruments-set-qe.test.ts:78-93`: a `vi.mock` of `src/core/model/yaml.js` makes `parseWork` return a fixed count for a marker text, which checks the default budget without a large book. `parseBook` calls `parseWork` inside `yaml.ts` (:486), so the mock never reaches the reader.
  - `test/core/positions/write-cap.test.ts`: refused cases run in-process; the accepted near-limit write runs in a child under 1536 MiB with `timeout: 50_000`. The file is on `HEAVY_TEST_FILES`.
  - `test/cli/compute-heap.test.ts:141`: the child calls dist `run(argv, { now: new Date(...), env: {} })` in-process, so `now` is injected and a built manifest's length can be computed before the call.
- `stringifyBook` sets `lineWidth: 0` (`src/core/model/yaml.ts:19`), so long scalars stay on one line.
- `src/core/book/doctor.ts:24` holds `INSTALL_FILE = ".capdesk/install.json"`. No reader of it exists in `src/`, and no `src/core/book/install.ts` exists.
- CAP-112 rule (ticket CAP-112, "The CAP-112 rule (retained)"): T = the larger of 4 x the max alone time and 2 x the max hosted time. It is rounded up to a multiple of 5000 and kept between 10000 and 60000. Where the rule gives more than 60000, no timeout is set: it is a finding for the Tech Lead, and the cap is not raised.
- Board at f8c3a5b4:
  - CAP-023, CAP-086 and CAP-140 are in Ready for Dev and not merged;
  - CAP-136 is in Ready;
  - CAP-039 is in Review, and its branch touches only `src/core/adapters/**`, `test/core/adapters/**`, `test/golden/adapters/**` and `test/helpers/file-records.ts`, so it shares no file with CAP-024;
  - the CAP-140 branch edits one timeout each in `test/cli/approval-qe.test.ts` and `test/cli/compute.test.ts`, and CAP-024 edits neither.
