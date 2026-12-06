---
id: 20261129T113758Z-tech-lead-decision-c885de0b
kind: decision
by: tech-lead
at: 2026-11-29T11:37:58.012Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - 20261129T113415Z-orchestrator-decision-19dc8eaf
  - 20261129T112637Z-qe-e2e-observation-43138bfa
  - 20261129T113332Z-security-nfr-decision-de1895b0
  - 20261128T234714Z-tech-lead-decision-36c74e48
  - 9ad00c7
  - src/core/positions/store.ts
  - test/core/positions/store-guard.test.ts
supersedes: 
seal: sha256:d443254ffddffbb85a1f78e4dc09e5c60ae2ea55d4f70f25472cee645ae7282b
---

Tech Lead plan addendum, CAP-015 task T8 (the G1/G2 fix), subtask cap-015-tl9, 2026-11-29. Follows the Orchestrator routing 20261129T113415Z-orchestrator-decision-19dc8eaf (G1 and G2 fixed now, not accepted).

Inputs:
- QE 20261129T112637Z-qe-e2e-observation-43138bfa (G1, G2);
- Security 20261129T113332Z-security-nfr-decision-de1895b0 (G1 MEDIUM, G2 LOW);
- my plan 20261128T234714Z-tech-lead-decision-36c74e48 (T1-T7).

Code was read with git show only, at grugops/ticket-to-pr-CAP-015 = 9ad00c7 (stacked on CAP-007 acfd594). I read store.ts, version.ts, writer.ts, model/date.ts, test/helpers/book.ts and test/helpers/versions.ts, plus store.test.ts, writer-unchanged.test.ts and cap015-qe.test.ts.

## Kind of change: re-plan, no move used; level stays SENIOR
- This is not a Workflow 04 step 15 move. No failed-attempt note exists and the ticket is not Blocked; it is In Security/NFR. The Orchestrator routed two review findings to a fix, and T8 adds one task to the step 2 plan. This note has no `Move:` line, so no move or escalation is used. Both stay unspent for CAP-015.
- Level: senior, adapter `grugops-software-engineer-senior`. The ticket score stays sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2).
- T8 alone scores 3: F1 0 (2 files); F2 0 (exact files, change and tests named below); F3 2 (security: validation in the core's only writer; test integrity: the QE file is byte-frozen); F4 0 (precedents: the buildScoped TypeError, parseVersion); F5 1 (new tests in one layer, core store with real git); F6 0 (storeScopedVersion has no non-test caller). That maps to mid by rules 4 and 7. Dispatching the ticket's senior level on the same branch is still right, because that engineer wrote store.ts. This is not a level change.
- Branch: grugops/ticket-to-pr-CAP-015, on top of 9ad00c7. Do not rebase, do not merge c9ac112 and do not touch src/cli. The rebase on main after CAP-007 merges is a separate Orchestrator step.

## T8. src/core/positions/store.ts (edit) and test/core/positions/store-guard.test.ts (new)
These are the only 2 files. src/core/book/writer.ts, src/core/positions/version.ts, src/core/codes.ts, docs/ and every existing test file stay byte-unchanged.

### G1 change (store.ts, inside the build callback, before anything is returned to the writer)
- After `serializeVersion(built.version)` and before `stored = ...` and the Map, run `parseVersion(bytes, file)` on the serialised bytes. If it returns `ok: false`, throw `new TypeError("storeScopedVersion: the built version does not fit position version schema 1")`.
- The message is fixed. It holds no row value, account id or path. That is the same pattern as buildScoped's "a row names another account".
- Compute `file` (nextNumber is a read) before the check, so parseVersion gets its name. Only `stored = ...` and the Map come after the check.
- Why the throw writes nothing: it runs inside the build that applyChangesOrUnchanged calls. onLockedBook's try/finally releases the lock and rethrows, and writeChangeSet is never reached. Security probe P6 and writer.test.ts "builder bug" already show this. storeScopedVersion does not catch the throw, so the caller gets the TypeError.

### Which schema function: reuse parseVersion; no second schema, no new export
- parseVersion (version.ts) is the exact check every later read applies: readVersion, then parseVersion, then the private `versionSchema`, strict, with the superRefine for duplicate keys and rows without an accounts entry.
- Running it on the bytes about to be written makes the store refuse exactly what its own read refuses. That is Security's ruling, applied to the stored bytes rather than the in-memory object. It also covers anything serialisation could change.
- Security suggested exporting a `checkVersion` from version.ts. It is not needed: parseVersion already wraps versionSchema.safeParse, so version.ts stays byte-unchanged and no second schema or wrapper is written. An engineer who prefers the in-memory check may export `checkVersion = (v) => versionSchema.safeParse(v).success` instead and record why. It must still be the same versionSchema.
- Each QE input fails that schema at 9ad00c7:
  - quantity "abc" fails isDecimalString;
  - currency "eur" fails `^[A-Z]{3}$`;
  - instrument "etf" fails `^[A-Z0-9][A-Z0-9._-]*$`;
  - a duplicate (account, instrument) or (account, currency) is caught by the superRefine;
  - asOf "2026-02-30" and "yesterday" fail isIsoDate;
  - account "" fails `min(1)`.

### G2 change: at the call site (store.ts), not in writer.ts
- Change `return { unchanged: NO_CHANGE }` to `return { unchanged: { ...NO_CHANGE } }`, a fresh object for each result. This is Security's second option.
- Why not writer.ts:
  - it keeps the guarded writer (CAP-007's area, and later the N2 fix site) byte-unchanged, so the Security delta covers store.ts and the new test only;
  - Object.freeze would make a caller's mutation throw in strict ES modules, and the object would still be shared.
- No existing test changes: every test that uses NO_CHANGE compares with toEqual, never toBe (store.test.ts:193, cap015-qe.test.ts:154, writer-unchanged.test.ts, codes.test.ts).
- Residual, ACTION for the Orchestrator: the exported NO_CHANGE in writer.ts stays a shared mutable object. CAP-010, its next user, must also return `{ ...NO_CHANGE }`. Carry this into the CAP-010 plan (context cap-010). Security's G2 deadline "before CAP-010 reuses NO_CHANGE" then applies to CAP-010's own call site.

### Red tests first (one commit), then the fix (one commit)
New file test/core/positions/store-guard.test.ts. Existing helpers must stay byte-unchanged, so copy the small local helpers (ctx, a changeA/changeB builder, `stored`) into this file. Use makeBook, snapshot, ledger, git and commitCount from test/helpers/book.ts and importOrigin from test/helpers/versions.ts.

Shared Given: a book from makeBook. Store A (as-of 2026-11-01), then B (as-of 2026-11-02), both valid. The head is V1 = `positions/0002-<id16>.yaml`. Record `before = snapshot(root)`, the ledger length and `git rev-parse HEAD`.

Shared Then for every G1 case:
- `expect(() => storeScopedVersion(root, ctx, bad)).toThrow(TypeError)`, with the exact message above;
- `snapshot(root)` equals `before`: every file hash, including positions/, .capdesk/state.yaml, the ledger and no `.capdesk/lock` left behind, plus HEAD and the commit count;
- the ledger length is unchanged;
- `git rev-parse HEAD` is unchanged;
- the positions/ listing is unchanged;
- afterwards a valid store of A at 2026-11-03 succeeds, is numbered 0003 and has `parent` = V1's id. That proves the head is still readable (no FILE_MODIFIED) and the lock is free.

G1 cases (it.each). Each is a change scoped to A at as-of 2026-11-03 unless noted:
1. quantity "abc" on the ETF-WORLD row.
2. Position row currency "eur".
3. Instrument "etf".
4. Duplicate position rows: two A rows with instrument ETF-WORLD and different quantities.
5. Duplicate cash rows: two A cash rows with currency EUR.
6. asOf "2026-02-30", scoped to a new account C, with rows on C. Not A: "2026-02-30" sorts before A's 2026-11-01 and would be AS_OF_BEFORE_HEAD, not the schema check.
7. asOf "yesterday", scoped to new account C.
8. Empty account: account "" with rows on "".
9. No head: on a fresh makeBook (state.yaml `positions: null`), store A with quantity "abc". The same Then applies, with ledger length 1 (init) and no positions/ file. The follow-up valid store is numbered 0001 with `parent: null`.

G2 case:
- Given V1.
- When storeScopedVersion runs with a change identical to A's head rows (r1), then `r1.warnings[0].message = "MUTATED"` is assigned (this must not throw), then the same identical store runs again (r2).
- Then:
  - r2 equals `{ok: true, warnings: [{code: "NO_CHANGE", message: "no change; nothing was written"}]}`;
  - `r1.warnings[0]` is not `r2.warnings[0]` (`not.toBe`);
  - the exported NO_CHANGE imported from src/core/book/writer.ts still has the message "no change; nothing was written".
- At 9ad00c7 this test is red: r2 shows "MUTATED". In the red run it also mutates the shared constant for the rest of that file, which is expected only in the red commit.

All 10 tests are red at 9ad00c7: the 9 G1 cases return ok and store the version, and the G2 case shows "MUTATED". All are green after the fix.

## Test integrity
- Confirmed: no existing test pins the buggy behaviour, so no planned change needs declaring.
  - cap015-qe.test.ts (17 tests) holds no G1 case. It has no "abc", "eur", "etf", "yesterday", "2026-02-30" or empty-account store, and no test asserts that an invalid version is stored. QE's G1 examples exist only as an uncommitted probe (QE note: "probe output from this session (not committed)"), and Security's probe is in its scratchpad.
  - Every existing store in store.test.ts and cap015-qe.test.ts uses schema-valid rows: ETF-WORLD and BOND-EU, EUR and USD, decimal strings, real dates, and importOrigin with IMPORT_FILE.
  - The "abc", "eur" and "a bad parent" hits in versions.test.ts and version.test.ts are read-side refusals and stay green.
- Required: `git diff 9ad00c7 -- test/` shows exactly one new file, test/core/positions/store-guard.test.ts. cap015-qe.test.ts, store.test.ts, version.test.ts, versions.test.ts, writer*.test.ts, codes.test.ts and both helpers are byte-unchanged. No skip, no `.only`, no loosened assertion.
- If any existing test turns red after the fix, stop and report BLOCKED with a failed-attempt note. Do not edit it: that would be an unplanned change to a pinned behaviour.

## Gate (Workflow 05, Linux, fresh `npm ci`)
- `npm run lint`, or `npx eslint . --ignore-pattern '.claude/'` in a checkout with agent worktrees: exit 0.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.
- `node scripts/check-licences.mjs`: exit 0.
- `npm test`: 0 failed, expected 1519 + 10 = 1529 passed. Coverage lines >= 80; store.ts stays at 100%.
- Skip count: `npx vitest run --reporter=json --outputFile=<file>`, N = numPendingTests + numTodoTests = 0. Then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: no findings.
- `npx prettier --check src/core/positions/store.ts test/core/positions/store-guard.test.ts`: clean.
- `git diff --stat 9ad00c7`: exactly these 2 files. `git diff 9ad00c7 -- src/core/book/ src/core/positions/version.ts src/cli/` is empty.
- `git grep -nP` with the invisible-character class over src, test and docs gives 0 lines.
- Fast loop: `npx vitest run test/core/positions/`.

## Dropped (nobody asked, or owned elsewhere)
- N2 (writer write order): accepted with a deadline.
- N3 and N4.
- G3 and G4.
- A `checkVersion` export.
- Object.freeze of NO_CHANGE.
- Any writer.ts edit.
- A CODES entry or docs row for the throw (a programming error, not a user code).
- Caller-contract text in CAP-017 and CAP-020.
- The rebase on main.

## Floor (never cut)
- The check runs before any write: an invalid build writes no file, no ledger entry and no commit, and leaves no lock (the NFR-10 snapshot is unchanged).
- The TypeError message is fixed, with no book text.
- Existing tests are byte-unchanged (test_integrity: block).
- ADR-0002 src/core rules hold.
- No new dependency.

## Next
- The Orchestrator queues the senior engineer for T8 on the same branch.
- After T8: the Security/NFR delta of the T8 diff only. writer.ts is untouched, so the delta is store.ts plus the new test.
- Then QE of the delta, at the Orchestrator's choice.
- The CAP-010 G2 carry-forward above.
