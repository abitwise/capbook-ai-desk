# ADR-0007: CLI contract for M0 — commands, global flags, output, exit codes (O-1, part 2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Command names follow §10.1; exact per-command flags beyond those below are settled ticket by ticket and recorded in `docs/commands.md`.

Amended by ADR-0009 (`instruments set`, `policy validate --instruments`), ADR-0010 (`render changes --since`), ADR-0011 (`OUT_OF_BAND_PENDING`, adopt classes), ADR-0012 (`--approval`/`--approval-file` on gated commands), ADR-0013 (`run abandon`, `RUN_OPEN`, `REVISION_LIMIT`), ADR-0014 (`positions import --source --map --expect-head`) and ADR-0015 (`prices set --correct --reason`).

Amended 2026-11-27 (subtask gf-arch3) by owner decision 8 (context `owner-decisions`): the refused-import output contract below is added, and a refused import writes nothing. Amended by ADR-0016 (the CLI runs on ~~Node >= 24.11.0~~ Node >= 26.13.0, gf-arch90) and ADR-0018 (`positions add <file>` with a trade batch, its flags and codes). The edited sentences are marked "(gf-arch3)".

Amended 2026-11-27 (subtask gf-arch4) by three ADRs:
- ADR-0020: `init --dispatch auto|role-load`; the `run start` dispatch resolution; `CONFIG_INVALID`, `DISPATCH_SETTING_INVALID`, `DISPATCH_REQUIRED`, and the warning `DISPATCH_FORCED`.
- ADR-0021: `policy set --dry-run [--instruments <draft>]`; `artifact submit --dry-run` for the gated kinds; `--run <id>` on a dry run records a proposal; `context compliance-checker --subject proposal:<id16>`; `VERDICT_REQUIRED`, `RUN_FLAG_REQUIRED`, `VERDICT_SUBJECT_INVALID`, `FLAG_NOT_APPLICABLE`.
- ADR-0022: `verify` record-reference codes `REF_NOT_FOUND`, `REF_KIND_UNKNOWN`, `REF_MALFORMED`.

The install order is `init`, then `adapter generate`, then setup (ADR-0005 rule 7). The edited sentence is marked "(gf-arch4)".

Amended 2026-11-27 (subtask gf-arch6) by four ADRs:
- ADR-0023: `ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED` (one artifact chain per run and kind).
- ADR-0024: `context … --run` is a write (lock, step 2a scan, `readonly` denies it).
- ADR-0025: the import dry run returns `data.mapping_additions[]`, `data.mapping` and `data.mapping_proposal`; `PROPOSAL_NOT_IN_RUN`.
- ADR-0026: `ROW_DUPLICATE`, `ROW_ACCOUNT_MISMATCH`, `CURRENCY_MISMATCH` on import rows and `prices set`, `BOOK_EXISTS`, `INIT_TARGET_NOT_EMPTY`, `NOT_A_BOOK`, `POSITIONS_HEAD_NONE`, `POLICY_HEAD_NONE`, `NOTHING_TO_ADOPT`, `PACK_UNDEFINED`.
The text below is not edited. Those ADRs win where they add to it.

Amended 2026-11-27 (Architect/Design, subtask gf-arch8), answering the CAP-006 Tech Lead plan's open items (context `cap-006`, note 20261127T224415Z-tech-lead-decision-ab17d85e) and the CAP-033 code question. The decisions are in the section "CLI usage codes, flag misuse and the contract modules (gf-arch8)" below. ADR-0026 (gf-arch8) places the usage checks first in the refusal order.

Amended 2026-11-27 (Architect/Design, subtask gf-arch10), answering System Analyst SA-Q46 (context `gf-analysis5`): a missing required flag gets the new usage code `FLAG_MISSING`, added to the usage-code table below with the rule that splits it from the `*_REQUIRED` codes. CAP-006 seeds it. The edits are marked "(gf-arch10)".

Amended 2026-11-27 (Architect/Design, subtask gf-arch13) by ADR-0026 (gf-arch13); the text below is not edited.
- The refused-import contract's "invalid values keep their own validation codes" now has names: the generic CSV reader codes (CAP-016).
- A command stops at the first failing check of the refusal order, and that check lists every fault it finds. The import's row check lists every failing row in one result, as this ADR requires.
- The "refused adapter target" in the exit 2 list is now narrower. `ADAPTER_TARGET_REFUSED` is only for a book inside a grugops-governed repository. A non-book target is `NOT_A_BOOK` (ADR-0005 rule 2, gf-arch13).

Amended 2026-11-28 (Architect/Design, subtask gf-arch15). The edits are marked "(gf-arch15)". They answer the Security/NFR items left for an Architect ruling:
- N1 and N2 for text mode (context `cap-006`, note 20261128T001206Z-security-nfr-observation-6fc7d2c5). The JSON half is in ADR-0002 rule 4 (gf-arch15).
- L2, L3, L4 and AR3 from the CAP-016 review (context `cap-016`, notes 20261128T083802Z-security-nfr-decision-f8b15e75 and 20261128T083758Z-security-nfr-observation-5d9ff3fd).

Three things are added to the Output section: text-mode escaping at two levels, untrusted text kept out of `message` and `hint`, and a length cap on input text echoed in `field`. The refused-import contract keeps "every failing row". The input file check (L1) is in ADR-0026 (gf-arch15).

Amended 2026-11-28 (Architect/Design, subtask gf-arch17) by the owner's fifth decision set, item 4 (context `owner-decisions`, note 20261128T172823Z-orchestrator-decision-33ae85e0). The owner allows a cap on the refused-import error list, between 200 and 1000 errors, plus a total count. This changes owner decision 8 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35). The cap is **200**, with the count in `data.errors_total`. The Output section's gf-arch15 bullet "Every failing row stays listed" is replaced by "The error list is capped at 200". The refused-import contract points to it. The edits are marked "(gf-arch17)". Where ADR-0006 (Generic CSV) and ADR-0026 (the `ROW_*` rows, the import's row check) say "every failing row", read it as every failing row up to this cap. ADR-0006 is not edited. ADR-0026 gains one pointer line in its Status, and its text is not edited.

Amended 2026-11-28 (Architect/Design, subtask gf-arch18). The edits are marked "(gf-arch18)". They answer the open items of BA/PM's gf-plan9 pass (context `gf-plan9`, note 20261128T174534Z-ba-pm-observation-ffd12b69, items C, D and E):
- The 200 cap also applies to the policy check of `policy validate` and `policy set`, and to the validation of `instruments set`. Measured: a 1 MiB file can give tens of thousands of faults to each.
- A generic JSON import (CAP-019) is `positions import`, so the cap applies to it as written. Its stage order is stated.
- The exact commands get their POSIX shell quoting rule, which gf-arch15 left to CAP-017.
- How the core escapes text in the YAML and markdown it writes is in ADR-0002 rule 4 (gf-arch18), not here.

Amended 2026-11-28 (Architect/Design, subtask gf-arch20). Answers open point 3 of the CAP-012 Tech Lead plan (context `cap-012`, note 20261128T213416Z-tech-lead-decision-159ffbaa). More than one approval on one command is `FLAG_NOT_APPLICABLE`: `--approval` together with `--approval-file`, or either flag given twice. The edit is one bullet under `FLAG_NOT_APPLICABLE`, marked "(gf-arch20)". No new code. Points 1 and 2 of the same plan are ruled in ADR-0026 (gf-arch20) and ADR-0012 (gf-arch20).

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Ratifies Q6 of the CAP-007 Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46): a command may give an optional text renderer for its refusal data. The Output section gains one bullet, marked "(gf-arch21)". No new code. The other CAP-007 points are ruled in ADR-0004, ADR-0006, ADR-0020 and ADR-0026 (all gf-arch21).

Amended 2026-11-28 (Architect/Design, subtask gf-arch22). Answers System Analyst SA-Q66 and SA-Q68, and gives the shape constraint for SA-Q65 (context `cap-015`, note 20261128T225127Z-system-analyst-observation-214a4f59). A new section, "(gf-arch22) Positional count sets and the `positions diff` result", holds the rules. No new code. The Output escaping rules (gf-arch15, gf-arch18) are unchanged and apply to the diff as written. The other gf-arch22 rulings are in ADR-0006, ADR-0012 and ADR-0026.

Amended 2026-11-28 (Architect/Design, subtask gf-arch24). Answers System Analyst SA-C08-9 and BA/PM gap f for CAP-008 (context `cap-008`, note 20261128T225619Z-system-analyst-observation-6d029a38). The edits are marked "(gf-arch24)". No new code.
- The gf-arch15 data-slot rule names `file`.
- doctor exits 1 when git cannot read the book's repository.
- doctor's list and step 2a's list are not under the 200 cap.

The doctor rules themselves are in ADR-0004 (gf-arch24).

Pointer (Architect/Design, subtask gf-arch25, 2026-11-28). The policy check's codes and stage order, which the gf-arch18 cap bullet leaves to the CAP-010 plan, are ratified in ADR-0026 (gf-arch25). Two points touch this ADR's Output section:
- The gf-arch15 64-code-point cut covers the key segment of every unknown key's `field`: the policy check, the trade batch and the `instruments set` file. So "In M0 the only such field is `COLUMN_UNKNOWN`" now reads "`COLUMN_UNKNOWN` and every unknown-key path".
- `data.sleeves_in_use[]` of `policy validate` and `policy set` follows the kept `SLEEVE_IN_USE` errors, as `data.unmapped[]` follows `errors[]` (gf-arch17).

The text below is not edited.

Amended 2026-11-29 (Architect/Design, subtask gf-arch32). Answers Q1 to Q3 of CAP-066 (context `gf-plan26`, note 20261129T113710Z-ba-pm-decision-c71852b6). The inputs are CAP-007 Security/NFR S2 (context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a) and CAP-015 Security/NFR N4 (context `cap-015`, note 20261129T113332Z-security-nfr-decision-de1895b0). One rule covers both, for the two fixed-schema core files `.capdesk/config.yaml` and `.capdesk/state.yaml`. The 64-code-point cut covers a key read from them. Their check lists at most 200 problems plus one count problem. Each is read with a 64 KiB bound. Stored versions get a 16 MiB read bound. The Output section gains two bullets, marked "(gf-arch32)". The full rules are in ADR-0020 rule 1 (the config file), ADR-0006 gf-arch22 item 4 (`state.yaml` and versions) and ADR-0004 gf-arch24 items 2 and 6 (the book read and doctor). No new code. No owner decision changes, and the owner is not needed.

Amended 2026-11-29 (Architect/Design, subtask gf-arch31): refusal-data lines start with a fixed label (CAP-007 QE G3). Option (b) of the Tech Lead's note 20261129T110935Z-tech-lead-decision-5cc3955f; (a) and (c) rejected. The backslash residual stays accepted under Not reversible. Approved by the owner on 2026-11-29 as an owner-made rule change (context `owner-decisions`, note 20261129T141506Z-orchestrator-decision-06e86e8b, item 3). The edits are marked "(gf-arch31, owner-approved 2026-11-29)".

Amended 2026-11-29 (Architect/Design, subtask gf-arch33), with the owner's yes on gf-arch31 option (b) and on this text. Every stderr line starts with fixed text written in code, with and without `--json`. A thrown error's stack is written as `  stack: ` lines after the problem lines, each part value-escaped, and the `--json` serialisation fallback line becomes `  error: …` (CAP-007 Security/NFR S1, context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a). Compliance C2 (absolute paths in raw Node errors) is accepted as a residual. The edits are marked "(gf-arch33, owner-approved 2026-11-29)".

Amended 2026-11-29 (Architect/Design, subtask gf-arch42). The gf-arch33 rule applied to the cut line and to the `SLEEVE_IN_USE` pairs (CAP-010 Tech Lead A2). The gf-arch17 and gf-arch18 example cut lines predate gf-arch33, which requires a label. One bullet under "Refusal data in text mode" is marked "(gf-arch42)". No code exists for either line at main 58227f0, so no output changes.

Amended 2026-11-30 (Architect/Design, subtask gf-arch51). Answers CAP-084 (CAP-062 Security/NFR R62-3 and QE G3, context `cap-062`, notes 20261129T235119Z-security-nfr-decision-5e1168e7 and 20261129T234510Z-qe-e2e-observation-9b6af4e8). A free-text value in a text line that holds more than one `label: value` field is written in a new quoted form, so it cannot read as another field. It applies to the `positions diff` lines (gf-arch22) and the `SLEEVE_IN_USE` pairs (gf-arch42). Neither is on main d9339e0 (CAP-062 and CAP-010 are unmerged), so no published output changes. One-value lines, problem lines and `--json` do not change. The edits are marked "(gf-arch51)". No new code. No owner-approved line changes. CAP-079 (CAP-076 R-076-1) is not ruled here: it changes gf-arch33 lines that the owner approved, so it is an owner proposal in the gf-arch51 decision note (context `gf-arch51`). This text is not changed for it.

Pointer (Architect/Design, subtask gf-arch52, 2026-11-30). `OUT_OF_BAND_PENDING` is registered as a warning (ADR-0011, gf-arch52).
- A write refused at step 2a carries the findings in `errors[]`, each with its own doctor code, and one `OUT_OF_BAND_PENDING` in `warnings[]`.
- A read carries one `OUT_OF_BAND_PENDING` warning per finding. Its `message` starts with the finding's code and `: `, and that prefix is part of the code's contract.
- The registry's one-kind rule, the problem shape and the CLI result check are unchanged. The text below is not edited.

Amended 2026-12-01 (Architect/Design, subtask gf-arch86). Rules A-017-1 (BA/PM, context `gf-plan92`, note 20261201T195627Z-ba-pm-decision-87815af5; Tech Lead plan context `cap-tl-batch8`, note 20261201T195001Z-tech-lead-decision-d56b6a9f): the `map_command` of a `data.unmapped[]` entry whose row has no `isin` and no `symbol`. The value is `null`; the key stays. One sub-bullet under "Refused import", two Alternatives, one Consequences line and one Rollback line are marked "(gf-arch86)". The `--map` grammar of ADR-0014 does not change. No code exists for `map_command` at this date (CAP-017 is unbuilt), so no published output changes. No owner decision changes: owner decision 8's "exact command to add the instrument" is `add_command`, which stays a string on every entry. No user input is refused, so the owner is not needed.

Amended 2026-12-06 (Architect/Design, subtask cap-017-arch, context `cap-017`). Answers the System Analyst's open items A1 and A2 for CAP-017 (note 20261206T075149Z-system-analyst-observation-42969241). The edits are marked "(cap-017-arch)".
- A2: two narrow kinds of value may go into a `message`. One is a currency code that the core has checked against `^[A-Z]{3}$`. The other, on `positions import` only, is the caller's own `--account` value. It is one sub-bullet under "Untrusted text stays in data slots". No `hint` changes, and no other cell or book text is allowed. CAP-017 criteria 6 and 15 stand as written.
- A1 (output side): `reason` gains `IDENTIFIERS_DISAGREE`. The gf-arch86 `null` condition of `map_command` widens to every row that carries an `instrument` cell, and to `IDENTIFIERS_DISAGREE`. The resolution rules are in ADR-0014 (cap-017-arch).
No code exists for either at main 43bc461 (CAP-017 is unbuilt), so no published output changes. No owner-approved line changes (gf-arch31, gf-arch33 untouched).

Amended 2026-12-06 (Architect/Design, subtask cap-017-arch2, context `cap-017`). Rules two QE gaps on the CAP-017 candidate 182f3d4 (note 20261206T115325Z-qe-e2e-observation-1c71e88b). The edits are marked "(cap-017-arch2)".
- G-1, which the owner chose to fix (Orchestrator note 20261206T192559Z-orchestrator-decision-e38bebcc): `retry_command` and `map_command` did not run the same import again when `--account` or the file argument started with `-`. A new sub-bullet under the gf-arch18 quoting rule gives the argument form of every exact command: each option value is part of one `--<flag>=<value>` argument, and a file argument that starts with `-` gets `./` in front. It binds every exact command, now and later. Security/NFR's forward condition (note 20261206T121556Z-security-nfr-decision-d3275519, section 5) asked for `--flag=value` and `--`. This ADR uses `./` in place of `--`, for the reason given under Alternatives.
- G-2 (output side): `reason` gains `AMBIGUOUS_ID`, with `map_command: null` and a fixed hint. The resolution rule is in ADR-0014 (cap-017-arch2).
No code on main holds either rule. CAP-017 is unmerged, so no published output changes. No owner-approved line changes.

Pointer (Architect/Design, subtask cap-022-arch, 2026-12-06). The `data` of a successful `compute`, its key set under `WEIGHTS_UNAVAILABLE`, and the order of its warnings are fixed in ADR-0017 (cap-022-arch), decision 12, as the gf-arch22 section below fixes the `data` of `positions diff`. The text below is not edited.

Amended 2026-12-07 (Architect/Design, subtask gf-arch90). ADR-0016 gf-arch89 (owner decision of 2026-12-07, context `owner-decisions`, note 20261207T222640Z-orchestrator-decision-01d223cc, item 2) moves the runtime floor to Node >= 26.13.0, the first Node 26 LTS release, and makes Node 26 LTS the only supported line. Only the floor in the gf-arch3 paragraph above changes, marked "(gf-arch90)". No command, flag, output, code or exit code changes. The measurements below that name Node v26.12.1 (gf-arch18, gf-arch20) stand: the v26.13.0 release notes record no change from v26.12.1 apart from LTS metadata, so they hold at the floor. `package.json` on main still holds `>=24.11.0` until the BA/PM ticket from the gf-arch89 scope list (gf-plan-node26) merges.

Pointer (Architect/Design, subtask cap-128-arch, 2026-12-13). Under CAP-128 option R1 (ADR-0006 cap-128-arch), a master that repeats an `id` is refused by the master read, before any row is resolved, so `positions import` does not reach `AMBIGUOUS_ID` through the CLI. The value, its hint and its `null` condition stay in the contract. One sub-bullet under "A repeated master id" is marked "(cap-128-arch)".

Pointer (Architect/Design, subtask cap026-arch2, 2026-12-13). ADR-0032 decision 1 gives `show <record>` its contract: the record form `<kind>:<arg>@<hash16>`, a read that prints one omitted section only when its bytes are the ones the pack left out, and `REF_MALFORMED`, `REF_KIND_UNKNOWN` and `REF_NOT_FOUND` with `field: record`. Decision 5 makes `context --subject` repeatable, with a step 1 well-formedness check. Owner item D-26-4b (decision 4b, option K) would add `data.path` to the `context --run` output.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). ADR-0033 decision 1 fixes the `data` of `render --json`: `{kind, refs, body, block}`, where `block` is exactly the text-mode stdout. Decision 7 gives `verify <artifact>` its read class (no lock, `readonly` allowed, no `--as-of`), its order and its `data` (`mode`, `run`, `core_version`, and `errors_total` when it fails). Decision 6 puts `verify`'s artifact check under the gf-arch17 cap of 200 errors, which answers "the block checks of CAP-031" under "Not ruled here". The text below is not edited.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14), Q-084-1 (CAP-084). The gf-arch51 rule binds every text line that holds more than one `label: value` field, not a list of renderers. The `positions import` dry run prints its diff lines through the same `diffText` as `positions diff` (CAP-017), so those lines fall under the rule as written, and `account` is quoted there too. No owner item is needed. No accepted text changes, CAP-017 shipped after gf-arch51 was accepted, and no book byte or JSON byte holds text-mode output (gf-arch51 Rollback). The golden-file edits are edits to existing tests and follow the usual signed route. The text below is not edited.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14), Q-079-1 (CAP-079; CAP-087 Security/NFR R2, note 20261130T022544Z-security-nfr-decision-2313b288). The gf-arch51 owner proposal for CAP-079 (note 406bf5c0) changes only the text of `INTERNAL_ERROR`. It does not answer R2, so R2 gets its own line here. A permission fault on a book's own path during a write (the `.capdesk/lock` create, the temp-file open in the book root) stays in the exit 1 class for book I/O, git and internal faults (ADR-0026 gf-arch15: "Exit 1 stays for book I/O, git and internal faults"). It is not a named exit-2 refusal. The `init` refusals of ADR-0026 gf-arch55 and gf-arch56 are not a precedent: there the caller named the target, and the check runs before anything is written. If the owner says yes to the gf-arch51 proposal, these faults print `EACCES: open failed`, exit 1. Step 2a's `CHAIN_BROKEN` hint for an unreadable ledger is owner item D-79-1 (ADR-0011 pointer). The text below is not edited.

Pointer (Architect/Design, subtask cap030-arch, 2026-12-14). ADR-0034 decision 2: `render <block>` registers as one command per kind (`render weights` … `render unknowns`; later `render changes`, `render stale`, `render inbox`). An unknown kind is the existing `COMMAND_UNKNOWN`, and no code is added. The typed form `render <block>` below is unchanged.

Amended 2026-12-15, owner-signed (Architect/Design, subtask cap026-k, context `cap026-k`; signed by the owner 2026-12-15, verbatim "CAP-026 - option K for D-26-4b - Olger", note 20261215T075200Z-orchestrator-decision-3d59074b). ADR-0032 decision 4b is accepted as option K. The `context` output line under "Output" changes: with `--run` the pack is stored at `runs/<id>/packs/<role>-<id16>.md` and text mode prints that path, and `--json` adds `data.path` (`null` without `--run`). The edited line is marked "(cap026-k, owner-signed 2026-12-15)".

## Context

§10: one binary, one library, no daemon; every command accepts `--json`, and `--as-of` where time matters. §10.5 exit codes: `0` ok, `1` error, `2` validation failure, `10` signals needing attention. Agents read the CLI's output, so it must be stable and parseable; the owner reads it too (NFR-10: specific, readable errors).

## Decision

**M0 commands.** `init`, `doctor`, `ledger adopt <path>…`, `policy validate [<file>]`, `policy show`, `policy set <file>`, `positions add <file> [--dry-run] [--expect-head <id|none>]` (gf-arch3, trade batch, ADR-0018), `positions import <file> --account <id> [--dry-run]`, `positions diff [<a> <b>]`, `prices set <instrument|pair> <value> --date <d> --currency <c>`, `compute`, `context <role> --workflow <w> [--subject <id>] [--run <id>]`, `show <record>` (fetches a section a pack omitted, ADR-0008), `render <block>`, `artifact submit <file> --kind <k> --run <id> --role <r>`, `verify <artifact>`, `run start --workflow <w> [--profile <p>] [--dispatch spawn|role-load] [--harness <h>]`, `run finish <id>`, `run status [<id>]`, `adapter generate --harness <h>`, `--version`, `--help`. (gf-arch4) Also:
- `init [--dispatch auto|role-load]` (ADR-0020).
- `policy set <file> --dry-run [--instruments <draft>]` and `artifact submit … --dry-run` for `strategy`, `strategy-digest` and `profile` (ADR-0021).
- Every gated command's `--dry-run` accepts `--run <id>`, which records the proposal under the run (ADR-0021).
- `run start` resolves `--dispatch` against the config setting, and refuses an omitted `--dispatch` when the setting is `auto` (ADR-0020).

**Global flags.** `--book <dir>` (default: the working directory; no upward search, so a command never acts on a book the user did not point at), `--json`, `--as-of <YYYY-MM-DD>` on time-dependent commands (default: today's local date, resolved in `src/cli` and echoed in every result), `--profile <interactive|readonly>` (M2 adds `monitor`; the effective profile is the most restrictive of this flag and the run's pinned profile, §10.4).

**Output.**
- Without `--json`: results on stdout as plain text or markdown; diagnostics on stderr. No colour when stdout is not a TTY or `NO_COLOR` is set.
- With `--json`: exactly one JSON document on stdout, success or failure, nothing else on stdout:
  `{"ok": true|false, "command": "...", "as_of": "...", "data": {...}, "errors": [...], "warnings": [...]}`.
- An error or warning is `{"code": "UPPER_SNAKE", "message": "...", "file"?: "...", "line"?: n, "field"?: "sleeves[2].target", "hint"?: "..."}`. Codes are stable and documented; messages may improve.
- (gf-arch15) **Escaping with `--json`.** Strings are escaped as ADR-0002 rule 4 says (gf-arch15). Every member of the output escape set is written as a `\u` escape. Parsed values are unchanged.
- (gf-arch15) **Escaping without `--json`: two levels,** both from `src/core/model/escape.ts`, with the same set:
  1. **The value escape.** It applies to every value interpolated into a line of text that the code did not write as a literal:
     - an error's or warning's `message`, `hint`, `file` and `field`;
     - any text a command's text renderer copies from argv, an input file, the book or a directory listing.

     It escapes U+0000 to U+001F and U+007F to U+009F as `\xNN`, with two lowercase hex digits. That includes tab (`\x09`), LF (`\x0a`) and CR (`\x0d`). Every other member of the set is escaped as `\u{…}`, in lowercase hex with at least 4 digits (`\u{202e}`, `\u{e0041}`).
  2. **The document pass.** It replaces CAP-006's `clean()` and applies to the whole stdout text and the whole stderr. It uses the same escapes, except that LF and tab are kept, because they are structural there. It is a backstop. ~~A stack trace on stderr goes through this pass only.~~ (gf-arch33, owner-approved 2026-11-29) A stack trace does not rely on it: it is written as stack lines (the gf-arch33 bullet below).
  - **Line structure.** A problem renders as exactly one `capdesk: <CODE>: …` line, plus at most one hint line. The renderer writes the line breaks; they are never taken from a value. So text in a cell, a header or a file name cannot start a forged `capdesk:` line (Security/NFR L4).
  - **Not reversible.** A literal backslash is not escaped, so text output cannot be parsed back. That is accepted, because nothing parses it. The JSON value is the exact one.
  - **Display only.** An exact command (`add_command`, `map_command`, `retry_command`) that holds a member of the set is shown escaped in text mode, so it is not a copy-paste-exact command there. The JSON value stays exact. POSIX shell quoting per argument is still CAP-017's (Security/NFR).
  - (gf-arch18) **POSIX shell quoting of the exact commands** (Security/NFR L5, ASVS V1.2.5). CAP-017 builds it to this rule.
    - Each exact command is a list of arguments joined by one space. The first argument is `capdesk`.
    - An argument is written as it is when it is not empty and every character in it is one of `A`-`Z`, `a`-`z`, `0`-`9`, `_`, `.`, `/`, `:`, `@`, `%`, `+`, `,` and `-`. Any other argument is wrapped in single quotes, and each `'` inside it is written as `'\''`. An empty argument is written `''`.
    - Inside single quotes a POSIX shell takes every character as itself, LF included. So the shell receives exactly the arguments the core meant. There is one form only, so the bytes are deterministic (NFR-01).
    - `=` and `~` are not in the bare set, because some shells expand a word that starts with them. So `--map isin:IE00B4L5Y983=ETF-WORLD` is written `--map 'isin:IE00B4L5Y983=ETF-WORLD'`.
    - The quoted string is the value: the library result and `--json` hold it. Text mode then applies the value escape for display, as the bullet above says.
    - Vectors: `ETF-WORLD` gives `ETF-WORLD`; `A 1` gives `'A 1'`; `a'b` gives `'a'\''b'`; `$(id)` gives `'$(id)'`; `~x` gives `'~x'`; `é` gives `'é'`; the empty argument gives `''`.
    - Measured 2026-11-28 (gf-arch18), in a scratch script outside the repository: 300 generated argument lists, drawn from shell metacharacters, quotes, backslash, LF, tab, `é`, U+202E, U+E0041 and an emoji, were quoted by this rule and run through `/bin/sh` (which is `dash` there), `dash` and `bash` on Linux. Each shell received exactly the original arguments: 900 runs, 0 failures. `zsh`, the macOS default shell, was not installed: `UNKNOWN - verify`, which the ADR-0016 macOS CI job can settle. Shells that are not POSIX are not covered.
    - NUL never reaches an argument: the CSV reader refuses it (ADR-0026, gf-arch14). Which arguments each command holds, for example whether the file path is the one given or the absolute one, is not changed here.
  - (cap-017-arch2) **The argument form of the exact commands** (CAP-017 QE G-1). Quoting makes the shell pass the right arguments. The CLI's parse must then read them the way the original call was read. `node:util` `parseArgs` takes an argument that starts with `-` as an option, so it does not accept such an argument as the value after `--account` or as the file. Each exact command is therefore built in this form before it is quoted:
    - **An option that takes a value is one argument, `--<flag>=<value>`.** It is never written as `--<flag>` followed by the value. `parseArgs` takes everything after the first `=` as the value, even when the value starts with `-` or holds `=`. The rule covers every valued option, whatever the source of its value, so no option needs a separate decision. The argument holds `=`, so the gf-arch18 rule always single-quotes it: `'--account=DEMO-A-0001'`.
    - **A file argument that starts with `-` is written with `./` in front of it.** For example, `-f.csv` is written `./-f.csv` and `--` is written `./--`. A path that starts with `-` is relative, so `./` names the same file from the same working directory. Every other file argument is written as given. The rule is applied once: `./-f.csv` does not start with `-`, so the next round's command is the same. On that round, `file` in the errors shows `./-f.csv`.
    - **No `--` end-of-options marker.** A caller adds flags to the end of a returned command: `--json`, `--book`, and in the kit `--run`, `--expect-head` and `--approval-file` (Desk Lead charter, section 5). After a `--` those flags would be read as file arguments.
    - The argument order and the boolean flags do not change.
    - For `positions import`:
      - `retry_command` is `capdesk positions import <file> --account=<id> [--source=<name>] --as-of=<date> --dry-run`.
      - `map_command` adds `--map=<isin|symbol>:<value>=<instrument-id>` before `--dry-run`.
      - `--source=` is written only when `--source` was given (unchanged).
      - `add_command` already fits the form: it has no option value, and its fixed path does not start with `-`. Its bytes do not change.
    - **Binds now, for every exact command.** A later exact command is built to this form when its ticket is built, with no new ruling: for example a `positions add` refusal command (CAP-020), the `--map` saves (CAP-018) and a run's dry-run commands (CAP-050). If a later exact command needs an argument that is not a file and can start with `-`, `./` cannot apply. That ticket's design then amends this bullet first, and Security/NFR re-rates it (forward condition, note d3275519).
    - Measured 2026-12-06 (cap-017-arch2) with the candidate binary at 182f3d4, on a scratch book, through `/bin/sh` (`dash`) on Linux, with `--book` and `--json` added to the end of each command. The commands were written in this form and quoted by the gf-arch18 rule. Each ran the same import as the original call: the same codes, fields and `reason` values, with the file shown as `./<name>` where it was prefixed. The 14 cases were:
      - the account values `-A`, `--dry-run`, `-`, `A=B` and `A 1`;
      - the file names `-f.csv`, `--book=x`, `--help`, `--version`, `--`, `--json`, `--expect-head=none`, `-` and `--approval=x`.
      `--map=isin:…=<instrument-id>` was read as `--map` (`FLAG_UNKNOWN map` until CAP-018). A `--run R1` added at the end was read as a flag. `zsh` is still `UNKNOWN - verify` (gf-arch18).
- (gf-arch15) **Untrusted text stays in data slots** (Security/NFR L3, made general).
  - `message` and `hint` hold fixed text written in code. Only these are interpolated into them: numbers, codes, flag and column names from the code's own lists, and the caller's own `file` argument.
  - Text from an input file, a book file, a directory listing or a submitted artifact goes in `field` or in `data`, never in `message` or `hint`.
  - The CAP-006 usage messages already echo argv, the caller's own input. The value escape covers them.
  - (cap-017-arch) **Two more kinds of value in `message`** (CAP-017 A2). They are allowed in `message` only, never in `hint`:
    - **A checked currency code.** This is a currency the core has already checked against `^[A-Z]{3}$`: the CSV rows stage for a row's `currency` (CAP-016), or the master schema for an instrument's `currency` (ADR-0006). It is three ASCII capitals, so it holds no member of the escape set, cannot break a line or forge a code, and carries no free text. It counts as a code. Any command may use it. A currency that has not passed the check stays in `field` or `data`.
    - **The caller's own `--account` value, on `positions import`.** It is taken from argv, never from the cell bytes. The rows stage makes them equal (`ROW_ACCOUNT_MISMATCH`), but the source in code is argv. It is the caller's own argument, like `file`. Text mode applies the value escape, and `--json` applies ADR-0002 rule 4. It is not cut, as argv echoed in a usage message is not. A test that asserts an ASCII-only `message` uses an ASCII account.
    - In M0 these feed CAP-017's `CURRENCY_MISMATCH` message, which names the row's currency and the master's, and its `CASH_NEGATIVE` message, which names the `--account` value and the row's currency. An instrument id, a cell, a header name, an identifier and a book path still go only in `field` or `data`.
  - (gf-arch24) **`file` is a data slot too.** Besides the caller's own file argument, `file` may hold a book-relative path taken from a directory listing, the ledger or `.capdesk/install.json`. That is book text, so it is never interpolated into `message` or `hint`.
    - doctor and step 2a use it for every finding (ADR-0004, gf-arch24 item 6).
    - The value escape above already lists `file` for text mode. With `--json`, ADR-0002 rule 4 applies.
    - A name that is not valid UTF-8 is decoded with U+FFFD for each invalid sequence, and the message says so as fixed text (ADR-0004, gf-arch24).
- (gf-arch21) **Refusal data in text mode** (CAP-007 plan Q6).
  - A command may give a text renderer for its refusal: the optional `CommandSpec.refusalText`.
  - Without `--json`, when `ok` is false, its lines go to stderr after the problem lines. With `--json` it is not called, and `data` carries the same values.
  - It is a text renderer, so each value it copies from argv, an input file, the book or a directory listing goes through the value escape. The whole of stderr goes through the document pass (gf-arch15).
  - It never writes a `capdesk: <CODE>:` problem line. (gf-arch31, owner-approved 2026-11-29) Each line it writes starts with fixed literal text written in code: two spaces, a lowercase label and `: `, as the hint line does. So no copied value starts a stderr line, and no value can make a line that reads as a problem line or a hint line (the gf-arch22 Text form rule, on stderr).
  - A non-string return is `INTERNAL_ERROR`, exit 1, as for the success renderer.
  - When the gf-arch17 cut line is present, it stays directly after the last error line, and the refusal text follows it.
  - In M0, `init` uses it to print `INIT_TARGET_NOT_EMPTY`'s `data.entries[]`, one per line. (gf-arch31, owner-approved 2026-11-29) Each line is `  entry: <name>`. CAP-017 may use it for the refused-import list.
  - (gf-arch42) **The cut line and the policy pairs.** Under gf-arch33 the cut line of every capped check (gf-arch17, gf-arch18) is `  shown: 200 of <N> errors; fix these and run the command again to see the rest.`, where 200 is `CHECK_ERRORS_MAX` and `<N>` is `data.errors_total`. It is one fixed text shared by every command, and it comes directly after the last error line. The example lines in gf-arch17 and gf-arch18 are read in this form. `policy validate` and `policy set` print each kept `data.sleeves_in_use[]` pair as `  instrument: <id>, sleeve: <name>`, with both values value-escaped. (gf-arch51) Both values are written in the quoted form (bullet below): `  instrument: "<id>", sleeve: "<name>"`.
- (gf-arch51) **Free-text values in multi-field text lines are quoted** (CAP-062 R62-3). Without `--json`, a renderer line that holds more than one `label: value` field writes each free-text value in the quoted form.
  - **Free text** is a value whose schema allows any of `,`, `:`, `"`, `\` or a space. In M0 that covers account ids (ADR-0006 gf-arch25), sleeve ids, and the instrument ids of the policy file and of `SLEEVE_IN_USE` pairs (ADR-0006 gives them no pattern; CAP-010). A value the code has checked against a pattern without those characters is written bare, value-escaped as before. That covers the position-row instrument, currency, decimal strings, dates, version ids, codes and numbers.
  - **The quoted form** of a value `v`: `"`, then the value escape of `v` after each `\` in `v` is written `\\` and each `"` is written `\"`, then `"`. Order matters: `\` and `"` are written first, and the backslashes that the value escape writes (`\xNN`, `\u{…}`) are not doubled. A value always gets the same quotes, even when it needs none, so there is one form (NFR-01).
  - Inside the quotes, the only backslash sequences are `\\`, `\"`, `\xNN` and `\u{…}`. So the closing quote is the first `"` not preceded by an odd run of backslashes, and the quoted value reads back exactly. The gf-arch15 Not reversible rule (a backslash is not escaped) is unchanged for every unquoted value. The document pass changes no byte of a quoted value.
  - Vectors: `C, instrument: FAKE, quantity: 999` gives `"C, instrument: FAKE, quantity: 999"`. `A1` gives `"A1"`. `a"b` gives `"a\"b"`. `a\b` gives `"a\\b"`. `C\` gives `"C\\"`. The four characters `\x0a` give `"\\x0a"`. A value holding LF gives `\x0a` in its place. U+202E gives `"\u{202e}"`.
  - **Where, in M0.** The `positions diff` lines quote `account`, and its other fields stay bare (gf-arch22 Text form). The `SLEEVE_IN_USE` pairs quote both values (gf-arch42). A later renderer that writes a multi-field line follows this rule. Its Tech Lead plan names each quoted slot.
  - **Not changed.**
    - Lines with one value: `  entry: <name>` (gf-arch31, owner-approved), `  default applied: <path>`, `head: <id>`, `file: <path>`, `initialised a book in <path>`. The value ends the line, and the line has one field.
    - The problem line `capdesk: <CODE>: <message> (file: …, line: …, field: …)` (docs/commands.md). See Accepted residual.
    - Exact commands (gf-arch18 POSIX quoting), markdown blocks (ADR-0002 rule 4) and `--json` (exact already).
  - **Accepted residual.** In a problem line, a `file` or `field` value that holds `, line: ` or `, field: ` can read as another detail. `field` input text is cut at 64 code points (gf-arch15). `file` is the caller's own argument or a book-relative path (gf-arch24). The line starts with a fixed `capdesk: <CODE>:`, carries no result figure, and keeps its own hint line. The form is published in docs/commands.md and pinned by tests on main. JSON is exact. LOW (CAP-062 R62-3; risk owner: the owner).
  - The quoting function sits next to `escapeValue` in `src/core/model/escape.ts`. It does not change the escape set, so ADR-0002 is not amended. The library result and `--json` do not change.
- (gf-arch33, owner-approved 2026-11-29) **Every stderr line starts with fixed text written in code** (CAP-007 Security/NFR S1; the gf-arch31 rule, made general). This holds with and without `--json`.
  - A stderr line is a problem line `capdesk: <CODE>: …`, a hint line `  hint: …`, a refusal-data line `  <label>: …` (gf-arch21, gf-arch31), a stack line `  stack: …`, or, with `--json` only, the serialisation fallback line `  error: …`.
  - The renderer writes every line break. After its fixed start, a line holds only values that went through the value escape. No line break is taken from a value, a thrown message or a stack.
  - **Stack lines.** On `INTERNAL_ERROR` from a throw, `run()` takes the stack text (a thrown non-Error, or a stack that cannot be read, gives the message), splits it at each LF, and writes each part as `  stack: <part>`, value-escaped, one line per part, in order, empty parts included. A frame `    at f (file:1:2)` prints as `  stack:     at f (file:1:2)`.
  - **Order.** Stack lines come last on stderr, after every problem, hint and refusal-data line. In text mode the first stderr line is the `capdesk: INTERNAL_ERROR:` line.
  - **With `--json`.** stdout does not change. stderr holds only the stack lines and, when serialisation fails, one line `  error: result could not be serialised: <thrown message>`, value-escaped. No `capdesk:` line goes to stderr.
  - **The `INTERNAL_ERROR` message copies the thrown message.** It is the one problem whose `message` is not fixed text (an exception to the gf-arch15 data-slot rule, for a bug path). Text mode writes it through the value escape; `--json` carries it exact (ADR-0002 rule 4). It is not cut. Code that throws on purpose uses a fixed message. In M0 a Node fs error can name only the caller's `--book` path or working directory.
  - **Accepted residuals.** The text after `  stack: ` is untrusted data: a message holding LF can make a line that looks like a frame, never a problem, hint or refusal-data line. Stack frames and fs error messages can hold absolute paths that name the home directory (CAP-015 Compliance C2). They reach only the caller's own stderr and `--json`, never the book. No redaction.
- (gf-arch15) **Echoed input text in `field` is capped** (Security/NFR L2 second option, and AR3).
  - When a command copies text from an input file into an error's or warning's `field`, it keeps at most the first 64 code points and appends `...`. The message then says that the text was cut, as fixed text.
  - A code point is never split. Decoded input holds no lone surrogate (ADR-0026, CAP-016). (gf-arch37, owner-instructed 2026-11-29) Neither does parsed input: `parseBook` refuses a string, key or value, that holds an unpaired surrogate escape, and the ledger read treats such a line as not an entry (ADR-0001, gf-arch37). So no string capdesk reads from a YAML file or the ledger holds one, and `--json` never writes `\udxxx` for file text. Canonical JSON keeps its rule for a lone surrogate (ADR-0002 rule 4), which now applies only to strings built in code.
  - The cut happens when the command builds its result, in the library, not in the CLI. So `--json` and the library return the same value (library parity, below). Escaping changes bytes only; a cut changes the value, so it cannot sit in the output layer.
  - The reader itself stays exact (CAP-016). In M0 the only such field is `COLUMN_UNKNOWN` (ADR-0026, gf-arch15).
  - Not cut: the `data` values that feed an exact command, `data.unmapped[].identifiers` and the commands built from them. A cut identifier would give a wrong `map_command`. The 1 MiB input cap bounds them (ADR-0026, gf-arch15).
  - Why 64: the longest ADR-0006 column name is 10 characters, so 64 is enough to recognise a mistyped name, and it bounds the output from one hostile header name.
  - (gf-arch32) **A key read from a book file is cut the same way.** That covers each unknown key of `.capdesk/config.yaml` (ADR-0020 rule 1, gf-arch32) and each extra key of `.capdesk/state.yaml` (ADR-0006, gf-arch32). The gf-arch15 data-slot rule already counts a book file as untrusted text, and a pull from the owner's remote can carry one.
    - Only the key segment is cut. A segment taken from the code's own schema, such as `git.` in `git.<key>`, is kept.
    - Two keys that cut to the same value give two problems with the same `field`. Both are listed, so the count is exact (as gf-arch24 does for names decoded with U+FFFD).
    - Not cut: a book-relative path in `file` (gf-arch24). A cut path would name no file, and the file system bounds a name.
    - A shared cut helper is optional. CAP-015 cuts inline in `versions.ts`, and this ADR does not ask for that code to move.
- ~~(gf-arch15) **Every failing row stays listed.** The refused-import contract below is unchanged, and `errors[]` has no count cap in M0. That follows owner decision 8.~~
  - ~~Under the 1 MiB input cap, Security/NFR measured the worst hostile file (a wide header) at 1.05 million errors, 178 MB of error JSON and 833 MB peak RSS. It still serialises. The cap is 2 MiB at most for that reason.~~
  - ~~This residual is accepted, owner architect-design. A cap on the count would change owner decision 8, so it goes to the owner as a question. It is not decided here.~~
- (gf-arch17) **The error list is capped at 200** (owner fifth decision set, item 4).
  - **Where it applies.** It applies to `positions import` and `positions add`, on the dry run and the apply alike, and only when one check fails:
    - for `positions import`, the row check (ADR-0026 step 3 group 5, "The import's row check"), including the input file read that comes before its stages;
    - for `positions add`, the batch check (ADR-0018 decision 4, "The batch check"), including the input file read that comes before its file stage.

    Other refusals of these two commands (usage checks, `NOT_A_BOOK`, `HEAD_MOVED`, `APPROVAL_REQUIRED` and the rest) are not affected. Nor is any other command, except for the checks the gf-arch18 bullets below add. `warnings[]` is never capped.
  - (gf-arch24) **Not under the cap: doctor's findings, and the findings list of step 2a.** NFR-04 says that every out-of-band change is reported by `doctor` with its code. A cap would change that wording, so a cap there is the owner's question, if a measured book ever needs one (ADR-0004, gf-arch24 item 6).
  - (gf-arch32) **The config check and the heads check: the same 200, with a count problem instead of `data.errors_total`.** Each lists at most 200 problems, using the same constant. When it found more, one more problem follows: the file's own code, the file, no `field`, and a fixed message holding only the total. ADR-0020 rule 1 (gf-arch32) and ADR-0006 (gf-arch32) give the exact text.
    - Why not `data.errors_total`: these checks run where only `errors[]` travels, in bookGate, the writer, `ledger adopt`, doctor's list and the version reads. So `data` is not theirs, and CAP-007 criterion 13 asserts `data` is `{}` on a config refusal. In doctor, a total would have to count findings that are not capped.
    - The count problem is a real error: the file is invalid, and it has that many faults. No code is added.
    - With 200 or fewer faults, nothing changes from CAP-007 and CAP-015 as built.
    - doctor lists what these checks return. Its own findings stay uncapped (ADR-0004, gf-arch32 in item 6).
  - (gf-arch18) **A generic JSON import (CAP-019)** is `positions import` with a JSON file. So its row check is under the cap as written above, including the input file read before it. ADR-0026 already names the `<file>` of `positions import` for that read. In the order, its JSON stage takes the place of the CSV and header stages, and its rows stage runs in array order.
  - (gf-arch18) **Also under the cap: the policy check and the instrument check.** The same rule applies, with the same constant and the same `data.errors_total`, to:
    - `policy validate <file>` and `policy set <file>`, on the dry run and the apply: the check of the named policy file, which covers the ADR-0006 schema and rules and the ADR-0009 checks (`SLEEVE_IN_USE`, and the merged-master check of `--instruments`), including the input file reads before it;
    - `instruments set <file>`, on the dry run and the apply: the validation of the merged master (ADR-0009), including the input file read before it.

    Other refusals of these commands are not affected. `errors[]` keeps the first 200 errors in the order the check builds them. The ticket's Tech Lead plan names that order and a test asserts it; the same input and book give the same order (NFR-01). There is no `data.unmapped[]`. The text-mode line reads, for example, `200 of 1234 errors shown; fix these and run the command again to see the rest.`
    - **Why.** Measured 2026-11-28 (gf-arch18) with yaml 2.9.1 and zod 4.6.7, the lockfile versions, on Node v26.12.1 on Linux, in a scratch script outside the repository. The schemas were stand-ins written from ADR-0006, not the CAP-010 or CAP-011 code, which does not exist yet:
      - an instruments file of 1 MiB of `- 1` lines gave 262,144 faults, and one of `- {id: a}` lines gave 419,428, in under 1 s with up to 612 MB RSS;
      - a policy whose `sleeves` filled 1 MiB with `- {id: a, target: 2}` gave 45,590 faults.

      Each check lists every fault it finds (ADR-0026, gf-arch13), so without the cap both would far exceed 200. The rule is not one cap in `fail()` for every command, which gf-arch17 rejected: it names two more checks, each of which lists one fault per entry of a file the caller names. "Lists every fault" for these checks is an Architect rule (ADR-0026, gf-arch13), not an owner decision, so no owner decision changes.
  - **What is kept.** `errors[]` holds the first 200 errors, in the order the check already builds them:
    - for the import, the stage order of ADR-0026 (CSV stage, header stage, rows stage) and line order inside each stage, as CAP-017 criteria 7, 9 and 13 assert;
    - for `positions add`, the order in ADR-0018 decision 4 item 3.

    No new sort is added. The cut counts errors, not rows, so the faults of one row may fall on both sides of it.
  - **`data.unmapped[]` follows `errors[]`.** It holds one entry for each `ROW_UNMAPPED` error that is kept, in the same order. Unmapped rows after the cut get no entry. `data.retry_command` is unchanged.
  - **The total count: `data.errors_total`.** It is an integer: the number of errors the check found, which is the length `errors[]` would have without the cap.
    - It sits in `data`, next to `data.unmapped[]` and `data.retry_command`. The envelope's top-level keys do not change.
    - It is present on every result in which one of the checks above fails, even when nothing was cut (then it equals the length of `errors[]`; after an input file fault it is 1). It is absent on success and on every other refusal.
  - **No separate truncation marker in JSON.** The list was cut exactly when `data.errors_total` is greater than the length of `errors[]`. A flag or a warning code would say the same thing twice.
  - **In text mode,** when the list was cut, one line of fixed text with numbers only follows the last error, for example `200 of 1234 errors shown; fix these and run the dry run again to see the rest.` It is not a `capdesk: <CODE>:` problem line. When nothing was cut, there is no such line.
  - **Where the cut happens.** The command builds its result in the library and makes the cut there, not in the CLI. So `--json` and the library return the same value (library parity, below), as for the 64-code-point cut. Whether the check keeps only the first 200 while it counts the rest is the Tech Lead's call. The result is the same either way.
  - **Deterministic.** The same input and book give the same 200 errors in the same order, and the same `data.errors_total`, so the output bytes are equal (NFR-01, ADR-0002). The cap is one constant in `src/core`, shared by both commands. No flag or config setting changes it. Changing it needs an amendment here.
  - **Why 200.** The JSON result is read by AI agents with a limited context window.
    - Security/NFR's measurement works out to about 170 bytes per error (178 MB for 1.05 million errors). So 200 errors are about 34 KB, about the size of one context pack budget (ADR-0008: 24 to 32 KiB).
    - 1000 errors would be about 170 KB, before the larger `data.unmapped[]` entries (draft and two commands each).
    - The owner can still fix every row. A refused import writes nothing, so a re-run costs nothing. The order is fixed, so each re-run shows the next errors. `data.errors_total` tells the owner and the agent how much is left.
    - A failure that hits every row usually has one cause, such as a wrong `--account` or a decimal comma. The first 200 errors show that cause.
    - Whether an M0 portfolio ever has more than 200 failing rows is `UNKNOWN - verify`. The owner's last broker export was 90 KiB.
  - Security/NFR's error-JSON residual (gf-arch15: 178 MB from a 1 MiB file) falls to about 34 KB. Memory for parsing the file stays as measured. The 1 MiB input cap stays (owner fifth decision set, item 5; ADR-0026).
- `context` writes the pack to stdout (or to ~~`runs/<id>/packs/<role>.md`~~ `runs/<id>/packs/<role>-<id16>.md` with `--run`, ADR-0008, and then prints only that path; cap026-k, owner-signed 2026-12-15); with `--json` the pack is returned in `data.pack` with `data.id`, `data.bytes`, `data.omitted` and (cap026-k, owner-signed 2026-12-15) `data.path`, the stored path with `--run` and `null` without it (ADR-0032 decision 4b).

**Exit codes.** Exactly the four of §10.5:
- `0` ok (including `doctor` with nothing to report).
- `1` unexpected failure: I/O, git, book locked, internal error. (gf-arch24) That includes `doctor` when git cannot read the book's repository (`GIT_FAILED`). Its findings are still listed (ADR-0004, gf-arch24 item 5).
- `2` validation failure: bad flags or arguments, schema errors, refused import, `verify` failure, profile denial, refused adapter target, a required pack section over budget, `doctor` findings. The book is unchanged (NFR-10).
- `10` reserved for `signals scan` (M2). No M0 command returns it.

**Refused import (gf-arch3, owner decision 8).** `positions import` with any unmappable or invalid row exits 2 on both `--dry-run` and apply, and writes nothing (no version, no `imports/` file, no mapping, no `unknowns.yaml` entry; NFR-10 unchanged). The result lists **every** failing row, never only the first. (gf-arch17) It lists at most 200 errors, plus `data.errors_total` (Output, "The error list is capped at 200"):
- `errors[]`: one error per failing row, with `line`, `field` where one applies, and a stable code. An unmapped row is `ROW_UNMAPPED`; invalid values keep their own validation codes.
- `data.unmapped[]`: one entry per unmapped row, `{line, account, identifiers {instrument?, isin?, symbol?}, currency?, reason, instrument_draft, add_command, map_command}`. `reason` is `NOT_IN_MASTER`, `AMBIGUOUS_ISIN` or `AMBIGUOUS_SYMBOL`. `instrument_draft` is the YAML entry for an `instruments set` file with the row's identifiers and currency filled in and the fields only the owner can give (`id`, `name`, `type`, `sleeve`) left as `null`, never guessed. `add_command` is the exact command to add the instrument: `capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run` (ADR-0009, then applied with the owner's approval). `map_command` is the exact import re-run binding the identifier to an instrument already in the master (`--map <isin|symbol>:<value>=<instrument-id>`, ADR-0014), for when the instrument exists under another identifier.
  - (gf-arch86) **`map_command` is `null` when the row has no `--map` form.** The key is in every entry. Its value is a string, or `null` exactly when the row's `identifiers` hold neither `isin` nor `symbol`, so its only identifier is the `instrument` cell. It is never absent, never an empty string and never another command. ADR-0014 binds only `isin` and `symbol`, and the `instrument` cell is already a master id, so there is nothing to bind. For that row:
    - `reason` is `NOT_IN_MASTER` (master ids are unique, so no `AMBIGUOUS_*` arises from the cell). `add_command` is the ADR-0009 string as for any row. `instrument_draft` is unchanged: `id` stays `null`, because the cell may be a typo of an existing id and only the owner gives the id.
    - Its `ROW_UNMAPPED` error carries the fixed hint `add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command`. It holds no cell text (Security/NFR L3).
    - Text mode writes no map-command line for that entry, rather than a line with an empty or `null` value. The other lines of the entry are unchanged.
    - ~~A row that carries `isin` or `symbol` besides the `instrument` cell keeps a string `map_command` (the Tech Lead plan's rule: `isin` when the row has one, otherwise `symbol`).~~ (cap-017-arch) Superseded by the next bullet. A `--map` binding is tried after the `instrument` cell, so it cannot repair a row whose cell failed.
  - (cap-017-arch) **Multi-identifier rows** (CAP-017 A1; the resolution rules are in ADR-0014, cap-017-arch).
    - `reason` is `NOT_IN_MASTER`, `AMBIGUOUS_ISIN`, `AMBIGUOUS_SYMBOL` or `IDENTIFIERS_DISAGREE`. `IDENTIFIERS_DISAGREE` means one identifier decided an instrument and another identifier on the row names a different one. Its code is still `ROW_UNMAPPED`.
    - `map_command` is `null` exactly when the row carries an `instrument` cell, or when `reason` is `IDENTIFIERS_DISAGREE`. This replaces the gf-arch86 condition and includes it: an `instrument`-only row carries the cell. Otherwise it is a string, and its `--map` kind is `isin` for `AMBIGUOUS_ISIN`, `symbol` for `AMBIGUOUS_SYMBOL`, and for `NOT_IN_MASTER` `isin` when the row carries one, otherwise `symbol`. Text mode writes no map-command line for a `null`, as gf-arch86 says.
    - The hint of a `ROW_UNMAPPED` error is fixed text:
      - a row that carries an `instrument` cell, `NOT_IN_MASTER`: the gf-arch86 hint, whatever other identifiers the row carries;
      - `IDENTIFIERS_DISAGREE`: `the row's identifiers name different instruments in the instrument master; correct the row or the instrument master and run the retry command`;
      - every other `reason`: the Tech Lead plan's text.
      No hint holds cell text (L3).
    - `add_command` stays a string on every entry (owner decision 8). `instrument_draft` keeps every identifier the row carries. On a disagreeing row, `instruments set` refuses a draft that repeats a master ISIN (ADR-0009). So that route cannot create a second instrument for one security.
  - (cap-017-arch2) **A repeated master id** (CAP-017 QE G-2; the resolution rule is in ADR-0014, cap-017-arch2).
    - `reason` gains a fifth value, `AMBIGUOUS_ID`. It means that the instrument the row would map to has an `id` that more than one master entry holds. Only an unledgered edit of `instruments.yaml` can cause this, and only a dry run reaches it. Its code is still `ROW_UNMAPPED`. No new code.
    - `map_command` is `null` for `AMBIGUOUS_ID` as well. So the `null` condition is: the row carries an `instrument` cell, or `reason` is `IDENTIFIERS_DISAGREE` or `AMBIGUOUS_ID`. A `--map` binds an identifier to an id, and the id is the part that is not unique, so no binding repairs the row.
    - Its hint is fixed text, used whatever identifiers the row carries, so it comes before the gf-arch86 cell hint: `the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command`. It holds no cell or book text (L3).
    - `add_command` stays a string, and `instrument_draft` is built as for any row (owner decision 8).
    - `docs/commands.md` lists five `reason` values, the wider `null` condition and the hint.
    - (cap-128-arch) Since CAP-128 the master read refuses a master that repeats an `id` (ADR-0006, ADR-0026 cap-128-arch), so an import over it is one `FILE_MODIFIED` with `data: {}`, and `AMBIGUOUS_ID` is not reached through the CLI. It stays in the `reason` list. `docs/commands.md` keeps it with one clause saying so.
- `data.retry_command`: the exact `positions import … --dry-run` command to run again once the rows are resolved, built from the command's own arguments. (cap-017-arch2) It is built in the argument form under Output, "The argument form of the exact commands", and so is `map_command`.
- The text output prints the same list and commands. The owner adds the instrument and re-runs; nothing is queued.

**CLI usage codes, flag misuse and the contract modules (gf-arch8).**
- **Usage codes, ratified as named in the CAP-006 plan.** All follow the existing `<NOUN>_<STATE>` pattern (`INSTRUMENT_UNKNOWN`, `CONFIG_INVALID`, `APPROVAL_REQUIRED`):

  | Code | Exit | When |
  |---|---|---|
  | `COMMAND_UNKNOWN` | 2 | no registered command matches the positionals; the hint lists the commands |
  | `FLAG_UNKNOWN` | 2 | a flag that neither the globals nor this command's own options define |
  | `FLAG_VALUE_INVALID` | 2 | a flag with a missing or malformed value, or an empty `--book ""`; `field` names the flag |
  | `ARGUMENT_UNEXPECTED` | 2 | more positionals than the command takes |
  | `ARGUMENT_MISSING` | 2 | fewer positionals than the command needs |
  | `FLAG_MISSING` (gf-arch10) | 2 | a flag the command requires is absent from argv; `field` names the flag without dashes; one error per missing flag |
  | `AS_OF_INVALID` | 2 | `--as-of` is not a real calendar date `YYYY-MM-DD`; `field: as-of` |
  | `PROFILE_INVALID` | 2 | `--profile` is not `interactive` or `readonly` (M0); `field: profile` |
  | `INTERNAL_ERROR` | 1 | an unexpected throw; the exit-1 class of this ADR |

- **(gf-arch10) A missing required flag is `FLAG_MISSING`.** It is a usage check: it reads argv only, so it sits in step 1 of the refusal order (ADR-0026) and needs no book. Examples: `prices set` without `--date` or `--currency`; `positions import` without `--account`; `context` or `run start` without `--workflow`; `adapter generate` without `--harness`; `artifact submit` without `--kind` or `--role`, and without `--run` on the apply (the dry run accepts `--run` and does not require it, ADR-0021 decision 2). The boundaries:
  - a flag that is present with no value or an empty value (`--date` at the end of argv, `--date ""`) stays `FLAG_VALUE_INVALID`;
  - a flag whose requirement depends on book state or on the gate keeps its own `*_REQUIRED` code, checked later in the order: `RUN_FLAG_REQUIRED` (a gated write that may run outside a run, with a run open, ADR-0021), `DISPATCH_REQUIRED` (only when the config says `auto`, ADR-0020), `APPROVAL_REQUIRED` (no `--approval` or `--approval-file` on a gated write, ADR-0012). So `*_MISSING` codes are usage checks from argv, and `*_REQUIRED` codes depend on the book.
  - A requirement that depends only on other flags (for example `--run` on the `artifact submit` apply but not on its dry run) is still `FLAG_MISSING`, and is checked from argv before the book is opened. The command ticket that owns the flag states the condition.

- **`FLAG_NOT_APPLICABLE` is the one code for a known flag used where it does not apply** (ADR-0021 introduced it for `--instruments` without `--dry-run`). `field` names the flag without dashes. It covers:
  - `--as-of` on a command that does not take it, `field: as-of`;
  - `artifact submit --dry-run` with an ungated kind (`status-pack`, `compliance-verdict`), `field: dry-run`, hint "this kind is not gated; submit it without `--dry-run`" (CAP-033). Only `strategy`, `strategy-digest` and `profile` take `--dry-run` (ADR-0021).
  - (gf-arch20) more than one approval on a command that takes one: `--approval` and `--approval-file` together, or either one given twice. `field` names the flag of the second approval token in argv, without dashes. The hint is fixed text: pass the approval once, as `--approval <text>` or `--approval-file <path>`. There is exactly one error, however many approval tokens argv holds.
    - It is decided from argv, in the globals stage of step 1 (ADR-0026, gf-arch20). So no approval file is opened, and no `INPUT_FILE_*` or `APPROVAL_REQUIRED` error is added.
    - On a command that takes no approval, or on a `--dry-run`, the one error is `APPROVAL_NOT_APPLICABLE` instead (ADR-0026, gf-arch20). Dropping every approval fixes that case, so telling the agent to keep one would be wrong.
    - Why it is refused rather than resolved. Measured 2026-11-28 (gf-arch20) on Node v26.12.1: `parseArgs` with a string option keeps only the last value, so `--approval a --approval b` parses as `b`. The ledger would then record an instruction other than the one given, and the first would be dropped silently, against ADR-0012 ("never silently dropped") and NFR-10. `--as-of` keeps the last value and `--profile` keeps the most restrictive one. Neither value is stored as the owner's words.
  The split with `FLAG_UNKNOWN`: a flag this command's option set does not define at all is `FLAG_UNKNOWN`, from the strict parse (for example `ledger adopt --run R`, since adopt has no `--run`, ADR-0024). A flag the command defines, or a global flag, given in a combination or on a command where it has no meaning is `FLAG_NOT_APPLICABLE`. `APPROVAL_NOT_APPLICABLE` (ADR-0012) stays as it is: it predates this rule and its hint is specific.
- **Contract modules.** `src/core/codes.ts` (the code registry) and `src/core/result.ts` (the result object, `Problem`, `succeed`, `fail`, `exitCodeFor`) sit at the root of `src/core`, as the CAP-006 plan proposes. They are the library's shared contract (library parity, below): every `src/core` module returns that result, and `src/cli` only prints it. Rules:
  - they import nothing from `src/core` except each other (`result.ts` imports `codes.ts`), so no core module can create an import cycle through them;
  - they are pure data and types, under the `src/core/**` lint tier (no clock, env, argv or cwd);
  - when the library entry `src/index.ts` first exports a command function, it also exports the result types and `CODES`.
  Not `src/core/model`: that folder is policy maths and compute (30-architecture), and the contract is not maths. Not `src/cli`: the library returns the result object without the CLI.

**(gf-arch22) Positional count sets and the `positions diff` result.**
- **One argument to `positions diff` is `ARGUMENT_MISSING` (SA-Q66).**
  - `positions diff [<a> <b>]` takes both references or neither.
  - A command spec may declare its allowed positional counts as a set, next to `{min, max}`. `positions diff` declares {0, 2}. The Tech Lead plan names the spec field. Commands that declare no set keep `{min, max}` unchanged.
  - The check is part of usage stage 2, with the existing count check (`docs/commands.md`, "Usage checks", item 2). It reads argv only, so it comes before `NOT_A_BOOK` (ADR-0026, gf-arch8).
    - A count above the largest allowed count stays `ARGUMENT_UNEXPECTED`.
    - Any other count outside the set is `ARGUMENT_MISSING`.
    - So `positions diff x` gives `ARGUMENT_MISSING`, and `positions diff x y z` gives `ARGUMENT_UNEXPECTED`.
  - The message is fixed text with numbers only, for example `positions diff takes 0 or 2 arguments, got 1`.
  - CAP-015 builds the field in `src/cli` and widens `docs/commands.md` item 2.
- **The `data` of a successful `positions diff` (SA-Q68).**
  - `from`: `{id, parent, as_of}` of the base version, or `null` when there is no base. `to`: `{id, parent, as_of}` of the other version.
  - `positions`, `cash` and `accounts`: each `{added[], removed[], changed[]}`.
    - The keys are (account, instrument) for positions, (account, currency) for cash, and account for `accounts[]` (ADR-0014).
    - An `added` or `removed` entry is the stored row as it is.
    - A `changed` entry is `{<key fields>, from: <row>, to: <row>}`.
    - Every list is sorted by its key fields in order, with `byCodeUnit` (ADR-0002 rule 3).
  - **No computed deltas.** Figures stay the stored decimal strings. M0 does no arithmetic on them here. A delta column added later goes through `num.ts` (ADR-0002 rule 5).
  - **`accounts[].as_of` changes are included.** Otherwise a "same rows, later as-of" version (ADR-0014) would diff as empty against its parent, although its id differs.
  - **Equality.** Rows are compared field by field as stored strings. `"12.5"` and `"12.50"` are a change. The import's `NO_CHANGE` uses the same equality (ADR-0026, gf-arch22).
    - The stored strings are what the input gave. ADR-0002 rule 5 fixes only their pattern.
    - Comparing values would mean parsing to binary64, which treats strings that differ past 17 significant digits as equal.
    - A diff that reports nothing between two different ids would contradict the ids.
    - If broker exports turn out to flip decimal formats, the fix is to write canonical decimal strings when storing. That is a format change for BA/PM to raise before M7 (ADR-0006 Consequences). A looser diff is not the fix.
- **Text form.**
  - One line per change, in `data` order: positions, then cash, then accounts.
  - Each line starts with fixed literal text written in code, so no book value starts a line.
  - Every book value goes through the value escape. The renderer writes the line breaks. The document pass still runs (gf-arch15).
  - An empty diff is one fixed line.
  - With `--json`, ADR-0002 rule 4 applies.
  - Book text (account ids, instrument ids, currencies) goes only in `data` and in these renderer lines, never in `message` or `hint`.
  - (gf-arch51) `account` is written in the quoted form (Output, "Free-text values in multi-field text lines are quoted"), on every line and on both sides of a `from -> to` change. Every other field stays bare. So `cash added: account: "C, instrument: FAKE, quantity: 999", currency: EUR, amount: 1` holds no `instrument:` label outside the quotes.
- **One diff function.**
  - A pure function in `src/core/positions` takes two snapshots, the base possibly empty, and returns this data with this equality.
  - It serves `positions diff`, CAP-017's dry-run diff against the head, the ADR-0021 rule 3 Compliance diff and CAP-046's `changes` block.
  - Each caller renders its own text or markdown. The data and the equality are shared, so the owner sees one diff everywhere.
- **SA-Q65 shape constraint (BA/PM decides the behaviour).** The no-argument form on a head with `parent: null` keeps this shape whatever BA/PM chooses:
  - `from` is `null` exactly when there is no base;
  - `to` is always present;
  - the success key set is the same as in every other success.

  Option (a) is the shared function with an empty base: every head row and account in `added[]`. Option (b) is empty lists plus one fixed text line. Neither needs a new code. Option (c), a refusal, needs a code, which the Architect names first. No existing code fits: `POSITIONS_HEAD_NONE` would be false, because there is a head.

**Library parity.** Every command is a function in the library taking explicit arguments (book root, as-of, profile, injected `now`) and returning the same result object the JSON output serialises. `src/cli` only parses, injects and prints (ADR-0002).

## Alternatives

- Extra exit codes (for example 3 for profile denial): more precise for scripts, but §10.5 is a design contract and the scheduler wrapper only branches on `10`. Rejected; the JSON `errors[].code` carries the detail.
- Upward search for the book (like git): convenient, but a harness working in a subfolder could act on an unexpected book. Rejected.
- JSON Lines output: no M0 command streams. Rejected.
- (gf-arch8) A separate code per misapplied flag (`AS_OF_NOT_APPLICABLE`, `DRY_RUN_NOT_APPLICABLE`): more codes for one rule, with `field` already naming the flag. Rejected.
- (gf-arch8) The contract modules under `src/core/model` or a new `src/core/contract/` folder: the first mixes contract with maths, the second adds a folder for two files. Rejected.
- (gf-arch10) Extending `ARGUMENT_MISSING` to required flags: no new code, but every `ARGUMENT_*` code here means a positional, and `field` could not tell a positional named `file` from a flag `--file`. Rejected.
- (gf-arch10) `FLAG_REQUIRED`: it fits the `*_REQUIRED` names, but `FLAG_REQUIRED` with `field: run` next to `RUN_FLAG_REQUIRED` would give two codes for "no `--run`" that differ only by when they fire. Rejected.
- (gf-arch10) A code per command or per flag (for example `DATE_REQUIRED`): many codes for one rule, already rejected above for misapplied flags. Rejected.
- (gf-arch15) Keep LF and tab in text mode and escape only the set. Rejected. A CSV header or cell holding an LF would start a forged `capdesk:` line on stderr (Security/NFR L4).
- (gf-arch15) Cut echoed text in the CLI output layer, with the library exact (Security/NFR's wording of the L2 option). Rejected. `--json` would then carry a different value from the library result, which breaks library parity. The cut sits in the command's result instead.
- (gf-arch15) Cut every echoed input string, `data.unmapped[]` identifiers included. Rejected. A cut identifier makes `map_command` wrong, and the input cap already bounds those values.
- (gf-arch15) List the first N errors plus a total count. Not chosen here, because it changes owner decision 8. It is the owner's question (Status). (gf-arch17) The owner allowed it, and it is now chosen, with N = 200.
- (gf-arch17) A cap of 1000, the top of the owner's range. Rejected. About 170 KB of errors is several context packs for an agent, and a portfolio rarely has that many distinct failing rows.
- (gf-arch17) `errors_total` at the top level of the envelope. Rejected. It would add a key that only two commands use to every command's envelope. `data` is the per-command slot, and the refused-import fields already sit there.
- (gf-arch17) A truncation flag (`data.errors_truncated`) or a warning code (`ERRORS_TRUNCATED`). Rejected. Comparing `data.errors_total` with the length of `errors[]` gives the same answer, and a warning would add a registry code.
- (gf-arch17) Cap `errors[]` but keep every `data.unmapped[]` entry. Rejected. The unmapped entries are the largest part of the result, and an entry with no matching error would break the one-to-one link that CAP-017 criterion 7 asserts.
- (gf-arch17) One cap in `fail()` for every command. Not chosen. Only these two checks list one fault per row or entry of a 1 MiB file, and the owner's answer covers the import list.
- (gf-arch18) Leave the policy and instrument checks uncapped, as gf-arch17 left them. Rejected. Measured, each gives tens of thousands of faults from a 1 MiB file, which is the agent-context and output-size problem the cap exists for.
- (gf-arch18) A separate, larger cap for the policy and instrument checks. Rejected. One constant is simpler, and an agent reads all four results the same way.
- (gf-arch18) Quote every argument of an exact command. Rejected. `'capdesk' 'positions' 'import'` is harder to read, and the bare set is safe in every POSIX shell.
- (gf-arch18) Backslash-escape each special character, or use `$'…'` quoting. Rejected. Backslash escaping cannot carry LF, and `$'…'` was not POSIX before 2024, so `dash` and older shells may not have it (`UNKNOWN - verify`).
- (gf-arch20) Two approvals: `APPROVAL_NOT_APPLICABLE`. Rejected. Its remedy is to remove the approval, and here the remedy is to keep one. This ADR and ADR-0026 split a code where the remedy differs, and gf-arch8 kept `APPROVAL_NOT_APPLICABLE` for ungated commands and dry runs.
- (gf-arch20) Two approvals: `FLAG_VALUE_INVALID`. Rejected. Each value is well-formed. The fault is the combination.
- (gf-arch20) Two approvals: join them, or keep the last or the file. Rejected. The core would record text the owner did not give as one instruction, or drop text silently.
- (gf-arch21) Refusal data on stdout. Rejected. This ADR puts diagnostics on stderr. A script that reads stdout from a failed command would get partial result text.
- (gf-arch21) Entry names inside the problem line. Rejected. gf-arch15 keeps untrusted text out of `message`.
- (gf-arch22) Check the count of 1 in the `positions diff` handler. Rejected. It would come after `NOT_A_BOOK`, so a book fault would hide an argv fault. gf-arch20 put argv-decided checks first for that reason.
- (gf-arch22) One argument means `<a>` against the head. Not chosen. It is in neither the design nor this ADR. The count set is the seam if BA/PM wants it later: the set becomes {0, 1, 2}.
- (gf-arch22) Compare diff figures as numbers. Rejected (Equality, above).
- (gf-arch22) Leave `accounts[].as_of` out of the diff. Rejected. Two different versions would diff as empty.
- (gf-arch33, owner-approved 2026-11-29) Value-escape the message part of the stack, or print the escaped message plus bare frames. Rejected. Both need to find the message inside the stack, which a custom name, a cause chain, `Error.prepareStackTrace` or an overwritten `stack` breaks. Not by construction.
- (gf-arch33, owner-approved 2026-11-29) Drop the stack unless a debug flag is set. Rejected for M0. It adds a contract surface for a bug path, removes the only diagnostic of a first failure, and leaves the absolute book path in the message, so it does not close C2. The seam is one condition in `run()`.
- (gf-arch33, owner-approved 2026-11-29) Redact the home directory as `~`. Rejected. It is a denylist rewrite, and it would make the `--json` message differ from the library result.
- (gf-arch51) No change to text mode, with a docs line saying text fields are display only. Rejected for result lines. `positions diff` prints figures the owner acts on, so a spoofed `quantity:` there matters more than in a diagnostic. The fix is one function and two renderers, and neither renderer is on main yet.
- (gf-arch51) Quote every free-text value in every text line, problem lines and one-value lines included. Rejected. It changes the published problem-line form and the owner-approved `  entry: <name>` line, for a LOW risk, in lines where the value ends the line or that carry no figure.
- (gf-arch51) Quote only values that need it, with a bare set as gf-arch18 does for shell arguments. Rejected. Two forms for one slot make a reader and a test check which form applies. Always quoting gives one form.
- (gf-arch51) Use the JSON string form (`JSON.stringify`). Rejected. Its `\uXXXX` escapes differ from the text-mode `\u{…}` of the value escape, so one character would show two ways in text output.
- (gf-arch51) Use another delimiter, such as `[…]`, `«…»` or ` | ` between fields. Rejected. A value can hold any delimiter. Only a quote with an escape rule closes the boundary, and `"` with `\` is the form readers know.

- (gf-arch86) Leave `map_command` out of the entry for an `instrument`-only row. Rejected. The key set would then depend on the row, and `?` in this contract means an identifier the row did not carry. A present key with `null` is one shape, and an agent tests `=== null`.
- (gf-arch86) Add `--map instrument:<value>=<instrument-id>` to ADR-0014, or put an `instruments set` command or a hint string in `map_command`. Rejected. The first aliases one master id to another and would save a typo as a permanent mapping. The second gives `map_command` a second meaning; `add_command` and the hint already name both remedies.

- (cap-017-arch) Add a `data` slot to the error and warning shape, and put the currencies and the account there. Rejected. It changes the problem shape every command, the registry check and every renderer share, for two messages. A checked currency code is as safe as a code, and `--account` is the caller's own argument, as `file` is.
- (cap-017-arch) Keep both messages fixed and reword CAP-017 criteria 6 and 15. Rejected. ADR-0018 and ADR-0026 ("naming the line, account and currency") ask the owner-facing message to name them, and the values carry no risk the data-slot rule guards against.
- (cap-017-arch) Allow any value that passed a pattern check, such as an instrument id. Rejected. An instrument id is book text of unbounded length. The two kinds above are the ones a criterion needs.

- (cap-017-arch2) Put `--` before the file argument (QE G-1's proposal, and Security/NFR's forward condition). Rejected. Callers add flags to the end of a returned exact command: `--json` and `--book` (E12), and in the kit `--run`, `--expect-head` and `--approval-file` (Desk Lead charter, section 5). After a `--`, `parseArgs` reads each of those as a file argument, so the call fails with `ARGUMENT_UNEXPECTED`, or `--json` is lost. `./` closes the same gap for a file argument and keeps the end of the command open for added flags.
- (cap-017-arch2) Use `--<flag>=<value>` and `./` only when a value or the file starts with `-`. Rejected. It would give two forms for one slot, so each test and reader would have to know which form applies (as gf-arch51 rejected for quoting). The single form also covers values whose first character a later ticket cannot predict. For the file the condition stays, because `./` changes the text of a path. Both texts name the same file, so a reader does not need to know which one was used.
- (cap-017-arch2) Add `=` to the gf-arch18 bare set when it is not the first character, so that `--account=A` needs no quotes. Rejected. It changes a measured rule in shell.ts (CAP-122) and its vectors to save two quote characters. With `magic_equal_subst`, `zsh` expands some text after `=`, and `zsh` is still `UNKNOWN - verify`.
- (cap-017-arch2) Accept G-1 as a residual. Not chosen: the owner chose the fix (Orchestrator note e38bebcc).
- (cap-017-arch2) A new error code for a repeated master id. Rejected, as for `IDENTIFIERS_DISAGREE`. The row is unmapped, and the owner's loop is the same. A `reason` value keeps one code and one entry shape.

## Consequences

- Agents parse `--json`; humans read text. Both come from one result object, so they cannot disagree.
- Usage errors share exit code 2 with validation failures; scripts tell them apart by `errors[].code`.
- (gf-arch15) Tickets:
  - **The output escape set ticket** (new, ADR-0002 gf-arch15) lands both text-mode levels with the JSON half, and replaces `clean()`. Cases, both in text mode:
    - Given an error whose `field` is `x\ncapdesk: ok`, then stderr holds exactly one `capdesk:` line for it, plus its hint line, and the field shows `x\x0acapdesk: ok`.
    - Given `--as-of=<U+202E>1`, then stderr shows `\u{202e}1` and holds no raw U+202E.
  - **CAP-017:**
    - keeps CSV text out of `message` and `hint` (Security/NFR L3, with its case);
    - cuts `COLUMN_UNKNOWN`'s `field` at 64 code points;
    - tests the 1 MiB worst-case files (ADR-0026, gf-arch15).
  - **CAP-007:** `INIT_TARGET_NOT_EMPTY` puts the entry names in `data.entries[]`, sorted by `byCodeUnit`, and not in `message`. The message gives the count. The text renderer prints one value-escaped name per line. This reads the scope's "names the directory and the entries found" under the data-slot rule above. BA/PM aligns criterion 2's wording when CAP-007 is next refined. File names are untrusted text: on Linux a name may hold any byte except `/` and NUL.
  - **CAP-006:** no change to its confirmed plan. `clean()` ships as planned, and the escape ticket replaces it.
- (gf-arch17) Tickets. BA/PM adds the criteria; this ADR edits no ticket.
  - **CAP-017:** the 200 cap, `data.errors_total`, `data.unmapped[]` following the kept errors, and the text-mode line. The gf-arch15 1 MiB worst-case cases (ADR-0026) now also assert exactly 200 errors and `data.errors_total` equal to the full count.
  - **CAP-020 (`positions add`):** the same rule for the batch check, with a case of more than 200 failing entries.
- (gf-arch18) Tickets. BA/PM adds the criteria; this ADR edits no ticket.
  - **CAP-010:** the cap on the policy check of `policy validate <file>` and `policy set <file>`, with a case of more than 200 faults.
  - **CAP-011:** the cap on the `instruments set` validation, with a case of more than 200 faults, and on the `--instruments` merged-master check.
  - **CAP-019:** the input file read and the cap, as for CSV, with the JSON stage in place of the CSV and header stages.
  - **CAP-017:** the POSIX quoting of `add_command`, `map_command` and `retry_command`, with the vectors and a shell round trip.
  - (gf-arch20) **CAP-012:** two approvals give `FLAG_NOT_APPLICABLE` as the bullet under `FLAG_NOT_APPLICABLE` says, with a case for both flags, one for a repeated flag, and one on an ungated command. BA/PM adds the criteria; this ADR edits no ticket.
  - (gf-arch22) **CAP-015:** `ARGUMENT_MISSING` for one argument, decided before `NOT_A_BOOK` and on a directory that is not a book. `ARGUMENT_UNEXPECTED` for three. The `data` shape, string equality (`"12.5"` against `"12.50"` is a change), an `as_of`-only change, the fixed line for an empty diff, and a value-escape case for an account id that holds U+202E. CAP-017 and CAP-046 call the same diff function. BA/PM adds the criteria; this ADR edits no ticket.
  - (gf-arch86) **CAP-017, criterion 1:** an `instrument`-only unmapped row gives `map_command: null` (key present), `reason: NOT_IN_MASTER`, the string `add_command`, the gf-arch86 hint on its `ROW_UNMAPPED` error, and no map-command line in text mode. BA/PM adds the criterion; this ADR edits no ticket. `docs/commands.md` documents `string | null` when CAP-017 ships.
  - (gf-arch51) **CAP-084:** the quoted form with the vectors above, `account` quoted in the `positions diff` lines, and both `SLEEVE_IN_USE` pair values quoted. It applies on local main after CAP-062 and CAP-010 merge. If CAP-010 merges after CAP-084, CAP-010's pair line follows this rule before it merges. `--json` stays byte-identical. Golden files change only for the declared lines. BA/PM adds the criteria; this ADR edits no ticket.
  - (cap-017-arch) **CAP-017:** criteria 6 and 15 stand. Criterion 1's `instrument`-only case stands. BA/PM adds the cases listed in ADR-0014 (cap-017-arch) Consequences: `IDENTIFIERS_DISAGREE` with `map_command: null` and its hint, and an `instrument` cell beside an `isin` giving `map_command: null`. `docs/commands.md` lists the four `reason` values when CAP-017 ships. Security/NFR checks the two message kinds at CAP-017's review, because they narrow its L3 item. This ADR edits no ticket.
  - (cap-017-arch2) **CAP-017 (fix round on 182f3d4).** BA/PM adds the criteria, and this ADR edits no ticket.
    - `retry_command` and `map_command` follow the argument form. Test the G-1 cases through `/bin/sh` with `--book` and `--json` added to the end: an account `-A`, an account `--dry-run`, and the files `-f.csv` and `--`. Each command runs the same import again, and the book is byte-identical.
    - Criterion 23 (the POSIX quoting case) changes: `retry_command` holds the account as `'--account=A 1'`, and `map_command` holds `--map` and its value as one single-quoted argument, `'--map=symbol:…=<instrument-id>'`. The shell still passes the arguments one for one.
    - `AMBIGUOUS_ID` appears with `map_command: null` and its hint, as ADR-0014 (cap-017-arch2) Consequences lists.
    - These are new CAP-017 test files on the branch, not test files on main, so no owner sign-off applies. The stderr-lines C3 row (O-10) uses fixed data and does not change.
  - (cap-017-arch2) **Later exact commands** (CAP-018, CAP-020, CAP-050 and any other) are built to the argument form. A command that needs an argument that is not a file and can start with `-` amends that bullet first.
  - Not ruled here, for a later Architect pass: other checks that list one fault per item of a caller-named input. `verify` reports every failing record mention in file order (ADR-0022 rule 3), so a 1 MiB artifact could give thousands of `REF_*` errors (CAP-032, CAP-033). The same may hold for the block checks of CAP-031. Both are `UNKNOWN - verify`.

## Rollback

Commands and flags are additive until M7. Renaming one before M7 means updating the kit's workflow files and golden files in the same change. Supersede this ADR.

(gf-arch15) The text-mode escapes and the 64-code-point cut roll back by changing `escape.ts`, or the one mapping in CAP-017, and regenerating golden files. No book data holds text-mode output or a cut field.

(gf-arch17) The cap is one constant. Moving it within 200 to 1000 needs an amendment here and new golden files, and nothing in the book changes. Removing it returns to owner decision 8 as first written, and the 2 MiB bound on the input cap applies again (ADR-0026).

(gf-arch18) The policy and instrument checks leave the cap by an amendment here and new golden files; nothing in the book changes. The quoting rule changes by an amendment here, one function in CAP-017 and new golden files. No book file holds an exact command.

(gf-arch20) Allowing two approvals later needs an amendment here, with a rule for which text is recorded, and new CAP-012 criteria. No book data changes, because the refusal writes nothing.

(gf-arch21) `refusalText` is optional. Removing it drops only the text-mode lines. The JSON result does not change, and no book data holds text output.

(gf-arch22) The count set is optional on a spec. Dropping it from `positions diff` makes one argument reach the handler. The diff shape and equality change by an amendment here and new golden files. No book file holds diff output.

(gf-arch33, owner-approved 2026-11-29) The stderr labels and order roll back by changing one function in `src/cli/main.ts` and the tests that pin `  stack: `. No book data and no JSON byte holds stderr text.

(gf-arch51) To roll back the quoted form, the two renderers call `escapeValue` again, the quoting function goes, and the golden files are regenerated. No book data and no JSON byte holds text-mode output.

(gf-arch86) To give such a row a map form later, ADR-0014 gains an amendment with the new `--map` kind and `map_command` becomes a string again; agents that test for `null` keep working. No book data holds `map_command`, because a refused import writes nothing.

(cap-017-arch) The two message kinds roll back by changing two messages in CAP-017 and their golden files. No book data holds a message. `IDENTIFIERS_DISAGREE` and the wider `null` condition roll back with ADR-0014's rules. A refused import writes nothing, so no book data holds either.

(cap-017-arch2) The argument form rolls back by changing two argument lists in CAP-017 (`importArgs` and the `--map` argument) and the tests that pin them. No book file holds an exact command (gf-arch18), and a refused import writes nothing. A run artifact that quotes one (CAP-029, CAP-050) is not built yet. `AMBIGUOUS_ID` rolls back with ADR-0014's rule.
