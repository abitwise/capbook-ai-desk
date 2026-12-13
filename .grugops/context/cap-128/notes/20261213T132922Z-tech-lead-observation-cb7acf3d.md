---
id: 20261213T132922Z-tech-lead-observation-cb7acf3d
kind: observation
by: tech-lead
at: 2026-12-13T13:29:22.777Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-017
  - CAP-023
  - CAP-024
  - CAP-086
  - ADR-0006
  - 26de5513
  - 20261213T105716Z-architect-design-observation-5fcc45f7
  - 20261213T105721Z-architect-design-decision-2abdd2f9
supersedes: 
seal: sha256:ab7d672d57fe3114e0eb903617403d6dcd62b6879ca3d67c26481577c5f1be64
---

# Tech Lead: CAP-128 base facts at local main 26de5513 (task cap-128-tl)

This is a code read only, at local main 26de5513. That commit equals `grugops/planning` HEAD. Between the Architect's c40002d3 and this commit, nothing changed in `src/core/instruments/master.ts` or in the master callers. Nothing was run.

## The reader and its callers (as observation 5fcc45f7; no drift)
- `readMaster`, in `src/core/instruments/master.ts`:
  - The checks run in this order: the read faults, then UTF-8, then the YAML parse (P4), then `z.array(instrumentEntry)` at lines 125-130. The function returns at line 131.
  - The `modified(message)` helper (line 76) builds `fileModified(INSTRUMENTS_FILE, message)`, which carries `HINT_MODIFIED` (`src/core/book/versions.ts:61`). The new error is one more `modified(...)` call, between line 130 and line 131.
- The callers. There are 6 call sites in 5 modules:
  - `compute/command.ts:82`. It reads through `readInstruments`, and `refuse` defaults `data` to `{}`.
  - `policy/check.ts:100` (through `readInstruments`) and `:108` (through `readMaster`).
  - `instruments/set.ts:588`, which refuses with `data: {}`.
  - `positions/import.ts:335`.
  - `prices/set.ts:86`.
  - `book/unknowns.ts:2` mentions `readMaster` only in a comment.

## Finding F-128-TL-1: the policy commands' C5 master-fault shape is `data: {"errors_total": 1}`, not `data: {}`
- `policy/check.ts:100-110` returns `capped(master.errors)`. `policy/commands.ts:46-50` `checkData` then turns this into `{errors_total: 1}`. That happens at three places:
  - `:102`, `policy validate <file>` and both forms of `policy set` through `checkPolicyFile`;
  - `:123`, `policy validate` on the head;
  - `:192`, `policy set --dry-run`.
- An existing test pins this shape for a C5 master fault: `test/core/policy/check.test.ts:93`, "gives only FILE_MODIFIED, total 1". The same `data` form appears at `test/cli/policy-instruments.test.ts:249`.
- The ticket's shared definition of "the read refusal" says `data: {}`. Criterion 3(a) also says "in the existing C5 shape for a master fault", and Architect decision 2abdd2f9 item 2 says the same. For 3(a) and 3(b), these two clauses contradict each other.
- The plan follows the specific clause and the Architect: in 3(a) and 3(b), `data` is `{"errors_total": 1}`. Compute, `instruments set --dry-run` and `positions import --dry-run` keep `data: {}`.
- This is a wording fix for BA/PM, not a design gap. No command's shape changes.

## E-1 to E-3 at 26de5513 (confirmed; line numbers are exact here)
- **E-1.** `test/core/positions/import.test.ts:331-370`, `it("AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book")`. It builds `importBook(MASTER)`, appends a second `ETF-ONE` entry in USD, runs `dry(...)` on four rows, and asserts three `AMBIGUOUS_ID` `unmapped` rows plus the `ROW_UNMAPPED` hint. The book snapshot compare is at :369.
- **E-2.** `test/cli/positions-import-rules.test.ts:259-279`. This is the `it.each` with three rows (the instrument cell, the isin `ZZ0TEST00094`, the symbol `WRLDU`), titled "by %s: ROW_UNMAPPED AMBIGUOUS_ID, map_command null, the fixed hint, OUT_OF_BAND_PENDING, book unchanged". It is inside `describe("G-2: a repeated master id ...")` at :245, and `twinBook()` is at :250-257.
- **E-3.** The same file, :281-298, "a row on a unique id in the same book still maps; the apply is refused by the scan before the row check". The dry-run half is :283-288 (`d.code` 0, no errors). The apply half is :289-297.
- **Not edited:** the `resolveRows` unit case at `test/core/positions/import.test.ts:106-122`.
- **Heuristic scan at 26de5513.** I searched `test/` for repeat, twice and duplicate near id, master or instrument, and for `appendFileSync` on `instruments.yaml`. Only the three files above add a master entry. `test/cli/cap008-doctor-qe2.test.ts` appends, but to other files. The hits in `test/core/prices/set.test.ts:277` and `test/core/policy/check.test.ts:93` are a prices-file repeat and a policy sleeve repeat. No other existing test builds a master with a repeated id. The full gate is the proof.

## Docs anchors in `docs/commands.md` at 26de5513
- `### compute` read list, item 3, at :305 ("`instruments.yaml`, as the policy check reads it.").
- The policy section, at :207 (the staged check; S4/C5) and :213 (`--instruments`).
- `### instruments set` step 1, at :223.
- `### prices set` step 1, at :247.
- `### positions import` step 4, at :277. The `reason` list, with its five values, is at :284.

## In-flight overlap (read at 26de5513 and the branch tips; nothing run)
- **CAP-024** (`grugops/ticket-to-pr-CAP-024` at 04c013cf, worktree /tmp/capdesk-cap024):
  - It moves `loadPolicy`, `loadPositions` and the price reads into `src/core/compute/inputs.ts`. `readInstruments` stays in `compute/command.ts` in the same read order.
  - `readSelectionId` (used by `run start`) reads no `instruments.yaml`, so `run start` is not a master reader.
  - Its docs hunk inserts the `run` sections after :318, at the end of `### compute`. It does not touch :305.
- **CAP-086** (worktree /tmp/capdesk-cap086, uncommitted on 0e3cab54):
  - The new file `src/core/book/adopt-prices.ts` `lookUp` (about :288-305) uses a pending FILE_MODIFIED or FILE_MISSING finding at `instruments.yaml` first (D-086-1 option A). Only otherwise does it call `readMaster`, and it then keeps `new Map(id -> currency)`, so the last entry wins.
  - Its docs edits cover the doctor list, `ledger adopt` (:168-186) and the codes table (:351+). Its modified tests do not include `import.test.ts`, `positions-import-rules.test.ts` or `master.test.ts`.
- **CAP-023** (Ready for Dev, plan 75c472fb):
  - T1 adds `readHeldInstruments` to `master.ts`, beside `readInstruments`.
  - T3 points `compute/command.ts` at it.
  - T4 edits `### compute` (the `data` keys and the text lines, :315 and :317).
- **CAP-140**: two unrelated test files.
