---
id: 20261213T171008Z-software-engineer-decision-c20524e6
kind: decision
by: software-engineer
at: 2026-12-13T17:10:08.278Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - branch:grugops/ticket-to-pr-CAP-128
  - 20261213T141600Z-orchestrator-decision-5fbe04eb
  - 20261213T133026Z-tech-lead-decision-668803ba
  - ADR-0014
  - 20261213T133326Z-ba-pm-decision-a40f5bc3
  - 577c5e33
  - 269435ce
  - 38d8c263
supersedes: 
seal: sha256:bd241e324e2dc723c3a35874867624ab3af20109c99d51e945a63bb7503cdb3f
---

# Engineer (cap128-dev): CAP-128 build choices, deviations from plan 668803ba, and the E-1 to E-3 edits for the owner's signature

## Choices
- T1 as planned. No new code, hint or export; `readInstruments` unchanged. The Set is local to `readMaster`.
- T3 pins the read-side scan warning in full: `{code: OUT_OF_BAND_PENDING, message: "FILE_MODIFIED: the file differs from its ledger entry", file: instruments.yaml, hint: "restore it from git; ledger adopt cannot record a change to this file"}`. The criterion 5 writer warning is pinned in full too (no `file`): `nothing was written: changes made outside capdesk are pending` with the doctor hint. Criterion 5 also pins `data: {}`, which the base gives.
- Deviation, criterion 2 read order: the plan named "the positions head missing" as the earlier fault. I removed the head's stored version file. The base answer is `FILE_MISSING` with no `file` and `data.missing`, so the case asserts the code and `data.missing`, not a file name.
- Deviation, prices: `prices set` takes no approval (not gated), so the criterion 5 apply is `prices set FX-A 1.00 --date 2026-11-27 --currency EUR`.
- A fixture book is shared within one test per master (refusals are asserted to leave it unchanged); `tempDir` removes it after each test.
- Docs: each sentence is mid-section at the planned anchors. In the policy section I also named the message in the rules clause, beside the P4 message, because no other section states it. `docs/commands.md` was not prettier-clean at the base, so it was not reformatted.

## E-1 to E-3 (test integrity; the owner signs "CAP-128 E-1..E-3" by name before merge)
- **E-1** (577c5e33) `test/core/positions/import.test.ts:331-370`. Old title `AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book`; new title `a repeated master id: the master read refuses it, no unmapped, an unchanged book`. Old assertions: three `AMBIGUOUS_ID` unmapped rows with `map_command` null, the `add_command`, three `ROW_UNMAPPED` errors with the AMBIGUOUS_ID hint. New: `r.errors` equals [the CAP-128 FILE_MODIFIED] and `r.data` equals `{}`. Setup, the four rows and the snapshot compare are unchanged. Two comment lines were added.
- **E-2** (269435ce) `test/cli/positions-import-rules.test.ts:259-279`. Old title `by %s: ROW_UNMAPPED AMBIGUOUS_ID, map_command null, the fixed hint, OUT_OF_BAND_PENDING, book unchanged`; new `by %s: the master read refuses the repeat (CAP-128 E-2), no unmapped, OUT_OF_BAND_PENDING, book unchanged`. Old: errors `[["ROW_UNMAPPED", 2, HINT_ID]]`, `unmapped[0]` reason AMBIGUOUS_ID, map_command null, add_command a string. New: `body.errors` equals `[REPEAT]`, `body.data` has no `unmapped`. The three rows, `refused()` (exit 2 and the state compare) and the OUT_OF_BAND_PENDING line are unchanged. `HINT_ID` (:246-247) had no other user and was removed; a `REPEAT` constant took its place in the describe.
- **E-3** (38d8c263) the same file :281-298. Old title `a row on a unique id in the same book still maps; the apply is refused by the scan before the row check`; new `a row on a unique id in the same book: the dry run is refused by the master read (CAP-128 E-3); the apply is refused by the scan before the row check`. Dry-run half: `expect(d.code).toBe(0)` changed to `toBe(2)`, and `expect(d.body.errors).toEqual([])` changed to `toEqual([REPEAT])`. The OUT_OF_BAND_PENDING line, the state compare and the apply half are unchanged.
- **Not edited:** the `resolveRows` unit case `test/core/positions/import.test.ts:106-122`.
- No other existing test failed in the single-file set. The full gate is still the proof (not run, see observation).
