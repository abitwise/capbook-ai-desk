---
id: 20261206T112014Z-software-engineer-decision-1db99473
kind: decision
by: software-engineer
at: 2026-12-06T11:20:14.893Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - ADR-0007
  - ADR-0014
  - ADR-0026
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
  - 20261206T102533Z-orchestrator-decision-a2a665f7
supersedes: 
seal: sha256:1acda4a0965e8811d964c406044a9d820e554c0d043295a432bb53aa7ad06502
---

Software Engineer (senior), subtask cap-017-dev, 2026-12-06. Choices made while building CAP-017 on branch grugops/ticket-to-pr-CAP-017 (cut from main 43bc461), against Tech Lead plan 20261206T101624Z-tech-lead-decision-f5ca42ca. The plan was followed; the points below are what the plan left to the engineer, plus two small deviations, each with its reason.

## Left to the engineer by the plan
- Text-mode success lines. Dry run: `head: <id|none>`, `id: <id|none>`, then the `positions diff` lines (or `no changes`). Apply: `id: <id>` and `file: <file>`, or `no changes` on NO_CHANGE. The golden files (test/fixtures/positions/import-account-a.golden.json and .txt) pin them.
- Apply data on NO_CHANGE is `{id: null, file: null}`, the same keys as a write, matching the dry run's `id: null`. No criterion names it.
- Messages (fixed text; only the ADR-0007 cap-017-arch kinds interpolated):
  - CURRENCY_MISMATCH: `the row's currency <ROW> differs from the instrument's currency <MASTER> in the instrument master`, hint `correct the row's currency, or the instrument's currency in the instrument master`. Both are checked `^[A-Z]{3}$` codes.
  - CASH_NEGATIVE: `the cash amount is negative for account <--account> in <CUR>`, no hint. The account comes from argv (ImportInput.account), never the cell.
  - COLUMN_UNKNOWN over 64 code points: `unknown column (name cut to 64 code points)`, reusing cutKey from src/core/policy/schema.ts (the instruments set precedent).
  - FLAG_VALUE_INVALID for --expect-head: `--expect-head must be none or sha256: followed by 64 lowercase hex digits`, hint `pass the dry run's data.head as it is`. For --source: `--source must be 1 to 64 of a-z, 0-9 and -, starting with a letter or digit`. FLAG_MISSING expect-head hint: `pass --expect-head with the dry run's data.head`. No argv text in any of them.
- instrument_draft key order is the ADR-0006 entry order (id, name, type, currency, sleeve, isin, symbol). The instrument cell is not written into the draft, because the draft's `id` stays null (ADR-0007 gf-arch86); the cell is in `identifiers`.
- Header-stage detection: validateRows returns COLUMN_* codes only from the header stage, so any COLUMN_* error means the header stage stopped the check, and the master is not read.

## Deviations, with reasons
- src/cli/commands.ts: the `positions diff` text renderer moved from an inline lambda into a named `diffText(data)` with the same body, so the import dry run prints the same diff lines. Behaviour of `positions diff` is unchanged (its golden test passes).
- docs/commands.md: the new code rows and edited cells are padded by hand to the table's existing column widths. `npx prettier --write docs/commands.md` would reformat 80+ unrelated lines, because the file is not prettier-clean at main 43bc461 (`prettier --check` already fails there). AGENTS.md says format-all is UNKNOWN - verify, so I kept the diff to this ticket.

## Existing-test edits
Only O-1 to O-10, exactly as the plan states them, after prettier. They are in their own last commit (182f3d4). No other existing test file changed, and no assertion was removed or relaxed.

## Files beyond the plan's list
- test/helpers/import-book.ts, a new shared helper for the T4 to T8 tests (book with a master through `instruments set`, CSV rows, runners, the NFR-10 compare). The golden is two fixture files (JSON and text) instead of one. 20 files in all, against the plan's 18. No new dependency.
