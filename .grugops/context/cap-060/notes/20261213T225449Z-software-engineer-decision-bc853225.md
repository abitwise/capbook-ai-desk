---
id: 20261213T225449Z-software-engineer-decision-bc853225
kind: decision
by: software-engineer
at: 2026-12-13T22:54:49.218Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-dev
  - f9cfdbed
  - 3f61f0af
  - ADR-0004
  - NFR-14
  - NFR-01
  - d6952244
supersedes: 
seal: sha256:d7bb6c6935dd5983792e6441c36ea9b15ec6158e9ea0f47bdd5a13bba092fcc4
---

# CAP-060 implementation choices (cap060-dev, senior)

Candidate: branch `grugops/ticket-to-pr-CAP-060` at d6952244, cut from local main f71365a0, worktree /tmp/capdesk-cap060. Plan f9cfdbed followed; deviations below.

1. **Helper read sharing (plan F2 open item).** `headRecord`'s `ls-tree` parse moved into a private `headEntry(root, rel)` that returns the record with its type; `headRecord` now maps it exactly as before (non-blob `other`, non-hex id `failed`, same order). `headRecord`/`headBlob` contracts and `git-read.test.ts` unchanged. New exported `headDeleteState(root, rel, state) -> "clear" | "held" | "failed"` sits right after `headRecord`, before `headBlob`, away from CAP-086's `headBlobWithin` insert point. The `-r` read runs only when the first record is a `tree`. Path compare: record bytes decoded as UTF-8, looked up in the replayed state, then re-encoded and compared as bytes (a non-UTF-8 name never matches). A malformed `-r` record (no tab) is `failed`; an empty `-r` listing is `held`.
2. **Doctor.** Write states keep `headBlob`; delete states use the helper (`failed` -> existing GIT_FAILED path, `held` -> UNCOMMITTED, `clear` -> nothing). Side effect: a blob at a deleted path is now `held` without a `cat-file`, so a cat-file fault there no longer turns into GIT_FAILED (it is UNCOMMITTED). Within ADR-0004 (cap-060-arch) item 3.
3. **Gap 2.** `commitBook` filters `listedPaths` (a scope path whose replayed state is `delete` and which `lstat` finds a directory) out of the stage reads, `add` and commit pathspec; `paths` passed to `headMatches` is unchanged.
4. **Gap 3.** `gitInit` = (rev-parse --git-dir OR init -q) AND rev-parse --git-dir AND symbolic-ref -q HEAD; same fixed pair. A detached HEAD cannot reach `gitInit` (a resolvable HEAD is history, refused earlier as INIT_TARGET_NOT_EMPTY).
5. **N3 messages.** Fixed ASCII built from the constant: "the version number has more than 32 digits" (planted wide candidate, names it) and "the next version number would have more than 32 digits" (names the highest file). Existing HINT_MODIFIED hint.
6. **Deviation, criteria 8/9 fixture.** The plant is ledgered with `recordHandEdit` and committed by hand with git, not through the writer: the writer's temp name `.<255-byte name>.<pid>.capdesk-tmp` is itself ENAMETOOLONG, so the 233-nine file cannot be written by the writer. Same ledgered+committed state the ticket asks for.
7. **Criterion 7 literals.** LINE_I and LINE_III captured on base f71365a0 in the same worktree before any src change (fault-free paths only, a temp copy of the test file, deleted after; no git stash). Raw lines kept in the scratch dir cap060-dev/line_i.txt, line_iii.txt.
8. **E-lines: 0.** No existing test was edited.
