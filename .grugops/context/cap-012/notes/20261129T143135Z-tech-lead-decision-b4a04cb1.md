---
id: 20261129T143135Z-tech-lead-decision-b4a04cb1
kind: decision
by: tech-lead
at: 2026-11-29T14:31:35.047Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - ADR-0012
supersedes: 
seal: sha256:74b240d2bc00ec3122951fdad0f79e7a21f8db9d9bcc45ff5ea668586c8b1166
---

Tech Lead, cap-012-tl2. Workflow 04 step 2 re-plan of CAP-012 "Owner approval records on gated writes" after the gf-plan12 trim (the reader moved to CAP-057; criteria 9-17 from gf-arch20) and the gf-plan13 addition (criterion 18). This plan replaces plan 20261128T213416Z-tech-lead-decision-159ffbaa for CAP-012. Its T1, T2 and criterion 8 belong to CAP-057, which is Done. The Orchestrator split 20261128T213520Z-orchestrator-decision-92a2d05c is carried out. This is a step 2 plan, so it has no Move: line.

Level: senior. Adapter: grugops-software-engineer-senior. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2). 10 dev tasks, T1 to T10. Not XL, and it fits one PR, so no SPLIT_REQUIRED.

Size: the plan is larger than the ticket's S: 17 files over three layers and 17 live criteria. Under the ticket's own size rule ("If the step 2 re-plan finds T3 to T9 plus these cases larger than S, it raises the size to M"), I recommend M. BA/PM or the Orchestrator makes that edit. I did not edit the ticket.

Prerequisites: none open. CAP-007 (merge 537ee92), CAP-057 and CAP-055 are all on local main 63dfea3. None of the follow-up deadlines below matches. CAP-012 can be pulled from local main now (In Development is at 1/3), subject to the merge-order notes.

Sources read:
- AGENTS.md, the tech-lead role, the complexity rubric, Workflow 04 steps 2 and 14-17, Workflow 16.
- CAP-012.md (all 18 criteria), ADR-0012 (whole, including gf-arch20 and gf-arch22), ADR-0026 (the gf-arch13 groups and the gf-arch20 placement), ADR-0020 lines 32-38.
- The deadline sections of CAP-064, CAP-065, CAP-066, CAP-061, CAP-067, CAP-068 and CAP-069.
- Contexts: cap-012, cap-066 (plan f0e8d74d), cap-010 (plan 7b741391) and cap-008 (plans a57b64bb and 9fc78faf, grepped).
- Code, with `git show main:` and `git grep main` only, at 63dfea3: src/cli/main.ts, src/cli/commands.ts, src/core/book/{writer,ledger,config,input-file}.ts, src/core/codes.ts, src/core/model/canonical.ts, docs/commands.md, vitest.config.ts, tsconfig.json; tests test/core/codes.test.ts, test/core/book/config.test.ts, test/cli/book.test.ts, test/cli/contract-qe.test.ts, test/build/invisible-chars.test.ts, test/core/model/escape-source.test.ts, test/helpers/book.ts.
- CAP-015: `git diff main...grugops/ticket-to-pr-CAP-015` at ab20f31. Its merge base is 63dfea3.

## Facts on main 63dfea3
- writer.ts: `applyChanges` runs profile, takeLock, loadConfig, build, then writeChangeSet. Group 4 goes between loadConfig and build. `WriteContext` has 6 fields and no approval.
- ledger.ts: `makeEntry` hashes `canonicalJson(body)`. canonicalJson refuses a property it would drop, so the `approval` key must be absent on an ungated entry, never `approval: undefined`. An absent key also keeps every existing hash and fixture byte-identical.
- config.ts: `approval_mode: z.literal("chat")`. Any other value is CONFIG_INVALID. The comment on lines 17-18 says "until CAP-012 adds APPROVAL_MODE_UNSUPPORTED". The DISPATCH_SETTING_INVALID branch in checkConfig is the precedent for a field's own code.
- test/core/book/config.test.ts line 114 pins that interim: `it("refuses an approval_mode other than chat as CONFIG_INVALID (plan Q7, until CAP-012)")`. Criterion 4 must change this one case.
- codes.ts holds 42 codes (33 seed, 6 CAP-007, 3 INPUT_FILE_*). test/core/codes.test.ts pins `toHaveLength(42)` and the exact union.
- main.ts: GLOBAL_OPTIONS = book, json, as-of, profile. Stage 4 (globals) holds FLAG_NOT_APPLICABLE/AS_OF_INVALID for --as-of, then PROFILE_INVALID. Stage 2 already refuses an empty string value (FLAG_VALUE_INVALID), so criterion 12 needs no new code.
- The --json fallback writes `result could not be serialised: <message>` to stderr with only the document pass. canonicalJson's symbol-key error holds `key.toString()`, so criterion 18's probe reproduces the forged line on main.
- input-file.ts `readInputFile(absolutePath, given)` (CAP-057) catches every throw. It returns one problem with fixed text, an ASCII errno, `file: given` and the ADR-0026 hint.
- Precedent for the test commands: test/cli/book.test.ts `testWrite` is a test-only CommandSpec (`opensBook: true`, `mutates: true`) that calls applyChanges through run().
- test/build/invisible-chars.test.ts and test/core/model/escape-source.test.ts refuse raw invisible characters in src/, test/ and docs/commands.md. U+FEFF is in that set, so build it at runtime (bytes or String.fromCodePoint).
- No test pins the --help text (`git grep` for "Global flags:" and "Print this help" under test/ gives 0 hits).

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-012`. Cut it from local main once CAP-015 is merged there if that is near; otherwise from 63dfea3 under the rebase rule in "Merge order". TDD dial `encouraged`: run each acceptance case red on the base before its code lands, and record the red count in the PR.

T1. Register the three approval codes.
- Files: src/core/codes.ts, docs/commands.md (`## Codes`), test/core/codes.test.ts (declared edit).
- Change: add APPROVAL_MODE_UNSUPPORTED, APPROVAL_NOT_APPLICABLE and APPROVAL_REQUIRED, each `usage` (error, exit 2), under an "ADR-0012 (CAP-012)" comment.
- Docs rows go in code-unit order, before ARGUMENT_MISSING. Commands column:
  - APPROVAL_MODE_UNSUPPORTED: `ledger adopt`, commands that read the config;
  - APPROVAL_NOT_APPLICABLE: every command that is not gated, and a gated command's `--dry-run`;
  - APPROVAL_REQUIRED: the ADR-0012 M0 gated list (`policy set`, `instruments set`, `positions import`/`positions add` apply, `artifact submit --kind strategy|strategy-digest|profile`, `ledger adopt`).
- Test edit, additive only: a new `APPROVAL` const, the exact-union test extended to 45 (49 if CAP-015 is merged: union with CAP015), and one new `it` checking that the three are error/exit 2 and documented. No assertion is removed or loosened.
- G/W/T: Given the registry and docs, when codes.test.ts and contract-qe.test.ts run, then the three codes are registered as exit-2 errors, listed once each, in code-unit order, and the table equals the registry with 0 differences.

T2. `approval_mode` gets its own code (criterion 4, library part).
- Files: src/core/book/config.ts, test/core/book/config.test.ts (declared edit of one case).
- Change: in checkConfig, an `approval_mode` issue whose key is present gives APPROVAL_MODE_UNSUPPORTED, as the dispatch branch does: `file: .capdesk/config.yaml`, `field: approval_mode`, a fixed message, and a fixed hint `allowed: chat`. A missing key stays CONFIG_INVALID "missing key". The schema literal stays as it is. Delete the "until CAP-012" comment. Per ADR-0020 line 38, only the code changes.
- Test edit: only the line-114 case changes, its title and its expected code (CONFIG_INVALID to APPROVAL_MODE_UNSUPPORTED, field still approval_mode, still exactly 1 entry). Every other line of the file stays byte-identical.
- G/W/T:
  - Given approval_mode `tty` (the existing case), when loadConfig runs, then exactly [{APPROVAL_MODE_UNSUPPORTED, approval_mode}].
  - The CLI part of criterion 4 is in T8.

T3. Approval module (new).
- Files: src/core/book/approval.ts (new), test/core/book/approval.test.ts (new).
- Change:
  - `APPROVAL_ITEM_KINDS`: the data list adopt, artifact, instruments, mapping, policy, positions. Types ApprovalItem {kind, id} and Approval {instruction, items, mode}. `ApprovalInput` = {text} | {file: given, path: absolute}.
  - `readInstruction(input | undefined)` returns the instruction or exactly 1 problem, in this order:
    - no input: APPROVAL_REQUIRED;
    - file: readInputFile, and an INPUT_FILE_* problem is returned unchanged;
    - TextDecoder("utf-8", {fatal: true, ignoreBOM: true}); a failure is APPROVAL_REQUIRED, "not valid UTF-8", with the hint to save the file as UTF-8;
    - the blank test against the fixed 7-code-point set {09, 0A, 0B, 0C, 0D, 20, FEFF}, never trim or \s. A 0-byte file says "empty" and a blank text says "only whitespace".
  - From a file the problem carries `file: given` and no line or field. From --approval it carries `field: approval`.
  - Messages are fixed text and never hold the instruction or the bytes.
  - `buildApproval(instruction, items, mode)` sorts the items by kind, then id (byCodeUnit). It stores the instruction exactly as decoded.
  - No node:fs import here: the only I/O goes through readInputFile.
- Missing-approval shape: ADR-0012 fixes the shape only for an unusable instruction. The plan's default for "no flag given" is no file, line or field, with a fixed message and hint, pinned in docs. The Architect can override it.
- Unit G/W/T (internal edges only; the observable outcomes stay in T8, per D-09):
  - Given text of only U+00A0, or only U+3000, then it is accepted.
  - Given U+FEFF plus spaces, then it is refused as blank.
  - Given BOM + "yes", then the instruction is BOM + "yes", verbatim.
  - Given items [{positions,b},{policy,z},{positions,a}], then they are sorted policy z, positions a, positions b.
  - APPROVAL_ITEM_KINDS equals the six ADR-0012/ADR-0025 kinds exactly.
  - A refusal message holds no input bytes.

T4. Ledger field under the hash.
- File: src/core/book/ledger.ts.
- Change: `LedgerEntry.approval?: Approval`. makeEntry accepts an optional approval and puts the key into `body`, before hashing, only when it is given.
- G/W/T are in T5's test file:
  - Given an entry with an approval, then `hash` equals bareSha256(canonicalJson(entry without hash)).
  - When one character of approval.instruction is changed, the recomputed hash differs from the stored one.
  - Given no approval, then the entry has no `approval` key.

T5. Group 4 in the writer.
- Files: src/core/book/writer.ts, test/core/book/writer-approval.test.ts (new).
- Change:
  - WriteContext gets an optional `approval?: { input: ApprovalInput | undefined; items(changes: ChangeSet): ApprovalItem[] }`. Its presence marks a gated apply. The field is optional, so the 9 existing test files that build WriteContext stay unedited.
  - After loadConfig succeeds and before build, a gated ctx runs readInstruction. Its one problem ends the command: `{ok: false, errors: [p], warnings}`. The lock is released, and nothing is built or written.
  - After build returns a Map, the record = buildApproval(instruction, items(changes), config.approval_mode). writeChangeSet takes an optional approval and passes it to makeEntry, so the call in init.ts is unchanged.
  - Put the check in writer.ts. Do not add a wrapper elsewhere: a new non-test function outside writer.ts that calls applyChanges would be a new CAP-064 grep hit.
  - If CAP-015 is merged, put the check in the private `onLockedBook` between loadConfig and step(), so `applyChangesOrUnchanged` gets it too. On `unchanged`, the approval is recorded nowhere (CAP-010 SA case 5).
  - The items callback is the recommended shape. The engineer may carry the items through the build result instead, and records the reason.
- G/W/T:
  - Given a gated ctx with no input, then APPROVAL_REQUIRED, the build is never called (spy), and the snapshot is equal.
  - Given an invalid config and no approval, then only the config error (the config check comes first).
  - Given a held lock, then BOOK_LOCKED and no APPROVAL_REQUIRED.
  - Given readonly, then PROFILE_DENIED.
  - Given a success, then entry.approval deep-equals {instruction verbatim, sorted items, mode: "chat"}.
  - Given an ungated ctx, then the entry has no `approval` key.
  - If CAP-015 is merged:
    - applyChangesOrUnchanged, gated, no approval, a build that returns unchanged: APPROVAL_REQUIRED, not NO_CHANGE;
    - with an approval: ok, entry null, NO_CHANGE, ledger line count unchanged.

T6. CLI flags and the step 1 checks (criteria 3, 9-12, 16, 17).
- Files: src/cli/commands.ts, src/cli/main.ts, docs/commands.md (Global flags table, Usage checks item 3, Book checks).
- Change in commands.ts:
  - CommandArgs gets `approval?: ApprovalInput`.
  - CommandSpec gets `gated?: (flags) => boolean`, the gf-arch20 predicate on the command's own parsed flags. Absent means not gated, which covers init, version and help.
  - GLOBAL_FLAGS help gets two lines.
- Change in main.ts:
  - GLOBAL_OPTIONS gets `approval` and `approval-file` as strings.
  - Compute `flags` (globals removed) before stage 4. This moves an existing const and refactors nothing.
  - At the end of stage 4, after --as-of and --profile, take the approval tokens from parsed.tokens in argv order:
    - when there is at least 1 and `spec.gated?.(flags)` is not true: exactly 1 APPROVAL_NOT_APPLICABLE, field = the first token's name, no file or line, a fixed message, and the hint "run it without the approval; on a dry run, pass the approval on the apply";
    - else when there are 2 or more: exactly 1 FLAG_NOT_APPLICABLE, field = the second token's name, fixed hint "pass the approval once";
    - else, with 1 token on a gated command: args.approval = {text} or {file: given, path: path.resolve(io.cwd, given)}.
  - No file is opened in step 1.
- Docs: two Global flags rows. Usage checks item 3 adds the approval check and its errors[] order. Book checks: the write paragraph names the approval check between the config check and the command's own checks, and read item 3 adds APPROVAL_MODE_UNSUPPORTED.
- G/W/T: in T8.

T7. Test commands (new helper).
- File: test/helpers/approval-commands.ts.
- `gatedCommand`:
  - `opensBook: true`, `mutates: true`, `takesAsOf: false`;
  - options `dry-run` and `invalid` (both boolean);
  - `gated: (f) => f["dry-run"] !== true`;
  - it calls applyChanges with ctx.approval {input: args.approval, items: fixed items computed from the bytes};
  - it writes 2 fixed paths;
  - `--invalid` makes the change set fail its own validation, for example a PATH_REFUSED path (group 5);
  - `--dry-run` writes nothing.
- `ungatedCommand`: `opensBook: true`, `mutates: false`, `takesAsOf: false`, no `gated`.
- Both are injected only through run()'s registry argument, never into DEFAULT_COMMANDS. Neither has refusalText.

T8. Acceptance tests through run().
- File: test/cli/approval.test.ts (new). This is the outer layer. QE owns the scenario per D-08.
- Each refusal compares `snapshot()` before and after (file hashes and ledger, NFR-10) and asserts the exact errors[] length.
- Criteria 1, 2 (ledger read), 3, 4 (read test command and gated write test command), 6, 7, and 9 to 17, as written.
- Criteria 7, 13 and 15 build their files at runtime in tempDir() from the exact bytes, including the 1048577-byte file, the symlink and the folder. There are no committed fixtures.
- Plus the CAP-065 T4 containment test (step 5 of the ticket's check):
  - Given gated `--approval-file "<tmp>/a" + LF + "capdesk: OK: forged"` (missing, ENOENT), when it runs in text mode, then exit 2, exactly 1 `capdesk:` line (INPUT_FILE_UNREADABLE), and no stderr line starts with `capdesk: OK: forged`.
  - With --json, then 0 `capdesk:` lines on stderr.

T9. Ledger-replay helper (criterion 5).
- Files: test/helpers/ledger-replay.ts (new), test/helpers/ledger-replay.test.ts (new; vitest includes test/**/*.test.ts).
- Change: it returns every entry that ADR-0012 "Checking it" says needs an approval when approval.items do not name the file. The entries that need one are those that:
  - write under policy/ or positions/;
  - write instruments.yaml;
  - write imports/mappings/*.yaml (ADR-0025);
  - store a strategy, strategy-digest or profile artifact;
  - write policy.yaml (gf-arch22; CAP-010's c19 uses this rule).
- Matching: an item names a file by `sha256:<file.sha256>`, or by `<path>@sha256:<hex>` for artifact and mapping. init's entry is exempt.
- G/W/T:
  - Given a ledger with two gated writes, one with no approval, then exactly that entry is reported.
  - Given both approved, then none.
  - Given init's entry, then it is not reported.

T10. Value escape on the --json fallback stderr line (criterion 18).
- Files: src/cli/main.ts (one call), test/cli/serialise-escape.test.ts (new).
- Change: the stderr line becomes `result could not be serialised: ${escapeValue(readThrown(err).message)}`. The JSON stdout message stays raw, because canonicalJson escapes it.
- G/W/T: criterion 18 as written, using a probe registry whose data holds `Symbol("\ncapdesk: OK: forged")`. It must be red on 63dfea3.

File plan (17): src/core/codes.ts, src/core/book/config.ts, src/core/book/approval.ts (new), src/core/book/ledger.ts, src/core/book/writer.ts, src/cli/main.ts, src/cli/commands.ts, docs/commands.md, test/core/codes.test.ts (declared edit), test/core/book/config.test.ts (declared edit), test/core/book/approval.test.ts, test/core/book/writer-approval.test.ts, test/cli/approval.test.ts, test/cli/serialise-escape.test.ts, test/helpers/approval-commands.ts, test/helpers/ledger-replay.ts, test/helpers/ledger-replay.test.ts. No package.json or package-lock change.

## Test integrity (checkpoints.test_integrity: block)
- Every existing test file stays byte-unchanged except the two planned and declared edits, which the PR lists as test-integrity items:
  - test/core/codes.test.ts: additive only;
  - test/core/book/config.test.ts: the line-114 case only, its title and expected code, per ADR-0020 line 38.
- These stay unedited, among others: test/cli/{book,book-sec,book-qe3,merge-escape-book-qe4,main,contract,contract-qe,contract-qe-r2,escape,escape-qe,init-escape,init-escape-qe5}.test.ts, test/core/book/{writer,writer-qe,writer-qe2,writer-qe-gaps,ledger,lock,init,input-file,input-file.adversarial}.test.ts, and test/helpers/book.ts. After rebase the same holds for CAP-066's config-bounds tests and every CAP-015 test.
- A diff touching any other existing test file is a gate failure for human review, never a self-fix.
- No .skip, .only, .todo, it.fails or conditional skip in the new files. The skip count must equal main's (expected 0).
- No raw invisible character in src/, test/ or docs/. Build U+FEFF, U+00A0 and U+3000 at runtime.

## Full gate (from the repo root)
1. `npx eslint . --ignore-pattern '.claude/'` (this checkout has agent worktrees; in a clean checkout use `npm run lint`).
2. `npm run typecheck`.
3. `npm run build`.
4. `npm test` (vitest run --coverage, 80% lines threshold).
5. `node scripts/check-licences.mjs`.
6. Skip integrity: `npx vitest run --reporter=json --outputFile=<file>`, N = numPendingTests + numTodoTests, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`, with N equal on the base and the branch.
7. `npx prettier --check <each changed file>`.

## Follow-up deadlines (trigger text checked against this plan; greps at main 63dfea3)
- CAP-066 (a), a new or changed CommandSpec with `opensBook: true` in src: NO MATCH.
  - `git grep -n "opensBook: true" -- src` gives 0 hits.
  - CAP-012's two opensBook commands are test-only in test/helpers, as test/cli/book.test.ts `testWrite` already is on main and as CAP-066's own probe registry is.
  - No src CommandSpec is added or changed.
- CAP-066 (b), a new non-test loadConfig call, or applyChanges on an existing book: NO MATCH.
  - `git grep -nE "\bloadConfig\(" -- src` gives exactly 3 hits (config.ts:111, main.ts:183, writer.ts:235). CAP-012 adds none: group 4 reads `config.approval_mode` from the load applyChanges already makes.
  - The only new applyChanges caller is the test command.
- CAP-066 (c), moving the config read: NO MATCH. loadConfig is untouched. T2 adds one field-code branch in checkConfig. config.ts is still a shared file (see "Merge order").
- CAP-064 (a), writer pattern including applyChangesOrUnchanged: NO MATCH.
  - `git grep -nE "\b(applyChanges|applyChangesOrUnchanged|storeScopedVersion|writeChangeSet|readLedger|appendEntry|takeLock)\(" -- src ':!src/core/book/writer.ts' ':!src/core/book/ledger.ts' ':!src/core/book/lock.ts'` gives exactly the 2 known init.ts hits (176, 189).
  - CAP-012's new calls sit in writer.ts (excluded from the grep) and in test/. approval.ts calls none of these functions. The plan forbids a wrapper outside writer.ts.
  - After CAP-015, the check edits onLockedBook inside writer.ts and adds no caller.
- CAP-064 (b) to (d): NO MATCH. No src CommandSpec, no unattended run, and src/index.ts stays `export {};`.
- CAP-064 path trigger: NO MATCH, by this reading.
  - The --approval-file path is read through readInputFile, outside the writer. It is never a book path, never passes pathProblems, and nothing is written at it.
  - The test command writes 2 fixed paths.
  - G4 guards writer path segments (.git aliasing). CAP-057, on main, reads caller-named files the same way.
  - Read literally, "a flag value" could cover any path, so the Orchestrator may ask Security/NFR. I see no write path.
- CAP-065 T2 (refusalText from third-party values): NO MATCH. `git grep -n refusalText -- src` gives 3 hits (commands.ts 54 and 87, main.ts 584). CAP-012 adds no renderer, and the test commands have none.
- CAP-065 T3 (reading text-mode stderr): NO MATCH. There is no kit/ (`git ls-tree main kit` is empty), and no src code reads stderr.
- CAP-065 T4 (agent-supplied path to an uncontained node:fs or child_process call): NO MATCH.
  - Step 1: CAP-012 adds no node:fs or child_process import (approval.ts imports readInputFile). The touched fs modules are writer.ts and ledger.ts, whose paths are unchanged and from the book root, and config.ts, whose read is unchanged.
  - Step 2: the one agent-text path is --approval-file, from the agent's argv, into readInputFile's statSync, openSync, fstatSync, readSync and closeSync.
  - Step 3: it is contained. Every throw becomes INPUT_FILE_UNREADABLE with fixed text and an ASCII errno, the path goes only in `file`, and closeSync's throw is swallowed.
  - Step 5: the test is in T8.
  - The instruction text goes only into the ledger entry (appendEntry on the fixed ledger path), never into a path.
- CAP-061 (git hook or a GIT_* launcher): NO MATCH. No git change.
- CAP-067 (readHeads, readVersion, storeScopedVersion): NO MATCH. The grep gives only the 2 package-version hits in commands.ts, and CAP-012 adds none. No version is shown, diffed or stored.
- CAP-069: NO MATCH. It is not Done, so only the release is gated. CAP-012 adds no create call under src/core/book either (the grep stays at the 10 known hits).
- CAP-068: it is not Done, so no step 2 check applies. IMMUTABLE is unchanged, and there is no network or pack content.
- Result: no follow-up ticket becomes a prerequisite. The Dependencies line stays CAP-007, CAP-057 and CAP-055, all on local main.

## Merge order and shared files
- CAP-066 (In Development, branch from 63dfea3; plan f0e8d74d, 3 files):
  - Shared file: src/core/book/config.ts. CAP-066 changes checkConfig (cut and cap) and loadConfig (bounded read). CAP-012 changes one checkConfig field branch plus the comment on lines 17-18.
  - Preferred: CAP-066 lands first, and CAP-012 rebases.
  - CAP-066's config-bounds tests must stay green unedited (an approval_mode fault is one more sorted problem inside the 200 cap).
  - test/core/book/config.test.ts is unedited by CAP-066, so that file has no conflict.
- CAP-015 (Ready for UAT at ab20f31, merge base 63dfea3; the owner holds the merge):
  - Shared files: writer.ts (onLockedBook restructure), codes.ts, codes.test.ts and the docs Codes rows.
  - Preferred: CAP-015 merges before CAP-012 is cut, and group 4 goes into onLockedBook.
  - If CAP-012 is cut first (the CAP-055 pattern): group 4 goes in applyChanges, and whichever merges second moves it into onLockedBook and adds T5's applyChangesOrUnchanged rows.
  - codes.test.ts takes the union: SEED + CAP007 + INPUT_FILE + CAP015 + APPROVAL = 49, extended and never loosened.
- CAP-065 (Ready, P1, another agent):
  - Shared lines: src/cli/main.ts run(), where its S1 changes the same --json fallback stderr line to `  error: result could not be serialised: <escaped>` (its criterion 9) and T10 escapes it; docs/commands.md Output lines 33 and 45. It also edits commands.ts (initCommand.refusalText), a different hunk from CAP-012's CommandArgs, CommandSpec and GLOBAL_FLAGS.
  - Either order works. The second lander keeps CAP-065's form with escapeValue.
  - CAP-012's criterion 18 test checks only "contains `result could not be serialised:`", so it stays unedited when CAP-065 lands later.
  - If CAP-065 lands first, T10 becomes test-only. Its red run is then taken on 63dfea3.
- CAP-008 (Ready for Dev):
  - Shared files: codes.ts, codes.test.ts, docs Codes rows, CommandSpec (`diagnoses?` next to `gated?`), main.ts bookGate, and config.ts (its T5 moves loadConfig onto readBookFile; it must keep T2's branch).
  - Its R5: chain.ts reuses CAP-012's Approval type and APPROVAL_ITEM_KINDS if CAP-012 lands first.
  - This is a merge order, not a dependency. CAP-066 also gates CAP-008.
- CAP-010 (Ready for Dev): it depends on CAP-012 (the gated predicate, group 4, the record, the replay helper) and is cut after CAP-007, CAP-012 and CAP-015 are on main (plan 7b741391). It shares commands.ts, main.ts, codes.ts and docs.
- CAP-064 (Backlog): it shares writer.ts. Its notABook call goes before takeLock in onLockedBook, a different hunk. No order is needed.
- Suggested order: CAP-066, then CAP-015, then CAP-012 (CAP-065 in either place), then CAP-010 and CAP-008. Each later lander rebases and reruns the full gate.

## Flags for BA/PM (no criterion rewritten)
- Every criterion 1-7 and 9-18 is buildable as written on main 63dfea3. Checked: parseArgs keeps repeated string tokens in `tokens`; the fatal decoder with ignoreBOM: true keeps U+FEFF and rejects ED A0 80; the reader message holds "ENOENT"; the TOO_LARGE hint names 1048576; and the canonicalJson symbol error carries the description.
- Size S to M (above).
- Criterion 18 overlaps CAP-065 criterion 9: both fix the same stderr line. It is not a defect, because criterion 18 passes under either format. BA/PM may cross-reference the two.
- Dependencies text: CAP-007 is now on local main (In UAT, merge 537ee92). It is met for development from local main.
- For the Architect, not BA/PM, and not blocking: ADR-0006 lines 36-37 put strategy-digest.md and profile.md at the book root, but line 162 says the non-strategy kinds go under reports/<kind>/. T9's artifact rule needs one answer. No CAP-012 criterion depends on it. The engineer records the pattern used as UNKNOWN - verify.

## Scores
- F1 files touched = 2. 17 files: 7 src, 1 doc, 9 test (2 declared edits, 7 new).
- F2 spec completeness = 1. Exact files, changes and G/W/T for all 17 live criteria, and all three Architect points are ruled (gf-arch20). Two things are open:
  - where group 4 sits depends on CAP-015's merge order (both placements are written above);
  - the items channel into the writer is a recommended shape.
- F3 risk surface = 2. Tags:
  - test integrity: two existing test files edited under test_integrity: block;
  - security: the owner-approval gate on book writes, a caller-named file read, and a stderr line forgery (criterion 18);
  - data writes: a ledger field under the hash chain;
  - public interface: 2 global flags, CommandSpec.gated, CommandArgs.approval, WriteContext, LedgerEntry;
  - config: approval_mode.
- F4 novelty = 1. Precedents on main:
  - test/cli/book.test.ts testWrite;
  - the config.ts DISPATCH_SETTING_INVALID branch;
  - main.ts stage 4 FLAG_NOT_APPLICABLE;
  - the csv.ts fatal decoder;
  - input-file.ts;
  - ledger.ts makeEntry.
  New mix: the gated predicate plus the in-writer group 4 plus the ledger field. No new dependency. It was 2 in the earlier plan while CAP-007 was unmerged.
- F5 test burden = 2. Cross-layer: core unit, writer, CLI through run(), and a helper with its own test. Runtime byte fixtures (a 1 MiB+1 file, a symlink, a folder, an LF path).
- F6 blast radius = 2. A shared contract and schema across modules:
  - the LedgerEntry schema under the hash (CAP-008 chain.ts R5, CAP-037);
  - CommandSpec and CommandArgs (CAP-009, CAP-010, CAP-011, CAP-017, CAP-020, CAP-033);
  - WriteContext (applyChanges, plus applyChangesOrUnchanged after CAP-015);
  - the code registry.
  applyChanges has 0 non-test src callers and test callers in 9 files (`git grep -c "applyChanges(" -- test`: writer.test 37, writer-qe 8, writer-qe-gaps 6, book-qe3 6, writer-qe2 3, book, book-sec, merge-escape-book-qe4, lock 1 each). That is why the new fields are optional and additive.
- Sum 10, senior (rule 6). Rule 7 (F3 = 2, at least mid) also fires. Rules 1 and 2 do not fire (not XL, one PR, F2 = 1).

## Never-cut floor
- NFR-10: every refusal leaves the book byte-identical (file hashes and ledger), with the exact errors[] count.
- One failing check stops the command:
  - APPROVAL_NOT_APPLICABLE and the double-approval FLAG_NOT_APPLICABLE sit in stage 4 and never open the file;
  - APPROVAL_REQUIRED and INPUT_FILE_* come after the config check and before the build.
- The instruction is stored verbatim (no trim or normalisation) in the same ledger entry as the write, under its hash.
- The `approval` key is absent on ungated entries, so existing hashes and fixtures do not change.
- Fixed message text: never the instruction or the file bytes. The caller's path goes only in `file`.
- Fatal UTF-8 decode, and the fixed 7-code-point blank set.
- The approval file is read only through readInputFile, once, under the cap.
- The test-integrity rules above.
- No real command is marked gated, and the test commands never enter DEFAULT_COMMANDS.

## Dropped (not asked for)
- Marking real commands gated (CAP-010 and later).
- `terminal` mode.
- doctor enforcing the replay rule.
- A runtime zod schema for `approval` (CAP-008 R5 may add one, reusing the type).
- An instruction length cap (none in M0).
- stdin `-`.
- Detecting non-UTF-8 in --approval argv (an accepted residual).
- An empty-items refusal.
- An approval command or approvals.yaml.
- A writer wrapper outside writer.ts.
- refusalText on the test commands.
- artifact submit's flag-combination order (CAP-033).

## Proposed `## Tech Lead plan` section (for the Orchestrator to write; I did not edit the ticket)
Level: senior. Adapter: grugops-software-engineer-senior. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2). Plan note: this note (context cap-012, cap-012-tl2). It replaces 20261128T213416Z-tech-lead-decision-159ffbaa.
- Scope: T1-T10 over 17 files: approval codes, the approval_mode code, approval.ts, the ledger field, group 4 in the writer, the CLI flags and step 1 checks, test commands, acceptance tests, the replay helper, and the criterion 18 escape.
- Size: recommend M (not XL, one PR).
- Dependencies met on local main 63dfea3. No CAP-064, CAP-065, CAP-066, CAP-061, CAP-067 or CAP-069 trigger matches.
- Merge after CAP-066 and preferably after CAP-015, and before CAP-010 and CAP-008. CAP-065 can merge in either order.
- Dropped and floor: as listed in this note.
- Declared test edits: test/core/codes.test.ts (additive) and test/core/book/config.test.ts (the line-114 case only).

Nothing was committed. No board, ticket, queue, ADR or code file was edited, and no tests were run.
