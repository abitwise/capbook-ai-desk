# ADR-0026: Codes for the remaining M0 refusals

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0007 (code list), ADR-0008 (`context` for a pair with no builder), ADR-0011 (`ledger adopt` with no pending finding) and ADR-0014 (duplicate rows and row currency, which its Consequences left open). Names the codes the System Analyst listed as "resolved as behaviour, error code still unnamed (Architect)" (context `gf-analysis2` note 20261127T221916Z-system-analyst-observation-947f93be, carried in `gf-analysis3` note 20261127T222636Z-system-analyst-observation-c6ef7519).

## Context

BA/PM decided several refusals (context `gf-tickets`) and the ADRs fixed others, but no code was named for them. ADR-0007 requires every error to carry a stable `UPPER_SNAKE` code. CAP-006 keeps the code registry and `docs/commands.md`, and its test fails when the two differ. NFR-10 requires every validation failure to exit 2 with the book unchanged.

## Decision

Every code below exits 2 and leaves the book unchanged (NFR-10). Each goes into the CAP-006 registry and `docs/commands.md`. "Reused" means the code already exists, and this ADR extends where it applies.

| Refusal | Code | Commands | Detail |
|---|---|---|---|
| Two rows of one import resolve to the same holding: the same instrument (position rows) or the same currency (cash rows) in the scoped account | `ROW_DUPLICATE` | `positions import`, dry run and apply | One error per repeated row, with `line`, naming the line of the first row. Checked after identifier resolution, so two rows with different identifiers for one instrument are duplicates. Part of the ADR-0007 refused-import contract: every failing row is listed, and nothing is written. |
| A row whose `account` differs from `--account` | `ROW_ACCOUNT_MISMATCH` | `positions import` | One error per such row, with `line` and `field: account`. Same contract. |
| A row's currency differs from the instrument's master currency | `CURRENCY_MISMATCH` (reused, ADR-0018) | `positions import` | `line`, `field: currency`. Same contract. |
| A price's `--currency` differs from the instrument's master currency | `CURRENCY_MISMATCH` (reused) | `prices set`, with or without `--correct` | `field: currency`. |
| `init` in a directory that already holds `.capdesk/` | `BOOK_EXISTS` | `init` | Names the directory. Checked before `INIT_TARGET_NOT_EMPTY`, so an existing book gets the clearer message. |
| `init` in a directory that is neither empty nor only an empty git repository (CAP-007) | `INIT_TARGET_NOT_EMPTY` | `init` | Names the directory and the entries found, sorted with `byCodeUnit` (ADR-0002), `.git` excluded. |
| `--book`, or the working directory by default, is not a book | `NOT_A_BOOK` | every command except `init`, `--version` and `--help` | A directory is a book when `.capdesk/ledger.jsonl` exists. A missing directory is also `NOT_A_BOOK`. Names the directory. No upward search (ADR-0007). |
| A command needs the position head and there is none | `POSITIONS_HEAD_NONE` | `compute`, `render` of a block whose inputs include `positions` (ADR-0010), a `context` builder whose required sections need computed state | Hint: load positions with `positions import`. |
| A command needs the policy head and there is none | `POLICY_HEAD_NONE` | the same commands, for `policy` | Hint: `policy set`. When both heads are missing, both errors are listed. |
| The same bytes submitted twice in one run and kind | `ARTIFACT_DUPLICATE` | `artifact submit` | ADR-0023. |
| A second artifact of one kind in a run without `supersedes` | `SUPERSEDES_REQUIRED` | `artifact submit` | ADR-0023. |
| `ledger adopt` of a path that has no pending finding | `NOTHING_TO_ADOPT` | `ledger adopt` | One error per such path, with `file`. Adopt stays all-or-nothing (ADR-0011), so nothing is adopted. |
| `context` for a role and workflow pair that has no pack builder | `PACK_UNDEFINED` | `context` | Names the role and the workflow, and lists the workflows that role's builder serves (ADR-0008 builders are code). An unknown role is the same code with an empty list. This confirms the proposed exit 2. |
| A `--subject proposal:<id16>` that is not a proposal of the run named by `--run` | `PROPOSAL_NOT_IN_RUN` | `context` | ADR-0025. |

**What these do not change.**
- `run start` with no heads, as at setup, is not refused. The manifest records `null` for the missing version ids (ADR-0013).
- Refusing `compute` with no policy head is an Architect default, because `compute`'s inputs include the policy head (FEAT-004 behaviour). The System Analyst left that behaviour to BA/PM. If BA/PM decides `compute` should answer without a policy, the code goes unused and nothing else moves.

## Alternatives

- **One generic `INPUT_INVALID` code for all of these.** Rejected. Agents branch on `errors[].code` (ADR-0007), and the hint differs per case.
- **A new `PRICE_CURRENCY_MISMATCH` for `prices set`.** Rejected. It is the same rule as ADR-0018's (an amount in a currency other than the instrument's), and one code is easier to document.
- **Merge rows that repeat a holding, by summing them.** Not chosen here. BA/PM decided to refuse them. Brokers that export one row per lot would need a merge, which a later source adapter can do before rows reach the mapper.
- **`init` on an existing book as a no-op.** Rejected. BA/PM decided to refuse it. A silent success would hide a mistyped path.

## Consequences

- FEAT-001, FEAT-003, FEAT-004, FEAT-005 and FEAT-006 can replace each `UNKNOWN - verify` code cell with these names. The FEAT behaviour tables are the System Analyst's.
- Tickets:
  - CAP-006 (registry and `docs/commands.md`);
  - CAP-007 (`BOOK_EXISTS`, `INIT_TARGET_NOT_EMPTY`, `NOT_A_BOOK`);
  - CAP-016 and CAP-017 (`ROW_DUPLICATE`, `ROW_ACCOUNT_MISMATCH`, `CURRENCY_MISMATCH` on rows);
  - CAP-021 (`CURRENCY_MISMATCH` on `prices set`);
  - CAP-022 and CAP-030 (`POSITIONS_HEAD_NONE`, `POLICY_HEAD_NONE`);
  - CAP-009 (`NOTHING_TO_ADOPT`);
  - CAP-026 (`PACK_UNDEFINED`).
- Tests: each code with the NFR-10 byte compare. For `ROW_DUPLICATE`, also two identifiers resolving to one instrument, and a file that has both duplicate and unmapped rows, where every failing row is listed.

## Rollback

Codes are additive until M7. Renaming one before M7 means updating the registry, `docs/commands.md`, the kit files and the golden files in the same change. Supersede this ADR.
