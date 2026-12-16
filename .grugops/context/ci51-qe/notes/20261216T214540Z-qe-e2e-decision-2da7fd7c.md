---
id: 20261216T214540Z-qe-e2e-decision-2da7fd7c
kind: decision
by: qe-e2e
at: 2026-12-16T21:45:40.636Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - c8b26f43
supersedes: 
seal: sha256:347c755f2c7917be4cbdbaff928b2b416a711563104433ea769839ab5203d48b
---

**PASS_WITH_GAPS** (CI fix c8b26f43 for CAP-153, diff 0aa11cb4..c8b26f43). By reading only: nothing was run. No blocker. The macOS result stays `UNKNOWN - verify` until a hosted run.

## 1. Do the two failing rows pass on macOS? Yes, by reading
The CI log shows that the first call in each row got as far as line 1900: result, bytes, build count and the `corrupt` line were right. Only the second call was wrong (a hit). With the fix, `store` runs only when the damaged entry is gone. Both outcomes of `discard` then end in a rebuild:
- **The entry is still there** (the CI case): `store` is skipped, so nothing can write a manifest into it. The next call finds no valid entry and rebuilds.
- **The entry is gone:** `store` renames onto a name that does not exist in a read-only `entries/`. macOS refuses that: E2 passed there in the same run.

So the conclusion does not depend on the engineer's reading of the XNU source, which I did not check. The CI hit itself shows that the entry had been emptied and that the rename landed on the empty directory, because a rename onto a non-empty one is refused.

The new test should also pass on macOS: it needs the entry emptied but not removed, and the CI hit implies exactly that state.

## 2. Is criterion 6 still met in my earlier unwritable-cache variants? Yes, by reading
I traced V1 to V8 of notes ab3affb1 and b7cd6fe8 through the new code:
- **V1** (entry at mode 0), **V2** and **V4** (read-only entry): the entry cannot be cleared, so it is not stored over.
- **V3** (trash/ is a file), **V5** (trash/ read-only), **V6** (unreadable manifest), **V7** (unreadable stored file), each with entries/ read-only: the entry is emptied and stays. These are the same class as the CI failure, and the fix covers them.
- **V8** (cache path under a file, cache directory at mode 0): no entry is seen, so `cleared` stays true and the path is unchanged: `store-failed`.

In each one the result is returned, nothing new can throw (`existsSync` does not throw), and one line is logged with the same word as before. Once the cache is writable, the next call clears, stores, and the one after hits; the new test pins that.

One harmless change: if another process stores a good entry between the discard and the check, this call now skips its own store. Before, it lost the rename. The good entry is kept either way.

## 3. Existing test lines: none changed
`git diff --numstat`: 39 added, 0 removed in test/build/fixture-cache.test.ts; 13 added, 11 removed in the helper. No other file.

## 4. Other cases that could differ on macOS
- **One passed there by luck:** "F1: a restore copy error in a read-only cache builds and does not throw" (line 1910). Its state is the same as in the failing rows, with the root and entries/ read-only, but it makes only one call after the damage, so it could not see the bad store. The fix covers it. LOW: a second call that expects `hit: false` would make it a real check. It can be added later and does not block.
- The rest I read and found no second one: E1, E2, Q6 (no entry yet, or a valid entry that hits), C and Q5 (writable cache), A2 and Q7 (rename onto a non-empty entry, ENOTEMPTY), S2 and Q10 (times set by hand, seconds apart), Q11 (modes set by chmod after the copy), L3 to L6 and Q8 (symlink, FIFO, socket, realpath). Each asserts the state that a platform difference would change, and each passed on that macOS run.
- File names in the built trees are ASCII and do not differ only by case, so a case-insensitive disk does not matter in the cases I read.

## Gaps
1. macOS is `UNKNOWN - verify` until the hosted run is green on both legs. That run is the proof.
2. LOW: the one-call row in section 4.

/tmp/capdesk-ci51 and the suite lock were not touched; the files were read through `git show`.
