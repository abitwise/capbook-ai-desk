---
id: 20261216T214459Z-software-engineer-decision-5d671573
kind: decision
by: software-engineer
at: 2026-12-16T21:44:59.209Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - c8b26f43
supersedes: 
seal: sha256:9e6569ac35ce3a9dca8fe22ee0d6efa10d542734ebf098288549d96a3c72e45e
---

Review: pass
Commit: c8b26f434055ac431d18b7f3fa42c744b944406e

Scope: `git diff 0aa11cb4..c8b26f43`, two files; the guard is appended only. By reading only: I ran nothing, because the T2 gate is using the worktree.

Changes asked for: none.

What I checked (test/helpers/fixture-cache.ts)
- `discard` looks at the path at the end and does not trust that no error was thrown. Moved to trash/: gone. Move refused but removed (for example trash/ is a file): gone. Already gone (another process evicted it): the move fails, the forced remove does nothing, gone. Partly removed or only emptied: still there, so not cleared. Target is a file: moved or removed like a directory. Target is a symlink: only the link is moved or removed, never what it points to; if the link cannot be removed it counts as still there.
- Stores: the store is skipped only when the damaged path is still there after the clear. In a plain miss, and after a successful clear, `cleared` is true and the store runs as before. If another process puts a good entry there between the move and the look, the store is skipped and that entry stays, which is what the store already does when it loses the rename.
- Result: every non-hit path still returns the result just built, after the same output checks. The log still says `corrupt` in the skipped case.
- Callers: `discard` has one caller, line 654. evict() and housekeep() do not use it.
- The two F1 rows that failed on macOS: the store is now never tried there, so the next call finds the emptied entry, calls it corrupt and builds again, as the rows expect.
- New test: on Linux it makes entries/ writable during the build, so without the fix the store would fill the emptied entry, and both the empty-entry check and the hit list would fail. That agrees with the engineer's recorded red run (1 failed, 234 passed). With the fix the third call clears and stores, and the fourth hits.
- Clean-up: entries/ is the only directory made read-only, and the `finally` restores it even if the check inside the build throws.

LOW remark (does not block)
- Line 463: existsSync also answers false when the path cannot be looked up (entries/ loses its search permission in mid-call), or when a link that cannot be removed has lost its target. `discard` would then say "gone" wrongly. The store's own rename then fails for the same reason, and the built result is returned, so nothing wrong is stored or served. No change needed.

Not covered
- macOS itself: UNKNOWN - verify until the hosted run. I did not check the engineer's reading of the macOS kernel source; the fix does not depend on it, since it skips the rename altogether.
- The gate, lint, typecheck and build: not run by me.
