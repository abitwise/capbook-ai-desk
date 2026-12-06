---
id: 20261206T075149Z-system-analyst-observation-42969241
kind: observation
by: system-analyst
at: 2026-12-06T07:51:49.805Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-10
  - ADR-0006
  - ADR-0007
  - ADR-0012
  - ADR-0014
  - ADR-0018
  - ADR-0026
  - 20261201T195001Z-tech-lead-decision-d56b6a9f
  - 20261201T195922Z-architect-design-decision-386c2127
  - 20261206T074421Z-orchestrator-decision-1e426c52
supersedes: 
seal: sha256:43522e74dc1b819763d6d8db83483e8dcb1004f790443e9cdf0131177cdbce44
---

System Analyst, task cap-017-sa, 2026-12-06. CAP-017 `positions import`: flows, states, rules, edge cases, gaps against the 27 criteria, open items, exit recommendation.

Basis: the ticket (criteria 1-26 and 30); Tech Lead plan d56b6a9f (context cap-tl-batch8); Architect A-017-1 ruling 386c2127 (gf-arch86); ADR-0006, ADR-0007, ADR-0012, ADR-0014, ADR-0018, ADR-0026; FEAT-003 behaviour table. Code read at main 43bc461 in the clean worktree /tmp/capdesk-batch38. No suite run. This note maps behaviour against the plan. It does not re-plan.

## Verified at main 43bc461
- `src/core/model/shell.ts` holds CAP-122's `quoteArg` and `joinCommand`. `buildScoped` holds the CAP-122 import-origin guard (version.ts).
- `CommandSpec.checkFlags` exists (CAP-021). It runs after `requiredFlags` in usage stage 2 of main.ts. `DECIMAL_INVALID` is registered.
- Registered already: `ROW_DUPLICATE`, `ROW_ACCOUNT_MISMATCH`, `CURRENCY_MISMATCH`, `AS_OF_BEFORE_HEAD`, `NO_CHANGE`, `VALUE_MISSING`, `VALUE_INVALID`, `INPUT_FILE_*`, `VERSION_TOO_LARGE`. Not registered: `HEAD_MOVED`, `ROW_UNMAPPED`, `CASH_NEGATIVE`, the six `CSV_*`/`COLUMN_*` codes. That matches the plan's nine codes (O-1).
- docs/commands.md already lists `positions import` in the `AS_OF_BEFORE_HEAD` and `CURRENCY_MISMATCH` rows.
- `WriteContext` has no head hook yet. The writer runs: NOT_A_BOOK, PROFILE_DENIED, lock, scan, config, approval (group 4), build. The plan's `headCheck` slots in between config and approval.
- `Problem` has no `data` slot: a warning or error can name a value only in `message`, `field`, `file` or `line`.
- `readMaster` checks the schema only, not unique ISIN. `instruments set` refuses a repeated id and a repeated ISIN. `instruments.yaml` cannot be adopted (adopt.ts). Symbols may repeat.
- `validateRows` treats an empty cell as absent. A header-only file passes the CSV, header and rows stages with zero rows.

## Actors
- Owner: runs the command at a terminal, or confirms a dry-run diff and gives the approval text.
- Bookkeeper agent (kit): runs the dry run, quotes the result, passes `data.head` to the apply.
- CLI (`src/cli`): usage checks from argv, resolves `--as-of` (default today), book gate.
- Core: input read, CSV reader, row validation, identifier resolution, scoped build, guarded writer.
- External input: the broker export file, untrusted (L1, L3-L5).

## Flow F1: dry run (`--dry-run`)
1. Usage stage from argv: `FLAG_MISSING account`; `FLAG_VALUE_INVALID source` (pattern `[a-z0-9][a-z0-9-]{0,63}`); positional count. No file opened.
2. Globals: `--as-of` (`AS_OF_INVALID`), `--profile`, approval. An approval here is `APPROVAL_NOT_APPLICABLE`.
3. Book gate as a read: NOT_A_BOOK; the scan gives `OUT_OF_BAND_PENDING` warnings, not errors; config check. No lock. `--profile readonly` is allowed.
4. Row check (one check, group 5): input read, then CSV, header, rows stages; then the 200 cut.
5. Build: read the head, `buildScoped` (AS_OF_BEFORE_HEAD, NO_CHANGE), the write caps (CAP-123).
6. Output: exit 0 with `data.head` (id or `none`), the built id, rows and diff, warnings (`CASH_NEGATIVE`, `NO_CHANGE`, `OUT_OF_BAND_PENDING`). Or exit 2 with the refused-import contract. Nothing written in any case.

## Flow F2: apply (no `--dry-run`)
1. Usage: `FLAG_MISSING account` (requiredFlags), then the `checkFlags` errors: `FLAG_MISSING expect-head` (criterion 12 order) and `FLAG_VALUE_INVALID source`. Their order inside `checkFlags` is the plan's.
2. Globals as F1. Approval accepted because `gated` is true on the apply.
3. Book gate: NOT_A_BOOK, PROFILE_DENIED.
4. Writer under the lock: scan (a pending edit refuses), config, group 3 `HEAD_MOVED`, group 4 `APPROVAL_REQUIRED`, group 5 (F1 steps 4-5, same function), write.
5. Change set on success: `positions/<NNNN>-<id16>.yaml`, `.capdesk/state.yaml`, `imports/<id16>.csv`. One ledger entry, approval items `[{kind: positions, id: <version id>}]` (ADR-0012). The raw file is not an approval item; no ADR-0012 kind exists for it.
6. NO_CHANGE: exit 0, nothing written, no ledger entry, approval recorded nowhere (ADR-0026 gf-arch22 item 4).

## Flow F3: refused import and the owner loop
1. Exit 2 with `errors[]` (at most 200), `data.unmapped[]`, `data.retry_command`, `data.errors_total`.
2. The owner fills `instrument_draft` into `.capdesk/scratch/instruments-add.yaml`, runs `add_command`, then the `instruments set` apply.
3. Or the owner uses `map_command`. Until CAP-018 lands it exits 2 `FLAG_UNKNOWN` (accepted interim).
4. The owner runs `retry_command`. Each round can reveal faults hidden behind earlier ones (see E10, E11).

## Flow F4: first import
`state.yaml` positions head is null. The dry run gives `data.head: none`. The apply with `--expect-head none` writes `positions/0001-<id16>.yaml` with `parent: null` (criterion 30).

## State transitions (book, per scoped account A)
| From | Input | To |
|---|---|---|
| no positions head | apply, `--expect-head none`, rows pass | V1, parent null, A.as_of = d |
| any head H | apply, `--expect-head` not equal to H (or `none` on H, or H on no head) | unchanged, `HEAD_MOVED` |
| head H, A absent | apply, rows pass | V(n+1), A added with as_of d, other accounts carried byte-identical |
| head H, A.as_of = a | d < a | unchanged, `AS_OF_BEFORE_HEAD` |
| head H, A.as_of = a | d = a, rows equal as stored strings | unchanged, `NO_CHANGE` warning, exit 0 |
| head H, A.as_of = a | d = a with rows changed, or d > a | V(n+1), A rows replaced whole, A.as_of = d |
| any | any row-check failure | unchanged, exit 2 |
Top-level `as_of` of the new version is d, even when d is before the parent's top-level `as_of` (another account imported later). No M0 rule reads it for order.

## Inputs and outputs
- Inputs: file (as given, read once, at most 1048576 bytes); `--account` (any non-empty string, exact); `--source`; `--as-of`; `--dry-run`; `--expect-head`; `--approval` or `--approval-file`.
- Stored position row: `{account, instrument: <resolved master id>, quantity, cost_basis, currency}`, figures as written. ISIN and symbol are not stored. Cash row: `{account, currency, amount}`.
- `origin`: `{kind: import, account: --account, file: sha256 of the bytes read, format: csv, source: --source or generic}`.
- Row-check refusal `data` key set: `unmapped`, `retry_command`, `errors_total`, on every row-check refusal including an input-file, CSV or header fault. No other refusal carries `errors_total` (criterion 19).

## Rules confirmed (no new rule)
- Row check order: input read alone; CSV stage stops at its first fault (field-count faults all listed); header stage lists every `COLUMN_*`; rows stage carries each row to its first failing step: cells, resolution, then `CURRENCY_MISMATCH` and `ROW_DUPLICATE` among resolved rows.
- `errors[]` order: stage order, then line order in the rows stage (criteria 7, 9, 13). Inside one row's cells step, header column order (rows.ts).
- Zero is `^-?0(\.0+)?$` (ADR-0026 sign rule). So `-0`, `-0.0` and `-0.00` give no `CASH_NEGATIVE`.
- `ROW_DUPLICATE`: a third repeat names the first row's line too, not the second.
- `HEAD_MOVED` beats `APPROVAL_REQUIRED`; `APPROVAL_REQUIRED` beats any row fault on the apply (FEAT-003 row "apply without an approval").

## Edge and error cases (derived; each holds on dry run and apply unless noted)
- E1. `AMBIGUOUS_ISIN` cannot arise in a ledgered book: `instruments set` refuses a repeated ISIN, and the master cannot be adopted. It arises only on a dry run over a pending out-of-band master edit, because the read gate only warns. The apply is stopped by the scan first. Test it at core level (the plan's T4 does).
- E2. A broken or missing master or positions head is reachable on the dry run only, for the same reason. The import's result for it is not stated (open item B8).
- E3. `--account ""`, `--source ""`, `--expect-head ""`: main.ts gives one `FLAG_VALUE_INVALID` per empty flag. `checkFlags` must skip empty values. Otherwise criterion 26 (empty `--source`: exactly 1 error) fails. An empty `--expect-head` must not also give `FLAG_MISSING`.
- E4. A cell that differs from a master id only by case or whitespace is `NOT_IN_MASTER`. Cells are never trimmed or folded.
- E5. A header-only file (or a file whose rows are all valid for A and zero in number) builds a version that removes every row of A, or adds A with no rows. No criterion covers it (open item B2).
- E6. Two unmapped rows with the same identifier give two `data.unmapped[]` entries with identical drafts. Duplicates are checked only among resolved rows, so `ROW_DUPLICATE` appears only on the retry round.
- E7. A row with a cell fault that duplicates a valid row is not a duplicate in this round. Fixing the cell reveals `ROW_DUPLICATE` next round (ADR-0026, as designed).
- E8. A row can carry both `CURRENCY_MISMATCH` and `ROW_DUPLICATE` (same step). Their order inside the row is not stated.
- E9. The same raw file at a later as-of writes a new version and re-presents the existing `imports/<id16>.csv` with identical bytes; the writer's immutability check allows it.
- E10. Different raw bytes with the same rows at the same as-of give `NO_CHANGE`; the new file is not stored.
- E11. Figures written differently (`12.5` vs `12.50`) are a change, not `NO_CHANGE` (string compare; open since gf-arch22, BA/PM before M7).
- E12. A relative file argument with `--book` elsewhere gives a `retry_command` that does not reproduce the call, because `--book` is dropped and the file is kept as given (plan decision, accepted). The owner runs the retry from the book directory.
- E13. The file changes between the dry run and the apply (outside a run): the apply stores the new bytes. Only the head binds the two (open item A5).
- E14. A `--source` absent is `generic` and is not written into `retry_command`. A given `--source` is.
- E15. `--as-of` far in the future (a typo) is accepted. Every later import of that account with a true date is then `AS_OF_BEFORE_HEAD` (open item A4).
- E16. Criterion 25: when the book has a policy head, the test's sleeve must be a policy sleeve, or `instruments set` gives `SLEEVE_UNKNOWN`.

## Gaps against the criteria
- G1. `AS_OF_BEFORE_HEAD` on the import has no criterion. ADR-0014 lists it under "Tests needed", FEAT-003 has a row, and docs/commands.md lists `positions import` for it. Its place: group 5, after the row check (inside `buildScoped`), so a file with row faults and an early as-of gives only the row faults.
- G2. The `NO_CHANGE` dry run without `--run` has no criterion. Criterion 5 covers the apply; the `--run` half is CAP-050's.
- G3. `field` of `ROW_UNMAPPED` and of `ROW_DUPLICATE` is not named by the ticket, ADR-0007 or the plan. gf-arch86 left it to the plan, and the plan does not name it.
- G4. Whether a refused import carries `CASH_NEGATIVE` warnings is not stated. ADR-0018 decision 4 says a refused batch carries none (the precedent for CAP-020).
- G5. Warning order on a success is not stated (`CASH_NEGATIVE` against `NO_CHANGE`, and `OUT_OF_BAND_PENDING` on the dry run).

## Open items for the Architect (In Design)
- A1 (blocks development). Identifier resolution with more than one identifier on a row. ADR-0006 and ADR-0014 give the order (instrument cell, saved mapping and `--map`, unique ISIN, unique symbol) but not:
  - (a) fall-through: an `instrument` cell not in the master, or an ISIN not in the master, while a later identifier resolves. Mapped by the later identifier, or `ROW_UNMAPPED`?
  - (b) disagreement: two identifiers each resolve, to different instruments. First in order wins silently, or a refusal (a new code)? FR-02 and invariant 6 forbid guessing.
  - (c) `reason` when identifiers fail differently (an ISIN not in the master, a symbol matching two). Which reason, and therefore which `--map` kind in `map_command`?
  No criterion pins any of these, and each changes stored data.
- A2 (blocks development). Book and cell text in messages. Criterion 6 asks the `CURRENCY_MISMATCH` message to name both currencies; criterion 15 asks the `CASH_NEGATIVE` message to name the account and the currency. ADR-0007 gf-arch15 allows only numbers, codes, flag and column names and the file argument in `message`. The CAP-021 `CURRENCY_MISMATCH` messages name no currency. `Problem` has no `data` slot. Rule needed: allow pattern-checked currency codes and the `--account` argv value in these messages, or move them to `data` and reword the criteria.
- A3 (non-blocking). ADR-0026 gf-arch22 item 4 says a `NO_CHANGE` dry run returns "its usual data". The plan returns `id: null` and `diff: null`. Confirm, or return an empty diff.
- A4 (non-blocking, cross-command). A future `--as-of` locks an account against later true dates, with no M0 recovery but a later date. A clock check touches ADR-0002 determinism. Record a rule or an accepted residual.
- A5 (non-blocking). Outside a run, a file edited between the dry run and the apply is applied unseen. Inside a run, `VERDICT_REQUIRED` by content hash catches it (CAP-050). Record as an accepted residual or bind the apply to the dry run's built id.

## Open items for BA/PM (criteria wording; no Architect ruling needed unless noted)
- B1. Add a criterion for G1 (`AS_OF_BEFORE_HEAD`, exit 2, book unchanged, dry run and apply; and its absence on an equal date).
- B2. Empty import (E5): accept, with the diff showing every row of the account removed, or refuse. FEAT-003 says the next import replaces the account's rows whole, which reads as accept. A refusal needs a new code (Architect). Either way, add a criterion.
- B3. `--expect-head` on a dry run: ADR-0007 gf-arch10 says the ticket owning the flag states the condition. Options: `FLAG_NOT_APPLICABLE field: expect-head` (ADR-0007 gf-arch8), or accepted and ignored. Not stated today.
- B4. Malformed `--expect-head` (neither `none` nor `sha256:<64 lower hex>`, for example an id16 copied from a file name): under the plan's byte compare it is `HEAD_MOVED`, whose hint misleads. ADR-0007 names `FLAG_VALUE_INVALID` for a malformed flag value. State which.
- B5. G2, G4 and G5: add the `NO_CHANGE` dry-run case; state `CASH_NEGATIVE` on a refusal (recommend none, as ADR-0018); let the plan pin warning order.
- B6. E2 (dry run over a broken master or head): state that the `FILE_*` error is the only error and whether `data.errors_total` is present. A cash-only file does not need the master; state whether it still reads it.
- B7. G3: let the Tech Lead name `field` for `ROW_UNMAPPED` and `ROW_DUPLICATE`, and the order of E8.

## Test hints (no rule change)
- Add `-0.00` beside `-0` in criterion 15.
- Criterion 26: empty `--source` must give exactly one error (E3).
- Criterion 3: assert approval `items` equal `[{kind: positions, id: <version id>}]`.
- Compliance C5: the file path as given appears in `data.retry_command` and `map_command` (output only). Criterion 26 checks the version, `state.yaml` and the ledger. Whether a stored run artifact can quote a dry-run result is `UNKNOWN - verify` (Compliance Officer).

## Hold
CAP-017 holds at In UAT until CAP-123 is on local main (unchanged).

## Exit recommendation
In Design. The flows, states and edge cases are mapped. A1 and A2 are behaviour rules the ADRs leave open, and each changes stored data or the public output contract, so the Architect rules them before development. B1 to B7 then go to BA/PM as criteria edits; B2 may need the owner. Not Ready for Dev yet.
