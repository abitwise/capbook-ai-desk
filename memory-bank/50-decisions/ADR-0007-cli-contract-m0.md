# ADR-0007: CLI contract for M0 — commands, global flags, output, exit codes (O-1, part 2)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Command names follow §10.1; exact per-command flags beyond those below are settled ticket by ticket and recorded in `docs/commands.md`.

Amended by ADR-0009 (`instruments set`, `policy validate --instruments`), ADR-0010 (`render changes --since`), ADR-0011 (`OUT_OF_BAND_PENDING`, adopt classes), ADR-0012 (`--approval`/`--approval-file` on gated commands), ADR-0013 (`run abandon`, `RUN_OPEN`, `REVISION_LIMIT`), ADR-0014 (`positions import --source --map --expect-head`) and ADR-0015 (`prices set --correct --reason`).

Amended 2026-11-27 (subtask gf-arch3) by owner decision 8 (context `owner-decisions`): the refused-import output contract below is added, and a refused import writes nothing. Amended by ADR-0016 (the CLI runs on Node >= 24.11.0) and ADR-0018 (`positions add <file>` with a trade batch, its flags and codes). The edited sentences are marked "(gf-arch3)".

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
- `context` writes the pack to stdout (or to `runs/<id>/packs/<role>.md` with `--run`, ADR-0008); with `--json` the pack is returned in `data.pack` with `data.id`, `data.bytes`, `data.omitted`.

**Exit codes.** Exactly the four of §10.5:
- `0` ok (including `doctor` with nothing to report).
- `1` unexpected failure: I/O, git, book locked, internal error.
- `2` validation failure: bad flags or arguments, schema errors, refused import, `verify` failure, profile denial, refused adapter target, a required pack section over budget, `doctor` findings. The book is unchanged (NFR-10).
- `10` reserved for `signals scan` (M2). No M0 command returns it.

**Refused import (gf-arch3, owner decision 8).** `positions import` with any unmappable or invalid row exits 2 on both `--dry-run` and apply, and writes nothing (no version, no `imports/` file, no mapping, no `unknowns.yaml` entry; NFR-10 unchanged). The result lists **every** failing row, never only the first:
- `errors[]`: one error per failing row, with `line`, `field` where one applies, and a stable code. An unmapped row is `ROW_UNMAPPED`; invalid values keep their own validation codes.
- `data.unmapped[]`: one entry per unmapped row, `{line, account, identifiers {instrument?, isin?, symbol?}, currency?, reason, instrument_draft, add_command, map_command}`. `reason` is `NOT_IN_MASTER`, `AMBIGUOUS_ISIN` or `AMBIGUOUS_SYMBOL`. `instrument_draft` is the YAML entry for an `instruments set` file with the row's identifiers and currency filled in and the fields only the owner can give (`id`, `name`, `type`, `sleeve`) left as `null`, never guessed. `add_command` is the exact command to add the instrument: `capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run` (ADR-0009, then applied with the owner's approval). `map_command` is the exact import re-run binding the identifier to an instrument already in the master (`--map <isin|symbol>:<value>=<instrument-id>`, ADR-0014), for when the instrument exists under another identifier.
- `data.retry_command`: the exact `positions import … --dry-run` command to run again once the rows are resolved, built from the command's own arguments.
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
  The split with `FLAG_UNKNOWN`: a flag this command's option set does not define at all is `FLAG_UNKNOWN`, from the strict parse (for example `ledger adopt --run R`, since adopt has no `--run`, ADR-0024). A flag the command defines, or a global flag, given in a combination or on a command where it has no meaning is `FLAG_NOT_APPLICABLE`. `APPROVAL_NOT_APPLICABLE` (ADR-0012) stays as it is: it predates this rule and its hint is specific.
- **Contract modules.** `src/core/codes.ts` (the code registry) and `src/core/result.ts` (the result object, `Problem`, `succeed`, `fail`, `exitCodeFor`) sit at the root of `src/core`, as the CAP-006 plan proposes. They are the library's shared contract (library parity, below): every `src/core` module returns that result, and `src/cli` only prints it. Rules:
  - they import nothing from `src/core` except each other (`result.ts` imports `codes.ts`), so no core module can create an import cycle through them;
  - they are pure data and types, under the `src/core/**` lint tier (no clock, env, argv or cwd);
  - when the library entry `src/index.ts` first exports a command function, it also exports the result types and `CODES`.
  Not `src/core/model`: that folder is policy maths and compute (30-architecture), and the contract is not maths. Not `src/cli`: the library returns the result object without the CLI.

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

## Consequences

- Agents parse `--json`; humans read text. Both come from one result object, so they cannot disagree.
- Usage errors share exit code 2 with validation failures; scripts tell them apart by `errors[].code`.

## Rollback

Commands and flags are additive until M7. Renaming one before M7 means updating the kit's workflow files and golden files in the same change. Supersede this ADR.
