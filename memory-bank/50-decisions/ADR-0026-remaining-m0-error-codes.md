# ADR-0026: Codes for the remaining M0 refusals

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0007 (code list), ADR-0008 (`context` for a pair with no builder), ADR-0011 (`ledger adopt` with no pending finding) and ADR-0014 (duplicate rows and row currency, which its Consequences left open). Names the codes the System Analyst listed as "resolved as behaviour, error code still unnamed (Architect)" (context `gf-analysis2` note 20261127T221916Z-system-analyst-observation-947f93be, carried in `gf-analysis3` note 20261127T222636Z-system-analyst-observation-c6ef7519).

Amended 2026-11-27 (Architect/Design, subtask gf-arch8), answering System Analyst SA-Q40 and SA-Q41 (context `gf-analysis4`). Adds two sections below the table, "Where `NOT_A_BOOK` sits in the refusal order" and "Which M0 pack builders refuse on a missing head". Amends ADR-0024 rule 2 (the refusal order gains a first step) and ADR-0008 (builders). No new code.

Amended 2026-11-27 (Architect/Design, subtask gf-arch10), answering System Analyst SA-Q44 (context `gf-analysis5`): the refusal order below gains the config check (`CONFIG_INVALID` and the config field codes, ADR-0020), placed after the step 2a scan, at the head of step 3 for a write, and after the scan for a read. Step 1 also gains `FLAG_MISSING` (ADR-0007, gf-arch10). The edits are marked "(gf-arch10)". No new code here.

Amended 2026-11-27 (Architect/Design, subtask gf-arch12). This settles the case the gf-arch8 builder rule left open: a non-required section that needs **both** heads while both are missing. BA/PM marked it `UNKNOWN - verify` in CAP-026's test notes. Such a section renders both fixed lines, **policy line first**. The same order holds for the two codes when a required section refuses on both. This corrects the BA/PM reading "position line first". The edits are marked "(gf-arch12)". No new code.

Amended 2026-11-27 (Architect/Design, subtask gf-arch13). The edits are marked "(gf-arch13)".
- System Analyst SA-Q47 (context `gf-analysis6`): `adapter generate`'s target check (`ADAPTER_TARGET_REFUSED`, ADR-0005 rule 2 as amended) is placed in the order, as the first command check of step 3.
- SA-Q48: a new section, "One failing check stops the command". It sets the order of the step 3 check groups.
- The "What these do not change" text is corrected: BA/PM kept the `compute` refusal on `POLICY_HEAD_NONE` (context `gf-plan4`, decision 1).
- A new section, "Codes of the generic CSV reader", ratifies the eight codes of the CAP-016 Tech Lead plan (context `cap-016`, note 20261127T233525Z-tech-lead-decision-5ec8b811), adds `CSV_ENCODING_UNSUPPORTED`, and sets the sign rule for imported figures.

Amended 2026-11-28 (Architect/Design, subtask gf-arch14). The edits are marked "(gf-arch14)". No new code in this ADR; ADR-0018 adds `YAML_MALFORMED` (gf-arch14).
- System Analyst SA-Q50 (context `gf-analysis7`): the checks inside `artifact submit`'s group 5, and which `REVISION_LIMIT` sits in group 6.
- SA-Q49: the trade batch's own check is staged in ADR-0018 decision 4 (gf-arch14); group 5 below points to it.
- The four Tech Lead defaults of the amended CAP-016 plan (context `cap-016`, note 20261128T000708Z-tech-lead-decision-bf4a435c) are ratified. A NUL byte is now an encoding fault, and an empty `type` cell is `VALUE_MISSING`.

Amended 2026-11-28 (Architect/Design, subtask gf-arch15). The edits are marked "(gf-arch15)". The inputs are Security/NFR L1, L2 and AR3 from the CAP-016 review (context `cap-016`, notes 20261128T083802Z-security-nfr-decision-f8b15e75 and 20261128T083758Z-security-nfr-observation-5d9ff3fd).
- A new section, "Reading an input file", adds three codes: `INPUT_FILE_UNREADABLE`, `INPUT_FILE_NOT_REGULAR` and `INPUT_FILE_TOO_LARGE`. It sets the 1 MiB cap, the bounded read and the refusal of non-regular files, and places the check first in the change-set check of every command that takes a `<file>` argument. This settles the case that the gf-arch14 ADR-0018 note left open (context `gf-arch14`, note 20261128T002146Z-architect-design-decision-0db00fef): a `<file>` path that does not exist or cannot be read.
- The import's row check gains that file check before its CSV stage.
- In the command result, `COLUMN_UNKNOWN`'s `field` is cut at 64 code points (ADR-0007, gf-arch15). The reader stays exact.

Pointer (Architect/Design, subtask gf-arch17, 2026-11-28). `errors[]` from the import's row check and from the `positions add` batch check is now capped at 200, with the count in `data.errors_total` (ADR-0007, Output, "The error list is capped at 200", gf-arch17). Where this ADR says "every failing row is listed", or "no count cap on `errors[]`" (in "Why 1 MiB" and Rollback), read it under that cap. The 1 MiB input cap is unchanged (owner fifth decision set, item 5). The text below is not edited.

Amended 2026-11-28 (Architect/Design, subtask gf-arch20). Answers open point 1 of the CAP-012 Tech Lead plan (context `cap-012`, note 20261128T213416Z-tech-lead-decision-159ffbaa): `APPROVAL_NOT_APPLICABLE` (ADR-0012) is placed in step 1 of the refusal order, in the globals stage. A new section, "Where `APPROVAL_NOT_APPLICABLE` sits", holds the rule. Step 1's code list gains it. The edits are marked "(gf-arch20)". No new code. Points 2 and 3 of the same plan are ruled in ADR-0012 (gf-arch20) and ADR-0007 (gf-arch20).

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Answers three CAP-007 points:
- Q4 and Q5 of the Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46), as the engineer built them (note 20261128T215952Z-software-engineer-observation-cf09e24a);
- QE gap 7 (note 20261128T221424Z-qe-e2e-observation-1490b1b5), routed by the Tech Lead re-plan (note 20261128T222004Z-tech-lead-decision-82060276).

A new section, "(gf-arch21) `init`'s refusal order and target check", holds the rules. The `INIT_TARGET_NOT_EMPTY` row of the table is read under it. The edits are marked "(gf-arch21)". No new code. BA/PM confirms separately that the ticket scope reads "refuse a repository with history". If it does not, the history bullet goes and nothing else moves.

Amended 2026-11-28 (Architect/Design, subtask gf-arch22). Answers two System Analyst passes:
- CAP-010: SA-C10-1, SA-C10-2 and SA-C10-4 (context `cap-010`, note 20261128T224848Z-system-analyst-observation-2557a825);
- CAP-015: SA-Q61, SA-Q62, SA-Q64 and SA-Q67 (context `cap-015`, note 20261128T225127Z-system-analyst-observation-214a4f59).

The head rows of the table gain commands. Five rows are added. A new section, "(gf-arch22) Heads, stored versions, references and `NO_CHANGE`", holds the rules. The edits are marked "(gf-arch22)". One new code, `REF_AMBIGUOUS`. SA-C10-3 and SA-Q63 are in ADR-0006 (gf-arch22). SA-Q66 and SA-Q68 are in ADR-0007 (gf-arch22).

Pointer (Architect/Design, subtask gf-arch24, 2026-11-28). The CAP-008 doctor rulings are in ADR-0004 (gf-arch24). No new code, and the table is unchanged.
- **Registry.** CAP-008 registers `CHAIN_BROKEN`, `FILE_UNTRACKED`, `OWNER_EDIT`, `UNCOMMITTED` and `INSTALL_DRIFT` as `error`, exit 2. It registers `FILE_MODIFIED` and `FILE_MISSING` as gf-arch22 item 3 says. doctor's `GIT_FAILED` keeps exit 1 (CAP-007) and carries its own fixed message.
- **Reading.** "Reading an input file" (gf-arch15) still covers only files the caller names. Book files the core reads itself use the book read of ADR-0004 (gf-arch24, item 2), which adds `O_NOFOLLOW` and never follows a link.
- **Versions.** A version candidate or `.capdesk/state.yaml` that is not a regular file is not intact, so it gives `FILE_MODIFIED` naming its path under gf-arch22. A version directory that is a symlink holds no candidates, so a head is `FILE_MISSING` (ADR-0006, gf-arch24 bullet).

The text below is not edited.

Amended 2026-11-28 (Architect/Design, subtask gf-arch25). Answers the two Tech Lead plans of gf-tl5:
- CAP-010: the default fault codes and the stage order of the policy check (context `cap-010`, note 20261128T234720Z-tech-lead-decision-7b741391). They are ratified with five corrections, in a new section "(gf-arch25) The policy check: codes and stages".
- CAP-015: readings R1 to R3 (context `cap-015`, note 20261128T234714Z-tech-lead-decision-36c74e48). R1 and R2 are confirmed and R3 is corrected, in a new section "(gf-arch25) Stored-version read: how many errors". R4 (account ids) is in ADR-0006 (gf-arch25).

The `FILE_MODIFIED` and `FILE_MISSING` rows of the table gain `instruments.yaml`. The edits are marked "(gf-arch25)". No new code: every code named here is already defined (ADR-0004, ADR-0009, ADR-0014, ADR-0017, ADR-0018, this ADR).

Amended 2026-11-29 (Architect/Design, subtask gf-arch26). Confirms CAP-008 reading R1 (context `cap-008`, note 20261129T000235Z-tech-lead-decision-6bcd448b): the book check has two forms, doctor's and every other command's. The line is step 2 of "Where `NOT_A_BOOK` sits in the refusal order", marked "(gf-arch26)". No new code, and the table is unchanged.

Amended 2026-11-29 (Architect/Design, subtask gf-arch42). In the policy check codes table, the `YAML_MALFORMED` row adds an alias to its faults, marked "(gf-arch42)", after ADR-0001 (gf-arch42). No new code, and no input accepted today is refused, because no policy reader exists at main 58227f0.

Amended 2026-11-29 (Architect/Design, subtask gf-arch43). The owner approved P1 and P2 (owner decisions, fifteenth set, items 2 and 3; context `owner-decisions`, note 20261129T190127Z-orchestrator-decision-2552680b). Both are owner-made rule changes.
- P1 (gf-arch39): one new code, `VERSION_TOO_LARGE`. It gets a row in the table and a section, "(gf-arch39) `VERSION_TOO_LARGE`, the version write cap". The rule is in ADR-0006 ("The write cap"). These lines are marked "(gf-arch39, owner-approved 2026-11-29)".
- P2 (gf-arch42): an alias in any book YAML file is a parse failure (ADR-0001). The `FILE_MODIFIED` row, the config parse line of gf-arch10, the policy check codes table and R1 name it, each with the code the file already has. These lines are marked "(gf-arch42, owner-approved 2026-11-29)". No new code for P2.

Amended 2026-11-30 (Architect/Design, subtask gf-arch52). Places `ledger adopt`'s checks in the refusal order (CAP-009 Tech Lead plan Q3(d), context `cap-009`, note 20261130T003010Z-tech-lead-decision-a1757f4f). One bullet in "One failing check stops the command" is marked "(gf-arch52)". No new code: `NOT_ADOPTABLE` and `OUT_OF_BAND_PENDING` are ADR-0011's, and their kinds and shapes are fixed there (gf-arch52). In this ADR's tables, "`OUT_OF_BAND_PENDING` in `warnings[]`" on a read means one warning per finding, in the ADR-0011 (gf-arch52) shape.

Amended 2026-11-30 (Architect/Design, subtask gf-arch53). Answers line B of CAP-087 (CAP-008 QE gap A; BA/PM note 20261130T005355Z-ba-pm-decision-d7e8f153, context `gf-plan57`) and points the adopt order at the ADR-0011 (gf-arch53) class codes for CAP-086. One sub-bullet under the gf-arch26 bullet and one bullet after the gf-arch52 bullet are marked "(gf-arch53)", plus one entry each in Alternatives and Consequences. No new code. `NOT_A_BOOK` keeps its code, its exit and its place in the refusal order, and the table row is unchanged. A book check that cannot search the directory names the system error code, with its own message and hint.

Amended 2026-11-30 (Architect/Design, subtask gf-arch55). Two points from the CAP-087 Security/NFR review (context `cap-087`, note 20261130T022544Z-security-nfr-decision-2313b288), routed by BA/PM (context `gf-plan59`, note 20261130T022855Z-ba-pm-decision-8ca941de):
- R3 (CAP-091): the gf-arch21 section gains a bullet, "(gf-arch55) A target that cannot be searched or read". Alternatives, Consequences and Rollback each gain lines. No new code: the refusal is `INIT_TARGET_NOT_EMPTY` with its own message and hint, and `init`'s order keeps its five steps.
- R4: a wording correction in the gf-arch53 sub-bullet on `<dir>`. `<dir>` is the resolved `--book` path, not the argv text. No rule and no output changes.
- The R1 ruling (CAP-090) is in ADR-0004 (gf-arch55). It adds no code and does not change the refusal order.

Amended 2026-11-30 (Architect/Design, subtask gf-arch56). Answers the open design point of CAP-092 (BA/PM note 20261130T024523Z-ba-pm-decision-7ea85845, context `gf-plan60`): `init` into a target directory that cannot be written. The gf-arch21 section gains a bullet, "(gf-arch56) A target that cannot be written", and the gf-arch55 "Not covered" line on 0500 points to it. Alternatives, Consequences and Rollback each gain lines. No new code: the refusal is `INIT_TARGET_NOT_EMPTY` with its own message and hint, and `init`'s order keeps its five steps.

Amended 2026-11-30 (Architect/Design, subtask gf-arch57). The owner approved K1, the R2 fix with K2, and P4 option A on 2026-11-30 (context `owner-decisions`, note 20261130T074539Z-orchestrator-decision-020fae18). The rules are in ADR-0001 (rows "YAML pass order", "YAML duplicate keys (R2)", "YAML map keys (K1, K2)" and "YAML parse work (P4)") and in ADR-0006 ("The write cap", P4 line). No new code.
- `VERSION_TOO_LARGE` gains a second message for a built version over the parse-work budget, in the table row, its section and its case table. These lines are marked "(gf-arch50, owner-approved 2026-11-30)".
- The `FILE_MODIFIED` row, R1 and the policy check codes table name the new parse failures, each under the code the file already has. These lines are marked "(gf-arch57, owner-approved 2026-11-30)".
- Consequences and Rollback each gain one entry.

Amended 2026-11-30 (Architect/Design, subtask gf-arch76). Answers design items D1 and D3 of the CAP-011 Tech Lead plan (context `cap-011`, note 20261130T212127Z-tech-lead-decision-8f1ed072). D2 and the rule behind D3 are in ADR-0009 (gf-arch76). No new code.
- D1: `instruments set` reuses `VERSION_TOO_LARGE` for the master write check that ADR-0006 already rules (gf-arch42 bound, gf-arch50 P4 line). The table row and the gf-arch39 section gain the emitter, two messages and one hint. These lines are marked "(gf-arch76)". They refuse nothing beyond what ADR-0006 rules.
- D3: `instruments set` also gives `VERSION_TOO_LARGE`, with a third message, when the `unknowns.yaml` it built is larger than 16777216 bytes. Every reader of `unknowns.yaml` refuses a larger file with `FILE_MODIFIED`. This narrows what `instruments set` accepts, so these lines are marked "(gf-arch76, owner-approved 2026-11-30)". They are not built until the owner approves (owner item U1 in the gf-arch76 note).
- The `FILE_MODIFIED` and `FILE_MISSING` rows gain `unknowns.yaml`, under the same rules as `instruments.yaml`. Alternatives, Consequences and Rollback each gain entries.

Amended 2026-12-01 (Architect/Design, subtask gf-arch81). Answers design items E1 to E5 of the CAP-021 Tech Lead plan (context `cap-tl-batch4`, note 20261201T134720Z-tech-lead-decision-7dd271de). A new section after the `VERSION_TOO_LARGE` case table, "(gf-arch81) `prices set`", holds the rulings. The `CURRENCY_MISMATCH`, `FILE_MODIFIED` and `VERSION_TOO_LARGE` rows and gf-arch22 item 4 gain pointer lines. No new code.
- E1: `prices set` reuses `VERSION_TOO_LARGE` for a write check on the prices file it built (bytes, then parse work). This narrows what `prices set` accepts, so these lines are marked "owner decision pending, W1" and are not built until the owner rules. (gf-arch82) The owner approved W1 on 2026-12-01 (note 2c547605), so they are built.
- E2: the FX pair form `<BASE>/<QUOTE>`, `--currency` equal to the quote, `VALUE_INVALID` at `field: pair`.
- E3: `DECIMAL_INVALID` at `field: value`, then the sign as `VALUE_INVALID`, as gf-arch13 rules for figures.
- E4: an identical re-set is `NO_CHANGE` with nothing written. "Identical" means byte-equal strings.
- E5: the reading table is in ADR-0011 (gf-arch81). The `FILE_MODIFIED` row names it.
- Alternatives, Consequences and Rollback each gain entries.

Pointer (Architect/Design, subtask gf-arch85, 2026-12-01). ADR-0017 decision 9 (gf-arch85) defines one new warning, `WEIGHTS_UNAVAILABLE` (exit null, no `file`, `line` or `field`, two fixed messages). `compute` returns it, at exit 0, when V is not above 0 or a share leaves the ADR-0002 rule 5 share domain (gf-arch85). CAP-022 registers it, which adds 1 to the `test/core/codes.test.ts` count as a declared pin edit. ADR-0017 decision 2 (gf-arch85) adds the unvalued reason `FIGURE_OUT_OF_RANGE`. Like `PRICE_NEVER` and `FX_NEVER`, it is a value in `data`, not a registered code. No refusal is added and the table is unchanged. The text below is not edited.

Amended 2026-12-06 (Architect/Design, subtask cap-017-arch, context `cap-017`). Answers System Analyst item A3 for CAP-017 (note 20261206T075149Z-system-analyst-observation-42969241): what "its usual data" in gf-arch22 item 4 means for a `NO_CHANGE` import dry run. One sub-bullet under item 4, "The dry run", marked "(cap-017-arch)". No new code. The import's other rulings (A1, A2, A4, A5) are in ADR-0014 and ADR-0007 (cap-017-arch).

Amended 2026-12-06 (Architect/Design, subtask cap-022-arch2, context `cap-022`). Answers the criteria gap in QE ruling 20261206T203417Z-qe-e2e-decision-3579a368 on CAP-022 candidate c0900a9: where a command's own warning sits against `LOCK_BROKEN`, the read scan's `OUT_OF_BAND_PENDING` and `NO_CHANGE`, and whether it stays on `NO_CHANGE`. One sub-bullet under item 4, "Warnings beside `NO_CHANGE`", marked "(cap-022-arch2)", plus one entry each in Alternatives, Consequences and Rollback. It confirms the order built at c0900a9 for `policy set`. No new code.

Pointer (Architect/Design, subtask cap-024-arch, 2026-12-13). ADR-0030 adds `RUN_NOT_FOUND` (an id that names no run; exit 2, `field: id` or `run`, `data.run`, decision 5). It also fixes `run start`'s group 5 order (the `runs/` listing, `.capdesk/state.yaml`, then the selection reads when both heads are present; decision 3), the run manifest reader's `FILE_MODIFIED` messages (decision 6), and `FLAG_VALUE_INVALID` at `field: workflow` in step 1 (decision 5). A `VERSION_TOO_LARGE` manifest write check is owner item M1, not approved (decision 7). The tables below are not edited.

Pointer (Architect/Design, subtask cap-024-arch4, 2026-12-13). The `VERSION_TOO_LARGE` manifest write check is no longer pending: ADR-0030 decision 7 is accepted as option A (owner item M1, approved 2026-12-13, note 7b655264; ADR-0030 amended by cap-024-arch3, commit 3a144dc3). The "not approved" words in the cap-024-arch pointer above are superseded. The tables below are not edited.

Pointer (Architect/Design, subtask cap025-026-arch, 2026-12-13). ADR-0030 decision 12 fixes `RUN_OPEN`'s shape (no `file` or `field`, `data: {run, started_at}`, message `a run is already open in this book`, hint `capdesk run abandon <id>`) and moves `run start`'s `runs/` listing into group 2, ahead of `RUN_OPEN`. Decision 13 puts `run abandon`'s `RUN_NOT_FOUND`, reader faults and `RUN_NOT_OPEN` in group 2. Decision 14 adds `FLAG_VALUE_INVALID` at `field: reason` in step 1. Decision 15 answers the S24-1 writer self-check with `INTERNAL_ERROR` (exit 1), returned in group 5 before `VERSION_TOO_LARGE`. No new code. The tables below are not edited.

Amended 2026-12-13 (Architect/Design, subtask cap-128-arch, context `cap-128`). CAP-128 option R1 (ADR-0006 cap-128-arch). The `FILE_MODIFIED` row gains one line marked "(cap-128-arch)": an `instruments.yaml` that repeats an `id` gets one error with the fixed message `the instrument master holds an instrument id more than once`. No new code, and the codes registry does not change.

Pointer (Architect/Design, subtask cap026-arch2, 2026-12-13). ADR-0032 decision 1 puts `show`'s own checks after this ADR's read order (scan, then config), as for `positions diff`. Decision 3 adds an engine guard that refuses with `INTERNAL_ERROR`. Neither adds a code.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). The gf-arch15 input read covers `verify <artifact>`'s positional as written ("every file the caller names for a command to read as input"). ADR-0033 decision 6 places it first among `verify`'s own checks, after this ADR's read order (scan, then config), and decision 7 gives `verify`'s full order. A front matter `run` that names no run is `RUN_NOT_FOUND`, listed with the other step 1 reasons. A fault in the book's own reads ends `verify` as the sole error. The gf-arch14 `artifact submit` rules are unchanged: at submit, `verify` runs in `submit` mode. The text below is not edited.

Pointer (Architect/Design, subtask cap026-arch4, 2026-12-17; CAP-026 review L1, note 20261217T015634Z-architect-design-decision-da1cf298). "Not omitted" in gf-arch8 means: a missing head is never a reason to leave a section out. A section that renders the fixed lines still follows the budget rule of ADR-0032 decision 3, so it is skipped and listed when its bytes do not fit. The text below is not edited.

Pointer (Architect/Design, subtask cap041-arch, 2026-12-18; CAP-041). `adapter generate` adds five codes. Exit 2: `ADAPTER_TARGET_REFUSED` (ADR-0005 rule 2), `ADAPTER_FILE_CONFLICT` (ADR-0036 decision 5) and `HARNESS_UNAVAILABLE` (ADR-0036 decision 6, step 1). Exit 1: `KIT_INVALID`, a fault in the kit shipped with capdesk, `file: kit/<path>` or `kit`. Warning: `ADAPTER_ANCESTOR_FILE`, the ADR-0005 rule 2 ancestor warning. After the config check the order is: target, kit, `PATH_REFUSED` on the generated paths, the install record, `PATH_REFUSED` on the listed paths no longer generated, then the per-path conflicts. This pointer edits no text below.

Amended 2026-12-18, owner-approved (Architect/Design, task arch-batch54; note 20261218T230324Z-orchestrator-decision-923afe36, context `owner-decisions`, items 1 and 5). No new code.
- D-041-1, option A: `adapter generate` refuses on `CHAIN_BROKEN` before the config check, as `ledger adopt` does (ADR-0011). "Where the config check sits" gains one sentence, marked "(D-041-1)".
- OQ-170-1: in `init`'s target check, a commit that only a detached worktree points to counts as history. A ref with a broken name does not, which is a known limit. The gf-arch21 history bullets gain the words marked "(OQ-170-1)". CAP-170 builds it. The ruling and the measurements are in note 650d0a12 (context `arch-followups`), point 4.

## Context

BA/PM decided several refusals (context `gf-tickets`) and the ADRs fixed others, but no code was named for them. ADR-0007 requires every error to carry a stable `UPPER_SNAKE` code. CAP-006 keeps the code registry and `docs/commands.md`, and its test fails when the two differ. NFR-10 requires every validation failure to exit 2 with the book unchanged.

## Decision

Every code below exits 2 and leaves the book unchanged (NFR-10). Each goes into the CAP-006 registry and `docs/commands.md`. "Reused" means the code already exists, and this ADR extends where it applies.

| Refusal | Code | Commands | Detail |
|---|---|---|---|
| Two rows of one import resolve to the same holding: the same instrument (position rows) or the same currency (cash rows) in the scoped account | `ROW_DUPLICATE` | `positions import`, dry run and apply | One error per repeated row, with `line`, naming the line of the first row. Checked after identifier resolution, so two rows with different identifiers for one instrument are duplicates. Part of the ADR-0007 refused-import contract: every failing row is listed, and nothing is written. |
| A row whose `account` differs from `--account` | `ROW_ACCOUNT_MISMATCH` | `positions import` | One error per such row, with `line` and `field: account`. Same contract. |
| A row's currency differs from the instrument's master currency | `CURRENCY_MISMATCH` (reused, ADR-0018) | `positions import` | `line`, `field: currency`. Same contract. |
| A price's `--currency` differs from the instrument's master currency | `CURRENCY_MISMATCH` (reused) | `prices set`, with or without `--correct` | `field: currency`. (gf-arch81) For an FX pair, the same when `--currency` differs from the pair's quote. The pair form, `VALUE_INVALID` at `field: pair`, `DECIMAL_INVALID` at `field: value`, the re-set and the write check are in the gf-arch81 section. |
| `init` in a directory that already holds `.capdesk/` | `BOOK_EXISTS` | `init` | Names the directory. Checked before `INIT_TARGET_NOT_EMPTY`, so an existing book gets the clearer message. |
| `init` in a directory that is neither empty nor only an empty git repository (CAP-007) | `INIT_TARGET_NOT_EMPTY` | `init` | Names the directory and the entries found, sorted with `byCodeUnit` (ADR-0002), `.git` excluded. |
| `--book`, or the working directory by default, is not a book | `NOT_A_BOOK` | every command except `init`, `--version` and `--help` | A directory is a book when `.capdesk/ledger.jsonl` exists. A missing directory is also `NOT_A_BOOK`. Names the directory. No upward search (ADR-0007). |
| A command needs the position head and there is none | `POSITIONS_HEAD_NONE` | `compute`, `render` of a block whose inputs include `positions` (ADR-0010), a `context` builder whose required sections need computed state. (gf-arch22) Also `positions diff` in its no-argument form | Hint: load positions with `positions import`. (gf-arch22) "None" means `.capdesk/state.yaml` `positions: null`. The two-argument form of `positions diff` never gives it. |
| A command needs the policy head and there is none | `POLICY_HEAD_NONE` | the same commands, for `policy`. (gf-arch22) Also `policy show`, and `policy validate` with no `<file>` (with or without `--instruments`) | Hint: `policy set`. When both heads are missing, both errors are listed. (gf-arch22) "None" means `.capdesk/state.yaml` `policy: null`, whether or not a `policy.yaml` exists. No `file`, `line` or `field`. |
| The same bytes submitted twice in one run and kind | `ARTIFACT_DUPLICATE` | `artifact submit` | ADR-0023. |
| A second artifact of one kind in a run without `supersedes` | `SUPERSEDES_REQUIRED` | `artifact submit` | ADR-0023. |
| `ledger adopt` of a path that has no pending finding | `NOTHING_TO_ADOPT` | `ledger adopt` | One error per such path, with `file`. Adopt stays all-or-nothing (ADR-0011), so nothing is adopted. |
| `context` for a role and workflow pair that has no pack builder | `PACK_UNDEFINED` | `context` | Names the role and the workflow, and lists the workflows that role's builder serves (ADR-0008 builders are code). An unknown role is the same code with an empty list. This confirms the proposed exit 2. |
| A `--subject proposal:<id16>` that is not a proposal of the run named by `--run` | `PROPOSAL_NOT_IN_RUN` | `context` | ADR-0025. |
| (gf-arch22) A caller's version reference in no accepted form (ADR-0006, gf-arch22, item 3) | `REF_MALFORMED` (reused, ADR-0022) | `positions diff` (two-argument form); `render changes --since` (CAP-046) | `field` names the argument (`a`, `b` or `since`). Hint: pass `sha256:<64 hex>` or its first 16 hex, in lower case. Shape in the gf-arch22 section. |
| (gf-arch22) A caller's version reference in an accepted form that names no stored version of the kind | `REF_NOT_FOUND` (reused, ADR-0022) | the same | `field` as above. Hint: pass a version id the book printed. Only the kind's own directory is searched, so a policy id passed to `positions diff` is not found. |
| (gf-arch22) A caller's `<id16>` that matches intact stored files holding two or more different full ids | `REF_AMBIGUOUS` (new) | the same | `field` as above. The candidates' full ids go in `data`, sorted with `byCodeUnit`. Hint: give the full id. |
| (gf-arch22) A file the core reads holds what the core did not write there: a stored version whose bytes do not hash to its name's id16, or a `.capdesk/state.yaml` that is not a map of exactly `policy` and `positions`, each `null` or a full id | `FILE_MODIFIED` (reused, ADR-0004) | every command that reads a head or a stored version (ADR-0006, gf-arch22, item 4). (gf-arch25) Also every command that reads `instruments.yaml` for a check: `policy validate`, `policy set`, and later readers of the master. (gf-arch76) Also every command that reads `unknowns.yaml`: `instruments set` (CAP-011) first, and later readers | `file` names the path. For `state.yaml`, `field` names the key when one key's value is the fault. Hint: restore the file from git; `positions/*`, `policy/*` and `state.yaml` cannot be adopted (ADR-0011). (gf-arch25) The same for an `instruments.yaml` that is not a regular file, cannot be read, does not parse or fails the ADR-0006 instruments schema: one error, `file: instruments.yaml`, no `field` or `line`. It cannot be adopted either (ADR-0011). (gf-arch42, owner-approved 2026-11-29) A `state.yaml`, a stored version of any kind or an `instruments.yaml` holding a YAML alias does not parse (ADR-0001), so it gets this one error, with no `field` and no `line`. (gf-arch57, owner-approved 2026-11-30) The same holds for one holding a map key that is a list or map (K1), or two keys of one map that read as the same key (K2), with the file's existing message. (gf-arch50, owner-approved 2026-11-30) A stored version or `instruments.yaml` whose parse-work count is over the budget (P4) gets this one error with its own message: `the stored version needs more parse work than the limit allows` or `the instrument master needs more parse work than the limit allows` (ADR-0006, "The parse-work budget (P4)"). (gf-arch76) An `unknowns.yaml` that is not a regular file, cannot be read, is not UTF-8, does not parse (P4 included) or fails the unknowns schema gets this one error, `file: unknowns.yaml`, no `field` or `line`, with the fixed message ADR-0009 (gf-arch76) gives for that fault. It cannot be adopted (ADR-0011). (gf-arch76, owner-approved 2026-11-30) So does one larger than 16777216 bytes, which is never decoded or parsed: `the unknowns list is larger than 16777216 bytes`. (gf-arch81) Also `prices set` (CAP-021), and later readers of a prices file, for a `prices/<date>.yaml` that is not a regular file, is over the bound, cannot be read, is not UTF-8, does not parse (P4 included) or fails the prices schema: one error, `file: prices/<date>.yaml`, no `field` or `line`, with the fixed message of the ADR-0011 gf-arch81 reading table. A missing file is not a fault there. (cap-128-arch) The same for an `instruments.yaml` that fits the schema but holds one `id` in two or more entries: one error, `file: instruments.yaml`, no `field` or `line`, message `the instrument master holds an instrument id more than once` (ADR-0006 cap-128-arch). It is checked after the schema, so a master with both faults gets the schema message. Every reader of the master gives it, in the read order where it reads the master. |
| (gf-arch22) A file the core needs is absent: `.capdesk/state.yaml`, or the stored version that a head or a version's `parent` names | `FILE_MISSING` (reused, ADR-0004) | the same | For `state.yaml`, `file` names it. For a version, no `file`, because the `<NNNN>` of a missing file is unknown. `field` names the key that holds the id (`policy`, `positions` or `parent`), and the id goes in `data`. Hint: restore it from git; `capdesk doctor` names the path. (gf-arch25) A missing `instruments.yaml` gives `file: instruments.yaml` and no `field`. (gf-arch76) A missing `unknowns.yaml` gives `file: unknowns.yaml`, no `field`, and the message `the unknowns list is missing`. |
| (gf-arch39, owner-approved 2026-11-29) A version writer built a version of more than 16777216 bytes (`VERSION_FILE_MAX_BYTES`, ADR-0006 "The write cap") | `VERSION_TOO_LARGE` (new) | every command that writes a stored version: `positions import` (CAP-017) and `positions add` (CAP-020) through `storeScopedVersion`, and `policy set` (CAP-010); the apply and the dry run. Never `policy validate`, which writes nothing. (gf-arch76) Also `instruments set` (CAP-011), apply and dry run, for the master it built and (gf-arch76, owner-approved 2026-11-30) the `unknowns.yaml` it built | Exactly one error. `message: the new version would be larger than 16777216 bytes`, built from the constant. No `file`, `line` or `field`, no `data` key and no `data.errors_total`. Hint: `a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`. Shape and order in the gf-arch39 section. (gf-arch50, owner-approved 2026-11-30) Also a built version of at most 16777216 bytes whose parse-work count is over `PARSE_WORK_MAX` (ADR-0001 row "YAML parse work (P4)"; ADR-0006 "The write cap", P4 line). That gives the same one error with the second message `the new version would need more parse work than the read limit allows` and the same hint. (gf-arch76) From `instruments set`, the same shape with its own messages and hints: `the new instrument master would be larger than 16777216 bytes` or `the new instrument master would need more parse work than the read limit allows`, hint `the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)`; (gf-arch76, owner-approved 2026-11-30) and `the new unknowns list would be larger than 16777216 bytes`, with its own hint. Messages, hints and order in the gf-arch39 section, gf-arch76 bullet. (gf-arch81, owner decision pending, W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) Also `prices set` (CAP-021), for the prices file it built: `the new prices file would be larger than 16777216 bytes` or `the new prices file would need more parse work than the read limit allows`, hint `a prices file holds every close and rate for one date; the limit is 16777216 bytes (16 MiB)`. Order in the gf-arch81 section. |
| (cap166-arch, CAP-166 criterion 9) A `context --run` whose effective as-of, given or default, is not the `as_of` in the run's manifest | `AS_OF_MISMATCH` (reused, ADR-0010 "One as-of") | `context --run` | ADR-0032 decision 7: step 3 group 2, directly after the open-run check; exactly one error, `field: as-of`, `data: {run, as_of}`, with the message and hint written there. No pack is built or stored. CAP-166 registers the code. |

**What these do not change.**
- `run start` with no heads, as at setup, is not refused. The manifest records `null` for the missing version ids (ADR-0013).
- ~~Refusing `compute` with no policy head is an Architect default, because `compute`'s inputs include the policy head (FEAT-004 behaviour). The System Analyst left that behaviour to BA/PM. If BA/PM decides `compute` should answer without a policy, the code goes unused and nothing else moves.~~ (gf-arch13) `compute` with no policy head is refused with `POLICY_HEAD_NONE`. This was an Architect default, and BA/PM kept it (context `gf-plan4`, note 20261127T231311Z-ba-pm-decision-68e443b0, decision 1): drift, the cash buckets, the cap at market and the stale thresholds all read the policy. `render` of a block whose inputs include `policy` refuses the same way. Tickets: CAP-022 criterion 7, CAP-030 criterion 6, CAP-046 criterion 7.

**Where `NOT_A_BOOK` sits in the refusal order (gf-arch8, SA-Q40).** The full order for any command is:
1. CLI usage checks in `src/cli`, before any handler runs: the CAP-006 usage codes (`COMMAND_UNKNOWN`, `FLAG_UNKNOWN`, `FLAG_VALUE_INVALID`, `ARGUMENT_UNEXPECTED`, `ARGUMENT_MISSING`, `FLAG_MISSING` (gf-arch10), `AS_OF_INVALID`, `PROFILE_INVALID`, `FLAG_NOT_APPLICABLE`, ADR-0007 gf-arch8; `APPROVAL_NOT_APPLICABLE`, ADR-0012, placed here by gf-arch20). These read only argv, so they need no book.
2. `NOT_A_BOOK`, for every command except `init`, `--version` and `--help`.
   - (gf-arch26) **Two forms of the book check (CAP-008 R1, confirmed).** `doctor` uses the table's existence form: `lstat` of `<dir>/.capdesk/ledger.jsonl` succeeds, whatever the type, a dangling link included. ADR-0004 (gf-arch24, item 2) then reports a ledger that is not a regular file in a real `.capdesk` directory as `CHAIN_BROKEN` with `file` and no `line`. Every other command uses the CAP-007 H1 form: by `lstat`, `<dir>/.capdesk` is a real directory and the ledger is a regular file. In both forms the book root itself may be a symlink, and a failure is `NOT_A_BOOK` with the same message and hint. doctor's `lstat` passes through a symlinked `.capdesk` as a path component and reads only metadata there, never bytes.
     - (gf-arch53) **When the check cannot search the directory (CAP-087, CAP-008 QE gap A).** "The same message and hint" holds for each case below: both forms give the same result for the same case. Each failed `lstat` in either form is one of two cases:
       - **An absence.** The errno is `ENOENT` or `ENOTDIR`, the book read's "missing" (`src/core/book/read.ts`, ADR-0004 gf-arch24 item 2). An entry of the wrong type counts too: a `.capdesk` that is not a real directory, or, in the H1 form, a ledger that is not a regular file. The result is today's, unchanged: `NOT_A_BOOK`, message `not a book: <dir>`, hint `run capdesk init there, or pass --book <dir>`.
       - **Any other errno** (`EACCES`, `ELOOP`, `ENAMETOOLONG`, `EIO` and the rest). The result is `NOT_A_BOOK`, exit 2, message `cannot check for a book (<ERRNO>): <dir>`, hint `check that the directory and its .capdesk folder can be searched, then run the command again`.
         - `<ERRNO>` is the system error code from Node, fixed ASCII, as doctor names it (ADR-0004, gf-arch24).
         - `<dir>` is ~~the same argv text as today~~ (gf-arch55) the resolved `--book` path, as today: the `--book` argument, or `.` by default, joined to the working directory with `path.resolve`, which also normalizes `..` and drops a trailing slash. It is the same text the absence message `not a book: <dir>` prints. It comes last, so the code before it parses whatever `<dir>` holds. No other path text is added.
         - The hint does not name `init`, because the directory may already hold a book.
       - `ELOOP` and `ENAMETOOLONG` are not absences. The path cannot be resolved, so whether a book is there is unknown, and `init` there would fail as well.
       - The code, the exit and the place in the order do not change. Codes are stable and messages may improve (ADR-0007), so no published contract changes. Only the text for a non-absence errno changes.
3. Then the ADR-0024 rule 2 order for a write: `PROFILE_DENIED`, `BOOK_LOCKED`, `OUT_OF_BAND_PENDING`, then the ADR-0004 step 3 codes. A read runs its own checks after step 2.

**(gf-arch10) Where the config check sits (SA-Q44).** Loading and validating `.capdesk/config.yaml` (ADR-0020 rule 1) is the **first check of step 3** for a write, and the **first refusal after the scan** for a read. It gives `CONFIG_INVALID`, or the field's own code (`DISPATCH_SETTING_INVALID`, `APPROVAL_MODE_UNSUPPORTED`), exit 2, `file: .capdesk/config.yaml`, nothing written. The full order is:
- write: usage checks, `NOT_A_BOOK`, `PROFILE_DENIED`, `BOOK_LOCKED` (exit 1), `OUT_OF_BAND_PENDING`, **config**, then the other step 3 codes (`APPROVAL_REQUIRED`, `RUN_FLAG_REQUIRED`, `VERDICT_REQUIRED`, `DISPATCH_REQUIRED`, `RUN_OPEN`, schema codes and the rest). (gf-arch13) That list is not an order. The order of the step 3 groups is in the section "One failing check stops the command". `ledger adopt` skips step 2a but keeps its `CHAIN_BROKEN` refusal (ADR-0011) at that place, before the config check. `adapter generate` skips step 2a and runs the config check at the same place. (D-041-1) `adapter generate` keeps the same `CHAIN_BROKEN` refusal at that place, before the config check. (gf-arch13) Its target check (`ADAPTER_TARGET_REFUSED`, ADR-0005 rule 2) comes right after the config check, as its first command check. A non-book target never reaches it (`NOT_A_BOOK`), and a book with a missing config stops at the config check (`CONFIG_INVALID`). ADR-0005's Consequences hold the outcome table.
- read: usage checks, `NOT_A_BOOK`, the scan (blocking findings go to `warnings[]` as `OUT_OF_BAND_PENDING`, ADR-0011), **config**, then the read's own checks (`POSITIONS_HEAD_NONE`, `PACK_UNDEFINED`, …). A config refusal on a read keeps the scan warnings in `warnings[]`.
- `doctor` never refuses on config: it reports the fault as a finding (ADR-0020 rule 1).
- A config file that is missing or is not parseable YAML is `CONFIG_INVALID` with `file` and no `field`. (gf-arch42, owner-approved 2026-11-29) A config holding a YAML alias is not parseable YAML (ADR-0001): `CONFIG_INVALID` with `file`, the alias's `line` and no `field`. (gf-arch57, owner-approved 2026-11-30) The same holds for a map key that is a list or map (K1), or two keys of one map that read as the same key (K2), at that key's `line`. (A deleted config is also the blocking finding `FILE_MISSING`, so a write stops at `OUT_OF_BAND_PENDING` first.)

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

**(gf-arch13) One failing check stops the command (SA-Q48).**
- **The rule.** Through the whole order, steps 1 to 3, writes and reads alike, a command stops at the **first check that fails**. That check reports **every fault it finds**. No later check runs to add its errors. A check is one entry in the order: a usage stage of step 1 (its stages are CAP-006's, ADR-0007), `NOT_A_BOOK`, the profile check, the lock, the scan, the config check, or one of the step 3 groups below.
- **Faults of one check are listed together.** For example: every missing flag (`FLAG_MISSING`), both head codes (gf-arch12), `NOTHING_TO_ADOPT` for each path, every failing row of an import (below).
- **Step 3 for a write runs in this order:**
  1. the config check (gf-arch10);
  2. **run state:** `RUN_OPEN` (`run start`), `RUN_NOT_OPEN` (ADR-0013), `RUN_FLAG_REQUIRED` (ADR-0021 rule 5);
  3. **head:** `HEAD_MOVED` (`--expect-head`, ADR-0014);
  4. **flags that the book or the config makes required:** `DISPATCH_REQUIRED` (ADR-0020), then `APPROVAL_REQUIRED` (ADR-0012);
  5. **the change set:** building and validating what would be written. This covers the schema codes, the import's row check, the ADR-0018 batch codes, `ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED` and the rest;
  6. **the gate:** `VERDICT_REQUIRED` (it matches the change set's items by content hash, after the approval check, as ADR-0021 rule 5 says), then `REVISION_LIMIT`. `REVISION_LIMIT` is checked once, when a dry run with `--run` is about to record its proposal, and for every scope of the change set at once (ADR-0021 rule 7). (gf-arch14) This is the ADR-0021 rule 7 **proposal** bound only. The ADR-0013 **chain** bound shares the code, but it is part of `verify` step 4 and so sits in group 5 of `artifact submit` (below).

  Each code named in groups 2, 3, 4 and 6 is its own check, in the order written. Group 5 is the command's own validation, and its ticket and ADR name its checks. The import's row check below is one of them. (gf-arch14) `artifact submit`'s two checks are below, and `positions add`'s batch check is in ADR-0018 decision 4. `adapter generate`'s target check runs right after the config check, before group 2. A ticket that adds a step 3 check puts it in one of these groups and states where.
- (gf-arch52) **`ledger adopt`'s order (CAP-009 Q3(d)).** It runs: usage, `NOT_A_BOOK`, `PROFILE_DENIED`, `BOOK_LOCKED`, its `CHAIN_BROKEN` refusal (in place of step 2a), the config check, then group 4's `APPROVAL_REQUIRED`, then group 5. Groups 2, 3 and 6 hold nothing for adopt (ADR-0024). Group 5 is **one check**, the path check of ADR-0011 (gf-arch52). It lists `NOTHING_TO_ADOPT` and every `NOT_ADOPTABLE` together, at most one error per distinct path, in path order with `byCodeUnit`. The paths do not depend on each other, so no order between them is needed. The prices class adds `PRICE_CONFLICT` to the same check when its ticket builds it.
- (gf-arch53) **The class codes in the path check (CAP-086).** When a class ticket builds the prices or mappings class, it adds that class's checks to the same check (ADR-0011, gf-arch53). Those checks use `YAML_MALFORMED`, `VALUE_MISSING`, `VALUE_INVALID`, `INSTRUMENT_UNKNOWN`, `CURRENCY_MISMATCH`, `PRICE_CONFLICT` (prices only), the master's `FILE_MISSING` or `FILE_MODIFIED` once with `file: instruments.yaml`, and two more `NOT_ADOPTABLE` rows. There is still at most one error per distinct path, sorted by `file` with `byCodeUnit`. The ticket registers any of these codes that is not on main when it lands, and `docs/commands.md` lists them for `ledger adopt`.
- (gf-arch14) **`artifact submit`'s change set (group 5, SA-Q50).** Two checks, in this order:
  1. **`ARTIFACT_DUPLICATE`** (ADR-0023), alone. Apply only: on a dry run, identical proposal bytes are the ADR-0021 no-op. It compares the file's bytes with the run's stored artifacts of the same kind, so it needs no parse and no render. When it fails, `verify` does not run. So a duplicate whose block has since gone `BLOCK_STALE` gives `ARTIFACT_DUPLICATE` only.
  2. **`verify` at submit**, one check. Every reason from `verify` steps 1 to 5 is listed together, in step order. At submit, step 4 (the chain) holds `SUPERSEDES_REQUIRED` (ADR-0023, submit only), `SUPERSEDES_INVALID` and the ADR-0013 chain bound `REVISION_LIMIT`. A step that needs a front matter field that step 1 refused does not run (CAP-031 states which).

  Then group 6: `VERDICT_REQUIRED` on a gated apply with `--run`, and the proposal `REVISION_LIMIT` on a dry run with `--run`.

  | Case | Outcome | Exit |
  |---|---|---|
  | the same bytes as a stored status pack of this run, whose `prices=` ref has moved since it was stored | `ARTIFACT_DUPLICATE` only, naming the stored path | 2 |
  | a second status pack with different bytes, no `supersedes`, head's latest verdict `FAIL`, and one block `BLOCK_STALE` | `BLOCK_STALE` and `SUPERSEDES_REQUIRED` together (step 2, then step 4) | 2 |
  | a fourth gated submission in one chain (approval given, `--run`), whose bytes have no `PASS` | `REVISION_LIMIT` (the chain bound) only, not `VERDICT_REQUIRED` | 2 |
  | the same fourth submission with no approval | `APPROVAL_REQUIRED` only (group 4) | 2 |

  Reasons:
  - A duplicate means the agent lost track of the run. The stored path tells it where it is. Fixing the duplicate's `verify` reasons would only lead to `SUPERSEDES_REQUIRED` on the next try, so those reasons are noise. ADR-0023 already runs the duplicate check first.
  - `SUPERSEDES_REQUIRED` is listed with `verify`'s reasons, not before them. When the head has a `FAIL`, the agent adds `supersedes` and fixes the blocks in one round. When the head has a `PASS`, the hint (a new run) makes the block reasons moot, and seeing them costs nothing. `SUPERSEDES_INVALID` and the chain bound are already `verify` step 4, so the chain faults stay in one place.
  - The chain bound comes before `VERDICT_REQUIRED` because a `PASS` cannot lift it. Reporting `VERDICT_REQUIRED` first would send the kit to a Compliance review that the bound then refuses. This is the same reason `RUN_OPEN` comes before `DISPATCH_REQUIRED`. The bound is the hand-back-to-the-owner signal (ADR-0013).
  - Standalone `verify` reports the same step 4 faults, minus `SUPERSEDES_REQUIRED`, so moving the chain bound into group 6 would split `verify` in two.
- **The import's row check (ADR-0007 refused-import contract).** It is one check in group 5, made of three stages. (gf-arch15) Before them, the input file check (section "Reading an input file") reads the file. A fault there is the only error, and no stage runs.
  1. **The CSV stage** (CAP-016) stops at its first fault: `CSV_ENCODING_UNSUPPORTED`, then `CSV_SEPARATOR_UNSUPPORTED`, then RFC 4180 syntax (`CSV_MALFORMED`). The one exception is a record whose field count differs from the header. Those are listed together, one `CSV_MALFORMED` per record. (gf-arch14) When a syntax fault follows such records, the result lists the field-count records found before it, then the syntax fault, in line order, and stops. Records after the syntax fault are not read.
  2. **The header stage** lists every `COLUMN_*` fault, then stops.
  3. **The rows stage** carries each row until its first failing step and lists all of that step's faults for the row:
     - cells (CAP-016): `VALUE_MISSING`, `VALUE_INVALID`, `DECIMAL_INVALID`, `ROW_ACCOUNT_MISMATCH`. (gf-arch14) A row whose `type` cell is empty or invalid gets only its `account`, `type` and `currency` checks, because which other cells it needs depends on the type. The header stage counts only rows with a valid `type` when it decides the type-dependent `COLUMN_MISSING` faults;
     - then identifier resolution (CAP-017): `ROW_UNMAPPED`;
     - then `CURRENCY_MISMATCH` and `ROW_DUPLICATE`, among the rows that resolved.

     Every failing row of the file is listed at least once in that one result. So a bad quantity on line 2 and an unmapped row on line 5 give both errors together.
- **Reads** follow the same rule: the config check, then the read's own checks, each reporting all of its own faults.

The SA-Q48 cases, and one FEAT-005 row the rule settles:

| Case | Outcome | Exit |
|---|---|---|
| `run start` with no `--dispatch` under `dispatch: auto` while a run is open (CAP-024) | `RUN_OPEN` only. After the run is finished or abandoned, the same command gives `DISPATCH_REQUIRED` | 2 |
| an import dry run with `--run` whose (`positions`, account) scope is at the limit, and whose file has an unmapped row (CAP-048, CAP-017) | `ROW_UNMAPPED` for that row, every other failing row, and `data.unmapped[]`; no `REVISION_LIMIT`. Once the rows resolve, the same dry run gives `REVISION_LIMIT` for each full scope: (`positions`, account), and (`mapping`, source) too if that scope is also full | 2 |
| a gated apply with `--run`, no approval, and no passing verdict | `APPROVAL_REQUIRED` only. With the approval added, `VERDICT_REQUIRED` | 2 |
| a second account's dry run made before the first account's apply, then applied after it (FEAT-005) | `HEAD_MOVED` only, not also `VERDICT_REQUIRED`. The Bookkeeper re-runs the dry run, the same remedy as for either code | 2 |

Reasons:
- Later checks often need the result of an earlier one. `VERDICT_REQUIRED` reads the items the approval names. The `mapping` revision scope is known only after the rows resolve. A rule that listed every check would have to run checks on input an earlier check has already rejected.
- Run state comes before flags because a flag cannot fix it. Reporting `DISPATCH_REQUIRED` while a run is open would cost the agent one retry that `RUN_OPEN` then refuses anyway. ADR-0024 rule 2 already names `RUN_OPEN` as the refusal that comes once the scan is clean.
- `HEAD_MOVED` comes before the gate because a moved head means the confirmed diff is stale. That root cause is more useful than the verdict it invalidates.
- In practice the kit hands back to the owner after the third `FAIL` (ADR-0021 rule 7). So a fourth recording with an unfixed file is a kit fault, and reporting its rows first costs the owner nothing.
- Step 1 already works this way: one failing stage reports only its own errors (the CAP-006 plan).

**(gf-arch20) Where `APPROVAL_NOT_APPLICABLE` sits (CAP-012 Tech Lead open point 1).**
- **The rule.** `APPROVAL_NOT_APPLICABLE` (ADR-0012) is a usage check in step 1. It sits in the globals stage, the stage that already holds `FLAG_NOT_APPLICABLE` for `--as-of`, `AS_OF_INVALID` and `PROFILE_INVALID` (`docs/commands.md`, "Usage checks", item 3). It is not a step 3 check. `APPROVAL_REQUIRED` stays in step 3 group 4.
- **Why argv decides it.** Whether a command takes an approval depends only on the command and its flags: the command name, `--dry-run`, and for `artifact submit` the `--kind` value (ADR-0012, ADR-0021). No M0 rule makes a command gated or ungated by book state. Each command spec declares the condition as a function of its parsed flags. CAP-012 builds that marker, and each gated command's ticket states its condition, as gf-arch10 asks for a flag requirement that depends on other flags (ADR-0007).
- **What it covers.** Any `--approval` or `--approval-file` token, on a command that is not gated (`--version` and `--help` included) or on a gated command's `--dry-run`, with or without `--run` (ADR-0012 and its ADR-0021 amendment).
- **Shape.** Exactly one `APPROVAL_NOT_APPLICABLE` error, however many approval tokens argv holds. `field` names the flag of the first approval token in argv, without dashes: `approval` or `approval-file`. No `file` and no `line`. The message and the hint are fixed text. The hint says to run the command without the approval, and for a dry run, to pass it on the apply.
- **What follows in the order.**
  - The file that `--approval-file` names is never opened here. A missing path, a folder or a FIFO gives `APPROVAL_NOT_APPLICABLE`, not an `INPUT_FILE_*` code. "Reading an input file" below is unchanged: the approval file is read at the head of group 4, which only a gated apply reaches.
  - Earlier stages still win. `--approval ""` is `FLAG_VALUE_INVALID` (stage 2, the CAP-006 empty-value rule), and an unknown flag, an arity fault or a missing required flag also stops the command first.
  - The globals stage lists all of its faults together (gf-arch13). Their order in `errors[]` is `--as-of`, then `--profile`, then the approval error. The approval part of the stage gives at most one error. It is `APPROVAL_NOT_APPLICABLE` when the command takes no approval. Otherwise, when argv holds more than one approval token, it is `FLAG_NOT_APPLICABLE` (ADR-0007, gf-arch20).
  - `NOT_A_BOOK`, `PROFILE_DENIED`, the lock, the scan and the config check all come after it. So an approval on an ungated command against a directory that is not a book gives `APPROVAL_NOT_APPLICABLE`, not `NOT_A_BOOK`.
  - Not ruled here: where a command's own flag-combination check sits in step 1. An example is `FLAG_NOT_APPLICABLE` for `--dry-run` with an ungated kind of `artifact submit` (ADR-0007, CAP-033). So is whether an invalid `--kind` value is refused before the approval check. CAP-033 states both. `UNKNOWN - verify`.

| Case | Outcome | Exit |
|---|---|---|
| an ungated command with `--approval x`, in a directory that is not a book | `APPROVAL_NOT_APPLICABLE` only, `field: approval` | 2 |
| a gated command's `--dry-run` with `--approval-file` naming a missing path | `APPROVAL_NOT_APPLICABLE` only, `field: approval-file`; the path is not opened | 2 |
| an ungated command that takes no `--as-of`, with `--as-of 2026-01-01 --approval x` | `FLAG_NOT_APPLICABLE` (`field: as-of`), then `APPROVAL_NOT_APPLICABLE` (`field: approval`) | 2 |
| an ungated command with `--approval ""` | `FLAG_VALUE_INVALID` only (stage 2) | 2 |
| a gated apply with `--approval x`, while a run is open and no `--run` is given | unchanged: `RUN_FLAG_REQUIRED` (step 3 group 2) | 2 |

Reasons:
- gf-arch10 already splits the codes by when they can be known: `*_MISSING` codes are argv checks, and `*_REQUIRED` codes depend on the book. A `*_NOT_APPLICABLE` code is an argv check by the same rule, like `FLAG_NOT_APPLICABLE`.
- The agent learns before any book work, and no file is read for an approval that would only be refused.
- A read command has no group 4. A step 3 placement would need a second place for reads.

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

**(gf-arch13) Codes of the generic CSV reader (CAP-016).** The eight Tech Lead names are ratified as written. One code is added, `CSV_ENCODING_UNSUPPORTED`. Every code exits 2, and the import writes nothing (NFR-10, ADR-0007). Each error carries `line`, plus `file`, which CAP-017 sets to the import file argument when it maps the reader's problem to the result. CAP-017 registers the codes in `src/core/codes.ts` and `docs/commands.md`.

| Code | `line` | `field` | When | Hint |
|---|---|---|---|---|
| `CSV_ENCODING_UNSUPPORTED` (new) | the first line holding a byte sequence that is not UTF-8 (gf-arch14) or a NUL byte (0x00) | none | the file is not UTF-8, for example Windows-1252 or UTF-16. It is checked over the whole file before tokenising. (gf-arch14) A NUL byte counts as an encoding fault, so a UTF-16 file without a BOM is caught here | export the file as UTF-8 |
| `CSV_SEPARATOR_UNSUPPORTED` | 1 | none | the header record is one field and contains `;`. (gf-arch14) Also: the header record has a syntax fault, and the first physical line (after the BOM) contains `;` and no `,`, as in `"account";"type"` | export with `,` as separator and `.` as decimal point |
| `CSV_MALFORMED` | the line where the record starts | none | RFC 4180 syntax: an unterminated quoted field, a `"` inside an unquoted field, text after a closing quote, a lone CR outside quotes, a blank line, or empty input with no header (line 1). Also a record whose field count differs from the header's; the message gives the expected and found counts | none fixed |
| `COLUMN_MISSING` | 1 | the column name; `instrument` for the identifier group, with a message naming `instrument`, `isin` and `symbol` | always required: `account`, `type`, `currency`. Also `quantity`, `cost_basis` and an identifier when any row is a `position` row, and `amount` when any row is a `cash` row. Once per column | add the column |
| `COLUMN_UNKNOWN` | 1 | the header name as written. (gf-arch15) In the command result (CAP-017), a name longer than 64 code points is cut to its first 64, followed by `...`, and the message says so. The reader's own problem keeps the name whole | not one of the nine ADR-0006 columns (case-sensitive, not trimmed) | the nine names |
| `COLUMN_DUPLICATE` | 1 | the column name | a column named twice | none fixed |
| `DECIMAL_INVALID` | the row's line | the column | a figure fails the ADR-0002 rule 5 pattern (`isDecimalString`). A decimal comma gets its own message | for a decimal comma: use `.` as the decimal point |
| `VALUE_MISSING` | the row's line | the column; `instrument` when a position row has no identifier | a cell that the row's type requires is empty. (gf-arch14) `account`, `type` and `currency` are required on every row, so an empty `type` cell is `VALUE_MISSING`, not `VALUE_INVALID` | none fixed |
| `VALUE_INVALID` | the row's line | the column | a cell outside its allowed set or range: `type` not `position` or `cash`; `currency` not `^[A-Z]{3}$`; a cell filled that the row's type does not use; a figure that breaks the sign rule below | none fixed |
| `ROW_ACCOUNT_MISMATCH` (reused, above) | the row's line | `account` | as in the table above | |

- **Generic names on purpose.** `DECIMAL_INVALID`, `VALUE_MISSING` and `VALUE_INVALID` are not CSV-only. Any later row or entry input reuses them with its own `line` or `field` path, such as a future generic JSON shape through the same mapper, or an ADR-0018 trade batch (see ADR-0018 decision 2, gf-arch13). The `CSV_*` and `COLUMN_*` codes belong to the CSV format.
- **Why `CSV_ENCODING_UNSUPPORTED` is split from `CSV_MALFORMED`.** The owner fixes it with an export setting, as for the separator, and the hint is specific. A Windows-1252 or UTF-16 export is a likely broker default. This is this ADR's own rule against one generic code where the hint differs (Alternatives).
- (gf-arch14) **The CAP-016 Tech Lead defaults, ratified** (plan note 20261128T000708Z-tech-lead-decision-bf4a435c):
  1. **A semicolon export with quoted names** (`"account";"type";"currency"`) gets `CSV_SEPARATOR_UNSUPPORTED`, not `CSV_MALFORMED` (the table row above). Such a header is not one RFC 4180 field, but the owner's fix is still the export setting. The rule cannot misfire on a comma file: a header with no `,` names at most one column, and no valid import has one column.
  2. **Field-count records before a syntax fault** are listed, then the fault, in line order (the CSV stage above). Those records were already found, and the syntax fault is where reading stops.
  3. **A row with an invalid `type`** gets only its `account`, `type` and `currency` checks (the rows stage above). Checking its other cells would guess at its type. ADR-0018 decision 4 (gf-arch14) uses the same rule for a batch entry with an unknown `action`.
  4. **`rows` on both result arms** of `validateRows` is the Tech Lead's call (the function shape). No objection.
- (gf-arch14) **NUL is an encoding fault.** A UTF-16 file without a BOM is valid UTF-8 byte for byte, because every ASCII character becomes the character plus a NUL byte. Without this rule it fails later as `COLUMN_UNKNOWN`, with NUL characters in the header names, and the owner gets no hint about the export setting. No text CSV from a broker holds a NUL byte, and RFC 4180 text data excludes control characters. The check runs in the same pass as the UTF-8 check. `line` is the first physical line that holds either fault. Other control characters are not refused here: cells keep them as written (NFR-14), and escaping them is the output layer's job.
- (gf-arch14) **An empty `type` cell is `VALUE_MISSING`** (the table row above). This matches empty `account` and `currency` cells, and a batch entry with no `action` (ADR-0018 decision 4, gf-arch14). The agent's remedy for `VALUE_MISSING` is "fill it in", and for `VALUE_INVALID` it is "correct it".

**(gf-arch13) Sign of imported figures.** An import states a broker snapshot. Each figure is first checked against the pattern (`DECIMAL_INVALID`), and only a figure that passes is checked for sign.

| Column | Rule | Refusal |
|---|---|---|
| `quantity` (position row) | greater than 0 | `VALUE_INVALID`, `field: quantity`, for `0`, `0.00`, `-0` or any negative value |
| `cost_basis` (position row) | 0 or greater, written without a sign | `VALUE_INVALID`, `field: cost_basis`, for any value starting with `-` |
| `amount` (cash row) | any sign | not refused. A negative amount gives the warning `CASH_NEGATIVE` (exit 0, reused from ADR-0018), naming the line, account and currency. A zero written `-0` is not negative |

- **Decided on the string, never through a number.** A value is negative when it starts with `-` and is not a zero. It is zero when it matches `^-?0(\.0+)?$`.
- **Who enforces it.** The reader's row validation (CAP-016) enforces the `quantity` and `cost_basis` rules, in the cells step of the rows stage. They need no book state, so the owner sees them in the same pass as `DECIMAL_INVALID`. CAP-017 adds the `CASH_NEGATIVE` warning to the dry run and the apply result, so the owner confirms it at the gate.
- **Reasons.**
  - M0 has no short positions. ADR-0018 never stores a quantity of 0 or less: trade quantities are greater than 0, and a position sold to zero is removed. An import that could store one would give position versions a second shape that compute does not handle.
  - A zero holding is not a holding. The reader refuses it rather than silently dropping the row, because the reader never alters input.
  - A zero cost basis is real, for example free shares or a transfer recorded at zero. A negative one has no M0 meaning.
  - Negative cash is a real broker figure (overdraft, margin). ADR-0018 decision 4 already warns rather than refuses for the same reason.
- These are Architect defaults. BA/PM may change the zero-quantity rule, for example to skip such rows with a warning, if a broker's export lists closed positions at 0. Whether the M0 brokers do that is `UNKNOWN - verify`.

**(gf-arch15) Reading an input file (Security/NFR L1).** This covers every file the caller names for a command to read as input:
- the `<file>` positionals of `positions import`, `positions add`, `policy validate`, `policy set`, `instruments set` and `artifact submit`;
- the flag values that name a file to read, such as `--instruments <draft>` (ADR-0021) and `--approval-file` (ADR-0012).

It does not cover a book file the core has already ledgered and reads itself. Those files are guarded by ADR-0004 and ADR-0011, and `ledger adopt <path>` names such files.

| Code | When | Hint |
|---|---|---|
| `INPUT_FILE_UNREADABLE` | the path cannot be inspected, opened or read: it does not exist (`ENOENT`), a path part is not a folder (`ENOTDIR`), permission is denied (`EACCES`), there is a symlink loop (`ELOOP`), or a read fails. The message names the system error code, which is fixed ASCII from Node | check the path and its permissions |
| `INPUT_FILE_NOT_REGULAR` | the path, after following symlinks, is not a regular file: a folder, a FIFO, a socket, or a character or block device | pass a regular file |
| `INPUT_FILE_TOO_LARGE` | the file holds more than 1048576 bytes | the limit is 1048576 bytes (1 MiB); split the file, for example one import per account |

- **Shared shape.** Each code exits 2, carries `file` (the argument as the caller gave it) and no `line` or `field`, and leaves the book unchanged (NFR-10). It is the only error of its check: no parse runs on that file. These codes go into the CAP-006 registry and `docs/commands.md` with the first ticket that uses them.
- **How the file is read.** One function in `src/core/book`, the only tier that touches disk (ADR-0002 rule 2), does it for every command:
  1. `stat` the path, following symlinks. An error gives `INPUT_FILE_UNREADABLE`. Anything but a regular file gives `INPUT_FILE_NOT_REGULAR`, and the file is not opened.
  2. Open it with `O_RDONLY | O_NONBLOCK`, then `fstat` the descriptor. If it is not a regular file now (the path was swapped after step 1), the result is `INPUT_FILE_NOT_REGULAR`. `O_NONBLOCK` means that opening a FIFO swapped in never blocks; on a regular file the flag has no effect.
  3. Read at most 1048577 bytes, looping until end of file or that count. More than 1048576 bytes gives `INPUT_FILE_TOO_LARGE`. The size that `stat` reports never decides acceptance on its own: a FIFO or a device reports 0, and Security/NFR measured `fs.readFileSync('/dev/zero')` still running at 17.5 GB RSS after 20 s. An `fstat` size above the cap may refuse early.
  4. Close the descriptor whatever happens.
  5. The bytes of this one read are the only ones the command uses: it parses them, hashes them and stores them (`imports/<id16>.<ext>`, ADR-0014). The file is never read a second time.
- **Paths.** `src/cli` resolves a relative argument against the working directory (ADR-0002 rule 1) and passes an absolute path. `file` echoes the argument as given. A symlink to a regular file is accepted, because the input lies outside the book. NFR-14's symlink rule is about writes and book paths.
- **Where it sits.** The check runs first in the check that first needs the file's content:
  - for `positions import`, before the CSV stage of the row check (group 5, above);
  - for `positions add`, before the file stage of ADR-0018 decision 4 (`YAML_MALFORMED`);
  - for `--approval-file`, at the head of the approval check (group 4);
  - for a read such as `policy validate <file>`, first among the read's own checks.

  When one check needs two files (`policy set <file> --instruments <draft>`), both are read, and every fault is listed, the positional first. Usage checks still come first. A missing `--account` is `FLAG_MISSING` with no file opened (CAP-017 criteria 11 and 12).
- **Exit 2 for all three.** The caller's argument is wrong, and the book is unchanged. Exit 1 stays for book I/O, git and internal faults (ADR-0007).
- **Why 1 MiB.** Security/NFR measured the worst cases at 5946168: retained heap is 77 to 210 bytes per input byte. A wide header gave these results:
  - 1 MiB: 212 MB heap, 833 MB peak RSS, 178 MB of error JSON;
  - 2 MiB: 429 MB heap, 1.56 GB peak RSS, 356 MB of error JSON;
  - 3 MiB: the error JSON exceeds V8's string limit.

  With no count cap on `errors[]` (ADR-0007, gf-arch15), the cap must be 2 MiB at most. 1 MiB holds about 15,000 to 20,000 position rows, and an M0 portfolio has far fewer. Whether any M0 broker export exceeds 1 MiB is `UNKNOWN - verify` (BA/PM). Raising the cap above 2 MiB first needs a count cap on `errors[]`.
- **One number, no flag.** The cap is a constant in code. Changing it needs an amendment here.
- **Not decided:** reading input from stdin (`-`). No M0 command takes it.

**(gf-arch21) `init`'s refusal order and target check (CAP-007 plan Q4, Q5, QE gap 7).**
- **Order (Q4, ratified).**
  1. The usage checks (step 1 of the order above).
  2. `PROFILE_DENIED`.
  3. `DISPATCH_SETTING_INVALID` with `field: dispatch`. This is `init`'s counterpart of the config check.
  4. `BOOK_EXISTS`.
  5. `INIT_TARGET_NOT_EMPTY`.

  Notes on the order:
  - `init` has no `NOT_A_BOOK`.
  - `init` takes the lock only after it creates `.capdesk/`. A racing `init` that loses the non-recursive `.capdesk/` mkdir gets `BOOK_EXISTS`.
  - This follows the general order: the profile before the config, and the config before the command's own target check, as for `adapter generate` (gf-arch13).
  - Nothing is written, and no directory is created, until every check passes.
- **The target check** gives at most one error, `INIT_TARGET_NOT_EMPTY`, exit 2:
  - **The target exists but is not a directory (Q5, ratified).** The message is fixed text naming the target, which is the caller's own argument. `data.entries` is `[]`.
  - **A directory with entries other than `.git`.** As in the table: the entries go in `data.entries[]`, sorted with `byCodeUnit`, and the message gives the count (ADR-0007, gf-arch15).
  - **(QE gap 7) A directory whose `.git` is a repository with history.**
    - History means that `git for-each-ref` lists at least one ref, or that HEAD resolves to a commit (`git rev-parse --verify -q HEAD`), (OQ-170-1) or `git worktree list --porcelain` names a commit as the HEAD of any worktree, also one whose directory is gone. A ref with a broken name does not count, because git does not list it. An orphan branch or a stash still counts as history, because each leaves a ref.
    - All of these are read-only git calls through the helper with the explicit `--git-dir` and `--work-tree`.
    - A `.git` that is not a repository has no history for this check. Examples: an empty directory, or a file of garbage. The git call exits 128 there, and that exit is neither a refusal nor `INTERNAL_ERROR`. CAP-007 re-plan F5 then prepares that `.git`, or fails with `GIT_FAILED`.
  - **When there are entries, history, or both:** one error. `data.entries` lists the entries, which may be `[]`. The message gives the count when there are entries. When there is history, it also says, as fixed text, that the git repository already has commits. The hint is unchanged.
  - **Accepted targets:** no entry other than `.git`, where `.git` is one of these:
    - absent;
    - a repository with no ref and no commit at HEAD, (OQ-170-1) its own or a worktree's;
    - not a repository (re-plan F5).
  - **Not decided here:** QE gap 8, a `.git` that is a symlink or a gitfile pointing outside the target. Security/NFR rules on it at the CAP-007 review.
- **A missing target (Q5, ratified).**
  - Once every check has passed, `init` creates the target and any missing parent directories, as `git init <dir>` does.
  - The path is the caller's own argument, and `data.book` returns its absolute form.
  - Creating the book root is not a write outside the book: NFR-14 governs paths inside it.
  - If the directories cannot be created, that is an I/O failure: exit 1 `INTERNAL_ERROR` (ADR-0007 Exit codes), with nothing else written.
- **Why gap 7 uses this code.**
  - The ticket scope and this ADR's table row already say "neither empty nor only an empty git repository".
  - The remedy is the same as for a directory that is not empty: choose another directory. So the existing code serves.
  - A book whose genesis entry is not its first commit would mix the owner's earlier history into the book's.
- **(gf-arch55) A target that cannot be searched or read (CAP-091, CAP-087 R3).**
  - **Where in the order.** No new step. Steps 4 and 5 each decide only what they can.
    - Step 4 is decided by `lstat` of `<dir>/.capdesk`. When it succeeds, the result is `BOOK_EXISTS`, as today, whatever the target's modes, so a book at 0100 keeps it. `ENOENT` or `ENOTDIR` means no book, and the check goes on. Any other errno means nobody can tell whether a book is there, so `init` refuses here with the refusal below. This covers a target at 000, 0600 or 0644 (no search) and an existing book whose root is at 000.
    - Step 5 lists the target. When the listing fails, `init` refuses here with the same refusal. This covers a target at 0100 or 0300 (search, no read).
    - The `.git` history check runs only after both, on a target that has been searched and listed.
    - Nothing is written and no directory is created (gf-arch21 order notes). git is never run, so no `GIT_FAILED` names `.git` for a permission fault.
  - **The refusal.**
    - Exactly one error, `INIT_TARGET_NOT_EMPTY`, exit 2.
    - `data.entries` is `[]` because the entries are not known, as for a target that is not a directory. Text mode prints no `  entry:` line.
    - Message: `cannot check the target directory (<ERRNO>): <dir>`.
      - `<ERRNO>` is the system error code, validated as in gf-arch53 (`^[A-Z][A-Z0-9_]*$`, else `UNKNOWN`).
      - No text from Node's error is used: no message, no path, no syscall. So no `scandir` text and no stack appear.
      - `<dir>` is the target as `init`'s other messages print it: the resolved `--book` path. It comes last, as in gf-arch53.
    - Hint: `check that the directory can be read and searched, then run the command again`. It names neither `.git` nor `init`.
  - **Why this code.** It is `init`'s target-check code. The remedy lies in the target directory: fix its modes, or choose another directory. That is the same as for a target that is not a directory, which already uses this code with an empty `data.entries` (Q5). The errno in the message names the fault, as in gf-arch53.
  - **One visible change, same code.** A non-empty target at 0644 or 0600 now gets this message with an empty `data.entries`. Today it lists the entries, because it can be read without search. The code and the exit do not change.
  - **Not covered (CAP-091 scope):**
    - A target whose `stat` fails for a reason other than absence, such as a parent that cannot be searched. It is still taken as missing and ends in `INTERNAL_ERROR` at the create, under the missing-target rule above.
    - An empty target that can be read and searched but not written (0500). ~~It still reaches git and `GIT_FAILED`.~~ (gf-arch56) Covered by the gf-arch56 bullet below (CAP-092).
  - On macOS, the errno for these modes is `UNKNOWN - verify` until a macOS leg runs.
- **(gf-arch56) A target that cannot be written (CAP-092).**
  - **Measured on ba6a8ac** (2026-11-30, Linux, Node 26.12.1, git 2.53.0, uid 1000, the built CLI, targets under the OS temp directory outside any repository; text mode and `--json`):
    - An empty target at 0500 or 0555: exit 1, exactly one `GIT_FAILED`, message `git could not create the repository`, hint `make .git a git repository or remove it, then run init again`, `data` `{}`. Nothing written. There is no `.git`, so the hint misnames the fault.
    - A target at 0500 holding only an empty git repository: git is satisfied, the `.capdesk` mkdir fails, and the result is exit 1 `INTERNAL_ERROR` with Node's `mkdir` text and path and `  stack:` lines. Nothing written.
    - A target at 0500 holding an empty `.git` directory (not a repository): git makes `.git` a repository, writing about 20 entries into it, and then the same `INTERNAL_ERROR`. **A refused `init` writes**, against the gf-arch21 order notes and NFR-10.
    - An empty target at 0300 is CAP-091's case (today `INTERNAL_ERROR` with `scandir` text).
  - **Where in the order.** No new step. Step 5 gains one last check. It runs only on a target that exists and that step 5 would otherwise accept, meaning no entry other than `.git` and no history. `init` then checks that it can write the target directory with `access(<dir>, W_OK)`, Node's `accessSync(<dir>, constants.W_OK)`. When that check fails, `init` refuses here.
    - It runs before the target is created and before git runs. A missing target is not checked and is unchanged: it is created, and a failure there is `INTERNAL_ERROR` (gf-arch21).
    - It comes last in step 5. So `BOOK_EXISTS`, the gf-arch55 refusals, a non-empty target with its entries, and a repository with history keep their results at any mode.
    - It writes nothing. There is no probe file, so no mtime changes either.
    - It is a check, not git's failure mapped afterwards. `gitInit` runs git as a subprocess, so no errno reaches `init`. The gf-arch21 order notes say nothing is written until every check passes, and the empty-`.git` case shows that git writes before the failure surfaces.
  - **The refusal.** The same as gf-arch55's, except the message and the hint.
    - Exactly one error, `INIT_TARGET_NOT_EMPTY`, exit 2. `data.entries` is `[]`, because the target holds no entry other than `.git`. Text mode prints no `  entry:` line.
    - Message: `cannot write to the target directory (<ERRNO>): <dir>`.
      - `<ERRNO>` comes from errnoOf (CAP-087), validated as in gf-arch53. It is `EACCES` on Linux for 0500 and 0555, and `EROFS` on a read-only file system.
      - No text from Node or git is used, and no stack appears.
      - `<dir>` is the resolved `--book` path, last, as in gf-arch55.
    - Hint: `check that the directory can be written, then run the command again`. It names neither `.git` nor `init`.
  - **Why this code.** The same reason as gf-arch55: this is `init`'s target-check code, the remedy lies in the target directory (fix its modes or choose another directory), and the errno in the message names the fault.
  - **Residuals (accepted).**
    - `access` judges by the real uid and gid. capdesk never changes them, so they are the effective ones too. As root the check passes, as git and the mkdir would, so the tests skip as root (the CAP-008 `skipIf(root)` pattern).
    - If the mode changes between the check and git, today's `GIT_FAILED` or `INTERNAL_ERROR` still appears. Only the owner sets the mode.
    - In a writable target, a git fault stays `GIT_FAILED`, for example git missing. That case is out of CAP-092's scope, and so is its hint.
  - On macOS, the errno is `UNKNOWN - verify` until a macOS leg runs.

**(gf-arch22) Heads, stored versions, references and `NO_CHANGE`.**

1. **Reading the heads (SA-C10-1, SA-Q64).** A command that needs a head runs these as its first own checks, after the scan and the config check (gf-arch10). Each is one check under gf-arch13, so it lists all its faults and stops the command when it fails.
   1. **The head check.** It reads `.capdesk/state.yaml`. A missing file is `FILE_MISSING`, and an invalid one is `FILE_MODIFIED` (table above). Otherwise, each head the command needs that is `null` gives its `*_HEAD_NONE`, `POLICY_HEAD_NONE` first (gf-arch12).
   2. **The version read.** It reads each needed head's stored version, policy first, through the ADR-0006 (gf-arch22) read function. It gives `FILE_MODIFIED` for each candidate that is not intact, and `FILE_MISSING` when no intact candidate matches the head id.

   - **Who runs them:** `compute`, `render`, `context` (when a section needs a head), `policy show`, `policy validate` with no `<file>`, and `positions diff` in its no-argument form. `policy validate <file>` reads no head.
   - **A broken head refuses the command, even when only a non-required pack section needs it.** The gf-arch8 fixed line ("Not available: no … version yet.") means that there is no head. It never means that the head cannot be read.
   - **Writes rarely get here.** Every version file and `state.yaml` is ledgered, so the step 2a scan refuses a write first with `OUT_OF_BAND_PENDING`. That includes `policy set`'s comparison with the head and the parent read of an import or batch.
   - **Why exit 2 and not 0 for `policy show` and `policy validate` with no head.** Setup's end state uses "`policy validate` exits 0" as evidence that a valid policy is stored, so a pass on an empty book would prove nothing. This ADR's own rule is "a command needs the policy head and there is none". The gf-arch8 fixed line is for one non-required section of a pack. Here the policy is the whole output.

2. **`positions diff`'s own checks (SA-Q61, SA-Q62, SA-Q64, SA-Q67).** They come after the scan and the config check, in this order.
   - **No-argument form:**
     1. the head check (`POSITIONS_HEAD_NONE`, or the `state.yaml` codes);
     2. the version read of the head;
     3. the version read of the head's `parent`, when it is not `null`. A missing parent is `FILE_MISSING` with `field: parent`.

     A `parent: null` head is BA/PM's call (SA-Q65). ADR-0007 (gf-arch22) gives the shape constraint.
   - **Two-argument form:**
     1. **The reference check**, for `<a>` then `<b>`:
        - `REF_MALFORMED` for a form ADR-0006 (gf-arch22, item 3) does not accept;
        - `REF_NOT_FOUND` when no candidate file holds the reference's id16.
     2. **The read check**, for `<a>` then `<b>`:
        - `FILE_MODIFIED` for each candidate that is not intact. A file is reported once, at its first reference;
        - then, for that reference, `REF_NOT_FOUND` when a full id matches no intact candidate (only a 64-bit prefix collision gets here);
        - or `REF_AMBIGUOUS` when an id16 matches two or more distinct full ids.

     References that resolve to one full id give an empty diff and exit 0.
   - **Shape of the `REF_*` errors here.**
     - `field` is `a` or `b`. There is no `file` and no `line`.
     - The message and the hint are fixed text. The argument as given goes in `data`, never in `message` (ADR-0007, gf-arch15).
     - The Tech Lead plan names the `data` keys.
     - ADR-0022's `line` and its message naming the id belong to `verify`'s artifact tokens. They do not apply to a reference given in argv.
   - **`render changes --since <id>` (CAP-046)** resolves its reference with the same function and gives the same codes, with `field: since`. Its `none` is unchanged (ADR-0010).
   - **Why malformed and absent are split.** Both codes exist. The fixes differ: correct the form, or check which version was meant. `REF_MALFORMED` was defined narrowly for an empty token id (ADR-0022), and "not a reference at all" is the same fault.
   - **Why the book's own references give `FILE_*` and not `REF_*`.** A dangling head or parent is a book integrity fault. Its fix is to restore files, as the scan's own finding says. A `REF_*` code tells the caller to fix the argument. With no argument given, that advice is wrong.

3. **One code for a stored version that does not match its id, for every version kind (SA-C10-4 = SA-Q67): `FILE_MODIFIED`.**
   - Every version file is ledgered, and its ledger hash is its id. So the scan already reports the same path as `FILE_MODIFIED` (in `warnings[]` as `OUT_OF_BAND_PENDING` on a read, ADR-0011).
   - The fix is the same: restore from git, since `NOT_ADOPTABLE` holds for both (ADR-0011).
   - Exit 2, not 1. It is a fault the owner fixes, like a `doctor` finding. Exit 1 is for I/O, git and internal faults (ADR-0007).
   - **Registry.** `FILE_MODIFIED` and `FILE_MISSING` are `error` codes, exit 2, as `doctor` and step 2a already use them in `errors[]` (ADR-0004, ADR-0011). CAP-008 registers them. If CAP-010 or CAP-015 lands first, it registers them instead, and CAP-008 reuses the entries. `REF_MALFORMED` and `REF_NOT_FOUND` are already in `src/core/codes.ts`. `REF_AMBIGUOUS` is new. CAP-015 adds it to the CAP-006 registry and `docs/commands.md`, unless CAP-046 lands first. The `docs/commands.md` command column of `POLICY_HEAD_NONE`, `POSITIONS_HEAD_NONE`, `REF_MALFORMED` and `REF_NOT_FOUND` widens with each ticket that uses them.

4. **`NO_CHANGE` in the order (SA-C10-2). One rule for `policy set`, `instruments set` and `positions import`.**
   - **When.** It is decided last in group 5 (gf-arch13), after the change set is built and every group 5 check has passed. Groups 1 to 4 come first, so `RUN_FLAG_REQUIRED`, `HEAD_MOVED` and `APPROVAL_REQUIRED` still win.
   - **What is compared.**
     - `policy set`: the built version id with the policy head id. The built version has every default materialised (ADR-0017) and is written through `stringifyBook`, so input bytes that differ can build the head.
     - `instruments set`: the bytes of the merged master as it would be written, with the current `instruments.yaml` (ADR-0009).
     - `positions import`: the scoped account's rows and `as_of` with the head's (ADR-0014). Rows are compared field by field as stored strings (ADR-0007, gf-arch22).
     - (gf-arch81) `prices set` (CAP-021): the entry it would write with the recorded entry of the same key, field by field as stored strings. It is ungated and has no dry run, so only "The apply" below applies. Details in the gf-arch81 section.
     - A policy equal to a stored version that is not the head is not `NO_CHANGE`. It is a head move (ADR-0006, gf-arch22).
   - **The apply.**
     - It gives the warning `NO_CHANGE`, exit 0.
     - Nothing is written: no file, no ledger entry, no git call. The approval text is recorded nowhere.
     - The command ends there. Group 6 does not run, so a `NO_CHANGE` inside a run gives no `VERDICT_REQUIRED`: there is no item to gate.
   - **The dry run.**
     - It returns its usual data (the bytes and id, or the diff and `data.head`) plus the `NO_CHANGE` warning, exit 0.
       - (cap-017-arch) **`positions import`.** "Usual data" means the same keys as a passing dry run, `{head, id, positions, cash, diff}`. `head`, `positions` and `cash` hold their values. `id` and `diff` are `null`, with the keys present. These two describe the version the apply would write, and a `NO_CHANGE` apply writes none. The built bytes can still differ from the head, in `origin.file` (other raw bytes, same rows) and in the top-level `as_of`. So a non-empty diff would show changes that never happen, and an empty diff would not be the real difference. The `NO_CHANGE` warning carries the meaning. `policy set` and `instruments set` keep their id, because their built id or bytes equal the head's.
     - With `--run`, it is still a write in the order: it takes the lock, runs the scan, and `readonly` denies it. It records no proposal: no file under `runs/`, no manifest change, no ledger entry.
     - `data.proposal` is `null`, and so is `data.mapping_proposal` for an import (the ADR-0025 precedent for "nothing would be added").
     - The rule 7 `REVISION_LIMIT` check is not reached, because no new proposal would be written (ADR-0021 rule 7, "Re-record").
   - **Why.** A proposal is the bytes the apply would store (ADR-0021 rule 1), and this apply stores nothing. A recorded no-op would claim a change that did not happen (ADR-0004, gf-arch21 item 3). The gate exists to check what enters the book, and nothing does.
   - (cap-022-arch2) **Warnings beside `NO_CHANGE` (QE ruling 3579a368, CAP-022 criterion 26).**
     - **The order.** `warnings[]` lists warnings in the order of the steps that raise them. `NO_CHANGE` is always last, because it is decided last in group 5 (item 4, "When").
       - The apply: the lock's warnings (`LOCK_BROKEN`, ADR-0004 step 2), then the command's own group 5 warnings, then `NO_CHANGE`. A passing apply never holds `OUT_OF_BAND_PENDING`, because step 2a refuses the write (ADR-0011).
       - The dry run takes no lock. It lists the read scan's `OUT_OF_BAND_PENDING` warnings first (ADR-0011 gf-arch52, "The scan warnings come before the read's own warnings"), then the command's own warnings, then `NO_CHANGE`.
       - `policy set` (CAP-022, as built at c0900a9). The apply gives `LOCK_BROKEN`, then `EXCESS_LABELS_UNAVAILABLE`, then `NO_CHANGE`. The dry run gives `OUT_OF_BAND_PENDING` (one per finding), then `EXCESS_LABELS_UNAVAILABLE`, then `NO_CHANGE`. Each entry appears only when it applies.
       - `instruments set` (CAP-011) already follows the rule: the writer's warnings, then the plan's `SLEEVES_UNCHECKED`.
     - **Which own warnings stay on `NO_CHANGE`.** It depends on what the warning describes.
       - A warning that describes the content in force stays, because that content is unchanged and still in force. `policy set` keeps `EXCESS_LABELS_UNAVAILABLE` on `NO_CHANGE`, on both forms. The head policy still holds `excess_must_be_labelled: true`, and `policy validate` and `compute` warn on it. Criterion 26 says "alike", with no exception.
       - A warning that describes the write goes, because nothing is written. `instruments set` drops `SLEEVES_UNCHECKED` on `NO_CHANGE` (`docs/commands.md`: "a written result warns `SLEEVES_UNCHECKED`"; ADR-0009).
       - A ticket that adds a warning to a command with `NO_CHANGE` states which kind it is.
   - **Not covered.**
     - `prices set --correct` keeps ADR-0015 as written: it is ungated and has no dry run.
     - Whether a `positions add` batch can build a version equal to the head is CAP-020's to state (`UNKNOWN - verify`). If it can, this rule applies to it unchanged.
   - **`NO_CHANGE` is a warning** (exit `null` in the registry). The first ticket that emits it registers it: CAP-010, CAP-011 or CAP-017.

| Case | Outcome | Exit |
|---|---|---|
| `policy show` right after `init` | `POLICY_HEAD_NONE` only | 2 |
| `policy show` with a hand-copied `policy.yaml` and `state.yaml` `policy: null` | `POLICY_HEAD_NONE`; the scan's `FILE_UNTRACKED` in `warnings[]` as `OUT_OF_BAND_PENDING` | 2 |
| `policy show` after a hand edit to `policy.yaml` only | answers from the head version file; the scan's `FILE_MODIFIED` on `policy.yaml` in `warnings[]` as `OUT_OF_BAND_PENDING` | 0 |
| `policy show` after one byte of the head's `policy/` file is changed | `FILE_MODIFIED` with `file` naming that path, nothing shown; the scan's finding for the same path in `warnings[]` as `OUT_OF_BAND_PENDING` | 2 |
| `compute` with `state.yaml` `positions: "abc"` | `FILE_MODIFIED`, `file: .capdesk/state.yaml`, `field: positions` | 2 |
| `positions diff` with no argument, no head | `POSITIONS_HEAD_NONE` only | 2 |
| `positions diff HEAD sha256:<valid head id>` | `REF_MALFORMED`, `field: a` | 2 |
| `positions diff <policy id16> <head id16>` | `REF_NOT_FOUND`, `field: a` | 2 |
| `policy set` with an approval, built id equal to the head, inside run R with no verdict | `NO_CHANGE` warning, nothing written, no `VERDICT_REQUIRED` | 0 |
| `policy set --dry-run --run R`, built id equal to the head | `NO_CHANGE` warning, `data.proposal: null`, no ledger entry | 0 |
| `instruments set --dry-run --run R`, merged master identical | the same | 0 |
| `positions import --dry-run --run R`, rows and `as_of` unchanged, with mapping additions | the same, and `data.mapping_proposal: null` | 0 |

**(gf-arch25) The policy check: codes and stages (CAP-010).**

The policy check is the group 5 check of `policy validate <file>` and `policy set <file>`, on the dry run and the apply (gf-arch13). The 200 cap and `data.errors_total` of ADR-0007 (gf-arch18) apply to it. ADR-0007 leaves the order to the Tech Lead plan. The CAP-010 plan's defaults and order are ratified, with the five corrections marked C1 to C5 below.

1. **Codes.** Every code already exists. Each exits 2, except the warning.

   | Fault | Code | `file` | `field`, `line` |
   |---|---|---|---|
   | the policy file cannot be read | `INPUT_FILE_*` (gf-arch15) | the argument as given | none |
   | not one YAML 1.2 document under the ADR-0001 options: invalid UTF-8, a syntax error, a duplicate key, a tag, a merge key, more than one document, or the alias limit; (gf-arch42) any alias at all (ADR-0001 gf-arch42), at the alias's line. (gf-arch42, owner-approved 2026-11-29) The alias limit can no longer be reached, because every alias is refused first. (gf-arch57, owner-approved 2026-11-30) Also a map key that is a list or map (K1), or two keys of one map that read as the same key (K2), at that key's line. A duplicate key keeps its reason and line (ADR-0001 rows "YAML pass order" to "YAML map keys (K1, K2)"). The parse-work budget (P4) cannot be reached by an input of at most 1048576 bytes | `YAML_MALFORMED` (reused, ADR-0018) | the argument | `line` when the parser gives one; no `field` |
   | (C1) the document is not a mapping. An empty file parses as `null`, so it is included | `VALUE_INVALID` | the argument | no `field` |
   | a required key is missing, `null` or an empty string (C1) | `VALUE_MISSING` | the argument | the key's path |
   | a wrong type, a value out of range or pattern, `schema` not 1, an entry of `sleeves` or `vehicles` that is not a mapping, or an unknown key at any level | `VALUE_INVALID` | the argument | the path. For an unknown key, the key's own path. The message lists the allowed keys (ADR-0018, gf-arch14) |
   | a sleeve id given twice | `VALUE_INVALID` | the argument | `sleeves[i].id`, once for each later duplicate |
   | the sleeve targets do not sum to 1 within 1e-9 | `VALUE_INVALID` | the argument | `sleeves[].target`, one error |
   | a sleeve's vehicle weights do not sum to 1 within 1e-9 | `VALUE_INVALID` | the argument | `sleeves[i].vehicles[].weight`, one error per sleeve |
   | a vehicle instrument is not in `instruments.yaml` | `INSTRUMENT_UNKNOWN` (reused, ADR-0014) | the argument | `sleeves[i].vehicles[j].instrument` |
   | an instrument's `sleeve` is not a sleeve of this policy | `SLEEVE_IN_USE` (reused, ADR-0009) | `instruments.yaml` | `[i].sleeve` (C4) |
   | the book's `instruments.yaml` is missing | `FILE_MISSING` (reused) | `instruments.yaml` | none |
   | the book's `instruments.yaml` is not a regular file, cannot be read, does not parse, or fails the ADR-0006 instruments schema. (gf-arch42, owner-approved 2026-11-29) An alias in it is a parse failure (ADR-0001). (gf-arch57, owner-approved 2026-11-30) So is a K1 or K2 key. (gf-arch50, owner-approved 2026-11-30) A master over the parse-work budget is one too, with the message `the instrument master needs more parse work than the limit allows` | `FILE_MODIFIED` (reused) | `instruments.yaml` | none |
   | `cash.excess_must_be_labelled: true` given explicitly | `EXCESS_LABELS_UNAVAILABLE` (warning, ADR-0017) | | |

   - `field` is a path in the file that `file` names: keys joined by `.`, indices in `[]`, and `[]` alone for "every entry". A top-level list has no key, so its paths start with `[i]`.
   - Message and hint are fixed text (ADR-0007, gf-arch15). Input and book text go in `field` or `data`. Numbers, such as the index of the first duplicate, may go in the message.

2. **(C1) `null` counts as absent; an empty string counts as missing.**
   - A required key that is `null` gives `VALUE_MISSING`, as an absent one does. An optional key that is `null` is treated as omitted. Its default is materialised and listed in `data.defaults_applied[]`, so `monitoring: null` lists the two `monitoring` paths.
   - A required string (`base_currency`, a sleeve `id`, a vehicle `instrument`) that is `""` gives `VALUE_MISSING`.
   - This is the rule of the trade batch (ADR-0018 decision 4, gf-arch14) and of an empty CSV cell (gf-arch14 above). The agent's remedy for `VALUE_MISSING` is "fill it in", and for `VALUE_INVALID` it is "correct it".
   - An empty `sleeves` list reaches the rules and fails the targets sum. An empty `vehicles` list fails its weights sum. A sleeve with no vehicles omits the key.

3. **(C2) One error per path.**
   - A value that fails its type gets no range or pattern error.
   - A container that is not of its type (`sleeves` not a list, an entry not a mapping) is not looked into.
   - So the plan's tiebreak "for the same path, by code" never fires. It may stay in code as a guard.

4. **(C3) Unknown keys are input text in `field`.**
   - The key segment of an unknown key's path comes from the input file. ADR-0007 (gf-arch15) applies: the segment keeps at most its first 64 code points, followed by `...`, and the message says so as fixed text. The rest of the path (schema names and indices) is code text and is never cut.
   - The cut is made when the result is built. Sorting uses the uncut path.
   - The rule covers every `field` that holds an input key: this check, the trade batch's `entries[i].<key>` (ADR-0018, CAP-020) and the `instruments set` file (CAP-011). ADR-0007's "in M0 the only such field is `COLUMN_UNKNOWN`" is read under it.

5. **(C4) `SLEEVE_IN_USE`.**
   - The path is `[i].sleeve`, not `instruments[i].sleeve`. `instruments.yaml` is a top-level list (ADR-0006), and `field` is a path in the file `file` names.
   - There is one error per instrument whose `sleeve` the policy lacks, in `instruments.yaml` order. An instrument with no `sleeve` is an unknown and gives none.
   - `data.sleeves_in_use[]` holds `{instrument, sleeve}` for each `SLEEVE_IN_USE` error that is kept, in the same order. Entries after the cut are dropped, as `data.unmapped[]` follows `errors[]` (ADR-0007, gf-arch17).
   - It is the policy side's only code for this fault. That includes setup, where the instrument was stored under `SLEEVES_UNCHECKED` and no earlier policy ever had the sleeve. `SLEEVE_UNKNOWN` stays the `instruments set` code (ADR-0009). The "both directions" that `policy set` checks (ADR-0009) are `INSTRUMENT_UNKNOWN` and `SLEEVE_IN_USE`. FEAT-002 setup step 7, which lists `SLEEVE_UNKNOWN` for `policy set`, is read so (System Analyst).

6. **The book's `instruments.yaml`.**
   - It is read through the book read of ADR-0004 (gf-arch24, item 2), so it is never followed through a link. A regular file whose open or read fails gives `FILE_MODIFIED`, with the system error code in the message (ADR-0004, gf-arch24).
   - In M0 only an unadopted hand edit gets here. So a write stops at step 2a with `OUT_OF_BAND_PENDING` first, and a read gets the scan's finding in `warnings[]` as well.
   - Every later command that reads the master for a check uses the same read and the same two codes (CAP-011, CAP-017, CAP-022).

7. **Stages.** A stage that fails ends the check, and later stages do not run.
   - **S1. The input file read** (gf-arch15): exactly 1 error.
   - **S2. Decode and parse** (fatal UTF-8, then the ADR-0001 options): exactly 1 `YAML_MALFORMED`.
   - **S3. Shape**: every fault, sorted by path, segment by segment:
     - a path comes before every path it is a prefix of;
     - an object's known keys come in schema order, then its unknown keys in input order. Schema order is the key order of the stored version: `schema`, `base_currency`, `sleeves`, `drift_band`, `cash`, `limits`, `monitoring`, and inside each block its ADR-0006 or ADR-0017 order;
     - indices are ascending.
   - **S4. Rules.**
     - **(C5) The book's `instruments.yaml` is read first.** A fault there is the only error of the check, and `data.errors_total` is 1. No rule runs. The plan's "a single error that stops S4" leaves open whether D1 to D3 run first. They do not.
     - (gf-arch84) Intended: `instruments set` gives no `data.errors_total` for the same fault, because it reads `instruments.yaml` among its book reads (ADR-0009 gf-arch76; gf-arch76 "Order", plan step 1), outside its capped check, like item 8's head check and version read; `data.errors_total` belongs to the capped check (ADR-0007 gf-arch18), and here the master read is a stage of that check.
     - Then every rule runs, in rule order, each in document order: D1 duplicate sleeve ids, D2 the targets sum, D3 the weights sums in sleeve order, D4 vehicle instruments in sleeve then vehicle order, D5 instrument sleeves in `instruments.yaml` order.
   - **Sums.** Sums use binary64 `+` in list order. A sum passes when it differs from 1 by at most 1e-9. ADR-0006 states 1e-9 for targets. The same bound holds for vehicle weights, which it left unstated.
   - **`data.errors_total`** is present when any stage fails, S1 included, and absent on success (ADR-0007, gf-arch18). Criterion 13's 250 targets of 2 are 250 S3 faults. `errors[]` holds `sleeves[0].target` to `sleeves[199].target`, and the total is 250.

8. **`policy validate` with no `<file>`.**
   - The head check and the version read (gf-arch22, item 1) take the place of S1. They are not part of the policy check, so their refusals carry no `data.errors_total`.
   - Stored bytes that are intact but fail S2 or S3 give one `FILE_MODIFIED` naming the version path. That is reading R1 (next section), not a list of `VALUE_*` errors.
   - Then S4 runs. The policy-side errors carry `file` set to the version path. Its result carries `data.errors_total` when it fails.

| Case | Outcome | Exit |
|---|---|---|
| `policy validate p.yaml` where `p.yaml` is empty | `VALUE_INVALID` with `file: p.yaml` and no `field` | 2 |
| `drift_band: null` | `VALUE_MISSING`, `field: drift_band` | 2 |
| `monitoring:` with nothing after it, every other field explicit and valid | exit 0; `data.defaults_applied[]` holds `monitoring.stale_positions_days` and `monitoring.stale_price_days` | 0 |
| `sleeves[0].target: "0.5"` (a string) | `VALUE_INVALID`, `field: sleeves[0].target`, and no range error | 2 |
| an unknown key of 100 code points at the top level | `VALUE_INVALID`; `field` holds its first 64 code points and `...`; the message says it was cut | 2 |
| a schema fault and a targets sum fault in one file | the schema fault only (S3 stops the check) | 2 |
| a hand-edited `instruments.yaml` that fails its schema, and a policy with a duplicate sleeve id | `FILE_MODIFIED`, `file: instruments.yaml`, only; `data.errors_total: 1` | 2 |
| setup: an instrument stored with `sleeve: equity-wrold` under `SLEEVES_UNCHECKED`, then `policy set` of a policy without that sleeve | `SLEEVE_IN_USE`, `file: instruments.yaml`, `field: [i].sleeve`, with the pair in `data.sleeves_in_use[]` | 2 |

Reasons:
- Every fault already has a code whose remedy fits, so no code is added (Alternatives).
- Sorting S3 by path, not by the order the schema library reports, keeps the order in this ADR rather than in a library version (NFR-01). The rules are listed in rule order, as the plan chose, so one agent pass fixes one kind of fault.
- `instruments.yaml` goes first in S4 because its remedy (restore from git) is of another kind than every rule fault. Mixing the two would list rule faults judged against a master the book cannot vouch for.

**(gf-arch25) Stored-version read: how many errors (CAP-015 readings R1 to R3).**
- **R1, confirmed for every version kind and every reader.** A stored version that is intact but does not parse, or fails its kind's schema, gives one `FILE_MODIFIED` naming its path. There is no `field`, no `line`, and no `YAML_MALFORMED` or `VALUE_*` list. This covers `compute`, `render`, `context`, `policy show`, `policy validate` with no `<file>` (item 8 above), `positions diff` and the parent read.
  - The table row reads "holds what the core did not write there", and the remedy is the same: restore from git (`NOT_ADOPTABLE`, ADR-0011).
  - In M0 only a hand-placed file named by its own hash gets here.
  - (gf-arch42, owner-approved 2026-11-29) A YAML alias in a stored version of any kind is such a parse failure (ADR-0001). The core never writes one, so only a hand-made file gets this.
  - (gf-arch57, owner-approved 2026-11-30) So is a map key that is a list or map (K1), or two keys of one map that read as the same key (K2). The core writes neither.
  - (gf-arch50, owner-approved 2026-11-30) So is a version whose parse-work count is over the budget (P4), with the message `the stored version needs more parse work than the limit allows`. The core's writers run the same count, so only a hand-placed file gets this.
  - A version written by a later capdesk under a newer schema is not an M0 case. The ADR that adds that schema states what an older core does with it.
- **R2, confirmed.** Item 1.2 of the gf-arch22 section reads so for every reference the book holds:
  - first, `FILE_MODIFIED` for each candidate that is not intact;
  - then `FILE_MISSING`, only when that reference got no `FILE_MODIFIED` and no intact candidate matches its id.

  So one changed byte in a head or a parent file gives exactly one error, as the gf-arch22 case table, CAP-010 criterion 20 and CAP-015 criterion 12 state.
- **R3, corrected (CAP-062).** In the read check of the two-argument form (gf-arch22, item 2), a reference with a candidate that is not intact gets no `REF_*` error.
  - This holds whether that file's `FILE_MODIFIED` was reported at this reference or at the earlier one. A file is reported once.
  - `REF_NOT_FOUND` in the read check is for a full id whose candidates are all intact and none matches. As item 2 says, only a 64-bit prefix collision gets there.
  - So with V1 changed, `positions diff <V1 id16> <V1 full id>` gives exactly 1 error: `FILE_MODIFIED` at `a`, and nothing for `b`.
  - The plan's reading gave 2 errors (`REF_NOT_FOUND` for `b`). Under it, a full-id reference always added an error while an id16 reference did not, so the count depended on the form of the argument. It would also tell the caller to fix an argument that was right.

**(gf-arch39, owner-approved 2026-11-29) `VERSION_TOO_LARGE`, the version write cap.** The rule is ADR-0006 "The write cap". This section gives the code.
- **Registry.** `error`, exit 2. The first ticket that emits it registers it in the CAP-006 registry and `docs/commands.md`: the positions writer-cap ticket or CAP-010 (criterion 23). The other reuses the entry.
- **Shape.** Exactly one error and nothing else in `errors[]`:
  - `code: VERSION_TOO_LARGE`;
  - `message: the new version would be larger than 16777216 bytes`, fixed ASCII, built from `VERSION_FILE_MAX_BYTES`, with no row, account, sleeve, instrument or path text;
  - `hint: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`;
  - no `file` (the version's name is never shown, because it is never written), no `line`, no `field`;
  - no `data` key. It is not part of a capped check, so there is no `data.errors_total` (ADR-0007, gf-arch18).
- **Order.** Group 5, after every input check of the command (the row check for an import, the batch check for `positions add`, S1 to S4 for `policy set`), on the built bytes, before the self-parse. For `policy set`, it also comes before the lookup of the built id16 (ADR-0006 gf-arch22 item 2, gf-arch42) and before `NO_CHANGE`. It and `NO_CHANGE` never both apply (ADR-0006).
- (gf-arch50, owner-approved 2026-11-30) **The second message (P4).** When the byte comparison passes, the writer runs the parse-work count on the same bytes, at the same place in the order. A count over `PARSE_WORK_MAX` gives the same one error with every field as above, except the message:
  - `message: the new version would need more parse work than the read limit allows`, fixed ASCII, with no number and no file text;
  - the hint stays `a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)`.

  A version over both limits gets the byte message, because the byte comparison runs first. The registry entry is unchanged (`error`, exit 2). `docs/commands.md` gains the second message in the ticket that first emits it, the P4 ticket. Nothing is written, and the dry run refuses the same way.
- **The dry run** runs the same check and gives the same one error, with no bytes, no id and no proposal. With `--run`, it records nothing.
- **Exit 2, not 1.** The book is sound and the input is refused, so it is a validation refusal (NFR-10). Exit 1 is for I/O, git and internal faults (ADR-0007).
- **Why a new code.** No existing code fits. `INPUT_FILE_TOO_LARGE` is about the caller's file, and the file here may be small. A version grows with the accounts it carries forward and with instrument id length. `FILE_MODIFIED` says the book holds something the core did not write, which is false here.
- (gf-arch76) **`instruments set`: the master and the unknowns list** (CAP-011 D1 and D3). `instruments.yaml` and `unknowns.yaml` are not stored versions (ADR-0009, Versioning). The refusal is the same one, though: the core does not write a book file that its own reader refuses. So `instruments set` reuses this code. The shape is the one above: exactly one error, no `file`, `line` or `field`, no `data` key and no `data.errors_total`. The messages and hints are fixed ASCII, built from `VERSION_FILE_MAX_BYTES`, with no instrument id, name, sleeve or path text. The checks run in this order, and the first that fails gives the one error:

  | Check | Message | Hint |
  |---|---|---|
  | 1. the built master is larger than 16777216 bytes | `the new instrument master would be larger than 16777216 bytes` | `the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)` |
  | 2. the built master is at most 16777216 bytes and its parse-work count is over `PARSE_WORK_MAX` | `the new instrument master would need more parse work than the read limit allows` (ADR-0006 gf-arch50, verbatim) | the same |
  | 3. (gf-arch76, owner-approved 2026-11-30) the built `unknowns.yaml` is larger than 16777216 bytes (ADR-0009, gf-arch76) | `the new unknowns list would be larger than 16777216 bytes` | `each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is 16777216 bytes (16 MiB)` |

  - **Order.** Group 5, after every input check and the 200 cap (the CAP-011 Tech Lead plan's steps 1 to 6), on the built bytes, before the self-parse and before `NO_CHANGE`. A file of exactly 16777216 bytes is accepted. The dry run runs the same checks and gives the same one error.
  - **No parse-work check on the unknowns list.** Its entries have one fixed shape, and every value but the instrument id in `subject` is fixed. At 16777216 bytes its count is about 65% of `PARSE_WORK_MAX`, so check 3 always binds first. Measured (gf-arch76, yaml 2.9.1, Node 26.12.1): 91580 entries, 16776707 bytes, count at most 93667536 of 144179200.
  - **Registry and docs.** The registry entry is unchanged (`error`, exit 2). In `docs/commands.md`, the codes-table Commands cell keeps its start, `every command that writes a stored version`, and gains `instruments set`. The hint line `` - `VERSION_TOO_LARGE`: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB) `` stays as it is. The `instruments set` messages and hints go in that command's section. So no `VERSION_TOO_LARGE` assertion in `test/core/codes.test.ts` moves (lines 234 to 251 at the CAP-010 head 6892f04).

| Case | Outcome | Exit |
|---|---|---|
| a change whose built position version is 16777217 bytes or more, apply or dry run | `VERSION_TOO_LARGE` only; no version file, `state.yaml` unchanged, no ledger entry, no commit | 2 |
| a change whose built position version is exactly 16777216 bytes | stored as usual | 0 |
| `policy set` whose built version is larger than 16777216 bytes, apply or dry run (CAP-010 criterion 23) | `VERSION_TOO_LARGE` only; book byte-identical | 2 |
| `policy validate <file>` of the same file | not checked; the policy check's result | 0 or 2 |
| (gf-arch50, owner-approved 2026-11-30) a change whose built position version is at most 16777216 bytes but whose parse-work count is over `PARSE_WORK_MAX` (for example cash rows only, over about 14.56 MiB), apply or dry run | `VERSION_TOO_LARGE` only, with the second message; no version file, `state.yaml` unchanged, no ledger entry, no commit | 2 |
| (gf-arch50, owner-approved 2026-11-30) a cash-only change at the largest row count whose count is at most `PARSE_WORK_MAX` | stored as usual | 0 |
| (gf-arch76) `instruments set` whose built master is 16777217 bytes or more, apply or dry run (CAP-011 criterion 15) | `VERSION_TOO_LARGE` only, check 1 message; book byte-identical | 2 |
| (gf-arch76) `instruments set` whose built master is at most 16777216 bytes and over `PARSE_WORK_MAX`, apply or dry run (CAP-011 criterion 16) | `VERSION_TOO_LARGE` only, check 2 message; book byte-identical | 2 |
| (gf-arch76) `instruments set` whose built master is over both limits | `VERSION_TOO_LARGE` only, check 1 message | 2 |
| (gf-arch76) `instruments set` whose built master is exactly 16777216 bytes and within the budget | written as usual | 0 |
| (gf-arch76, owner-approved 2026-11-30) `instruments set` whose master passes checks 1 and 2 and whose built `unknowns.yaml` is 16777217 bytes or more, apply or dry run. Reachable from one input: on a fresh book, a 1 MiB flow-style file of 24416 minimal entries (`id`, `name`, `type`, `currency` only) builds a 1585708-byte master and a 17500944-byte `unknowns.yaml` (measured, gf-arch76) | `VERSION_TOO_LARGE` only, check 3 message; book byte-identical | 2 |
| (gf-arch76, owner-approved 2026-11-30) the same with a built `unknowns.yaml` of at most 16777216 bytes | written as usual | 0 |

**(gf-arch81) `prices set`: the pair form, the value, the re-set and the write check (CAP-021 E1 to E5).** The CAP-021 Tech Lead plan (context `cap-tl-batch4`, note 20261201T134720Z-tech-lead-decision-7dd271de) fixed the `field` names `instrument`, `value`, `date` and `currency`, the argv checks of `--date` (`isIsoDate`) and `--currency` (`^[A-Z]{3}$`), both `FLAG_VALUE_INVALID` in step 1, and the group 5 order. All of these are confirmed. This section adds the rest. No new code: `DECIMAL_INVALID` (gf-arch13) and `PRICE_CONFLICT` (ADR-0006, ADR-0011) are named already, and the first ticket that emits each one registers it.
- **E2, the two forms of the first argument.** An argument that holds `/` is an FX pair. Any other argument is an instrument id. The master id pattern (`^[A-Z0-9][A-Z0-9._-]*$`) has no `/`, so the two forms cannot clash. A six-letter `USDEUR` is an instrument id.
  - **Spelling:** `<BASE>/<QUOTE>`, matching `^[A-Z]{3}/[A-Z]{3}$`, for example `USD/EUR`. It writes `{base: USD, quote: EUR, rate: <value>, source: manual}`. One USD is worth `<value>` EUR (ADR-0006, gf-arch81).
  - **`--currency` for a pair** is the currency the value is expressed in, as for a close. So it must equal the quote. Otherwise the result is `CURRENCY_MISMATCH`, `field: currency` (the same code as a close whose currency is not the master's, table row above).
  - **A malformed pair**, which holds `/` but does not match the spelling (`usd/eur`, `USD/EURO`, `USD/`, `USD/EUR/GBP`), gives `VALUE_INVALID`, `field: pair`, with a message that states the form. A pair whose quote equals its base (`EUR/EUR`) gives `VALUE_INVALID`, `field: pair`. `field` names the argument as the command spec names it (`<instrument|pair>`, the gf-arch22 precedent), so an instrument fault names `instrument` and a pair fault names `pair`.
  - **The master** is not read for a pair, because no check of a pair needs it. A close reads it at step 1, as the plan says.
  - **The key** of a rate is the pair. The inverse pair is another key and is not a conflict.
- **The group 5 order, by form.** A fault at steps 2 to 4 is listed with the others from those steps, in that order. A fault at step 2 skips step 4. Steps 1 and 5 each give one error and stop the command.

  | Step | Close (`<instrument>`) | Pair (`<BASE>/<QUOTE>`) |
  |---|---|---|
  | 1 | the master read: a fault is the sole error (gf-arch25 C5) | none |
  | 2 | `INSTRUMENT_UNKNOWN`, `field: instrument` | the form, then base not equal to quote: `VALUE_INVALID`, `field: pair` |
  | 3 | the value: `DECIMAL_INVALID`, else `VALUE_INVALID`, `field: value` | the same |
  | 4 | `--currency` equal to the master's currency: `CURRENCY_MISMATCH`, `field: currency` | `--currency` equal to the quote: `CURRENCY_MISMATCH`, `field: currency` |
  | 5 | the prices file read (ADR-0011, gf-arch81 reading table): one `FILE_MODIFIED` | the same |
  | 6 | an entry with the same key: byte-equal, `NO_CHANGE`; otherwise `PRICE_CONFLICT`, exactly one error | the same |
  | 7 | build, then the write check (below), then write | the same |

- **E3, a value that is not a decimal string.** It gives `DECIMAL_INVALID`, `field: value`. The rule is the gf-arch13 one for figures: the pattern first (`isDecimalString`), and the sign only for a value that passes. `DECIMAL_INVALID` is generic on purpose (the CSV reader codes section). The messages are the CSV reader's: `not a decimal number`, or `decimal comma found` with the hint `use '.' as the decimal point`. So `abc`, `1e3`, `+5`, `.5` and `01` are `DECIMAL_INVALID`, and `1,5` gets the decimal comma text. A value that passes and is `0`, `0.00`, `-0` or negative gives `VALUE_INVALID`, `field: value`, with a message that states the range (greater than 0), decided on the string as gf-arch13 does. One value gives at most one of the two codes. `DECIMAL_INVALID` is not registered at 2f28161 (it is a local type in `src/core/positions/csv.ts`). The first of CAP-017, CAP-020 and CAP-021 to merge registers it in `src/core/codes.ts` and `docs/commands.md` (`error`, exit 2), and the others reuse the entry. There is no length cap on the value (Alternatives, gf-arch81).
- **E4, the identical re-set.** An entry is identical when the entry `prices set` would write equals the recorded one field by field, comparing each string byte for byte: `close` or `rate`, `currency`, and `source`. The key is already equal. This is gf-arch22 item 4 for `prices set`.
  - Identical: the warning `NO_CHANGE`, exit 0, with the command's usual data. Nothing is written: no file, no ledger entry, no git call. It is decided at step 6, after every input check and the read, so step 7 does not run. A re-set never builds a file, so it and the write check never both apply.
  - Not identical: `PRICE_CONFLICT`, exactly one error, the book unchanged. That includes a value of the same amount written differently: `101.250` over a recorded `101.25`. The string is what the book stores and what the selection id hashes (ADR-0006). The message must not call the two amounts different; it may name the recorded value, which passed the reader's decimal check. Its text is the Tech Lead's. In M0 neither the message nor the hint names `--correct` (CAP-021 criterion 2).
- **E1, the write check (owner decision pending, item W1; gf-arch82: owner-approved 2026-12-01, note 2c547605).** `prices/<date>.yaml` is not a stored version, but the refusal is the same one: the core does not write a book file that its own read refuses (the gf-arch76 `instruments set` reasoning). So `prices set` reuses `VERSION_TOO_LARGE`, with the same shape: exactly one error, exit 2, no `file`, `line` or `field`, no `data` key and no `data.errors_total`. The messages and the hint are fixed ASCII, built from `VERSION_FILE_MAX_BYTES`, with no instrument, pair, value or date text. The checks run on the built bytes at step 7, before anything is written, in this order, and the first that fails gives the one error. A file of exactly 16777216 bytes is accepted.

  | Check | Message | Hint |
  |---|---|---|
  | 1. the built prices file is larger than 16777216 bytes | `the new prices file would be larger than 16777216 bytes` | `a prices file holds every close and rate for one date; the limit is 16777216 bytes (16 MiB)` |
  | 2. the built prices file is at most 16777216 bytes and its parse-work count is over `PARSE_WORK_MAX` | `the new prices file would need more parse work than the read limit allows` | the same |

  - **Both checks are needed.** Minimal rates reach the budget first: 201366 of them make 15303837 bytes and count 144178491, and one more counts 144179207. Closes with four-character ids reach the bytes first: 192841 of them make 16777188 bytes and count 138074591, and one more makes 16777275 bytes. Measured with `stringifyBook` and `parseWork` of main 2f28161 on the `{closes, fx}` form above (gf-arch81). The Tech Lead re-measures them with the CAP-021 builder (`UNKNOWN - verify` until then).
  - **What it refuses (W1).** No command at 2f28161 writes a prices file, so nothing accepted today is refused. Against the command as specified ("adding is allowed"), W1 refuses an addition that would take one date's file past either limit. Examples: more than about 192841 closes for one date with short ids, more than 201366 minimal rates for one date, or the 129th close of 131071 digits for one date. A real date is far below: 1000 closes and 50 rates make 108166 bytes and count 752109. The remedy is to give fewer prices for that date, or shorter values. Without W1, `prices set` could write a file its own read refuses with `FILE_MODIFIED`. Every later `prices set` and every price read for that date would then fail, and a restore from git would bring back the same file.
  - **Registry and docs.** The registry entry is unchanged. In `docs/commands.md`, the codes-table Commands cell keeps its start, `every command that writes a stored version`, and gains `prices set`. The hint line stays as it is. The messages and the hint go in the `prices set` section, as for `instruments set`, so no `VERSION_TOO_LARGE` pin in `test/core/codes.test.ts` moves (lines 234 to 251 at main 2f28161).
- **Registry and docs for the reused codes.** The codes-table Commands cells of `CURRENCY_MISMATCH`, `INSTRUMENT_UNKNOWN`, `VALUE_INVALID`, `NO_CHANGE`, `FILE_MODIFIED` and `VERSION_TOO_LARGE` gain `prices set`. `PRICE_CONFLICT` is registered by CAP-021, or by CAP-086 if it merges first (ADR-0011 gf-arch53).

| Case | Outcome | Exit |
|---|---|---|
| (gf-arch81) `prices set USD/EUR 0.92 --date 2026-11-27 --currency EUR`, no file for the date | written: `fx` holds `{base: USD, quote: EUR, rate: "0.92", source: manual}`, and `closes` is `[]` | 0 |
| (gf-arch81) the same with `--currency USD` | `CURRENCY_MISMATCH`, `field: currency`; book unchanged | 2 |
| (gf-arch81) `prices set usd/eur 0.92 …` or `EUR/EUR` | `VALUE_INVALID`, `field: pair`; book unchanged | 2 |
| (gf-arch81) `prices set ETF-WORLD abc …` or `1,5` | `DECIMAL_INVALID`, `field: value`; book unchanged | 2 |
| (gf-arch81) `101.25` again over a recorded `101.25` | `NO_CHANGE` warning; no file, ledger entry or commit | 0 |
| (gf-arch81) `101.250` over a recorded `101.25` | `PRICE_CONFLICT`, exactly 1 error; book unchanged | 2 |
| (gf-arch81) `EUR/USD` on a date that holds `USD/EUR` | written as a second rate | 0 |
| (gf-arch81, owner decision pending, W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) an addition whose built file is 16777217 bytes or more | `VERSION_TOO_LARGE` only, check 1 message; book unchanged | 2 |
| (gf-arch81, owner decision pending, W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) an addition whose built file is at most 16777216 bytes and over `PARSE_WORK_MAX` | `VERSION_TOO_LARGE` only, check 2 message; book unchanged | 2 |
| (gf-arch81, owner decision pending, W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) an addition whose built file is exactly 16777216 bytes and within the budget | written as usual | 0 |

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
- (gf-arch13) **List every failing step 3 check, not only the first.** It would save a round trip in a few cases. Rejected: several checks depend on an earlier one's result (the verdict on the approval's items, the `mapping` scope on resolved rows), so the list would hold guesses or partial checks. The order also keeps one rule from step 1 to step 3.
- (gf-arch13) **`DISPATCH_REQUIRED` before `RUN_OPEN`, the order in which the gf-arch10 list mentions them.** Rejected: that list was not an order, and a flag cannot fix `RUN_OPEN` (reasons above).
- (gf-arch13) **`REVISION_LIMIT` for the (`positions`, account) scope before the rows, because `--account` gives that scope from argv.** Rejected: it would check `REVISION_LIMIT` in two places, since the `mapping` scope is known only after resolution.
- (gf-arch13) **`ROW_*` prefixes for the generic cell codes (`ROW_VALUE_INVALID` and others).** Rejected: the cell codes also fit a trade batch entry, which is not a row. The existing `ROW_*` codes name faults that involve the row as a whole.
- (gf-arch13) **A separate code for out-of-range figures (`VALUE_OUT_OF_RANGE`).** Rejected: the remedy is the same as for any other invalid cell, which is to fix the value. The message states the range.
- (gf-arch13) **Accept negative quantities as short positions.** Rejected for M0: no M0 path creates or computes them.
- (gf-arch14) **The chain bound `REVISION_LIMIT` in group 6, after `VERDICT_REQUIRED`.** Rejected: a `PASS` cannot lift it, and it would split `verify` step 4 in two.
- (gf-arch14) **`ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED` and `verify` as one check, all listed together.** Rejected: a duplicate's `verify` reasons send the agent to fix an artifact it has already stored.
- (gf-arch14) **`SUPERSEDES_REQUIRED` as its own check before `verify`.** Rejected: when the head has a `FAIL`, it costs a round trip (add `supersedes`, resubmit, only then see `BLOCK_STALE`).
- (gf-arch14) **A field-count fault before a syntax fault: report only the syntax fault.** Rejected: it drops faults already found, and the owner would meet them on the next try.
- (gf-arch14) **Refuse every C0 control character as an encoding fault.** Rejected: only NUL marks a UTF-16 file. A stray control character in a cell is a cell value, kept as written (NFR-14).
- (gf-arch15) **Check the size with `stat` only.** Rejected: a FIFO or a device reports size 0 and then reads without end (Security/NFR measured `/dev/zero`).
- (gf-arch15) **One code for every input-file fault.** Rejected: the remedies differ (fix the path, pass a regular file, split the file), and this ADR splits a code where the hint differs.
- (gf-arch15) **A code per system error (`INPUT_FILE_NOT_FOUND`, `INPUT_FILE_DENIED`, …).** Rejected: the remedy is the same, and the message already names the system error code.
- (gf-arch15) **Exit 1 for an unreadable input file, as an I/O fault.** Rejected: the caller named the file. ADR-0007's exit 1 class is for faults in the book, git and the program.
- (gf-arch15) **A `--max-bytes` flag, or a cap in the book config.** Rejected: the cap is a safety bound, not a preference, and a larger cap needs the error-count cap first.
- (gf-arch15) **A cap per format.** Rejected for M0: every M0 input is small, and one number is easier to document and test.
- (gf-arch15) **Read the file in `src/cli` and pass bytes to the library.** Rejected: the library entry would then lack the checks, which breaks library parity (ADR-0007). `src/core/book` is already the disk tier.
- (gf-arch20) **`APPROVAL_NOT_APPLICABLE` at the head of the approval check (step 3 group 4), next to `APPROVAL_REQUIRED`.** Rejected. It would need a book, the lock and a config load to refuse what argv already shows. A directory that is not a book would give `NOT_A_BOOK` first and hide the fix that needs no book. A read has no group 4.
- (gf-arch20) **A stage of its own after the globals stage.** Rejected: one more stage for one code, when the globals stage already lists a misapplied global flag.
- (gf-arch21) **A new code for a repository with history (such as `INIT_TARGET_HAS_HISTORY`).** Rejected. The remedy is the same as for a directory that is not empty, and the table row already covers the case. An existing code is preferred.
- (gf-arch21) **`BOOK_EXISTS` for a repository with history.** Rejected. There is no book there.
- (gf-arch21) **`NOT_A_BOOK` for a target that is not a directory.** Rejected. `init` is exempt from `NOT_A_BOOK`, and the remedy differs.
- (gf-arch21) **Refuse a missing target.** Rejected. `git init <dir>` creates the path, and the owner named it.
- (gf-arch22) **`policy show` with no head exits 0 with `data.policy: null` and a fixed line.** Rejected. The reasons are in the gf-arch22 section, item 1.
- (gf-arch22) **A new code for a version whose bytes do not match its id (`VERSION_HASH_MISMATCH`).** Rejected. The scan already names the same path `FILE_MODIFIED`, and the fix is the same. An existing code is preferred.
- (gf-arch22) **`REF_NOT_FOUND` for a dangling head or parent.** Rejected. It tells the caller to fix an argument the caller did not give.
- (gf-arch22) **`REF_NOT_FOUND` for a malformed reference too.** Rejected. `REF_MALFORMED` exists and its fix differs.
- (gf-arch22) **Resolve an ambiguous id16 to the lowest `<NNNN>`.** Rejected. The read would silently pick one of two versions, which breaks the rule that the core never guesses.
- (gf-arch22) **`NO_CHANGE` after the gate (group 6), so a run still needs a `PASS`.** Rejected. The gate checks what enters the book, and nothing does. It would cost a Compliance review of a no-op.
- (gf-arch22) **Record a `NO_CHANGE` dry run's proposal under `--run`.** Rejected. That proposal is not what the apply would store, and the gate would review a no-op.
- (cap-017-arch) **A `NO_CHANGE` import dry run returns the built id and `diffVersions(head, built)`.** Rejected. It names a version that is never written, and its diff can show `origin` and top-level `as_of` changes for a step that changes nothing.
- (cap-022-arch2) **The command's own warnings before `LOCK_BROKEN` on the apply.** Rejected. The lock is taken before group 5 runs, so this would list warnings out of step order. It would also break the ADR-0011 rule that the lock's warnings come first, and the `instruments set` order already built.
- (cap-022-arch2) **Drop `EXCESS_LABELS_UNAVAILABLE` on a `NO_CHANGE` `policy set`, as `instruments set` drops `SLEEVES_UNCHECKED`.** Rejected. The excess warning describes the policy in force, which a no-op leaves in force. `policy set` would be the one command that hides it, against criterion 26's "alike". `SLEEVES_UNCHECKED` describes a write, and a no-op writes nothing.
- (gf-arch25) **Policy-specific codes (`POLICY_INVALID`, `TARGETS_SUM_INVALID` and the like).** Rejected. The generic codes were named for reuse ("Generic names on purpose", above), and the remedy is the one `VALUE_INVALID` already gives. The message states the rule.
- (gf-arch25) **`SLEEVE_UNKNOWN` for an instrument sleeve the policy lacks when no earlier policy had it (setup).** Rejected. ADR-0009 gives the policy side `SLEEVE_IN_USE`. Two codes for one check on one command would make the agent branch on history it cannot see.
- (gf-arch53) **A new code for a directory the book check cannot search (for example `BOOK_UNREADABLE`).** Rejected. Every command would gain a code in its refusal docs, and its place and exit 2 would be `NOT_A_BOOK`'s. The errno in the message names the fault, as doctor's do. Also rejected: `INPUT_FILE_UNREADABLE`, which is a code for an argv input file, and the errno in `field`, which names a field of a file (ADR-0007).
- (gf-arch55) **A new code for a target `init` cannot search or read (for example `INIT_TARGET_UNREADABLE`).** Rejected. The remedy is the target-check remedy, an existing code is preferred, and the errno in the message names the fault, as in gf-arch15 and gf-arch53. These codes do not fit either:
  - `BOOK_EXISTS`: no book is known to be there;
  - `NOT_A_BOOK`: `init` is exempt from it (gf-arch21);
  - `GIT_FAILED`: it names git, and its exit is 1;
  - `INPUT_FILE_UNREADABLE`: it is for an argv input file, as gf-arch53 found.
- (gf-arch55) **A separate first target check, "the target can be searched and listed", before step 4.** Rejected. An existing book at 0100 would lose `BOOK_EXISTS`, which can be decided there.
- (gf-arch55) **Keep `INTERNAL_ERROR` and only clean its text (CAP-079).** Rejected for `init`. The caller named the target, so a refusal names the fault. ADR-0007's exit 1 class is for faults in the book, git and the program (gf-arch15).
- (gf-arch56) **Map git's failure instead of checking first (keep `GIT_FAILED`, or turn it into the target refusal, with a better hint).** Rejected. git runs as a subprocess, so no errno reaches `init`. A target holding an empty `.git` gets written before the failure, which breaks the gf-arch21 order notes. And `GIT_FAILED` names git, with exit 1, for a fault that lies in the target.
- (gf-arch56) **A write probe (create and remove a temporary file in the target).** Rejected. It writes, it changes the target's mtime, and a crash leaves the file behind. `access(W_OK)` answers the same question without writing.
- (gf-arch56) **A new code (for example `INIT_TARGET_NOT_WRITABLE`).** Rejected for the gf-arch55 reasons: the remedy is the target-check remedy, an existing code is preferred, and the errno in the message names the fault.
- (gf-arch56) **The write check first in step 5, or before step 4.** Rejected. A non-empty target or a repository with history at 0500 would lose its entries or its history message, and a book at 0500 would lose `BOOK_EXISTS`.
- (gf-arch56) **Reuse the gf-arch55 message and hint.** Rejected. "cannot check" and "read and searched" would misname a fault where the check succeeded and only writing fails.
- (gf-arch25) **A new code for a broken `instruments.yaml` (`INSTRUMENTS_INVALID`).** Rejected. It is a ledgered core file holding what the core did not write, which is the `FILE_MODIFIED` row. The remedy is the same.
- (gf-arch25) **List the faults of a broken `instruments.yaml` field by field.** Rejected. It cannot be adopted, so the only remedy is to restore it, and `doctor` already names the path.
- (gf-arch25) **Read `instruments.yaml` before S1.** It would report a broken book before any input fault, like the head check. Not chosen. `policy validate <file>` reads no head, the master is needed only by D4 and D5, and the owner can fix the draft's syntax while the book waits for a restore.
- (gf-arch25) **`null` on any key as a wrong type (`VALUE_INVALID`).** Rejected. The trade batch and the CSV reader count an empty value as missing. A `monitoring:` key left empty is a common half-written block, and materialising its defaults is shown in `data.defaults_applied[]`.
- (gf-arch25) **`REF_NOT_FOUND` for a full-id reference whose only candidate is not intact (the CAP-015 plan's R3).** Rejected (the R3 bullet above).
- (gf-arch76) **A new code for the `instruments set` write checks (for example `BOOK_FILE_TOO_LARGE`).** Rejected. The shape, the place in the order, the exit and the remedy class are those of `VERSION_TOO_LARGE`, and the message names the file. A second code would add a registry entry, a docs row and a test pin for the same refusal. The cost of reuse is a code name that says "version" for two files that are not versions. Codes are identifiers, and the message carries the meaning.
- (gf-arch76) **`INPUT_FILE_TOO_LARGE` for the master or unknowns check.** Rejected for the gf-arch39 reason: the caller's file may be small. A 1 MiB input can build a master or an unknowns list over the bound.
- (gf-arch81) **A length cap on a price value (most digits), alone or with the write check.** Rejected. Alone, it cannot bound the file, because a date may hold any number of FX pairs. With the write check, it adds a second constant and a second refusal of input for no case the write check misses. A long value costs bytes, and the write check counts them; in double quotes it also costs parse work (ADR-0001 P4b part d). Whether a close or rate is too large or too small for binary64 when compute reports it is a question for CAP-022: quantities have the same unbounded grammar.
- (gf-arch81) **A new code for the prices write check.** Rejected for the gf-arch76 reason: the shape, the order, the exit and the remedy class are those of `VERSION_TOO_LARGE`, and the message names the file.
- (gf-arch81) **`VALUE_INVALID` for a value that is not a decimal string**, with a message naming the pattern. Rejected. gf-arch13 gives figures the pattern code first and the range code second, and `DECIMAL_INVALID` is generic on purpose. An agent then reads one code per fault kind for every figure the core takes.
- (gf-arch81) **The pair spelled `USDEUR` or as two flags (`--base`, `--quote`).** Rejected. A six-letter id can be a real instrument id, and two flags change the command spec `<instrument|pair>`. `/` is outside the id pattern, so the form is never ambiguous.
- (gf-arch81) **`--currency` for a pair means the base, or is refused for a pair.** Rejected. As the quote, `--currency` means the same for both forms: the currency the value is expressed in. Refusing it would break the required-flag rule that `FLAG_MISSING` checks from argv for every call.
- (gf-arch81) **`INSTRUMENT_UNKNOWN` for a malformed pair.** Rejected. The argument is not an instrument reference, and the remedy is to fix the spelling, not to add an instrument.
- (gf-arch81) **Refuse a pair whose inverse is stored for the date.** Rejected. Two rates that disagree are a data question, not an input fault. Valuation uses only the pair whose quote is the base currency (ADR-0006, gf-arch81).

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
- (gf-arch13) Tickets and tests from this amendment:
  - CAP-016: the code table above, `CSV_ENCODING_UNSUPPORTED` replacing `CSV_MALFORMED` for a non-UTF-8 byte, and the `quantity` and `cost_basis` sign rule. When row validation fails, it also returns the rows that passed the cells step, so that CAP-017 can resolve them in the same pass. The function shape is the Tech Lead's call.
  - CAP-017: registers the nine new codes. It tests a file with a cell fault on one line and an unmapped row on another, where both are listed. It also tests the `CASH_NEGATIVE` warning on a negative cash `amount`.
  - CAP-024: `RUN_OPEN` only, for `run start` with no `--dispatch` under `auto` while a run is open.
  - CAP-048: an unmapped row at the limit gives the row errors, not `REVISION_LIMIT`.
  - CAP-012 or the first gated command ticket: `APPROVAL_REQUIRED` only, when the approval and the verdict are both missing.
  - CAP-041: the ADR-0005 rule 2 outcome table.
- (gf-arch14) Tickets and tests from this amendment:
  - CAP-016 (now in review): `CSV_ENCODING_UNSUPPORTED` for a NUL byte. Cases: UTF-16 LE without a BOM gives line 1; UTF-16 BE without a BOM gives line 1; a UTF-8 file with one NUL byte on line 3 gives line 3; a file with 0xFF on line 4 and NUL on line 2 gives line 2. An empty `type` cell gives `VALUE_MISSING`, `field: type`. The plan's "Dropped: treating U+0000 or a BOM-less UTF-16 file as an encoding fault" is reversed. The other three defaults stand as built.
  - CAP-033: the duplicate-with-a-moved-ref case gives `ARTIFACT_DUPLICATE` only, and the `SUPERSEDES_REQUIRED` plus `BLOCK_STALE` case lists both.
  - CAP-031 or CAP-048: the fourth gated submission in a chain with no `PASS` gives `REVISION_LIMIT` only.
- (gf-arch15) Tickets and tests from this amendment:
  - **CAP-017 (REQUIRED, the Security/NFR gate condition; ASVS V5.2.1, L1, default severity high):**
    - creates the shared input-file reader;
    - registers the three `INPUT_FILE_*` codes;
    - places the check before the CSV stage;
    - cuts `COLUMN_UNKNOWN`'s `field`.

    Cases:
    - Given a positions file of 1048577 bytes, when `positions import` runs (dry run or apply), then it exits 2 with exactly one `INPUT_FILE_TOO_LARGE` carrying `file`. There is no `CSV_*` error, the book's file hashes and ledger are unchanged, and the CSV reader is not called.
    - Given a FIFO, and given `/dev/zero`, as the file argument, then the import exits 2 with `INPUT_FILE_NOT_REGULAR`, within the default test timeout, and RSS stays under 200 MB.
    - Given a folder, then `INPUT_FILE_NOT_REGULAR`. Given a missing path, then `INPUT_FILE_UNREADABLE` with `ENOENT` in the message.
    - Given a valid file of exactly 1048576 bytes, then it is processed normally.
    - Given a symlink to a valid file, then it is processed normally.
    - Given 1 MiB hostile files of the two measured shapes (a wide header, and count-mismatch records), when the import runs with `--json` and in text mode, then each exits 2 with the specific codes, not `INTERNAL_ERROR`, and the process does not crash. If text mode fails at that size, the cap is lowered before release. That needs an amendment here.
    - Given a header name of 100 code points that is not a column, then `field` holds its first 64 code points followed by `...`, and the message says it was cut. Given a name of 64 code points or fewer, then `field` holds it whole.
  - **CAP-010 (`policy validate`, `policy set`, `--instruments`), CAP-011 (`instruments set`), CAP-012 (`--approval-file`), CAP-020 (`positions add`) and CAP-033 (`artifact submit`):** each reads its `<file>` through the same reader, with no new code. BA/PM adds one criterion to each when it is next refined, for example: given a file of 1048577 bytes, the command exits 2 with `INPUT_FILE_TOO_LARGE`. Whichever of these lands before CAP-017 creates the reader instead, and CAP-017 reuses it. Security/NFR's gate condition binds only CAP-017.
  - **CAP-016:** unchanged. The reader takes bytes and keeps `COLUMN_UNKNOWN`'s name whole.
- Tests: each code with the NFR-10 byte compare. For `ROW_DUPLICATE`, also two identifiers resolving to one instrument, and a file that has both duplicate and unmapped rows, where every failing row is listed.
- (gf-arch20) CAP-012: the cases of "Where `APPROVAL_NOT_APPLICABLE` sits", on its test commands. BA/PM adds the criteria; this ADR edits no ticket. `docs/commands.md` "Usage checks" item 3 gains the approval check when CAP-012 lands.
- (gf-arch21) CAP-007: the cases of "`init`'s refusal order and target check": a repository with one commit, an orphan branch, a missing target, a target that is a file, and the order. BA/PM adds the criteria; this ADR edits no ticket.
- (gf-arch22) Tickets. BA/PM adds the criteria; this ADR edits no ticket. The FEAT-002 rows marked "pending SA-C10-1/2/4" and the FEAT-003 rows marked "not ruled" or "code not named" (except SA-Q65) can take these names. Those tables belong to the System Analyst.
  - **CAP-010:** the policy rows of the gf-arch22 case table, and the `NO_CHANGE` apply and dry run with and without `--run`. It registers `NO_CHANGE` if it is first.
  - **CAP-011:** the `instruments set` `NO_CHANGE` dry run with `--run`.
  - **CAP-017:** the import `NO_CHANGE` dry run with `--run`, with `data.proposal` and `data.mapping_proposal` both `null`.
  - (cap-017-arch) **CAP-017:** the import `NO_CHANGE` dry run without `--run` gives `data.id: null` and `data.diff: null` with `head`, `positions` and `cash` present (SA gap G2). BA/PM adds the criterion; this ADR edits no ticket.
  - (cap-022-arch2) **CAP-022:** the `policy set` order built at c0900a9 is confirmed, and `docs/commands.md` states it. No code change and no criterion change are needed. QE's probe on the built bin checked every position (note 20261206T203357Z-qe-e2e-observation-86eae5c7). The suite does not pin `LOCK_BROKEN` before `EXCESS_LABELS_UNAVAILABLE`: mutation M3 survives (note 20261206T203357Z-qe-e2e-observation-0d597c89). One CLI case with a dead-pid lock is advised. It is not a condition of this candidate.
  - **CAP-015:** the `positions diff` rows of the case table. Also: an id16 shared by two crafted files with different bytes gives `REF_AMBIGUOUS` with both full ids. The same bytes under two names resolve. A changed byte in the parent gives `FILE_MODIFIED`.
  - **CAP-022, CAP-026 to CAP-030:** a broken head refuses with `FILE_MODIFIED` or `FILE_MISSING`. That includes a Desk Lead pack, whose head section is not required.
  - **CAP-046:** the `--since` reference codes, with `field: since`.
  - **CAP-008:** `FILE_MODIFIED` and `FILE_MISSING` are `error` codes, exit 2.
- (gf-arch25) Tickets. BA/PM adds any criteria; this ADR edits no ticket.
  - **CAP-010:** the plan's defaults stand with C1 to C5. The check tests gain the gf-arch25 case table: the empty file, `null` on a required and on an optional key, one error per path, the 64-code-point cut of an unknown key, `SLEEVE_IN_USE` at `[i].sleeve` with `data.sleeves_in_use[]` cut with `errors[]`, and the `instruments.yaml` fault alone. CAP-010 registers each of `YAML_MALFORMED`, `VALUE_MISSING`, `VALUE_INVALID`, `INSTRUMENT_UNKNOWN`, `SLEEVE_IN_USE` and `EXCESS_LABELS_UNAVAILABLE` that is not yet on main when it lands. None is on main 1c360d5.
  - **CAP-011, CAP-020:** an unknown key's segment in `field` is cut at 64 code points (C3).
  - **CAP-015:** R1 and R2 stand as planned.
  - **CAP-062:** criterion 12's open count is 1 (R3).
  - **FEAT-002** (System Analyst): setup step 7 names `INSTRUMENT_UNKNOWN` and `SLEEVE_IN_USE` for `policy set`, not `SLEEVE_UNKNOWN`.
- (gf-arch53) CAP-087. BA/PM adds the criteria; this ADR edits no ticket.
  - With the root, and then `.capdesk`, at mode 0644 and at 000 (skipped as root), doctor, a read and a write each give exactly 1 `NOT_A_BOOK` with the message `cannot check for a book (EACCES): <dir>` and the hint above. The book is byte-identical.
  - A missing directory, a file given as `--book` (`ENOTDIR`), a directory with no `.capdesk`, a `.capdesk` that is a file, and a `.capdesk` with no ledger all give today's text. So does a symlinked ledger in the H1 form.
  - The tests assert the errno code, not Node's wording.
  - (gf-arch55) R4: where the CAP-087 criteria call `<dir>` "today's argv text", read "the resolved `--book` path". BA/PM corrects the wording. No test changes.
- (gf-arch55) CAP-091. BA/PM rewords criteria 1 and 2; this ADR edits no ticket.
  - Targets at 000, 0100, 0600 and 0644, each empty, and an existing book whose root is at 000 all give the gf-arch55 refusal, in text mode and with `--json`. That is exit 2, exactly one `INIT_TARGET_NOT_EMPTY`, the message and hint above, and an empty `data.entries`. Nothing is created.
  - An existing book at 0100 still gives `BOOK_EXISTS`.
  - `docs/commands.md` (the `init` paragraph) gains the case.
  - CAP-087's QE `init` tests keep passing. The new message does not hold "cannot check for a book".
- (gf-arch56) CAP-092. BA/PM rewords criterion 1; this ADR edits no ticket.
  - An empty target at 0500 and at 0555, a target at 0500 holding only an empty git repository, and a target at 0500 holding an empty `.git` directory all give the gf-arch56 refusal, in text mode and with `--json`. That is exit 2, exactly one `INIT_TARGET_NOT_EMPTY`, the message and hint above, and an empty `data.entries`. Nothing is written.
  - The visible change: these cases move from exit 1 (`GIT_FAILED`, or `INTERNAL_ERROR` with Node text) to exit 2. No test on ba6a8ac or on the CAP-087 branch asserts the old text (grep by gf-arch56).
  - `docs/commands.md` (the `init` paragraph) gains the case.
  - Every CAP-091 and CAP-087 case keeps its result, because the check comes last in step 5.
  - Merge order: CAP-087 (errnoOf) first, then CAP-091 (same lines of `init.ts`), then CAP-092.
- (gf-arch39, owner-approved 2026-11-29) Tickets. BA/PM adds the criteria; this ADR edits no ticket. The positions writer-cap ticket registers `VERSION_TOO_LARGE` unless CAP-010 lands first. CAP-010 criterion 23 holds without its condition. CAP-017 and CAP-020 reach the cap through `storeScopedVersion` and run it on their dry run.
- (gf-arch42, owner-approved 2026-11-29) Tickets. The alias ticket adds no code. CAP-007's config tests, CAP-015's heads and version tests and the first `instruments.yaml` reader (CAP-010) keep their codes. Each file gains one alias case.
- (gf-arch57, owner-approved 2026-11-30) Tickets. BA/PM words them, and this ADR edits no ticket. The wording is in the gf-arch57 note (context `gf-arch57`).
  - K1 (CAP-075), and the R2 fix with K2 (the hardening ticket), add no code. Their caller tests keep each file's code.
  - (gf-arch50, owner-approved 2026-11-30) The P4 ticket adds the `VERSION_TOO_LARGE` second message to `docs/commands.md`, with its `storeScopedVersion` case. The `policy set` case is carried by whichever of CAP-010 and the P4 ticket merges second. For `policy set` the case cannot be reached from an input of at most 1 MiB (about 719 of 1408 units at 6 MiB), so its test is the Tech Lead's call.
- (gf-arch76) CAP-011. BA/PM words the criteria; this ADR edits no ticket.
  - Criteria 15 and 16: the code is `VERSION_TOO_LARGE`, with the check 1 and check 2 messages and the instrument master hint of the gf-arch76 bullet. The `UNKNOWN - verify` markers on the code go.
  - (gf-arch76, owner-approved 2026-11-30) Once the owner approves U1: a case for check 3 (the 24416-entry flow file on a fresh book, or any built `unknowns.yaml` over 16777216 bytes, measured with the exported writer before the run), dry run and apply, book byte-identical; and a read case, a hand-placed `unknowns.yaml` of 16777217 bytes gives one `FILE_MODIFIED`, `file: unknowns.yaml`.
  - CAP-011 registers no code for D1 or D3. `codes.test.ts` keeps its `VERSION_TOO_LARGE` assertions.
- (gf-arch81) CAP-021. BA/PM words the criteria; this ADR edits no ticket. Each refusal asserts exit 2 and the book unchanged (hashes, ledger count, HEAD).
  - The gf-arch81 case table, one test per row. `-1` and other leading `-` values are passed after `--` (CAP-021 test notes).
  - (owner decision pending, W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) Check 1 and check 2 with a small bound and a small budget passed into the check, and one case at the real constants where it is cheap. The refusal holds for the 16777217-byte boundary, and exactly the bound is accepted.
  - The reading-table cases (ADR-0011, gf-arch81).
  - NFR-15 (W1 approved; gf-arch82: owner-approved 2026-12-01, note 2c547605): a heavy child at `--max-old-space-size=1536` (vitest `HEAVY_TEST_FILES`). Case 1: one more rate on a date whose file holds 201365 minimal rates (written; the result holds 201366). Case 2: one more close on a date whose file holds 192840 closes, with a master that holds those instruments and the new one (written). Measured (gf-arch81; main 2f28161 dist; Node 26.12.1; a 1536 MiB child with a 120 s kill, one at a time): parsing the 201366-rate file peaks at 1288 MiB RSS in 7.4 s; the master read (192842 entries, 12534730 bytes) then the 192841-close file peak at 1467 MiB RSS in 15.4 s; building and serialising the 201366-rate file peaks at 460 MiB RSS. The whole command is `UNKNOWN - verify` until the test runs.
  - Registry: `PRICE_CONFLICT` (if first), `DECIMAL_INVALID` (if first). Each adds 1 to the `codes.test.ts` count, a declared integrity edit that the Tech Lead re-measures after CAP-011 merges.

## Rollback

Codes are additive until M7. Renaming one before M7 means updating the registry, `docs/commands.md`, the kit files and the golden files in the same change. Supersede this ADR.

(gf-arch15) The cap is one constant. Raising it to at most 2 MiB needs only an amendment here and new test sizes. Going above 2 MiB needs a count cap on `errors[]` first (ADR-0007, gf-arch15). Removing the non-regular-file refusal is not a rollback option, because it reopens the `/dev/zero` hang.

(gf-arch20) Moving `APPROVAL_NOT_APPLICABLE` to step 3 needs an amendment here, new CAP-012 criteria and new golden files. No book data changes, because the refusal writes nothing.

(gf-arch21) Accepting a repository with history later needs an amendment here and new CAP-007 criteria. No book data changes, because the refusal writes nothing.

(gf-arch22) Each code choice changes by an amendment here, plus the registry, `docs/commands.md` and golden files. A refusal writes nothing. Moving `NO_CHANGE` after the gate, or recording its proposal, changes only what a run records in the future. Proposals and ledger entries already written stay valid.

(gf-arch25) The policy check's codes, paths and stage order change by an amendment here, plus the CAP-010 tests and golden files. A refusal writes nothing. The `null` rule is the one change that reaches stored data: a policy accepted with `monitoring: null` is stored with its defaults explicit. A stricter rule later refuses such an input but leaves every stored version valid.

(gf-arch39, owner-approved 2026-11-29) Removing `VERSION_TOO_LARGE` goes with removing the write cap (ADR-0006 Rollback) and needs the owner. The refusal writes nothing, so no book data changes.

(gf-arch50, owner-approved 2026-11-30) Removing the second message goes with removing P4 (ADR-0001 and ADR-0006 Rollback) and needs the owner. The refusal writes nothing, so no book data changes.

(gf-arch55) The `init` refusal changes by an amendment here, plus the CAP-091 tests and `docs/commands.md`. It writes nothing, so no book data changes.

(gf-arch76) Moving the `instruments set` checks to a new code needs an amendment here, the registry, `docs/commands.md` and the CAP-011 tests. Removing check 3 goes with removing the `unknowns.yaml` bound (ADR-0009 Rollback) and needs the owner. The refusals write nothing, so no book data changes.

(gf-arch56) Removing the write check needs an amendment here, plus the CAP-092 tests and `docs/commands.md`. The refusal writes nothing, so no book data changes.

(gf-arch81) The `prices set` codes, the pair form and the byte comparison change by an amendment here, plus the registry, `docs/commands.md` and the CAP-021 tests. The pair spelling becomes a published input once CAP-021 merges, and the stored `{base, quote}` form is ADR-0006's. Moving the comparison to decimal values must move adopt stage 7 in the same change (ADR-0011, gf-arch81). Removing the write check needs the owner (W1), and it lets `prices set` write a file its own read refuses. Each refusal writes nothing, so no book data changes.

(cap-017-arch) Returning the built id and diff on a `NO_CHANGE` import dry run later is a change to `data` only, by an amendment here and new golden files. A dry run writes nothing, so no book data changes.

(cap-022-arch2) Changing the warning order, or dropping a content warning on `NO_CHANGE`, changes `warnings[]` only. It needs an amendment here, `docs/commands.md` and the CAP-022 criterion 26 tests. Warnings are never stored in the book, so no book data changes.
