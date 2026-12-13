---
id: 20261213T224053Z-tech-lead-decision-f9cfdbed
kind: decision
by: tech-lead
at: 2026-12-13T22:40:53.743Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - ADR-0004
  - ADR-0006
  - ADR-0026
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - NFR-01
  - CAP-086
  - CAP-083
  - 20261213T111632Z-architect-design-decision-b360acd6
  - 20261213T223040Z-orchestrator-decision-d6b5bc86
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - 20261213T222830Z-orchestrator-observation-de47744d
  - ready-tl-triage
supersedes: 
seal: sha256:886f46fe37578d677a0d53a1fc01fe88dc85fa69a0f90b66c458d9ed644cea05
---

# Tech Lead plan: CAP-060 Writer and init recovery hardening (task ready-tl-triage)

Plan made at local main 13df09c3 (src, test, vitest.config.ts and package.json identical to batch 46's 633230d0: `git diff --stat 633230d0 13df09c3 -- src test vitest.config.ts package.json` is empty). Read only: the ticket, ADR-0004 (cap-060-arch), Architect note b360acd6, and `src/core/book/{git,writer,versions,doctor,init}.ts`. Nothing was run. Under owner delegation 4e367a7d and routing d6b5bc86.

## Level
**senior**, adapter `grugops-software-engineer-senior`. Sum 10. Size M holds (four small fixes and one helper); no SPLIT_REQUIRED: one PR, 4 src files and 5 new test files.

## Scores
- **F1 = 2.** 9 files: src `git.ts`, `doctor.ts`, `writer.ts`, `versions.ts`; new tests `test/core/book/cap060-gap2.test.ts`, `test/core/book/cap060-gap2-seam.test.ts`, `test/cli/cap060-init-head.test.ts`, `test/core/book/cap060-write-order.test.ts`, `test/core/book/cap060-width.test.ts`. `init.ts` does not change (the check lives in `gitInit`).
- **F2 = 1.** Files, changes and Given/When/Then are named below. Open to the engineer: how the helper shares `headRecord`'s first `ls-tree` read without changing `headRecord`'s contract, and the exact timeout form of the 10(e) seam (follow cap104-qe).
- **F3 = 2.** Tags: data writes (writer order, commit set), security (NFR-14: only ledgered paths staged; the gf-arch67 fail-closed check after the commit, which CAP-104 QE pins).
- **F4 = 1.** New mix of repo patterns: `commitBook`/`headMatches`, `headRecord`, the `Unlisted` refusal of `nextNumber` (CAP-082), the hook and `node:child_process` seam fixtures of `test/core/book/cap104-qe.test.ts`.
- **F5 = 2.** Cross-layer: writer library, the `capdesk init` and `capdesk doctor` CLI, `storeScopedVersion` and `setPolicy`; new fixtures (hooks, mode 0555 folders, planted wide names, a git read seam).
- **F6 = 2.** Shared contract: `writeChangeSet` and `commitBook` serve every writer; `nextNumber` serves the positions store and `setPolicy`; the helper serves step 5 and doctor.
- Rules fired: 6 (sum 8-12: senior), 7 (F3 = 2).

## CAP-060 trigger check (its own scope)
No Profile member, no delete command, no unattended run is added. Not applicable.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-060` from local main; worktree outside the repo; Node 26.13.0 or later.

**T1 Gap 2: the commit set (`src/core/book/git.ts` `commitBook`).** Replay the given entries (`replay`, as `headMatches` does). A scope path whose replayed state is `delete` and which is a real directory on disk (`lstat`: a directory, not a link) is left out of the `add -A -f` list and out of the commit pathspec. Every other path is handled as today. The scope set and `headMatches`'s scope do not shrink (ADR-0004 rejects leaving it out of the check). Never `add` the directory as a whole.
- G/W/T (criterion 1): Given `d` written and committed by a test command, a pre-commit hook exiting 1, when the writer deletes `d`, then exit 1 `GIT_FAILED`; and when the hook is removed and the writer writes `d/x`, then exit 0, exactly 1 new commit, HEAD's tree holds `d/x` and no file `d`, `git status --porcelain` is empty, the next 3 writes (`d/y`, `e`, `d/x` new bytes) each exit 0 and add 1 commit, and doctor lists 0 `UNCOMMITTED` after each.
- G/W/T (criterion 2): Given criterion 1's sequence plus an untracked `d/notes.txt` and a `d/cache.tmp` ignored by `.git/info/exclude`, when the writer writes `d/x`, then exit 0, neither path in `git ls-tree -r HEAD` or `git ls-files`, both byte-identical on disk.

**T2 The shared helper (`src/core/book/git.ts`).** One exported function, suggested name `headDeleteState(root, rel, state) -> "clear" | "held" | "failed"`, per ADR-0004 (cap-060-arch) item 3:
- the first read is the `ls-tree` `headRecord` makes; nothing at `rel` gives `clear`; a failed read gives `failed`; a blob (any mode) or a gitlink gives `held`;
- only for a tree: `gitRead(root, ["ls-tree", "-r", "-z", "--full-tree", "HEAD", "--", rel])`. A failed or timed-out read gives `failed`. `clear` only when there is at least one record and every record is a `blob` whose path bytes equal a path with replayed state `write`; anything else gives `held`;
- compare paths as bytes (Buffer of the UTF-8 ledger path against the record path bytes);
- `headRecord` and `headBlob` do not change; place the helper away from the end of `headBlob` (CAP-086 inserts `headBlobWithin` there).

**T3 `headMatches` (`git.ts`).** For a `delete` state, call the helper: `clear` continues; `held` or `failed` returns false (the existing gf-arch67 pair).

**T4 doctor's `UNCOMMITTED` pass (`src/core/book/doctor.ts`).** For a `delete` state, call the helper with doctor's `state`: `failed` takes the existing path (`gitFailed = true`, the pass's findings dropped, break); `held` pushes `UNCOMMITTED`; `clear` pushes nothing. Write states and the unborn branch keep today's code.
- G/W/T (criterion 10, in `cap060-gap2.test.ts`): (a) a hook that adds the unledgered `d/u`: the writer returns the pair; doctor lists `UNCOMMITTED` at `d`, none at `d/x`. (b) after criterion 1, a hand commit of `d/notes.txt`: doctor lists `UNCOMMITTED` at `d`. (c) after criterion 1, a hook exiting 1 and a delete of `d/x`: exit 1 `GIT_FAILED`, HEAD still holds `d/x`, doctor lists `UNCOMMITTED` at `d` and `d/x`. (d) a hand-committed sibling `dd`: the recovering write exits 0 and doctor lists 0 `UNCOMMITTED`.
- G/W/T (criterion 10(e), in `cap060-gap2-seam.test.ts`): Given a `node:child_process` seam (as `cap104-qe.test.ts`) armed only on the `ls-tree -r` read at `d`, in turn a failure and a timeout, when the writer writes `d/x`, then it returns the pair; and doctor, armed the same after a fault-free recovering write, lists exactly 1 `GIT_FAILED` and 0 `UNCOMMITTED`. Neither throws.

**T5 Gap 3 (`src/core/book/git.ts` `gitInit`).** After today's `rev-parse --git-dir` or `init -q` step succeeds, require both `rev-parse --git-dir` and `symbolic-ref -q HEAD` to succeed. Otherwise return the existing `gitInit` `GIT_FAILED` pair (no new message or hint; nothing of git's output). `init.ts` already calls `gitInit` before it makes `.capdesk/`, so no book file is made.
- G/W/T (criterion 3, `test/cli/cap060-init-head.test.ts`): Given a repo with 1 commit and `.git/HEAD` = `garbage\n`, when `capdesk init --json`, then exit 1, exactly 1 `GIT_FAILED` with no `garbage` in message or hint, none of the criterion 3 paths exists, `.git/HEAD` byte-identical; after HEAD is restored the commit and `for-each-ref` output equal the saved ones, and a second init exits 2 `INIT_TARGET_NOT_EMPTY`.
- G/W/T (criterion 4): the same with no commit and no ref: exit 1, 1 `GIT_FAILED`, no book file, HEAD byte-identical.

**T6 N2: write order (`src/core/book/writer.ts` `writeChangeSet`).** The write loop runs the `IMMUTABLE` paths first, then the rest, each group in code-unit order. `files` (the ledger entry) stays in `order`. Nothing else changes.
- G/W/T (criterion 6, `cap060-write-order.test.ts`): Given head V1 and `positions/` at mode 0555, when `storeScopedVersion` stores a different change, then `EACCES` is thrown, `state.yaml` byte-identical, the NFR-10 snapshot unchanged, no `.capdesk/lock`, no `*.capdesk-tmp`; and at mode 0755 the same store returns `ok: true`, `state.yaml` names the new id, +1 ledger line, +1 commit.
- G/W/T (criterion 7 (i) to (iii)): with a fault on the `IMMUTABLE` write, each non-`IMMUTABLE` path is byte-identical or still absent, no ledger entry, no commit; with no fault, `ok: true` and `files` in code-unit order. For (i) and (iii) the ledger line equals a literal captured at the base for the same inputs and clock (capture in a throwaway `git worktree add` at the base, never `git stash`; the note records the capture).

**T7 N3: the width bound (`src/core/book/versions.ts` `nextNumber`).** Export `VERSION_DIGITS_MAX = 32`. A candidate whose number has more than 32 digits, or a next number that would have more than 32, returns the `Unlisted` shape with exactly 1 `fileModified("<kind>/<name>", <fixed ASCII message>)` naming the planted (or the highest) file. `VERSION_NAME` and `candidates` do not change, so no reader other than the store and `setPolicy` moves.
- **Why D = 32, not Security's example 18:** `test/core/book/versions.test.ts:448-450` pins `nextNumber` widening from 20 nines to 21 digits. Any D of 21 or more keeps that merged line unedited, so there is no E-line. 32 + 22 = 54 bytes per name and about 80 bytes for the writer's temp name, far under 255, and a short Windows path.
- G/W/T (criterion 8, `cap060-width.test.ts`): Given head V1 and a ledgered, committed `positions/` file named 233 nines + `-0123456789abcdef.yaml`, when `storeScopedVersion` stores a change, then nothing is thrown, `ok: false` with exactly 1 `FILE_MODIFIED` whose `file` is that path and whose message is fixed ASCII, the snapshot unchanged, no lock; after the file is removed the store writes `positions/0002-<id16>.yaml`.
- G/W/T (criterion 9): rows (i) 32 digits gives `ok: true` with number n + 1 in 32 digits; (ii) 32 nines and (iii) 33 digits give 1 `FILE_MODIFIED` naming the file and an unchanged snapshot; (ii) and (iii) also through `setPolicy` for `policy/`. D comes from the exported constant.

**T8 No regression (criterion 5), single-file runs of light files only** after the change: `writer-qe.test.ts`, `writer-qe-gaps.test.ts`, `writer-qe2.test.ts`, `writer.test.ts`, `cap104-qe.test.ts`, `git-read.test.ts`, `git.test.ts`, `versions.test.ts`, `test/core/positions/cap015-qe.test.ts`, `cap015-qe2.test.ts`, `test/core/policy/*.test.ts`, `test/cli/doctor.test.ts`, `test/cli/init*.test.ts`. The heavy files that call `nextNumber` (`cap074-qe.test.ts`, `parse-work-write.test.ts`) are covered by the gate run; do not run them alone (a heavy-file run needs the suite lock).

Each new test is seen red at the base first (single-file runs in a throwaway worktree at the base, no `git stash`).

## E-lines (existing-test edits)
**0 planned.** D = 32 avoids the one found (`versions.test.ts:448-450`). Searched for a test that pins N2's old write order: `chmodSync`/mode 0555 and `renameSync`/`capdesk-tmp` users across test/ (about 20 files), none fault the second write of a change set by order. The Architect's `UNKNOWN - verify` (a merged test with a HEAD tree of ledgered writes only at a deleted path): none found; no test outside cap104-qe makes a tree at a deleted path, and cap104-qe's holds the unledgered `d.txt/t`. If a merged line moves anyway, the engineer stops and reports: it needs Security/NFR's agreement (criterion 5) and the owner's name.

## Local runs (case A, the AGENTS.md limits)
- **Suite-lock runs: 2, both at the candidate** (the gate form, then `npm test -- --maxWorkers=1`), about 90 min of one hold. At most one more pair after a red run (4 in all), then stop.
- **0 at the base:** base counts 340 files, 9084 tests, N = 0 from the batch 46 gate (Orchestrator note de47744d) on a code-identical tree. The Orchestrator confirms that reuse before dispatch.
- Single-file light runs need no lock; every vitest run is under `taskset -c 0`.
- Case B (no local runs): the Orchestrator does not dispatch.

## Overlap with in-flight branches
- **CAP-086** (cefeeb2b, In UAT): edits `git.ts` (adds `headBlobWithin` after `headBlob`) and `writer.ts` (`onLocked`, `adoptPaths`). CAP-060 edits other functions of both files (`commitBook`, `headMatches`, `gitInit`, a new helper; `writeChangeSet`). Textual only. Whichever merges second merges forward; adopt writes go through the same commit path, so its tests are in the second gate.
- **CAP-083** (planned tonight): adds an export in `versions.ts` beside `readCandidates`; CAP-060 edits `nextNumber`. Separate hunks.
- CAP-128 and CAP-023: no shared file.

## Dropped
- A new error code, message, hint or stored format (the init check reuses `gitInit`'s pair).
- Changing `VERSION_NAME`, `candidates` or any reader other than `nextNumber`.
- A `tree` state in `headRecord`/`headBlob` (ADR-0004 rejects it).
- Reading blob bytes in the helper (ADR-0004 rejects it).
- Tests for the reverse type change (BA/PM measured it does not jam).
- Repairing a corrupt HEAD or a head that names a missing version.

## Floor (never cut)
- Only ledgered paths are staged or committed (criterion 2, NFR-14).
- A failed or timed-out read never passes (criterion 10(e)).
- No half-made book on a git fault (criteria 3 and 4).
- Fixed message and hint text, no git output and no absolute path (NFR-14).
- The ledger bytes of a store are unchanged by the write order (NFR-01).
