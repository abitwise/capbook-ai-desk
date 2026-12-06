---
id: 20261129T111121Z-software-engineer-observation-6d020053
kind: observation
by: software-engineer
at: 2026-11-29T11:11:21.464Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - FEAT-003
  - CAP-007
  - ADR-0004
  - ADR-0006
  - ADR-0014
  - ADR-0026
  - NFR-01
  - NFR-10
  - NFR-14
  - grugops/ticket-to-pr-CAP-015-r3
  - 3bf0359
  - acfd594
  - src/core/book/writer.ts
  - src/core/positions/store.ts
  - src/core/codes.ts
  - docs/commands.md
  - src/core/book/versions.ts
  - src/core/positions/version.ts
  - test/core/book/writer-unchanged.test.ts
  - test/core/positions/store.test.ts
  - test/core/codes.test.ts
  - 20261128T234714Z-tech-lead-decision-36c74e48
  - 20261129T104645Z-software-engineer-failed-attempt-05ea8f44
supersedes: 
seal: sha256:f5f643a8f879b9da3d264b1689a98762ec6be7b3300e9be6457b58e5cd38e4e1
---

Software Engineer (senior), subtask cap-015-dev2: tasks T5 to T7 of the Tech Lead plan (note 20261128T234714Z-tech-lead-decision-36c74e48), stacked on CAP-007's catch-up merge acfd594. Done. No PR: it opens after CAP-007 merges to main and this work is rebased on main.

## Base, head and branch
- Base: acfd594 (CAP-007 merge of local main afbe11c; CAP-055 included).
- Head: 3bf0359. Not pushed. Main and the CAP-007 branch were not touched.
- Commits on acfd594 (T1-T4 rebased from 0f088ab with no conflict; T5-T7 new):
  - 16a237e test(core): RED tests T1-T4 (was 1212e67)
  - 94d98fd feat(core): T1-T4 (was 0f088ab)
  - 9e789b4 test(core): RED tests T5-T7
  - 3bf0359 feat(core): T5-T7 and the round-1 shortcuts closed
- BRANCH REF NOT MOVED. grugops/ticket-to-pr-CAP-015 is checked out in the stale round-1 worktree .claude/worktrees/agent-ab04ec8c7c9dcc38b (unlocked, at 0f088ab), so git refuses to switch to it from another worktree. I did not touch that worktree. The work is on local branch grugops/ticket-to-pr-CAP-015-r3 at 3bf0359. ACTION for the Orchestrator: remove that worktree, then point grugops/ticket-to-pr-CAP-015 at 3bf0359 (`git branch -f`; not a fast-forward, because the rebase rewrote T1-T4), or keep the -r3 name.
- CAP-007 moved during this round: grugops/ticket-to-pr-CAP-007 is now d3a2bba, which adds one QE file on acfd594 (test/cli/merge-escape-book-qe4.test.ts, 225 lines). There is no overlap with this work. The rebase on main after CAP-007 merges is still owed.

## Tasks done
- T1-T4 on the new base: fully green before T5 (1485/1485 = CAP-007's 1379 + 106), with no edit.
- T5 src/core/book/writer.ts: `BuildOrUnchanged`, `NO_CHANGE` (warning, fixed message "no change; nothing was written", exported for CAP-010) and `applyChangesOrUnchanged(root, ctx, build)`. On `unchanged` it writes no file and no ledger entry, makes no git call, and appends the warning after the lock's warnings. `applyChanges` keeps its exact signature and step order. The two share a private `onLockedBook` (profile, lock, config, release; it keeps the CAP-009 step 2a comment) and `writeBuilt`. No existing writer, lock or book test was edited. CAP-007's writer API fit the plan with no change.
- T6 src/core/positions/store.ts: `storeScopedVersion(root, ctx, change)` returns `{ok, id?, file?, errors?, warnings, data?}`. Under the lock it runs readHeads, then readVersion and parseVersion of the head, then buildScoped. The change set is `positions/<nextNumber>-<id16>.yaml` plus state.yaml (`policy` kept, `positions` = the new id). Any read error stops it, with `data.missing` passed through on FILE_MISSING.
- T7: src/core/codes.ts adds FILE_MODIFIED, FILE_MISSING and AS_OF_BEFORE_HEAD (error, exit 2) and NO_CHANGE (warning). None was already registered on acfd594. docs/commands.md gets 4 rows in code-unit order. test/core/codes.test.ts gets a CAP015 list, the exact count goes from 42 to 46, and the warning list gains NO_CHANGE. The test was extended only; no assertion was loosened.
- Round-1 shortcuts closed: readHeads and parseVersion call CAP-007's parseBook. The ParseYaml parameter and the test stand-in parseYaml are gone, and the T1-T4 tests call parseBook (call-site edits only). VersionReadCode and AsOfBeforeHeadCode are now Extract<ErrorCode, ...>. HeadsResult and VersionResult refusals are typed as a non-empty list (VersionProblems), so the store passes them on as Errors with no cast.

## Acceptance criteria and the test that proves each
- c1 stored: test/core/positions/store.test.ts "criterion 1". V1 holds A and B from two scoped stores, then a store is scoped to A. B's rows, cash and accounts entry are deep-equal, and B's serialised list items are the same text in both files (3 blocks). `parent` = the old head, state.yaml `positions` = the new id, 1 ledger entry writing exactly [.capdesk/state.yaml, the version file], and 1 commit. The pure half is in version.test.ts (round 1).
- c2: store.test.ts "criterion 2". applyChanges with different bytes at a stored version path gives FILE_IMMUTABLE with `file` that path, CODES exit 2, and the file unchanged.
- c3 (head and parent): versions.test.ts (round 1), plus store.test.ts "a changed byte in the head file": exactly 1 FILE_MODIFIED naming it, no data, and the full NFR-10 snapshot unchanged (files, git HEAD, commit count).
- c5: store.test.ts "criterion 5" (twice). An identical change gives exactly `{ok: true, warnings: [NO_CHANGE]}`, no new file under positions/, the same ledger length, the snapshot unchanged and the same git HEAD. "12.50" against "12.5" stores a 3rd version with no warning. writer-unchanged.test.ts proves the writer half: entry null, the lock held during the build and released after, the warning after LOCK_BROKEN.
- c6: store.test.ts "criterion 6". An earlier as-of gives exactly AS_OF_BEFORE_HEAD (field as-of, the plan's message and hint), CODES exit 2, and the snapshot unchanged.
- c7: store.test.ts "criterion 7". `NO` and X+U+202E+U+200B+U+0085+Y are stored through the writer and parsed back with parseBook (ADR-0001 options): the account ids are exact in accounts, positions and origin, none of the three code points is raw, and `"account": "NO"` is double-quoted. The serialiser golden is in version.test.ts (round 1).
- c12 (library form): versions.test.ts (round 1). The store adds the head FILE_MISSING case: field positions, data.missing.positions = the id, exactly 1 error, snapshot unchanged.
- c14 (library form): diff.test.ts (round 1).
- Also: init's state.yaml bytes equal stateYaml({policy: null, positions: null}) (the round-1 UNKNOWN is now verified). The second store is numbered 0002 after 0001. The policy head is kept when the positions head moves.

## Gate on head 3bf0359 (Linux, Node from the worktree)
- npm ci: ok. npm run lint (eslint .): exit 0. The plain command did not run out of memory, so no ignore pattern was needed.
- npm run typecheck: exit 0.
- npm test (vitest run --coverage): 71 files, 1502 passed, 0 failed. All files: lines 97.99%. store.ts lines 100%, writer.ts 97.72%, versions.ts 94.8%.
- npm run build: exit 0.
- vitest JSON: 1502 total, 1502 passed, 0 failed, 0 pending, 0 todo, so the skip count N = 0.
- node scripts/check-licences.mjs: ok.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: no findings.
- prettier --check on the 17 changed files: clean.
- Escape-set scan of the 17 changed files against dist ESCAPE_SET: 0 lines. Every changed file is pure ASCII.
- `git diff acfd594 HEAD -- test/`: only new files plus the codes.test.ts extension.
- ADR-0002 rule 2: the touched src/core files have no process.*, no clock and no node:util. The CAP-056 import-boundary test passes.
- No dependency change: package.json and package-lock.json are untouched.

## Deviations from the plan
- docs/commands.md: the FILE_* Commands cell reads "`doctor`; every command that reads a head or a stored version". The "(ADR-0006 gf-arch22)" reference moved to the Source column ("ADR-0026 (gf-arch22), ADR-0006" and "..., ADR-0004"). Reason: this keeps the cell inside the existing column width, so prettier does not re-pad all 46 rows.
- I added a small T5 test file (test/core/book/writer-unchanged.test.ts). The plan listed no T5 test file, but every changed behaviour needs a test.
- One line in test/core/positions/version.test.ts was re-wrapped by prettier on this base (`more.cash = [...]`). It is formatting only.

## Left before the PR
- The Orchestrator moves grugops/ticket-to-pr-CAP-015 to 3bf0359 (see above).
- CAP-007 finishes its QE delta (d3a2bba) and Security delta, then merges to main. If either asks for a fix, rebase again.
- Rebase on main, re-run the full gate, then open the PR.

Not checked: macOS (the FIFO, symlink and O_NOFOLLOW tests and the git store tests ran on Linux only). The stale worktree's working tree was not inspected (git refuses cross-worktree commands here).
