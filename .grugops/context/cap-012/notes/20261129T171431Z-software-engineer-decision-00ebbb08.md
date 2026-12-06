---
id: 20261129T171431Z-software-engineer-decision-00ebbb08
kind: decision
by: software-engineer
at: 2026-11-29T17:14:31.384Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-015
  - CAP-065
  - CAP-066
supersedes: 
seal: sha256:d4e7f06bee17f53898a74157cf11c2665b912faa986ea00f27cfc04bfa1aa3bb
---

Software Engineer (senior), subtask cap-012-rb: CAP-012 rebased onto local main 58227f0 for Security/NFR merge conditions M1-M3 (note 20261129T150532Z-security-nfr-decision-431fd29b, applied by 20261129T150612Z-orchestrator-decision-4cc245de), plus the gf-arch37 replay fold-in. Nothing pushed, main untouched, board/tickets/queue not edited.

## Branch
grugops/ticket-to-pr-CAP-012: was 68531b6 on 63dfea3; now dd7c61f854517710dbb307f08ebaf233569be1bb on 58227f0. Commits (oldest first; the first 6 keep their messages):
- be0f3e6 test(approval): red acceptance and unit tests (was d04b005)
- 173530a test(codes,config): declared existing-test edits (was e55b548)
- b39b606 feat(codes): register the approval codes (was 9f83b6a)
- 9652888 feat(book): approval check in writer group 4 (was e12648c)
- 9341306 feat(cli): --approval / --approval-file; --json fallback line (was c0aa96d)
- 3405924 test(approval): QE break tests (was 68531b6)
- 40634d5 test(book): M1 rows, new file test/core/book/writer-approval-unchanged.test.ts
- dd7c61f test(approval): replay helper artifact paths per ADR-0006 gf-arch37

## Conflicts and how each was resolved
1. test/core/codes.test.ts (173530a): main has CAP-015's 4 codes (46). I kept CAP-015's union and its own "has the CAP-015 codes..." case byte-intact, added APPROVAL to the union, set the count to 49 and appended CAP-012's approval case. This is still the one declared additive edit.
2. src/core/codes.ts (b39b606): kept both blocks, the CAP-015 codes then the 3 APPROVAL codes.
3. docs/commands.md (b39b606): took main's Codes table, inserted the 3 APPROVAL_* rows at the top (code-unit order), then ran prettier to re-pad.
4. src/core/book/writer.ts (9652888), M1: see below.
5. src/cli/main.ts (9341306), M2: see below.
config.ts merged with no conflict (M3).

## M1: PASS
- src/core/book/writer.ts:261-291 onLockedBook: loadConfig, then group 4 at :279-286 (readInstruction(ctx.approval.input) when ctx.approval is present), then `step(loaded.config, warnings, instruction)` at :287. step gets the checked instruction. writeBuilt (:293-321) builds the record with buildApproval after the build and passes it to writeChangeSet. applyChanges (:324-331) and applyChangesOrUnchanged (:339-354) both pass the instruction through, and storeScopedVersion (src/core/positions/store.ts:45) calls applyChangesOrUnchanged with the caller's ctx, so all three writers run the check.
- Tests in test/core/book/writer-approval-unchanged.test.ts (new file, 5/5 pass):
  - "gated, no approval, a build that answers unchanged: exactly APPROVAL_REQUIRED, not NO_CHANGE; no entry": the build is never called and the book is byte-identical.
  - "gated with an approval, a build that answers unchanged: NO_CHANGE and no entry".
  - "a blank instruction is refused before the build, as in applyChanges".
  - storeScopedVersion is reachable from a test: "gated with no approval: exactly APPROVAL_REQUIRED and the book byte-identical", and "gated with an approval: stores the version and records the instruction in its entry".
- The existing T5 rows in test/core/book/writer-approval.test.ts (applyChanges) still pass unedited.

## M2: PASS
- src/cli/main.ts:666 is now `stderr += \`  error: result could not be serialised: ${escapeValue(thrown)}\n\`;`, with the JSON message unchanged at :662.
- CAP-065 tests pass unedited: test/cli/stderr-lines.test.ts "a serialisation failure: the JSON message is exact; stderr is one `  error: ` line" (:246), and test/cli/stderr-lines-qe.test.ts (:359 /^ {2}error: result could not be serialised: /).
- CAP-012 criterion 18 passes: test/cli/serialise-escape.test.ts "exits 1 with exactly INTERNAL_ERROR; one escaped stderr line, no forged line".

## M3: PASS, with one deviation on the code count
- src/core/book/config.ts:118-127: the approval_mode branch sits inside checkConfig's issue loop, after the dispatch branch. Its problems go through the same sort and the CHECK_ERRORS_MAX cap. CAP-066's cutKey path for unknown keys is untouched.
- CAP-066 tests pass unedited: test/core/book/config-bounds.test.ts, config-bounds-qe.test.ts, test/cli/config-bounds.test.ts, config-bounds-qe.test.ts.
- config.test.ts differs from 58227f0 only in the line-114 case: the title, and CONFIG_INVALID changed to APPROVAL_MODE_UNSUPPORTED.
- Deviation: the codes count is 49, not 45. CAP-015, on main, added 4 codes (FILE_MODIFIED, FILE_MISSING, NO_CHANGE, AS_OF_BEFORE_HEAD), and main asserts 46. 46 + 3 approval codes = 49. codes.test.ts 10/10 pass.

## Folded in (gf-arch37 item 1)
- test/helpers/ledger-replay.ts: ARTIFACT is now /^(strategy\.md|reports\/(strategy-digest|profile)\/[^/]+)$/. The UNKNOWN - verify comment is replaced by a pointer to ADR-0006 (gf-arch37).
- New test/helpers/ledger-replay-arch37.test.ts (6/6):
  - reports/strategy-digest/<as-of>-<NNNN>.md and reports/profile/<as-of>-<NNNN>.md are each reported without an approval and not reported with their artifact item;
  - strategy.md stays gated;
  - a root profile.md or strategy-digest.md is not gated;
  - reports/strategy/ is not gated.
- The existing ledger-replay.test.ts and ledger-replay-qe.test.ts pass unedited.

## Test integrity vs 58227f0
`git diff --diff-filter=M 58227f0 HEAD -- test` lists exactly 2 files:
- test/core/book/config.test.ts (+2/-2): the line-114 case.
- test/core/codes.test.ts (+23/-3): APPROVAL const; union title, list and count 46->49; the new approval case. CAP-015's case is unchanged.
Every other file that existed at 58227f0 is byte-unchanged. 11 test/helper files are added (the 9 from CAP-012 plus the 2 new ones). Nothing is deleted.

## Gate (worktree, HEAD dd7c61f, Node, Linux)
- npm ci: ok.
- lint: 0 problems.
- typecheck: ok.
- build: ok.
- npx vitest run --coverage: 97 files, 2185/2185 passed, 0 skipped, exit 0, single run with no timeouts. All-files coverage: 97.68 stmts, 93.89 branch, 100 funcs, 98.39 lines.
- check-licences: ok.
- prettier --check on every file changed vs main: clean.
- skip-integrity --skip-count 0: No findings.

Not checked: I did not show the M1 rows failing on a writer without the onLockedBook placement. They go through applyChangesOrUnchanged only, which had no approval check before. macOS and Node 24 remain UNKNOWN - verify (CI). A delta QE and a Security re-check on dd7c61f are still due per the Orchestrator plan.
