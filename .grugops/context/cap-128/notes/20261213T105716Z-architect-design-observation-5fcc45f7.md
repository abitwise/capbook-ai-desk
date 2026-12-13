---
id: 20261213T105716Z-architect-design-observation-5fcc45f7
kind: observation
by: architect-design
at: 2026-12-13T10:57:16.117Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-017
  - CAP-022
  - CAP-023
  - ADR-0006
  - ADR-0009
  - ADR-0011
  - ADR-0026
  - c40002d3
  - 20261206T203938Z-architect-design-observation-89d841d0
  - 20261213T134500Z-orchestrator-decision-1f638b7d
supersedes: 
seal: sha256:a4a08ac8ebb7d648957c6e91d5d26f657e4ce1fcdb69c3a8ecb32be46738bbde
---

# Architect: CAP-128 code read at local main c40002d3 (the evidence behind the ruling; answers the ticket's two UNKNOWN - verify items) (task cap-128-arch)

Code read only, at local main c40002d3, which equals grugops/planning. No probe, no test run, no code change (Orchestrator stop conditions, note 1f638b7d). The probe figures are note 89d841d0's (context `cap-022`, at c0900a9).

## The master readers at c40002d3
- `readMaster` (`src/core/instruments/master.ts`): file read, UTF-8, YAML (P4, aliases), then `z.array(instrumentEntry)`. Each fault is one `FILE_MISSING` or `FILE_MODIFIED`, `file: instruments.yaml`, with a fixed message. There is no unique-id check. `readInstruments` maps its entries to `{id, sleeve?}`.
- Callers:
  - `src/core/compute/command.ts:82` (`readInstruments`). `sleeveOf` is built with `Map.set` over held ids that have a sleeve, so the last such entry wins.
  - `src/core/policy/check.ts:100` (`readInstruments`, no draft) and `:108` (`readMaster`, with `--instruments`). This is S4 C5: a master fault is the only error.
  - `src/core/instruments/set.ts:588` (`build`, step 1, before `unknowns.yaml`, the policy head and the draft).
  - `src/core/prices/set.ts:86` (`masterCurrency`, `entries.find`, so the first entry).
  - `src/core/positions/import.ts:335`. This runs after the CSV header stage and the row validation. A master fault returns `{errors: master.errors, data: {}}`.
- No other reader parses `instruments.yaml`. `doctor` and the scan hash it, and `ledger adopt` refuses it by path.

## Why a repeated id always comes with OUT_OF_BAND_PENDING
- `init` writes and ledgers `instruments.yaml` as `[]` (`src/core/book/init.ts:56`). It is in the scan's core set (`src/core/book/scan.ts:80`).
- `instruments set` never writes a repeat (below). So a master with a repeated id differs from its ledger entry, and the scan reports a blocking `FILE_MODIFIED` finding.
- Reads: `bookGate` (`src/cli/main.ts:172-203`) turns each blocking finding into an `OUT_OF_BAND_PENDING` warning. Those warnings come before the command's own, and they are kept when the command refuses (`main.ts:455`, `:472`).
- Writes: `onLocked` step 2a (`src/core/book/writer.ts:352-365`) refuses on the finding before the build callback runs.

## UNKNOWN 1: does `instruments set --dry-run` refuse on its repeated-id check when the book master already repeats an id? Answer: no (code read, not probed)
- The check at `set.ts:321-334` ("the instrument id repeats [i].id") runs over the draft's entries only. The ticket calls it a check on the merged master, which it is not.
- `mergeMaster` (`set.ts:399`) carries every book entry whose id the draft does not name. With a draft that does not name FX-A, both FX-A entries are carried. The stable sort keeps them in file order.
- The self-parse in `plan()` checks only the schema.
- So the dry run answers exit 0 with a plan whose master would repeat FX-A. With M3 or M4, `syncUnknowns` may also list FX-A's sleeve gap from the entry that has no sleeve.
- With a draft that names FX-A, `mergeMaster` drops both book entries. That shows a repair, but the apply is refused at step 2a.
- Under R1 both paths refuse at step 1 with the one `FILE_MODIFIED`.

## UNKNOWN 2: does any `prices set` path reach `masterCurrency` before the scan refuses? Answer: no (code read)
- `prices set` has no dry run (`src/core/prices/set.ts:248`, the `setPrice` comment).
- `planPrice`, and so `masterCurrency`, runs only inside `applyChangesOrUnchanged`'s build callback. That callback runs after the step 2a scan, the config check, the head check and the approval check (`writer.ts:340-385`).
- Over a master with a repeated id, the scan refuses first. The first-entry pick is unreachable at c40002d3, and it stays unreachable under R1.

## Criterion 5 codes for `instruments.yaml` (from the code, to be confirmed at the base in tests)
- A write over the edited master is refused at step 2a with the scan finding as the error: code `FILE_MODIFIED`, `file: instruments.yaml`. The probe's read warning text was `FILE_MODIFIED: the file differs from its ledger entry`, which is `<finding code>: <finding message>` (`readWarning`, `main.ts:206`). So the error message is `the file differs from its ledger entry`.
- `warnings[]` then ends with the writer's `OUT_OF_BAND_PENDING` (`writer.ts:363`).
- Under R1 the read error and this write error share the code and the file. They differ in message.

## Existing tests that build a master with a repeated id
- CAP-017 only:
  - `test/core/positions/import.test.ts:106` (the `resolveRows` unit case) and `:331` (a dry run on a book);
  - `test/cli/positions-import-rules.test.ts:245-301` ("G-2: a repeated master id").
- A heuristic scan of the other master-writing test files found no repeated master id:
  - the heap children generate index-based ids;
  - the only hit was a duplicate key in a policy file, `test/cli/policy.test.ts`, which is not a master.
- This scan is not proof. The full gate is.

## CAP-023 (task cap-023-tl plan, note in context `cap-023`)
- T1 adds `readHeldInstruments(root, held)` beside `readInstruments`. It "returns readMaster's single fault, unchanged", and on a repeated id each dimension takes the last entry that carries that map. The plan says CAP-128 replaces that rule.
