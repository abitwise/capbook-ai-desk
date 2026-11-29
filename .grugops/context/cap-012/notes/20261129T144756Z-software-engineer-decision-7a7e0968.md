---
id: 20261129T144756Z-software-engineer-decision-7a7e0968
kind: decision
by: software-engineer
at: 2026-11-29T14:47:56.920Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:e33fbf0ec62b50809059252e4fca060a075e9173fec0a3bb754596def3a51a42
---

Software Engineer (senior), subtask cap-012-dev. CAP-012 built to Tech Lead plan 20261129T143135Z-tech-lead-decision-b4a04cb1 (cap-012-tl2), T1-T10, on branch `grugops/ticket-to-pr-CAP-012` cut from local main 63dfea3 (CAP-015 not merged, so group 4 sits in applyChanges per the plan's merge-order rule). Ready for review; not merged, not pushed.

## Branch
Head c0aa96d. Commits on top of 63dfea3:
- d04b005 test(approval): red tests, new files only. Red on 63dfea3: 5 files fail, 39 of 45 runnable tests fail.
- e55b548 test(codes,config): the declared existing-test edits (named in the message as declared changes under cap-012-tl2). Red on 63dfea3: 3 tests.
- 9f83b6a feat(codes): T1, T2.
- e12648c feat(book): T3-T5.
- c0aa96d feat(cli): T6, T9, T10, docs.

Files: exactly the plan's 17 (7 src, 1 doc, 9 test: 2 declared edits, 7 new). No package.json or lock change.

## Declared test edits (test_integrity: block)
- test/core/codes.test.ts: new APPROVAL const; the exact-union test extended 42 -> 45 with APPROVAL in the union, its title extended; one new case (the 3 codes are exit-2 errors, each documented once). Nothing removed or loosened. Note: the 42 -> 45 count and the title are changed lines, not pure additions; the plan's T1 asks for exactly this extension.
- test/core/book/config.test.ts: the line-114 case only, title and expected code CONFIG_INVALID -> APPROVAL_MODE_UNSUPPORTED.
- Every other existing test file is byte-unchanged (git diff main...HEAD --diff-filter=M under test/ lists only these two).

## Gate (worktree, Node 26.12.1, Linux, after rm -rf node_modules dist coverage)
- npm ci: exit 0.
- npm run lint: exit 0 (the eslint config already ignores .claude/).
- npm run typecheck: exit 0.
- npm run build: exit 0.
- npx vitest run --coverage: exit 0, 78 files, 1811 tests passed, 0 skipped; lines 98.33% (threshold 80). approval.ts 100% lines.
- node scripts/check-licences.mjs: exit 0.
- Skip integrity: numPendingTests 0 + numTodoTests 0; skip-integrity.js --skip-count 0: "No findings", exit 0.
- npx prettier --check on all 17 changed files: clean.
- Self-fix attempts used: 0.

## Choices and deviations
- Items channel: the recommended callback shape, `WriteContext.approval = {input, items(changes)}`; writeChangeSet takes the record as an optional 5th argument, so init.ts is unchanged.
- No-input APPROVAL_REQUIRED shape: the plan's default (no file, line or field; fixed message and hint), documented in docs/commands.md Book checks.
- Fixed texts chosen: APPROVAL_NOT_APPLICABLE message "this command takes no approval here"; FLAG_NOT_APPLICABLE (two approvals) "only one approval can be given"; APPROVAL_MODE_UNSUPPORTED "approval_mode is not a supported value". The hints are the plan's.
- Help text: the flag is shown as `--approval-file <f>` so it fits the existing 21-column help layout; docs show `<path>`.
- Test command paths: the gated test command writes policy.yaml and instruments.yaml, and names them as policy and instruments items (deliberately unsorted, so the sort is visible). `--invalid` adds `../outside.yaml` (PATH_REFUSED, group 5).
- Replay helper artifact rule: matches both ADR-0006 readings (strategy.md, strategy-digest.md and profile.md at the root, and reports/{strategy,strategy-digest,profile}/). UNKNOWN - verify, pending Architect gf-arch37. Only `write` ops are checked; a delete has no sha256 to name.
- Extra tests beyond the criteria: approval on init gives APPROVAL_NOT_APPLICABLE; criterion 11 with --profile shows the full order; criterion 17 reversed; a folder on a dry run is never opened; --help lists both flags.
- Security R-a: the gated/approval contract is documented on CommandSpec.gated, CommandArgs.approval and WriteContext.approval. Security R-b: the instruction is shown nowhere. A test checks that stdout and stderr in JSON and text mode never hold it.
- Docs: in the Codes table prettier re-pads every row, because APPROVAL_MODE_UNSUPPORTED widens the Code column.

## Merge order (unchanged from the plan)
- CAP-015 lands first: whoever merges second moves group 4 into onLockedBook and adds T5's applyChangesOrUnchanged rows. codes.test.ts takes the union (49).
- CAP-066 lands first: rebase; the shared file is config.ts checkConfig.
- CAP-065: the second lander keeps CAP-065's line format with escapeValue. Criterion 18's test checks only "contains `result could not be serialised:`" plus the escaped LF.
- The follow-up greps were re-run on the branch and still give: writer calls outside writer.ts only init.ts:176/189; 0 `opensBook: true` in src; loadConfig 3 hits.

Not checked: macOS and Node 24 (CI matrix); the CAP-015, CAP-065 and CAP-066 rebases.
