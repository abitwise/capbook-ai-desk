---
id: 20261201T134720Z-tech-lead-decision-7dd271de
kind: decision
by: tech-lead
at: 2026-12-01T13:47:20.975Z
verified_by: 
confidence: high
refs:
  - CAP-021
supersedes: 
seal: sha256:66946d9130c880e76eeac3d4df1d6bf245775c5d5a5e007e7934a84096967636
---

Tech Lead plan, CAP-021 (`prices set` for manual closes and FX), subtask cap-tl-batch4, 2026-12-01. Planned against local main 2f28161 (not pushed), with `git show`/`git grep` only: no worktree, no probe, no suite. Inputs: the ticket; ADR-0006 "Prices and FX"; ADR-0011 gf-arch53 (A2, prices class); ADR-0026 (CURRENCY_MISMATCH row, gf-arch13 sign rule, gf-arch22 item 4); ADR-0015; ADR-0002 rule 5; ADR-0007 gf-arch10; FEAT-004; the gf-arch53 notes c94095d0 and 405efcac; CAP-007's writer and CAP-010's master read at 2f28161.

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 11 (F1 2, F2 2, F3 2, F4 1, F5 2, F6 2). Rules fired: **mapping 2 (F2 = 2): not dispatchable**; 6 (sum 8-12); 7 (F3 = 2). After E1 to E5 below are ruled: F2 1, sum 10, still senior. Not XL; one PR, about 13 files. **Recommended move: Ready -> In Design** (the Orchestrator's move; one Architect subtask for E1 to E5). The ticket says size S. A write check and a first prices reader read as M, so BA/PM re-sizes it after the design.

## Dependencies at 2f28161
- CAP-007: Done. `applyChanges` (writer.ts:415) and `applyChangesOrUnchanged` (:430) are on main. `prices set` is not gated (ADR-0012), so it passes no approval.
- CAP-010: on local main (batch 33, In UAT). `readInstruments` (src/core/instruments/master.ts:61) returns only `{id, sleeve}` (:45-49, :108-115). `CURRENCY_MISMATCH` needs the master `currency`, so master.ts gains `currency` on `Instrument`. That is additive: test/core/instruments/master.test.ts:50-53 pins only the empty list and :71-77 projects id and sleeve, so no assertion moves. CAP-011 edits the same file.
- Codes on main: `FLAG_VALUE_INVALID` :13, `FLAG_MISSING` :14, `CURRENCY_MISMATCH` :37, `NO_CHANGE` :64, `VALUE_INVALID` :87, `INSTRUMENT_UNKNOWN` :88. Not on main:
  - `PRICE_CONFLICT`, which this ticket registers (or CAP-086, if it lands first; ADR-0011 gf-arch53);
  - `DECIMAL_INVALID`, which is only a CSV-local type (src/core/positions/csv.ts:13) and is not in CODES.
- Helpers on main: `isIsoDate` (src/core/model/date.ts:9); `isDecimalString` (src/core/model/num.ts:59-64, pattern `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`, no length cap); `readBookFile` + `VERSION_FILE_MAX_BYTES` (book/read.ts); `parseBook`, `stringifyBook` and `parseWork` (model/yaml.ts).

## Design items for the Architect (why F2 = 2)
- **E1, the price-file bound (ADR-0011 gf-arch53 A2).** The rule asks this plan to check that "the largest file `prices set` can write for one date fits the bound", with the Architect to confirm. **It does not fit, and no finite read bound can.**
  - (a) A value's length is unbounded: `isDecimalString` has no length cap. Repeated calls each add an entry of any size, up to argv's per-argument limit (about 128 KiB on Linux).
  - (b) FX pairs are not bounded by the master: any two currency codes make a pair.
  - (c) Closes are at most one per master instrument. At the master limit (205676 entries), minimal close entries alone come to about 15 MB (about 75 bytes each in block form; an estimate, `UNKNOWN - verify`).
  - (d) A file under 16777216 bytes may still be over `PARSE_WORK_MAX`: cash-only position versions bind at 14.56 MiB.
  - ADR-0011's fallback, "the bound is raised by an amendment", cannot fit an unbounded file. The Architect rules the write side, the CAP-072 principle as ADR-0006 "The write cap" and ADR-0026 gf-arch76 did:
    - a byte check and a P4 check on the built prices file (code, messages, hint, place in the order), and/or a value grammar bound (most digits);
    - whether this needs an owner item, because it narrows what `prices set` accepts, as U1 did;
    - whether the prices file joins NFR-15's target list. If it does, this ticket gets a heavy child.
- **E2, the `<pair>` form.** No ADR, FEAT-004 or ticket text fixes it. ADR-0006 gives only `fx: [{base, quote, rate, source}]`. The Architect rules:
  - the CLI spelling. For example `USD/EUR`: `/` is outside the instrument id pattern (master.ts:27), so it cannot clash with an id, while a 6-letter `USDEUR` could;
  - which side is base and which is quote, and what `rate` means (1 base = rate quote);
  - what `--currency` means for a pair (equal to quote, or refused), and whether `CURRENCY_MISMATCH` applies;
  - the code and `field` for a malformed pair, or base equal to quote;
  - the sort key of `fx[]`.
- **E3, a value that is not a decimal string** (`abc`, `1,5`, `1e3`). ADR-0002 rule 5 requires the pattern. ADR-0026 gf-arch13 checks a figure against the pattern first (`DECIMAL_INVALID`), then its sign. The ticket names only `VALUE_INVALID` for 0 or less. Rule: register `DECIMAL_INVALID` here (one more owner line in codes.test.ts), or use `VALUE_INVALID` with a pattern message.
- **E4, an identical re-set.** The test notes say it is a no-op, not a conflict. Two questions:
  - does it give the `NO_CHANGE` warning with no file, no ledger entry and no commit (`applyChangesOrUnchanged`; ADR-0026 gf-arch22 item 4 names only `policy set`, `instruments set` and `positions import`)?
  - is "identical" byte-equal decimal strings (`101.25` vs `101.250`)?
  ADR-0011 stage 7 compares "the way `prices set` compares a re-set", so CAP-086's prices class inherits the answer.
- **E5, the read of an existing prices file.** CAP-021 is the first reader. This plan decides the bound, as ADR-0011 lets it: `VERSION_FILE_MAX_BYTES`, imported, through `readBookFile`, and a parameter so a test can pass a small value (A2 third bullet). The fault rows need fixed text, as ADR-0009's `unknowns.yaml` table does: `FILE_MODIFIED`, `file: prices/<date>.yaml`, for not regular, too large, cannot be read, not UTF-8, P4, not YAML, and schema. They also need the place of that read in the order. The Architect gives the rows.
- Route: one Architect subtask for E1 to E5. BA/PM then words any new criterion (the E1 refusal, the E2 pair cases, E3, E4) and re-sizes.

## Decided here (within the plan)
- `field` names (ADR-0026 gf-arch22 precedent): `instrument` for the first positional, `value` for the second; `date` and `currency` as `FLAG_MISSING` already uses. E2 may name the pair form's field.
- `--date` is checked with `isIsoDate`; an invalid date is `FLAG_VALUE_INVALID` (`field: date`), from argv, before the book opens. The same parser names the file (ADR-0011 stage 1). `--currency` must match `^[A-Z]{3}$`, otherwise `FLAG_VALUE_INVALID` (`field: currency`). The Architect confirms both in the E round.
- Group 5 order:
  1. the master read (a fault is the sole error, ADR-0026 C5);
  2. instrument lookup (`INSTRUMENT_UNKNOWN`, `field: instrument`; the currency check is then skipped);
  3. value: pattern (E3), then sign (`VALUE_INVALID`, `field: value`, message stating the range);
  4. currency (`CURRENCY_MISMATCH`, `field: currency`);
  5. the existing file read (E5);
  6. `PRICE_CONFLICT` (exactly 1 error, no `--correct` in message or hint), or the re-set (E4);
  7. build, then the write checks (E1), then write.
  Faults at steps 2 to 4 are listed together in that order; each criterion 3 case has 1.
- `prices/<date>.yaml` is written through `stringifyBook` as `{closes, fx}`, `closes` sorted by `instrument` with `byCodeUnit`, `source: manual`, values as the given decimal strings (ADR-0002 rule 5). `fx` sorting is per E2.

## Dev tasks (after the design; red first)
- T0. Branch from local main after CAP-011 merges (R2). Re-measure the owner lines.
- T1. Registry and docs: `PRICE_CONFLICT` (and `DECIMAL_INVALID` per E3) in `src/core/codes.ts` and `docs/commands.md`. The codes table rows of `CURRENCY_MISMATCH`, `INSTRUMENT_UNKNOWN` and `VALUE_INVALID` gain `prices set`. Add a `### prices set` section.
- T2. master.ts: `currency` on `Instrument` (additive). Test: a valid list returns each currency.
- T3. Core `src/core/prices/set.ts` with `test/core/prices/set.test.ts`:
  - add a close to an absent file and to an existing one (sorted, other entries byte-identical);
  - a different value is `PRICE_CONFLICT`; the re-set per E4;
  - unknown instrument; 0 and -1; a currency mismatch;
  - the E1 checks with an injected small bound; the E5 read faults with a small bound;
  - the FX cases per E2.
- T4. CLI `pricesSetCommand` in `src/cli/commands.ts` (positionals 2, `requiredFlags: ["date", "currency"]`, `mutates: true`, not gated, opens the book). Test in `test/cli/prices-set.test.ts`:
  - criterion 1 (file content, 1 ledger entry, 1 commit);
  - criterion 2 (with `--json`: exactly 1 error, no `--correct`);
  - criterion 3 (each case 1 error with its code and field; -1 after `--`);
  - criterion 4 (`FLAG_MISSING` date, then both in order date then currency; the empty value);
  - `readonly` gives `PROFILE_DENIED`.
  Every refusal asserts hashes, the ledger count and HEAD unchanged.
- T5. If E1 adds the prices file to NFR-15: `test/cli/prices-heap.test.ts` on HEAVY_TEST_FILES (vitest.config.ts:8-21), with a child at `--max-old-space-size=1536` and the largest accepted file.
- T6. Gates as AGENTS.md.

## Scores
- F1 = 2, about 13 files:
  - src and docs: `src/core/prices/set.ts`, `src/core/instruments/master.ts`, `src/core/codes.ts`, `src/cli/commands.ts`, `docs/commands.md`;
  - tests: `test/core/codes.test.ts`, `test/cli/book.test.ts`, `test/core/prices/set.test.ts`, `test/cli/prices-set.test.ts`, `test/core/instruments/master.test.ts`;
  - with E1: `test/cli/prices-heap.test.ts`, `vitest.config.ts`;
  - `test/cli/stderr-lines.test.ts` only if a `refusalText` is added.
- F2 = 2. E1 to E5 are open; E1 and E2 are structural.
- F3 = 2. Tags: data writes (a prices file, ledger, commit); money (closes and FX rates feed every valuation); public interface (a command and a code); test integrity (registry pins).
- F4 = 1. Precedents: `setPolicy`/`plan` (commands.ts:149, :226), `applyChangesOrUnchanged`, `readInstruments`. New: an additive merge into a dated file.
- F5 = 2. Core, the in-process CLI, git and ledger assertions, and likely a heavy child (E1).
- F6 = 2. Shared contracts: the code registry and docs table; the master reader's `Instrument` (check.ts:76, CAP-011, CAP-017, CAP-022); the prices file format, read by CAP-022 and CAP-086.

## Owner items at 2f28161 (re-measure after CAP-011 merges)
- `test/core/codes.test.ts`: the :147 title; :157 `toHaveLength(64)` -> 65, plus 1 with `DECIMAL_INVALID` (and plus 2 more if CAP-011 is first: 67 or 68); the :158-171 union. The :294-300 warnings list does not move unless the design adds a warning.
- `test/cli/book.test.ts`: the :155-170 projection gains `["prices set", true, true]`; the :212-217 `mutates` names gain `"prices set"`.
- No other assertion is expected to move. Any other line goes to the owner by name.

## Dropped, floor, risks
- Dropped: `--correct`/`--reason` (CAP-045); the price provider (FEAT-017); the prices adopt class (CAP-086); a dry run (none is specified); gating.
- Floor: NFR-10 (exit 2, 0 bytes changed on every refusal); NFR-08 (no network in src/core); the core never writes a prices file its own read refuses (E1); determinism (sorted, decimal strings kept, no clock); synthetic fixtures; no skip.
- R1: the E1 ruling may narrow what `prices set` accepts, which may need an owner item, as U1 did.
- R2: file conflicts with CAP-011 (master.ts, codes.ts, cli/commands.ts, docs, codes.test.ts, book.test.ts). Build after CAP-011 merges, or rebase onto it.
- R3: CAP-010 is In UAT on an unpushed main.
