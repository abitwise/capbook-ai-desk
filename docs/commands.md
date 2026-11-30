# capdesk commands

The record of capdesk's commands, flags, output, exit codes and error codes (ADR-0007). Each command ticket adds its command section, its flags and its codes here. `test/core/codes.test.ts` fails when the `## Codes` table and the code registry `src/core/codes.ts` differ.

## Global flags

| Flag                                | Default               | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--book <dir>`                      | the working directory | The book to act on. Resolved against the working directory; no upward search, and no existence check in the CLI itself (a command that needs a book refuses with `NOT_A_BOOK`).                                                                                                                                                                                                                                                                                               |
| `--json`                            | off                   | Print exactly one JSON document on stdout, success or failure. On when the exact token `--json` appears before any `--`.                                                                                                                                                                                                                                                                                                                                                      |
| `--as-of <YYYY-MM-DD>`              | today's local date    | The as-of date, on commands that take it. Must be a real calendar date. Echoed as `as_of` in every result. On a command that does not take it: `FLAG_NOT_APPLICABLE`, `field: as-of`.                                                                                                                                                                                                                                                                                         |
| `--profile <interactive\|readonly>` | `interactive`         | The profile. `monitor` is refused in M0 (`PROFILE_INVALID`). Given more than once, every value must be valid and the most restrictive applies (`readonly` over `interactive`), the same rule ADR-0007 applies between this flag and a run's pinned profile.                                                                                                                                                                                                                   |
| `--approval <text>`                 | none                  | The owner's approval, verbatim, on a gated apply (ADR-0012). Stored in the ledger entry of the write it approves, under the entry hash, and shown nowhere. Gated commands, each checked from its own flags: `policy set`, `instruments set`, `positions import` and `positions add` when applying, `artifact submit --kind strategy\|strategy-digest\|profile`, `ledger adopt`. Only `ledger adopt` is built and gated so far; each other command's ticket registers its own. |
| `--approval-file <path>`            | none                  | The same, read from a UTF-8 file (multi-line text; agents prefer it to shell quoting). Read through the shared input-file reader (`INPUT_FILE_*`, see Input files), after the config check. Resolved against the working directory.                                                                                                                                                                                                                                           |

## Output

With `--json`, stdout holds exactly one JSON document and a newline, in canonical form (keys sorted, no whitespace; ADR-0002 rule 4):

```json
{
  "as_of": "2026-11-27",
  "command": "...",
  "data": {},
  "errors": [],
  "ok": true,
  "warnings": []
}
```

- `ok`: `false` exactly when `errors` is non-empty.
- `command`: the command's name (`version`, `help`, `run start`, ...). For an unknown command, its first word.
- `as_of`: the as-of date used, or the default when the command takes none. When `--as-of` is given, it is echoed as given, also when it is refused (`AS_OF_INVALID`, `FLAG_NOT_APPLICABLE`), so a refusal depends on argv alone (NFR-01). A value counts as given always in the `--as-of=<v>` form, and in the `--as-of <v>` form unless `v` starts with `-` and is longer than one character; given more than once, the last one counts. `--as-of` with no value is `FLAG_VALUE_INVALID` with the default `as_of`.
- `errors[]` and `warnings[]`: `{"code": "UPPER_SNAKE", "message": "...", "file"?: "...", "line"?: n, "field"?: "...", "hint"?: "..."}`. `field` names a flag without dashes. Codes are stable; messages may improve.
- A handler throw or data with no canonical JSON form (a non-integer number, for example) gives `INTERNAL_ERROR` with `data: {}`; never half a document. The stack goes to stderr after the problem line, one `  stack: <part>` line per stack line.
- A handler result that breaks this shape (an unregistered code or one of the wrong kind, an extra key, `data` that is not a plain object, another `command` or `as_of`, `ok` that does not match `errors`, a text renderer that returns no string) gives `INTERNAL_ERROR` with `data: {}`; the message names the broken rule and path, never the value.

Without `--json`, the result is plain text on stdout and every error and warning goes to stderr as `capdesk: <CODE>: <message> (file: ..., line: ..., field: ...)`, with the hint on its own line. No colour is ever written.

### Escaping

capdesk never writes a raw member of the **output escape set**: DEL and the C1 controls (U+007F to U+009F), and the invisible, bidi, line-separator and tag characters that can hide or reorder text (195 code points, ADR-0002 rule 4). The set is a fixed list of code-point ranges in `src/core/model/escape.ts`, the one source of the set; JSON, YAML and text output all import it.

- **With `--json`** (and in every hashed JSON: the ledger, manifests): each string is written as `JSON.stringify` writes it, then each member of the set becomes a lowercase `\uXXXX` escape, two surrogate escapes above U+FFFF. So U+202E is written as the 6 ASCII characters `\u202e`, and U+E0041 as `\udb40\udc41`. Keys are escaped too. `JSON.parse` returns the exact values: only the bytes change.
- **Without `--json`**, two levels, both from `src/core/model/escape.ts`:
  - **The value escape** applies to every value placed into a line of text that capdesk did not write itself: an error's or warning's `message`, `hint`, `file` and `field`, and any text a command copies from argv, an input file, the book or a directory listing. U+0000 to U+001F and U+007F to U+009F are printed as `\xNN` (two lowercase hex digits; tab, LF and CR included, as `\x09`, `\x0a` and `\x0d`). Every other member of the set is printed as `\u{...}`, in lowercase hex with at least 4 digits (`\u{202e}`, `\u{e0041}`).
  - **The document pass** applies to the whole stdout text and the whole stderr text, with the same escapes, but keeps LF and tab, which are structural there. Every stderr line starts with fixed text (`capdesk:` or two spaces and a label).
  - **Line structure.** A problem is exactly one `capdesk: <CODE>: ...` line plus at most one hint line. capdesk writes the line breaks; a value never supplies one, so text in a cell, a header or a file name cannot start a forged `capdesk:` line.
- **Text output is not reversible.** A backslash is not escaped, so text output cannot be parsed back; use `--json` for that. An exact command (`add_command`, `map_command`, `retry_command`) that holds a member of the set is shown escaped in text mode, so it is not copy-paste exact there; its JSON value stays exact.

## Usage checks

Usage checks read argv only. They run in `src/cli`, in this order, before any handler and so before any book check (ADR-0026 refusal order, step 1). Each stage runs only when the one before passed, and a failing stage reports only its own errors.

1. Command: the longest registered name matching the leading positionals, word for word. None: `COMMAND_UNKNOWN`. No positionals: `--help` (or `--version`).
2. Strict parse of the global and the command's flags: `FLAG_UNKNOWN` (a flag neither defines) or `FLAG_VALUE_INVALID` (a missing value, a value on a boolean flag). Then, together: an empty value for any string flag (`FLAG_VALUE_INVALID`), the positional count (`ARGUMENT_MISSING`, `ARGUMENT_UNEXPECTED`) and each absent required flag, in the declared order (`FLAG_MISSING`). A command may also declare its allowed counts (ADR-0007 gf-arch22): a count inside its range that is not one of them is `ARGUMENT_MISSING`, with a fixed message of the command name and numbers only, for example `positions diff takes 0 or 2 arguments, got 1`. More than the largest count is `ARGUMENT_UNEXPECTED`.
3. Globals, together, in this `errors[]` order: `--as-of` (`FLAG_NOT_APPLICABLE` or `AS_OF_INVALID`), `--profile` (`PROFILE_INVALID`), then the approval check (ADR-0026, ADR-0007 gf-arch20). The approval check gives at most one error, however many approval tokens argv holds, and never opens an `--approval-file`:
   - `APPROVAL_NOT_APPLICABLE`: `--approval` or `--approval-file` on a command that is not gated, or on a gated command's `--dry-run`. `field` is the flag of the first approval token; no `file` or `line`. Hint: `run it without the approval; on a dry run, pass the approval on the apply`. It comes before `NOT_A_BOOK`.
   - `FLAG_NOT_APPLICABLE`: two approvals on a gated apply (both flags, or either flag twice). `field` is the flag of the second approval token; no `file` or `line`. Hint: `pass the approval once`.
   - `--approval ""` stays `FLAG_VALUE_INVALID` in stage 2.

Missing flags, three codes (ADR-0007 gf-arch10):

- `FLAG_MISSING`: a flag the command requires is absent from argv; decided from argv alone.
- `FLAG_VALUE_INVALID`: the flag is present with no value or an empty value (`--date` at the end, `--date ""`, `--date=`).
- `*_REQUIRED` (`RUN_FLAG_REQUIRED`, `DISPATCH_REQUIRED`, `APPROVAL_REQUIRED`): the requirement depends on book state or the gate, so it is checked later, after the book is opened.

## Book checks

After the usage checks and before any handler, the CLI runs the book checks each command's spec asks for, in this order (ADR-0026, ADR-0020 rule 1). A failing check stops the command and reports every fault it found.

1. `NOT_A_BOOK`, for every command that opens a book (every command except `init`, `--version` and `--help`). A directory is a book when `.capdesk/ledger.jsonl` is a regular file; a missing directory is also not a book. No upward search. `doctor` checks only that `.capdesk/ledger.jsonl` exists, whatever its type, and reports a ledger that is not a regular file itself.
2. `PROFILE_DENIED`, for every command that writes the book, under `--profile readonly`.
3. For a read: the out-of-band scan (see Out-of-band edits). It never stops the read; each blocking finding becomes one `OUT_OF_BAND_PENDING` warning.
4. For a read: the config check on `.capdesk/config.yaml` (`CONFIG_INVALID`, `DISPATCH_SETTING_INVALID`, `APPROVAL_MODE_UNSUPPORTED` for an `approval_mode` other than `chat`), with no `data`. `doctor` does not stop here: it reports the config faults among its findings. The config is read without following a link at any component; a config that cannot be read gives `CONFIG_INVALID` `the config file cannot be read (<ERRNO>)`.

A write then goes through the guarded writer (ADR-0004): the lock (`BOOK_LOCKED`, exit 1; a lock left by a process that no longer runs on this host is removed with `LOCK_BROKEN`, only while the breaker holds the guard `.capdesk/lock.break`; a guard left behind gives `BOOK_LOCKED` until it is removed by hand), the out-of-band scan (see Out-of-band edits; `init` has no book to scan and `ledger adopt` has its own order), the config check, the approval check on a gated apply, the command's own checks, then the whole change set (`PATH_REFUSED`, `FILE_IMMUTABLE`). `PATH_REFUSED` covers: a path that is not a book-relative POSIX path; `.git` in any segment; the writer's own paths (`.capdesk/ledger.jsonl`, `.capdesk/lock`, `.capdesk/lock.break`, anything under `.capdesk/scratch/`); a symbolic link anywhere on the path below the book root; an existing parent that is not a directory; a target that is a directory; a path whose parent is in the same change set; and a delete of a path that does not exist. Nothing is written before every check passes. The ledger entry is built and read back before the first file is written. If the ledger read would refuse it (a string holding an unpaired surrogate, which only a caller inside the process can build), the write stops with `INTERNAL_ERROR` (exit 1) and the book is unchanged. A successful write adds exactly one ledger entry and, with `git.autocommit: true`, one commit `capdesk: <command>` with trailer `Capdesk-Ledger-Seq: <seq>`; ledgered paths are staged with `git add -f`, so an ignore rule never keeps one out. A failed commit is `GIT_FAILED` (exit 1): files and ledger stay consistent and the next successful commit includes them. When the commit succeeds but HEAD does not hold the ledgered state of every committed path (a file changed while capdesk committed it, or a hook rewrote and staged it), or git cannot read HEAD to check it, the write is also `GIT_FAILED` (exit 1), with `git could not confirm that the commit matches the ledger` and the hint `a file may have changed while capdesk committed it; run capdesk doctor`. The files, the ledger entry and the commit stay; nothing is reset or committed again, and the next write does not commit that path again. Run `capdesk doctor` to see the path.

The approval check (ADR-0012, ADR-0026 step 3 group 4) runs only on a gated apply, after the config check and before the change set is built, so a gated apply with no approval reports `APPROVAL_REQUIRED` only, even when its input would also fail validation. It gives exactly one error, in this order:

1. No approval given: `APPROVAL_REQUIRED`, with no `file`, `line` or `field`.
2. `--approval-file`: the input-file read (`INPUT_FILE_*`), then a fatal UTF-8 decode (BOM kept), then the blank test. Empty, not valid UTF-8 (hint: save the approval file as UTF-8) or only whitespace: `APPROVAL_REQUIRED` with `file` as given, no `line` or `field`.
3. `--approval` that holds an unpaired surrogate (only a caller inside the process can pass one; a Linux or macOS argv cannot) or only whitespace: `APPROVAL_REQUIRED` with `field: approval`, no `file` or `line`.

Whitespace here is the fixed set U+0009 to U+000D, U+0020 and U+FEFF; U+00A0 and U+3000 count as text. Messages never hold the instruction. An accepted instruction is stored exactly as decoded, nothing trimmed, in the write's ledger entry as `approval: {instruction, items[{kind, id}] sorted by kind then id, mode}`; entries without an approval have no `approval` key.

### Out-of-band edits

A change made to the book outside capdesk is pending until it is reverted or adopted (ADR-0011). Every command that opens the book, except `doctor`, runs the same scan as `doctor` (see `doctor`) and acts on its blocking findings:

- `CHAIN_BROKEN`, `FILE_MODIFIED`, `OWNER_EDIT` and `FILE_MISSING`;
- `FILE_UNTRACKED` under a core-managed location (the ADR-0006 layout) and anywhere under `.capdesk/`, except a regular `.capdesk/lock.break`.

Not blocking: `FILE_UNTRACKED` anywhere else (an export in the book root, for example), `UNCOMMITTED`, `INSTALL_DRIFT` and `GIT_FAILED`. A git failure never stops a command: the git checks are skipped.

**A write** (every writing command except `init` and `ledger adopt`), under the lock and before the config check and before any byte is written: any blocking finding refuses the write, exit 2. `errors[]` holds every blocking finding as `doctor` gives it (`CHAIN_BROKEN` first, then by `file` and `code`), with no cap. `warnings[]` holds the lock warnings, then exactly one `OUT_OF_BAND_PENDING` with no `file`: message `nothing was written: changes made outside capdesk are pending`, hint `run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again`. `data` is `{}`. Nothing is written and the lock is released.

**A read** (every command that opens the book and writes nothing, except `doctor`), after `NOT_A_BOOK` and before the config check: the read goes on. Each blocking finding becomes one `OUT_OF_BAND_PENDING` warning, in scan order, with no cap: message `<CODE>: <the finding's message>`, the finding's `file`, its `line` when it has one, and its hint. These warnings come before the command's own warnings, and a config refusal keeps them (with `data` `{}`). A clean book gives none.

## Exit codes

| Exit | Meaning                                                                                             |
| ---- | --------------------------------------------------------------------------------------------------- |
| `0`  | ok                                                                                                  |
| `1`  | unexpected failure: I/O, git, book locked, internal error                                           |
| `2`  | validation failure: bad flags or arguments, schema errors, refusals; the book is unchanged (NFR-10) |
| `10` | reserved for `signals scan` (M2); no M0 command returns it                                          |

## Commands

### `--version`

Prints the capdesk version. `data: {"version": "..."}`. Takes no `--as-of`. Required flags: none.

### `--help`

Prints usage, the global flags and the commands; also printed with no arguments. `data: {"commands": [{"name", "summary"}]}`, sorted by name. Takes no `--as-of`. Required flags: none.

### `doctor`

Reports every change made to the book outside the core, each with a stable code (ADR-0004). It takes no lock, writes nothing (no file, ledger entry, commit, git index or ref) and runs only the read-only git calls `rev-parse`, `cat-file` and `ls-tree`. Takes no `--as-of`, no flags of its own and no arguments; `--profile readonly` does not stop it. Before acting on a finding, run `capdesk doctor` again when no capdesk command is running: a write in progress can give findings that are gone a moment later. capdesk reads git with replacement refs off, so `git --no-replace-objects show HEAD:<path>` shows what doctor compares.

Exit `0` when there is no finding, `1` when `GIT_FAILED` is present, otherwise `2`. On a clean book the text output is `no findings (<entries> ledger entries, <paths> ledgered paths)`. Every finding is an entry of `errors[]` as `{code, message, file, line?, field?, hint}`; `warnings[]` is empty; `data` is `{"entries": <n>, "paths": <n>}`, both `null` when the chain is broken. There is no cap and no `data.errors_total`: every finding is listed. `file` holds the book-relative path and is never part of `message` or `hint`; a name that is not valid UTF-8 shows each invalid sequence as U+FFFD.

Order: `GIT_FAILED`, then `CHAIN_BROKEN`, then the config findings in the config check's own order, then every other finding by `file` and then `code`, by UTF-16 code unit; two names that show the same text are ordered by their raw bytes.

What it reads: every directory is listed and every entry inspected with `lstat`; a symbolic link is never followed or descended into. An entry whose `lstat` fails with an error other than `ENOENT` is reported at its own path with that code. The root's `.git` and `.capdesk/scratch/` are not walked. Only regular files at ledgered paths, at paths listed in `.capdesk/install.json` and the core files are opened, without following a link or blocking on a FIFO. A broken chain gives exactly one `CHAIN_BROKEN` and nothing derived from the ledger; the config, `INSTALL_DRIFT` and `GIT_FAILED` findings are still listed.

Messages and hints, by code (each is fixed text; `<ERRNO>` is the system error code):

- `CHAIN_BROKEN` (`file: .capdesk/ledger.jsonl`), hint `restore .capdesk/ledger.jsonl from git, then run capdesk doctor again`:
  - `the ledger chain is broken at this line`, with `line` the first failing line (a cut tail gives the lines on disk plus 1);
  - `the ledger is more than 67108864 bytes shorter than the ledger in git HEAD`, with no `line`: the ledger on disk is otherwise intact, but the ledger committed in git HEAD is longer by more than 64 MiB (ADR-0004 rule f). A shorter cut is reported at its first missing line;
  - `the ledger is not a regular file in a real .capdesk directory`, with no `line`;
  - `the ledger cannot be read (<ERRNO>)`, with no `line`.
- `FILE_MODIFIED`, hint `restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt` at `.capdesk/config.yaml` (`ledger adopt` refuses a config that is not valid; doctor lists that fault beside this finding), `make it a readable regular file and run capdesk doctor again, or restore it from git, which discards any unrecorded edit` at `strategy.md` (once it is readable, doctor gives `OWNER_EDIT` and `ledger adopt` takes the edit), and `restore it from git; ledger adopt cannot record a change to this file` at every other path: `the file differs from its ledger entry`; `the ledgered path is not a regular file` (a symbolic link, FIFO, socket, device or directory, never opened); `the ledgered file cannot be read (<ERRNO>)`.
- `OWNER_EDIT` (`strategy.md`, a regular file only), hint `record the edit with capdesk ledger adopt`: `strategy.md was edited outside the core`.
- `FILE_MISSING`, hint `restore it from git; ledger adopt cannot record a deletion`: `a ledgered file is missing`; `the ledgered file cannot be reached (<ERRNO>)`. A ledgered path below a symbolic link, a file or a directory that cannot be listed is missing; the entry in the way is reported at its own path. Below an entry that cannot be listed or inspected, the message names that entry's code.
- `FILE_UNTRACKED`: `the entry is not in the ledger`; `the entry is not in the ledger; its name is not valid UTF-8`; `the directory cannot be listed (<ERRNO>)`; `the entry cannot be inspected (<ERRNO>)`. A directory is never a finding otherwise; a `.git` in any letter case below the root is one finding and is not descended into. Its five hints, chosen by path (the entry is never opened):
  - at `strategy.md`, whatever its type (`ledger adopt` can record a new one): `the core manages this location: record it with capdesk ledger adopt, or move it out of the book`;
  - anywhere else under a core-managed location (the ADR-0006 layout): `the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again`;
  - at `.capdesk/lock.break`: `if no capdesk process is running, remove .capdesk/lock.break and run the command again`;
  - at `.capdesk/lock` when it is not a regular file (a regular lock, live or stale, is ignored): `.capdesk/lock is not a regular file: if no capdesk process is running, remove it`;
  - anywhere else: `the core never reads this path: move it out of the book, or leave it`.
- `UNCOMMITTED` (only under `git.autocommit: true`, or when its value is not a boolean; never for the ledger), hint `the next write that commits includes it, or commit it with git`: `the ledgered state of this path is not in git HEAD`. With no HEAD commit, every ledgered path is listed.
- `INSTALL_DRIFT`, hint `restore the file from git, or generate the harness adapter again`. Naming `.capdesk/install.json`: `the install file is larger than 65536 bytes` (nothing of it is read as a list); `the install file is not a regular file`; `the install file cannot be read (<ERRNO>)`; `the install file is not a valid install list`; `the install file lists a path the core refuses` (that path is never read). Naming a listed path: `the installed file differs from the install list`; `the installed file is missing`; `the installed file is not a regular file`; `the installed file cannot be read (<ERRNO>)`. An unchanged listed path is ignored; a changed one is also `FILE_UNTRACKED`.
- `GIT_FAILED` (no `file`), hint `check that git is installed and that .git is a git repository; the git checks were skipped`: `git could not read the book's repository`, when git cannot read the repository or HEAD names an object that is not a commit. No git output is shown, both git checks are skipped and every other finding is listed.
- The config findings (`CONFIG_INVALID`, `DISPATCH_SETTING_INVALID`, `APPROVAL_MODE_UNSUPPORTED`) as the config check gives them (see Book checks).

### `init [--dispatch auto|role-load]`

Creates a book in `--book` (default: the working directory): an empty directory, one holding only an empty git repository, or a path that does not exist yet (it is created). Writes `.capdesk/config.yaml` (schema 1, every key explicit, `dispatch` from the flag, default `auto`), `.capdesk/state.yaml` (`policy: null`, `positions: null`), `.gitignore` (`.capdesk/scratch/`, `.capdesk/lock`), `.gitattributes` (`* -text`), `instruments.yaml` and `unknowns.yaml` (both `[]`), the genesis ledger entry (`seq` 1, `prev` 64 zeros) and one git commit; it creates the empty directories `policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/` and `.capdesk/scratch/`. `data: {"book": "<abs dir>", "dispatch": "auto|role-load"}`. Takes no `--as-of`. Required flags: none.

Refusals, in this order, each exit 2 with nothing written: `PROFILE_DENIED` (`--profile readonly`), `DISPATCH_SETTING_INVALID` (`field: dispatch`; `spawn` included), `BOOK_EXISTS` (the directory holds `.capdesk/`), `INIT_TARGET_NOT_EMPTY` (any entry other than `.git`; the message names the directory and gives the count, `data.entries[]` holds the names sorted by code unit; without `--json` the names are printed on stderr after the error and its hint, one `  entry: <name>` line each). A target that is not a directory is `INIT_TARGET_NOT_EMPTY` with an empty `data.entries`. A `.git` that is a repository with history (any ref, or a HEAD that resolves) is also `INIT_TARGET_NOT_EMPTY`; the message then says the git repository already has commits. A `.git` that is not a repository (an empty directory) is made one; when git cannot do that, init exits 1 with `GIT_FAILED` and creates no `.capdesk/`.

### `ledger adopt <path>...`

Records allowed edits made outside capdesk as one ledger entry, so they are no longer pending (ADR-0011, ADR-0026). A gated write: it needs the owner's approval (`--approval` or `--approval-file`). Takes no `--as-of` (`FLAG_NOT_APPLICABLE`) and no flags of its own (`--run`, for example, is `FLAG_UNKNOWN`). It takes 1 or more book-relative paths; none is `ARGUMENT_MISSING`. A path given twice counts once.

The checks, in this order (ADR-0026); each refusal is exit 2 with the book unchanged, except `BOOK_LOCKED` (exit 1):

1. The usage checks, `NOT_A_BOOK`, `PROFILE_DENIED` (`--profile readonly`) and `BOOK_LOCKED`.
2. The out-of-band scan, where only a broken chain refuses: exactly one `CHAIN_BROKEN`, with no `OUT_OF_BAND_PENDING` warning. Every other finding is what adopt works on.
3. The config check (as for every write). An invalid config, edited or not, is never adopted: correct the edit to a valid value or restore it from git first.
4. The approval check (`APPROVAL_REQUIRED`).
5. The path check, below.

The path check takes the paths sorted by UTF-16 code unit and gives each the first row that applies. Every refused path is listed together, each with `file` set to the path and no `line` or `field`; one refusal means nothing is adopted. Only `UNCOMMITTED` and `INSTALL_DRIFT` do not count as pending here.

| When                                                                                                                                                                               | Code               | Message                                                              | Hint                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| no pending finding at the path                                                                                                                                                     | `NOTHING_TO_ADOPT` | `there is no pending change at this path to adopt`                   | `run capdesk doctor to list the pending changes`                                                          |
| a deletion (`FILE_MISSING`), any path                                                                                                                                              | `NOT_ADOPTABLE`    | `a deletion cannot be adopted`                                       | `restore the file from git, then run the command again`                                                   |
| under `policy/` or `positions/`                                                                                                                                                    | `NOT_ADOPTABLE`    | `a stored version cannot be adopted`                                 | `restore it from git, or remove it if it is new; a new version comes only from its capdesk command`       |
| under `imports/`, other than `imports/mappings/<name>.yaml`                                                                                                                        | `NOT_ADOPTABLE`    | `an imported file cannot be adopted`                                 | `restore it from git, or remove it if it is new; imports come only from capdesk positions import`         |
| `policy.yaml`                                                                                                                                                                      | `NOT_ADOPTABLE`    | `policy.yaml cannot be adopted`                                      | `restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set` |
| `instruments.yaml`                                                                                                                                                                 | `NOT_ADOPTABLE`    | `instruments.yaml cannot be adopted`                                 | `restore it from git; change the master with capdesk instruments set`                                     |
| `unknowns.yaml`, or under `.capdesk/` other than the config; also the config with a finding other than `FILE_MODIFIED`                                                             | `NOT_ADOPTABLE`    | `this file is maintained by the core and cannot be adopted`          | `restore it from git, or remove it if it is new and no capdesk process is running`                        |
| under `reports/` or `runs/`                                                                                                                                                        | `NOT_ADOPTABLE`    | `a report or run record cannot be adopted`                           | `restore it from git, or remove it if it is new; reports and run records come only from capdesk commands` |
| any other path                                                                                                                                                                     | `NOT_ADOPTABLE`    | `this path cannot be adopted`                                        | `restore it from git, or move it out of the book`                                                         |
| `prices/<YYYY-MM-DD>.yaml` or `imports/mappings/<name>.yaml`                                                                                                                       | `NOT_ADOPTABLE`    | `adopting prices and mapping files is not supported in this version` | `restore it from git, or move it out of the book, then run the command again`                             |
| `strategy.md` with `FILE_MODIFIED`, or a modified or new (untracked) one that cannot be read as a regular file (the system error code, when there is one, follows as ` (<ERRNO>)`) | `NOT_ADOPTABLE`    | `strategy.md is not a regular file that can be read`                 | `restore it from git, or move it out of the book if it is new, then run the command again`                |
| `strategy.md`, modified or new (untracked), larger than 1048576 bytes                                                                                                              | `NOT_ADOPTABLE`    | `strategy.md is larger than 1048576 bytes`                           | `the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git`                                  |
| `strategy.md`, modified or new (untracked), that is not valid UTF-8 (a BOM is valid)                                                                                               | `NOT_ADOPTABLE`    | `strategy.md is not valid UTF-8`                                     | `save it as UTF-8, or restore it from git, then run the command again`                                    |

Accepted: `strategy.md` with `OWNER_EDIT` or `FILE_UNTRACKED` (modified or new), after the same rule 6 checks (one no-follow read of at most 1048576 bytes, then a strict UTF-8 decode; the rows above), and `.capdesk/config.yaml` with `FILE_MODIFIED` that passed the config check. Each is recorded with the bytes that were checked (for the config, the bytes the config check read). On success the command writes one ledger entry (command `ledger adopt`, `run: null`) and, with `git.autocommit: true`, one commit. The approval holds one item `{"kind": "adopt", "id": "<path>@sha256:<64 hex>"}` per adopted path. `data` is `{"seq": <entry seq>, "adopted": ["<path>", ...]}`. Text mode prints `adopted <n> path in ledger entry <seq>` (`paths` when `<n>` is not 1), then one `  path: <path>` line per adopted path, the path through the value escape.

### `positions diff [<a> <b>]`

Shows what changed between two position versions (ADR-0007 gf-arch22, ADR-0026 gf-arch22 and gf-arch25, ADR-0006 gf-arch22 item 3). A read: it takes no lock and writes nothing, `--profile readonly` is allowed, it takes no `--as-of` (`FLAG_NOT_APPLICABLE`) and it is not gated (`APPROVAL_NOT_APPLICABLE`). Required flags: none.

It takes 0 or 2 arguments; 1 is `ARGUMENT_MISSING` (`positions diff takes 0 or 2 arguments, got 1`) and 3 or more are `ARGUMENT_UNEXPECTED`, both from argv, before `NOT_A_BOOK`. Then the book checks run (`NOT_A_BOOK`, then the out-of-band scan, whose findings become `OUT_OF_BAND_PENDING` warnings, then the config; see Book checks), and then the form's own checks below.

- **No argument:** the head against its `parent`. The checks, in order: `.capdesk/state.yaml` (`FILE_MISSING` or `FILE_MODIFIED`, `file: .capdesk/state.yaml`), `POSITIONS_HEAD_NONE` when `positions: null` (hint: load positions with `capdesk positions import`), the read of the head (`field: positions`), then the read of its `parent` (`field: parent`). A stored version that is not intact or does not parse is `FILE_MODIFIED` naming its path; a key whose version has no intact file is `FILE_MISSING` with the key in `field` and its id in `data.missing.<field>`. A head with `parent: null` diffs from an empty base: `data.from` is `null` and every row and account is in `added`.
- **Two arguments:** `<a>` is the base (`data.from`), `<b>` the other version (`data.to`). A reference is `sha256:<64 hex>` or its first 16 hex, lower case only; only `positions/` is searched, and the reference never becomes a path. The checks: the reference check for `<a>` then `<b>` (`REF_MALFORMED` for any other form; `REF_NOT_FOUND` when no `positions/<NNNN>-<id16>.yaml` carries its id16), then the read check for `<a>` then `<b>` (`FILE_MODIFIED` for each candidate that is not intact, a file reported once; then, only when every candidate is intact, `REF_NOT_FOUND` when no intact candidate has the full id, or `REF_AMBIGUOUS` when an id16 matches two or more distinct full ids, hint `give the full id`). The same bytes under two names are one version. Each `REF_*` error has `field` `a` or `b` and no `file` or `line`; its message and hint are fixed text. The two-argument form never reads the head.

On a two-argument refusal, `data.refs` holds `{"a": "<a>", "b": "<b>"}` as given, and on `REF_AMBIGUOUS` `data.candidates.<field>` holds the full ids, sorted by code unit. Every read check is capped at 200 problems plus one count problem (`file: positions`). When the command lists `positions/` and it exists but cannot be listed, the result is one `FILE_MODIFIED` (`file: positions`, `the directory cannot be listed (<ERRNO>)`), before any `REF_NOT_FOUND` or `REF_AMBIGUOUS` check. `REF_MALFORMED` and the no-argument `POSITIONS_HEAD_NONE` (`positions: null`) need no listing, so they come first.

`data` on success is the diff: `{"from": {"id", "parent", "as_of"} | null, "to": {"id", "parent", "as_of"}, "positions", "cash", "accounts"}`, each of the last three `{"added": [], "removed": [], "changed": []}`. Rows are keyed by (account, instrument), (account, currency) and account, compared field by field as the stored strings, and sorted by their key fields in code-unit order. An added or removed entry is the stored row; a changed entry holds its key fields plus the `from` and `to` rows. No delta is computed.

Text mode prints one line per change, in `data` order (positions, cash, accounts; added, removed, changed). Each line starts with fixed text, `positions added: `, `cash changed: `, `accounts removed: ` and so on, followed by `<field>: <value>` pairs; on a changed line a field that changed shows `<from> -> <to>`. Every book value goes through the value escape. An empty diff is the one line `no changes`.

## Recovery

- **After a crash** (a capdesk process killed during a write): run `capdesk doctor`. A crash between the file renames and the ledger append leaves files that `doctor` reports. Revert them with git (or delete a new untracked file), then run the command again. Every M0 command is safe to repeat. Do not adopt what a crash left behind.
- **After `CHAIN_BROKEN`:** restore `.capdesk/ledger.jsonl` from git, run `capdesk doctor` again, then revert or adopt (`capdesk ledger adopt <path>`) what it still reports.
- **After `OUT_OF_BAND_PENDING`:** run `capdesk doctor` to list the pending changes, then revert each one with git, or adopt it with `capdesk ledger adopt <path>` when the `ledger adopt` path check accepts it, and run the command again.

## Codes

One row per registered code, in code-unit order. Exit `none` is a warning.

| Code                        | Kind    | Exit | Commands                                                                                                                                                                         | Source                                    |
| --------------------------- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `APPROVAL_MODE_UNSUPPORTED` | error   | 2    | `ledger adopt`, commands that read the config                                                                                                                                    | ADR-0012, ADR-0020                        |
| `APPROVAL_NOT_APPLICABLE`   | error   | 2    | every command that is not gated, and a gated command's `--dry-run`                                                                                                               | ADR-0012, ADR-0026 (gf-arch20)            |
| `APPROVAL_REQUIRED`         | error   | 2    | gated writes: `policy set`, `instruments set`, `positions import` and `positions add` when applying, `artifact submit --kind strategy\|strategy-digest\|profile`, `ledger adopt` | ADR-0012 (gf-arch20), ADR-0026            |
| `ARGUMENT_MISSING`          | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `ARGUMENT_UNEXPECTED`       | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `ARTIFACT_DUPLICATE`        | error   | 2    | `artifact submit`                                                                                                                                                                | ADR-0026, ADR-0023                        |
| `AS_OF_BEFORE_HEAD`         | error   | 2    | `positions import`, `positions add`                                                                                                                                              | ADR-0014                                  |
| `AS_OF_INVALID`             | error   | 2    | commands that take `--as-of`                                                                                                                                                     | ADR-0007 (gf-arch8)                       |
| `BOOK_EXISTS`               | error   | 2    | `init`                                                                                                                                                                           | ADR-0026                                  |
| `BOOK_LOCKED`               | error   | 1    | every writing command                                                                                                                                                            | ADR-0004 step 2                           |
| `CHAIN_BROKEN`              | error   | 2    | `doctor`                                                                                                                                                                         | ADR-0004 (gf-arch24 item 7)               |
| `COMMAND_UNKNOWN`           | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `CONFIG_INVALID`            | error   | 2    | commands that read `.capdesk/config.yaml`                                                                                                                                        | ADR-0020                                  |
| `CURRENCY_MISMATCH`         | error   | 2    | `positions import`, `prices set`                                                                                                                                                 | ADR-0026, ADR-0018                        |
| `DISPATCH_FORCED`           | warning | none | `run start`                                                                                                                                                                      | ADR-0020                                  |
| `DISPATCH_REQUIRED`         | error   | 2    | `run start`                                                                                                                                                                      | ADR-0020                                  |
| `DISPATCH_SETTING_INVALID`  | error   | 2    | `init`, `ledger adopt`, commands that read the config                                                                                                                            | ADR-0020                                  |
| `FILE_IMMUTABLE`            | error   | 2    | every writing command                                                                                                                                                            | ADR-0004 step 3 (name proposed, CAP-007)  |
| `FILE_MISSING`              | error   | 2    | `doctor`; every command that reads a head or a stored version                                                                                                                    | ADR-0026 (gf-arch22), ADR-0006            |
| `FILE_MODIFIED`             | error   | 2    | `doctor`; every command that reads a head or a stored version                                                                                                                    | ADR-0026 (gf-arch22), ADR-0004            |
| `FILE_UNTRACKED`            | error   | 2    | `doctor`                                                                                                                                                                         | ADR-0004 (gf-arch24 item 7)               |
| `FLAG_MISSING`              | error   | 2    | every command that declares required flags                                                                                                                                       | ADR-0007 (gf-arch10)                      |
| `FLAG_NOT_APPLICABLE`       | error   | 2    | every command (`--as-of` where not taken); `policy set`, `artifact submit`                                                                                                       | ADR-0021, ADR-0007 (gf-arch8)             |
| `FLAG_UNKNOWN`              | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `FLAG_VALUE_INVALID`        | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8, gf-arch10)            |
| `GIT_FAILED`                | error   | 1    | every writing command, when `git.autocommit` is true; `doctor`                                                                                                                   | ADR-0004 step 5 (name proposed, CAP-007)  |
| `INIT_TARGET_NOT_EMPTY`     | error   | 2    | `init`                                                                                                                                                                           | ADR-0026                                  |
| `INPUT_FILE_NOT_REGULAR`    | error   | 2    | commands that read a caller-named input file                                                                                                                                     | ADR-0026 (gf-arch15)                      |
| `INPUT_FILE_TOO_LARGE`      | error   | 2    | commands that read a caller-named input file                                                                                                                                     | ADR-0026 (gf-arch15)                      |
| `INPUT_FILE_UNREADABLE`     | error   | 2    | commands that read a caller-named input file                                                                                                                                     | ADR-0026 (gf-arch15)                      |
| `INSTALL_DRIFT`             | error   | 2    | `doctor`                                                                                                                                                                         | ADR-0004 (gf-arch24 item 7), ADR-0005     |
| `INTERNAL_ERROR`            | error   | 1    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `LOCK_BROKEN`               | warning | none | every writing command                                                                                                                                                            | ADR-0004 step 2 (name proposed, CAP-007)  |
| `NOTHING_TO_ADOPT`          | error   | 2    | `ledger adopt`                                                                                                                                                                   | ADR-0026                                  |
| `NOT_ADOPTABLE`             | error   | 2    | `ledger adopt`                                                                                                                                                                   | ADR-0011 (gf-arch52)                      |
| `NOT_A_BOOK`                | error   | 2    | every command except `init`, `--version`, `--help`                                                                                                                               | ADR-0026                                  |
| `NO_CHANGE`                 | warning | none | `policy set`, `instruments set`, `positions import`                                                                                                                              | ADR-0026 (gf-arch22), ADR-0014            |
| `OUT_OF_BAND_PENDING`       | warning | none | every writing command except `init` and `ledger adopt`; every command that reads the book                                                                                        | ADR-0011 (gf-arch52)                      |
| `OWNER_EDIT`                | error   | 2    | `doctor`                                                                                                                                                                         | ADR-0004 (gf-arch24 item 7)               |
| `PACK_UNDEFINED`            | error   | 2    | `context`                                                                                                                                                                        | ADR-0026                                  |
| `PATH_REFUSED`              | error   | 2    | every writing command                                                                                                                                                            | NFR-14, ADR-0004 (name proposed, CAP-007) |
| `POLICY_HEAD_NONE`          | error   | 2    | `compute`, `render`, `context`                                                                                                                                                   | ADR-0026                                  |
| `POSITIONS_HEAD_NONE`       | error   | 2    | `compute`, `render`, `context`, `positions diff`                                                                                                                                 | ADR-0026                                  |
| `PROFILE_DENIED`            | error   | 2    | every writing command                                                                                                                                                            | ADR-0004 step 1                           |
| `PROFILE_INVALID`           | error   | 2    | every command                                                                                                                                                                    | ADR-0007 (gf-arch8)                       |
| `PROPOSAL_NOT_IN_RUN`       | error   | 2    | `context`                                                                                                                                                                        | ADR-0026, ADR-0025                        |
| `REF_AMBIGUOUS`             | error   | 2    | `positions diff`; `render changes --since` later                                                                                                                                 | ADR-0026 (gf-arch22 item 3)               |
| `REF_KIND_UNKNOWN`          | error   | 2    | `verify`                                                                                                                                                                         | ADR-0022                                  |
| `REF_MALFORMED`             | error   | 2    | `verify`, `positions diff`                                                                                                                                                       | ADR-0022                                  |
| `REF_NOT_FOUND`             | error   | 2    | `verify`, `positions diff`                                                                                                                                                       | ADR-0022                                  |
| `ROW_ACCOUNT_MISMATCH`      | error   | 2    | `positions import`                                                                                                                                                               | ADR-0026                                  |
| `ROW_DUPLICATE`             | error   | 2    | `positions import`                                                                                                                                                               | ADR-0026                                  |
| `RUN_FLAG_REQUIRED`         | error   | 2    | gated writes without `--run` while a run is open                                                                                                                                 | ADR-0021                                  |
| `SUPERSEDES_REQUIRED`       | error   | 2    | `artifact submit`                                                                                                                                                                | ADR-0026, ADR-0023                        |
| `UNCOMMITTED`               | error   | 2    | `doctor`                                                                                                                                                                         | ADR-0004 (gf-arch24 item 7)               |
| `VERDICT_REQUIRED`          | error   | 2    | gated writes with `--run`                                                                                                                                                        | ADR-0021                                  |
| `VERDICT_SUBJECT_INVALID`   | error   | 2    | `artifact submit` (compliance verdict)                                                                                                                                           | ADR-0021                                  |
| `VERSION_TOO_LARGE`         | error   | 2    | every command that writes a stored version (`positions import`, `positions add`, `policy set`; apply and dry run)                                                                | ADR-0026 (gf-arch39), ADR-0006            |

### Input files

Each of these is exit 2, carries `file` as the caller gave it and no `line` or `field`. The limit is 1048576 bytes; stdin is not supported (ADR-0026, gf-arch15).

- `INPUT_FILE_UNREADABLE`: check the path and its permissions
- `INPUT_FILE_NOT_REGULAR`: pass a regular file
- `INPUT_FILE_TOO_LARGE`: the limit is 1048576 bytes (1 MiB); split the file, for example one import per account

### Version write cap

A version larger than 16777216 bytes is refused with exit 2, exactly one error with no `file`, `line`, `field` or `data`, and nothing written; a version of exactly 16777216 bytes is accepted (ADR-0006 "The write cap").

A version of at most 16777216 bytes whose parse work is over the read limit (ADR-0001 "YAML parse work (P4)") is refused the same way, with the message `the new version would need more parse work than the read limit allows`. A version over both limits gets the byte message (ADR-0006 "The write cap").

- `VERSION_TOO_LARGE`: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)
