# ADR-0026: Codes for the remaining M0 refusals

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0007 (code list), ADR-0008 (`context` for a pair with no builder), ADR-0011 (`ledger adopt` with no pending finding) and ADR-0014 (duplicate rows and row currency, which its Consequences left open). Names the codes the System Analyst listed as "resolved as behaviour, error code still unnamed (Architect)" (context `gf-analysis2` note 20261127T221916Z-system-analyst-observation-947f93be, carried in `gf-analysis3` note 20261127T222636Z-system-analyst-observation-c6ef7519).

Amended 2026-11-27 (Architect/Design, subtask gf-arch8), answering System Analyst SA-Q40 and SA-Q41 (context `gf-analysis4`). Adds two sections below the table, "Where `NOT_A_BOOK` sits in the refusal order" and "Which M0 pack builders refuse on a missing head". Amends ADR-0024 rule 2 (the refusal order gains a first step) and ADR-0008 (builders). No new code.

Amended 2026-11-27 (Architect/Design, subtask gf-arch10), answering System Analyst SA-Q44 (context `gf-analysis5`): the refusal order below gains the config check (`CONFIG_INVALID` and the config field codes, ADR-0020), placed after the step 2a scan, at the head of step 3 for a write, and after the scan for a read. Step 1 also gains `FLAG_MISSING` (ADR-0007, gf-arch10). The edits are marked "(gf-arch10)". No new code here.

Amended 2026-11-27 (Architect/Design, subtask gf-arch12). This settles the case the gf-arch8 builder rule left open: a non-required section that needs **both** heads while both are missing. BA/PM marked it `UNKNOWN - verify` in CAP-026's test notes. Such a section renders both fixed lines, **policy line first**. The same order holds for the two codes when a required section refuses on both. This corrects the BA/PM reading "position line first". The edits are marked "(gf-arch12)". No new code.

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

**Where `NOT_A_BOOK` sits in the refusal order (gf-arch8, SA-Q40).** The full order for any command is:
1. CLI usage checks in `src/cli`, before any handler runs: the CAP-006 usage codes (`COMMAND_UNKNOWN`, `FLAG_UNKNOWN`, `FLAG_VALUE_INVALID`, `ARGUMENT_UNEXPECTED`, `ARGUMENT_MISSING`, `FLAG_MISSING` (gf-arch10), `AS_OF_INVALID`, `PROFILE_INVALID`, `FLAG_NOT_APPLICABLE`, ADR-0007 gf-arch8). These read only argv, so they need no book.
2. `NOT_A_BOOK`, for every command except `init`, `--version` and `--help`.
3. Then the ADR-0024 rule 2 order for a write: `PROFILE_DENIED`, `BOOK_LOCKED`, `OUT_OF_BAND_PENDING`, then the ADR-0004 step 3 codes. A read runs its own checks after step 2.

**(gf-arch10) Where the config check sits (SA-Q44).** Loading and validating `.capdesk/config.yaml` (ADR-0020 rule 1) is the **first check of step 3** for a write, and the **first refusal after the scan** for a read. It gives `CONFIG_INVALID`, or the field's own code (`DISPATCH_SETTING_INVALID`, `APPROVAL_MODE_UNSUPPORTED`), exit 2, `file: .capdesk/config.yaml`, nothing written. The full order is:
- write: usage checks, `NOT_A_BOOK`, `PROFILE_DENIED`, `BOOK_LOCKED` (exit 1), `OUT_OF_BAND_PENDING`, **config**, then the other step 3 codes (`APPROVAL_REQUIRED`, `RUN_FLAG_REQUIRED`, `VERDICT_REQUIRED`, `DISPATCH_REQUIRED`, `RUN_OPEN`, schema codes and the rest). `ledger adopt` skips step 2a but keeps its `CHAIN_BROKEN` refusal (ADR-0011) at that place, before the config check. `adapter generate` skips step 2a and runs the config check at the same place.
- read: usage checks, `NOT_A_BOOK`, the scan (blocking findings go to `warnings[]` as `OUT_OF_BAND_PENDING`, ADR-0011), **config**, then the read's own checks (`POSITIONS_HEAD_NONE`, `PACK_UNDEFINED`, …). A config refusal on a read keeps the scan warnings in `warnings[]`.
- `doctor` never refuses on config: it reports the fault as a finding (ADR-0020 rule 1).
- A config file that is missing or is not parseable YAML is `CONFIG_INVALID` with `file` and no `field`. (A deleted config is also the blocking finding `FILE_MISSING`, so a write stops at `OUT_OF_BAND_PENDING` first.)

Reasons:
- Nothing before step 3 reads the config. The profile check reads the open run's pinned profile, the lock is a file, and the scan reads the ledger. The first readers are step 3 (the approval check reads `approval_mode`; `run start` reads `dispatch`) and step 5 (`git.autocommit`). So the config check comes before every other step 3 code that needs it.
- In M0 a config becomes invalid only through an unadopted hand edit (`init` writes a valid file, adopt validates, there is no `config set`) or through a file written by a newer capdesk. A hand edit is always a blocking finding, so writes report it at step 2a, with the remedy (revert or adopt), whether the edit is valid or not. This is ADR-0020 rule 3 as written; it keeps one rule for every hand edit, and CAP-042 criterion 2 stands.
- Reads refuse, unlike pending findings, which they only warn about. A pending finding still leaves well-formed state the read can report, with a warning. An invalid config means the book's settings are unknown, and with a newer-version file even the meaning of the book may be unknown. ADR-0020 rule 1 already says every command that opens a book refuses; `doctor` is the tool that still answers.

The SA-Q44 cases:

| Case | Outcome | Exit |
|---|---|---|
| `run start` after a hand edit that makes the config invalid (for example `dispatch: always`) | `OUT_OF_BAND_PENDING`, `errors[]` holds `FILE_MODIFIED` with `file: .capdesk/config.yaml`; the config is not validated yet (ADR-0020 rule 3) | 2 |
| `run start` with an invalid config and no pending finding (a file written by a newer capdesk) | `CONFIG_INVALID` (or the field code), at the head of step 3 | 2 |
| `compute` (or any read) with the same invalid hand edit | refused: `CONFIG_INVALID` or the field code in `errors[]`, and `OUT_OF_BAND_PENDING` naming the config file in `warnings[]`. No figures are returned | 2 |
| `--profile readonly` with a write that `readonly` denies, config invalid | `PROFILE_DENIED`; the profile check comes first | 2 |
| `ledger adopt strategy.md` while the config is invalid | `CONFIG_INVALID` (or the field code); nothing is adopted, and the `strategy.md` edit stays pending | 2 |
| `ledger adopt .capdesk/config.yaml` with an invalid edit | the field code (`DISPATCH_SETTING_INVALID`, `APPROVAL_MODE_UNSUPPORTED`) or `CONFIG_INVALID`, reported once (the config check and adopt's class check are the same validation); the edit stays pending (ADR-0020 rule 3) | 2 |
| `ledger adopt strategy.md .capdesk/config.yaml` after the owner corrects the config edit to a valid value | accepted, all-or-nothing, one approval naming both paths | 0 |
| `doctor` with an invalid config | a `CONFIG_INVALID` (or field-code) finding next to `FILE_MODIFIED` and every other finding | 2 |

The way out of an invalid config is to make the file valid first: revert it with git, or correct the hand edit to a valid value. An invalid edit can never be adopted, so adopting the config is the way out only after it has been corrected. Once the file on disk is valid, no command reports `CONFIG_INVALID`. A corrected edit that differs from the ledgered file is still `FILE_MODIFIED`, adoptable alone or together with other pending paths. Kit rule (Desk Lead): on `OUT_OF_BAND_PENDING` naming `.capdesk/config.yaml`, run `capdesk doctor` before asking the owner to adopt, because `doctor` shows whether the edit is valid.

`NOT_A_BOOK` comes before `PROFILE_DENIED` because the effective profile is the more restrictive of `--profile` and the open run's pinned profile (ADR-0007, design 10.4), and finding the pinned profile reads the book. A profile check before the book check would read a directory that may not be a book. The owner also gets the more useful message first: "this is not a book" says more than "denied" for a mistyped `--book`. `PROFILE_INVALID` (a bad flag value) is a usage check and stays in step 1.

**Which M0 pack builders refuse on a missing head (gf-arch8, SA-Q41).** The rule: a builder is refused with `POSITIONS_HEAD_NONE` or `POLICY_HEAD_NONE` only when one of its **required** sections (ADR-0008 fill step 2) needs that head. A non-required section that needs a missing head is not refused and not omitted. It renders one fixed line, "Not available: no position version yet." or "Not available: no policy version yet.", so the pack stays byte-deterministic and says why the section is empty. In M0 that gives:

| Role | Workflows | Refuses on a missing head? |
|---|---|---|
| `portfolio-analyst` | `status` | Yes. Its required section is the computed state, which needs both heads. Both codes are listed when both are missing. |
| `strategist` | `setup` | No. Charter, preset, strategy text, policy and profile. At setup none of these is a head yet, and the builder shows what exists. This is what lets setup start on a fresh book. |
| `compliance-checker` | `setup`, `update`, `status` | No. Its required sections are the subjects: proposal bytes with the diff against the head or "no head yet" (ADR-0021 rule 3), or a stored artifact with its verify result. A first `positions` proposal shows "no head yet". The policy-limits section (not required) comes from the policy head, else from a `policy` proposal among the subjects, else the fixed line. |
| `bookkeeper` | `setup`, `update` | No. The dry-run result is required and needs no head. The head version section shows "no head yet" at setup. |
| `desk-lead` | `setup`, `update`, `status` | No. The inbox section's unvalued-holdings count needs both heads. With either missing, that count renders the fixed line, and the open-unknowns count still renders. (gf-arch12) With both missing, it renders both lines, policy line first. |

A builder added later states its required sections in code (ADR-0008), and this rule decides its head refusals with no new ADR.

(gf-arch12) **Both heads missing.**
- A non-required section that needs both heads renders both fixed lines, each on its own line, in this order:
  1. "Not available: no policy version yet."
  2. "Not available: no position version yet."

  The two lines take the place of the part of the section that needs the heads, and nothing is rendered between them. The rest of the section still renders, for example the Desk Lead's open-unknowns count. When only one head is missing, only that head's line renders.
- Whenever both codes are listed (`compute`, `render`, or a builder whose required section needs both heads), `errors[]` lists `POLICY_HEAD_NONE` before `POSITIONS_HEAD_NONE`. This ADR does not decide an order for `errors[]` in general. It fixes this pair only, so that the golden files are fixed.
- Why policy first:
  - Sorting the two lines, or the two codes, with ADR-0002 rule 3's single comparator `byCodeUnit` gives this order ("pol" < "pos"), so no order needs to be special-cased in code.
  - The pack front matter already lists `policy` before `positions` (ADR-0008).
  - Setup stores the policy at gate 1 and the positions at gate 2, so the owner reads the two remedies (`policy set`, then `positions import`) in the order they happen.
- Rejected:
  - Position line first (the BA/PM reading in CAP-026). No rule gives that order; it only follows the order in which the lines are mentioned above.
  - One combined line, such as "no policy or position version yet". It adds a third fixed string, and an agent could no longer match one line per head.
- In M0 this case occurs only in the Desk Lead's inbox on a book with neither head, such as a fresh book at the start of setup. After setup gate 1 stores the policy, only the position line renders.

## Alternatives

- **One generic `INPUT_INVALID` code for all of these.** Rejected. Agents branch on `errors[].code` (ADR-0007), and the hint differs per case.
- **A new `PRICE_CURRENCY_MISMATCH` for `prices set`.** Rejected. It is the same rule as ADR-0018's (an amount in a currency other than the instrument's), and one code is easier to document.
- **Merge rows that repeat a holding, by summing them.** Not chosen here. BA/PM decided to refuse them. Brokers that export one row per lot would need a merge, which a later source adapter can do before rows reach the mapper.
- **`init` on an existing book as a no-op.** Rejected. BA/PM decided to refuse it. A silent success would hide a mistyped path.

- (gf-arch8) **`PROFILE_DENIED` before `NOT_A_BOOK`.** Rejected: the profile check may need the book (the run's pinned profile).
- (gf-arch8) **Refuse any builder that has any section needing a missing head.** Rejected: the Desk Lead and Compliance packs at setup could never be built, and setup could not run.
- (gf-arch8) **Omit a section whose head is missing and list it under `## Omitted`.** Rejected: `## Omitted` means "over budget, fetch with `capdesk show`", and there would be nothing to fetch.
- (gf-arch10) **Config check right after `NOT_A_BOOK`, before `PROFILE_DENIED`.** It would name the bad field at once at `run start`. Rejected: nothing before step 3 needs the config, it would split hand edits into two rules (valid edit `OUT_OF_BAND_PENDING`, invalid edit `CONFIG_INVALID`), and it reverses ADR-0020 rule 3 and CAP-042 criterion 2. `doctor`, and any read, already name the field.
- (gf-arch10) **Reads answer with a config fault as a warning, like a pending finding.** Rejected: ADR-0020 rule 1 refuses every command but `doctor`, and a newer-version config may change what the book means.
- (gf-arch10) **At step 2a, also validate a pending config edit and list its faults next to `OUT_OF_BAND_PENDING`.** Rejected: it mixes two steps in one refusal; `doctor` gives the same answer.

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
- (gf-arch8) CAP-007 tests `NOT_A_BOOK` before `PROFILE_DENIED` (for example `--profile readonly` on a non-book still gives `NOT_A_BOOK`). CAP-026 to CAP-029 test the builder table: the Portfolio Analyst refused on a fresh book, every other M0 builder answering there with the fixed lines.
- (gf-arch12) Tests for the both-heads rule:
  - CAP-026: a test builder whose non-required section needs both heads, on a book with neither head, renders exactly the two lines, policy line first.
  - CAP-028: the Desk Lead's golden pack on a fresh book shows both lines in place of the unvalued count, plus the open-unknowns count.
  - CAP-022, CAP-027 and CAP-030: when both codes are listed, `errors[]` holds `POLICY_HEAD_NONE` then `POSITIONS_HEAD_NONE`.
- (gf-arch10) The config cases in the table above are tests for CAP-007 (config load on every command; `CONFIG_INVALID` with no `field` for a missing or unparseable file; the read refusal with the scan warning), CAP-009 (adopt refused while the config is invalid; the corrected config adopted together with `strategy.md`), CAP-024 (`run start` gives `OUT_OF_BAND_PENDING` on an invalid hand edit) and CAP-008 (`doctor` finding). CAP-006 is not affected: it opens no book.
- Tests: each code with the NFR-10 byte compare. For `ROW_DUPLICATE`, also two identifiers resolving to one instrument, and a file that has both duplicate and unmapped rows, where every failing row is listed.

## Rollback

Codes are additive until M7. Renaming one before M7 means updating the registry, `docs/commands.md`, the kit files and the golden files in the same change. Supersede this ADR.
