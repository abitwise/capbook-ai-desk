---
id: 20261216T214409Z-software-engineer-observation-301ae6ab
kind: observation
by: software-engineer
at: 2026-12-16T21:44:09.197Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - c8b26f43
supersedes: 
seal: sha256:be268e9bd504ffd47b61799b1edccb045b4a9bd18d42ea25df8cfe519fd5e908
---

Fix for the red macOS leg of hosted run 49901709439 (CAP-153, note 7899f129). Worktree /tmp/capdesk-ci51, branch grugops/ci51-fix, 0aa11cb4 -> **new head c8b26f43**, one commit. Not pushed, merged or rebased. 0 E-lines: the two failing rows are right and unchanged; test lines are only appended.

## Cause: the Orchestrator's reading is right
- Under a read-only `entries/`, `discard` cannot move the damaged entry, then empties it but cannot remove it. `store` renames the new entry onto that empty directory.
- **Linux** rename(2): EACCES when the directory containing newpath is not writable. The store is refused.
- **macOS** rename(2) documents the same (EACCES for "new/.."), but the kernel does not do it. In XNU, `vn_authorize_renamex_with_paths` (bsd/vfs/vfs_subr.c, apple-oss-distributions main, read today): when the target exists and is a directory, the add right is checked on the target itself, and the target's parent is never checked.
- The CI log agrees. E2 and Q6 (no entry yet, read-only parent) pass on macOS, so only replacing an existing directory gets through. Only `store` writes a manifest into an entry, so the hit can only be the newly built entry. No wrong bytes were served.

## Fix (test/helpers/fixture-cache.ts, +13/-11)
- `discard` returns whether the path is gone, by looking at it, not by trusting that no error was thrown.
- When it is not gone, the helper builds, returns the result, logs `corrupt` and does not store. The next call rebuilds on both systems, and the first call with a writable cache clears and stores again.

## Evidence (all on core 0, one run at a time)
- New test, real file system, no mock: `entries/` is read-only while the entry is cleared, and the build callback makes it writable again, so on Linux too the rename would land on the emptied directory. Red without the fix (1 failed, 234 passed), green with it (235/235).
- Scratch copy of the guard file with a rename that acts as macOS does: with the old helper the two CI rows fail with the CI's message (`expected true to be false`), and so does the new test; with the fix all three pass. Three other rows fail in that copy both ways: G3 and Q9 because it is a second importer, A1 because the fake replaces the write trace. The copy is removed.
- At c8b26f43: guard 235/235 with GITHUB_ACTIONS unset and `true`. Other guards: heavy-files 4, heavy-files-qe 3, orphan-tests 26, no-skip 61, invisible-chars 8, root-guard 9, src-layout 151, gate-tier 19. lint, typecheck and build exit 0; prettier --check passes.
- Gate count delta: +1 test in a light file.

## Other Linux-only assumptions looked for
- The other 232 tests of this file passed on that macOS run, among them every other read-only, mode, symlink, hardlink, FIFO and socket case. I found no second one to fix.
- By reading the helper: the other renames go to a new unique name under trash/. Moving a directory that is itself read-only is refused on both systems (XNU asks for the add right on the moved directory). ENOTEMPTY is documented on both. File modes are set by chmod after each copy, not taken from the copy.

## Open
- The macOS result itself is UNKNOWN - verify until a hosted run; I have no Mac. The XNU source read is the main branch, not the exact runner build.
- Not run: the full suite and a gate (the Orchestrator's).
