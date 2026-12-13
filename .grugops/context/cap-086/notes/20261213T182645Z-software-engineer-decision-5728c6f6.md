---
id: 20261213T182645Z-software-engineer-decision-5728c6f6
kind: decision
by: software-engineer
at: 2026-12-13T18:26:45.974Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - EPIC-001
  - FEAT-001
  - FEAT-004
  - NFR-10
  - NFR-14
  - ADR-0011
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-086
  - commit:cefeeb2b
  - 20261213T105352Z-tech-lead-decision-b5fc4066
supersedes: 
seal: sha256:489698d3312bea6ff3656c9a1f31a70068189f78a462e8c98efc51d4f024ad13
---

# Engineer (cap086-dev): CAP-086 deviations from the Tech Lead plan b5fc4066, and the E-line texts for the owner

## Deviations (all within the plan's floor; none changes a criterion)
1. **Stage 1 lives in adopt.ts.** It is `isPricesDate` from adopt-prices.ts, followed by `ADOPT_ROWS.other`. It is not inside `checkPricesPath`, because adopt-prices.ts importing `ADOPT_ROWS` from adopt.ts would make an import cycle (adopt.ts imports adopt-prices.ts). Same behaviour: nothing is read.
2. **`checkPricesPath` takes `ctx` as `{root, maxBytes, recorded, master}`.** `master` is a memoised lookup that `checkAdoptPaths` builds from the findings it already receives. So the master is read at most once per command, and not at all when no path has a close. No reader is injected from outside.
3. **Fixtures.** Ledgered prices files are written with `testWrite` (the core writer, then a commit), with `stringifyBook` bytes, not `setPrice`. `setPrice` is used once, for the QE extra after criterion 3.
4. **Criterion 5 (d).** The recorded file holds 1 close and 10 rates, so the flow-style disk file (with 1 close added) is shorter than HEAD's block-style blob. N = size(disk), and the test asserts N < size(blob).
5. **E-4 line 138.** The prices row left the T4 table into its own "G2 (T3)" case, because the table's title says T4.
6. **E-6 seeds.** Both cases are FX-only valid files through `testWrite`: the untracked one `closes: []` plus a USD/EUR rate; the edited one adds a GBP/EUR rate.
7. **E-8.** `MODIFIED_HINT`'s only use was the prices case, so the constant is renamed `G2_HINT` with the G2 value; otherwise lint fails on an unused constant.
8. **E-3, criterion 3 test.** It keeps its book. The prices path (`closes: []`) now asserts `VALUE_MISSING` `field: fx` with the class-fault hint. The mapping path asserts the narrowed interim.

## Messages
As proposed in P-4, verbatim, and as ordered in P-5.

## E-lines: old -> new (owner signs "CAP-086 E-1..E-10" by name before merge)
- **E-1** `test/core/book/adopt.test.ts` (interim pin): `adopting prices and mapping files is not supported in this version` -> `adopting mapping files is not supported in this version`.
- **E-2** same file, the "rule 4" test.
  - Old: the title "rule 4: the prices and mappings shapes get the interim row", and all three paths give the interim.
  - New: the title "rule 4: the mappings shape gets the interim row; the prices shape runs its stages". Mappings get the interim; `prices/9999-99-99.yaml` gets `ADOPT_ROWS.other`; `prices/2026-11-27.yaml` (never written) gets `this file is not a regular file that can be read` with no errno.
- **E-3** `test/cli/ledger-adopt.test.ts`.
  - `ROW.interim` text as in E-1.
  - CAP-009 criterion 3: the title becomes "criterion 3: the mappings interim and the prices class". The prices expectation goes from the interim row to `VALUE_MISSING` `field: fx` with the class-fault hint. The loop "no line/field on every error" is now per error: the mapping has neither, the prices error has no line.
- **E-4** `test/cli/cap097-hints.test.ts`.
  - `ROW.interim` text as in E-1.
  - `["prices/2026-01-02.yaml", ROW.interim]` removed from the T1 table.
  - `["prices/2026-01-02.yaml", "[]\n"]` removed from the T4 table. A new case "a ledgered prices/2026-01-02.yaml edited by hand: G2 (T3)" is added.
- **E-5** `test/core/book/cap097-adopt-untracked.test.ts`: `untrackedHint` prices `T1 -> T2`; `modifiedHint` prices `T4 -> T3` (G2). The mappings line is unchanged.
- **E-6** `test/cli/cap097-qe.test.ts`.
  - The prices path leaves the T1 list. A new untracked case `hint: T2, adoptable: true` uses an FX-only valid file.
  - The edited case goes from `hint: T4, adoptable: false`, seed `[]\n`, edit `edited: by hand\n`, to `hint: T3, adoptable: true`, a valid FX seed via `testWrite` and one rate added.
- **E-7** `test/cli/cap105-hints.test.ts` line 160: `["prices/2026-01-02.yaml", T4]` -> `G2`.
- **E-8** `test/cli/doctor-unsearchable.test.ts`: `const MODIFIED_HINT = "restore it from git; ledger adopt cannot record a change to this file"` -> `const G2_HINT = "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt"`, and the line 126 use follows.
- **E-9** `test/cli/positions-diff.test.ts`: a new helper `untrackedAdoptable` (T2). Line 759 `[untracked(...)]` -> `[untrackedAdoptable(...)]`. The shared `untracked` helper is unchanged.
- **E-10** `test/fixtures/cap129/scan-parity.golden.json`: 21 x T4 -> G2 at `prices/2026-10-26.yaml`. No other byte changes.

No C-item applies: `ADOPT_ROWS` is still 12, and the `checkAdoptPaths` parameter is optional. No other existing test was edited.
