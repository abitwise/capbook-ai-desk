---
id: 20261129T142401Z-tech-lead-decision-f0e8d74d
kind: decision
by: tech-lead
at: 2026-11-29T14:24:01.144Z
verified_by: 
confidence: high
refs:
  - CAP-066
  - ADR-0020
supersedes: 
seal: sha256:f05e4873af2bbbac0017fb06e3d6a39330b8d897c7f83cb71f5389c1477bfe83
---

Tech Lead plan, CAP-066 (config check output cap), Workflow 04 step 2, subtask cap-066-tl1, 2026-11-29.

Result: dispatchable, no split. Level MID, adapter `grugops-software-engineer-mid`. Sum 6 (F1 1, F2 0, F3 2, F4 1, F5 2, F6 0). Mapping rule 5 (4-7) gives mid. Rule 7 (F3 = 2, at least mid) agrees.

Sources read: AGENTS.md; the tech-lead role; complexity-rubric; Workflow 04 step 2; CAP-066.md (all 8 criteria, Test notes); Architect gf-arch32 (note 20261129T114511Z-architect-design-decision-baee9f49); ADR-0020 rule 1, ADR-0007 Output and ADR-0004 gf-arch24 items 2 and 6 (the gf-arch32 lines); CAP-065.md (Deadline section, T4 check); CAP-064.md (triggers); CAP-067.md (shared constant). Code was read only with `git show main:<path>` and `git grep main` at local main 63dfea3: src/core/book/config.ts, input-file.ts, src/cli/main.ts (bookGate, problemLine, run), src/core/model/order.ts, src/core/result.ts, eslint.config.js, vitest.config.ts, test/core/book/config.test.ts, test/cli/book.test.ts, test/cli/merge-escape-book-qe4.test.ts, test/helpers/book.ts. On main, config.ts, main.ts and writer.ts are byte-identical to a2211f7 (`git diff --stat a2211f7 main` is empty), so the ticket's a2211f7 line numbers hold. A Node probe in the scratchpad confirmed the ticket's byte counts: the criterion 3 line is 170 bytes, the criterion 4 count line is 117 bytes, the 5000-key file is 45069 bytes and the criterion 1 (iv) file is 60099 bytes (both under 65536).

ADR-0004 line 142 now holds a gf-arch35 bullet (an `.capdesk/install.json` 65536-byte bound, INSTALL_DRIFT). The ticket does not name it, so it is NOT CAP-066 scope. CAP-008 or CAP-041 builds it. It may reuse the constant this ticket exports.

## Scope (everything in src/core/book/config.ts)
- Cut (Q1). In checkConfig, an unknown key keeps at most its first 64 code points plus `...`. The message is then `unknown key (key cut to 64 code points)`. Only the key segment is cut: `[...issue.path, cutKey].join(".")`, so `git.` is kept. The cut happens when the problem is built, before the existing `byCodeUnit` sort. `file` is never cut.
- Cap (Q2). After the sort: T = problems.length. When T > 200, errors = the first 200, then one count problem: `CONFIG_INVALID`, `file: CONFIG_FILE`, no field, line or hint, and the message `the config file has ${T} faults; only the first 200 are listed`. When T <= 200 the list is unchanged.
- Bound (Q3). loadConfig keeps the lstat `isFile` refusal first. It then reads at most bound + 1 = 65537 bytes into one buffer (open, read loop, close in `finally`), as input-file.ts step 3 does. When total > 65536 it returns fileFault(`the config file is larger than 65536 bytes`) before any decode. Otherwise it decodes the `total` bytes with the existing fatal TextDecoder.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-066` from local main 63dfea3. File plan, exactly 3 files: one modified, two new.

T1. src/core/book/config.ts (modify; the only src change)
- Add exported constants. Suggested names (the engineer may rename and record why):
  - `BOOK_FILE_MAX_BYTES = 65536`. ADR-0020 says this one constant is shared with the state.yaml read. CAP-067 line 62 says whoever merges first creates it, and the other reuses it.
  - `CHECK_ERRORS_MAX = 200`, the gf-arch17 value.
  - A private `KEY_CUT = 64`.
  - Each gets a one-line comment that names its ADR.
- Cut: a private function in config.ts that walks the key with `for...of`, so it goes by code point and never splits a surrogate pair. It stops at the 65th code point and returns `key.slice(0, end) + "..."` plus a cut flag. It must not build an array of the whole key. A key of 64 code points or fewer is returned unchanged with message `unknown key`.
- Cap: as in Scope, placed after the sort and before the `first === undefined` check. That check and the "not a YAML map" early return stay unchanged.
- Bound:
  - Replace `readFileSync(file)` with `openSync(file, "r")`, a `readSync` loop into `Buffer.allocUnsafe(BOOK_FILE_MAX_BYTES + 1)` while `total < limit`, and `closeSync(fd)` in a `finally`.
  - All of this stays inside the existing try, so ENOENT still gives `the config file is missing`, and every other errno is rethrown as at a2211f7 (no new error class).
  - Build the message from the constant.
  - Decode `buf.subarray(0, total)`.
  - Update the import of `node:fs` (drop readFileSync if it becomes unused). src/core/book may import node:fs (eslint.config.js tier (a) only; input-file.ts is the precedent).
  - Update the header comment on line 2. Its "no value read from the file is echoed" is already inaccurate for `field`, so only touch it if the edit makes it wrong. Rule 9 applies.
- No signature change. ConfigResult, configYaml, CONFIG_FILE, DISPATCH_* and the exports of loadConfig stay as they are. No new error code (CONFIG_INVALID exists in codes.ts), so codes.ts and docs/commands.md are unchanged.

T2. test/core/book/config-bounds.test.ts (new; library, through loadConfig)
- Use the same withConfig pattern as config.test.ts, with the init config from `configYaml("auto")` plus appended lines. Build every fixture in code. Measure padded files with `Buffer.byteLength`.
- C1, cut, top level: Given init + one unknown key, when loadConfig runs, then exactly 1 CONFIG_INVALID problem, file `.capdesk/config.yaml`, no line or hint. Cases:
  - (i) `harness`: field `harness`, `unknown key`.
  - (ii) 64 k: field is the 64 k, `unknown key`.
  - (iii) 65 k: field `k`x64 + `...`, `unknown key (key cut to 64 code points)`.
  - (iv) the explicit double-quoted key of 60000 k + `\n` + `capdesk: OK: forged`: field `k`x64 + `...`, cut message.
  - (v) 63 k + U+1F600 + `kk`: field is 63 k + U+1F600 + `...`, and no lone surrogate (assert with a regex on lone surrogates, or `isWellFormed()`).
- C2, cut, key segment only:
  - Given `git:` with an extra key beside autocommit: (i) 64 k gives field `git.` + 64 k and `unknown key`; (ii) 65 k gives field `git.` + 64 k + `...` (71 characters) and the cut message.
  - Given two top-level keys 64k+`a` and 64k+`b`: exactly 2 problems with the same field and the cut message, and no count problem.
- C4 (library part): Given init + `u0000`..`u4999`, then exactly 201 problems. Problems 1-200 are `unknown key` with fields `u0000`..`u0199` in order. Problem 201 is CONFIG_INVALID with the file only (no field, line or hint) and the message `the config file has 5000 faults; only the first 200 are listed`.
- C5: (i) `u000`..`u199` give exactly 200 and no count problem. (ii) `u000`..`u200` give 201: `u000`..`u199`, then the count problem with `... has 201 faults ...`. (iii) dispatch removed plus `u000`..`u199` give 201: problem 1 is field `dispatch` `missing key`, then `u000`..`u198`, then the count with `201`. And 1 unknown key gives the same result as config.test.ts's `harness` case.
- C6 (library part): (i) init padded with a `#` comment to exactly 65537 bytes; (ii) init + 20000 keys `u00000`..`u19999`; (iii) init + an explicit key of 200000 k + `\n` + `capdesk: OK: forged`. Each gives exactly 1 problem: CONFIG_INVALID, the file only, `the config file is larger than 65536 bytes`. Also: init padded to exactly 65536 bytes gives `ok: true` with config deep-equal to the unpadded load.
- C7: (i) 65537 bytes of 0xFF give `the config file is larger than 65536 bytes`, not the UTF-8 message. (ii) 65536 bytes of 0xFF give `the config file is not valid UTF-8`. (iii) a symlink to a 65537-byte regular file inside the book gives `the config file is not a regular file`.
- C8 (library part): `configYaml("auto")` and `configYaml("role-load")` load `ok: true`, deep-equal to the 4-key value config.test.ts asserts.

T3. test/cli/config-bounds.test.ts (new; through run() with a probe registry)
- Copy the `testRead` probe shape from test/cli/book.test.ts: `opensBook: true`, `mutates: false`, on `makeBook()` from test/helpers/book.ts, then overwrite `.capdesk/config.yaml`. Do not import from an existing test file and do not edit one.
- C3: Given C1 (iv). With `--json`: exit 2, `errors` has exactly 1 entry whose code, message, file and field equal the loadConfig problem, and `data` is `{}`. Without `--json`: exit 2, exactly 1 stderr line starting `capdesk:`, no `  hint:` line, that line is exactly 170 bytes (`Buffer.byteLength`, LF included as the renderer writes it; state which in the test), and no `capdesk: OK` text in stdout or stderr.
- C4 (CLI part):
  - `--json`: exit 2, 201 errors equal to the library list, `data` `{}`, and no `errors_total`.
  - Text: exactly 201 `capdesk:` lines, no hint line, and the last line exactly 117 bytes.
  - Two runs per mode give byte-identical stdout and stderr (NFR-01).
- C6 (CLI part): for each of (i)-(iii), `--json` gives exit 2, exactly 1 error and `data` `{}`; text mode gives exactly 1 `capdesk:` line.

Criteria 1 (iii)-(v), 2 (ii), 3, 4, 5 (ii)/(iii), 6 (i)-(iii) and 7 (i) must be red on main 63dfea3 before T1 lands (TDD dial `encouraged`). The engineer runs the two new files against unchanged config.ts once and records the red count in the PR or in a note.

C7 review item (no test): T1's buffer is allocated at BOOK_FILE_MAX_BYTES + 1, the loop never reads past it, and no other read of config.yaml exists. So the read holds at most 65537 bytes. The reviewer confirms this by reading the diff. There is no device test (Test notes).

## Test integrity (hard)
- Every existing test file stays byte-unchanged. No change to an existing test is planned or declared. In particular these stay unedited (C8): test/core/book/config.test.ts, test/cli/book.test.ts, test/cli/book-sec.test.ts, test/cli/book-qe3.test.ts, test/cli/merge-escape-book-qe4.test.ts, test/cli/main.test.ts, test/core/book/writer*.test.ts, test/helpers/*.
- Check: `git diff --name-status main...HEAD -- test` lists exactly two `A` lines (T2, T3), and `git diff --diff-filter=MDR main...HEAD -- test` is empty.
- No `.skip`, `.only`, `.todo`, `it.fails` or skip-by-condition in the new files.
- No edit to .grugops/test-skips.md, vitest.config.ts (coverage threshold), eslint.config.js, tsconfig*, package.json or package-lock.json.
- If an existing test turns red, that is a regression to fix in config.ts, never in the test. If the engineer thinks a test edit is needed, they stop and report BLOCKED (Workflow 04 step 14).

## Full gate (from the repo root, each must exit 0)
1. `npm run lint`. In a checkout with `.claude/worktrees/`, use `npx eslint . --ignore-pattern '.claude/'` instead (AGENTS.md Lint).
2. `npm run typecheck`
3. `npm run build`
4. `npm test` (vitest with coverage; lines threshold 80 stays met)
5. `node scripts/check-licences.mjs` (no dependency change, so it should pass unchanged)
6. Skip integrity: capture N with `npx vitest run --reporter=json --outputFile=<file>` (N = numPendingTests + numTodoTests) on main 63dfea3 and on the branch. They must be equal (expected 0). Then run `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`.
7. `npx prettier --check` on the 3 changed files.

## Every place the change reaches
- Callers of loadConfig on main (`git grep -nE "\bloadConfig\(" main -- src`): the definition (config.ts:111), bookGate (src/cli/main.ts:183) and applyChanges (src/core/book/writer.ts:235). Neither caller changes, and both pass `errors` through unchanged, so the count problem travels with no plumbing (gf-arch32).
- Exports: two new constants. No src/index.ts change.
- Config, fixtures and docs: none. No committed fixture (all are built in code). docs/commands.md lists codes, not messages, so it is unchanged.

## Dropped options (nobody asked for them)
- A shared cut helper module. ADR-0007 says it is optional, and CAP-015's `versions.ts` FIELD_CUT stays where it is.
- Moving the 200 or 65536 constant into a new shared module. CAP-067, or the import tickets, can do that.
- `O_NONBLOCK`, `O_NOFOLLOW` or an fstat re-check on the open. The lstat-then-open race is the same as with a2211f7's lstat-then-readFileSync. This is a possible Security/NFR follow-up, not this ticket.
- `data.errors_total` (rejected in ADR-0020).
- Any doctor listing (CAP-008).
- state.yaml and version bounds (CAP-067).
- The gf-arch35 install.json bound (CAP-008 and CAP-041).
- A 20000-fault cap test (unreachable under the bound; Test notes).
- A device test.
- A docs edit.

## Never-cut floor
- Trust boundary: the size check runs before any decode or parse, and the lstat refusal stays first. The cut never splits a surrogate pair. `file` is never cut. The count and size messages are fixed text holding only numbers.
- Error handling: ENOENT gives the missing-file problem, other errnos are rethrown as at a2211f7, and the fd is closed on every path after a successful open.
- Determinism: the cut runs before the stable `byCodeUnit` sort, so identical runs give identical output (NFR-01).
- Library parity: the cut value and the count problem are built in config.ts, so `--json` equals the library.
- `data` stays `{}` on a config refusal (CAP-007 criterion 13).

## Rubric (facts)
- F1 = 1. Three files: config.ts (modified) plus two new test files. 3-5 files.
- F2 = 0. Exact files, changes and G/W/T for all 8 criteria; every value is fixed by gf-arch32 and the ticket.
- F3 = 2. Tags: security (the S2 hardening of untrusted book-file input: output volume and memory bound), config, and test integrity (CAP-007 tests must pass unedited).
- F4 = 1. A new mix of known patterns: the bounded read follows src/core/book/input-file.ts step 3, and the sort and problem building follow config.ts. main has no precedent for the cut or the count problem (CAP-015's FIELD_CUT is not on main).
- F5 = 2. Cross-layer: core loadConfig tests plus CLI `run()` probe-registry tests (C3, C4, C6), with large in-code fixtures and byte counts.
- F6 = 0. One module. loadConfig's signature is unchanged, and it has 2 non-test callers (bookGate, applyChanges), both pass-through.
- Sum 6: mid (rule 5); rule 7 agrees. No XL and no split.

## Merge order and shared files
- CAP-066 merges to local main before CAP-008 and CAP-010 are pulled (hard prerequisite, ticket Deadline section). The CAP-008 plan already lists CAP-066 among its refs.
- CAP-015 (Ready for UAT, `grugops/ticket-to-pr-CAP-015` at ab20f31): `git diff --stat main...grugops/ticket-to-pr-CAP-015` lists 20 files (docs/commands.md; src/core/book/read.ts, versions.ts, writer.ts; src/core/codes.ts; src/core/positions/*; and tests). None is in CAP-066's 3-file plan, so NO file is shared. CAP-015 changes writer.ts, which calls loadConfig, but CAP-066 does not edit writer.ts, and the call's contract is unchanged. Either merge order works with no textual conflict.
- CAP-067 (Backlog): it reuses the 65536 constant (and "the same 200"). If CAP-066 merges first, as planned, CAP-067 imports `BOOK_FILE_MAX_BYTES` (and `CHECK_ERRORS_MAX`) from config.ts, and does not touch config.ts unless it moves them. If CAP-067 moves them, config.ts becomes a file shared with CAP-067, and CAP-067 should then be planned after CAP-066 merges.

## Trigger checks (Workflow 04 step 2)
- CAP-066's own (a)-(c): no new CommandSpec (`git grep -n "opensBook: true" main -- src` gives 0 hits, and the plan adds none), no new loadConfig or applyChanges caller, and the read does not move. No match.
- CAP-064:
  - (a) No new non-test call of applyChanges, writeChangeSet, readLedger, appendEntry or takeLock.
  - (b) No CommandSpec.
  - (c) No unattended run.
  - (d) No src/index.ts export.
  - Path trigger: no new path. The config path is the CLI-resolved book root plus the constant `.capdesk/config.yaml`, as at a2211f7.
  - No match.
- CAP-065:
  - T2: no `refusalText` change.
  - T3: no kit and no code that reads text-mode stderr.
  - T1 is a release check.
  - T4 Tech Lead check:
    - Steps 1-2: the planned node:fs calls in the touched module are lstatSync, openSync, readSync and closeSync, all on `path.join(root, CONFIG_FILE)`. Before them there was lstatSync plus readFileSync on the same path. `root` is the book root from the caller's argv or cwd, which bookGate and applyChanges already pass. No segment comes from book content, import data or agent/role text, and CONFIG_FILE is a constant.
    - Step 3: not applicable, because no call takes such a path.
    - Step 4: no match.
    - The plan adds no new uncontained throw class: non-ENOENT errnos are rethrown exactly as readFileSync's were at a2211f7.
  - CAP-065 is not a prerequisite. Security/NFR may confirm this at review.
- So CAP-066 has no blocking dependency. CAP-007 is on main.

## Proposed `## Tech Lead plan` section for CAP-066.md (the Orchestrator writes it; this subtask edits no ticket)
Level mid, adapter `grugops-software-engineer-mid`, sum 6 (F1 1, F2 0, F3 2, F4 1, F5 2, F6 0), note <this note id>.
- Scope: cut, cap and bound in src/core/book/config.ts only, plus two new test files.
- Dropped: shared cut helper, shared-module move, O_NONBLOCK/O_NOFOLLOW/fstat, errors_total, doctor, N4, gf-arch35, docs.
- Floor: bound before decode, lstat first, no split surrogate, existing tests byte-unchanged, `data` `{}`.
- Merge before CAP-008 and CAP-010. No file shared with CAP-015. No CAP-064 or CAP-065 match.

Nothing was committed. No board, ticket, queue, ADR or code file was edited, and no tests were run.
