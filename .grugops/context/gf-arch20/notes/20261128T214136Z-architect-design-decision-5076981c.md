---
id: 20261128T214136Z-architect-design-decision-5076981c
kind: decision
by: architect-design
at: 2026-11-28T21:41:36.334Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - ADR-0007
  - ADR-0012
  - ADR-0026
  - NFR-10
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0012-owner-approval-records.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - 20261128T213416Z-tech-lead-decision-159ffbaa
supersedes: 
seal: sha256:339f9eaf83681f3144bcb793bbdabad06982d76a5caca27f70c47038345339ef
---

Architect/Design, gf-arch20. These rulings answer the three "Open points for the Architect" in the CAP-012 Tech Lead plan (context cap-012, note 20261128T213416Z-tech-lead-decision-159ffbaa). No new code. Each ruling is written into the ADR that owns it, marked "(gf-arch20)", with a Status line and a Rollback line. Nothing else was edited: no ticket, no code, no docs.

Sources read: ADR-0007, ADR-0012 and ADR-0026 in full; ADR-0021 and ADR-0024 for the approval and order lines; src/cli/main.ts, src/cli/commands.ts, src/core/codes.ts and docs/commands.md on the branch (main 7b2a5d2 contents); src/core/positions/csv.ts for the UTF-8 decoder; the CAP-012 ticket; the Orchestrator split note 20261128T213520Z-orchestrator-decision-92a2d05c.

## Ruling 1: where APPROVAL_NOT_APPLICABLE sits (ADR-0026, gf-arch20)
- It is a usage check in step 1, in the globals stage: docs/commands.md "Usage checks" item 3, stage 4 in src/cli/main.ts. That stage already holds FLAG_NOT_APPLICABLE for --as-of, AS_OF_INVALID and PROFILE_INVALID. The Tech Lead's reading is confirmed. APPROVAL_REQUIRED stays in step 3 group 4.
- Argv decides it. Whether a command is gated is a function of the command name, --dry-run, and the --kind value of artifact submit. No M0 rule gates by book state. The CommandSpec gated marker is a predicate on the parsed flags, and each gated command ticket states its condition.
- Shape: exactly one error, however many approval tokens argv holds. field = the flag of the FIRST approval token in argv (approval | approval-file). No file and no line. Fixed message and hint.
- Consequences: the approval file is never opened here, so a missing path or a FIFO gives APPROVAL_NOT_APPLICABLE and no INPUT_FILE_* code. It comes before NOT_A_BOOK. Stage 2 still wins: `--approval ""` is FLAG_VALUE_INVALID. Order of errors[] in the globals stage: --as-of, then --profile, then the approval error.
- Not ruled, CAP-033 states it (UNKNOWN - verify): where a command's own flag-combination check sits in step 1, such as FLAG_NOT_APPLICABLE for --dry-run with an ungated kind, and whether an invalid --kind is refused before the approval check.
- Rejected: step 3 group 4, which needs a book, the lock and a config load, gives NOT_A_BOOK first, and does not exist for reads. Also rejected: a stage of its own.

## Ruling 2: an empty, blank or non-UTF-8 approval (ADR-0012, gf-arch20)
- Code: APPROVAL_REQUIRED, which already exists, exit 2. An unusable instruction is no approval, and the remedy is the same: pass the owner's instruction.
- Unusable means:
  - empty: a 0-byte --approval-file;
  - blank: every code point is in {U+0009, U+000A, U+000B, U+000C, U+000D, U+0020, U+FEFF};
  - --approval-file only: the bytes fail a fatal UTF-8 decode (TextDecoder utf-8, fatal true, ignoreBOM true, as csv.ts does). An encoded surrogate fails.
- Order inside the approval check (group 4): the input-file read (INPUT_FILE_*), then the decode, then the blank test. The first fault stops it.
- Shape:
  - from the file: file = the argument as given, no line, no field;
  - from --approval, blank only: field approval.
  The message is fixed text that names the fault, never the text or the bytes. The hint for the UTF-8 fault says to save as UTF-8.
- `--approval ""` stays FLAG_VALUE_INVALID (CAP-006 stage 2), unchanged.
- The stored instruction is unchanged by the test. Verbatim: a leading U+FEFF, leading and trailing whitespace and CR LF are kept.
- Residual, accepted, owner architect-design: non-UTF-8 bytes in --approval argv reach Node as U+FFFD (measured on Linux, Node v26.12.1), so the core cannot detect them. macOS is UNKNOWN - verify. The kit prefers --approval-file, which is checked.
- Rejected:
  - FLAG_VALUE_INVALID: an argv code, and the path is well-formed;
  - a new APPROVAL_INVALID or APPROVAL_EMPTY: same remedy, and existing codes are preferred;
  - CSV_ENCODING_UNSUPPORTED or YAML_MALFORMED: format codes;
  - a lenient decode, accepting a blank instruction, or trimming.

## Ruling 3: two approvals at once (ADR-0007, gf-arch20)
- FLAG_NOT_APPLICABLE, which already exists, under the gf-arch8 rule "a global flag given in a combination where it has no meaning". The Tech Lead's reading is confirmed.
- Scope, extended past the literal question: either flag given twice counts the same as both flags given. Reason, measured: node:util parseArgs keeps only the last value of a repeated string option (`--approval a --approval b` parses as b). The first instruction would be dropped silently, against ADR-0012 and NFR-10. The Orchestrator may narrow this. If it does, the repeat case falls back to last-wins, which is a silent drop.
- Shape: exactly one error. field = the flag of the SECOND approval token in argv. Fixed hint: pass the approval once. Step 1 globals stage, so no file is opened and no INPUT_FILE_* or APPROVAL_REQUIRED error is added.
- On an ungated command or a dry run, the one error is APPROVAL_NOT_APPLICABLE instead (ruling 1), because dropping every approval is the fix there.
- Rejected:
  - APPROVAL_NOT_APPLICABLE, whose remedy differs;
  - FLAG_VALUE_INVALID, since each value is well-formed;
  - joining the two, or keeping the last or the file.

## Criteria for BA/PM to add to CAP-012 (numbering is BA/PM's; criterion 3 stands as written)
A. (ruling 1) Given a test command that is not gated, run in a directory that is not a book, when it runs with `--approval "x" --json`, then it exits 2, errors[] holds exactly 1 error, APPROVAL_NOT_APPLICABLE with field approval, and no NOT_A_BOOK, and the directory is byte-identical to before.
B. (ruling 1) Given the gated test command with --dry-run and --approval-file naming a path that does not exist, when it runs with --json, then it exits 2, errors[] holds exactly 1 error, APPROVAL_NOT_APPLICABLE with field approval-file, and no INPUT_FILE_* error, and the book is byte-identical to before.
C. (ruling 1) Given a test command that is not gated and does not take --as-of, when it runs with `--as-of 2026-01-01 --approval "x" --json`, then it exits 2 and errors[] is exactly FLAG_NOT_APPLICABLE with field as-of, then APPROVAL_NOT_APPLICABLE with field approval, in that order.
D. (ruling 1) Given a test command that is not gated, when it runs with `--approval "" --json`, then it exits 2 and errors[] holds exactly 1 error, FLAG_VALUE_INVALID with field approval, and no APPROVAL_NOT_APPLICABLE.
E. (ruling 2) Given the gated test command applying, with --approval-file naming, in turn:
   - a file of 0 bytes;
   - a file holding only the bytes 20 09 0D 0A;
   - a file holding only the bytes EF BB BF;
   - a file holding the bytes 5A 51 58 4A FF ("ZQXJ" then an invalid byte);
   - a file holding the bytes 5A 51 58 4A ED A0 80 ("ZQXJ" then an encoded surrogate);
   when each runs with --json, then each exits 2, errors[] holds exactly 1 error, APPROVAL_REQUIRED, whose file equals the argument as given, with no line or field, and whose message does not contain "ZQXJ". The book is byte-identical to before (file hashes and ledger).
F. (ruling 2) Given the gated test command applying, with `--approval " "` (one space), when it runs with --json, then it exits 2, errors[] holds exactly 1 error, APPROVAL_REQUIRED with field approval and no file or line, and the book is byte-identical to before.
G. (ruling 2) Given the gated test command applying, with --approval-file naming a file whose bytes are the ASCII text: two spaces, `yes, set that policy`, CR, LF. When it succeeds, then the new ledger entry's approval.instruction equals that text exactly, with the two leading spaces and the CR LF kept. (The fixture is ASCII-only, per the Tech Lead's CAP-055 note.)
H. (ruling 3) Given the gated test command applying, when it runs with `--approval "x" --approval-file <a path that does not exist> --json`, then it exits 2, errors[] holds exactly 1 error, FLAG_NOT_APPLICABLE with field approval-file, with no INPUT_FILE_* and no APPROVAL_REQUIRED error, and the book is byte-identical to before. And when it runs with `--approval "a" --approval "b" --json`, then it exits 2 with exactly 1 error, FLAG_NOT_APPLICABLE with field approval, and no ledger entry is written.
I. (rulings 1 and 3) Given a test command that is not gated, when it runs with `--approval "x" --approval-file a.txt --json`, then it exits 2, errors[] holds exactly 1 error, APPROVAL_NOT_APPLICABLE with field approval, and no FLAG_NOT_APPLICABLE.

## Impact
- NFR-10: every case refuses with exit 2, writes nothing, and drops no approval silently. No new NFR. No migration: refusals write nothing, and the ledger field is unchanged.
- docs/commands.md: "Usage checks" item 3 gains the approval check, and the Codes rows for APPROVAL_REQUIRED and APPROVAL_NOT_APPLICABLE get their command lists. That edit belongs to CAP-012's PR, not this pass.
- The CAP-012 split (20261128T213520Z-orchestrator-decision-92a2d05c) is unaffected. These rulings bind the approval part only, not the reader ticket.
- Board: no move. CAP-012 is re-planned at step 2 by the Tech Lead once BA/PM adds the criteria.
