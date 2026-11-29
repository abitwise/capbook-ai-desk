---
id: 20261128T221046Z-tech-lead-decision-8820bed1
kind: decision
by: tech-lead
at: 2026-11-28T22:10:46.371Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - ADR-0026
  - ADR-0002
  - ADR-0007
  - ADR-0016
  - NFR-08
  - NFR-10
  - NFR-14
  - CAP-007
  - CAP-055
  - CAP-056
  - CAP-012
  - memory-bank/plans/tickets/CAP-057.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - src/core/book/input-file.ts
  - test/core/book/input-file.test.ts
  - src/core/codes.ts
  - test/core/codes.test.ts
  - docs/commands.md
  - 20261128T213416Z-tech-lead-decision-159ffbaa
  - 20261128T214748Z-ba-pm-decision-86fa8eb3
  - 20261128T215332Z-tech-lead-decision-fdaf97bb
supersedes: 
seal: sha256:7f8956d3766c1f81de0d884d48c35d921e009bb381471d7382fe02c6e7c6c89e
---

Tech Lead, cap-057-tl1. Workflow 04 step 2 plan for CAP-057 "Shared input-file reader with the three INPUT_FILE codes" (size S, P1, Ready for Dev). Re-plan of CAP-012 plan tasks T1 and T2 (context cap-012, note 20261128T213416Z-tech-lead-decision-159ffbaa), after the BA/PM split (context gf-plan12, note 20261128T214748Z-ba-pm-decision-86fa8eb3).

Level: mid. Adapter: grugops-software-engineer-mid. Sum 7. Size S stays (not XL; 5 files fit one PR; no SPLIT_REQUIRED). F2 = 0, so no return to In Design.

Sources read: the ticket; ADR-0026 "Reading an input file" (gf-arch15) table, shared shape, five steps, Paths, one number; the CAP-012 plan and the BA/PM split note; main at 7b2a5d2 (src/core/codes.ts, src/core/result.ts, test/core/codes.test.ts, docs/commands.md, eslint.config.js, vitest.config.ts, tsconfig.json, package.json, .github/workflows/ci.yml); the diffs of grugops/ticket-to-pr-CAP-007, -CAP-055 and -CAP-056 against main; the cap-056 context (plan 20261128T215332Z-tech-lead-decision-fdaf97bb). Context cap-057 was empty before this note. The branch grugops/ticket-to-pr-CAP-057 does not exist yet; the Orchestrator cuts it from main 7b2a5d2 at the pull.

## Facts on main (7b2a5d2)
- No src/core/book directory. input-file.ts is its first file on main. eslint.config.js lets src/core/book import node:fs (only model, context and artifacts ban fs). The all-of-src/core tier still bans process.env, process.cwd, Date.now, os, http and the other network modules.
- No src file uses openSync, readSync, fstatSync or O_NONBLOCK today (git grep on src). No precedent for descriptor-level reads.
- src/core/codes.ts: 33 codes, the last entry PROPOSAL_NOT_IN_RUN. `usage` is the shared `{ kind: "error", exit: 2 }`.
- src/core/result.ts: Problem<C> = { code, message, file?, line?, field?, hint? }. ErrorCode is derived from CODES, so the three codes must be registered before the reader type-checks.
- test/core/codes.test.ts: SEED (33 names), "holds exactly the 33 seeded codes" (SEED and keys toHaveLength(33), sorted equal), the warnings list ["DISPATCH_FORCED"], the exit-1 list ["INTERNAL_ERROR"], table equals registry, no code twice, code-unit order, kind and exit per row. docRows() reads from "\n## Codes\n" to the next line matching /^## /, and takes every line matching /^\| `([A-Z][A-Z0-9_]*)` +\|/ as a row.
- docs/commands.md `## Codes`: columns Code | Kind | Exit | Commands | Source, prettier-padded (Commands cell width 74, Source width 30). There is NO hint column; no code's hint is in the table today.
- Other code users (src/cli/main.ts, test/cli/contract-qe*.test.ts) look codes up generically; 3 new codes change none of them.
- vitest: default pool and default 5000 ms test timeout; coverage threshold 80 percent lines over src. CI: ubuntu and macOS, node 24 and 26, steps lint, typecheck, npm test, build, licences, audit. GitHub runners are not uid 0.
- Callers of the reader: 0 today (it does not exist). Later callers: CAP-010, CAP-011, CAP-012, CAP-017 (and CAP-019 through it), CAP-020, CAP-033.

## Scope reach
- New: src/core/book/input-file.ts, test/core/book/input-file.test.ts.
- Edited: src/core/codes.ts (3 entries), test/core/codes.test.ts (additive list and one additive case), docs/commands.md (3 table rows and one short hints subsection).
- Not touched: src/cli (no command calls the reader; ticket out of scope), src/core/result.ts, eslint.config.js, package.json and the lockfile, every file under test/cli/ (criterion 7: they pass unedited), src/index.ts (no public package export; the reader is internal until a command uses it).

## Dev tasks (in order, test-first)

T1. Register and document the three codes. Files: test/core/codes.test.ts, src/core/codes.ts, docs/commands.md.
- Red first: in codes.test.ts add `const INPUT_FILE = ["INPUT_FILE_UNREADABLE", "INPUT_FILE_NOT_REGULAR", "INPUT_FILE_TOO_LARGE"];` with a comment (ADR-0026 gf-arch15, CAP-057). In the exact-list case keep `expect(SEED).toHaveLength(33)` untouched, add `expect(INPUT_FILE).toHaveLength(3)`, change keys to `toHaveLength(36)` and the sorted comparison to `[...SEED, ...INPUT_FILE].sort()`. Rename the case to say it holds the 33 seeded codes and the 3 input-file codes. Leave the warnings and exit-1 lists unchanged (the three codes are exit-2 errors, so those assertions must still pass as written). Add one new case: for each of the three codes, the registry entry equals { kind: "error", exit: 2 } and docs/commands.md contains the line "- `<CODE>`: <hint>" with the exact ADR-0026 hint. Delete or weaken nothing.
- Green: in codes.ts, append after PROPOSAL_NOT_IN_RUN a comment "// ADR-0026 gf-arch15, reading an input file (CAP-057)." and INPUT_FILE_UNREADABLE: usage, INPUT_FILE_NOT_REGULAR: usage, INPUT_FILE_TOO_LARGE: usage.
- Docs, `## Codes` table: three rows, in code-unit order between INIT_TARGET_NOT_EMPTY and INTERNAL_ERROR: INPUT_FILE_NOT_REGULAR, INPUT_FILE_TOO_LARGE, INPUT_FILE_UNREADABLE ("INIT" < "INPUT" < "INTERNAL"; N < T < U). Kind error, Exit 2. Keep the Commands cell at most 74 characters and the Source cell at most 30, so prettier re-pads no other row on main: for example Commands "commands that read a caller-named input file", Source "ADR-0026 (gf-arch15)".
- Docs, hints: the table has no hint column. Add a short subsection "### Input files" at the end of `## Codes`, after the table: one sentence (each is exit 2, carries `file` as given and no `line` or `field`, cap 1048576 bytes, stdin not supported), then a bulleted list, one line per code, "- `<CODE>`: <ADR-0026 hint>". Use a list, NOT a table: docRows() would read table lines starting with a backticked code as duplicate rows and fail "lists no code twice". Run prettier on docs/commands.md.
- G/W/T:
  - Given the registry and docs after T1, when codes.test.ts runs, then the keys equal SEED plus INPUT_FILE (36), SEED still has length 33, the table equals the registry, the order is code-unit, and each new code is { error, 2 } in both (criterion 6).
  - Given docs/commands.md, when the hints case runs, then it holds "- `INPUT_FILE_UNREADABLE`: check the path and its permissions", "- `INPUT_FILE_NOT_REGULAR`: pass a regular file" and "- `INPUT_FILE_TOO_LARGE`: the limit is 1048576 bytes (1 MiB); split the file, for example one import per account".
- The PR names the codes.test.ts edit as a test-integrity item (checkpoint test_integrity: block): additive list, one renamed case, one new case, the 33 assertion kept.

T2. The reader. Files: test/core/book/input-file.test.ts (new, written first), src/core/book/input-file.ts (new).
- Change (suggested shape; the engineer may deviate and record why):
  - `export const INPUT_FILE_MAX_BYTES = 1048576;` the one cap. No flag, no config, no parameter for it.
  - `export function readInputFile(absolutePath: string, given: string): InputFileResult`, where InputFileResult is `{ ok: true; bytes: Buffer } | { ok: false; error: Problem<InputFileCode> }` and InputFileCode is the union of the three codes. Synchronous node:fs; import from "node:fs" (with the node: prefix), types from "../result.js" and "../codes.js".
  - Step 1: statSync(absolutePath) (follows symlinks). A throw gives INPUT_FILE_UNREADABLE. `!stats.isFile()` gives INPUT_FILE_NOT_REGULAR and returns before any open.
  - Step 2: openSync(absolutePath, constants.O_RDONLY | constants.O_NONBLOCK). A throw gives INPUT_FILE_UNREADABLE (this is where mode 000 gives EACCES). Then fstatSync(fd); a throw gives UNREADABLE; `!isFile()` gives INPUT_FILE_NOT_REGULAR.
  - Step 3: allocate MAX+1 bytes once; loop readSync(fd, buf, total, MAX + 1 - total, null) until it returns 0 or total reaches MAX+1. A throw gives UNREADABLE. total > MAX gives INPUT_FILE_TOO_LARGE. The stat size never decides acceptance.
  - Step 4: closeSync(fd) in a `finally` that wraps everything after a successful open. A close error after a successful read must not turn good bytes into a crash; the engineer decides and records whether it maps to UNREADABLE (one problem) and never throws out of the function.
  - Step 5: return buf.subarray(0, total), the bytes of that one read. No second read, no readFileSync anywhere in the file.
  - Messages: fixed ASCII. UNREADABLE: for example "input file cannot be read (ENOENT)"; the code part is `err.code` only when it is a string matching /^[A-Z][A-Z0-9_]*$/, else a fixed "UNKNOWN". Never use err.message or err.path (Node puts the path in both). NOT_REGULAR: for example "input file is not a regular file". TOO_LARGE: for example "input file is larger than 1048576 bytes". Hints: the three ADR-0026 strings, character for character as in T1's docs.
  - Every problem is { code, message, file: given, hint }: no line, no field.
- G/W/T (vitest, default timeout, no per-test timeout override; every file made at runtime under fs.mkdtempSync(os.tmpdir()); no committed fixture; the FIFO made with execFileSync("mkfifo", [path]) in the test; `given` is always a distinct relative-looking string such as "in/ZQXJ-<case>.bin" that differs from the absolute path and cannot occur in a fixed message):
  - C1a (criterion 1): Given a FIFO, when read, then exactly INPUT_FILE_NOT_REGULAR, the call returns (no hang) within the default timeout, and process.memoryUsage().rss read after the call is < 200 * 1024 * 1024.
  - C1b (criterion 1): Given /dev/zero, then INPUT_FILE_NOT_REGULAR and the same RSS bound.
  - C2a (criterion 2): Given a regular file of exactly 1048576 bytes with a known pattern, then ok and the bytes equal the file (Buffer.equals), length 1048576.
  - C2b (criterion 2): Given 1048577 bytes containing the marker ZQXJ, then INPUT_FILE_TOO_LARGE and the hint contains "1048576".
  - C2c (edge, same layer): Given a 0-byte regular file, then ok with 0 bytes (an empty file is not a reader fault; parsers refuse it later).
  - C3 (criterion 3): Given a symlink to a small regular file, when read through the symlink, then the target's bytes exactly.
  - C4 (criterion 4), in this order: a folder gives INPUT_FILE_NOT_REGULAR; a missing path gives UNREADABLE with "ENOENT" in the message; `a/b` where `a` is a regular file gives UNREADABLE with "ENOTDIR"; a symlink loop (x -> y, y -> x) gives UNREADABLE with "ELOOP"; a chmod 000 file gives UNREADABLE with "EACCES", skipped when process.getuid?.() === 0.
  - C5 (criterion 5): for every refusal in C1, C2b and C4, exactly 1 problem; file === given; "line" and "field" are not own keys; the message contains neither `given`, nor the absolute path, nor "ZQXJ"; the message is ASCII only (/^[\x20-\x7e]*$/).
  - C6: INPUT_FILE_MAX_BYTES === 1048576.
- Review items (not portable tests; name them in the PR for QE/E2E and Security/NFR): the descriptor is closed on every path after a successful open; the fstat branch for a FIFO swapped in after stat (O_NONBLOCK keeps that open from blocking); no readFileSync in the file; at most MAX+1 bytes allocated. An open-descriptor-count test is UNKNOWN - verify across Linux and macOS, so it stays a review item.
- UNKNOWN - verify: the RSS of the vitest worker before any reader call. The bound is whole-process. The engineer prints it once while working; if the baseline alone is at or over 200 MB, publish an observation and stop for BA/PM. Never raise the bound.

T3. Gate and PR. Run npm run lint, npm run typecheck, npm test (coverage stays >= 80 percent lines), npm run build; all exit 0. package.json and package-lock.json unchanged. No file under test/cli/ edited (criterion 7). PR text lists the test-integrity item, the review items and the conflict notes below.

## In flight: conflicts and the rebase rule
Merge order is the humans'. Whichever of these lands later rebases on the new main, keeps the union, and reruns the full gate (lint, typecheck, npm test, build). A failure after the rebase is fixed in the later lander's own code, never by loosening the other ticket's tests or rules.
- CAP-007 (In Review). Textual conflicts in three files:
  - src/core/codes.ts: both append after PROPOSAL_NOT_IN_RUN. Keep both blocks (CAP-007's 6 guarded-writer entries and the 3 INPUT_FILE entries).
  - test/core/codes.test.ts: CAP-007 adds a CAP007 list (6) and changes the same exact-list case to 39, the warnings list to ["DISPATCH_FORCED", "LOCK_BROKEN"] and the exit-1 list to ["INTERNAL_ERROR", "BOOK_LOCKED", "GIT_FAILED"]. The later lander keeps every assertion of both: SEED 33, CAP007 6, INPUT_FILE 3, keys 42, sorted equal to [...SEED, ...CAP007, ...INPUT_FILE]; CAP-007's warnings and exit-1 lists as CAP-007 wrote them (the INPUT_FILE codes add to neither); and the T1 hints case. Extended openly, named in the PR as a test-integrity item; never loosened.
  - docs/commands.md `## Codes`: CAP-007 re-pads every table row (Source column widened to 41 characters for "NFR-14, ADR-0004 (name proposed, CAP-007)"). Every row line differs, so git will conflict on the table. The later lander takes the other side's table, inserts its own rows in code-unit order (the INPUT_FILE rows still go between INIT_TARGET_NOT_EMPTY and INTERNAL_ERROR; CAP-007's rows go where CAP-007 put them), runs prettier on the file, and keeps the "### Input files" subsection after the table. CAP-007's "## Book checks" and "### init" sections are in other hunks and are kept as they are.
  - No shared new file: CAP-007 adds config, git, init, ledger, lock, open, paths and writer under src/core/book; there is no input-file.ts. Semantic: the reader must not import anything from CAP-007's modules (it needs none, ticket Dependencies).
- CAP-055 (In Security/NFR). docs/commands.md `## Output` only (Escaping subsection, the no-control-byte sentence). Not the `## Codes` section, so no textual conflict is expected; if git still reports one, keep both. Semantic: CAP-055 bans `util` in src/core (coreImportsBase) and escapes message, hint, file and field at output. The reader imports no util, keeps its messages fixed ASCII, and returns `file` as given unescaped: escaping is the output layer's job (ADR-0026 Paths, CAP-055).
- CAP-056 (Ready for UAT). No shared file. Its tree walk is retroactive over `git ls-files src`, so the reader must pass it whichever lands first, and noInlineConfig must not be needed. The reader must: be a .ts file under src/core/; import only `node:fs` (and other `node:*` builtins if any) with the node: prefix (bare "fs" fails the import-boundary rule), relative paths inside src/core ("../codes.js", "../result.js"); import nothing from src/cli or src/index.ts, not even `import type`; carry no eslint-disable or other inline lint directive (under noInlineConfig a directive is ignored and the suppressed error returns). Test files are outside src/ and are not walked.

## Never-cut floor
- ADR-0026 five steps: a non-regular file found by stat is never opened; open O_RDONLY | O_NONBLOCK; fstat recheck; never hold more than 1048577 bytes; close on every path after a successful open; read each file once; the stat size never accepts on its own.
- Every refusal is exactly one problem, exit 2 by registry, `file` = the argument as given, no line, no field; the message is fixed ASCII with only the Node error code, never err.message, the path or file bytes (ADR-0007 gf-arch15).
- The reader writes 0 bytes anywhere (NFR-10). No new dependency (criterion 7). NFR-08: no network import in src/core.
- Test integrity: codes.test.ts is extended, never loosened; the 33 SEED assertion stays; the edit is named in the PR.
- The criterion 1 RSS and timeout bounds are kept as written; a baseline that breaks them goes to BA/PM, not into a looser number.

## Dropped (not asked for)
- An early refusal from the fstat size (ADR-0026 "may"); the bounded loop already caps memory.
- stdin `-` (ADR-0026: not decided).
- A flag, config key or parameter for the cap; one code per errno; one code for all faults (ADR-0026 Alternatives).
- An async or streaming variant; a reader in src/cli; resolving relative paths (src/cli, per caller).
- A hint column in the `## Codes` table (it would re-pad all 33 rows and widen the CAP-007 conflict); the hints go in the short list instead.
- Wiring any command, exporting the reader from src/index.ts, the command-level ASVS V5.2.1 cases (CAP-017).
- An open-descriptor-count test (UNKNOWN - verify; a review item).
- Windows behaviour (not in the ADR-0016 matrix).

## Scores (dev plan T1 to T3)
- F1 files touched = 1. 5 files: src/core/book/input-file.ts (new), test/core/book/input-file.test.ts (new), src/core/codes.ts, test/core/codes.test.ts, docs/commands.md.
- F2 spec completeness = 0. Exact files, changes and Given/When/Then are named for all 7 criteria; ADR-0026 rules every behaviour; the docs-hint placement is decided above. No open point.
- F3 risk surface = 2. Tags: security (ASVS V5.2.1 input size, NFR-14, FIFO and /dev/zero DoS), test integrity (the exact-list codes test is edited).
- F4 novelty = 2. Precedent on main: none for the reader (first file in src/core/book, first disk I/O in src/core, no openSync, readSync, fstatSync or O_NONBLOCK in src). The codes part follows CAP-006's registry pattern, but the factor takes the novel part.
- F5 test burden = 1. New tests in one layer: core unit tests (test/core/book/input-file.test.ts, test/core/codes.test.ts). Test data is made at runtime in mkdtemp; no committed fixture, no CLI or E2E layer.
- F6 blast radius = 1. One new exported function and constant with 0 callers today (grep); six later tickets call it, so its signature is a shared entry point, but no schema or cross-module contract changes now.
- Sum = 7. Rule 5 (4 to 7) gives mid. Rule 7 (F3 = 2, at least mid) also fires and agrees. Rules 1 and 2 do not fire (S, one PR, F2 = 0). Matches the indicative CAP-012 split score.

## Dispatch
grugops-software-engineer-mid, on grugops/ticket-to-pr-CAP-057 cut from main 7b2a5d2. Work T1, T2, T3 in order. Security trigger: yes (ticket NFRs; ASVS V5.2.1), so the ticket goes to In Security/NFR after QE/E2E.
