---
id: 20261129T115450Z-security-nfr-decision-0e7af8cd
kind: decision
by: security-nfr
at: 2026-11-29T11:54:50.797Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - NFR-14
  - NFR-10
  - NFR-03
  - ADR-0021
  - 28371f6
  - 20261129T115002Z-qe-e2e-observation-d7944916
  - 20261129T113332Z-security-nfr-decision-de1895b0
supersedes: 
seal: sha256:81a817a111b05b0e34edd7945fad35dee04b9fd895ec79ca5c92768d2bca8f71
---

Security/NFR delta check of CAP-015 (subtask cap-015-sec2), 2026-11-29. Scope: grugops/ticket-to-pr-CAP-015, 9ad00c7..28371f6.
- b3d05f1 changes src/core/positions/store.ts (+9/-1).
- 47fdd89, e45f132 and 28371f6 add test files only (store-guard.test.ts, cap015-qe2.test.ts).
- `git diff --name-status 9ad00c7 28371f6` shows 1 modified file and 2 added files. src/core/book/ (writer.ts included), src/cli/ and version.ts are byte-unchanged.

This follows my PASS_WITH_RISKS at 9ad00c7 (note 20261129T113332Z-security-nfr-decision-de1895b0).

Inputs read:
- Tech Lead T8 plan 20261129T113758Z-tech-lead-decision-c885de0b;
- engineer 20261129T114218Z-software-engineer-observation-10377000;
- QE 20261129T115002Z-qe-e2e-observation-d7944916;
- Orchestrator 20261129T113415Z-orchestrator-decision-19dc8eaf and 20261129T113735Z-orchestrator-decision-3ee4e62d;
- Compliance 20261129T113703Z-compliance-officer-decision-0c8593ba (C3);
- ADR-0021 rule 7 table; CAP-017 and CAP-020 ticket scope.

I read the code with git show and git diff. The probes ran in a detached worktree at 28371f6, which has since been removed. Nothing was committed or pushed. The board, the tickets and the queue were not edited.

## Result: PASS_WITH_RISKS
G1 and G2 are closed, and C3 holds. Nothing here blocks under block_on: high. The risks still open are N2, N3 and N4 (LOW, already accepted, unchanged). The rest are the G2 residual in writer.ts (LOW, already carried to CAP-010), one new LOW (I3, origin.account) and two informational items. No required fix.

## Gate at 28371f6 (Linux, Node v26.12.1, fresh npm ci in the scratch worktree)
- typecheck 0; `eslint src test` 0.
- vitest JSON: 1561 total, 1561 passed, 0 failed, 0 pending, 0 todo. This matches QE.
- I did not re-run build, check-licences or the coverage run myself. QE and the engineer report them at exit 0.
- macOS and Node 24.11: UNKNOWN - verify (CI matrix).

## G1: CLOSED
A version the reader would refuse is never written:
- The guard runs `parseVersion(bytes, file)` on the exact bytes about to be written.
- That is the same function every later read applies after readVersion's hash check.
- The hash check holds by construction: id = sha256(text), bytes = UTF-8(text), file name = `<nextNumber>-<id16>.yaml`, which matches VERSION_NAME.
- So the store and its read now accept exactly the same set.

Probe P1 (round trip): 34 tricky strings, each tried as the account and as the origin source. They include NO, null, ~, CR LF, U+2028, U+0085, U+202E, a lone surrogate, U+0000, a BOM, YAML indicators, and 5000- and 6000-character values.
- 68 of 68 pass the guard.
- Each one reads back deep-equal to the built version.
- Each one re-serialises to the same id, so the stored bytes are canonical.
- So no value is silently changed between the build and the store.

The lock is released and no partial state remains:
- The throw happens inside the build callback. onLockedBook's finally releases the lock, and writeChangeSet is never reached.
- Probe P2 drove values an untyped caller could pass (number 12.5, BigInt, null, undefined, {}, [], Symbol, function, a non-string account). For each one:
  - the NFR-10 snapshot is unchanged;
  - no .capdesk/lock is left;
  - the ledger length is unchanged.
- store-guard.test.ts (9 G1 cases) and cap015-qe2.test.ts (32 tests) pin the same behaviour. Each also checks that a later valid store gets the next number with the right parent, which proves the head is still readable and the lock is free.
- ASVS V2.2.2 (validation at the trusted layer) now passes. It was the G1 gap.

## G2: CLOSED
- store.ts returns `{ unchanged: { ...NO_CHANGE } }`.
- NO_CHANGE has only primitive fields, so the shallow copy shares nothing.
- The tests show two results with distinct objects, and that mutating one result leaves both the next result and the exported constant intact.
- Residual, LOW, unchanged: the exported NO_CHANGE in writer.ts is still a mutable shared object. The Tech Lead carried it to CAP-010, which must also return a copy. Deadline: before CAP-010 reuses NO_CHANGE.

## C3: HOLDS
- The message is the fixed text "storeScopedVersion: the built version does not fit position version schema 1".
- There is no zod issue text, no `input`, no row value, no account and no path.
- Probe P3: the own properties are only stack and message, cause is undefined, and no marker value appears in the stack or in JSON.stringify(err). The positions/ directory stays empty.
- The stack names only the source files store.ts and writer.ts with their absolute install paths. It does not name the book root or a positions/ file. The absolute install path is the C2 / CAP-007 S1 class, already accepted, and it carries no holdings.
- QE's test pins this with marker values in the account, instrument, quantity, cost_basis, amount, source and format fields, plus the book root and the `positions/NNNN-` pattern.
- Informational, outside C3's TypeError: a Symbol or function value from an untyped caller makes stringifyBook throw the yaml library's "Tag not resolved for Symbol value" or "Tag not resolved for Function value" before the guard runs. That message holds a type name only, no book text, and nothing is written (P2). TypeScript types rule it out for real callers. No action.

## Effect on accepted risks and the CAP-064 trigger
- N2 (LOW): unchanged. The guard runs before writeChangeSet and does not change the write order.
- N3 (LOW): unchanged. nextNumber still runs before the guard, and ENAMETOOLONG is still raised in the writer's check step with nothing written.
- N4 (LOW): unchanged. The guard parses only the built bytes, whose size is set by the head plus the change. The head read is still unbounded, as accepted. The extra parse costs one more pass over the version under the lock, which is negligible.
- CAP-064 trigger (a): unchanged. onLockedBook, takeLock, loadConfig and the entry surface are untouched, and the amended wording (applyChanges, applyChangesOrUnchanged or any wrapper) stands.
- My earlier condition "re-rate G1 HIGH if it is still open when CAP-017 or CAP-020 merges" is now void.

## New in the diff (informational)
- The guard is a backstop, not the user-facing check. If the CAP-017 or CAP-020 validator misses a bad row, the user sees INTERNAL_ERROR, not a user code. That fails closed and leaks nothing (C3).
- Both tickets already require their own row validation with user codes before the store: CAP-017 "refuses unless every row maps and validates", and CAP-020 has the figure and range codes. No action for CAP-015.

## QE I1 (negative and zero figures accepted by schema 1): not a security defect; product rules, already placed
- The store and its read agree, so there is no integrity gap. Schema 1 must keep accepting a negative cash amount, because overdrafts are allowed: CAP-017 criterion 15 and CAP-020 CASH_NEGATIVE are both warnings.
- The sign rules are already in the tickets:
  - CAP-017: the CSV reader (CAP-016) refuses a quantity of 0 or less and a signed cost_basis, and a negative cash amount gives the CASH_NEGATIVE warning;
  - CAP-020: quantity > 0, price > 0, fees >= 0 and amount > 0, decided on the string; a sell to zero removes the row.
- "-0" and "0" are stored as different strings. The output is still deterministic and no figure is at risk.
- Pointer for the later calculator tickets (weights, drift), not CAP-015: a zero or negative total must give a coverage gap or an explicit verdict, never a NaN or an Infinity. INFO, no owner action now.

## QE I3 (origin.account not tied to change.account): security-relevant, LOW, not a CAP-015 blocker
- Why it matters: ADR-0021 rule 7 reads the revision scope of an imported positions proposal from the version's `origin.account`. CAP-017 says the same: "its account scope comes from origin.account in the version bytes". The REVISION_LIMIT of at most 3 FAILs per revision scope is a compliance-gate control.
- Effect of a mismatch, measured in probe P4 (origin Z on a change scoped to A is stored, ok):
  - FAIL verdicts would count against the wrong account scope, which can step around the limit for the real account;
  - the provenance the owner approves would name the wrong account.
  This is a business-logic integrity gap (ASVS V2.3 class), not a data leak.
- Today no caller exists. CAP-017 builds both values from `--account`, so untrusted CSV content cannot set the mismatch unless CAP-017 derives origin.account from the file.
- Manual origins (positions add) have the scope "positions alone", so they are not affected.
- Fix direction (CAP-017 plan): the core refuses an import origin whose account differs from change.account. The check goes in buildScoped with a fixed TypeError, the same pattern as "a row names another account", plus one test. It belongs in the core for the same reason as G1, but it rides with CAP-017, the first import-origin caller, rather than reopening CAP-015.
- Deadline: before CAP-017 merges, or before any other non-test caller passes an import origin to storeScopedVersion, whichever comes first.
- Proposed risk owner: Olger Oeselg (owner). It is LOW, so the Orchestrator may apply the owner's delegation. BA/PM places it in CAP-017.

## QE I2 (extra row fields dropped by serializeVersion)
I agree with QE. It is informational and not a schema escape, because the guard checks the stored bytes. CAP-017 refuses unknown columns upstream if that matters.

## NFRs
- NFR-10: guard refusals leave the book byte-identical (P2, both test files).
- NFR-03: a refusal makes no ledger entry and no commit.
- NFR-14: unchanged, PASS.
- NFR-08: no new import (store.ts adds only a use of parseVersion, which it already imported).
- NFR-01: the stored bytes are canonical (P1).

## Can CAP-015 go to Ready for UAT?
Yes, once all of these hold:
1. CAP-007 is on main, the branch is rebased on it, and the full gate is re-run green. QE's trial merge with a2211f7 shows no shared files and a green merged tree.
2. The Orchestrator records the owner's acceptance of I3 (LOW) under the delegation.

N2, N3, N4, C1, C2, C4, C5 and the G2 CAP-010 carry-forward are already accepted or routed. The Compliance check is recorded (C3 now verified).

Re-review: Security/NFR needs no further review unless the rebase changes src/core/positions/store.ts, src/core/positions/version.ts or src/core/book/writer.ts beyond a clean replay.

Evidence (scratch, not committed):
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15b/probe.test.ts
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15b/probe-out.txt
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15b/vitest.json
