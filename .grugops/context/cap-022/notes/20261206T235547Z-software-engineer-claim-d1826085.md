---
id: 20261206T235547Z-software-engineer-claim-d1826085
kind: claim
by: software-engineer
at: 2026-12-06T23:55:47.968Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:17a204210f40e4fa4e984712791865c25def86cb01eb9f7660290845a4054b40
---

# cap-022-r3 done: R-022-2 fix (T1), criterion 33 test (T2), merge of local main (T3), gate green

Software Engineer (mid), subtask cap-022-r3, 2026-12-06. Brief: Orchestrator 4f35b6cf. Plan: Tech Lead e9f9a22b. Criterion: CAP-022 criterion 33 (BA/PM 19e020d9). Owner decision: d21d5905. Worktree /tmp/capdesk-cap022, branch grugops/ticket-to-pr-CAP-022. Nothing pushed; main untouched.

## Head and commits (on top of c0900a97)
- Head: 5636c17e (node v26.12.1, npm 11.20.0, Linux).
- 52d272f7 fix(core): T1, src/core/prices/file.ts only (+29 -6 lines): readPricesFile keeps its signature and its readBookFile locate and now calls the private pricesFrom(date, read, maxBytes), which holds the unchanged reading table (the "Never decoded or parsed." comment kept); readLatestPrices reads each date with pricesFrom(date, readListedFile(root, "prices", `${date}.yaml`, VERSION_FILE_MAX_BYTES), ...) from the one listing; docstring updated. prices set, readBookFile and compute/command.ts unchanged. Prettier, eslint, tsc clean.
- 0d23098f test(core): T2, new test/core/compute/prices-listing-once.test.ts (the Tech Lead prototype, unchanged in logic): 64 dated files vs 1 file; asserts ok, prices/ listed exactly 1 time, total readdirSync equal to the 1-file book's, latest close "64.00". Red at c0900a97 ("expected 65 to be 1"), green on the fix. Wall time never asserted.
- 225cc9a5 chore(merge): T3, merge commit (parents 0d23098f and 66365c9e, local main with CAP-017). Not a rebase, so the QE-verified commits keep their ids. Exactly the 5 predicted conflicts, all kept both sides: src/core/codes.ts (CAP-017 block, then WEIGHTS_UNAVAILABLE, so the warning order ends CASH_NEGATIVE, WEIGHTS_UNAVAILABLE); src/cli/commands.ts (both helper blocks, positions import then compute; DEFAULT_COMMANDS ends positionsImportCommand, computeCommand); docs/commands.md (positions import section, then compute section); test/core/codes.test.ts and test/cli/book.test.ts (below). main had moved past 66365c9e only by planning/state files (claim, board, ticket), nothing in src, test or docs, so 66365c9e is the merged base as briefed.
- 5636c17e test(core): deviation from the plan, see below: a 60 s timeout on the T2 test.

## Deviation from the plan (one)
The T2 test timed out in the first gate run: 7.4 s against vitest's 5 s default under gate coverage and a parallel load (the Tech Lead measured 2.7 s without coverage). It writes about 65 book files and runs compute twice. I gave that one `it` a 60 s timeout (`}, 60_000);`, precedent: test/core/book/config-bounds-qe.test.ts:253 uses 20_000). It is a kill bound, not a time assertion; the listing count is still the only assertion. The test file is new, so this is not an existing-test edit.

## Gate (AGENTS.md CI order, one clean run at head 5636c17e; the run at 225cc9a5 before the fix is listed too)
Run at 5636c17e (valid):
- npm run lint: exit 0
- npm run typecheck: exit 0
- npm run build: exit 0
- Gate vitest (CAP-099 form: timeout -s KILL 1500, --max-old-space-size=4096, --coverage --coverage.reportOnFailure=true, default + ./test/helpers/skip-guard.ts + json reporters, no filter): exit 0; 8770 passed of 8770, 317 of 317 files, 788 s.
- N (numPendingTests + numTodoTests from the json): 0; no skip-guard line.
- Skip registry check (tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0): exit 0.
- npm test alone: exit 0; 8770 of 8770, 317 files.
- node scripts/check-licences.mjs: exit 0 (check-licences: ok).
- Coverage (same in both vitest runs): statements 98.16% (3951/4025), branches 94.69% (2908/3071), functions 98.93% (653/660), lines 98.69% (3488/3534). src/core/prices/file.ts: 100 / 95 / 100 / 100 (uncovered branches at lines 115 and 187).
- npm audit (CI step): not run, it needs the network and is not in the AGENTS.md gate. UNKNOWN - verify.
Run at 225cc9a5 (before the timeout fix): lint 0, typecheck 0, build 0, gate vitest exit 1, 8769 of 8770 (the only failure: the T2 test, TestTimeoutError 5000 ms), N 0, registry check exit 0. Its follow-on npm test was cut off by me (I started the second run while it was still going, then stopped every process; no concurrent run counted). Only the 5636c17e run is the record.
No process of mine is left running.

## Declared edits to existing test files (re-derived at the merged tree 225cc9a5; both await the owner's sign-off by name before CAP-022 merges)
The line numbers equal the Tech Lead's e9f9a22b numbers exactly. Each is a pure addition, or a change of the count and the title, to a test that CAP-017 also edits; the reason for all five E-1 lines is that CAP-022 registers one new code, WEIGHTS_UNAVAILABLE (ADR-0017 decision 9), so the registry pin moves from 77 to 78.

E-1, test/core/codes.test.ts:
- :134-135 (after CAP-017's const CAP017, :121-133). Old: none. New: `// compute (CAP-022): WEIGHTS_UNAVAILABLE (ADR-0017 decision 9). One warning.` and `const CAP022 = ["WEIGHTS_UNAVAILABLE"];`. Why: the registry test unions the per-ticket code lists.
- :169, title end. Old: `..., the 2 CAP-021 codes and the 9 CAP-017 codes", () => {`. New: `..., the 2 CAP-021 codes, the 9 CAP-017 codes and the WEIGHTS_UNAVAILABLE code", () => {`. Why: the title names its parts.
- :179. Old: `expect(keys).toHaveLength(77);`. New: `expect(keys).toHaveLength(78);`. Why: one new code.
- :195, after `...CAP017,`. Old: none. New: `...CAP022,`. Why: the sorted union must equal the registry keys.
- :395, after `"CASH_NEGATIVE",` in the warnings list. Old: none. New: `"WEIGHTS_UNAVAILABLE",`. Why: the registry-order list of warnings (CAP-017's CASH_NEGATIVE first, then ours).
- Not an edit: CAP-022's own new test "CAP-022 criterion 21: ..." (:419 on) is a new test, already on the branch.
E-4, test/cli/book.test.ts:
- :188, after `["positions import", true, [true, false]],` (:187). Old: none. New: `["compute", true, false],`. Why: the pinned DEFAULT_COMMANDS list gains `compute` (mutates false, no gate). The PROFILE_DENIED mutates list is unchanged: compute does not mutate.

Already-signed lines on the branch, not touched by me (confirmed by `git diff c0900a97 HEAD`, empty for them): E-2 test/determinism/helper.test.ts (:28-30, :36-38, :51); E-3 test/cli/contract.test.ts (`// About 135 spawns: 5 matrix runs of 24 and 15 single runs.`); check.test.ts :401 (`... until then any excess cash is reported as a breach`). Other modified existing test files in the diff against 66365c9e (test/core/model/date.test.ts, num.test.ts, test/core/prices/file.test.ts, test/helpers/determinism.ts) were already on the branch at c0900a97 and are unchanged by me; they are not in the list I was given, so I flag them for the Orchestrator to confirm against the earlier sign-offs. UNKNOWN - verify.
Beyond these, I edited no existing test file.

## Not checked
- The Security/NFR delta on R-022-2 and QE criteria 17, 30 and 33 are next and not mine. Timing: I did not re-measure the 1000/3650/7300-file times; the Tech Lead's table stands as indicative.
- The merged docs/commands.md is not prettier-clean, as before (no .prettierignore, AGENTS.md); no other check on it was run beyond the codes.test.ts docs-table cases in the gate.
