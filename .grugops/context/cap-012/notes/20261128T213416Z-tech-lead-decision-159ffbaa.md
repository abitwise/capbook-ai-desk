---
id: 20261128T213416Z-tech-lead-decision-159ffbaa
kind: decision
by: tech-lead
at: 2026-11-28T21:34:16.848Z
verified_by: 
confidence: medium
refs:
  - CAP-012
  - ADR-0012
  - ADR-0026
  - ADR-0007
  - ADR-0004
  - ADR-0020
  - ADR-0025
  - ADR-0002
  - CAP-007
  - CAP-010
  - CAP-011
  - CAP-017
  - CAP-020
  - CAP-033
  - NFR-10
  - NFR-14
  - memory-bank/plans/tickets/CAP-012.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0012-owner-approval-records.md
  - 20261128T174529Z-ba-pm-decision-7f7a7250
supersedes: 
seal: sha256:f91803bce10591164e1edcce4e2dc897110c9d53f341b9633c22f1f9925ed54a
---

Tech Lead, cap-012-tl1. Workflow 04 step 2 plan for CAP-012 "Owner approval records on gated writes" (size M, raised from S in gf-plan9, note 20261128T174529Z-ba-pm-decision-7f7a7250).

Level: senior. Adapter: grugops-software-engineer-senior. Sum 11. Size M stays (not XL; the file plan fits one PR, so no SPLIT_REQUIRED). Split: RECOMMENDED, not required (section "Split" below).

Sources read: the ticket; ADR-0012; ADR-0026 sections "One failing check stops the command", "Reading an input file" and Consequences (gf-arch13, gf-arch15); ADR-0007 lines on FLAG_NOT_APPLICABLE and APPROVAL_NOT_APPLICABLE; gf-arch15 ruling 3 (note in context gf-arch15); CAP-007 ticket; the Dependencies lines of CAP-009, CAP-010, CAP-011, CAP-017, CAP-020, CAP-033, CAP-051, CAP-055, CAP-056; main at 7b2a5d2 (src/core/codes.ts, src/core/result.ts, src/cli/main.ts, src/cli/commands.ts, eslint.config.js, test/core/codes.test.ts, docs/commands.md). Context cap-012 was empty before this note.

## Facts on main (7b2a5d2)
- No src/core/book directory exists. CAP-012's reader would be the first file there. eslint.config.js lets src/core/book import node:fs (only model/context/artifacts ban it).
- src/core/codes.ts holds 33 codes. APPROVAL_REQUIRED, APPROVAL_NOT_APPLICABLE, APPROVAL_MODE_UNSUPPORTED and the three INPUT_FILE_* codes are not registered. PROFILE_DENIED and BOOK_LOCKED (CAP-007) are not registered either.
- test/core/codes.test.ts asserts "holds exactly the 33 seeded codes" (SEED list, toHaveLength(33)). Any new code breaks it, so the test must be edited. checkpoints.test_integrity is `block`.
- src/cli/main.ts GLOBAL_OPTIONS = book, json, as-of, profile. Globals are filtered out of spec.flags. run() takes an injectable Registry, so a test-only command is easy.
- CAP-006 usage stage 2 already refuses an empty value for any string flag (FLAG_VALUE_INVALID). So `--approval ""` is refused once --approval is a string flag.

## Dependencies on unmerged work
- CAP-007 (Ready for Dev, L, its Tech Lead plan is running as cap-007-tl1): HARD, for the approval part. Needed: the guarded writer, the ledger entry format and hash (criterion 2), config schema 1 loading (criterion 4 hooks APPROVAL_MODE_UNSUPPORTED into it), the step 3 entry point after the config check (criterion 6), NOT_A_BOOK, and the write test command. The approval part cannot start before CAP-007 merges to main.
- The shared reader part has NO unmerged dependency. It needs only CAP-006 (registry, docs, codes test) and the CAP-001 lint tiers, both on main.
- CAP-055: not a dependency. It changes canonical JSON escaping. Keep the approval text in hash fixtures ASCII-only, so neither branch has to regenerate them.
- CAP-056: not a dependency. Rebase note: its src-layout test must allow src/core/book.
- Merge-conflict hotspot: CAP-007, CAP-012 (and the reader, if split) all edit src/core/codes.ts, test/core/codes.test.ts and docs/commands.md `## Codes`. Each change is an additive row. Whichever branch lands second keeps the union, and the exact-list test must name every code.
- Groups 2 and 3 of step 3 (RUN_FLAG_REQUIRED, HEAD_MOVED) and DISPATCH_REQUIRED do not exist yet. The approval check goes right after the config check and before change-set building. Later tickets insert their checks before it.

## Scope reach
Callers and exports touched: src/cli/main.ts (GLOBAL_OPTIONS, the flags filter, path resolution of --approval-file), src/cli/commands.ts (CommandArgs gains the approval input; CommandSpec gains a gated marker; the help GLOBAL_FLAGS text), CAP-007's src/core/book writer, ledger and config modules, src/core/codes.ts, docs/commands.md (Global flags, Codes), test/core/codes.test.ts. No existing test asserts the exact help text (test/cli/main.test.ts matches only /^Usage: capdesk/), so the new global flags change no assertion. There are 0 callers of the reader today; CAP-010, CAP-011, CAP-017, CAP-020 and CAP-033 will call it.

## Dev tasks (in order; reader first, so it can be lifted out whole if the split is taken)

T1. Register the three INPUT_FILE_* codes. Files: src/core/codes.ts, docs/commands.md (`## Codes` rows, code-unit order, with the ADR-0026 hints), test/core/codes.test.ts.
- Change: three `usage` (exit 2) entries under an "ADR-0026 gf-arch15" comment. In the test, extend the expected list additively (for example SEED plus an ADDED list). Never delete or loosen an assertion. State the edit in the PR as a test-integrity item.
- G/W/T: Given the registry and docs, when codes.test.ts runs, then INPUT_FILE_UNREADABLE, INPUT_FILE_NOT_REGULAR and INPUT_FILE_TOO_LARGE are each `error`, exit 2, documented, in code-unit order, and the table equals the registry (criterion 8, second part).

T2. Shared input-file reader. Files: src/core/book/input-file.ts (new), test/core/book/input-file.test.ts (new).
- Change: one exported function, for example `readInputFile(absolutePath, given)`. It returns the bytes, or one Problem with `file: given` and no line or field. It is synchronous node:fs, following the ADR-0026 five steps: statSync (follows symlinks); refuse a non-regular file before opening; openSync with O_RDONLY|O_NONBLOCK; fstatSync and refuse a non-regular file; read in a loop into a buffer of CAP+1 bytes until EOF or CAP+1; closeSync in `finally`; return only those bytes. CAP = 1048576 is one exported constant. Any stat, open, read or fstat error gives INPUT_FILE_UNREADABLE. Its message is fixed ASCII plus the Node error code (ENOENT, ENOTDIR, EACCES, ELOOP, ...); the hint is "check the path and its permissions". The message never holds the path or file bytes (caller text belongs in `file`, ADR-0007 gf-arch15). INPUT_FILE_TOO_LARGE's hint names 1048576 bytes (1 MiB).
- G/W/T (criterion 8 plus edges), each file made at runtime in a mkdtemp folder; no committed 1 MiB fixtures:
  - Given a FIFO made with mkfifo, when read, then INPUT_FILE_NOT_REGULAR within the default timeout, and process.memoryUsage().rss < 200 MB after the call.
  - Given /dev/zero, then INPUT_FILE_NOT_REGULAR, the same time and RSS bounds.
  - Given exactly 1048576 bytes, then exactly those bytes are returned.
  - Given 1048577 bytes, then INPUT_FILE_TOO_LARGE, and the hint contains "1048576".
  - Given a symlink to a regular file, then the target's bytes are returned.
  - Given a folder, then INPUT_FILE_NOT_REGULAR. Given a missing path, then INPUT_FILE_UNREADABLE with "ENOENT" in the message. Given a path through a regular file (a/b where a is a file), then "ENOTDIR". Given a symlink loop, then "ELOOP". Given a chmod 000 file, then "EACCES"; skip this one when uid is 0.
  - Every error has file equal to the `given` argument and no line or field. No message contains the path.
- Review items (not testable portably): the descriptor is closed on every path; the O_NONBLOCK and fstat branch (a FIFO swapped in after stat). A test that counts open descriptors is UNKNOWN - verify across Linux and macOS (ticket test notes), so it is a review item.

T3. Register the approval codes. Files: src/core/codes.ts, docs/commands.md, test/core/codes.test.ts.
- Change: APPROVAL_REQUIRED, APPROVAL_NOT_APPLICABLE, APPROVAL_MODE_UNSUPPORTED, each exit 2, with ADR-0012 hints. Extend the expected list the same way as T1.
- G/W/T: Given the registry, when codes.test.ts runs, then all three are documented with exit 2.

T4. approval_mode accepts only `chat`. File: CAP-007's config module in src/core/book (the schema 1 loader), plus its test.
- Change: a valid schema 1 config whose approval_mode is anything but `chat` gives APPROVAL_MODE_UNSUPPORTED (the field's own code, ADR-0026 gf-arch10), with file .capdesk/config.yaml and field approval_mode. It is not CONFIG_INVALID.
- G/W/T: criterion 4. Given approval_mode: terminal, when any book command (read or write test command) runs, then exit 2, one error APPROVAL_MODE_UNSUPPORTED, field approval_mode, book byte-identical.

T5. CLI flags and APPROVAL_NOT_APPLICABLE. Files: src/cli/main.ts, src/cli/commands.ts, docs/commands.md (Global flags), test/cli/approval.test.ts (new).
- Change: --approval <text> and --approval-file <path> become global string options, so every command accepts them and an ungated command gives APPROVAL_NOT_APPLICABLE rather than FLAG_UNKNOWN. The CLI resolves --approval-file against io.cwd and passes `{ file: given, path: absolute }` or `{ text }` to the handler in CommandArgs. CommandSpec gets a gated marker; the command registry is the registry of gated commands, and each later ticket sets the marker on its spec. APPROVAL_NOT_APPLICABLE fires when an approval flag is given and the command is not gated, or when --dry-run is true. Nothing is written.
- G/W/T: criterion 3. Given --approval on a non-gated test command, and given --approval on the gated test command with --dry-run, then each exits 2 with exactly APPROVAL_NOT_APPLICABLE and the book is byte-identical.

T6. Approval check (step 3, group 4) and the record. Files: src/core/book/approval.ts (new), CAP-007's writer in src/core/book (the call site), test/core/book/approval.test.ts (new), test/cli/approval.test.ts.
- Change:
  - After the config check and before the change set is built (group 4), a gated apply needs an approval.
  - When the input is a file, the first act of the check is readInputFile. A fault there is the only error of the command.
  - Without an approval, the result is APPROVAL_REQUIRED.
  - With one, the check builds `{instruction, items, mode}`: instruction is the text verbatim, with no trimming or newline normalisation; items are sorted by kind then id (byCodeUnit); mode comes from the config. The writer puts it into the same ledger entry as the write.
  - The item kinds (policy, instruments, positions, artifact, adopt, mapping) are a data list in approval.ts, not a switch.
- G/W/T:
  - Criterion 1. Given the gated test command without an approval, then exit 2, APPROVAL_REQUIRED, book byte-identical.
  - Criterion 2. Given --approval "yes, set that policy", when it succeeds, then the new ledger entry's approval.instruction is that string, its items are the ones the test command names, sorted, and its mode is chat.
  - Criterion 6. Given input that fails the test command's own validation, without an approval, then errors[] is exactly [APPROVAL_REQUIRED]. With an approval, then the validation error appears and APPROVAL_REQUIRED does not.
  - Criterion 7. Given --approval-file on a 1048577-byte file, a missing path, and a folder, each with --json, then each exits 2 with exactly one error (INPUT_FILE_TOO_LARGE with a hint naming 1048576; INPUT_FILE_UNREADABLE with ENOENT; INPUT_FILE_NOT_REGULAR), file equal to the argument as given, no line or field, no APPROVAL_REQUIRED, book byte-identical. Given a symlink to a regular multi-line file, then the instruction equals the file's text verbatim.
  - Unit (approval.test.ts): items sort order with two kinds and two ids; an unknown kind is refused by the type or data list.

T7. Ledger field covered by the hash. File: CAP-007's ledger module in src/core/book, plus its test.
- Change: an optional `approval` on the entry type, serialised by the same canonical JSON that the hash covers. If CAP-007 hashes the whole entry object, this is a type change and a test only.
- G/W/T: criterion 2, hash part. Given an entry with approval, when one character of approval.instruction is altered in the fixture, then the entry hash no longer verifies (the CAP-007 chain check reports it).

T8. Gated test command. File: test/helpers/gated-command.ts (new).
- Change: a test-only CommandSpec, marked gated, with --dry-run and a positional input file. It writes 2 files through the guarded writer, names fixed items, and has a validation rule that the test can make fail (for criterion 6). It is injected into run() through the registry argument, never into DEFAULT_COMMANDS.

T9. Ledger-replay helper. Files: test/helpers/ledger-replay.ts (new), test/helpers/ledger-replay.test.ts (new), a fixture ledger (made in the test, or under test/fixtures/approval/).
- Change: reads ledger.jsonl and reports each entry that writes under policy/ or positions/, writes instruments.yaml, writes imports/mappings/*.yaml (ADR-0025), or stores a strategy, strategy-digest or profile artifact, when its approval.items do not name that file. init's layout entry is exempt. It returns the offending entries, for CAP-037 to assert on.
- G/W/T: criterion 5. Given a ledger with two gated writes, one without approval, then the helper reports exactly that entry. Given both carry approval, then it reports none.

Expected file count: about 17 to 19 (7 new src and test files, 4 to 5 CAP-007 src/core/book modules and their tests, the two CLI files, codes.ts, codes.test.ts, docs/commands.md, one or two helpers or fixtures).

## Never-cut floor
- Reader: refuse a non-regular file before opening; open with O_NONBLOCK; fstat recheck; never hold more than 1048577 bytes; close on every path; read each file once; exit 2 with file and no line or field; no caller text in message.
- NFR-10: every refusal leaves the book byte-identical (file hashes and ledger compared in each test).
- One failing check stops the command (criterion 6, criterion 7's "exactly 1 error").
- approval_mode other than chat is refused, never ignored. An approval on an ungated command or a dry run is refused, never dropped.
- The record and the write are one change set and one hash-chained entry. The instruction is stored verbatim.
- Test integrity: codes.test.ts is extended, never loosened. The edit is flagged in the PR for the test_integrity checkpoint (`block`).

## Dropped (not asked for)
- An early refusal from the fstat size (ADR-0026 "may"). The bounded loop already caps memory.
- stdin `-` for --approval-file (ADR-0026: not decided).
- A length cap on the instruction (ADR-0012: none in M0). The 1 MiB file cap is the only bound.
- approval_mode `terminal`; doctor enforcing the replay rule (ADR-0012: not in M0).
- A separate approval command or approvals.yaml (ADR-0012 alternatives).
- A flag or config for the cap; one code per errno (ADR-0026 alternatives).
- An open-descriptor-count test (UNKNOWN - verify; a review item instead).
- Marking any real command as gated (the later tickets do that).

## Open points for the Architect (they do not block the reader; route them before the approval part starts)
1. Where APPROVAL_NOT_APPLICABLE sits in the refusal order. It can be decided from argv (the command plus --dry-run), so the plan reads it as a step 1 globals-stage usage check, next to FLAG_NOT_APPLICABLE. ADR-0026 says a ticket names the group of a check it adds, and the ticket does not name this one. Confidence medium. Criterion 3 passes under either placement.
2. The code for a 0-byte, whitespace-only or non-UTF-8 --approval-file. ADR-0012 says "non-empty UTF-8", but no code is named. --approval "" is already FLAG_VALUE_INVALID (CAP-006). The engineer must not invent a code. If this is unruled when T6 starts, the engineer records it in the PR and does not decode leniently.
3. --approval and --approval-file both given. The plan reads ADR-0007 line 175 ("a global flag given in a combination where it has no meaning") as FLAG_NOT_APPLICABLE. Confidence medium.

## Scores (whole ticket as written)
- F1 files touched = 2. About 17 to 19 files in T1 to T9.
- F2 spec completeness = 1. Files and G/W/T are known for all 8 criteria. Three narrow points are open (above); none changes a criterion.
- F3 risk surface = 2. Tags: security (ASVS V5.2.1 input size, NFR-14, the FIFO and /dev/zero DoS), data writes (a ledger entry field), public interface (two global flags, CommandArgs and CommandSpec), config (approval_mode), test integrity (editing the exact-list codes test; the ledger hash coverage).
- F4 novelty = 2. Precedent: none for the reader. It is the first disk I/O in src/core and the first file in src/core/book. The approval part has no precedent on main: CAP-007's writer is not merged.
- F5 test burden = 2. Cross-layer: core unit tests (reader, approval), CLI tests through run() (criteria 1 to 4, 6, 7), a test helper with its own test (criterion 5), runtime fixtures (FIFO, symlinks, loop, 1 MiB files) and a ledger fixture.
- F6 blast radius = 2. A shared contract and schema across modules: the ledger entry schema (approval field, under the hash), CommandArgs and CommandSpec (CLI to core), the code registry, and a reader that 6 later commands call. Today 0 callers (grep on main).
- Sum = 11, which is senior by rule 6. Rule 7 (F3 = 2, at least mid) also fires. Rules 1 and 2 do not fire: M is not XL, the plan fits one PR, and F2 = 1.

## Split
SPLIT_REQUIRED does not apply: M is not XL, and about 18 files fit one PR. A split is still RECOMMENDED: Reader (T1 and T2) as a new ticket, and CAP-012 keeps T3 to T9 and criteria 1 to 7. BA/PM writes the new ticket and the Orchestrator decides. Reasons:
1. The reader has no unmerged dependency and can be cut from main today. The approval part cannot start until CAP-007 (L, not yet in development) merges.
2. CAP-007, then CAP-012, is the critical path to CAP-009, CAP-010, CAP-011, CAP-017, CAP-020, CAP-033 and CAP-051. BA/PM put the reader at about half of CAP-012's work. A split moves that half off the path, to run alongside CAP-007, and CAP-012 goes back to about S.
3. The ASVS V5.2.1 unit lands in a small, separate PR, which is easier for Security/NFR to review. It scores mid on its own (below), so it does not need a senior.
4. The reader has F2 = 0. The approval part has the three open Architect points. A split lets the reader proceed while those are ruled.

Honest limit: a split does not let CAP-010, CAP-011, CAP-017, CAP-020 or CAP-033 merge sooner on its own. Each one also lists CAP-012's approval check as a dependency (CAP-010 "approval on policy set", CAP-017 "approval on apply", CAP-011, CAP-020 and CAP-033 "CAP-012"). The gain is a shorter CAP-012, not an independent unblock. Costs: one more ticket and PR, and a third branch editing codes.ts, codes.test.ts and docs/commands.md (additive rebases).

Split criteria: the new reader ticket takes criterion 8 and the codes part of it. Criterion 7 (--approval-file through the reader) stays in CAP-012, which then depends on the reader ticket and on CAP-007.

Indicative scores if split (the split tickets must be re-planned at step 2 once BA/PM writes them):
- Reader ticket: F1 = 1 (5 files), F2 = 0, F3 = 2 (security, test integrity), F4 = 2 (no precedent), F5 = 1 (one unit layer), F6 = 1 (new export, 0 callers). Sum 7, mid (grugops-software-engineer-mid).
- CAP-012 remainder: F1 = 2, F2 = 1, F3 = 2, F4 = 2 (UNKNOWN - verify: CAP-007's code is not on main), F5 = 2, F6 = 2. Sum 11, senior.

## If not split
Dispatch grugops-software-engineer-senior once CAP-007 has merged to main. Cut the branch from main. Work T1 to T9 in order.
