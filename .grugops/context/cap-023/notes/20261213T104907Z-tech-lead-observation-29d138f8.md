---
id: 20261213T104907Z-tech-lead-observation-29d138f8
kind: observation
by: tech-lead
at: 2026-12-13T10:49:07.566Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-022
  - CAP-024
  - CAP-140
  - CAP-086
  - ADR-0017
  - NFR-15
  - 20261213T103828Z-ba-pm-observation-fbdc249e
  - memory-bank/plans/tickets/CAP-023.md
supersedes: 
seal: sha256:f41e5f98ec32965648be2a6ab18e9f2c7e8709ac9d9fe6727977883632e96884
---

# Tech Lead: CAP-023 base facts at local main 9778bf7e (read, not run)

Read only. No test run, no code changed. `git diff 723a7d89 9778bf7e -- src test docs vitest.config.ts package.json` is empty, so every BA/PM line number still holds.

## Code
- `src/core/compute/command.ts:82` calls `readInstruments(root)` and builds `sleeveOf` for held ids (lines 84-87). For a repeated id, the last entry that has a sleeve wins. That is today's only rule, and CAP-128 owns the general one.
- `readInstruments` has a second caller, `src/core/policy/check.ts:100`. So its return shape stays as it is. The held cut needs a new reader next to it in `src/core/instruments/master.ts`.
- `src/core/compute/figures.ts`:
  - `Breach` (line 51) has four fields and four types. `BREACH_ORDER` is at line 58. The sort key at line 362 is `sleeve ?? instrument ?? ""`. `breach()` is at line 369.
  - `valuedCash` (line 178) is `number[]`, with no currency. Currency concentration needs the currency, so this becomes `{currency, value}[]` inside the module.
  - The domain `sides` (line 301) leave out `cashW` when a `cash` sleeve exists. Decision 15 puts the two concentration cash lines (C / V) into the domain with every policy. Under a `cash` sleeve, C / V is a new side.
  - The `data` literal (line 231) fixes the JSON key order. `concentration` and `exposure_gaps` go between `cash_buckets` and `breaches`, which is the decision 12 table order.
  - `FiguresInput` is built as a literal by `input()` in `test/core/compute/figures.test.ts` (line ~89). A new required field would break that file's typecheck. So `exposuresOf` is optional.
- `src/cli/commands.ts`: `computeText` is at line 705. The `limits:` line is at line 734. The breach line is at line 778. `breaches: none` and the breach lines are written only when `weights` is not null. The `computeCommand` summary is at line 791.
- `src/core/model/num.ts`: `toBasisPoints` throws above a safe integer. Every concentration share is checked against 1e9 before it is judged, so the largest is 1e13 bp, below 2^53.
- `src/core/policy/schema.ts:143-145`: `sector_max`, `country_max` and `non_base_currency_max` are shares from 0 to 1.
- `test/helpers/compute-book.ts`: `policyOf` sets all three concentration limits to 1, and `inst` writes no `exposures`. New tests spread over both, so the helper is not edited.

## Existing pins (one more than BA/PM fbdc249e lists)
- **`test/cli/compute.test.ts:768`** holds a `toEqual` pin on a four-field `cap_at_market` entry (`instrument: "X"`). Neither the ADR list nor BA/PM's list names it. With it there are 14 pins, not 13:
  - `compute.test.ts`: 73 (KEYS), 228, 496 and 768;
  - `compute-golden.test.ts`: 102, 162, 183 and 195;
  - `figures.test.ts`: 356, 375, 582 (limits), 685, 763 and 789.
- `compute.test.ts:496` and `figures.test.ts:582`: both policies have all three concentration limits at 1, so each pin gains three fields at `"100.00"`.
- These files pin no `data` key set, breach shape or `limits` (grep for `account: null`, `KEYS`, `limits).toEqual` and whole-`data` `toEqual`): `test/core/compute/prices-listing-once.test.ts`, `test/cli/cap129-*.test.ts`, `test/cli/compute-heap.test.ts` and `test/core/codes.test.ts`. CAP-023 adds no code, so the `docs/commands.md` codes table is untouched.
- A golden diff reads as more than added lines: a pretty-printed JSON line such as `"instrument": null` gains a trailing comma.

## Heap (NFR-15)
- QE ec801afb (CAP-022): the peak heap is between 1152 and 1280 MiB, so headroom is 256 to 384 MiB under the 1536 MiB cap.
- Security be801775 bracketed the CAP-022 book with the **gap-free block master**: 72634 entries, 13582558 bytes. Every entry has a sleeve and one-name `sector`, `country` and `currency` maps (`gapFree` in `test/cli/instruments-heap.test.ts:71`). It exits 0 at 1536 and 1280 and aborts at 1152, with maxRSS 1632 MiB at 1536. That is criterion 7's shape ("every master entry carrying sector, country and currency maps, at the largest master CAP-011's writer accepts in that shape").
- The CAP-022 book's positions head holds cash rows only, so no instrument is held. The maps are parsed and validated, then cut to none at read time. The peak is the master parse that CAP-022 already measured. The only new per-row work is one currency total per valued cash currency, that is, each currency with a rate to EUR in the one prices file.

## Shared files with other tickets
- CAP-024 (Ready for Dev, plan 6c97434e), T1: moves `loadPolicy` and `loadPositions` from `compute/command.ts` to a new `src/core/compute/inputs.ts` and changes its imports. CAP-023 edits `command.ts` lines 9 and 81-87 and the `computeFigures` call. CAP-024 also says every existing `compute` test passes unedited.
- CAP-140 (Ready for Dev, XS): declares a timeout at `test/cli/compute.test.ts:908`. CAP-023 edits lines 73, 228, 496 and 768 of that file.
- CAP-086 (Ready): edits the `docs/commands.md` doctor hint list and the codes table, not the `compute` section. It reads `instruments/master.ts` but does not edit it.
